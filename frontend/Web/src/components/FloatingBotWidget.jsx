import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  X,
  Send,
  Maximize2,
  MessageSquare,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { askGeminiConcierge } from '../services/api';

const QUESTION_POOL = [
  'Halal seafood & mosques near me',
  '1-day Zamboanga heritage & coffee trail',
  'Closest mosque for Dhuhr prayer',
  'Best family tour package',
  'Fort Pilar Mass & shrine schedule',
  'Where to buy Yakan weaves & souvenirs?',
  'Authentic Satti & Kahawa Sug spots',
];

const INITIAL_WELCOME = {
  id: 'web-bot-welcome',
  sender: 'bot',
  text: 'Assalamu Alaikum! Tap a quick question below or ask SafarGo AI about Halal food, mosques, shrines, and Zamboanga itineraries.',
  plan: null,
};

function formatModelLabel(model) {
  if (!model || model === 'gemini-2.5-flash') return 'Live Gemini 2.5 Flash';
  return `Live ${model}`;
}

export default function FloatingBotWidget({ onViewPackages, persona = 'halal_tourist' }) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isFullChatOpen, setIsFullChatOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(1);
  const [vibe, setVibe] = useState('balanced');
  const [halalStrict, setHalalStrict] = useState(persona === 'halal_tourist');

  const [messages, setMessages] = useState([INITIAL_WELCOME]);

  useEffect(() => {
    setHalalStrict(persona === 'halal_tourist');
  }, [persona]);

  const miniScrollRef = useRef(null);
  const fullScrollRef = useRef(null);

  useEffect(() => {
    if (miniScrollRef.current) {
      miniScrollRef.current.scrollTop = miniScrollRef.current.scrollHeight;
    }
    if (fullScrollRef.current) {
      fullScrollRef.current.scrollTop = fullScrollRef.current.scrollHeight;
    }
  }, [messages, loading, isPopupOpen, isFullChatOpen]);

  const remainingQuestions = useMemo(() => {
    const asked = new Set(
      messages
        .filter((m) => m.sender === 'user')
        .map((m) => m.text.trim().toLowerCase())
    );
    return QUESTION_POOL.filter((q) => !asked.has(q.trim().toLowerCase())).slice(0, 4);
  }, [messages]);

  const handleResetChat = () => {
    if (loading) return;
    setMessages([INITIAL_WELCOME]);
    setInput('');
  };

  const handleSend = async (customQuestion) => {
    const query = (customQuestion ?? input).trim();
    if (!query || loading) return;

    const history = messages
      .filter((m) => m.id !== INITIAL_WELCOME.id && m.text)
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
    if (!customQuestion) setInput('');
    setLoading(true);

    try {
      const res = await askGeminiConcierge({
        prompt: query,
        days,
        vibe,
        halalStrict,
        persona,
        history,
      });
      if (res?.data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: 'bot',
            text: res.data.summary,
            plan: res.data,
            source: res.source,
            model: res.model,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const openFullChatUI = () => {
    setIsPopupOpen(false);
    setIsFullChatOpen(true);
  };

  return (
    <>
      {/* FULL-SCREEN CHATBOX UI (Redirect Target) */}
      {isFullChatOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#FAF7F2] dark:bg-[#082729] text-[#182026] dark:text-[#FAF7F2] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="SafarGo AI Full Chatbox"
        >
          {/* Full Chat Header */}
          <header className="border-b border-[#E6DFD3] dark:border-[#1B4A4D] bg-white dark:bg-[#0D3B3E] px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsFullChatOpen(false)}
                className="w-10 h-10 rounded-xl border border-[#E6DFD3] dark:border-white/20 flex items-center justify-center hover:bg-[#F2ECE1] dark:hover:bg-[#082729] cursor-pointer"
                aria-label="Back to landing page"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#B84322] dark:text-[#E09F3E] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Gemini AI Concierge
                </div>
                <h2 className="font-serif text-lg font-bold text-[#0D3B3E] dark:text-white">
                  SafarGo Full Chatbox
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1">
                {[1, 2, 3].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      days === d
                        ? 'bg-[#0D3B3E] dark:bg-[#E09F3E] text-white dark:text-[#082729]'
                        : 'bg-[#F2ECE1] dark:bg-[#082729] text-[#52606D] dark:text-slate-300'
                    }`}
                  >
                    {d}D
                  </button>
                ))}
              </div>
              <select
                value={vibe}
                onChange={(e) => setVibe(e.target.value)}
                aria-label="Trip vibe"
                className="rounded-xl border border-[#E6DFD3] dark:border-white/20 bg-[#FAF7F2] dark:bg-[#082729] px-3 py-2 text-xs font-bold"
              >
                <option value="balanced">Balanced</option>
                <option value="food">Halal Food</option>
                <option value="mosque">Mosques</option>
                <option value="cultural">Heritage</option>
              </select>
              <label className="hidden md:flex items-center gap-1.5 text-xs font-bold px-2">
                <input
                  type="checkbox"
                  checked={halalStrict}
                  onChange={(e) => setHalalStrict(e.target.checked)}
                  className="accent-[#1B7F5C]"
                />
                Tier 1–2 Only
              </label>
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6DFD3] dark:border-white/20 text-xs font-bold inline-flex items-center gap-1 hover:bg-[#F2ECE1] dark:hover:bg-[#082729] cursor-pointer"
                  aria-label="Reset chat conversation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>
              )}
            </div>
          </header>

          {/* Full Chat Messages Thread */}
          <div
            ref={fullScrollRef}
            className="flex-1 overflow-y-auto px-4 sm:px-6 py-6"
          >
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((msg) =>
                msg.sender === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[80%] rounded-2xl rounded-br-xs bg-[#0D3B3E] dark:bg-[#B84322] text-white px-4 py-3 text-sm leading-relaxed">
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#0D3B3E] border border-[#E09F3E] flex items-center justify-center text-[#E09F3E] shrink-0 mt-1">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="bg-white dark:bg-[#0D3B3E] border border-[#E6DFD3] dark:border-[#1B4A4D] rounded-2xl rounded-tl-xs p-4 space-y-2">
                        {msg.plan && (
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#E6F5EF] text-[#1B7F5C]">
                              <CheckCircle2 className="w-3 h-3" />
                              {msg.source === 'gemini-api'
                                ? formatModelLabel(msg.model)
                                : 'Verified Grounded Planner'}
                            </div>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F2ECE1] dark:bg-[#082729] text-[#52606D] dark:text-[#E09F3E]">
                              {msg.plan.response_type === 'direct_answer'
                                ? `${msg.plan.stops?.length || 0} Direct Picks`
                                : `${msg.plan.stops?.length || 0} Stop Itinerary`}
                            </span>
                          </div>
                        )}
                        {msg.plan?.title && (
                          <h3 className="font-serif text-lg font-bold text-[#0D3B3E] dark:text-white">
                            {msg.plan.title}
                          </h3>
                        )}
                        <p className="text-sm text-[#182026] dark:text-slate-200 leading-relaxed">
                          {msg.text}
                        </p>
                        {msg.plan?.halal_assurance_note && (
                          <div className="p-2.5 rounded-xl bg-[#E6F5EF] text-[#1B7F5C] text-xs font-semibold flex items-start gap-2">
                            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{msg.plan.halal_assurance_note}</span>
                          </div>
                        )}
                      </div>

                      {msg.plan?.stops?.map((stop, idx) => (
                        <div
                          key={`${stop.poi_id}-${idx}`}
                          className="bg-white dark:bg-[#0D3B3E] border border-[#E6DFD3] dark:border-[#1B4A4D] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-extrabold">
                              <span className="text-[#B84322] dark:text-[#E09F3E]">{stop.time}</span>
                              {stop.prayer_note && (
                                <span className="text-[#1B7F5C] dark:text-[#34D399]"> • {stop.prayer_note}</span>
                              )}
                            </div>
                            <div className="font-bold text-sm text-[#0D3B3E] dark:text-white mt-0.5">
                              {stop.poi_name}
                            </div>
                            <div className="text-xs text-[#52606D] dark:text-slate-300">
                              {stop.tip}
                            </div>
                          </div>
                          <span className="self-start sm:self-center text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-[#F2ECE1] dark:bg-[#082729] text-[#0D3B3E] dark:text-[#E09F3E]">
                            {stop.category} • {stop.tier}
                          </span>
                        </div>
                      ))}

                      {msg.plan?.recommended_package && onViewPackages && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsFullChatOpen(false);
                            onViewPackages();
                          }}
                          className="w-full text-left bg-[#0D3B3E] dark:bg-[#B84322] text-white rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#E09F3E]">
                              Recommended: {msg.plan.recommended_package.package_code?.replace('_', ' ').toUpperCase()}
                            </div>
                            <div className="text-xs text-[#D5E3E2] mt-0.5">
                              {msg.plan.recommended_package.reason}
                            </div>
                          </div>
                          <span className="text-xs font-bold underline shrink-0">View Tour →</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              )}

              {loading && (
                <div className="text-xs font-bold text-[#52606D] dark:text-slate-300">
                  SafarGo AI is looking up verified Zamboanga picks...
                </div>
              )}
            </div>
          </div>

          {/* Full Chat Bottom Composer */}
          <div className="border-t border-[#E6DFD3] dark:border-[#1B4A4D] bg-white dark:bg-[#0D3B3E] p-4 shrink-0">
            <div className="max-w-3xl mx-auto space-y-2.5">
              {remainingQuestions.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {remainingQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full bg-[#F2ECE1] dark:bg-[#082729] border border-[#E6DFD3] dark:border-[#1B4A4D] text-[#0D3B3E] dark:text-[#E09F3E] hover:bg-[#E6DFD3] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask SafarGo AI about Halal food, mosques, or custom routes..."
                  className="flex-1 rounded-xl border border-[#E6DFD3] dark:border-white/20 bg-[#FAF7F2] dark:bg-[#082729] px-4 py-3 text-sm focus:outline-none focus:border-[#0D3B3E]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label="Send message"
                  className="bg-[#B84322] hover:bg-[#9C361A] disabled:opacity-50 text-white font-bold px-5 rounded-xl min-h-[48px] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM-RIGHT WIDGET (Predefined Questions + Mini Chatbox + Redirect Button) */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
        {isPopupOpen && (
          <div
            className="w-[350px] max-w-[calc(100vw-2.5rem)] bg-white dark:bg-[#0D3B3E] text-[#182026] dark:text-white rounded-3xl border border-[#E6DFD3] dark:border-[#1B4A4D] shadow-2xl overflow-hidden flex flex-col"
            role="dialog"
            aria-label="SafarGo AI Quick Assistant"
          >
            {/* Popup Header */}
            <div className="px-4 py-3 bg-[#FAF7F2] dark:bg-[#082729] border-b border-[#E6DFD3] dark:border-[#1B4A4D] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#0D3B3E] border border-[#E09F3E] flex items-center justify-center text-[#E09F3E]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#0D3B3E] dark:text-white">
                    SafarGo AI Bot
                  </div>
                  <div className="text-[10px] font-semibold text-[#52606D] dark:text-slate-300">
                    Gemini Travel Assistant
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    aria-label="Reset floating chat"
                    className="w-8 h-8 rounded-full bg-[#F2ECE1] dark:bg-[#0D3B3E] flex items-center justify-center text-[#52606D] dark:text-slate-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={openFullChatUI}
                  className="bg-[#B84322] hover:bg-[#9C361A] text-white text-[11px] font-bold px-2.5 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Full Chat</span>
                  <Maximize2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPopupOpen(false)}
                  aria-label="Close floating chat"
                  className="w-8 h-8 rounded-full bg-[#F2ECE1] dark:bg-[#0D3B3E] flex items-center justify-center text-[#52606D] dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Unasked Follow-Up Quick Questions */}
            {remainingQuestions.length > 0 && (
              <div className="px-3.5 py-2.5 border-b border-[#E6DFD3] dark:border-[#1B4A4D] bg-white dark:bg-[#0D3B3E]">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#82909E] mb-1.5">
                  {messages.length > 1 ? 'Follow-Up Suggestions' : 'Quick Questions'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {remainingQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F2ECE1] dark:bg-[#082729] border border-[#E6DFD3] dark:border-[#1B4A4D] text-[#0D3B3E] dark:text-[#E09F3E] hover:bg-[#E6DFD3] cursor-pointer text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Mini Chatbox Thread */}
            <div
              ref={miniScrollRef}
              className="h-52 overflow-y-auto p-3.5 space-y-2.5 bg-[#FAF7F2] dark:bg-[#082729]/60"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-[#0D3B3E] dark:bg-[#B84322] text-white rounded-br-xs'
                        : 'bg-white dark:bg-[#0D3B3E] border border-[#E6DFD3] dark:border-[#1B4A4D] text-[#182026] dark:text-slate-100 rounded-bl-xs'
                    }`}
                  >
                    <p>{m.text}</p>
                    {Array.isArray(m.plan?.stops) && m.plan.stops.length > 0 && (
                      <ul className="mt-1.5 pt-1.5 border-t border-[#E6DFD3] dark:border-white/15 space-y-1 text-[11px]">
                        {m.plan.stops.slice(0, 3).map((s, i) => (
                          <li key={i} className="font-semibold text-[#0D3B3E] dark:text-[#E09F3E]">
                            • {s.time} — {s.poi_name}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-[11px] font-semibold text-[#52606D] dark:text-slate-300">
                  Thinking...
                </div>
              )}
            </div>

            {/* Mini Chat Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-2.5 bg-white dark:bg-[#0D3B3E] border-t border-[#E6DFD3] dark:border-[#1B4A4D] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a question..."
                className="flex-1 rounded-xl border border-[#E6DFD3] dark:border-white/20 bg-[#FAF7F2] dark:bg-[#082729] px-3 py-2 text-xs focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send chat message"
                className="w-9 h-9 rounded-xl bg-[#B84322] hover:bg-[#9C361A] disabled:opacity-50 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Redirect to Full Chat UI Button */}
            <button
              type="button"
              onClick={openFullChatUI}
              className="w-full py-2.5 px-4 bg-[#F2ECE1] dark:bg-[#082729] border-t border-[#E6DFD3] dark:border-[#1B4A4D] text-xs font-extrabold text-[#0D3B3E] dark:text-[#E09F3E] hover:bg-[#E6DFD3] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Open Full Chatbox UI →</span>
            </button>
          </div>
        )}

        {/* Persistent Bottom-Right Bot Trigger Button */}
        <button
          type="button"
          onClick={() => setIsPopupOpen((prev) => !prev)}
          aria-label="Open SafarGo AI travel bot"
          className="h-14 px-5 rounded-full bg-[#0D3B3E] hover:bg-[#082729] dark:bg-[#B84322] dark:hover:bg-[#9C361A] text-white border-2 border-[#E09F3E] shadow-xl inline-flex items-center gap-2.5 cursor-pointer transition-transform active:scale-95"
        >
          {isPopupOpen ? (
            <X className="w-5 h-5 text-[#E09F3E]" />
          ) : (
            <Sparkles className="w-5 h-5 text-[#E09F3E]" />
          )}
          <span className="text-xs font-extrabold tracking-wide">
            {isPopupOpen ? 'Close Bot' : 'Ask SafarGo AI'}
          </span>
        </button>
      </div>
    </>
  );
}
