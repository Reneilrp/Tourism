import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { POI_CATEGORIES, HALAL_TIERS, PROVINCES } from '../data/tiers';

const TIER_ITEMS = [
  {
    id: 'all',
    label: 'All Halal Tiers',
    desc: 'Show places from all certification tiers',
    icon: 'shield-outline',
    color: colors.textSecondary,
    badgeBg: colors.background,
  },
  {
    id: 'tier1',
    label: 'Tier 1: Certified Halal',
    desc: 'Officially verified by accredited authorities (JAKIM, MUIS, etc.)',
    icon: HALAL_TIERS.tier1.icon,
    color: HALAL_TIERS.tier1.textColor,
    badgeBg: HALAL_TIERS.tier1.badgeBg,
    borderColor: HALAL_TIERS.tier1.badgeBorder,
  },
  {
    id: 'tier2',
    label: 'Tier 2: Muslim-Owned',
    desc: '100% Halal kitchen with zero alcohol or pork',
    icon: HALAL_TIERS.tier2.icon,
    color: HALAL_TIERS.tier2.textColor,
    badgeBg: HALAL_TIERS.tier2.badgeBg,
    borderColor: HALAL_TIERS.tier2.badgeBorder,
  },
  {
    id: 'tier3',
    label: 'Tier 3: Halal Options',
    desc: 'Halal meat available with segregated preparation',
    icon: HALAL_TIERS.tier3.icon,
    color: HALAL_TIERS.tier3.textColor,
    badgeBg: HALAL_TIERS.tier3.badgeBg,
    borderColor: HALAL_TIERS.tier3.badgeBorder,
  },
  {
    id: 'tier4',
    label: 'Tier 4: Plant / Seafood',
    desc: 'Meat-free and alcohol-free vegetarian or pescatarian',
    icon: HALAL_TIERS.tier4.icon,
    color: HALAL_TIERS.tier4.textColor,
    badgeBg: HALAL_TIERS.tier4.badgeBg,
    borderColor: HALAL_TIERS.tier4.badgeBorder,
  },
];

