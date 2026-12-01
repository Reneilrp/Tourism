import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { getPackages, submitPackageInquiry, getPackageVoucher } from '../services/api';
import { DEFAULT_PACKAGES } from '../data/packagesData';

// Approximate currency conversion rates
const CURRENCIES = {
  PHP: { symbol: '₱', rate: 1.0, label: 'PHP' },
  MYR: { symbol: 'RM', rate: 0.08, label: 'MYR' },
  USD: { symbol: '$', rate: 0.018, label: 'USD' },
};

export default function PackagesScreen({ navigation }) {
  const { isAuthenticated, currentUser, loginUser, currencyPreference, setCurrencyPreference } = useApp();
  const [packagesList, setPackagesList] = useState(DEFAULT_PACKAGES);
  const [selectedPkg, setSelectedPkg] = useState('package_a');
  const [currency, setCurrency] = useState(currencyPreference || 'PHP'); // 'PHP' | 'MYR' | 'USD'

  // Booking Inquiry Modal State
  const [bookingModalVisible, setBookingModalVisible] = useState(false);
  const [bookingPkg, setBookingPkg] = useState(null);
  const [paxCount, setPaxCount] = useState(2);
  const [activeGuestIdx, setActiveGuestIdx] = useState(0);
  const [travelDate, setTravelDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [guideLanguage, setGuideLanguage] = useState('English & Arabic');
  const [userRoleTag, setUserRoleTag] = useState('foreign_tourist');
  const [travelerName, setTravelerName] = useState(currentUser?.fullName || 'Ahmad bin Abdullah');
  const [travelerEmail, setTravelerEmail] = useState(currentUser?.email || 'ahmad.abdullah@gmail.com');
  const [travelerPhone, setTravelerPhone] = useState(currentUser?.phoneNumber || '+60 12 345 6789');
  const [nationality, setNationality] = useState(currentUser?.nationality || 'Malaysia / BIMP-EAGA');
  const [specialRequests, setSpecialRequests] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBookingRef, setConfirmedBookingRef] = useState(null);
  const [voucherData, setVoucherData] = useState(null);
  const [paymentChannel, setPaymentChannel] = useState('gcash'); // 'gcash' | 'maya' | 'credit_card' | 'landbank_official'
  const [soaSlipRef, setSoaSlipRef] = useState('LBP-DEP-2026-8819');

  // Dynamic Multi-Guest Manifest Roster
  const [tourists, setTourists] = useState([
    {
      full_name: currentUser?.fullName || 'Ahmad bin Abdullah',
      nickname: 'Ahmad',
      age: '45',
      gender: 'Male',
      address: 'Jalan Ampang, Kuala Lumpur, Malaysia',
      id_type: 'Passport',
      id_number: 'MY-A89214732',
      is_pwd: false,
      pwd_details: 'None',
      dietary_allergies: 'None (Strict Halal)',
      emergency_contact_name: 'Dr. Zulaikha Abdullah',
      emergency_contact_phone: '+60 12 998 1234',
    },
    {
      full_name: 'Siti Mariam binti Ismail',
      nickname: 'Mariam',
      age: '42',
      gender: 'Female',
      address: 'Jalan Ampang, Kuala Lumpur, Malaysia',
      id_type: 'Passport',
      id_number: 'MY-A89214733',
      is_pwd: false,
      pwd_details: 'None',
      dietary_allergies: 'Peanut allergy',
      emergency_contact_name: 'Ahmad bin Abdullah',
      emergency_contact_phone: '+60 12 345 6789',
    },
  ]);

  const handleSelectPax = (num) => {
    setPaxCount(num);
    if (activeGuestIdx >= num) {
      setActiveGuestIdx(0);
    }
    setTourists((prev) => {
      const next = [...prev];
      while (next.length < num) {
        const i = next.length;
        next.push({
          full_name: '',
          nickname: '',
          age: '28',
          gender: i % 2 === 0 ? 'Male' : 'Female',
          address: prev[0]?.address || 'Zamboanga City / ASEAN',
          id_type: 'Passport',
          id_number: '',
          is_pwd: false,
          pwd_details: 'None',
          dietary_allergies: 'None',
          emergency_contact_name: prev[0]?.full_name || travelerName,
          emergency_contact_phone: prev[0]?.emergency_contact_phone || travelerPhone,
        });
      }
      return next;
    });
  };

  const updateTouristField = (idx, field, val) => {
    setTourists((prev) => {
      const next = [...prev];
      if (!next[idx]) {
        next[idx] = {
          full_name: '',
          nickname: '',
          age: '30',
          gender: 'Male',
          address: '',
          id_type: 'Passport',
          id_number: '',
          is_pwd: false,
          pwd_details: 'None',
          dietary_allergies: 'None',
          emergency_contact_name: '',
          emergency_contact_phone: '',
        };
      }
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };

  useEffect(() => {
    async function loadLivePackages() {
      const live = await getPackages();
      if (live && live.length > 0) {
        const formatted = live.map((p) => ({
          ...p,
          code: p.code_label || p.code || 'PACKAGE',
          badgeColor: p.badge_color || '#0B6E4F',
          badgeBg: p.badge_bg || '#E8F5EE',
          price: `₱${Number(p.price_php).toLocaleString()}`,
          priceUnit: p.price_unit,
          idealFor: p.ideal_for,
        }));
        setPackagesList(formatted);
      }
    }
    loadLivePackages();
  }, []);

  const activePackage = packagesList.find((p) => (p.package_code || p.id) === selectedPkg) || packagesList[0];

  const formatPrice = (pricePhp) => {
    if (pricePhp === 0) return 'Free';
    const curr = CURRENCIES[currency] || CURRENCIES.PHP;
    const converted = Math.round(pricePhp * curr.rate);
    return `${curr.symbol}${converted.toLocaleString()}`;
  };

  const handleAction = (pkg) => {
    if (pkg.id === 'package_c' || pkg.package_code === 'package_c') {
      navigation.navigate('Map');
      return;
    }

    setBookingPkg(pkg);
    setConfirmedBookingRef(null);
    setBookingModalVisible(true);
  };

  const calculateFees = (basePrice) => {
    let fee = 0;
    if (paymentChannel === 'gcash' || paymentChannel === 'maya') {
      fee = Math.round(basePrice * 0.02 + 15);
    } else if (paymentChannel === 'credit_card') {
      fee = Math.round(basePrice * 0.035 + 15);
    } else {
      fee = 0;
    }
    return {
      base: basePrice,
      fee,
      total: basePrice + fee,
    };
  };

  const handleSubmitInquiry = async () => {
    const primaryName = tourists[0]?.full_name || travelerName;
    if (!primaryName.trim() || !travelerPhone.trim()) {
      Alert.alert('Required Fields', 'Please enter your name and contact phone.');
      return;
    }

    setIsSubmitting(true);
    try {
      const roster = tourists.slice(0, paxCount).map((t, idx) => ({
        ...t,
        full_name: t.full_name || (idx === 0 ? primaryName : `Guest ${idx + 1}`),
        age: parseInt(t.age, 10) || 30,
      }));

      const baseCost = (bookingPkg?.price_php || 0) * paxCount;
      const { fee, total } = calculateFees(baseCost);
      const isOnlineInstant = paymentChannel !== 'landbank_official';

      const payload = {
        package_code: bookingPkg?.package_code || bookingPkg?.id,
        user_name: primaryName,
        user_email: travelerEmail,
        user_phone: travelerPhone,
        user_nationality: nationality,
        user_role: userRoleTag,
        pax_count: paxCount,
        tourist_roster: roster,
        travel_date: travelDate,
        currency_preference: currency,
        guide_language_preference: guideLanguage,
        payment_channel: paymentChannel,
        payment_status: isOnlineInstant ? 'paid' : 'pending_verification',
        proof_of_payment_url: paymentChannel === 'landbank_official' ? 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80' : null,
        special_requests: specialRequests,
      };

      const result = await submitPackageInquiry(payload);
      const ref = result?.data?.booking_reference || `PKG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      setConfirmedBookingRef(ref);

      const v = await getPackageVoucher(ref);
      if (v && v.data) {
        setVoucherData(v.data);
      } else {
        setVoucherData({
          voucher_code: `VOUCH-${ref}`,
          booking_reference: ref,
          status: isOnlineInstant ? 'confirmed' : 'pending',
          payment_channel: paymentChannel,
          payment_reference: isOnlineInstant ? `PM-SIM-${Math.floor(100000 + Math.random() * 900000)}` : 'LBP-SOA-PENDING',
          total_amount_paid: total,
          auto_confirmed: isOnlineInstant,
          assembly_time: (bookingPkg && bookingPkg.is_prayer_aligned) ? '04:30 AM (Fajr Assembly / Taluksangay)' : '07:30 AM (City Tourism Reception)',
          pickup_location: 'Zamboanga City Hall Tourism Reception Desk / Accredited Hotel Terminal',
          reminder_alert: '⚠️ Departure in 3 days! Please present this digital voucher and manifest IDs at assembly.',
          assigned_guide: {
            name: 'Ustadz Yasser Al-Husseini',
            accreditation_number: 'DOT-IX-TG-2026-001',
            contact_phone: '+63 917 882 1100',
          },
        });
      }
    } catch {
      const fallbackRef = `PKG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      setConfirmedBookingRef(fallbackRef);
      setVoucherData({
        voucher_code: `VOUCH-${fallbackRef}`,
        booking_reference: fallbackRef,
        status: 'confirmed',
        payment_channel: paymentChannel,
        auto_confirmed: true,
        assembly_time: '04:30 AM (Fajr Assembly)',
        pickup_location: 'Zamboanga City Hall Tourism Reception Desk',
        reminder_alert: '⚠️ Departure in 3 days! Present digital voucher and manifest IDs at assembly.',
        assigned_guide: {
          name: 'City Tourism Dispatch Desk',
          accreditation_number: 'DOT-IX-DISPATCH',
          contact_phone: '+63 62 991 2656',
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Header & Currency Switcher */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.headerTitle}>Tour Packages & Experiences</Text>
            <Text style={styles.headerSubtitle}>
              Curated Halal travel, island transit & bilingual guide tiers
            </Text>
          </View>

          {/* Currency Switcher */}
          <View style={styles.currencyToggle}>
            {Object.keys(CURRENCIES).map((cKey) => (
              <TouchableOpacity
                key={cKey}
                style={[styles.currBtn, currency === cKey && styles.currBtnActive]}
                onPress={() => {
                  setCurrency(cKey);
                  if (setCurrencyPreference) setCurrencyPreference(cKey);
                }}
              >
                <Text style={[styles.currText, currency === cKey && styles.currTextActive]}>
                  {cKey}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Package Tabs Selector */}
        <View style={styles.tabSelector}>
          {packagesList.map((pkg) => {
            const key = pkg.package_code || pkg.id;
            const isSelected = selectedPkg === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.tabBtn, isSelected && styles.tabBtnActive]}
                onPress={() => setSelectedPkg(key)}
              >
                <Text style={[styles.tabBtnText, isSelected && styles.tabBtnTextActive]}>
                  {pkg.code || pkg.code_label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Active Package Hero Card */}
        <View style={styles.packageCard}>
          {/* Badge & Title */}
          <View style={[styles.badge, { backgroundColor: activePackage.badgeBg || '#E8F5EE' }]}>
            <Text style={[styles.badgeText, { color: activePackage.badgeColor || '#0B6E4F' }]}>
              {activePackage.badge}
            </Text>
          </View>

          <Text style={styles.pkgTitle}>{activePackage.title}</Text>
          <Text style={styles.pkgTagline}>{activePackage.tagline}</Text>

          {/* Pricing Box */}
          <View style={styles.priceContainer}>
            <View>
              <Text style={styles.priceAmount}>{formatPrice(activePackage.price_php)}</Text>
              <Text style={styles.priceSub}>
                {activePackage.priceUnit} {currency !== 'PHP' && `(approx. ₱${Number(activePackage.price_php).toLocaleString()})`}
              </Text>
            </View>
            <View style={styles.durationPill}>
              <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
              <Text style={styles.durationText}>{activePackage.duration}</Text>
            </View>
          </View>

          {/* Prayer-Aligned Schedule Notice */}
          {activePackage.is_prayer_aligned && (
            <View style={styles.prayerBanner}>
              <Ionicons name="moon" size={14} color={colors.terracottaDark} />
              <Text style={styles.prayerBannerText}>
                5 Canonical Prayer Times Aligned (Fajr to Isha) with Dedicated Mosque Stops
              </Text>
            </View>
          )}

          {/* Statutory Inclusions Matrix (Transportation, Fees, Activities, Attractions) */}
          {activePackage.inclusions_matrix && (
            <View style={styles.matrixBox}>
              <View style={styles.matrixHeaderRow}>
                <Ionicons name="shield-checkmark" size={15} color={colors.terracottaDark} />
                <Text style={styles.matrixTitle}>Statutory Package Inclusions</Text>
              </View>
              <View style={styles.matrixGrid}>
                <View style={styles.matrixItem}>
                  <Text style={styles.matrixItemTag}>🚗 Transportation</Text>
                  <Text style={styles.matrixItemText}>{activePackage.inclusions_matrix.transportation}</Text>
                </View>
                <View style={styles.matrixItem}>
                  <Text style={styles.matrixItemTag}>🎟️ Fees & Permits</Text>
                  <Text style={styles.matrixItemText}>{activePackage.inclusions_matrix.fees}</Text>
                </View>
                <View style={styles.matrixItem}>
                  <Text style={styles.matrixItemTag}>🎨 Activities</Text>
                  <Text style={styles.matrixItemText}>{activePackage.inclusions_matrix.activities}</Text>
                </View>
                <View style={styles.matrixItem}>
                  <Text style={styles.matrixItemTag}>🏛️ Attractions</Text>
                  <Text style={styles.matrixItemText}>{activePackage.inclusions_matrix.attractions}</Text>
                </View>
              </View>
            </View>
          )}

          {/* Prayer-Aligned Daily Schedule Timeline */}
          {activePackage.prayer_itinerary && activePackage.prayer_itinerary.length > 0 && (
            <View style={styles.itineraryCard}>
              <View style={styles.itineraryHeaderRow}>
                <Ionicons name="time-outline" size={15} color={colors.tealDeep} />
                <Text style={styles.itineraryTitle}>Daily Schedule & Prayer Stops</Text>
              </View>
              <View style={styles.timelineWrapper}>
                {activePackage.prayer_itinerary.map((stop, sIdx) => (
                  <View key={sIdx} style={styles.timelineRow}>
                    <View style={styles.timelineTimeBox}>
                      <Text style={styles.timelineTimeText}>{stop.time}</Text>
                      {stop.prayer ? (
                        <View style={styles.prayerBadge}>
                          <Ionicons name="moon" size={8} color="#FFFFFF" />
                          <Text style={styles.prayerBadgeText}>{stop.prayer}</Text>
                        </View>
                      ) : (
                        <View style={styles.tourBadge}>
                          <Text style={styles.tourBadgeText}>Activity</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.timelineLineCol}>
                      <View style={[styles.timelineDot, stop.prayer ? styles.timelineDotPrayer : styles.timelineDotActivity]} />
                      {sIdx < activePackage.prayer_itinerary.length - 1 && <View style={styles.timelineStem} />}
                    </View>
                    <View style={styles.timelineContent}>
                      <Text style={styles.timelineLocationText}>{stop.location}</Text>
                      <Text style={styles.timelineActivityText}>{stop.activity}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Inclusions List */}
          <View style={styles.inclusionsSection}>
            <Text style={styles.inclusionsTitle}>✨ What's Included:</Text>
            <View style={styles.inclusionsList}>
              {Array.isArray(activePackage.inclusions) &&
                activePackage.inclusions.map((item, idx) => (
                  <View key={idx} style={styles.inclusionItem}>
                    <View style={styles.inclusionIconCircle}>
                      <Ionicons name={item.icon || 'checkmark'} size={14} color={colors.primary} />
                    </View>
                    <Text style={styles.inclusionText}>{typeof item === 'string' ? item : item.text}</Text>
                  </View>
                ))}
            </View>
          </View>

          {/* Ideal For Box */}
          <View style={styles.idealForBox}>
            <Text style={styles.idealForLabel}>🎯 Best Suited For:</Text>
            <Text style={styles.idealForText}>{activePackage.idealFor}</Text>
          </View>

          {/* Action CTA Button */}
          <TouchableOpacity
            style={[
              styles.ctaBtn,
              (activePackage.id === 'package_c' || activePackage.package_code === 'package_c') && {
                backgroundColor: colors.primaryDark,
              },
            ]}
            activeOpacity={0.85}
            onPress={() => handleAction(activePackage)}
          >
            <Ionicons
              name={
                activePackage.id === 'package_c' || activePackage.package_code === 'package_c'
                  ? 'map'
                  : 'calendar'
              }
              size={16}
              color="#FFFFFF"
            />
            <Text style={styles.ctaBtnText}>
              {activePackage.id === 'package_c' || activePackage.package_code === 'package_c'
                ? 'Open DIY Route Builder (Free)'
                : `Inquire / Reserve ${activePackage.code || activePackage.code_label} (${formatPrice(activePackage.price_php)})`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Comparison Summary Table */}
        <View style={styles.comparisonCard}>
          <Text style={styles.compTitle}>Quick Comparison</Text>
          <View style={styles.compTable}>
            <View style={styles.compRowHeader}>
              <Text style={[styles.compCol, { flex: 1.2 }]}>Feature</Text>
              <Text style={styles.compCol}>Pkg A</Text>
              <Text style={styles.compCol}>Pkg B</Text>
              <Text style={styles.compCol}>Pkg C</Text>
            </View>
            {[
              { feat: 'Tour Guide', a: 'Dedicated', b: 'Audio App', c: 'Self' },
              { feat: 'Transfers & Fees', a: 'Private & Paid', b: 'Shuttle & Passes', c: 'Pay on Site' },
              { feat: 'Halal Meals', a: 'Reserved', b: '15% MSME Vouchers', c: 'Direct MSME' },
              { feat: 'Prayer Schedule', a: '5-Time Aligned', b: 'Qibla / Alerts', c: 'In-App Masjids' },
              { feat: 'Cost', a: formatPrice(6500), b: formatPrice(2400), c: 'Free' },
            ].map((row, rIdx) => (
              <View key={rIdx} style={styles.compRow}>
                <Text style={[styles.compCell, { flex: 1.2, fontWeight: '700' }]}>{row.feat}</Text>
                <Text style={styles.compCell}>{row.a}</Text>
                <Text style={styles.compCell}>{row.b}</Text>
                <Text style={[styles.compCell, { color: colors.primary, fontWeight: '800' }]}>{row.c}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* 📝 INTERACTIVE TOUR BOOKING INQUIRY MODAL */}
      <Modal
        visible={bookingModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setBookingModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.bookingModalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalIconBox}>
                  <Ionicons name="calendar" size={18} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>
                    {confirmedBookingRef ? 'Reservation Confirmed!' : `Reserve ${bookingPkg?.code || 'Package'}`}
                  </Text>
                  <Text style={styles.modalSub}>{bookingPkg?.title}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setBookingModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {confirmedBookingRef ? (
              /* Success & Digital Tour Confirmation Voucher View */
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.voucherScroll}>
                <View style={styles.successIconCircle}>
                  <Ionicons name="checkmark-circle" size={44} color="#0B6E4F" />
                </View>
                <Text style={styles.successTitle}>
                  {voucherData?.auto_confirmed ? 'Booking Auto-Confirmed!' : 'Reservation Registered!'}
                </Text>
                <Text style={styles.successSub}>
                  {voucherData?.auto_confirmed
                    ? 'Off-hours auto-confirmation executed via online payment gateway. Zero cash on-site verified.'
                    : 'Awaiting LandBank Statement of Account (SOA) clearance from City Tourism Treasury.'}
                </Text>

                {/* Digital Tour Confirmation Voucher Card */}
                <View style={styles.voucherCard}>
                  <View style={styles.voucherHeader}>
                    <View>
                      <Text style={styles.voucherCodeTitle}>DIGITAL TOUR VOUCHER</Text>
                      <Text style={styles.voucherCodeNum}>
                        {voucherData?.voucher_code || `VOUCH-${confirmedBookingRef}`}
                      </Text>
                    </View>
                    <View style={styles.voucherStatusPill}>
                      <Text style={styles.voucherStatusText}>
                        {voucherData?.auto_confirmed ? '✓ AUTO-CONFIRMED' : 'PENDING SOA'}
                      </Text>
                    </View>
                  </View>

                  {/* QR Code Simulation */}
                  <View style={styles.qrContainer}>
                    <Ionicons name="qr-code-outline" size={64} color={colors.tealDeep} />
                    <Text style={styles.qrPayloadText}>
                      VINTAGO://VERIFY/{confirmedBookingRef}/AUTH-2026
                    </Text>
                    <View style={styles.qrVerifiedBadge}>
                      <Ionicons name="shield-checkmark" size={10} color="#0B6E4F" />
                      <Text style={styles.qrVerifiedText}>Accredited Tourism Pass</Text>
                    </View>
                  </View>

                  {/* Departure Alert Box */}
                  <View style={styles.reminderCard}>
                    <Ionicons name="notifications" size={14} color={colors.terracottaDark} />
                    <Text style={styles.reminderCardText}>
                      {voucherData?.reminder_alert || '⚠️ Departure in 3 days! Please present this digital voucher at assembly.'}
                    </Text>
                  </View>

                  {/* Logistics Strip */}
                  <View style={styles.voucherDetailsGrid}>
                    <View style={styles.voucherDetailItem}>
                      <Text style={styles.voucherDetailLabel}>Tour Tier</Text>
                      <Text style={styles.voucherDetailVal}>{bookingPkg?.title}</Text>
                    </View>
                    <View style={styles.voucherDetailItem}>
                      <Text style={styles.voucherDetailLabel}>Travel Date & Assembly</Text>
                      <Text style={styles.voucherDetailVal}>
                        {travelDate} • {voucherData?.assembly_time || '04:30 AM Fajr assembly'}
                      </Text>
                    </View>
                    <View style={styles.voucherDetailItem}>
                      <Text style={styles.voucherDetailLabel}>Assembly Point</Text>
                      <Text style={styles.voucherDetailVal}>
                        Zamboanga City Hall Tourism Reception Desk / Accredited Hotel
                      </Text>
                    </View>
                    <View style={styles.voucherDetailItem}>
                      <Text style={styles.voucherDetailLabel}>Accredited Tour Guide</Text>
                      <Text style={styles.voucherDetailVal}>
                        {voucherData?.assigned_guide?.name || 'Ustadz Yasser Al-Husseini'} ({voucherData?.assigned_guide?.contact_phone || '+63 917 882 1100'})
                      </Text>
                    </View>
                    <View style={styles.voucherDetailItem}>
                      <Text style={styles.voucherDetailLabel}>Manifest Registered</Text>
                      <Text style={styles.voucherDetailVal}>
                        {paxCount} Guests (IDs & Emergency contacts registered)
                      </Text>
                    </View>
                    <View style={styles.voucherDetailItem}>
                      <Text style={styles.voucherDetailLabel}>Payment Channel & Fee</Text>
                      <Text style={styles.voucherDetailVal}>
                        {paymentChannel.toUpperCase()} • ₱{calculateFees((bookingPkg?.price_php || 0) * paxCount).total.toLocaleString()} Paid (Zero on-site cash)
                      </Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.doneBtn}
                  onPress={() => setBookingModalVisible(false)}
                >
                  <Text style={styles.doneBtnText}>Close & Return to Packages</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              /* Booking Form View */
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.formContent}>
                {/* Pax & Date Selector */}
                <View style={styles.formRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Number of Pax</Text>
                    <View style={styles.paxSelector}>
                      {[1, 2, 4, 6].map((num) => (
                        <TouchableOpacity
                          key={num}
                          style={[styles.paxBtn, paxCount === num && styles.paxBtnActive]}
                          onPress={() => handleSelectPax(num)}
                        >
                          <Text style={[styles.paxText, paxCount === num && styles.paxTextActive]}>
                            {num}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={{ flex: 1.2 }}>
                    <Text style={styles.inputLabel}>Travel Date</Text>
                    <TextInput
                      value={travelDate}
                      onChangeText={setTravelDate}
                      placeholder="YYYY-MM-DD"
                      style={styles.textInput}
                    />
                  </View>
                </View>

                {/* User Persona / Category */}
                <View>
                  <Text style={styles.inputLabel}>Traveler Persona / Classification</Text>
                  <View style={styles.personaRow}>
                    {[
                      { key: 'foreign_tourist', label: '🌏 Heritage / Foreign' },
                      { key: 'halal_tourist', label: '🕌 Halal Pilgrim' },
                      { key: 'christian_pilgrim', label: '⛪ Christian Pilgrim' },
                      { key: 'local_traveler', label: '🎒 Domestic' },
                    ].map((role) => (
                      <TouchableOpacity
                        key={role.key}
                        style={[styles.roleChip, userRoleTag === role.key && styles.roleChipActive]}
                        onPress={() => setUserRoleTag(role.key)}
                      >
                        <Text style={[styles.roleText, userRoleTag === role.key && styles.roleTextActive]}>
                          {role.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Guide Language Preference */}
                <View>
                  <Text style={styles.inputLabel}>Preferred Tour Guide Language</Text>
                  <View style={styles.personaRow}>
                    {['English & Arabic', 'Tausug & Chavacano', 'English & Malay', 'English Only'].map((lang) => (
                      <TouchableOpacity
                        key={lang}
                        style={[styles.roleChip, guideLanguage === lang && styles.roleChipActive]}
                        onPress={() => setGuideLanguage(lang)}
                      >
                        <Text style={[styles.roleText, guideLanguage === lang && styles.roleTextActive]}>
                          {lang}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Primary Booking Contact */}
                <View style={styles.formRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Lead Contact Email</Text>
                    <TextInput
                      value={travelerEmail}
                      onChangeText={setTravelerEmail}
                      keyboardType="email-address"
                      style={styles.textInput}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Lead Phone Number</Text>
                    <TextInput
                      value={travelerPhone}
                      onChangeText={setTravelerPhone}
                      keyboardType="phone-pad"
                      style={styles.textInput}
                    />
                  </View>
                </View>

                {/* 📋 PASSENGER MANIFEST & GUEST SAFETY ROSTER */}
                <View style={styles.rosterSection}>
                  <View style={styles.rosterHeader}>
                    <Ionicons name="people" size={16} color={colors.terracottaDark} />
                    <Text style={styles.rosterTitle}>Passenger Manifest ({paxCount} Guests)</Text>
                  </View>
                  <Text style={styles.rosterSubtitle}>
                    Mandatory guest details for LGU tourism registry, Coast Guard manifest, and passenger safety.
                  </Text>

                  {/* Guest Switcher Tabs */}
                  {paxCount > 1 && (
                    <View style={styles.guestTabsRow}>
                      {Array.from({ length: paxCount }).map((_, gIdx) => (
                        <TouchableOpacity
                          key={gIdx}
                          style={[styles.guestTabBtn, activeGuestIdx === gIdx && styles.guestTabBtnActive]}
                          onPress={() => setActiveGuestIdx(gIdx)}
                        >
                          <Text style={[styles.guestTabText, activeGuestIdx === gIdx && styles.guestTabTextActive]}>
                            {gIdx === 0 ? 'Lead Guest' : `Guest ${gIdx + 1}`}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  {/* Active Guest Roster Form */}
                  <View style={styles.guestCard}>
                    <View style={styles.formRow}>
                      <View style={{ flex: 1.3 }}>
                        <Text style={styles.inputLabel}>Full Legal Name *</Text>
                        <TextInput
                          value={tourists[activeGuestIdx]?.full_name || ''}
                          onChangeText={(val) => {
                            updateTouristField(activeGuestIdx, 'full_name', val);
                            if (activeGuestIdx === 0) setTravelerName(val);
                          }}
                          placeholder="As stated on ID/Passport"
                          style={styles.textInput}
                        />
                      </View>
                      <View style={{ flex: 0.7 }}>
                        <Text style={styles.inputLabel}>Nickname</Text>
                        <TextInput
                          value={tourists[activeGuestIdx]?.nickname || ''}
                          onChangeText={(val) => updateTouristField(activeGuestIdx, 'nickname', val)}
                          placeholder="e.g. Ahmad"
                          style={styles.textInput}
                        />
                      </View>
                    </View>

                    <View style={styles.formRow}>
                      <View style={{ flex: 0.7 }}>
                        <Text style={styles.inputLabel}>Age *</Text>
                        <TextInput
                          value={String(tourists[activeGuestIdx]?.age || '')}
                          onChangeText={(val) => updateTouristField(activeGuestIdx, 'age', val)}
                          placeholder="35"
                          keyboardType="numeric"
                          style={styles.textInput}
                        />
                      </View>
                      <View style={{ flex: 1.3 }}>
                        <Text style={styles.inputLabel}>Gender</Text>
                        <View style={styles.genderRow}>
                          {['Male', 'Female', 'Other'].map((gen) => (
                            <TouchableOpacity
                              key={gen}
                              style={[
                                styles.genderBtn,
                                tourists[activeGuestIdx]?.gender === gen && styles.genderBtnActive,
                              ]}
                              onPress={() => updateTouristField(activeGuestIdx, 'gender', gen)}
                            >
                              <Text
                                style={[
                                  styles.genderBtnText,
                                  tourists[activeGuestIdx]?.gender === gen && styles.genderBtnTextActive,
                                ]}
                              >
                                {gen}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    </View>

                    <View>
                      <Text style={styles.inputLabel}>Residential Address / City of Origin</Text>
                      <TextInput
                        value={tourists[activeGuestIdx]?.address || ''}
                        onChangeText={(val) => updateTouristField(activeGuestIdx, 'address', val)}
                        placeholder="Street, City, Country"
                        style={styles.textInput}
                      />
                    </View>

                    <View style={styles.formRow}>
                      <View style={{ flex: 0.9 }}>
                        <Text style={styles.inputLabel}>Valid ID Type</Text>
                        <TextInput
                          value={tourists[activeGuestIdx]?.id_type || 'Passport'}
                          onChangeText={(val) => updateTouristField(activeGuestIdx, 'id_type', val)}
                          placeholder="Passport / PhilID"
                          style={styles.textInput}
                        />
                      </View>
                      <View style={{ flex: 1.1 }}>
                        <Text style={styles.inputLabel}>ID / Passport No. *</Text>
                        <TextInput
                          value={tourists[activeGuestIdx]?.id_number || ''}
                          onChangeText={(val) => updateTouristField(activeGuestIdx, 'id_number', val)}
                          placeholder="e.g. MY-A89214732"
                          style={styles.textInput}
                        />
                      </View>
                    </View>

                    {/* Accessibility / PWD Assistance */}
                    <View style={styles.safetyBox}>
                      <TouchableOpacity
                        style={styles.checkboxRow}
                        onPress={() =>
                          updateTouristField(activeGuestIdx, 'is_pwd', !tourists[activeGuestIdx]?.is_pwd)
                        }
                      >
                        <Ionicons
                          name={tourists[activeGuestIdx]?.is_pwd ? 'checkbox' : 'square-outline'}
                          size={18}
                          color={tourists[activeGuestIdx]?.is_pwd ? colors.terracottaDark : '#64748B'}
                        />
                        <Text style={styles.checkboxLabel}>PWD / Special Accessibility Assistance</Text>
                      </TouchableOpacity>
                      {tourists[activeGuestIdx]?.is_pwd && (
                        <TextInput
                          value={tourists[activeGuestIdx]?.pwd_details || ''}
                          onChangeText={(val) => updateTouristField(activeGuestIdx, 'pwd_details', val)}
                          placeholder="e.g. Wheelchair ramp needed, elderly mobility assistance"
                          style={[styles.textInput, { marginTop: 6 }]}
                        />
                      )}
                    </View>

                    {/* Dietary Allergies & Medical */}
                    <View>
                      <Text style={styles.inputLabel}>Dietary Allergies & Medical Requirements</Text>
                      <TextInput
                        value={tourists[activeGuestIdx]?.dietary_allergies || ''}
                        onChangeText={(val) => updateTouristField(activeGuestIdx, 'dietary_allergies', val)}
                        placeholder="e.g. Peanut allergy, shellfish, asthma, or none"
                        style={styles.textInput}
                      />
                    </View>

                    {/* Emergency Contact */}
                    <View style={styles.formRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.inputLabel}>Emergency Contact Name</Text>
                        <TextInput
                          value={tourists[activeGuestIdx]?.emergency_contact_name || ''}
                          onChangeText={(val) =>
                            updateTouristField(activeGuestIdx, 'emergency_contact_name', val)
                          }
                          placeholder="Contact person"
                          style={styles.textInput}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.inputLabel}>Emergency Phone</Text>
                        <TextInput
                          value={tourists[activeGuestIdx]?.emergency_contact_phone || ''}
                          onChangeText={(val) =>
                            updateTouristField(activeGuestIdx, 'emergency_contact_phone', val)
                          }
                          placeholder="+60 / +63..."
                          keyboardType="phone-pad"
                          style={styles.textInput}
                        />
                      </View>
                    </View>
                  </View>
                </View>

                <View>
                  <Text style={styles.inputLabel}>Overall Booking Notes & Preferences</Text>
                  <TextInput
                    value={specialRequests}
                    onChangeText={setSpecialRequests}
                    placeholder="e.g. Strict Halal meat verification, female guide preference"
                    style={[styles.textInput, { height: 50 }]}
                    multiline
                  />
                </View>

                {/* 💳 OFFICIAL ONLINE PAYMENT & ZERO CASH POLICY */}
                <View style={styles.paymentSection}>
                  <View style={styles.paymentHeader}>
                    <Ionicons name="card-outline" size={16} color={colors.tealDeep} />
                    <Text style={styles.paymentTitle}>Online Payment Gateway</Text>
                  </View>

                  {/* Zero Cash Warning Banner */}
                  <View style={styles.zeroCashNotice}>
                    <Ionicons name="shield-checkmark" size={14} color={colors.terracottaDark} />
                    <Text style={styles.zeroCashText}>
                      Strict Zero On-Site Cash Policy: All payments are processed through accredited municipal gateways (GCash, Maya, Card) or official LandBank SOA deposit. No personal staff accounts or cash on arrival.
                    </Text>
                  </View>

                  {/* Payment Channels Grid */}
                  <View style={styles.channelGrid}>
                    {[
                      { key: 'gcash', name: 'GCash', tag: '2% + ₱15 fee • Instant Auto-Confirm' },
                      { key: 'maya', name: 'Maya Wallet', tag: '2% + ₱15 fee • Instant Auto-Confirm' },
                      { key: 'credit_card', name: 'Card (Visa/Mastercard)', tag: '3.5% + ₱15 fee • Instant Auto-Confirm' },
                      { key: 'landbank_official', name: 'Official LandBank SOA Deposit', tag: '₱0 Gateway Fee • Slip Upload Required' },
                    ].map((chan) => {
                      const isSel = paymentChannel === chan.key;
                      return (
                        <TouchableOpacity
                          key={chan.key}
                          style={[styles.channelCard, isSel && styles.channelCardActive]}
                          onPress={() => setPaymentChannel(chan.key)}
                        >
                          <View style={styles.channelHeaderRow}>
                            <Ionicons
                              name={isSel ? 'radio-button-on' : 'radio-button-off'}
                              size={15}
                              color={isSel ? colors.terracottaDark : '#94A3B8'}
                            />
                            <Text style={[styles.channelName, isSel && styles.channelNameActive]}>
                              {chan.name}
                            </Text>
                          </View>
                          <Text style={styles.channelTag}>{chan.tag}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* LandBank SOA Deposit Slip Input if selected */}
                  {paymentChannel === 'landbank_official' && (
                    <View style={styles.soaBox}>
                      <Text style={styles.inputLabel}>LandBank / DBP Statement of Account Reference No. *</Text>
                      <TextInput
                        value={soaSlipRef}
                        onChangeText={setSoaSlipRef}
                        placeholder="e.g. LBP-DEP-2026-8819 or Check / Ref #"
                        style={styles.textInput}
                      />
                      <Text style={styles.soaNote}>
                        Official Account: City Government of Zamboanga Tourism Trust • LBP Acct: 0192-1082-99
                      </Text>
                    </View>
                  )}
                </View>

                {/* Price Total Summary with Gateway Fee Breakdown */}
                <View style={styles.totalBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.totalLabel}>
                      Total Amount Payable ({paxCount} Pax):
                    </Text>
                    <Text style={styles.totalSub}>
                      Base: ₱{((bookingPkg?.price_php || 0) * paxCount).toLocaleString()}
                      {calculateFees((bookingPkg?.price_php || 0) * paxCount).fee > 0
                        ? ` + Gateway Fee: ₱${calculateFees((bookingPkg?.price_php || 0) * paxCount).fee}`
                        : ' (₱0 gateway fee)'}
                    </Text>
                  </View>
                  <Text style={styles.totalAmount}>
                    ₱{calculateFees((bookingPkg?.price_php || 0) * paxCount).total.toLocaleString()}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.submitInquiryBtn}
                  activeOpacity={0.85}
                  onPress={handleSubmitInquiry}
                  disabled={isSubmitting}
                >
                  <Ionicons
                    name={paymentChannel === 'landbank_official' ? 'document-text' : 'lock-closed'}
                    size={16}
                    color="#FFFFFF"
                  />
                  <Text style={styles.submitInquiryBtnText}>
                    {isSubmitting
                      ? 'Authorizing Transaction...'
                      : paymentChannel === 'landbank_official'
                      ? 'Submit SOA Slip & Register Manifest →'
                      : `Pay ₱${calculateFees((bookingPkg?.price_php || 0) * paxCount).total.toLocaleString()} & Auto-Confirm Tour →`}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  currencyToggle: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  currBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  currBtnActive: {
    backgroundColor: colors.primary,
  },
  currText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  currTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  scrollContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 92,
  },
  tabSelector: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabBtnTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  packageCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  pkgTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 24,
  },
  pkgTagline: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  priceAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  priceSub: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  prayerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  prayerBannerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.terracottaDark,
    flex: 1,
    lineHeight: 15,
  },
  matrixBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 10,
  },
  matrixHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  matrixTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  matrixGrid: {
    gap: 8,
  },
  matrixItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  matrixItemTag: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.tealDeep,
    marginBottom: 2,
  },
  matrixItemText: {
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 15,
  },
  itineraryCard: {
    backgroundColor: colors.sandstone,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 10,
  },
  itineraryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itineraryTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timelineWrapper: {
    paddingLeft: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 46,
  },
  timelineTimeBox: {
    width: 68,
    alignItems: 'flex-start',
    paddingTop: 2,
  },
  timelineTimeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  prayerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.terracottaDark,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    gap: 3,
    marginTop: 2,
  },
  prayerBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tourBadge: {
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginTop: 2,
  },
  tourBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#64748B',
  },
  timelineLineCol: {
    width: 20,
    alignItems: 'center',
    paddingTop: 4,
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#CBD5E1',
  },
  timelineDotPrayer: {
    backgroundColor: colors.terracottaDark,
    borderWidth: 2,
    borderColor: colors.border,
  },
  timelineDotActivity: {
    backgroundColor: '#64748B',
  },
  timelineStem: {
    flex: 1,
    width: 2,
    backgroundColor: '#E2E8F0',
    marginVertical: 2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 10,
    paddingLeft: 4,
  },
  timelineLocationText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  timelineActivityText: {
    fontSize: 10,
    color: colors.textSecondary,
    lineHeight: 14,
    marginTop: 1,
  },
  inclusionsSection: {
    gap: 8,
  },
  inclusionsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  inclusionsList: {
    gap: 8,
  },
  inclusionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  inclusionIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  inclusionText: {
    fontSize: 12,
    color: colors.textPrimary,
    flex: 1,
    lineHeight: 17,
  },
  idealForBox: {
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    gap: 2,
  },
  idealForLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#166534',
  },
  idealForText: {
    fontSize: 11,
    color: '#15803D',
    lineHeight: 16,
  },
  ctaBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  ctaBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  comparisonCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  compTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  compTable: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  compRowHeader: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  compRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  compCol: {
    flex: 1,
    fontSize: 10,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  compCell: {
    flex: 1,
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  bookingModalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingBottom: 12,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  rosterSection: {
    backgroundColor: colors.sandstone,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
  rosterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rosterTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rosterSubtitle: {
    fontSize: 10,
    color: colors.textSecondary,
    lineHeight: 14,
  },
  guestTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 4,
  },
  guestTabBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  guestTabBtnActive: {
    backgroundColor: colors.terracottaDark,
    borderColor: colors.terracottaDark,
  },
  guestTabText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  guestTabTextActive: {
    color: '#FFFFFF',
  },
  guestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 8,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 6,
  },
  genderBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  genderBtnActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.terracottaDark,
  },
  genderBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  genderBtnTextActive: {
    color: colors.terracottaDark,
    fontWeight: '800',
  },
  safetyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  formContent: {
    paddingVertical: 14,
    gap: 12,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 5,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: colors.textPrimary,
  },
  paxSelector: {
    flexDirection: 'row',
    gap: 6,
  },
  paxBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  paxBtnActive: {
    backgroundColor: colors.primary,
  },
  paxText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  paxTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  personaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  roleChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  roleChipActive: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  roleTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginTop: 6,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#166534',
  },
  totalSub: {
    fontSize: 9,
    color: '#15803D',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#166534',
  },
  submitInquiryBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
  },
  submitInquiryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  successBox: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 12,
  },
  successIconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  successMsg: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 10,
  },
  refCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    width: '100%',
    gap: 4,
  },
  refLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
  },
  refAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  refGuide: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  paymentSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },
  paymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  zeroCashNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
  },
  zeroCashText: {
    fontSize: 10,
    color: colors.tealDeep,
    flex: 1,
    lineHeight: 14,
    fontWeight: '600',
  },
  channelGrid: {
    gap: 6,
  },
  channelCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 9,
    gap: 2,
  },
  channelCardActive: {
    borderColor: colors.terracottaDark,
    backgroundColor: colors.sandstone,
  },
  channelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  channelName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  channelNameActive: {
    color: colors.terracottaDark,
    fontWeight: '800',
  },
  channelTag: {
    fontSize: 9,
    color: colors.textSecondary,
    marginLeft: 22,
  },
  soaBox: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 10,
    gap: 4,
    marginTop: 4,
  },
  soaNote: {
    fontSize: 9,
    color: '#1D4ED8',
    fontWeight: '600',
    marginTop: 2,
  },
  voucherScroll: {
    paddingVertical: 14,
    alignItems: 'center',
    gap: 12,
  },
  successSub: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 8,
  },
  voucherCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    width: '100%',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  voucherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  voucherCodeTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  voucherCodeNum: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.tealDeep,
    fontFamily: 'monospace',
  },
  voucherStatusPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  voucherStatusText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#166534',
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    gap: 4,
  },
  qrPayloadText: {
    fontSize: 9,
    fontFamily: 'monospace',
    color: colors.textMuted,
  },
  qrVerifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5EE',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    marginTop: 2,
  },
  qrVerifiedText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#0B6E4F',
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
  },
  reminderCardText: {
    fontSize: 10,
    color: colors.terracottaDark,
    fontWeight: '700',
    flex: 1,
    lineHeight: 14,
  },
  voucherDetailsGrid: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  voucherDetailItem: {
    gap: 1,
  },
  voucherDetailLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  voucherDetailVal: {
    fontSize: 11,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  doneBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 8,
    width: '100%',
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
