import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MOCK_POIS } from '../data/mockPOIs';
import {
  calculateDistanceKm,
  calculateQiblaBearing,
  fetchPrayerTimes,
  getNextPrayer,
  getNextMassWindow,
} from '../utils/qibla';
import { fetchMapboxRoute } from '../services/directionsService';
import { getPOIs, syncOfflineBundle } from '../services/api';
import {
  checkConnectionQuality,
  subscribeToNetworkChanges,
} from '../services/networkService';

const AppContext = createContext();

const STORAGE_KEYS = {
  FAVOURITES: '@safargo_favourites_v2',
  RECENTS: '@safargo_recents_v2',
  USER_PERSONA: '@safargo_persona_v1',
  CURRENCY: '@safargo_currency_v1',
};

// Fixed default user coordinates: Western Mindanao State University (WMSU), Baliwasan, Zamboanga City
const WMSU_COORDS = {
  latitude: 6.9147,
  longitude: 122.0600,
};

export function AppProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userPersona, setUserPersonaState] = useState('halal_tourist'); // 'halal_tourist' | 'foreign_tourist'
  const [currencyPreference, setCurrencyPreferenceState] = useState('PHP'); // 'PHP' | 'MYR' | 'USD'
  const [userLocation, setUserLocation] = useState(WMSU_COORDS);
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [recentPlaces, setRecentPlaces] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTier, setSelectedTier] = useState('all');
  const [selectedProvince, setSelectedProvince] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPOI, setSelectedPOI] = useState(null);
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [nextPrayer, setNextPrayer] = useState(null);
  const [nextMass, setNextMass] = useState(() => getNextMassWindow());
  const [qiblaBearing, setQiblaBearing] = useState(289.4);
  const [isLoading, setIsLoading] = useState(true);
  const [networkQuality, setNetworkQuality] = useState({
    isConnected: true,
    isLowBandwidth: false,
    mode: 'online',
  });
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [poiList, setPoiList] = useState(MOCK_POIS);

  // In-App Turn-by-Turn Routing State
  const [activeRoute, setActiveRoute] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [transportationMode, setTransportationMode] = useState('driving');

  const syncOfflineData = async () => {
    try {
      const quality = await checkConnectionQuality();
      setNetworkQuality(quality);

      if (quality.isConnected && !quality.isLowBandwidth) {
        const syncResult = await syncOfflineBundle();
        if (syncResult && syncResult.success) {
          setLastSyncTime(syncResult.syncedAt);
        }
      }
      const livePois = await getPOIs({
        latitude: userLocation?.latitude || WMSU_COORDS.latitude,
        longitude: userLocation?.longitude || WMSU_COORDS.longitude,
      });
      if (livePois && livePois.length > 0) {
        setPoiList(livePois);
      }
    } catch {
      setNetworkQuality({ isConnected: false, isLowBandwidth: true, mode: 'offline' });
    }
  };

  useEffect(() => {
    async function initAppData() {
      try {
        const [savedFavs, savedRecents, savedPersona, savedCurrency] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.FAVOURITES),
          AsyncStorage.getItem(STORAGE_KEYS.RECENTS),
          AsyncStorage.getItem(STORAGE_KEYS.USER_PERSONA),
          AsyncStorage.getItem(STORAGE_KEYS.CURRENCY),
        ]);

        if (
          savedPersona === 'halal_tourist' ||
          savedPersona === 'christian_pilgrim' ||
          savedPersona === 'foreign_tourist'
        ) {
          setUserPersonaState(savedPersona);
        }

        if (savedCurrency) {
          setCurrencyPreferenceState(savedCurrency);
        }

        if (savedFavs) {
          setFavouriteIds(JSON.parse(savedFavs));
        } else {
          setFavouriteIds(['poi-sadik-grand-mosque', 'poi-bay-tal-mal', 'poi-taluksangay']);
        }

        if (savedRecents) {
          setRecentPlaces(JSON.parse(savedRecents));
        } else {
          const initialRecents = [
            { ...MOCK_POIS[0], viewedAt: new Date(Date.now() - 3600000).toISOString() },
            { ...MOCK_POIS[1], viewedAt: new Date(Date.now() - 7200000).toISOString() },
          ];
          setRecentPlaces(initialRecents);
        }

        setUserLocation(WMSU_COORDS);
        await syncOfflineData();
      } catch (err) {
        console.warn('Error initializing app state:', err);
      } finally {
        setIsLoading(false);
      }
    }

    initAppData();

    const unsubscribeNet = subscribeToNetworkChanges((quality) => {
      setNetworkQuality(quality);
    });

    return () => {
      if (typeof unsubscribeNet === 'function') {
        unsubscribeNet();
      }
    };
  }, []);

  useEffect(() => {
    const activeLat = userLocation?.latitude || WMSU_COORDS.latitude;
    const activeLng = userLocation?.longitude || WMSU_COORDS.longitude;

    const bearing = calculateQiblaBearing(activeLat, activeLng);
    setQiblaBearing(bearing);

    async function loadPrayers() {
      const times = await fetchPrayerTimes(activeLat, activeLng);
      setPrayerTimes(times);
      setNextPrayer(getNextPrayer(times));
      setNextMass(getNextMassWindow());
    }

    loadPrayers();
  }, [userLocation]);

  const startNavigation = async (destPOI, mode = transportationMode) => {
    try {
      const start = [userLocation.longitude, userLocation.latitude];
      const dest = [destPOI.longitude, destPOI.latitude];
      setSelectedPOI(destPOI);
      addToRecent(destPOI);

      const routeResult = await fetchMapboxRoute(start, dest, mode);
      if (routeResult && routeResult.success) {
        setActiveRoute({
          ...routeResult,
          destination: destPOI,
          mode,
        });
        setIsNavigating(true);
        return routeResult;
      }
    } catch (err) {
      console.warn('Error starting navigation:', err);
    }
    return null;
  };

  const stopNavigation = () => {
    setActiveRoute(null);
    setIsNavigating(false);
  };

  const toggleFavourite = async (poiId) => {
    setFavouriteIds((prev) => {
      const updated = prev.includes(poiId)
        ? prev.filter((id) => id !== poiId)
        : [...prev, poiId];
      AsyncStorage.setItem(STORAGE_KEYS.FAVOURITES, JSON.stringify(updated)).catch(console.warn);
      return updated;
    });
  };

  const isFavourite = (poiId) => favouriteIds.includes(poiId);

  const addToRecent = (poi) => {
    setRecentPlaces((prev) => {
      const filtered = prev.filter((item) => item.id !== poi.id);
      const updated = [{ ...poi, viewedAt: new Date().toISOString() }, ...filtered].slice(0, 20);
      AsyncStorage.setItem(STORAGE_KEYS.RECENTS, JSON.stringify(updated)).catch(console.warn);
      return updated;
    });
  };

  const clearRecent = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.RECENTS);
      setRecentPlaces([]);
    } catch (err) {
      console.warn('Error clearing recents', err);
    }
  };

  const setUserPersona = (persona) => {
    const allowed = ['halal_tourist', 'christian_pilgrim', 'foreign_tourist'];
    const normalized = allowed.includes(persona) ? persona : 'halal_tourist';
    setUserPersonaState(normalized);
    AsyncStorage.setItem(STORAGE_KEYS.USER_PERSONA, normalized).catch(console.warn);
  };

  const setCurrencyPreference = (currency) => {
    setCurrencyPreferenceState(currency);
    AsyncStorage.setItem(STORAGE_KEYS.CURRENCY, currency).catch(console.warn);
  };

  const loginUser = (userCredentials = {}) => {
    const selectedPersona = userCredentials.persona || userPersona;
    if (userCredentials.persona) {
      setUserPersona(userCredentials.persona);
    }
    const user = {
      id: 'user-001',
      fullName: userCredentials.fullName || 'Ahmad bin Abdullah',
      email: userCredentials.email || 'ahmad.abdullah@gmail.com',
      nationality: userCredentials.nationality || 'Malaysia / BIMP-EAGA',
      phoneNumber: userCredentials.phoneNumber || '+60 12 345 6789',
      role: 'tourist',
      persona: selectedPersona,
      touristPassId: 'SLW-ZAM-8849-PH',
    };
    setCurrentUser(user);
    setIsAuthenticated(true);
    return user;
  };

  const logoutUser = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  const registerUser = (userData = {}) => {
    const selectedPersona = userData.persona || userPersona;
    if (userData.persona) {
      setUserPersona(userData.persona);
    }
    const newUser = {
      id: `user-${Date.now().toString().slice(-4)}`,
      fullName: userData.fullName || 'New Traveler',
      email: userData.email,
      nationality: userData.nationality || 'Philippines / ASEAN',
      phoneNumber: userData.phoneNumber || '+63 917 123 4567',
      role: 'tourist',
      persona: selectedPersona,
      touristPassId: `SLW-ZAM-${Math.floor(1000 + Math.random() * 9000)}-PH`,
    };
    setCurrentUser(newUser);
    setIsAuthenticated(true);
    return newUser;
  };

  const currentLat = userLocation?.latitude || WMSU_COORDS.latitude;
  const currentLng = userLocation?.longitude || WMSU_COORDS.longitude;

  const allPOIsWithDistance = (poiList || MOCK_POIS).map((poi) => ({
    ...poi,
    distanceKm: calculateDistanceKm(
      currentLat,
      currentLng,
      poi.latitude,
      poi.longitude
    ),
  }));

  const filteredPOIs = allPOIsWithDistance.filter((poi) => {
    const matchesCategory = selectedCategory === 'all' || poi.category === selectedCategory;
    const matchesTier = selectedTier === 'all' || poi.tier === selectedTier;
    const matchesProvince = selectedProvince === 'all' || poi.province === selectedProvince;
    const matchesSearch =
      searchQuery.trim() === '' ||
      (poi.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (poi.cuisine && poi.cuisine.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (poi.address && poi.address.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesTier && matchesProvince && matchesSearch;
  });

  const favouritePOIs = allPOIsWithDistance.filter((poi) => favouriteIds.includes(poi.id));

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        loginUser,
        logoutUser,
        registerUser,
        userLocation: { latitude: currentLat, longitude: currentLng },
        setUserLocation,
        favouriteIds,
        favouritePOIs,
        toggleFavourite,
        isFavourite,
        recentPlaces,
        addToRecent,
        clearRecent,
        selectedCategory,
        setSelectedCategory,
        selectedTier,
        setSelectedTier,
        selectedProvince,
        setSelectedProvince,
        searchQuery,
        setSearchQuery,
        selectedPOI,
        setSelectedPOI,
        filteredPOIs,
        allPOIs: allPOIsWithDistance,
        userPersona,
        setUserPersona,
        currencyPreference,
        setCurrencyPreference,
        prayerTimes,
        nextPrayer,
        nextMass,
        qiblaBearing,
        isLoading,
        networkQuality,
        isLowBandwidth: networkQuality.isLowBandwidth || !networkQuality.isConnected,
        isOffline: !networkQuality.isConnected,
        isOnline: networkQuality.isConnected && !networkQuality.isLowBandwidth,
        lastSyncTime,
        syncOfflineData,
        activeRoute,
        isNavigating,
        transportationMode,
        setTransportationMode,
        startNavigation,
        stopNavigation,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
