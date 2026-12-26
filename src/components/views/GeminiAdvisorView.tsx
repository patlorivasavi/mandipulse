import React, { useState } from 'react';
import { Send, Bot, Sparkles, AlertCircle, RotateCcw } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import {
  CROPS,
  INITIAL_ADVISOR_PROMPTS,
  ROLE_DEFINITIONS,
  UserRole,
} from '../../data/agriData';

type AdvisorLanguage = 'English' | 'Telugu' | 'Hindi';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface GeminiAdvisorViewProps {
  role: UserRole;
  selectedCropId: string;
  truckTempC: number;
  tempAlertActive: boolean;
}

const GREETINGS: Record<AdvisorLanguage, string> = {
  English: 'Ask me anything about your crop, market, cold storage, or routing...',
  Telugu: 'మీ పంట, మార్కెట్ ధరలు, కోల్డ్ స్టోరేజ్ లేదా రూటింగ్ గురించి ఏదైనా అడగండి...',
  Hindi: 'अपनी फसल, मंडी भाव, कोल्ड स्टोरेज या रूट के बारे में कुछ भी पूछें...',
};

export const GeminiAdvisorView: React.FC<GeminiAdvisorViewProps> = ({
  role,
  selectedCropId,
  truckTempC,
  tempAlertActive,
}) => {
  const [language, setLanguage] = useState<AdvisorLanguage>('English');
  const [input, setInput] = useState('Where should I sell my tomatoes?');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const crop = CROPS.find((c) => c.id === selectedCropId) || CROPS[0];
  const suggestions = INITIAL_ADVISOR_PROMPTS[language][role];

  const handleLanguageSwitch = (lang: AdvisorLanguage) => {
    setLanguage(lang);
    setInput(INITIAL_ADVISOR_PROMPTS[lang][role][0]);
  };

  const buildContextSnapshot = () => {
    const canSeePrice = role === 'farmer' || role === 'admin';
    const lines = [
      `Active Role: ${ROLE_DEFINITIONS[role].label}`,
      `Selected Crop: ${crop.name} (${crop.defaultLotKg} kg lot, ideal temp ${crop.idealTempC}, shelf life ${crop.shelfLifeDays} days)`,
      `Cold-Chain Truck TS-09-CC-4821: ${truckTempC}°C (${tempAlertActive ? 'ALERT - Above safe threshold' : 'SAFE'})`,
      'Cold Storages: Shamshabad (2-4°C, 410 MT free), Medchal (1-3°C, 280 MT free), Uppal (2-6°C, 195 MT free)',
    ];
    if (canSeePrice) {
      lines.push(
        `Top Crops Today: Tomato ₹19/kg (Kothapet, +8%), Mango ₹68/kg (Bowenpally, +11%), Green Chilli ₹46/kg (Enumamula, +14%), Carrot ₹38/kg (Kothapet, +7%), Onion ₹24/kg (Gudimalkapur, +5%), Okra ₹34/kg (Gudimalkapur, +9%), Brinjal ₹28/kg (Kothapet, +6%), Potato ₹21/kg (Bowenpally, +3%)`
      );
      lines.push('Tomato 500 kg Net Profits: Kothapet ₹15,920 (24 km), Bowenpally ₹14,860 (29 km), Gudimalkapur ₹14,200 (16 km), Enumamula ₹13,950 (42 km). Store 7 days = ₹16,720.');
    }
    return lines.join('\n');
  };

  const handleSend = async (customText?: string) => {
    const question = (customText ?? input).trim();
    if (!question || loading) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: question,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          language,
          role,
          history: nextHistory.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
          contextSummary: buildContextSnapshot(),
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !data?.reply) {
        setErrorMsg(data?.error || 'Could not reach the AI advisor right now.');
        return;
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: 'ai',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);

      // Persist advisor history to Firestore when signed in with Firebase Auth
      const uid = auth.currentUser?.uid;
      if (uid) {
        try {
          const logId = `log_${Date.now()}`;
          await setDoc(doc(db, 'advisorLogs', logId), {
            id: logId,
            ownerId: uid,
            language,
            role,
            question: question.slice(0, 600),
            answer: data.reply.slice(0, 4000),
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit persistence
        }
      }
    } catch {
      setErrorMsg('Network error reaching the AI advisor. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            MandiPulse AI Advisor
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Live multilingual guidance scoped specifically to your <strong>{ROLE_DEFINITIONS[role].label}</strong> permissions.
          </p>
        </div>

        {/* Language switcher pills */}
        <div className="flex items-center gap-1 p-1 bg-white/85 rounded-xl border border-white/70 shadow-xs self-start sm:self-auto">
          {(['English', 'Telugu', 'Hindi'] as AdvisorLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => handleLanguageSwitch(lang)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                language === lang
                  ? 'bg-[#1B5E20] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'Telugu' ? 'తెలుగు' : lang === 'Hindi' ? 'हिन्दी' : 'English'}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden flex flex-col min-h-[540px]">
        {/* Assistant header banner */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#E8F5E9] via-white/90 to-[#E3F2FD]/70 border-b border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1B5E20] to-[#4CAF50] text-white flex items-center justify-center shadow-md shrink-0">
              <Bot className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-display font-bold text-slate-900 text-base">
                MandiPulse Smart Advisor
                <Sparkles className="w-4 h-4 text-[#2E7D32]" />
              </div>
              <p className="text-sm text-slate-700 mt-0.5">{GREETINGS[language]}</p>
            </div>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setErrorMsg('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Chat
            </button>
          )}
        </div>

        {/* Chat message viewport */}
        <div className="flex-1 p-5 sm:p-6 space-y-4 overflow-y-auto bg-white/55">
          {messages.length === 0 ? (
            <div className="py-6 space-y-4">
              <div className="text-xs font-semibold text-slate-500">Suggested Questions</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="text-left p-4 rounded-2xl bg-white/90 hover:bg-emerald-50/70 border border-slate-200/80 hover:border-emerald-300 text-sm font-medium text-slate-800 transition-all shadow-xs cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-[#1B5E20] text-white rounded-br-sm'
                      : 'bg-white border border-slate-200/80 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  <p>{msg.text}</p>
                  <div
                    className={`text-[10px] mt-1.5 ${
                      msg.sender === 'user' ? 'text-emerald-200 text-right' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-sm px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2E7D32] animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-[#2E7D32] animate-bounce [animation-delay:0.15s]" />
                <span className="w-2 h-2 rounded-full bg-[#2E7D32] animate-bounce [animation-delay:0.3s]" />
                <span className="text-xs ml-1">Analyzing Telangana market & cold-chain data...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 sm:p-5 bg-white/90 border-t border-slate-200/70 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={GREETINGS[language]}
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            Ask
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
