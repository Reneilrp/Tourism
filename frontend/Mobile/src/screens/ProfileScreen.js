import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Modal,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';

export default function ProfileScreen({ navigation }) {
  const {
    isAuthenticated,
    currentUser,
    loginUser,
    logoutUser,
    registerUser,
    syncOfflineData,
    lastSyncTime,
    favouritePOIs,
    recentPlaces,
    userPersona = 'halal_tourist',
    setUserPersona,
    currencyPreference = 'PHP',
    setCurrencyPreference,
  } = useApp();

  // Active accordion section (only one expanded at a time, or null for all collapsed)
  const [expandedSection, setExpandedSection] = useState(null); // 'persona' | 'personal' | 'islamic' | 'language' | 'offline' | 'emergency' | 'about'

  // Auth Modal State
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'signup'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPersona, setAuthPersona] = useState(userPersona || 'halal_tourist');

  // Personal Details State
  const [personalDetails, setPersonalDetails] = useState({
    fullName: currentUser?.fullName || 'Ahmad bin Abdullah',
    nationality: currentUser?.nationality || 'Malaysia / BIMP-EAGA',
    phoneNumber: currentUser?.phoneNumber || '+60 12 345 6789',
    email: currentUser?.email || 'ahmad.abdullah@gmail.com',
    emergencyContactName: 'Fatimah Zahra (Spouse)',
    emergencyContactPhone: '+60 19 876 5432',
  });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [tempDetails, setTempDetails] = useState({ ...personalDetails });

  // Islamic Travel Settings State
  const [halalStrictTier1, setHalalStrictTier1] = useState(false);
  const [includeMuslimOwned, setIncludeMuslimOwned] = useState(true);
  const [prayerMethod, setPrayerMethod] = useState('MWL'); // 'MWL' | 'JAKIM' | 'UmmAlQura'
  const [asrMethod, setAsrMethod] = useState('Standard'); // 'Standard' (Shafi'i) | 'Hanafi'
  const [adhanNotifications, setAdhanNotifications] = useState(true);

  // Language & Display Preferences
  const [language, setLanguage] = useState('en'); // 'en' | 'ms' | 'ar'
  const [distanceUnit, setDistanceUnit] = useState('km'); // 'km' | 'mi'
  const [timeFormat24, setTimeFormat24] = useState(false);

  const toggleSection = (sectionKey) => {
    setExpandedSection((prev) => (prev === sectionKey ? null : sectionKey));
  };

  // Auth Handlers (Tourist-only)
  const handleQuickLogin = () => {
    loginUser({
      fullName: 'Ahmad bin Abdullah',
      email: 'ahmad.abdullah@gmail.com',
      nationality: 'Malaysia / BIMP-EAGA',
      role: 'tourist',
    });
    setAuthModalVisible(false);
    Alert.alert('Welcome Back', 'Logged in as Ahmad bin Abdullah (Verified Tourist Pass Active).');
  };

  const handleCustomSubmit = () => {
    if (!authEmail.trim()) {
      Alert.alert('Missing Email', 'Please enter your email address.');
      return;
    }
    if (authTab === 'signup' && !authName.trim()) {
      Alert.alert('Missing Name', 'Please enter your full name.');
      return;
    }

    if (authTab === 'login') {
      loginUser({ email: authEmail, role: 'tourist', persona: authPersona });
    } else {
      registerUser({ email: authEmail, fullName: authName, role: 'tourist', persona: authPersona });
    }
    setAuthModalVisible(false);
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out to Guest mode?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          logoutUser();
          setExpandedSection(null);
        },
      },
    ]);
  };

  const handleSaveDetails = () => {
    setPersonalDetails({ ...tempDetails });
    setIsEditModalOpen(false);
    Alert.alert('Profile Updated', 'Your personal details have been saved.');
  };

  const handleCallEmergency = (phone) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Notice', `Unable to dial ${phone} on this device.`);
    });
  };

  const handleManualSync = async () => {
    await syncOfflineData();
    Alert.alert(
      'Offline Pack Synced',
      'Zamboanga places, mosques, and halal directory are now updated and cached locally.'
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Local Cache',
      'Are you sure you want to clear temporary offline cache? Core navigation data will remain intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Cache',
          style: 'destructive',
          onPress: () => Alert.alert('Success', 'Cache cleaned successfully.'),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Traveler Profile & Settings</Text>
          <Text style={styles.headerSubtitle}>
            {isAuthenticated ? 'Verified Pass Holder' : 'Guest Explorer Mode'}
          </Text>
        </View>

        {isAuthenticated && (
          <TouchableOpacity style={styles.logoutPill} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={14} color="#EF4444" />
            <Text style={styles.logoutPillText}>Log Out</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 🎫 TOP PROFILE HERO: GUEST VS LOGGED IN */}
        {isAuthenticated ? (
          <View style={styles.passHeroCard}>
            <View style={styles.passTopRow}>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={28} color="#FFFFFF" />
              </View>
              <View style={styles.passInfo}>
                <Text style={styles.passName}>{personalDetails.fullName}</Text>
                <Text style={styles.passOrigin}>🌍 {personalDetails.nationality}</Text>
                <View style={styles.passBadgeRow}>
                  <View style={styles.verifiedPassBadge}>
                    <Ionicons name="shield-checkmark" size={11} color="#065F46" />
                    <Text style={styles.verifiedPassText}>Verified Halal Pass</Text>
                  </View>
                  <View style={styles.regionBadge}>
                    <Text style={styles.regionBadgeText}>ID: HTS-ZAM-8849</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.guestHeroCard}>
            <View style={styles.guestTopRow}>
              <View style={styles.guestAvatarCircle}>
                <Ionicons name="person-outline" size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guestTitle}>Guest Explorer</Text>
                <Text style={styles.guestSubtitle}>
                  Log in to book packages, verify tourist pass & save itineraries.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.loginCtaBtn}
              activeOpacity={0.85}
              onPress={() => setAuthModalVisible(true)}
            >
              <Ionicons name="log-in-outline" size={16} color="#FFFFFF" />
              <Text style={styles.loginCtaText}>Log In or Sign Up</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 🔖 QUICK TRAVEL ACTIVITY: SAVED & RECENT */}
        <View style={styles.activityButtonsRow}>
          <TouchableOpacity
            style={styles.activityBtn}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Favourites')}
          >
            <View style={[styles.activityIconCircle, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="bookmark" size={16} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.activityBtnTitle}>Saved Places</Text>
              <Text style={styles.activityBtnSub}>
                {favouritePOIs?.length || 0} bookmarks
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.activityBtn}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Recent')}
          >
            <View style={[styles.activityIconCircle, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="time" size={16} color="#0284C7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.activityBtnTitle}>Recently Viewed</Text>
              <Text style={styles.activityBtnSub}>
                {recentPlaces?.length || 0} history
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* 🚨 PROMOTED 24/7 TOURIST SAFETY & SOS CARD */}
        <View style={styles.sosBannerCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sosBannerLabel}>24/7 TOURIST SAFETY & SOS</Text>
            <Text style={styles.sosBannerTitle}>Zamboanga Tourist Police & Coast Guard</Text>
            <Text style={styles.sosBannerSub}>Tap to dial Tourist Police (+63 62 991 1122)</Text>
          </View>
          <TouchableOpacity
            style={styles.sosCallBtn}
            activeOpacity={0.85}
            onPress={() => handleCallEmergency('+63629911122')}
          >
            <Ionicons name="call" size={16} color="#FFFFFF" />
            <Text style={styles.sosCallBtnText}>SOS</Text>
          </TouchableOpacity>
        </View>

        {/* 📋 TOURIST SETTINGS ACCORDION LIST */}
        <View style={styles.accordionContainer}>
          {/* ACCORDION 0: TRAVELER PREFERENCE */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => toggleSection('persona')}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="people-outline" size={18} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>Traveler Style</Text>
                <Text style={styles.tileSub}>
                  {userPersona === 'christian_pilgrim'
                    ? 'Christian / Catholic Pilgrim'
                    : userPersona === 'foreign_tourist'
                    ? 'Heritage / International Explorer'
                    : 'Halal / Muslim Traveler'}
                </Text>
              </View>
              <Ionicons
                name={expandedSection === 'persona' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'persona' && (
              <View style={styles.accordionBody}>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10, lineHeight: 17 }}>
                  Select your travel style to customize prayer/Mass indicators, AI itineraries, and directory highlights:
                </Text>

                {[
                  {
                    id: 'halal_tourist',
                    title: 'Halal / Muslim Traveler',
                    desc: 'Qibla compass, 5 daily Salah times, NCMF certified dining, and mosque trails.',
                    icon: 'moon-outline',
                    color: '#1B7F5C',
                    bg: '#E6F5EF',
                  },
                  {
                    id: 'christian_pilgrim',
                    title: 'Christian / Catholic Pilgrim',
                    desc: 'Fort Pilar Marian Shrine & Cathedral Mass windows, candle prayer, and heritage sites.',
                    icon: 'flame-outline',
                    color: '#B84322',
                    bg: '#FBECE7',
                  },
                  {
                    id: 'foreign_tourist',
                    title: 'Heritage / General Explorer',
                    desc: 'Multi-currency rates (USD/MYR), cross-cultural heritage stops, and local cuisine.',
                    icon: 'globe-outline',
                    color: '#0D3B3E',
                    bg: '#E8F2F1',
                  },
                ].map((item) => {
                  const isSelected = (userPersona || 'halal_tourist') === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={{
                        borderWidth: 1.5,
                        borderColor: isSelected ? item.color : colors.border,
                        backgroundColor: isSelected ? item.bg : colors.background,
                        borderRadius: 12,
                        padding: 12,
                        marginBottom: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                      }}
                      onPress={() => {
                        if (setUserPersona) setUserPersona(item.id);
                      }}
                    >
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: isSelected ? item.color : '#E5E7EB',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons
                          name={item.icon}
                          size={18}
                          color={isSelected ? '#FFFFFF' : '#4B5563'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
                            {item.title}
                          </Text>
                          {isSelected && (
                            <Ionicons name="checkmark-circle" size={15} color={item.color} />
                          )}
                        </View>
                        <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 15 }}>
                          {item.desc}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* ACCORDION 1: PERSONAL DETAILS */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => {
                if (!isAuthenticated) {
                  setAuthModalVisible(true);
                } else {
                  toggleSection('personal');
                }
              }}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#E8F5EE' }]}>
                <Ionicons name="person-outline" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>Personal Details & Contact</Text>
                <Text style={styles.tileSub}>
                  {isAuthenticated ? personalDetails.fullName : 'Log in to view & edit'}
                </Text>
              </View>
              <Ionicons
                name={expandedSection === 'personal' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'personal' && isAuthenticated && (
              <View style={styles.accordionBody}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Full Name</Text>
                  <Text style={styles.infoValue}>{personalDetails.fullName}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Nationality</Text>
                  <Text style={styles.infoValue}>{personalDetails.nationality}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Mobile Number</Text>
                  <Text style={styles.infoValue}>{personalDetails.phoneNumber}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Next of Kin</Text>
                  <Text style={styles.infoValue}>{personalDetails.emergencyContactName}</Text>
                </View>

                <TouchableOpacity
                  style={styles.editDetailsBtn}
                  onPress={() => {
                    setTempDetails({ ...personalDetails });
                    setIsEditModalOpen(true);
                  }}
                >
                  <Ionicons name="create-outline" size={13} color={colors.primaryDark} />
                  <Text style={styles.editDetailsBtnText}>Edit Information</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* ACCORDION 2: ISLAMIC TRAVEL SETTINGS */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => toggleSection('islamic')}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="moon-outline" size={18} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>Islamic Travel & Worship Settings</Text>
                <Text style={styles.tileSub}>Prayer authority: {prayerMethod} • Asr: {asrMethod}</Text>
              </View>
              <Ionicons
                name={expandedSection === 'islamic' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'islamic' && (
              <View style={styles.accordionBody}>
                {/* Prayer Method */}
                <View style={styles.settingRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingTitle}>Prayer Authority</Text>
                    <Text style={styles.settingDesc}>
                      {prayerMethod === 'MWL' ? 'Muslim World League' : prayerMethod === 'JAKIM' ? 'JAKIM (ASEAN)' : 'Umm Al-Qura'}
                    </Text>
                  </View>
                  <View style={styles.pillGroup}>
                    {['MWL', 'JAKIM', 'UmmAlQura'].map((m) => (
                      <TouchableOpacity
                        key={m}
                        style={[styles.smallPill, prayerMethod === m && styles.smallPillActive]}
                        onPress={() => setPrayerMethod(m)}
                      >
                        <Text style={[styles.smallPillText, prayerMethod === m && styles.smallPillTextActive]}>
                          {m === 'UmmAlQura' ? 'Makkah' : m}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Halal Strictness */}
                <View style={styles.settingRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingTitle}>Strict Tier 1 Halal Only</Text>
                    <Text style={styles.settingDesc}>Filter certified kitchens only</Text>
                  </View>
                  <Switch
                    value={halalStrictTier1}
                    onValueChange={setHalalStrictTier1}
                    trackColor={{ false: '#E2E8F0', true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {/* Adhan Reminders */}
                <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingTitle}>Prayer Adhan Notification</Text>
                    <Text style={styles.settingDesc}>Sound alerts at prayer times</Text>
                  </View>
                  <Switch
                    value={adhanNotifications}
                    onValueChange={setAdhanNotifications}
                    trackColor={{ false: '#E2E8F0', true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>
            )}
          </View>

          {/* ACCORDION 3: LANGUAGE & REGIONAL */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => toggleSection('language')}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="globe-outline" size={18} color="#0284C7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>Language & Currency Preference</Text>
                <Text style={styles.tileSub}>
                  {language === 'en' ? '🇬🇧 English' : language === 'ms' ? '🇲🇾 Bahasa Melayu' : '🇸🇦 العربية'} • {currencyPreference || 'PHP'}
                </Text>
              </View>
              <Ionicons
                name={expandedSection === 'language' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'language' && (
              <View style={styles.accordionBody}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 }}>
                  APPLICATION LANGUAGE
                </Text>
                <View style={styles.langGrid}>
                  {[
                    { id: 'en', label: 'English', flag: '🇬🇧' },
                    { id: 'ms', label: 'Bahasa Melayu', flag: '🇲🇾' },
                    { id: 'ar', label: 'العربية', flag: '🇸🇦' },
                  ].map((l) => (
                    <TouchableOpacity
                      key={l.id}
                      style={[styles.langBtn, language === l.id && styles.langBtnActive]}
                      onPress={() => setLanguage(l.id)}
                    >
                      <Text style={styles.langFlag}>{l.flag}</Text>
                      <Text style={[styles.langText, language === l.id && styles.langTextActive]}>
                        {l.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, marginTop: 14, marginBottom: 8 }}>
                  CURRENCY DISPLAY (PACKAGES & DINING)
                </Text>
                <View style={styles.langGrid}>
                  {[
                    { id: 'PHP', label: 'PHP', symbol: '₱' },
                    { id: 'MYR', label: 'MYR', symbol: 'RM' },
                    { id: 'USD', label: 'USD', symbol: '$' },
                  ].map((curr) => {
                    const isCurrActive = (currencyPreference || 'PHP') === curr.id;
                    return (
                      <TouchableOpacity
                        key={curr.id}
                        style={[styles.langBtn, isCurrActive && styles.langBtnActive]}
                        onPress={() => {
                          if (setCurrencyPreference) setCurrencyPreference(curr.id);
                        }}
                      >
                        <Text style={{ fontSize: 16, fontWeight: '800', color: isCurrActive ? colors.primary : colors.textPrimary }}>
                          {curr.symbol}
                        </Text>
                        <Text style={[styles.langText, isCurrActive && styles.langTextActive]}>
                          {curr.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          {/* ACCORDION 4: OFFLINE STORAGE */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => toggleSection('offline')}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="cloud-offline-outline" size={18} color="#7E22CE" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>Offline Storage & Island Cache</Text>
                <Text style={styles.tileSub}>4.8 MB cached for offline navigation</Text>
              </View>
              <Ionicons
                name={expandedSection === 'offline' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'offline' && (
              <View style={styles.accordionBody}>
                <View style={styles.offlineActionsRow}>
                  <TouchableOpacity
                    style={styles.syncBtn}
                    onPress={handleManualSync}
                  >
                    <Ionicons name="download-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.syncBtnText}>Refresh Offline Pack</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.clearBtn}
                    onPress={handleClearCache}
                  >
                    <Ionicons name="trash-outline" size={14} color="#EF4444" />
                    <Text style={styles.clearBtnText}>Clear Cache</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* ACCORDION 5: SAFETY & 24/7 HOTLINES */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => toggleSection('emergency')}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="call-outline" size={18} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>24/7 Safety & Emergency Directory</Text>
                <Text style={styles.tileSub}>Philippine Coast Guard & Tourist Police</Text>
              </View>
              <Ionicons
                name={expandedSection === 'emergency' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'emergency' && (
              <View style={styles.accordionBody}>
                {[
                  {
                    title: 'Philippine Coast Guard (Western Mindanao)',
                    number: '+63 917 815 6900',
                  },
                  {
                    title: 'Zamboanga Tourist Police Unit',
                    number: '+63 62 991 1122',
                  },
                  {
                    title: 'DOT Region IX Halal Tourism Desk',
                    number: '+63 62 993 0030',
                  },
                ].map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.hotlineRow}
                    onPress={() => handleCallEmergency(item.number)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.hotlineTitle}>{item.title}</Text>
                      <Text style={styles.hotlineNumber}>{item.number}</Text>
                    </View>
                    <View style={styles.hotlineCallCircle}>
                      <Ionicons name="call" size={12} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* ACCORDION 7: ABOUT & ACCREDITATION */}
          <View style={styles.accordionTile}>
            <TouchableOpacity
              style={styles.accordionHeader}
              activeOpacity={0.7}
              onPress={() => toggleSection('about')}
            >
              <View style={[styles.tileIconBox, { backgroundColor: '#F1F5F9' }]}>
                <Ionicons name="information-circle-outline" size={18} color={colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tileTitle}>About & Accreditation</Text>
                <Text style={styles.tileSub}>v2.4.0 • City Tourism Office & NCMF</Text>
              </View>
              <Ionicons
                name={expandedSection === 'about' ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {expandedSection === 'about' && (
              <View style={styles.accordionBody}>
                <Text style={styles.aboutText}>
                  SafarGo is a tourist-first Islamic & Muslim-friendly travel companion for Zamboanga City and the ZAMBASULTA corridor, highlighting NCMF-verified dining, historic masjids, and curated tours.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* 🔐 AUTHENTICATION MODAL (LOGIN & SIGN UP) */}
      <Modal
        visible={authModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAuthModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.authModalCard}>
            <View style={styles.authHeader}>
              <View style={styles.authTitleGroup}>
                <View style={styles.authIconCircle}>
                  <Ionicons name="key" size={18} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.authTitle}>SafarGo Tourist Pass</Text>
                  <Text style={styles.authSubtitle}>Access verified pass & tour packages</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setAuthModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Segmented Auth Tab */}
            <View style={styles.authTabRow}>
              <TouchableOpacity
                style={[styles.authTabBtn, authTab === 'login' && styles.authTabBtnActive]}
                onPress={() => setAuthTab('login')}
              >
                <Text style={[styles.authTabBtnText, authTab === 'login' && styles.authTabBtnTextActive]}>
                  Log In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.authTabBtn, authTab === 'signup' && styles.authTabBtnActive]}
                onPress={() => setAuthTab('signup')}
              >
                <Text style={[styles.authTabBtnText, authTab === 'signup' && styles.authTabBtnTextActive]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {authTab === 'signup' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Full Name / Business Name</Text>
                  <TextInput
                    style={styles.textInput}
                    value={authName}
                    onChangeText={setAuthName}
                    placeholder="e.g. Ahmad bin Abdullah"
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={styles.textInput}
                  value={authEmail}
                  onChangeText={setAuthEmail}
                  placeholder="e.g. traveler@gmail.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <TextInput
                  style={styles.textInput}
                  value={authPassword}
                  onChangeText={setAuthPassword}
                  placeholder="••••••••"
                  secureTextEntry
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Traveler Worship / Guide Preference</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {[
                    { id: 'halal_tourist', label: 'Halal / Muslim' },
                    { id: 'christian_pilgrim', label: 'Christian / Shrine' },
                    { id: 'foreign_tourist', label: 'Heritage Explorer' },
                  ].map((opt) => {
                    const active = authPersona === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        onPress={() => setAuthPersona(opt.id)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 7,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: active ? colors.tealDeep : colors.border,
                          backgroundColor: active ? colors.tealDeep : colors.background,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: active ? '#FFFFFF' : colors.textPrimary,
                          }}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* 1-Tap Quick Demo Login (Tourist) */}
              <View style={styles.demoLoginBox}>
                <Text style={styles.demoLoginTitle}>⚡ Fast 1-Tap Tourist Demo Login:</Text>
                <View style={styles.demoBtnRow}>
                  <TouchableOpacity
                    style={styles.demoBtn}
                    onPress={handleQuickLogin}
                  >
                    <Ionicons name="person" size={13} color={colors.primaryDark} />
                    <Text style={styles.demoBtnText}>Tourist Pass Login</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setAuthModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Continue as Guest</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleCustomSubmit}
              >
                <Text style={styles.saveBtnText}>
                  {authTab === 'login' ? 'Log In' : 'Create Account'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ✏️ EDIT PERSONAL DETAILS MODAL */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.authModalCard}>
            <View style={styles.authHeader}>
              <Text style={styles.authTitle}>Edit Personal Details</Text>
              <TouchableOpacity onPress={() => setIsEditModalOpen(false)}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={styles.textInput}
                  value={tempDetails.fullName}
                  onChangeText={(val) => setTempDetails({ ...tempDetails, fullName: val })}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nationality</Text>
                <TextInput
                  style={styles.textInput}
                  value={tempDetails.nationality}
                  onChangeText={(val) => setTempDetails({ ...tempDetails, nationality: val })}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Mobile / WhatsApp Number</Text>
                <TextInput
                  style={styles.textInput}
                  value={tempDetails.phoneNumber}
                  onChangeText={(val) => setTempDetails({ ...tempDetails, phoneNumber: val })}
                  keyboardType="phone-pad"
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsEditModalOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveDetails}
              >
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  logoutPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  scrollContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 92,
  },
  passHeroCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  passTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passInfo: {
    flex: 1,
    gap: 2,
  },
  passName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  passOrigin: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  passBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  verifiedPassBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedPassText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#065F46',
  },
  regionBadge: {
    backgroundColor: colors.borderLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  regionBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  guestHeroCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    gap: 12,
  },
  guestTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guestAvatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  guestSubtitle: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
  },
  loginCtaBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  loginCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  activityButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  activityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  activityIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityBtnTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  activityBtnSub: {
    fontSize: 9,
    color: colors.textSecondary,
    marginTop: 1,
  },
  accordionContainer: {
    gap: 10,
  },
  accordionTile: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  tileIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  tileSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  accordionBody: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  infoLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  editDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  editDetailsBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  settingTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  settingDesc: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  pillGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  smallPill: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallPillActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  smallPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  smallPillTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  langGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  langBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langBtnActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  langFlag: {
    fontSize: 13,
  },
  langText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  langTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  offlineActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  syncBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingVertical: 8,
    borderRadius: 8,
  },
  syncBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
  },
  merchantDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  openMerchantBtn: {
    backgroundColor: colors.primaryDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 8,
    marginTop: 4,
  },
  openMerchantBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hotlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  hotlineTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  hotlineNumber: {
    fontSize: 10,
    color: '#DC2626',
    marginTop: 1,
  },
  hotlineCallCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutText: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  authModalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    padding: 20,
    gap: 14,
  },
  authHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingBottom: 10,
  },
  authTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  authSubtitle: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  authTabRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  authTabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 8,
  },
  authTabBtnActive: {
    backgroundColor: colors.surface,
    elevation: 1,
  },
  authTabBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  authTabBtnTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  modalBody: {
    gap: 10,
  },
  inputGroup: {
    gap: 4,
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: colors.textPrimary,
  },
  demoLoginBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    gap: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  demoLoginTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  demoBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  demoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingVertical: 7,
    borderRadius: 8,
  },
  demoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cancelBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sosBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.tealDeep,
    borderRadius: 18,
    padding: 16,
  },
  sosBannerLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.ochre,
  },
  sosBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  sosBannerSub: {
    fontSize: 11,
    color: '#D5E3E2',
    marginTop: 2,
  },
  sosCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.terracotta,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    minHeight: 48,
  },
  sosCallBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
