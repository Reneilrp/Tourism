import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { askGeminiConcierge } from '../services/api';

const QUICK_PROMPTS = [
  'Halal seafood & mosques near me',
  '1-day Halal seafood & historic mosques near downtown',
  'Closest mosque for Dhuhr prayer',
  '2-day family itinerary with wheelchair-friendly mosques',
  'Fort Pilar Mass & shrine schedule',
  'Local coffee, Yakan weaves & Muslim-owned spots',
];

const VIBES = [
  { id: 'balanced', label: 'Balanced', icon: 'sparkles-outline' },
  { id: 'food', label: 'Halal Food', icon: 'restaurant-outline' },
  { id: 'mosque', label: 'Mosques', icon: 'moon-outline' },
  { id: 'shrine', label: 'Shrines', icon: 'flame-outline' },
  { id: 'cultural', label: 'Heritage', icon: 'compass-outline' },
];

const DEFAULT_WELCOME = {
  id: 'welcome-bot',
  sender: 'bot',
  text: 'Welcome! I am SafarGo AI, powered by Gemini. Ask me for Halal dining, historic mosques, Fort Pilar Marian Shrine & Mass times, or a tailored Zamboanga itinerary.',
  plan: null,
};

export default function ConciergeScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const { allPOIs, addToRecent, nextPrayer, nextMass, userPersona = 'halal_tourist' } = useApp();

  const incomingMessages = route?.params?.initialMessages;
  const incomingPrompt = route?.params?.initialPrompt;

  const [messages, setMessages] = useState(() =>
    Array.isArray(incomingMessages) && incomingMessages.length > 0
      ? incomingMessages
      : [DEFAULT_WELCOME]
  );
  const [inputText, setInputText] = useState('');
  const [days, setDays] = useState(1);
  const [vibe, setVibe] = useState('balanced');
  const [halalStrict, setHalalStrict] = useState(userPersona === 'halal_tourist');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setHalalStrict(userPersona === 'halal_tourist');
  }, [userPersona]);

  useEffect(() => {
    if (Array.isArray(incomingMessages) && incomingMessages.length > 0) {
      setMessages(incomingMessages);
    }
  }, [incomingMessages]);

  useEffect(() => {
    if (incomingPrompt) {
      handleSend(incomingPrompt);
    }
  }, [incomingPrompt]);

  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages, loading]);

  const remainingPrompts = useMemo(() => {
    const asked = new Set(
      messages
        .filter((m) => m.sender === 'user')
        .map((m) => m.text.trim().toLowerCase())
    );
    return QUICK_PROMPTS.filter((q) => !asked.has(q.trim().toLowerCase())).slice(0, 4);
  }, [messages]);

  const handleSend = async (customText) => {
    const query = (customText ?? inputText).trim();
    if (!query || loading) return;

    const history = messages
      .filter((m) => m.id !== DEFAULT_WELCOME.id && m.text)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.plan?.title ? `${m.plan.title}: ${m.text}` : m.text,
      }));

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInputText('');
    setLoading(true);

    try {
      const response = await askGeminiConcierge({
        prompt: query,
        days,
        vibe,
        halalStrict,
        persona: userPersona,
        history,
      });

      if (response?.data) {
        const botMsg = {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: response.data.summary,
          plan: response.data,
          source: response.source,
          model: response.model,
        };
        setMessages((prev) => [...prev, botMsg]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStop = (stop) => {
    const matched = (allPOIs || []).find(
      (p) => p.id === stop.poi_id || (p.name || '').toLowerCase() === (stop.poi_name || '').toLowerCase()
    );
    if (matched) {
      addToRecent(matched);
      navigation.navigate('PlaceDetail', { poiId: matched.id });
    } else {
      navigation.navigate('Map');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Full Chatbox Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {navigation.canGoBack() && (
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => navigation.goBack()}
                accessibilityLabel="Back"
              >
                <Ionicons name="arrow-back" size={20} color={colors.tealDeep} />
              </TouchableOpacity>
            )}
            <View>
              <View style={styles.badgeRow}>
                <Ionicons name="sparkles" size={11} color={colors.terracotta} />
                <Text style={styles.badgeText}>GEMINI AI CHATBOX</Text>
              </View>
              <Text style={styles.headerTitle}>SafarGo Concierge</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.prayerPill}
            onPress={() => {
              if (userPersona === 'christian_pilgrim') {
                navigation.navigate('PlaceDetail', { poiId: 'poi-fort-pilar-shrine' });
              } else {
                navigation.navigate('QiblaCompass');
              }
            }}
            activeOpacity={0.85}
          >
            <Ionicons
              name={userPersona === 'christian_pilgrim' ? 'flame' : 'moon'}
              size={13}
              color={colors.ochre}
            />
            <Text style={styles.prayerPillText}>
              {userPersona === 'christian_pilgrim'
                ? nextMass
                  ? `Mass ${nextMass.time}`
                  : 'Shrine 12:15'
                : nextPrayer
                ? `${nextPrayer.name} ${nextPrayer.time}`
                : 'Qibla'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Compact Trip Tuning Bar */}
        <View style={styles.tuningBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tuningScroll}
          >
            {[1, 2, 3].map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.tuneChip, days === d && styles.tuneChipActive]}
                onPress={() => setDays(d)}
              >
                <Text style={[styles.tuneChipText, days === d && styles.tuneChipTextActive]}>
                  {d}D
                </Text>
              </TouchableOpacity>
            ))}

            {VIBES.map((v) => {
              const active = vibe === v.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.tuneChip, active && styles.tuneChipActive]}
                  onPress={() => setVibe(v.id)}
                >
                  <Ionicons
                    name={v.icon}
                    size={12}
                    color={active ? '#FFFFFF' : colors.tealDeep}
                  />
                  <Text style={[styles.tuneChipText, active && styles.tuneChipTextActive]}>
                    {v.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <View style={styles.strictChip}>
              <Text style={styles.strictChipText}>Tier 1–2</Text>
              <Switch
                value={halalStrict}
                onValueChange={setHalalStrict}
                trackColor={{ false: colors.border, true: colors.jade }}
                thumbColor="#FFFFFF"
              />
            </View>
          </ScrollView>
        </View>

        {/* Conversation Messages Thread */}
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.chatContent}
        >
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            if (isUser) {
              return (
                <View key={msg.id} style={styles.userBubbleWrap}>
                  <View style={styles.userBubble}>
                    <Text style={styles.userBubbleText}>{msg.text}</Text>
                  </View>
                </View>
              );
            }

            return (
              <View key={msg.id} style={styles.botBubbleWrap}>
                <View style={styles.botAvatar}>
                  <Ionicons name="sparkles" size={14} color={colors.ochre} />
                </View>
                <View style={styles.botColumn}>
                  <View style={styles.botBubble}>
                    {msg.plan ? (
                      <View style={styles.sourceBadge}>
                        <Ionicons
                          name={msg.source === 'gemini-api' ? 'flash' : 'shield-checkmark'}
                          size={11}
                          color={colors.jade}
                        />
                        <Text style={styles.sourceBadgeText}>
                          {msg.source === 'gemini-api'
                            ? `Live ${msg.model || 'Gemini 2.5 Flash'}`
                            : 'Verified Grounded Planner'}
                        </Text>
                      </View>
                    ) : null}

                    {msg.plan?.title ? (
                      <Text style={styles.planTitle}>{msg.plan.title}</Text>
                    ) : null}

                    <Text style={styles.botBubbleText}>{msg.text}</Text>

                    {msg.plan?.halal_assurance_note ? (
                      <View style={styles.assuranceBox}>
                        <Ionicons name="checkmark-circle" size={14} color={colors.jade} />
                        <Text style={styles.assuranceText}>{msg.plan.halal_assurance_note}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Grounded Itinerary Stop Cards */}
                  {Array.isArray(msg.plan?.stops) &&
                    msg.plan.stops.map((stop, idx) => (
                    <TouchableOpacity
                      key={`${stop.poi_id}-${idx}`}
                      style={styles.stopCard}
                      activeOpacity={0.85}
                      onPress={() => handleOpenStop(stop)}
                    >
                      <View style={styles.stopTopRow}>
                        <Text style={styles.stopTimeText}>{stop.time}</Text>
                        {stop.prayer_note ? (
                          <Text style={styles.prayerNoteText} numberOfLines={1}>
                            {stop.prayer_note}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.stopName}>{stop.poi_name}</Text>
                      <Text style={styles.stopTip}>{stop.tip}</Text>
                      <View style={styles.stopFooter}>
                        <Text style={styles.stopCategoryTag}>
                          {(stop.category || 'place').toUpperCase()} • {(stop.tier || 'tier1').toUpperCase()}
                        </Text>
                        <Text style={styles.stopOpenLink}>View Place →</Text>
                      </View>
                    </TouchableOpacity>
                  ))}

                  {msg.plan?.recommended_package ? (
                    <TouchableOpacity
                      style={styles.packageBanner}
                      activeOpacity={0.88}
                      onPress={() => navigation.navigate('Packages')}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.packageBannerLabel}>RECOMMENDED PASS</Text>
                        <Text style={styles.packageBannerTitle}>
                          {msg.plan.recommended_package.package_code?.toUpperCase().replace('_', ' ')}
                        </Text>
                        <Text style={styles.packageBannerReason}>
                          {msg.plan.recommended_package.reason}
                        </Text>
                      </View>
                      <Ionicons name="arrow-forward-circle" size={26} color={colors.ochre} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })}

          {loading && (
            <View style={styles.botBubbleWrap}>
              <View style={styles.botAvatar}>
                <Ionicons name="sparkles" size={14} color={colors.ochre} />
              </View>
              <View style={styles.loadingBubble}>
                <ActivityIndicator size="small" color={colors.terracotta} />
                <Text style={styles.loadingText}>Crafting your Zamboanga route...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Quick Questions Strip + Chat Composer */}
        <View
          style={[
            styles.composerDock,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          {remainingPrompts.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {remainingPrompts.map((q) => (
                <TouchableOpacity
                  key={q}
                  style={styles.promptChip}
                  onPress={() => handleSend(q)}
                >
                  <Text style={styles.promptChipText} numberOfLines={1}>
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about Halal food, mosques, or itineraries..."
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
              onPress={() => handleSend()}
              disabled={!inputText.trim() || loading}
              accessibilityLabel="Send message"
            >
              <Ionicons name="send" size={17} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: colors.terracotta,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  prayerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.tealDeep,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  prayerPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  tuningBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 8,
  },
  tuningScroll: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center',
  },
  tuneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  tuneChipActive: {
    backgroundColor: colors.tealDeep,
    borderColor: colors.tealDeep,
  },
  tuneChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  tuneChipTextActive: {
    color: '#FFFFFF',
  },
  strictChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 4,
  },
  strictChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chatContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 24,
  },
  userBubbleWrap: {
    alignItems: 'flex-end',
  },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: colors.tealDeep,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubbleText: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  botBubbleWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  botAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.tealDeep,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  botColumn: {
    flex: 1,
    gap: 8,
  },
  botBubble: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  sourceBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.tier1Light,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.jade,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  botBubbleText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textPrimary,
  },
  assuranceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: colors.background,
    padding: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  assuranceText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  stopCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  stopTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stopTimeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.terracotta,
  },
  prayerNoteText: {
    flex: 1,
    textAlign: 'right',
    fontSize: 10,
    fontWeight: '700',
    color: colors.jade,
  },
  stopName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  stopTip: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  stopFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  stopCategoryTag: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
  },
  stopOpenLink: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.terracotta,
  },
  packageBanner: {
    backgroundColor: colors.tealDeep,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  packageBannerLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: colors.ochre,
  },
  packageBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  packageBannerReason: {
    fontSize: 11,
    color: '#D5E3E2',
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  composerDock: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 14,
    gap: 8,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 2,
  },
  promptChip: {
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: 230,
  },
  promptChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.textPrimary,
    minHeight: 48,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
