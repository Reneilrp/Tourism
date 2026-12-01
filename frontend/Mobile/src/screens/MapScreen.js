import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { POI_CATEGORIES, HALAL_TIERS } from '../data/tiers';
import InteractiveMap from '../components/InteractiveMap';
import POICard from '../components/POICard';
import FilterModal from '../components/FilterModal';
import MapPlaceBottomSheet from '../components/MapPlaceBottomSheet';

export default function MapScreen({ navigation }) {
  const {
    filteredPOIs,
    selectedPOI,
    setSelectedPOI,
    selectedCategory,
    setSelectedCategory,
    selectedTier,
    setSelectedTier,
    searchQuery,
    setSearchQuery,
    addToRecent,
    userLocation,
    setUserLocation,
    nextPrayer,
    nextMass,
    userPersona,
    qiblaBearing,
    // Routing & Navigation
    activeRoute,
    isNavigating,
    startNavigation,
    stopNavigation,
    transportationMode,
    setTransportationMode,
  } = useApp();

  const [viewMode, setViewMode] = useState('map'); // 'map' or 'list'
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const handleSelectPOI = (poi) => {
    setSelectedPOI(poi);
  };

  const handleOpenDetail = (poi) => {
    addToRecent(poi);
    navigation.navigate('PlaceDetail', { poiId: poi.id });
  };

  const handleRecenter = () => {
    setUserLocation({ latitude: 6.9147, longitude: 122.0600 });
  };

  const handleApplyFilters = (category, tier) => {
    setSelectedCategory(category);
    setSelectedTier(tier);
  };

  const handleStartRoute = (poi) => {
    startNavigation(poi, transportationMode);
    setViewMode('map');
  };

  // Active filter count
  const hasActiveCategory = selectedCategory !== 'all';
  const hasActiveTier = selectedTier !== 'all';
  const activeFilterCount = (hasActiveCategory ? 1 : 0) + (hasActiveTier ? 1 : 0);

  const activeCategoryObj = POI_CATEGORIES.find((c) => c.id === selectedCategory);
  const activeTierObj = HALAL_TIERS[selectedTier];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Navigation Header: Branding + Next Prayer Pill + Map/List Mode Switch */}
      <View style={styles.topNavHeader}>
        <View style={styles.brandRow}>
          <View style={styles.brandGroup}>
            <Ionicons name="compass" size={22} color={colors.tealDeep} />
            <Text style={styles.brandTitle}>
              Safar<Text style={styles.brandSub}>Go</Text>
            </Text>
          </View>

          {/* Right Header Actions: Prayer Pill placed beside Map/List Switch */}
          <View style={styles.headerRightActions}>
            <TouchableOpacity
              style={styles.prayerHeaderPill}
              activeOpacity={0.8}
              onPress={() => {
                if (userPersona === 'christian_pilgrim') {
                  navigation.navigate('PlaceDetail', { poiId: 'poi-fort-pilar-shrine' });
                } else if (userPersona === 'foreign_tourist') {
                  navigation.navigate('Profile');
                } else {
                  navigation.navigate('QiblaCompass');
                }
              }}
            >
              <Ionicons
                name={
                  userPersona === 'christian_pilgrim'
                    ? 'flame'
                    : userPersona === 'foreign_tourist'
                    ? 'compass'
                    : 'moon'
                }
                size={13}
                color={colors.accent}
              />
              <Text style={styles.prayerPillText}>
                {userPersona === 'christian_pilgrim'
                  ? nextMass
                    ? `Mass ${nextMass.time}`
                    : 'Mass 12:15'
                  : userPersona === 'foreign_tourist'
                  ? 'Heritage'
                  : nextPrayer
                  ? `${nextPrayer.name} ${nextPrayer.time}`
                  : 'Prayers'}
              </Text>
            </TouchableOpacity>

            {/* Map / List View Toggle Switch */}
            <View style={styles.modeToggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
                onPress={() => setViewMode('map')}
              >
                <Ionicons
                  name="map"
                  size={15}
                  color={viewMode === 'map' ? colors.primaryDark : colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
                onPress={() => setViewMode('list')}
              >
                <Ionicons
                  name="list"
                  size={15}
                  color={viewMode === 'list' ? colors.primaryDark : colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Map View or List View */}
      {viewMode === 'map' ? (
        <View style={styles.mapContainer}>
          {/* Full Screen Interactive Mapbox Canvas */}
          <InteractiveMap
            pois={filteredPOIs}
            selectedPOI={selectedPOI}
            onSelectPOI={handleSelectPOI}
            onDeselectPOI={() => setSelectedPOI(null)}
            onRecenter={handleRecenter}
            activeRoute={activeRoute}
            userLocation={userLocation}
          />

          {/* Floating Search Bar & Filter Button Placed Inside the Map */}
          {!isNavigating ? (
            <View style={styles.floatingSearchCard}>
              <View style={styles.floatingSearchRow}>
                <View style={styles.floatingInputWrapper}>
                  <Ionicons name="search" size={16} color={colors.textMuted} style={{ marginRight: 6 }} />
                  <TextInput
                    style={styles.floatingInput}
                    placeholder="Search halal food, mosques, places..."
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Filter Button */}
                <TouchableOpacity
                  style={[
                    styles.floatingFilterBtn,
                    activeFilterCount > 0 && styles.floatingFilterBtnActive,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setFilterModalVisible(true)}
                >
                  <Ionicons
                    name="options"
                    size={17}
                    color={activeFilterCount > 0 ? '#FFFFFF' : colors.textPrimary}
                  />
                  {activeFilterCount > 0 && (
                    <View style={styles.filterBadgeMini}>
                      <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* Active Filter Chips strip inside floating search card */}
              {activeFilterCount > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.floatingChipsRow}
                >
                  {hasActiveCategory && (
                    <TouchableOpacity
                      style={styles.floatingChip}
                      onPress={() => setSelectedCategory('all')}
                    >
                      <Ionicons
                        name={activeCategoryObj ? activeCategoryObj.icon : 'grid'}
                        size={11}
                        color={colors.primary}
                      />
                      <Text style={styles.floatingChipText}>
                        {activeCategoryObj ? activeCategoryObj.label : selectedCategory}
                      </Text>
                      <Ionicons name="close-circle" size={12} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}

                  {hasActiveTier && (
                    <TouchableOpacity
                      style={[styles.floatingChip, { borderColor: activeTierObj ? activeTierObj.badgeBorder : colors.border }]}
                      onPress={() => setSelectedTier('all')}
                    >
                      <Ionicons
                        name={activeTierObj ? activeTierObj.icon : 'shield'}
                        size={11}
                        color={activeTierObj ? activeTierObj.textColor : colors.primary}
                      />
                      <Text style={styles.floatingChipText}>
                        {activeTierObj ? activeTierObj.shortLabel : selectedTier}
                      </Text>
                      <Ionicons name="close-circle" size={12} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.clearChip}
                    onPress={() => {
                      setSelectedCategory('all');
                      setSelectedTier('all');
                    }}
                  >
                    <Text style={styles.clearChipText}>Clear All</Text>
                  </TouchableOpacity>
                </ScrollView>
              )}
            </View>
          ) : (
            /* Active Turn-by-Turn GPS Navigation Floating Banner */
            <View style={styles.floatingNavCard}>
              <View style={styles.navTopRow}>
                <View style={styles.navManeuverBox}>
                  <Ionicons name="navigate" size={22} color="#FCD34D" />
                </View>
                <View style={styles.navTextCol}>
                  <Text style={styles.navNextInstruction} numberOfLines={1}>
                    {activeRoute.steps?.[0]?.instruction || `Navigating to ${activeRoute.destination?.name}`}
                  </Text>
                  <Text style={styles.navMetaText}>
                    {activeRoute.distanceKm} km • {activeRoute.durationMinutes} mins • {activeRoute.summary}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.exitNavBtn}
                  activeOpacity={0.8}
                  onPress={stopNavigation}
                >
                  <Ionicons name="close" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* Mode Selector */}
              <View style={styles.travelModesRow}>
                {[
                  { id: 'driving', label: 'Drive', icon: 'car-outline' },
                  { id: 'walking', label: 'Walk', icon: 'walk-outline' },
                  { id: 'cycling', label: 'Bike', icon: 'bicycle-outline' },
                ].map((mode) => {
                  const isSelected = transportationMode === mode.id;
                  return (
                    <TouchableOpacity
                      key={mode.id}
                      style={[styles.modePill, isSelected && styles.modePillActive]}
                      onPress={() => {
                        setTransportationMode(mode.id);
                        if (activeRoute.destination) {
                          startNavigation(activeRoute.destination, mode.id);
                        }
                      }}
                    >
                      <Ionicons
                        name={mode.icon}
                        size={12}
                        color={isSelected ? '#0F172A' : '#CBD5E1'}
                      />
                      <Text style={[styles.modePillText, isSelected && styles.modePillTextActive]}>
                        {mode.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Thumb-Zone Category Filter Bar at bottom of map */}
          {!isNavigating && selectedPOI === null && (
            <View style={styles.bottomThumbDock}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.floatingQuickPillsRow}
              >
                <TouchableOpacity
                  style={[styles.quickPill, selectedCategory === 'all' && styles.quickPillActive]}
                  onPress={() => setSelectedCategory('all')}
                >
                  <Text style={[styles.quickPillText, selectedCategory === 'all' && styles.quickPillTextActive]}>
                    All ({filteredPOIs.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.quickPill, selectedCategory === 'worship' && styles.quickPillActive]}
                  onPress={() => setSelectedCategory(selectedCategory === 'worship' ? 'all' : 'worship')}
                >
                  <Ionicons name="moon" size={12} color={selectedCategory === 'worship' ? '#FFFFFF' : colors.jade} />
                  <Text style={[styles.quickPillText, selectedCategory === 'worship' && styles.quickPillTextActive]}>
                    Mosques
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.quickPill, selectedCategory === 'dining' && styles.quickPillActive]}
                  onPress={() => setSelectedCategory(selectedCategory === 'dining' ? 'all' : 'dining')}
                >
                  <Ionicons name="restaurant" size={12} color={selectedCategory === 'dining' ? '#FFFFFF' : colors.terracotta} />
                  <Text style={[styles.quickPillText, selectedCategory === 'dining' && styles.quickPillTextActive]}>
                    Halal Food
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.quickPill, selectedCategory === 'market' && styles.quickPillActive]}
                  onPress={() => setSelectedCategory(selectedCategory === 'market' ? 'all' : 'market')}
                >
                  <Ionicons name="cart" size={12} color={selectedCategory === 'market' ? '#FFFFFF' : colors.ochre} />
                  <Text style={[styles.quickPillText, selectedCategory === 'market' && styles.quickPillTextActive]}>
                    Souk
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.quickPill, selectedCategory === 'church' && styles.quickPillActive]}
                  onPress={() => setSelectedCategory(selectedCategory === 'church' ? 'all' : 'church')}
                >
                  <Ionicons name="flame" size={12} color={selectedCategory === 'church' ? '#FFFFFF' : colors.terracottaDark} />
                  <Text style={[styles.quickPillText, selectedCategory === 'church' && styles.quickPillTextActive]}>
                    Shrines
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.quickPill, selectedCategory === 'cultural' && styles.quickPillActive]}
                  onPress={() => setSelectedCategory(selectedCategory === 'cultural' ? 'all' : 'cultural')}
                >
                  <Ionicons name="business" size={12} color={selectedCategory === 'cultural' ? '#FFFFFF' : colors.tealDeep} />
                  <Text style={[styles.quickPillText, selectedCategory === 'cultural' && styles.quickPillTextActive]}>
                    Heritage
                  </Text>
                </TouchableOpacity>

                {userPersona === 'christian_pilgrim' ? (
                  <TouchableOpacity
                    style={styles.quickQiblaPill}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('PlaceDetail', { poiId: 'poi-fort-pilar-shrine' })}
                  >
                    <Ionicons name="flame" size={12} color={colors.terracottaDark} />
                    <Text style={styles.quickQiblaPillText}>
                      Fort Pilar {nextMass ? nextMass.time : '12:15'}
                    </Text>
                  </TouchableOpacity>
                ) : userPersona !== 'foreign_tourist' ? (
                  <TouchableOpacity
                    style={styles.quickQiblaPill}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('QiblaCompass')}
                  >
                    <Ionicons name="compass" size={12} color={colors.tealDeep} />
                    <Text style={styles.quickQiblaPillText}>
                      Qibla {qiblaBearing ? `${Math.round(qiblaBearing)}°` : '291°'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </ScrollView>
            </View>
          )}

          {/* Interactive Slide-Out Map Place Information Modal */}
          <MapPlaceBottomSheet
            poi={selectedPOI}
            visible={selectedPOI !== null}
            onClose={() => setSelectedPOI(null)}
            onViewDetails={(poi) => handleOpenDetail(poi)}
            onStartRoute={(poi) => handleStartRoute(poi)}
            isNavigatingToThis={activeRoute && activeRoute.destination?.id === selectedPOI?.id}
          />
        </View>
      ) : (
        /* List View Mode */
        <View style={styles.listViewContainer}>
          <FlatList
            data={filteredPOIs}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <POICard poi={item} onPress={() => handleOpenDetail(item)} />
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No matching places</Text>
                <Text style={styles.emptySubtitle}>
                  Try adjusting your search or filters.
                </Text>
              </View>
            }
          />
        </View>
      )}

      {/* Comprehensive Bottom Sheet Filter Modal */}
      <FilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        selectedCategory={selectedCategory}
        selectedTier={selectedTier}
        onApplyFilters={handleApplyFilters}
        matchingCount={filteredPOIs.length}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  topNavHeader: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.3,
  },
  brandSub: {
    color: colors.accent,
    fontWeight: '600',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prayerHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tealDeep,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(224, 169, 59, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  prayerPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.borderLight,
    borderRadius: 16,
    padding: 2,
  },
  toggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
  },
  toggleBtnActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  floatingSearchCard: {
    position: 'absolute',
    top: 10,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 14,
    padding: 6,
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.8)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 90,
  },
  floatingSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  floatingInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    paddingHorizontal: 8,
    backgroundColor: colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  floatingInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  floatingFilterBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floatingFilterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBadgeMini: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: colors.terracottaDark,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bottomThumbDock: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 84,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 75,
  },
  floatingQuickPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  quickPillActive: {
    backgroundColor: colors.tealDeep,
    borderColor: colors.tealDeep,
  },
  quickPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  quickPillTextActive: {
    color: '#FFFFFF',
  },
  quickQiblaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  quickQiblaPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  floatingChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  floatingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  floatingChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  clearChip: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  clearChipText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.danger,
  },
  floatingNavCard: {
    position: 'absolute',
    top: 10,
    left: 14,
    right: 14,
    backgroundColor: colors.tealDeep,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: colors.accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 90,
    gap: 8,
  },
  navTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navManeuverBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(224, 169, 59, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTextCol: {
    flex: 1,
  },
  navNextInstruction: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  navMetaText: {
    fontSize: 11,
    color: '#CBD5E1',
    marginTop: 2,
    fontWeight: '600',
  },
  exitNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  travelModesRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  modePillActive: {
    backgroundColor: colors.accent,
  },
  modePillText: {
    fontSize: 10,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  modePillTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  listViewContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 260,
  },
});
