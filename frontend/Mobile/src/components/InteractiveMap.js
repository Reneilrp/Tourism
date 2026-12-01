import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { MAPBOX_CONFIG } from '../config/mapbox';
import { HALAL_TIERS } from '../data/tiers';

// Dynamically import @rnmapbox/maps for native hardware acceleration
let MapboxGL = null;
if (Platform.OS !== 'web') {
  try {
    MapboxGL = require('@rnmapbox/maps').default;
    if (MAPBOX_CONFIG.accessToken) {
      MapboxGL.setAccessToken(MAPBOX_CONFIG.accessToken);
    }
  } catch (err) {
    console.warn('Native Mapbox module error:', err);
  }
}

const { width } = Dimensions.get('window');

export default function InteractiveMap({
  pois,
  selectedPOI,
  onSelectPOI,
  onDeselectPOI,
  onRecenter,
  activeRoute,
  userLocation,
}) {
  const cameraRef = useRef(null);
  const [nativeMapReady, setNativeMapReady] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(MAPBOX_CONFIG.initialZoom || 14.5);
  const [mapStyleUrl, setMapStyleUrl] = useState(MAPBOX_CONFIG.defaultStyle);

  const activeUserCoords = [
    userLocation?.longitude || 122.0600,
    userLocation?.latitude || 6.9147,
  ];

  // Adjust camera when active route is calculated
  useEffect(() => {
    if (activeRoute && activeRoute.coordinates && cameraRef.current && MapboxGL) {
      const coords = activeRoute.coordinates;
      if (coords.length > 1) {
        // Compute bounding box
        let minLng = coords[0][0], maxLng = coords[0][0];
        let minLat = coords[0][1], maxLat = coords[0][1];
        coords.forEach(([lng, lat]) => {
          if (lng < minLng) minLng = lng;
          if (lng > maxLng) maxLng = lng;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        });

        cameraRef.current.fitBounds(
          [maxLng, maxLat],
          [minLng, minLat],
          [60, 40, 60, 40],
          1200
        );
      }
    } else if (selectedPOI && cameraRef.current && MapboxGL) {
      setCurrentZoom(15.5);
      cameraRef.current.setCamera({
        centerCoordinate: [selectedPOI.longitude, selectedPOI.latitude],
        zoomLevel: 15.5,
        animationDuration: 1200,
        animationMode: 'flyTo',
      });
    }
  }, [selectedPOI, activeRoute]);

  const handleRecenter = () => {
    setCurrentZoom(14.5);
    if (cameraRef.current && MapboxGL) {
      cameraRef.current.setCamera({
        centerCoordinate: activeUserCoords,
        zoomLevel: 14.5,
        animationDuration: 1000,
        animationMode: 'flyTo',
      });
    }
    if (onRecenter) onRecenter();
  };

  const handleZoomIn = () => {
    const nextZoom = Math.min(currentZoom + 1, 18.5);
    setCurrentZoom(nextZoom);
    if (cameraRef.current && MapboxGL) {
      cameraRef.current.setCamera({
        zoomLevel: nextZoom,
        animationDuration: 300,
      });
    }
  };

  const handleZoomOut = () => {
    const nextZoom = Math.max(currentZoom - 1, 9.5);
    setCurrentZoom(nextZoom);
    if (cameraRef.current && MapboxGL) {
      cameraRef.current.setCamera({
        zoomLevel: nextZoom,
        animationDuration: 300,
      });
    }
  };

  const handleResetCompass = () => {
    if (cameraRef.current && MapboxGL) {
      cameraRef.current.setCamera({
        heading: 0,
        pitch: 0,
        animationDuration: 400,
      });
    }
  };

  const handleToggleStyle = () => {
    const isSatellite = (mapStyleUrl || '').includes('satellite');
    setMapStyleUrl(isSatellite ? MAPBOX_CONFIG.defaultStyle : 'mapbox://styles/mapbox/satellite-streets-v12');
  };

  // Render native Mapbox GL hardware-accelerated MapView
  if (MapboxGL && Platform.OS !== 'web') {
    return (
      <View style={styles.container}>
        <MapboxGL.MapView
          style={styles.map}
          styleURL={MAPBOX_CONFIG.defaultStyle}
          logoEnabled={false}
          attributionEnabled={false}
          scaleBarEnabled={false}
          onPress={() => onDeselectPOI && onDeselectPOI()}
          onDidFinishLoadingMap={() => setNativeMapReady(true)}
        >
          <MapboxGL.Camera
            ref={cameraRef}
            zoomLevel={MAPBOX_CONFIG.initialZoom}
            centerCoordinate={activeUserCoords}
            animationMode="flyTo"
          />

          {/* User Location Marker at WMSU */}
          <MapboxGL.UserLocation visible={true} animated={true} />

          <MapboxGL.PointAnnotation
            id="user-wmsu-marker"
            coordinate={activeUserCoords}
          >
            <View style={styles.userLocationMarker}>
              <View style={styles.userLocationPulse} />
              <View style={styles.userLocationDot}>
                <Ionicons name="school" size={12} color="#FFFFFF" />
              </View>
            </View>
            <MapboxGL.Callout title="You (WMSU Campus, Baliwasan)" />
          </MapboxGL.PointAnnotation>

          {/* Real-time Road Route Polyline Layer from Mapbox Directions API */}
          {activeRoute && activeRoute.geoJSON && (
            <MapboxGL.ShapeSource id="activeRouteSource" shape={activeRoute.geoJSON}>
              <MapboxGL.LineLayer
                id="activeRouteCasing"
                style={{
                  lineColor: '#074834',
                  lineWidth: 8,
                  lineCap: 'round',
                  lineJoin: 'round',
                  lineOpacity: 0.4,
                }}
              />
              <MapboxGL.LineLayer
                id="activeRouteLine"
                belowLayerID="activeRouteCasing"
                style={{
                  lineColor: '#0B875B',
                  lineWidth: 5.5,
                  lineCap: 'round',
                  lineJoin: 'round',
                  lineOpacity: 0.95,
                }}
              />
            </MapboxGL.ShapeSource>
          )}

          {/* Native Hardware-rendered POI Markers with Categorized Badges */}
          {pois.map((poi) => {
            const isSelected = selectedPOI && selectedPOI.id === poi.id;
            const isRouteDestination = activeRoute && activeRoute.destination?.id === poi.id;

            let categoryIcon = 'restaurant';
            let pinBg = colors.terracottaDark;
            let pinBorder = colors.sandstone;

            const poiNameLower = (poi.name || '').toLowerCase();
            const poiCuisineLower = (poi.cuisine || '').toLowerCase();

            if (poi.category === 'worship') {
              categoryIcon = 'moon';
              pinBg = colors.jade;
              pinBorder = colors.ochre;
            } else if (poi.category === 'church') {
              categoryIcon = 'flame';
              pinBg = colors.terracottaDark;
              pinBorder = colors.ochre;
            } else if (poi.category === 'market') {
              categoryIcon = 'cart';
              pinBg = colors.ochre;
              pinBorder = colors.canvas;
            } else if (poi.category === 'cultural') {
              categoryIcon = 'business'; // Fort Pilar / Museum
              pinBg = colors.tealDeep;
              pinBorder = colors.ochre;
            } else if (
              poiNameLower.includes('beach') ||
              poiNameLower.includes('island') ||
              poiNameLower.includes('wharf') ||
              poiNameLower.includes('boat') ||
              poiCuisineLower.includes('harbor') ||
              poiCuisineLower.includes('seafood')
            ) {
              categoryIcon = 'boat';
              pinBg = colors.lagoon;
              pinBorder = colors.canvas;
            }

            return (
              <MapboxGL.PointAnnotation
                key={poi.id}
                id={poi.id}
                coordinate={[poi.longitude, poi.latitude]}
                anchor={{ x: 0.5, y: 0.5 }}
                onSelected={() => onSelectPOI(poi)}
                onDeselected={() => onDeselectPOI && onDeselectPOI()}
              >
                <View
                  style={[
                    styles.nativeMarker,
                    {
                      backgroundColor: isRouteDestination
                        ? '#D97706'
                        : isSelected
                        ? colors.primaryDark
                        : pinBg,
                      borderColor: isRouteDestination
                        ? '#FCD34D'
                        : isSelected
                        ? colors.accent
                        : pinBorder,
                      transform: [{ scale: isRouteDestination ? 1.35 : isSelected ? 1.25 : 1 }],
                      zIndex: isRouteDestination ? 110 : isSelected ? 99 : 10,
                    },
                  ]}
                >
                  <Ionicons
                    name={isRouteDestination ? 'flag' : categoryIcon}
                    size={isRouteDestination || isSelected ? 16 : 13}
                    color="#FFFFFF"
                  />
                  {poi.isPromoted && !isRouteDestination && (
                    <View style={styles.pinStarBadge}>
                      <Ionicons name="star" size={7} color={colors.tealDark} />
                    </View>
                  )}
                </View>
              </MapboxGL.PointAnnotation>
            );
          })}
        </MapboxGL.MapView>

        {/* Floating Right Navigation & Zoom Stack (Bottom Right) */}
        <View style={[styles.floatingRightStack, selectedPOI && styles.floatingRightStackWithSheet]}>
          {/* Zoom In (+) */}
          <TouchableOpacity
            style={styles.floatingStackTopBtn}
            activeOpacity={0.7}
            onPress={handleZoomIn}
            accessibilityLabel="Zoom In"
          >
            <Ionicons name="add" size={20} color={colors.tealDeep} />
          </TouchableOpacity>

          <View style={styles.stackDivider} />

          {/* Zoom Out (−) */}
          <TouchableOpacity
            style={styles.floatingStackMiddleBtn}
            activeOpacity={0.7}
            onPress={handleZoomOut}
            accessibilityLabel="Zoom Out"
          >
            <Ionicons name="remove" size={20} color={colors.tealDeep} />
          </TouchableOpacity>

          <View style={styles.stackDivider} />

          {/* Compass / True North (🧭) */}
          <TouchableOpacity
            style={styles.floatingStackMiddleBtn}
            activeOpacity={0.7}
            onPress={handleResetCompass}
            accessibilityLabel="Orient North"
          >
            <Ionicons name="compass-outline" size={18} color="#0284C7" />
          </TouchableOpacity>

          <View style={styles.stackDivider} />

          {/* Recenter / My Location (📍) */}
          <TouchableOpacity
            style={styles.floatingStackMiddleBtn}
            activeOpacity={0.7}
            onPress={handleRecenter}
            accessibilityLabel="Re-center to my location"
          >
            <Ionicons name="locate" size={18} color={colors.terracottaDark} />
          </TouchableOpacity>

          <View style={styles.stackDivider} />

          {/* Map Layer Style Toggle (🗺️) */}
          <TouchableOpacity
            style={styles.floatingStackBottomBtn}
            activeOpacity={0.7}
            onPress={handleToggleStyle}
            accessibilityLabel="Toggle satellite coastal view"
          >
            <Ionicons
              name={(mapStyleUrl || '').includes('satellite') ? 'earth' : 'layers-outline'}
              size={17}
              color="#D97706"
            />
          </TouchableOpacity>
        </View>

        {/* Active Route Indicator Pill */}
        {activeRoute && (
          <View style={styles.routeActiveBadge}>
            <Ionicons name="navigate" size={12} color="#FFFFFF" />
            <Text style={styles.routeActiveBadgeText}>
              Routing Active ({activeRoute.distanceKm} km • {activeRoute.durationMinutes} min)
            </Text>
          </View>
        )}
      </View>
    );
  }

  // Fallback high-fidelity vector view for Web preview
  return (
    <View style={styles.container}>
      <View style={styles.webFallbackContainer}>
        <Ionicons name="map" size={32} color={colors.primary} />
        <Text style={styles.webFallbackTitle}>SafarGo Interactive Map Canvas</Text>
        <Text style={styles.webFallbackSub}>
          {activeRoute
            ? `Routing to ${activeRoute.destination?.name} (${activeRoute.distanceKm} km)`
            : `Showing ${pois.length} Halal venues, masjids & attractions`}
        </Text>
      </View>

      {/* Floating Right Navigation & Zoom Stack (Web/Test Fallback - Bottom Right) */}
      <View style={[styles.floatingRightStack, selectedPOI && styles.floatingRightStackWithSheet]}>
        <TouchableOpacity
          style={styles.floatingStackTopBtn}
          activeOpacity={0.7}
          onPress={handleZoomIn}
          accessibilityLabel="Zoom In"
        >
          <Ionicons name="add" size={20} color={colors.tealDeep} />
        </TouchableOpacity>

        <View style={styles.stackDivider} />

        <TouchableOpacity
          style={styles.floatingStackMiddleBtn}
          activeOpacity={0.7}
          onPress={handleZoomOut}
          accessibilityLabel="Zoom Out"
        >
          <Ionicons name="remove" size={20} color={colors.tealDeep} />
        </TouchableOpacity>

        <View style={styles.stackDivider} />

        <TouchableOpacity
          style={styles.floatingStackMiddleBtn}
          activeOpacity={0.7}
          onPress={handleResetCompass}
          accessibilityLabel="Orient North"
        >
          <Ionicons name="compass-outline" size={18} color="#0284C7" />
        </TouchableOpacity>

        <View style={styles.stackDivider} />

        <TouchableOpacity
          style={styles.floatingStackMiddleBtn}
          activeOpacity={0.7}
          onPress={handleRecenter}
          accessibilityLabel="Re-center location"
        >
          <Ionicons name="locate" size={18} color={colors.terracottaDark} />
        </TouchableOpacity>

        <View style={styles.stackDivider} />

        <TouchableOpacity
          style={styles.floatingStackBottomBtn}
          activeOpacity={0.7}
          onPress={handleToggleStyle}
          accessibilityLabel="Toggle style"
        >
          <Ionicons
            name={(mapStyleUrl || '').includes('satellite') ? 'earth' : 'layers-outline'}
            size={17}
            color="#D97706"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: '#E5EDE7',
    position: 'relative',
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  nativeMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  userLocationMarker: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  userLocationPulse: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
  },
  userLocationDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  pinStarBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FECB00',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 1,
    elevation: 3,
  },
  floatingRightStack: {
    position: 'absolute',
    bottom: 84,
    right: 14,
    width: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 5,
    zIndex: 30,
    overflow: 'hidden',
  },
  floatingRightStackWithSheet: {
    bottom: 280,
  },
  floatingStackTopBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingStackMiddleBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingStackBottomBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackDivider: {
    width: 24,
    height: 1,
    backgroundColor: colors.border,
  },
  mapControls: {
    position: 'absolute',
    bottom: 84,
    right: 14,
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 8,
    zIndex: 20,
  },
  mapControlBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 3,
    elevation: 4,
  },
  clusterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  clusterText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  routeActiveBadge: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.tealDeep,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    zIndex: 20,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  routeActiveBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  engineBadge: {
    position: 'absolute',
    bottom: 6,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    zIndex: 20,
  },
  engineBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#075E3D',
  },
  webFallbackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    backgroundColor: '#EAF1ED',
  },
  webFallbackTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 8,
  },
  webFallbackSub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 260,
  },
});
