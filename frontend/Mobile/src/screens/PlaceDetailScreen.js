import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Share,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { HALAL_TIERS } from '../data/tiers';
import { formatDistance } from '../utils/qibla';
import HalalBadge from '../components/HalalBadge';
import { useApp } from '../context/AppContext';
import { postReview } from '../services/api';
import { resolvePoiImage } from '../utils/imageSource';

export default function PlaceDetailScreen({ route, navigation }) {
  const { poiId } = route.params || {};
  const { allPOIs, isFavourite, toggleFavourite, startNavigation, currentUser } = useApp();

  const poi = (allPOIs || []).find((p) => p.id === poiId) || (allPOIs || [])[0];
  const isFav = poi ? isFavourite(poi.id) : false;
  const tierInfo = HALAL_TIERS[poi?.tier] || HALAL_TIERS.tier1;

  const scrollViewRef = useRef(null);
  const reviewsSectionY = useRef(0);
  const [reviews, setReviews] = useState(poi?.reviews || []);
  const [isReviewsExpanded, setIsReviewsExpanded] = useState(false);
  const [showAllReviewsModal, setShowAllReviewsModal] = useState(false);
  const [modalFilter, setModalFilter] = useState('all'); // 'all' | 'wudu' | 'female' | '5stars'
  const [showReviewInput, setShowReviewInput] = useState(false);
  const [newReviewText, setNewReviewText] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [verifiedWudu, setVerifiedWudu] = useState(true);
  const [verifiedFemaleSec, setVerifiedFemaleSec] = useState(true);

  useEffect(() => {
    if (Array.isArray(poi?.reviews)) {
      setReviews(poi.reviews);
    }
  }, [poi?.id, poi?.reviews]);

  if (!poi) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700' }}>Place not found</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${poi.name} on SafarGo Zamboanga Travel Guide! ${poi.cuisine} (${tierInfo.label}) at ${poi.address}`,
      });
    } catch {
      // Ignored
    }
  };

  const handleCall = () => {
    if (poi.phone) {
      Linking.openURL(`tel:${poi.phone}`).catch(() => {
        Alert.alert('Notice', 'Unable to initiate call on this device.');
      });
    }
  };

  const handleDirections = async () => {
    await startNavigation(poi);
    navigation.navigate('MainTabs', { screen: 'Map' });
  };

  const handleAddReview = () => {
    if (!newReviewText.trim()) {
      Alert.alert('Review Required', 'Please enter your thoughts before submitting.');
      return;
    }
    const newRev = {
      id: `rev-${Date.now()}`,
      author: currentUser?.fullName || 'You (Verified Traveler)',
      rating: newRating,
      date: 'Just now',
      comment: newReviewText.trim(),
      verifiedVisit: true,
      dishTags: ['Verified on site'],
    };
    setReviews([newRev, ...reviews]);
    setNewReviewText('');
    setShowReviewInput(false);

    // Sync review to Laravel backend
    postReview(poi.id, {
      author_name: currentUser?.fullName || 'Verified Traveler',
      rating: newRating,
      comment: newReviewText.trim(),
      verified_visit: true,
      verified_wudu: verifiedWudu,
      verified_female_area: verifiedFemaleSec,
      dish_tags: ['Verified on site'],
    }).catch(() => {});

    Alert.alert('Thank You!', 'Your review and amenity verification have been submitted to the community.');
  };

  const handleToggleReviewsExpand = () => {
    if (!isReviewsExpanded) {
      setIsReviewsExpanded(true);
      setTimeout(() => {
        if (reviewsSectionY.current > 0) {
          scrollViewRef.current?.scrollTo({ y: Math.max(0, reviewsSectionY.current - 40), animated: true });
        } else {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }
      }, 100);
    } else {
      setIsReviewsExpanded(false);
    }
  };

  const filteredModalReviews = reviews.filter((r) => {
    if (modalFilter === 'wudu') return r.verifiedWudu;
    if (modalFilter === 'female') return r.verifiedFemaleArea;
    if (modalFilter === '5stars') return (r.rating || 5) >= 5;
    return true;
  });

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Image & Top Navigation Bar */}
        <View style={styles.heroContainer}>
          <Image source={resolvePoiImage(poi.image)} style={styles.heroImage} resizeMode="cover" />
          <SafeAreaView style={styles.heroOverlay} edges={['top']}>
            <TouchableOpacity
              style={styles.circleBtn}
              activeOpacity={0.8}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={20} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.heroRightActions}>
              <TouchableOpacity
                style={styles.circleBtn}
                activeOpacity={0.8}
                onPress={handleShare}
              >
                <Ionicons name="share-social-outline" size={20} color="#0F172A" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.circleBtn}
                activeOpacity={0.8}
                onPress={() => toggleFavourite(poi.id)}
              >
                <Ionicons
                  name={isFav ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={isFav ? colors.accent : '#0F172A'}
                />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>

        {/* Content Body */}
        <View style={styles.body}>
          {/* Title & Rating */}
          <View style={styles.headerInfo}>
            <View style={styles.tierBadgeWrapper}>
              <HalalBadge tier={poi.tier} size="medium" />
              <View style={styles.distanceBadge}>
                <Ionicons name="navigate" size={11} color={colors.primary} />
                <Text style={styles.distanceText}>{formatDistance(poi.distanceKm)} away</Text>
              </View>
            </View>

            <Text style={styles.placeTitle}>{poi.name}</Text>
            <Text style={styles.placeCuisine}>{poi.cuisine}</Text>

            <View style={styles.metaRow}>
              <View style={styles.ratingBox}>
                <Ionicons name="star" size={16} color="#E0A93B" />
                <Text style={styles.ratingNumber}>{(Number(poi.rating) || 5.0).toFixed(1)}</Text>
                <Text style={styles.reviewCount}>({reviews.length} reviews)</Text>
              </View>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.priceTag}>{poi.priceRange || 'Free'}</Text>
              <Text style={styles.dot}>•</Text>
              <Text style={styles.hoursTag}>{(poi.hours || 'Open Daily').split('(')[0]}</Text>
            </View>
          </View>

          {/* Halal Verification Trust Card */}
          <View style={styles.trustCard}>
            <View style={styles.trustHeader}>
              <Ionicons name="shield-checkmark" size={20} color={tierInfo.textColor} />
              <Text style={[styles.trustTitle, { color: tierInfo.textColor }]}>
                {tierInfo.label} Verification
              </Text>
            </View>

            <Text style={styles.certBodyText}>
              Audit Body:{' '}
              <Text style={styles.certBodyHighlight}>{poi.certBody || 'Official Authority'}</Text>
            </Text>
            {poi.certNumber && (
              <Text style={styles.certNumberText}>Ref No: {poi.certNumber}</Text>
            )}

            <Text style={styles.trustDescription}>{tierInfo.description}</Text>

            <View style={styles.requirementsList}>
              {tierInfo.requirements.map((req, idx) => (
                <View key={idx} style={styles.reqItem}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                  <Text style={styles.reqText}>{req}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Prayer & Ablution Facilities Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="water" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Prayer & Wudu Facilities</Text>
            </View>
            <View style={styles.amenitiesGrid}>
              {poi.amenities.map((amenity) => (
                <View key={amenity.id} style={styles.amenityCard}>
                  <Ionicons name={amenity.icon || 'checkmark-circle'} size={18} color={colors.primary} />
                  <Text style={styles.amenityCardText}>{amenity.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this place</Text>
            <Text style={styles.descriptionText}>{poi.description}</Text>
          </View>

          {/* Popular Menu / Dishes */}
          {poi.popularDishes && poi.popularDishes.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Specialties & Highlights</Text>
              <View style={styles.dishesWrap}>
                {poi.popularDishes.map((dish, i) => (
                  <View key={i} style={styles.dishPill}>
                    <Ionicons name="restaurant-outline" size={13} color={colors.primary} />
                    <Text style={styles.dishPillText}>{dish}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Contact & Address */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location & Contact</Text>
            <View style={styles.contactItem}>
              <Ionicons name="location-outline" size={18} color={colors.primary} />
              <Text style={styles.contactText}>{poi.address}</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="time-outline" size={18} color={colors.primary} />
              <Text style={styles.contactText}>{poi.hours || 'Open Daily'}</Text>
            </View>
            {poi.phone && (
              <TouchableOpacity style={styles.contactItem} onPress={handleCall}>
                <Ionicons name="call-outline" size={18} color={colors.primary} />
                <Text style={[styles.contactText, styles.linkText]}>{poi.phone}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Community Reviews & Validation */}
          <View
            style={styles.section}
            onLayout={(e) => {
              reviewsSectionY.current = e.nativeEvent.layout.y;
            }}
          >
            <View style={styles.sectionHeaderRow}>
              <View style={styles.communityHeaderTitleCol}>
                <View style={styles.communityTitleRow}>
                  <Text style={styles.sectionTitle}>Community Validation</Text>
                  <View style={styles.reviewCountBadge}>
                    <Text style={styles.reviewCountBadgeText}>{reviews.length}</Text>
                  </View>
                </View>
                <Text style={styles.communityScoreSub}>
                  ★ {(Number(poi.rating) || 5.0).toFixed(1)} Pilgrim & Visitor Score
                </Text>
              </View>

              <TouchableOpacity
                style={styles.addReviewHeaderBtn}
                onPress={() => setShowReviewInput(!showReviewInput)}
              >
                <Text style={styles.addReviewHeaderText}>
                  {showReviewInput ? 'Cancel' : '+ Write Review'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Validation Trust Metrics Strip */}
            <View style={styles.validationMetricsStrip}>
              <View style={styles.metricItem}>
                <Ionicons name="shield-checkmark" size={13} color="#059669" />
                <Text style={styles.metricItemText}>100% Verified</Text>
              </View>
              {poi.hasPrayerRoom !== false && (
                <View style={styles.metricItem}>
                  <Ionicons name="water" size={12} color="#0284C7" />
                  <Text style={styles.metricItemText}>Wudu Audited</Text>
                </View>
              )}
              {poi.hasPrayerRoom !== false && (
                <View style={styles.metricItem}>
                  <Ionicons name="people" size={12} color={colors.terracottaDark} />
                  <Text style={styles.metricItemText}>Musalla Validated</Text>
                </View>
              )}
            </View>

            {/* Review Submission Box */}
            {showReviewInput && (
              <View style={styles.reviewFormBox}>
                <Text style={styles.formTitle}>Rate & Validate Amenities</Text>
                <View style={styles.starRatingInput}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity key={star} onPress={() => setNewRating(star)}>
                      <Ionicons
                        name={star <= newRating ? 'star' : 'star-outline'}
                        size={24}
                        color="#E0A93B"
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Validation checkboxes */}
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setVerifiedWudu(!verifiedWudu)}
                >
                  <Ionicons
                    name={verifiedWudu ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={styles.checkboxLabel}>I verified clean Wudu facilities</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setVerifiedFemaleSec(!verifiedFemaleSec)}
                >
                  <Ionicons
                    name={verifiedFemaleSec ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={styles.checkboxLabel}>I verified female prayer room separation</Text>
                </TouchableOpacity>

                <TextInput
                  style={styles.reviewTextInput}
                  placeholder="Share your experience (Halal quality, prayer room cleanliness, dishes)..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={3}
                  value={newReviewText}
                  onChangeText={setNewReviewText}
                />

                <TouchableOpacity
                  style={styles.submitReviewBtn}
                  activeOpacity={0.8}
                  onPress={handleAddReview}
                >
                  <Text style={styles.submitReviewBtnText}>Submit Community Review</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Reviews List */}
            {reviews.length === 0 ? (
              <View style={styles.emptyReviewBox}>
                <Ionicons name="chatbubbles-outline" size={28} color={colors.textMuted} />
                <Text style={styles.emptyReviewTitle}>No community reviews yet</Text>
                <Text style={styles.emptyReviewSubtitle}>
                  Be the first traveler or pilgrim to share verified amenity details for {poi.name}!
                </Text>
                <TouchableOpacity
                  style={styles.writeFirstReviewBtn}
                  onPress={() => setShowReviewInput(true)}
                >
                  <Text style={styles.writeFirstReviewBtnText}>+ Write First Community Review</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {(isReviewsExpanded ? reviews : reviews.slice(0, 2)).map((rev, index) => (
                  <View key={rev.id || `rev-${index}`} style={styles.reviewCard}>
                    <View style={styles.reviewTopRow}>
                      <View style={styles.authorRow}>
                        <View style={styles.avatar}>
                          <Text style={styles.avatarText}>{rev.author ? rev.author.charAt(0) : 'T'}</Text>
                        </View>
                        <View>
                          <Text style={styles.authorName}>{rev.author || 'Verified Traveler'}</Text>
                          <Text style={styles.reviewDate}>{rev.date || 'Recent'}</Text>
                        </View>
                      </View>
                      <View style={styles.reviewStars}>
                        {[...Array(Math.min(5, Math.max(1, rev.rating || 5)))].map((_, i) => (
                          <Ionicons key={i} name="star" size={13} color="#E0A93B" />
                        ))}
                      </View>
                    </View>

                    {/* Verified Badges */}
                    <View style={styles.reviewVerificationRow}>
                      <View style={styles.verifiedVisitPill}>
                        <Ionicons name="checkmark-circle" size={11} color="#059669" />
                        <Text style={styles.verifiedVisitText}>Verified Visit</Text>
                      </View>
                      {rev.verifiedWudu && (
                        <View style={styles.verifiedWuduPill}>
                          <Ionicons name="water" size={10} color="#0369A1" />
                          <Text style={styles.verifiedWuduText}>Wudu Verified</Text>
                        </View>
                      )}
                      {rev.verifiedFemaleArea && (
                        <View style={styles.verifiedFemalePill}>
                          <Ionicons name="people" size={10} color={colors.terracottaDark} />
                          <Text style={styles.verifiedFemaleText}>Musalla</Text>
                        </View>
                      )}
                    </View>

                    <Text style={styles.reviewComment}>{rev.comment}</Text>

                    {rev.dishTags && rev.dishTags.length > 0 && (
                      <View style={styles.reviewTagsRow}>
                        {rev.dishTags.map((tag, idx) => (
                          <View key={idx} style={styles.reviewTag}>
                            <Ionicons name="pricetag-outline" size={10} color={colors.primary} />
                            <Text style={styles.reviewTagText}>{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}

                {/* "See More" & "Focus to All Reviews" Interactive Buttons */}
                <View style={styles.seeMoreContainer}>
                  {reviews.length > 2 && (
                    <TouchableOpacity
                      style={styles.seeMoreBtn}
                      activeOpacity={0.8}
                      onPress={handleToggleReviewsExpand}
                    >
                      <Text style={styles.seeMoreBtnText}>
                        {isReviewsExpanded ? 'Show Less' : `See More Reviews (${reviews.length})`}
                      </Text>
                      <Ionicons
                        name={isReviewsExpanded ? 'chevron-up' : 'chevron-down'}
                        size={15}
                        color={colors.primary}
                      />
                    </TouchableOpacity>
                  )}

                  {/* Focused Reviews Cockpit Button */}
                  <TouchableOpacity
                    style={styles.focusReviewsBtn}
                    activeOpacity={0.8}
                    onPress={() => setShowAllReviewsModal(true)}
                  >
                    <Ionicons name="expand-outline" size={14} color={colors.tealDeep} />
                    <Text style={styles.focusReviewsBtnText}>
                      Focus Screen to All Reviews ({reviews.length}) &rarr;
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </ScrollView>

      {/* 🌟 DEDICATED FULL-SCREEN REVIEW FOCUS MODAL */}
      <Modal
        visible={showAllReviewsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAllReviewsModal(false)}
      >
        <SafeAreaView style={styles.focusModalContainer} edges={['top', 'bottom']}>
          {/* Modal Header */}
          <View style={styles.focusModalHeader}>
            <View style={styles.focusModalHeaderTitleCol}>
              <View style={styles.focusModalBrandBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#059669" />
                <Text style={styles.focusModalBrandBadgeText}>Community Validation</Text>
              </View>
              <Text style={styles.focusModalTitle}>{poi.name}</Text>
              <Text style={styles.focusModalSubtitle}>
                {reviews.length} Verified Pilgrim & Traveler Reviews
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeFocusModalBtn}
              onPress={() => setShowAllReviewsModal(false)}
              accessibilityLabel="Close reviews screen"
            >
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Aggregate Rating Banner */}
          <View style={styles.focusAggregateBanner}>
            <View style={styles.focusScoreCol}>
              <Text style={styles.focusScoreNumber}>
                {(Number(poi.rating) || 5.0).toFixed(1)}
              </Text>
              <View style={styles.focusScoreStarsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Ionicons key={s} name="star" size={13} color="#E0A93B" />
                ))}
              </View>
              <Text style={styles.focusScoreSub}>Out of 5 Stars</Text>
            </View>
            <View style={styles.focusDivider} />
            <View style={styles.focusStatsCol}>
              <Text style={styles.focusStatItem}>✓ 100% On-Site Location Verified</Text>
              <Text style={styles.focusStatItem}>💧 Certified Ablution Facilities</Text>
              <Text style={styles.focusStatItem}>🧕 Women's Prayer Space Audited</Text>
            </View>
          </View>

          {/* Filter Pills */}
          <View style={styles.focusFilterPillsRow}>
            <TouchableOpacity
              style={[
                styles.focusFilterPill,
                modalFilter === 'all' && styles.focusFilterPillActive,
              ]}
              onPress={() => setModalFilter('all')}
            >
              <Text
                style={[
                  styles.focusFilterPillText,
                  modalFilter === 'all' && styles.focusFilterPillTextActive,
                ]}
              >
                All ({reviews.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.focusFilterPill,
                modalFilter === 'wudu' && styles.focusFilterPillActive,
              ]}
              onPress={() => setModalFilter('wudu')}
            >
              <Ionicons
                name="water"
                size={11}
                color={modalFilter === 'wudu' ? '#FFFFFF' : '#0284C7'}
              />
              <Text
                style={[
                  styles.focusFilterPillText,
                  modalFilter === 'wudu' && styles.focusFilterPillTextActive,
                ]}
              >
                Wudu
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.focusFilterPill,
                modalFilter === 'female' && styles.focusFilterPillActive,
              ]}
              onPress={() => setModalFilter('female')}
            >
              <Ionicons
                name="people"
                size={11}
                color={modalFilter === 'female' ? '#FFFFFF' : colors.terracottaDark}
              />
              <Text
                style={[
                  styles.focusFilterPillText,
                  modalFilter === 'female' && styles.focusFilterPillTextActive,
                ]}
              >
                Musalla
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.focusFilterPill,
                modalFilter === '5stars' && styles.focusFilterPillActive,
              ]}
              onPress={() => setModalFilter('5stars')}
            >
              <Ionicons
                name="star"
                size={11}
                color={modalFilter === '5stars' ? '#FFFFFF' : '#E0A93B'}
              />
              <Text
                style={[
                  styles.focusFilterPillText,
                  modalFilter === '5stars' && styles.focusFilterPillTextActive,
                ]}
              >
                5 Stars
              </Text>
            </TouchableOpacity>
          </View>

          {/* All Reviews ScrollView in Focus Mode */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.focusReviewsScrollContent}
          >
            {filteredModalReviews.map((rev, index) => (
              <View key={rev.id || `f-rev-${index}`} style={styles.focusReviewCard}>
                <View style={styles.reviewTopRow}>
                  <View style={styles.authorRow}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{rev.author ? rev.author.charAt(0) : 'T'}</Text>
                    </View>
                    <View>
                      <Text style={styles.authorName}>{rev.author || 'Verified Traveler'}</Text>
                      <Text style={styles.reviewDate}>{rev.date || 'Recent'}</Text>
                    </View>
                  </View>
                  <View style={styles.reviewStars}>
                    {[...Array(Math.min(5, Math.max(1, rev.rating || 5)))].map((_, i) => (
                      <Ionicons key={i} name="star" size={13} color="#E0A93B" />
                    ))}
                  </View>
                </View>

                {/* Badges */}
                <View style={styles.reviewVerificationRow}>
                  <View style={styles.verifiedVisitPill}>
                    <Ionicons name="checkmark-circle" size={11} color="#059669" />
                    <Text style={styles.verifiedVisitText}>Verified Visit</Text>
                  </View>
                  {rev.verifiedWudu && (
                    <View style={styles.verifiedWuduPill}>
                      <Ionicons name="water" size={10} color="#0369A1" />
                      <Text style={styles.verifiedWuduText}>Wudu Verified</Text>
                    </View>
                  )}
                  {rev.verifiedFemaleArea && (
                    <View style={styles.verifiedFemalePill}>
                      <Ionicons name="people" size={10} color={colors.terracottaDark} />
                      <Text style={styles.verifiedFemaleText}>Musalla Verified</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.focusReviewComment}>{rev.comment}</Text>

                {rev.dishTags && rev.dishTags.length > 0 && (
                  <View style={styles.reviewTagsRow}>
                    {rev.dishTags.map((tag, idx) => (
                      <View key={idx} style={styles.reviewTag}>
                        <Ionicons name="pricetag-outline" size={10} color={colors.primary} />
                        <Text style={styles.reviewTagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </ScrollView>

          {/* Modal Bottom Write Review Action */}
          <View style={styles.focusModalFooter}>
            <TouchableOpacity
              style={styles.focusModalWriteBtn}
              onPress={() => {
                setShowAllReviewsModal(false);
                setShowReviewInput(true);
                setTimeout(() => {
                  scrollViewRef.current?.scrollTo({ y: Math.max(0, reviewsSectionY.current - 40), animated: true });
                }, 250);
              }}
            >
              <Ionicons name="create-outline" size={16} color="#FFFFFF" />
              <Text style={styles.focusModalWriteBtnText}>Write Community Review</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Bottom Floating Navigation Action Bar */}
      <SafeAreaView style={styles.bottomActionBar} edges={['bottom']}>
        <TouchableOpacity style={styles.callBtn} activeOpacity={0.8} onPress={handleCall}>
          <Ionicons name="call" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.directionsBtn}
          activeOpacity={0.8}
          onPress={handleDirections}
        >
          <Ionicons name="navigate" size={18} color="#FFFFFF" />
          <Text style={styles.directionsBtnText}>Get Directions</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  heroContainer: {
    height: 260,
    width: '100%',
    position: 'relative',
    backgroundColor: '#0F172A',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  heroRightActions: {
    flexDirection: 'row',
    gap: 10,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  headerInfo: {
    marginBottom: 16,
  },
  tierBadgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  placeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 28,
  },
  placeCuisine: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  reviewCount: {
    fontSize: 12,
    color: colors.textMuted,
  },
  dot: {
    color: colors.textMuted,
  },
  priceTag: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  hoursTag: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  trustCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  trustHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  trustTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  certBodyText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  certBodyHighlight: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  certNumberText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  trustDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: 8,
  },
  requirementsList: {
    marginTop: 10,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
  },
  reqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reqText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  amenityCardText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  descriptionText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: 6,
  },
  dishesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  dishPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  dishPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  contactText: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '700',
  },
  addReviewHeaderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  addReviewHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  reviewFormBox: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    gap: 10,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  starRatingInput: {
    flexDirection: 'row',
    gap: 6,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  reviewTextInput: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 10,
    fontSize: 12,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    textAlignVertical: 'top',
  },
  submitReviewBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitReviewBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  reviewCard: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  reviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  authorName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  reviewDate: {
    fontSize: 11,
    color: colors.textMuted,
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewComment: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  reviewTagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  reviewTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  reviewTagText: {
    fontSize: 10,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  bottomActionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 12,
  },
  callBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directionsBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  directionsBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  // Community Validation & See More Styles
  communityHeaderTitleCol: {
    gap: 2,
  },
  communityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reviewCountBadge: {
    backgroundColor: colors.border,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reviewCountBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  communityScoreSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  validationMetricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricItemText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  reviewVerificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  verifiedVisitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  verifiedVisitText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#065F46',
  },
  verifiedWuduPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  verifiedWuduText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#0369A1',
  },
  verifiedFemalePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.sandstone,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  verifiedFemaleText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.terracottaDark,
  },
  emptyReviewBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyReviewTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  emptyReviewSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 260,
  },
  writeFirstReviewBtn: {
    marginTop: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  writeFirstReviewBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  seeMoreContainer: {
    gap: 8,
    marginTop: 4,
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.sandstone,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: 10,
  },
  seeMoreBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  focusReviewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 9,
    borderRadius: 10,
  },
  focusReviewsBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  // Modal Focus View Styles
  focusModalContainer: {
    flex: 1,
    backgroundColor: colors.sandstone,
  },
  focusModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  focusModalHeaderTitleCol: {
    flex: 1,
    paddingRight: 12,
    gap: 2,
  },
  focusModalBrandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  focusModalBrandBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    textTransform: 'uppercase',
  },
  focusModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  focusModalSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  closeFocusModalBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusAggregateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  focusScoreCol: {
    alignItems: 'center',
    gap: 2,
  },
  focusScoreNumber: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.tealDeep,
  },
  focusScoreStarsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  focusScoreSub: {
    fontSize: 9,
    fontWeight: '600',
    color: colors.textMuted,
  },
  focusDivider: {
    width: 1,
    height: 44,
    backgroundColor: colors.surfaceElevated,
  },
  focusStatsCol: {
    flex: 1,
    gap: 3,
  },
  focusStatItem: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  focusFilterPillsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  focusFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  focusFilterPillActive: {
    backgroundColor: colors.tealDeep,
    borderColor: colors.tealDeep,
  },
  focusFilterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  focusFilterPillTextActive: {
    color: '#FECB00',
  },
  focusReviewsScrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 80,
    gap: 10,
  },
  focusReviewCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: colors.border,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  focusReviewComment: {
    fontSize: 12,
    color: colors.tealDeep,
    lineHeight: 18,
  },
  focusModalFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  focusModalWriteBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  focusModalWriteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
