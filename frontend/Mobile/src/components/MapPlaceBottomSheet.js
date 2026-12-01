import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { formatDistance } from '../utils/qibla';
import HalalBadge from './HalalBadge';
import { useApp } from '../context/AppContext';
import { resolvePoiImage } from '../utils/imageSource';

const { width } = Dimensions.get('window');

export default function MapPlaceBottomSheet({
  poi,
  visible,
  onClose,
  onViewDetails,
  onStartRoute,
  isNavigatingToThis,
}) {
  const slideAnim = useRef(new Animated.Value(350)).current;
  const { isFavourite, toggleFavourite } = useApp();
  const [expandedBadges, setExpandedBadges] = useState(false);

  const isFav = poi ? isFavourite(poi.id) : false;

  useEffect(() => {
    setExpandedBadges(false);
    if (visible && poi) {
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 65,
        friction: 9,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 350,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, poi]);

  // Swipe down gesture to slide out
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 12,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 60 || gestureState.vy > 0.5) {
          Animated.timing(slideAnim, {
            toValue: 350,
            duration: 180,
            useNativeDriver: true,
          }).start(() => onClose());
        } else {
          Animated.spring(slideAnim, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  if (!poi) return null;

  const keyAmenities = (poi?.amenities || []).slice(0, 3);

  // Assemble all validation & accreditation badges
  const badgesList = [];

  // 1. Mandatory Halal Tier Badge (Certified / Muslim-Owned / Halal-Friendly)
  if (poi?.tier) {
    badgesList.push({
      key: 'tier',
      component: <HalalBadge key="tier" tier={poi.tier} size="small" />,
    });
  }

  // 2. Distance Indicator
  if (poi?.distanceKm !== undefined && poi?.distanceKm !== null) {
    badgesList.push({
      key: 'distance',
      component: (
        <View key="distance" style={styles.distanceBadge}>
          <Ionicons name="navigate" size={11} color={colors.primary} />
          <Text style={styles.distanceText}>
            {formatDistance(poi.distanceKm)} away
          </Text>
        </View>
      ),
    });
  }

  // 3. Top Recommended / Sponsored
  if (poi?.isPromoted) {
    badgesList.push({
      key: 'promoted',
      component: (
        <View key="promoted" style={[styles.distanceBadge, styles.promotedBadge]}>
          <Ionicons name="star" size={10} color="#D97706" />
          <Text style={[styles.distanceText, { color: '#B45309' }]}>
            {poi?.promotionTier === 'sponsored' ? 'Sponsored' : 'Top Recommended'}
          </Text>
        </View>
      ),
    });
  }

  // 4. Muslim-Friendly Verification
  if (poi?.isMuslimFriendly) {
    badgesList.push({
      key: 'muslim_friendly',
      component: (
        <View key="muslim_friendly" style={[styles.distanceBadge, styles.muslimFriendlyBadge]}>
          <Ionicons name="heart" size={10} color="#BE123C" />
          <Text style={[styles.distanceText, { color: '#BE123C' }]}>Muslim-Friendly</Text>
        </View>
      ),
    });
  }

  // 5. RA 9593 DOT Accreditation
  if (poi?.accreditationNumber || poi?.ra9593Compliant) {
    badgesList.push({
      key: 'ra9593',
      component: (
        <View key="ra9593" style={[styles.distanceBadge, styles.dotAccreditedBadge]}>
          <Ionicons name="shield-checkmark" size={10} color="#1D4ED8" />
          <Text style={[styles.distanceText, { color: '#1E40AF' }]}>RA 9593 DOT</Text>
        </View>
      ),
    });
  }

  const visibleBadges = expandedBadges ? badgesList : badgesList.slice(0, 2);
  const hiddenCount = badgesList.length - 2;

  return (
    <Animated.View
      style={[
        styles.bottomSheetContainer,
        {
          transform: [{ translateY: slideAnim }],
        },
      ]}
      {...panResponder.panHandlers}
    >
      {/* Drag Handle to slide out */}
      <View style={styles.dragHandleContainer}>
        <View style={styles.dragHandle} />
      </View>

      <View style={styles.card}>
        {/* Top Header Row with Badges, Close and Bookmark buttons */}
        <View style={styles.cardHeader}>
          <View style={styles.badgeRowContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.badgeRow}
            >
              {visibleBadges.map((b) => b.component)}

              {badgesList.length > 2 && (
                <TouchableOpacity
                  style={styles.moreBadgesBtn}
                  activeOpacity={0.7}
                  onPress={() => setExpandedBadges(!expandedBadges)}
                  accessibilityLabel={expandedBadges ? 'Show fewer badges' : `Show ${hiddenCount} more badges`}
                >
                  <Text style={styles.moreBadgesText}>
                    {expandedBadges ? 'Less' : `+${hiddenCount} more`}
                  </Text>
                  <Ionicons
                    name={expandedBadges ? 'chevron-back' : 'ellipsis-horizontal'}
                    size={11}
                    color={colors.tealDeep}
                  />
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          <View style={styles.headerRightButtons}>
            <TouchableOpacity
              style={styles.circleActionBtn}
              activeOpacity={0.7}
              onPress={() => poi && toggleFavourite(poi.id)}
            >
              <Ionicons
                name={isFav ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isFav ? colors.accent : colors.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.circleActionBtn}
              activeOpacity={0.7}
              onPress={onClose}
            >
              <Ionicons name="close" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Place Info Row */}
        <View style={styles.mainInfoRow}>
          <Image source={resolvePoiImage(poi?.image)} style={styles.thumbnail} />
          <View style={styles.mainTextCol}>
            <Text style={styles.title} numberOfLines={1}>
              {poi?.name}
            </Text>
            <Text style={styles.cuisine} numberOfLines={1}>
              {poi?.cuisine}
            </Text>

            <View style={styles.metaRow}>
              <View style={styles.ratingBox}>
                <Ionicons name="star" size={13} color="#E0A93B" />
                <Text style={styles.ratingText}>{(Number(poi?.rating) || 5.0).toFixed(1)}</Text>
                <Text style={styles.reviewCount}>({poi?.reviewCount ?? 0})</Text>
              </View>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.priceText}>{poi?.priceRange || 'Free'}</Text>
            </View>
          </View>
        </View>

        {/* Supplier Transparency Pill (if present) */}
        {poi?.supplierName ? (
          <View style={styles.supplierContainer}>
            <Ionicons name="cube-outline" size={12} color={colors.primary} />
            <Text style={styles.supplierLabelText} numberOfLines={1}>
              Halal Supply: <Text style={styles.supplierValueText}>{poi.supplierName} ({poi.supplierLocation || 'Zamboanga'})</Text>
            </Text>
          </View>
        ) : null}

        {/* Amenities Highlights */}
        {keyAmenities.length > 0 && (
          <View style={styles.amenitiesRow}>
            {keyAmenities.map((amenity) => (
              <View key={amenity.id} style={styles.amenityPill}>
                <Ionicons
                  name={amenity.icon || 'checkmark-circle'}
                  size={11}
                  color={colors.primary}
                />
                <Text style={styles.amenityText} numberOfLines={1}>
                  {amenity.label}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Action Buttons: Route & Details */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.routeBtn]}
            activeOpacity={0.85}
            onPress={() => onStartRoute(poi)}
          >
            <Ionicons
              name={isNavigatingToThis ? 'refresh-outline' : 'navigate'}
              size={15}
              color="#FFFFFF"
            />
            <Text style={styles.routeBtnText}>
              {isNavigatingToThis ? 'Recalculate Route' : 'Get Directions'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.detailsBtn]}
            activeOpacity={0.85}
            onPress={() => onViewDetails(poi)}
          >
            <Text style={styles.detailsBtnText}>View Details</Text>
            <Ionicons name="arrow-forward" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bottomSheetContainer: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    right: 14,
    zIndex: 100,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  badgeRowContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 6,
  },
  promotedBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  muslimFriendlyBadge: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  dotAccreditedBadge: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  moreBadgesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 3,
  },
  moreBadgesText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  headerRightButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  circleActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  mainInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  mainTextCol: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 19,
  },
  cuisine: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  reviewCount: {
    fontSize: 11,
    color: colors.textMuted,
  },
  dot: {
    color: colors.textMuted,
    fontSize: 10,
  },
  priceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  supplierContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 5,
    marginTop: 8,
  },
  supplierLabelText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    flex: 1,
  },
  supplierValueText: {
    fontWeight: '500',
    color: '#475569',
  },
  amenitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  amenityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  amenityText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primaryDark,
    maxWidth: 140,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  actionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  routeBtn: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  routeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  detailsBtn: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailsBtnText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
});