export default function FilterModal({
  visible,
  onClose,
  selectedCategory,
  selectedTier,
  selectedProvince = 'all',
  onApplyFilters,
  matchingCount,
}) {
  const [tempCategory, setTempCategory] = useState(selectedCategory);
  const [tempTier, setTempTier] = useState(selectedTier);
  const [tempProvince, setTempProvince] = useState(selectedProvince);

  // Sync state when opened
  useEffect(() => {
    setTempCategory(selectedCategory);
    setTempTier(selectedTier);
    setTempProvince(selectedProvince);
  }, [visible, selectedCategory, selectedTier, selectedProvince]);

  const handleReset = () => {
    setTempCategory('all');
    setTempTier('all');
    setTempProvince('all');
  };

  const handleApply = () => {
    onApplyFilters(tempCategory, tempTier, tempProvince);
    onClose();
  };

  const activeCount =
    (tempCategory !== 'all' ? 1 : 0) +
    (tempTier !== 'all' ? 1 : 0) +
    (tempProvince !== 'all' ? 1 : 0);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <View style={styles.bottomSheet}>
          {/* Header Bar */}
          <View style={styles.header}>
            <View style={styles.dragHandle} />
            <View style={styles.headerTitleRow}>
              <View style={styles.titleWithCount}>
                <Text style={styles.headerTitle}>Filter Places</Text>
                {activeCount > 0 && (
                  <View style={styles.activePill}>
                    <Text style={styles.activePillText}>{activeCount} Active</Text>
                  </View>
                )}
              </View>

              <View style={styles.headerRightActions}>
                {activeCount > 0 && (
                  <TouchableOpacity onPress={handleReset} style={styles.resetBtn}>
                    <Text style={styles.resetBtnText}>Reset</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Scrollable Filters Sections */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Category 1: Place Types */}
            <View style={styles.section}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="grid-outline" size={16} color={colors.primary} />
                <Text style={styles.sectionTitle}>Place Category</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Select the type of establishment or facility
              </Text>

              <View style={styles.categoryGrid}>
                {POI_CATEGORIES.map((cat) => {
                  const isSelected = tempCategory === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      activeOpacity={0.75}
                      style={[
                        styles.categoryCard,
                        isSelected && styles.categoryCardSelected,
                      ]}
                      onPress={() => setTempCategory(cat.id)}
                    >
                      <View
                        style={[
                          styles.categoryIconCircle,
                          isSelected && styles.categoryIconCircleSelected,
                        ]}
                      >
                        <Ionicons
                          name={cat.icon}
                          size={18}
                          color={isSelected ? '#FFFFFF' : colors.primary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryCardLabel,
                          isSelected && styles.categoryCardLabelSelected,
                        ]}
                      >
                        {cat.label}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={colors.primary}
                          style={styles.categoryCheckmark}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Category 2: Halal Verification Tiers */}
            <View style={styles.section}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
                <Text style={styles.sectionTitle}>Halal Verification Tier</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Filter by audited certification standard and kitchen trust level
              </Text>

              <View style={styles.tiersList}>
                {TIER_ITEMS.map((tier) => {
                  const isSelected = tempTier === tier.id;
                  return (
                    <TouchableOpacity
                      key={tier.id}
                      activeOpacity={0.75}
                      style={[
                        styles.tierCard,
                        isSelected && styles.tierCardSelected,
                        tier.id !== 'all' && !isSelected && { backgroundColor: tier.badgeBg },
                      ]}
                      onPress={() => setTempTier(tier.id)}
                    >
                      <View style={styles.tierLeftContent}>
                        <View
                          style={[
                            styles.tierIconBox,
                            {
                              backgroundColor: isSelected
                                ? colors.primary
                                : tier.id === 'all'
                                ? colors.background
                                : '#FFFFFF',
                            },
                          ]}
                        >
                          <Ionicons
                            name={tier.icon}
                            size={18}
                            color={isSelected ? '#FFFFFF' : tier.color}
                          />
                        </View>
                        <View style={styles.tierTextCol}>
                          <Text
                            style={[
                              styles.tierLabel,
                              isSelected && styles.tierLabelSelected,
                            ]}
                          >
                            {tier.label}
                          </Text>
                          <Text style={styles.tierDesc}>{tier.desc}</Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.radioCircle,
                          isSelected && styles.radioCircleSelected,
                        ]}
                      >
                        {isSelected && <View style={styles.radioDot} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Category 3: Province / Regional Scope */}
            <View style={styles.section}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="map-outline" size={16} color={colors.primary} />
                <Text style={styles.sectionTitle}>Province & Region (ZAMBASULTA)</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Filter places by Western Mindanao province or island group
              </Text>

              <View style={styles.provinceWrap}>
                {PROVINCES.map((prov) => {
                  const isSelected = tempProvince === prov.id;
                  return (
                    <TouchableOpacity
                      key={prov.id}
                      activeOpacity={0.75}
                      style={[
                        styles.provincePill,
                        isSelected && styles.provincePillSelected,
                      ]}
                      onPress={() => setTempProvince(prov.id)}
                    >
                      <Text
                        style={[
                          styles.provincePillText,
                          isSelected && styles.provincePillTextSelected,
                        ]}
                      >
                        {prov.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom Apply Action */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.applyBtn}
              activeOpacity={0.85}
              onPress={handleApply}
            >
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.applyBtnText}>
                Apply Filters {matchingCount != null ? `(${matchingCount} Places)` : ''}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  bottomSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    alignItems: 'center',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  titleWithCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  activePill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resetBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 22,
  },
  section: {
    gap: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 8,
    position: 'relative',
  },
  categoryCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  categoryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIconCircleSelected: {
    backgroundColor: colors.primary,
  },
  categoryCardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  categoryCardLabelSelected: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
  categoryCheckmark: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  tiersList: {
    gap: 8,
  },
  tierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  tierCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  tierLeftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  tierIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tierTextCol: {
    flex: 1,
  },
  tierLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  tierLabelSelected: {
    color: colors.primaryDark,
  },
  tierDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  applyBtn: {
    backgroundColor: colors.primary,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  provinceWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  provincePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  provincePillSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  provincePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  provincePillTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
