import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { HALAL_TIERS } from '../data/tiers';
import { resolvePoiImage } from '../utils/imageSource';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.72;

export default function OverviewScreen({ navigation }) {
  const {
    allPOIs,
    recentPlaces,
    addToRecent,
    nextPrayer,
    nextMass,
    userPersona,
    isOffline,
    isLowBandwidth,
    syncOfflineData,
    setSelectedProvince,
  } = useApp();

  const handleOpenDetail = (poi) => {
    addToRecent(poi);
    navigation.navigate('PlaceDetail', { poiId: poi.id });
  };

  const handleSelectProvince = (prov) => {
    setSelectedProvince(prov);
    navigation.navigate('Map');
  };

  const safePOIs = Array.isArray(allPOIs) ? allPOIs : [];

  // Curated lists
  const recommendedPOIs = safePOIs
    .filter((p) => (Number(p?.rating) || 0) >= 4.8)
    .slice(0, 6);

  const mostVisitedPOIs = [...safePOIs]
    .sort((a, b) => (b?.reviewCount || 0) - (a?.reviewCount || 0))
    .slice(0, 6);

  const heritageMosques = safePOIs
    .filter((p) => p?.category === 'worship')
    .slice(0, 5);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Brand Header */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.brandGroup}>
            <View style={styles.logoIconBox}>
              <Ionicons name="compass" size={20} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.brandTitle}>
                Safar<Text style={styles.brandAccent}>Go</Text>
              </Text>
              <Text style={styles.brandSub}>Zamboanga Halal & Heritage Guide</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.prayerBadge}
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
              size={14}
              color={userPersona === 'christian_pilgrim' ? colors.terracotta : colors.ochre}
            />
            <View>
              <Text style={styles.prayerBadgeLabel}>
                {userPersona === 'christian_pilgrim'
                  ? 'Next Shrine Mass'
                  : userPersona === 'foreign_tourist'
                  ? 'Explorer Mode'
                  : 'Next Prayer'}
              </Text>
              <Text style={styles.prayerBadgeTime}>
                {userPersona === 'christian_pilgrim'
                  ? nextMass
                    ? `${nextMass.name} ${nextMass.time}`
                    : 'Fort Pilar 12:15'
                  : userPersona === 'foreign_tourist'
                  ? 'Zamboanga Guide'
                  : nextPrayer
                  ? `${nextPrayer.name} ${nextPrayer.time}`
                  : 'Prayers'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Low-Bandwidth Mode Indicator (Only shown if offline/poor connectivity) */}
        {(isLowBandwidth || isOffline) && (
          <TouchableOpacity
            style={styles.offlineBanner}
            activeOpacity={0.8}
            onPress={syncOfflineData}
          >
            <Ionicons name="cloud-offline" size={14} color="#D97706" />
            <Text style={styles.offlineBannerText}>
              Low-Bandwidth Mode • Local Cache Active (Tap to Sync)
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Quick Search & Tourist Action Bar */}
        <View style={styles.heroCard}>
          <View style={styles.heroTextCol}>
            <Text style={styles.heroSubtitle}>DISCOVER WESTERN MINDANAO</Text>
            <Text style={styles.heroTitle}>Authentic Halal Cuisine & Sacred Mosques</Text>
          </View>

          <TouchableOpacity
            style={styles.heroSearchBar}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Map')}
          >
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <Text style={styles.heroSearchPlaceholder}>
              Search mosques, Halal eateries, heritage sites...
            </Text>
          </TouchableOpacity>

          <View style={styles.quickActionGrid}>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => navigation.navigate('Map')}
            >
              <View style={[styles.quickIconCircle, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="map" size={18} color={colors.tealDeep} />
              </View>
              <Text style={styles.quickActionLabel}>Explore Map</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => navigation.navigate('Concierge')}
            >
              <View style={[styles.quickIconCircle, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="sparkles" size={18} color={colors.terracotta} />
              </View>
              <Text style={styles.quickActionLabel}>Ask Gemini AI</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => navigation.navigate('QiblaCompass')}
            >
              <View style={[styles.quickIconCircle, { backgroundColor: colors.tier1Light }]}>
                <Ionicons name="compass" size={18} color={colors.jade} />
              </View>
              <Text style={styles.quickActionLabel}>Qibla Compass</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => navigation.navigate('Favourites')}
            >
              <View style={[styles.quickIconCircle, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="bookmark" size={18} color={colors.ochre} />
              </View>
              <Text style={styles.quickActionLabel}>Saved Places</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 1: Recommended For You */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>🌟 Recommended For You</Text>
              <Text style={styles.sectionSubtitle}>Highest-rated Halal establishments & sacred sites</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Map')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {recommendedPOIs.map((poi) => {
              const tierInfo = HALAL_TIERS[poi.tier] || HALAL_TIERS.tier1;
              return (
                <TouchableOpacity
                  key={poi.id}
                  style={styles.placeCard}
                  activeOpacity={0.85}
                  onPress={() => handleOpenDetail(poi)}
                >
                  <Image source={resolvePoiImage(poi.image)} style={styles.cardImage} />
                  <View style={[styles.tierTag, { backgroundColor: tierInfo.badgeBg }]}>
                    <Ionicons name={tierInfo.icon} size={11} color={tierInfo.textColor} />
                    <Text style={[styles.tierTagText, { color: tierInfo.textColor }]}>
                      {tierInfo.shortLabel}
                    </Text>
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {poi.name}
                    </Text>
                    <Text style={styles.cardCuisine} numberOfLines={1}>
                      {poi.cuisine || poi.address}
                    </Text>

                    <View style={styles.cardFooter}>
                      <View style={styles.ratingBox}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={styles.ratingText}>{(Number(poi?.rating) || 5.0).toFixed(1)}</Text>
                        <Text style={styles.reviewCount}>({poi.reviewCount})</Text>
                      </View>
                      <Text style={styles.provinceText}>📍 {poi.province || 'Zamboanga'}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Section 2: Most Visited & Popular */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>🔥 Most Popular & Visited</Text>
              <Text style={styles.sectionSubtitle}>Must-visit tourist attractions across ZAMBASULTA</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Map')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {mostVisitedPOIs.map((poi) => (
              <TouchableOpacity
                key={poi.id}
                style={styles.placeCard}
                activeOpacity={0.85}
                onPress={() => handleOpenDetail(poi)}
              >
                <Image source={resolvePoiImage(poi.image)} style={styles.cardImage} />
                <View style={styles.visitedPill}>
                  <Text style={styles.visitedPillText}>🏆 {poi.reviewCount}+ Pilgrims</Text>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {poi.name}
                  </Text>
                  <Text style={styles.cardCuisine} numberOfLines={1}>
                    {poi.cuisine || poi.address}
                  </Text>

                  <View style={styles.cardFooter}>
                    <View style={styles.ratingBox}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.ratingText}>{(Number(poi?.rating) || 5.0).toFixed(1)}</Text>
                    </View>
                    <Text style={styles.provinceText}>📍 {poi.province || 'Region IX'}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Section 3: Recently Viewed (If Available) */}
        {recentPlaces.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>🕒 Recently Viewed</Text>
                <Text style={styles.sectionSubtitle}>Pick up where you left off</Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {recentPlaces.map((poi) => (
                <TouchableOpacity
                  key={poi.id}
                  style={styles.recentMiniCard}
                  activeOpacity={0.85}
                  onPress={() => handleOpenDetail(poi)}
                >
                  <Image source={resolvePoiImage(poi.image)} style={styles.recentMiniImage} />
                  <View style={styles.recentMiniBody}>
                    <Text style={styles.recentMiniTitle} numberOfLines={1}>
                      {poi.name}
                    </Text>
                    <Text style={styles.recentMiniSub} numberOfLines={1}>
                      {poi.address || poi.province}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Section 4: Regional Island Destinations */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>🏝️ Explore By Province</Text>
              <Text style={styles.sectionSubtitle}>Direct travel portals into Western Mindanao</Text>
            </View>
          </View>

          <View style={styles.destinationsGrid}>
            {[
              { id: 'Zamboanga City', name: 'Zamboanga City', desc: 'Asia’s Latin City & Grand Mosques', icon: 'business' },
              { id: 'Basilan', name: 'Basilan Island', desc: 'Malamawi White Beach & Isabela', icon: 'boat' },
              { id: 'Sulu', name: 'Sulu Archipelago', desc: 'Historic Jolo & Coffee Heritage', icon: 'shield' },
              { id: 'Tawi-Tawi', name: 'Tawi-Tawi', desc: 'Simunul Mosque 1380 AD & Sitangkai', icon: 'compass' },
            ].map((dest) => (
              <TouchableOpacity
                key={dest.id}
                style={styles.destCard}
                activeOpacity={0.8}
                onPress={() => handleSelectProvince(dest.id)}
              >
                <View style={styles.destIconBox}>
                  <Ionicons name={dest.icon} size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.destName}>{dest.name}</Text>
                  <Text style={styles.destDesc} numberOfLines={1}>{dest.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  aheadScheduleCard: {
    marginHorizontal: 20,
    backgroundColor: '#F0F9FF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    gap: 10,
  },
  aheadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aheadTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aheadCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0369A1',
  },
  seaConditionBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  seaConditionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284C7',
  },
  aheadCardSubtitle: {
    fontSize: 11,
    color: '#0C4A6E',
  },
  aheadDeparturesList: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  aheadDepartureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aheadTime: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  aheadRoute: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  aheadMeta: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  aheadViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  aheadViewAllText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0284C7',
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHeader: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  brandAccent: {
    color: colors.accent,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  prayerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.tealDeep,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(224, 169, 59, 0.4)',
  },
  prayerBadgeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#D1FAE5',
  },
  prayerBadgeTime: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 8,
  },
  offlineBannerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
  },
  scrollContent: {
    paddingBottom: 92,
    gap: 24,
  },
  heroCard: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  heroSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  heroSearchPlaceholder: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  heroTextCol: {
    gap: 2,
  },
  heroSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.primary,
  },
  heroTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  quickActionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickActionBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  quickIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  horizontalList: {
    paddingHorizontal: 20,
    gap: 14,
  },
  placeCard: {
    width: CARD_WIDTH,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardImage: {
    width: '100%',
    height: 125,
    backgroundColor: colors.borderLight,
  },
  tierTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tierTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  visitedPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  visitedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardBody: {
    padding: 12,
    gap: 4,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardCuisine: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  reviewCount: {
    fontSize: 10,
    color: colors.textMuted,
  },
  provinceText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  recentMiniCard: {
    width: 200,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  recentMiniImage: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  recentMiniBody: {
    flex: 1,
  },
  recentMiniTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  recentMiniSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  destinationsGrid: {
    paddingHorizontal: 20,
    gap: 10,
  },
  destCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  destIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  destDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
});
