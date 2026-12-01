import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HALAL_TIERS } from '../data/tiers';
import { colors } from '../theme/colors';

const TIER_OPTIONS = [
  { id: 'all', label: 'All Halal Tiers', icon: 'shield-outline', color: colors.textSecondary },
  { id: 'tier1', label: 'Tier 1: Certified', icon: HALAL_TIERS.tier1.icon, color: HALAL_TIERS.tier1.textColor, bg: HALAL_TIERS.tier1.badgeBg },
  { id: 'tier2', label: 'Tier 2: Muslim-Owned', icon: HALAL_TIERS.tier2.icon, color: HALAL_TIERS.tier2.textColor, bg: HALAL_TIERS.tier2.badgeBg },
  { id: 'tier3', label: 'Tier 3: Halal Options', icon: HALAL_TIERS.tier3.icon, color: HALAL_TIERS.tier3.textColor, bg: HALAL_TIERS.tier3.badgeBg },
  { id: 'tier4', label: 'Tier 4: Vegan/Seafood', icon: HALAL_TIERS.tier4.icon, color: HALAL_TIERS.tier4.textColor, bg: HALAL_TIERS.tier4.badgeBg },
];

export default function TierFilterBar({ selectedTier, onSelectTier }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {TIER_OPTIONS.map((opt) => {
        const isSelected = selectedTier === opt.id;
        return (
          <TouchableOpacity
            key={opt.id}
            activeOpacity={0.7}
            style={[
              styles.pill,
              isSelected && styles.pillActive,
              opt.id !== 'all' && !isSelected && { backgroundColor: opt.bg, borderColor: 'transparent' },
            ]}
            onPress={() => onSelectTier(opt.id)}
          >
            <Ionicons
              name={opt.icon}
              size={14}
              color={isSelected ? colors.textInverse : opt.color}
            />
            <Text
              style={[
                styles.pillText,
                { color: isSelected ? colors.textInverse : opt.color },
                isSelected && styles.pillTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 5,
  },
  pillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  pillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
