import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import {
  calculateDistanceKm,
  formatDistance,
  GRAND_MOSQUE_ZAMBOANGA,
} from '../utils/qibla';

let Magnetometer = null;
try {
  Magnetometer = require('expo-sensors').Magnetometer;
} catch {
  // Graceful fallback for non-native / test environments
}

export default function QiblaCompassScreen({ navigation }) {
  const { userLocation, qiblaBearing, prayerTimes, nextPrayer, startNavigation, allPOIs } = useApp();
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [hasCompassSensor, setHasCompassSensor] = useState(false);

  // Subscribe to hardware Magnetometer sensor
  useEffect(() => {
    let subscription = null;
    let isMounted = true;

    async function subscribeMagnetometer() {
      try {
        if (Magnetometer && typeof Magnetometer.isAvailableAsync === 'function') {
          const isAvailable = await Magnetometer.isAvailableAsync();
          if (isAvailable && isMounted) {
            setHasCompassSensor(true);
            if (typeof Magnetometer.setUpdateInterval === 'function') {
              Magnetometer.setUpdateInterval(100);
            }
            subscription = Magnetometer.addListener((data) => {
              if (!data) return;
              const { x, y } = data;
              let angle = Math.atan2(-x, y) * (180 / Math.PI);
              angle = (angle + 360) % 360;
              if (isMounted) {
                setDeviceHeading(Math.round(angle));
              }
            });
          }
        }
      } catch {
        // Fallback in simulators / airplane mode without sensor hardware
      }
    }

    subscribeMagnetometer();

    return () => {
      isMounted = false;
      if (subscription && typeof subscription.remove === 'function') {
        subscription.remove();
      }
    };
  }, []);

  const userLat = (userLocation && userLocation.latitude < 10) ? userLocation.latitude : 6.9147;
  const userLng = (userLocation && userLocation.longitude > 121) ? userLocation.longitude : 122.0600;

  // Live distance from WMSU to Sadik Grand Mosque (Mercedes)
  const distanceToGrandMosque = calculateDistanceKm(
    userLat,
    userLng,
    GRAND_MOSQUE_ZAMBOANGA.latitude,
    GRAND_MOSQUE_ZAMBOANGA.longitude
  );

  // Needle angle for Qibla
  const relativeAngle = (qiblaBearing - deviceHeading + 360) % 360;
  const isAligned = Math.abs(relativeAngle) < 3 || Math.abs(relativeAngle - 360) < 3;

  const handleNavigateToGrandMosque = async () => {
    const sadikPOI = (allPOIs || []).find((p) => p.id === 'poi-sadik-grand-mosque') || {
      id: 'poi-sadik-grand-mosque',
      name: GRAND_MOSQUE_ZAMBOANGA.name,
      latitude: GRAND_MOSQUE_ZAMBOANGA.latitude,
      longitude: GRAND_MOSQUE_ZAMBOANGA.longitude,
      category: 'worship',
      tier: 'tier1',
    };
    await startNavigation(sadikPOI);
    navigation.navigate('MainTabs', { screen: 'Map' });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Qibla & Prayer Services</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Qibla Compass Dial */}
        <View style={styles.compassSection}>
          <View style={[styles.compassDial, isAligned && styles.compassDialAligned]}>
            {/* Cardinal Marks */}
            <Text style={styles.cardinalNorth}>N</Text>
            <Text style={styles.cardinalEast}>E</Text>
            <Text style={styles.cardinalSouth}>S</Text>
            <Text style={styles.cardinalWest}>W</Text>

            {/* Dial Ring Marks */}
            <View style={styles.dialInnerRing} />

            {/* Needle */}
            <View
              style={[
                styles.needleContainer,
                { transform: [{ rotate: `${relativeAngle}deg` }] },
              ]}
            >
              <View style={styles.needlePointer}>
                <Ionicons name="location" size={26} color={colors.accent} />
                <View style={styles.kaabaMiniBadge}>
                  <Text style={styles.kaabaMiniText}>Qibla</Text>
                </View>
              </View>
              <View style={styles.needleCenterPin} />
              <View style={styles.needleSouth} />
            </View>
          </View>

          {/* Alignment Status */}
          <View style={[styles.statusBadge, isAligned && styles.statusBadgeAligned]}>
            <Ionicons
              name={isAligned ? 'checkmark-circle' : 'compass-outline'}
              size={16}
              color={isAligned ? '#0B875B' : colors.textSecondary}
            />
            <Text style={[styles.statusText, isAligned && styles.statusTextAligned]}>
              {isAligned ? 'Aligned with Kaaba (Makkah)' : `Face direction ${qiblaBearing}° for prayer`}
            </Text>
          </View>

          {/* Astronomical Airplane-Mode HUD Strip */}
          <View style={styles.hudStrip}>
            <Ionicons
              name={hasCompassSensor ? 'compass' : 'airplane'}
              size={13}
              color="#0284C7"
            />
            <Text style={styles.hudStripText}>
              {hasCompassSensor
                ? `Astronomical HUD • Live Sensor ${deviceHeading}° • Calibrated to Kaaba`
                : 'Astronomical HUD • Airplane-Mode Ready (Spherical Azimuth to Mecca)'}
            </Text>
          </View>

          {/* Primary Metrics: Qibla Bearing + Distance to Biggest Mosque */}
          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <View style={styles.metricHeaderRow}>
                <Ionicons name="compass" size={14} color={colors.primary} />
                <Text style={styles.metricLabel}>Qibla Bearing</Text>
              </View>
              <Text style={styles.metricValue}>{qiblaBearing}°</Text>
              <Text style={styles.metricSub}>From True North</Text>
            </View>

            <TouchableOpacity
              style={[styles.metricCard, styles.metricCardHighlight]}
              activeOpacity={0.8}
              onPress={handleNavigateToGrandMosque}
            >
              <View style={styles.metricHeaderRow}>
                <Ionicons name="moon" size={14} color={colors.accent} />
                <Text style={[styles.metricLabel, { color: '#FCD34D' }]}>
                  Sadik Grand Mosque
                </Text>
              </View>
              <Text style={[styles.metricValue, { color: '#FFFFFF' }]}>
                {formatDistance(distanceToGrandMosque)}
              </Text>
              <Text style={[styles.metricSub, { color: '#CBD5E1' }]}>
                Biggest Mosque in Zamboanga ➔
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Featured Card: Sadik Grand Mosque in Zamboanga City (Mercedes) */}
        <View style={styles.grandMosqueFeatureCard}>
          <View style={styles.featureCardHeader}>
            <View style={styles.mosqueBadgePill}>
              <Ionicons name="sparkles" size={12} color="#D97706" />
              <Text style={styles.mosqueBadgeText}>Biggest Mosque in Zamboanga</Text>
            </View>
            <View style={styles.distanceTag}>
              <Ionicons name="navigate" size={11} color={colors.primary} />
              <Text style={styles.distanceTagText}>{formatDistance(distanceToGrandMosque)} away</Text>
            </View>
          </View>

          <Text style={styles.featureTitle}>Sadik Grand Mosque (Mercedes)</Text>
          <Text style={styles.featureAddress}>{GRAND_MOSQUE_ZAMBOANGA.address}</Text>

          <View style={styles.amenitiesQuickRow}>
            <View style={styles.quickPill}>
              <Ionicons name="water" size={12} color={colors.primary} />
              <Text style={styles.quickPillText}>Large Wudu Area</Text>
            </View>
            <View style={styles.quickPill}>
              <Ionicons name="people" size={12} color={colors.primary} />
              <Text style={styles.quickPillText}>Female Mezzanine</Text>
            </View>
            <View style={styles.quickPill}>
              <Ionicons name="snow" size={12} color={colors.primary} />
              <Text style={styles.quickPillText}>Air-Cooled Hall</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.navButton}
            activeOpacity={0.85}
            onPress={handleNavigateToGrandMosque}
          >
            <Ionicons name="navigate" size={16} color="#FFFFFF" />
            <Text style={styles.navButtonText}>Get Directions to Grand Mosque</Text>
          </TouchableOpacity>
        </View>

        {/* Daily Prayer Times Schedule */}
        <View style={styles.prayersSection}>
          <View style={styles.prayerHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Daily Prayer Timings</Text>
              <Text style={styles.dateSubtitle}>
                {prayerTimes ? prayerTimes.hijriDate : 'Synchronizing...'}
              </Text>
            </View>
            <View style={styles.aladhanTag}>
              <Ionicons name="sync-outline" size={11} color={colors.primary} />
              <Text style={styles.aladhanText}>Zamboanga Time</Text>
            </View>
          </View>

          <View style={styles.prayersGrid}>
            {[
              { name: 'Fajr', time: prayerTimes ? prayerTimes.fajr : '04:52', icon: 'sunny-outline' },
              { name: 'Sunrise', time: prayerTimes ? prayerTimes.sunrise : '05:58', icon: 'partly-sunny-outline' },
              { name: 'Dhuhr', time: prayerTimes ? prayerTimes.dhuhr : '12:08', icon: 'sunny' },
              { name: 'Asr', time: prayerTimes ? prayerTimes.asr : '15:20', icon: 'time-outline' },
              { name: 'Maghrib', time: prayerTimes ? prayerTimes.maghrib : '18:14', icon: 'cloudy-night-outline' },
              { name: 'Isha', time: prayerTimes ? prayerTimes.isha : '19:24', icon: 'moon-outline' },
            ].map((item) => {
              const isNext = nextPrayer && nextPrayer.name.toLowerCase() === item.name.toLowerCase();
              return (
                <View
                  key={item.name}
                  style={[styles.prayerRowItem, isNext && styles.prayerRowItemNext]}
                >
                  <View style={styles.prayerNameGroup}>
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={isNext ? colors.accent : colors.primaryDark}
                    />
                    <Text
                      style={[styles.prayerRowName, isNext && styles.prayerRowNameNext]}
                    >
                      {item.name}
                    </Text>
                  </View>
                  <View style={styles.timeGroup}>
                    <Text
                      style={[styles.prayerRowTime, isNext && styles.prayerRowTimeNext]}
                    >
                      {item.time}
                    </Text>
                    {isNext && (
                      <View style={styles.nextBadge}>
                        <Text style={styles.nextBadgeText}>Next</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Footer Note */}
        <View style={styles.footerNote}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
          <Text style={styles.footerNoteText}>
            Qibla aligned from Zamboanga City (6.91° N, 122.08° E) to Makkah. Distance calculated directly to Mercedes Grand Mosque.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 92,
  },
  compassSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  compassDial: {
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: colors.tealDeep,
    borderWidth: 6,
    borderColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  compassDialAligned: {
    borderColor: colors.accent,
  },
  dialInnerRing: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderStyle: 'dashed',
  },
  cardinalNorth: {
    position: 'absolute',
    top: 10,
    fontSize: 14,
    fontWeight: '800',
    color: '#EF4444',
  },
  cardinalEast: {
    position: 'absolute',
    right: 12,
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  cardinalSouth: {
    position: 'absolute',
    bottom: 10,
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  cardinalWest: {
    position: 'absolute',
    left: 12,
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  needleContainer: {
    position: 'absolute',
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needlePointer: {
    position: 'absolute',
    top: 0,
    alignItems: 'center',
  },
  kaabaMiniBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: -4,
  },
  kaabaMiniText: {
    color: '#0F172A',
    fontSize: 9,
    fontWeight: '800',
  },
  needleCenterPin: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: colors.accent,
    zIndex: 10,
  },
  needleSouth: {
    position: 'absolute',
    bottom: 10,
    width: 4,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  statusBadgeAligned: {
    backgroundColor: '#E3FCEF',
    borderColor: '#0B875B',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  statusTextAligned: {
    color: '#075E3D',
  },
  hudStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  hudStripText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0369A1',
  },
  metricsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginTop: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  metricCardHighlight: {
    backgroundColor: '#074834',
    borderColor: '#0B6E4F',
  },
  metricHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 4,
  },
  metricSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  grandMosqueFeatureCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  featureCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  mosqueBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  mosqueBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  distanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  distanceTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  featureAddress: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  amenitiesQuickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  quickPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  navButton: {
    backgroundColor: colors.primary,
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  prayersSection: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  prayerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  dateSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  aladhanTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  aladhanText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  prayersGrid: {
    gap: 8,
  },
  prayerRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  prayerRowItemNext: {
    backgroundColor: '#074834',
  },
  prayerNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prayerRowName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  prayerRowNameNext: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  timeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prayerRowTime: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  prayerRowTimeNext: {
    color: '#FCD34D',
    fontWeight: '800',
  },
  nextBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  nextBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0F172A',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  footerNoteText: {
    fontSize: 11,
    color: colors.textMuted,
    flex: 1,
    lineHeight: 16,
  },
});
