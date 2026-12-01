import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HALAL_TIERS } from '../data/tiers';

export default function HalalBadge({ tier, size = 'medium', showLabel = true, showCert = false, certBody }) {
  const tierInfo = HALAL_TIERS[tier] || HALAL_TIERS.tier1;

  const isSmall = size === 'small';
  const isLarge = size === 'large';

  const iconSize = isSmall ? 12 : isLarge ? 18 : 14;
  const fontSize = isSmall ? 11 : isLarge ? 14 : 12;

  return (
    <View style={[styles.container, isSmall && styles.containerSmall, isLarge && styles.containerLarge]}>
      <View
        style={[
          styles.badge,
          {
            backgroundColor: tierInfo.badgeBg,
            borderColor: tierInfo.badgeBorder,
          },
          isSmall && styles.badgeSmall,
          isLarge && styles.badgeLarge,
        ]}
      >
        <Ionicons name={tierInfo.icon} size={iconSize} color={tierInfo.textColor} />
        {showLabel && (
          <Text
            style={[
              styles.badgeText,
              { color: tierInfo.textColor, fontSize },
              isLarge && styles.badgeTextLarge,
            ]}
          >
            {isSmall ? tierInfo.shortLabel : tierInfo.label}
          </Text>
        )}
      </View>
      {showCert && certBody && (
        <Text style={styles.certBodyText} numberOfLines={1}>
          {certBody}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  containerSmall: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  containerLarge: {
    gap: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  badgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 3,
  },
  badgeLarge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  badgeText: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  badgeTextLarge: {
    fontWeight: '800',
  },
  certBodyText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontStyle: 'italic',
  },
});
