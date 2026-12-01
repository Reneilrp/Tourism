import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function PrayerTimeHeader({ onOpenQibla }) {
  const { nextPrayer, qiblaBearing } = useApp();
  const [isMinimized, setIsMinimized] = useState(false);

  const toggleMinimize = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsMinimized(!isMinimized);
  };

  if (isMinimized) {
    return (
      <View style={styles.floatingWrapperMinimized}>
        <TouchableOpacity
          style={styles.minimizedPill}
          activeOpacity={0.85}
          onPress={toggleMinimize}
        >
          <Ionicons name="moon" size={14} color={colors.accent} />
          <Text style={styles.minimizedText}>
            {nextPrayer ? `${nextPrayer.name} ${nextPrayer.time}` : 'Prayers'}
          </Text>
          <Ionicons name="chevron-down" size={13} color="#CBD5E1" />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.floatingWrapper}>
      <View style={styles.capsule}>
        {/* Left: Prayer timing & countdown */}
        <TouchableOpacity
          style={styles.prayerInfoBtn}
          activeOpacity={0.8}
          onPress={onOpenQibla}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="moon" size={14} color={colors.accent} />
          </View>
          <View style={styles.prayerTextCol}>
            <Text style={styles.prayerLabel}>
              Next:{' '}
              <Text style={styles.prayerNameHighlight}>
                {nextPrayer ? nextPrayer.name : 'Synchronizing...'}
              </Text>
              <Text style={styles.prayerTimeText}> {nextPrayer ? nextPrayer.time : ''}</Text>
            </Text>
            <Text style={styles.prayerCountdown}>
              {nextPrayer?.countdown ? `Starts ${nextPrayer.countdown}` : 'Zamboanga Schedule'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Right Actions: Qibla & Minimize Toggle */}
        <View style={styles.actionsGroup}>
          <TouchableOpacity
            style={styles.qiblaShortcutBtn}
            activeOpacity={0.8}
            onPress={onOpenQibla}
          >
            <Ionicons name="compass" size={14} color={colors.accent} />
            <Text style={styles.qiblaDegreeText}>{qiblaBearing}°</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.minimizeBtn}
            activeOpacity={0.7}
            onPress={toggleMinimize}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-up" size={14} color="#CBD5E1" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default PrayerTimeHeader;

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    top: 10,
    left: 14,
    right: 14,
    zIndex: 50,
  },
  floatingWrapperMinimized: {
    position: 'absolute',
    top: 10,
    left: 14,
    zIndex: 50,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(7, 72, 52, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(224, 169, 59, 0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 6,
  },
  prayerInfoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(224, 169, 59, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerTextCol: {
    flexDirection: 'column',
  },
  prayerLabel: {
    fontSize: 11,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  prayerNameHighlight: {
    color: '#FCD34D',
    fontWeight: '800',
  },
  prayerTimeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  prayerCountdown: {
    fontSize: 10,
    color: '#CBD5E1',
    marginTop: 0.5,
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  qiblaShortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  qiblaDegreeText: {
    color: '#FCD34D',
    fontSize: 10,
    fontWeight: '800',
  },
  minimizeBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minimizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(7, 72, 52, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(224, 169, 59, 0.4)',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  minimizedText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
