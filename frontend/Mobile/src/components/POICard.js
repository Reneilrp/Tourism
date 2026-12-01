import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { formatDistance } from '../utils/qibla';
import HalalBadge from './HalalBadge';
import { useApp } from '../context/AppContext';
import { resolvePoiImage } from '../utils/imageSource';

export default function POICard({ poi, onPress, horizontal = false }) {
  const { isFavourite, toggleFavourite } = useApp();
  const isFav = isFavourite(poi.id);

  const keyAmenities = (poi.amenities || []).slice(0, 3);

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      style={[styles.card, horizontal && styles.cardHorizontal]}
      onPress={onPress}
    >
      <View style={[styles.imageContainer, horizontal && styles.imageContainerHorizontal]}>
        <Image source={resolvePoiImage(poi.image)} style={styles.image} resizeMode="cover" />
        <View style={styles.topBadgeRow}>
          <HalalBadge tier={poi.tier} size="small" />
          <TouchableOpacity
            style={styles.favButton}
            activeOpacity={0.8}
            onPress={(e) => {
              e.stopPropagation();
              toggleFavourite(poi.id);
            }}
          >
            <Ionicons
              name={isFav ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isFav ? colors.accent : colors.surface}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.distanceBadge}>
          <Ionicons name="navigate-outline" size={11} color="#FFFFFF" />
          <Text style={styles.distanceText}>{formatDistance(poi.distanceKm)}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={1}>
            {poi.name}
          </Text>
        </View>

        <Text style={styles.cuisineText} numberOfLines={1}>
          {poi.cuisine}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.ratingBox}>
            <Ionicons name="star" size={13} color="#E0A93B" />
            <Text style={styles.ratingText}>{(Number(poi.rating) || 5.0).toFixed(1)}</Text>
            <Text style={styles.reviewCountText}>({poi.reviewCount ?? 0})</Text>
          </View>
          <Text style={styles.dotSeparator}>•</Text>
          <Text style={styles.priceText}>{poi.priceRange || 'Free'}</Text>
          <Text style={styles.dotSeparator}>•</Text>
          <Text style={styles.hoursText} numberOfLines={1}>
            {(poi.hours || 'Open Daily').split('(')[0]}
          </Text>
        </View>

        {keyAmenities.length > 0 && (
          <View style={styles.amenityRow}>
            {keyAmenities.map((amenity) => (
              <View key={amenity.id} style={styles.amenityBadge}>
                <Ionicons name={amenity.icon || 'checkmark'} size={11} color={colors.primary} />
                <Text style={styles.amenityText} numberOfLines={1}>
                  {amenity.label}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHorizontal: {
    width: 280,
    marginBottom: 0,
    marginRight: 12,
  },
  imageContainer: {
    height: 140,
    width: '100%',
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  imageContainerHorizontal: {
    height: 120,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topBadgeRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  favButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  distanceText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    padding: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  cuisineText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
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
  reviewCountText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  dotSeparator: {
    color: colors.textMuted,
    fontSize: 10,
  },
  priceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  hoursText: {
    fontSize: 11,
    color: colors.textMuted,
    flex: 1,
  },
  amenityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  amenityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 3,
  },
  amenityText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primaryDark,
    maxWidth: 160,
  },
});
