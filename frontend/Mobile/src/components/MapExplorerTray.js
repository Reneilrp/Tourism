import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { formatDistance } from '../utils/qibla';
import HalalBadge from './HalalBadge';
import { resolvePoiImage } from '../utils/imageSource';

const { width } = Dimensions.get('window');

export default function MapExplorerTray({
  pois = [],
  selectedCategory,
  onSelectCategory,
  onSelectPOI,
  visible = true,
}) {
  const [activeTab, setActiveTab] = useState('nearest'); // 'nearest' | 'recommended'
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [needFilter, setNeedFilter] = useState('all'); // 'all' | 'worship' | 'dining' | 'muslim_friendly' | 'market'

  // Filter and sort items based on active tab and need filter
  const displayItems = useMemo(() => {
    let list = [...pois];

    // Need filter
    if (needFilter === 'worship') {
      list = list.filter((p) => p.category === 'worship');
    } else if (needFilter === 'dining') {
      list = list.filter((p) => p.category === 'dining');
    } else if (needFilter === 'muslim_friendly') {
      list = list.filter((p) => p.isMuslimFriendly || p.tier === 'tier3');
    } else if (needFilter === 'market') {
      list = list.filter((p) => p.category === 'market');
    }

    if (activeTab === 'nearest') {
      list.sort((a, b) => (a.distanceKm || 999) - (b.distanceKm || 999));
    } else {
      // Recommended: prioritize isPromoted, then high ratings
      list.sort((a, b) => {
        if (a.isPromoted && !b.isPromoted) return -1;
        if (!a.isPromoted && b.isPromoted) return 1;
        return (b.rating || 0) - (a.rating || 0);
      });
    }

    return list.slice(0, 10);
  }, [pois, activeTab, needFilter]);

  if (!visible) return null;

  if (isCollapsed) {
    return (
      <View style={styles.collapsedContainer}>
        <TouchableOpacity
          style={styles.expandButton}
          activeOpacity={0.85}
          onPress={() => setIsCollapsed(false)}
        >
          <View style={styles.expandDot} />
          <Ionicons name="compass" size={15} color={colors.primary} />
          <Text style={styles.expandText}>
            {activeTab === 'nearest' ? '📍 Nearest Places' : '⭐ Recommended Places'} ({pois.length})
          </Text>
          <Ionicons name="chevron-up" size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Header Strip: Tabs + Collapse Action */}
      <View style={styles.headerRow}>
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'nearest' && styles.tabBtnActive]}
            activeOpacity={0.8}
            onPress={() => setActiveTab('nearest')}
          >
            <Ionicons
              name="navigate"
              size={13}
              color={activeTab === 'nearest' ? '#FFFFFF' : colors.textSecondary}
            />
            <Text style={[styles.tabText, activeTab === 'nearest' && styles.tabTextActive]}>
              Nearest to You
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'recommended' && styles.tabBtnActive]}
            activeOpacity={0.8}
            onPress={() => setActiveTab('recommended')}
          >
            <Ionicons
              name="star"
              size={13}
              color={activeTab === 'recommended' ? '#FFFFFF' : colors.textSecondary}
            />
            <Text style={[styles.tabText, activeTab === 'recommended' && styles.tabTextActive]}>
              Top Recommended
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.collapseBtn}
          activeOpacity={0.7}
          onPress={() => setIsCollapsed(true)}
          accessibilityLabel="Collapse tray"
        >
          <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Quick Need Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.needsScroll}
      >
        {[
          { id: 'all', label: 'All', icon: 'apps-outline' },
          { id: 'worship', label: 'Mosques', icon: 'moon-outline' },
          { id: 'dining', label: 'Halal Dining', icon: 'restaurant-outline' },
          { id: 'muslim_friendly', label: 'Muslim-Friendly', icon: 'heart-outline' },
          { id: 'market', label: 'Souks & Markets', icon: 'cart-outline' },
        ].map((item) => {
          const isSelected = needFilter === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.needPill, isSelected && styles.needPillActive]}
              activeOpacity={0.8}
              onPress={() => setNeedFilter(item.id)}
            >
              <Ionicons
                name={item.icon}
                size={12}
                color={isSelected ? '#FFFFFF' : colors.textSecondary}
              />
              <Text style={[styles.needPillText, isSelected && styles.needPillTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Horizontal Cards Reel */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardsScroll}
        decelerationRate="fast"
        snapToInterval={248}
        snapToAlignment="start"
      >
        {displayItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="search-outline" size={20} color={colors.textMuted} />
            <Text style={styles.emptyText}>No establishments found in this category.</Text>
          </View>
        ) : (
          displayItems.map((poi) => (
            <TouchableOpacity
              key={poi.id}
              style={styles.poiCard}
              activeOpacity={0.9}
              onPress={() => onSelectPOI(poi)}
            >
              <Image source={resolvePoiImage(poi.image)} style={styles.cardImage} />

              <View style={styles.cardContent}>
                <View style={styles.cardTopRow}>
                  <HalalBadge tier={poi.tier} size="small" />
                  {poi.isPromoted ? (
                    <View style={styles.promotedBadge}>
                      <Text style={styles.promotedText}>★ TOP</Text>
                    </View>
                  ) : null}
                  {(poi.accreditationNumber || poi.ra9593Compliant) ? (
                    <View style={styles.dotBadge}>
                      <Text style={styles.dotText}>DOT</Text>
                    </View>
                  ) : null}
                  <View style={styles.distanceBadge}>
                    <Ionicons name="navigate" size={10} color={colors.primary} />
                    <Text style={styles.distanceText}>
                      {formatDistance(poi.distanceKm)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.poiName} numberOfLines={1}>
                  {poi.name}
                </Text>

                <Text style={styles.poiAddress} numberOfLines={1}>
                  {poi.address}
                </Text>

                {poi.supplierName ? (
                  <View style={styles.supplierBadge}>
                    <Text style={styles.supplierText} numberOfLines={1}>
                      📦 {poi.supplierName}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.cardFooter}>
                  <View style={styles.ratingBox}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.ratingText}>
                      {(Number(poi.rating) || 5.0).toFixed(1)}
                    </Text>
                  </View>

                  <View style={styles.viewOnMapPill}>
                    <Text style={styles.viewOnMapText}>View</Text>
                    <Ionicons name="arrow-forward" size={11} color={colors.primary} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 10,
    paddingBottom: 10,
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  collapsedContainer: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 5,
    gap: 8,
  },
  expandDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  expandText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 5,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  collapseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  needsScroll: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    gap: 6,
  },
  needPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  needPillActive: {
    backgroundColor: colors.tealDeep,
    borderColor: colors.tealDeep,
  },
  needPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  needPillTextActive: {
    color: '#FECB00',
  },
  cardsScroll: {
    paddingHorizontal: 12,
    gap: 10,
  },
  poiCard: {
    width: 238,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  cardImage: {
    width: '100%',
    height: 90,
    backgroundColor: '#F1F5F9',
  },
  cardContent: {
    padding: 9,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF1F5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  promotedBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  promotedText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#92400E',
  },
  dotBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  dotText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#1E40AF',
  },
  distanceText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
  },
  poiName: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
    marginBottom: 2,
  },
  poiAddress: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 4,
  },
  supplierBadge: {
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 6,
  },
  supplierText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#475569',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 6,
    marginTop: 2,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  viewOnMapPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF1F5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  viewOnMapText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
  },
  emptyCard: {
    width: width - 50,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
