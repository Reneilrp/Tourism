import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { askGeminiConcierge } from '../services/api';

const QUESTION_POOL = [
  'Halal seafood & mosques near me',
  '1-day Zamboanga heritage & coffee trail',
  'Closest mosque for Dhuhr prayer',
  'Best family tour package',
  'Fort Pilar Mass & shrine schedule',
  'Where to buy Yakan weaves & souvenirs?',
];

export default function FloatingBotWidget({ navigationRef, currentRoute }) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const { userPersona = 'halal_tourist' } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'bot-init',
      sender: 'bot',
      text: 'Hi traveler! Tap a quick question below or ask me anything about Zamboanga Halal spots, mosques, shrines & tours.',
      plan: null,
    },
  ]);

  const remainingQuestions = useMemo(() => {
    const asked = new Set(
      messages
        .filter((m) => m.sender === 'user')
        .map((m) => m.text.trim().toLowerCase())
    );
    return QUESTION_POOL.filter((q) => !asked.has(q.trim().toLowerCase())).slice(0, 4);
  }, [messages]);

  // Hide on full-screen modals, detail views, and the full Concierge Chatbox screen
  const hiddenRoutes = ['Concierge', 'PlaceDetail', 'QiblaCompass'];
  if (hiddenRoutes.includes(currentRoute)) {
    return null;
  }

  // Position cleanly above the bottom tab bar (58 + bottomPadding)
  const tabBottomOffset = 58 + Math.max(insets.bottom, 10) + 12;

  const handleAsk = async (questionText) => {
    const query = (questionText ?? input).trim();
    if (!query || loading) return;

    const history = messages
      .filter((m) => m.id !== 'bot-init' && m.text)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.plan?.title ? `${m.plan.title}: ${m.text}` : m.text,
      }));

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!questionText) setInput('');
    setLoading(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const res = await askGeminiConcierge({
        prompt: query,
        days: 1,
        vibe: 'balanced',
        halalStrict: userPersona === 'halal_tourist',
        persona: userPersona,
        history,
      });
      if (res?.data) {
        const stopNames = (res.data.stops || [])
          .slice(0, 3)
          .map((s) => `${s.time} — ${s.poi_name}`)
          .join('\n• ');
        const replyText = stopNames
          ? `${res.data.summary}\n\n• ${stopNames}`
          : res.data.summary;

        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: 'bot',
            text: replyText,
            plan: res.data,
            source: res.source,
            model: res.model,
          },
        ]);
      }
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const handleOpenFullChat = () => {
    setIsOpen(false);
    if (navigationRef?.isReady()) {
      navigationRef.navigate('Concierge', {
        initialMessages: messages,
      });
    }
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Backdrop when floating popover is open */}
      {isOpen && (
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        />
      )}

      {/* Floating Predefined Questions + Mini Chatbox */}
      {isOpen && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.popoverWrap, { bottom: tabBottomOffset + 64 }]}
          pointerEvents="box-none"
        >
          <View style={styles.popoverCard}>
            {/* Header + Redirect to Full Chat UI Button */}
            <View style={styles.popoverHeader}>
              <View style={styles.headerTitleRow}>
                <View style={styles.botDot}>
                  <Ionicons name="sparkles" size={14} color={colors.ochre} />
                </View>
                <View>
                  <Text style={styles.popoverTitle}>SafarGo AI Bot</Text>
                  <Text style={styles.popoverSub}>Gemini Travel Concierge</Text>
                </View>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.fullChatBtn}
                  onPress={handleOpenFullChat}
                  activeOpacity={0.85}
                >
                  <Text style={styles.fullChatBtnText}>Full Chat</Text>
                  <Ionicons name="expand-outline" size={13} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setIsOpen(false)}
                  accessibilityLabel="Close assistant"
                >
                  <Ionicons name="close" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Unasked Predefined / Follow-up Question Pills */}
            {remainingQuestions.length > 0 && (
              <View style={styles.predefinedSection}>
                <Text style={styles.predefinedLabel}>
                  {messages.length > 1 ? 'FOLLOW-UP QUESTIONS' : 'QUICK QUESTIONS'}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.predefinedRow}
                >
                  {remainingQuestions.map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={styles.questionPill}
                      onPress={() => handleAsk(q)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.questionPillText}>{q}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Mini Chatbox Thread */}
            <ScrollView
              ref={scrollRef}
              style={styles.chatScroll}
              contentContainerStyle={styles.chatScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {messages.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.msgBubble,
                    m.sender === 'user' ? styles.msgUser : styles.msgBot,
                  ]}
                >
                  <Text
                    style={[
                      styles.msgText,
                      m.sender === 'user' && styles.msgTextUser,
                    ]}
                  >
                    {m.text}
                  </Text>
                </View>
              ))}
              {loading && (
                <View style={[styles.msgBubble, styles.msgBot, styles.loadingRow]}>
                  <ActivityIndicator size="small" color={colors.terracotta} />
                  <Text style={styles.loadingText}>Thinking...</Text>
                </View>
              )}
            </ScrollView>

            {/* Mini Chat Input + Redirect Footer */}
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={input}
                onChangeText={setInput}
                placeholder="Ask SafarGo AI..."
                placeholderTextColor={colors.textMuted}
                onSubmitEditing={() => handleAsk()}
                returnKeyType="send"
              />
              <TouchableOpacity
                style={[styles.sendBtn, !input.trim() && { opacity: 0.5 }]}
                onPress={() => handleAsk()}
                disabled={!input.trim() || loading}
                accessibilityLabel="Send question"
              >
                <Ionicons name="send" size={15} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.redirectFooterBtn}
              onPress={handleOpenFullChat}
              activeOpacity={0.85}
            >
              <Ionicons name="chatbubbles-outline" size={14} color={colors.tealDeep} />
              <Text style={styles.redirectFooterText}>
                Open Full Chatbox UI →
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {/* Persistent Bottom-Right Floating Bot Button */}
      <TouchableOpacity
        style={[styles.fab, { bottom: tabBottomOffset }]}
        activeOpacity={0.9}
        onPress={() => setIsOpen((prev) => !prev)}
        accessibilityLabel="Open SafarGo AI assistant"
      >
        <Ionicons
          name={isOpen ? 'close' : 'sparkles'}
          size={22}
          color={colors.ochre}
        />
        {!isOpen && <Text style={styles.fabLabel}>AI</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 39, 41, 0.25)',
  },
  fab: {
    position: 'absolute',
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.tealDeep,
    borderWidth: 2,
    borderColor: colors.ochre,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.tealDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 120,
  },
  fabLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: -2,
  },
  popoverWrap: {
    position: 'absolute',
    right: 16,
    left: 16,
    alignItems: 'flex-end',
    zIndex: 120,
  },
  popoverCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.tealDark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 14,
  },
  popoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  botDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.tealDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popoverTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.tealDeep,
  },
  popoverSub: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.terracotta,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  fullChatBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.sandstone,
    alignItems: 'center',
    justifyContent: 'center',
  },
  predefinedSection: {
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  predefinedLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.textMuted,
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  predefinedRow: {
    paddingHorizontal: 14,
    gap: 6,
  },
  questionPill: {
    backgroundColor: colors.sandstone,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  questionPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.tealDeep,
  },
  chatScroll: {
    maxHeight: 200,
    backgroundColor: colors.background,
  },
  chatScrollContent: {
    padding: 12,
    gap: 8,
  },
  msgBubble: {
    maxWidth: '88%',
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  msgBot: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  msgUser: {
    alignSelf: 'flex-end',
    backgroundColor: colors.tealDeep,
  },
  msgText: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  msgTextUser: {
    color: '#FFFFFF',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  loadingText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: colors.textPrimary,
    minHeight: 40,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redirectFooterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.sandstone,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  redirectFooterText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.tealDeep,
  },
});
