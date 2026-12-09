import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Maximize2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import ChatMessage from './ChatMessage';
import { useApp } from '../context/AppContext';
import {
  generateGroundedAssistantResponse,
  getConfiguredGeminiKey,
} from '../services/schemeExplainer';

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const QUICK_PROMPTS = [
  'Best schemes for my profile',
  'What information am I missing?',
  'Compare PMEGP and MUDRA',
  'How to get Udyam registration?',
];

export default function FloatingAssistant() {
  const { pathname } = useLocation();
  const { profile, settings } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'float-welcome',
      sender: 'assistant',
      text:
        'Namaste! I am your active **UdyamSetu AI Assistant**.\n\n' +
        'Ask me anything about the **30 verified government schemes**, your **eligibility & missing profile info**, or **business topics** (Udyam, DPR, FSSAI, collateral-free loans).',
      relatedSchemeIds: [],
      timestamp: 'Active AI',
    },
  ]);

  const bottomRef = useRef(null);
  const hoverTimerRef = useRef(null);

  // Extract active scheme ID if user is on /schemes/:id
  const schemeMatch = pathname.match(/^\/schemes\/([^/]+)$/);
  const contextSchemeId = schemeMatch ? schemeMatch[1] : null;

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isThinking, isOpen]);

  // Do not show floating widget on the dedicated /assistant page
  if (pathname === '/assistant') {
    return null;
  }

  const handleMouseEnter = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    hoverTimerRef.current = setTimeout(() => {
      setIsHovered(false);
    }, 180);
  };

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || isThinking) return;

    if (!isOpen) {
      setIsOpen(true);
      setIsHovered(false);
    }

    const userMsg = {
      id: `float-user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    const minThinkDelay = new Promise((resolve) => setTimeout(resolve, 450));
    const [reply] = await Promise.all([
      generateGroundedAssistantResponse(
        trimmed,
        profile,
        contextSchemeId,
        messages,
        settings.language || 'English'
      ),
      minThinkDelay,
    ]);

    const botMsg = {
      id: `float-bot-${Date.now()}`,
      sender: 'assistant',
      text: reply.text,
      relatedSchemeIds: reply.relatedSchemeIds || [],
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, botMsg]);
    setIsThinking(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const hasLiveKey = Boolean(getConfiguredGeminiKey());

  return (
    <div
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── Expanded Floating Chat Drawer ── */}
      {isOpen && (
        <div className="mb-3 flex h-[540px] w-[calc(100vw-2.5rem)] max-w-[400px] flex-col overflow-hidden rounded-gov-lg border border-[#DCE3EA] bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#DCE3EA] bg-[#123B63] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-8 w-8 items-center justify-center rounded bg-[#F28C28]">
                <Bot className="h-4 w-4 text-white" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#123B63] bg-[#138808]" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">UdyamSetu AI Assistant</p>
                <p className="flex items-center gap-1 text-[10px] text-blue-200">
                  <ShieldCheck className="h-3 w-3 text-[#A5D6A7]" />
                  {hasLiveKey ? 'Gemini LLM · Grounded' : 'Active Grounded AI · 30 Schemes'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMessages((prev) => [prev[0]])
                }
                title="Reset chat"
                aria-label="Reset chat"
                className="rounded p-1.5 text-blue-100 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <Link
                to="/assistant"
                onClick={() => setIsOpen(false)}
                title="Open full page assistant"
                aria-label="Open full page assistant"
                className="rounded p-1.5 text-blue-100 hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize"
                aria-label="Close assistant"
                className="rounded p-1.5 text-blue-100 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Context Pill when viewing a specific scheme */}
          {contextSchemeId && (
            <div className="border-b border-[#DCE3EA] bg-[#EAF3FA] px-3.5 py-1.5 text-[11px] font-medium text-[#123B63]">
              Context active: Viewing scheme <strong className="uppercase">{contextSchemeId}</strong> — ask about its eligibility or documents.
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F5F7FA] p-3.5">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}

            {isThinking && (
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#EAF3FA] text-[#123B63]">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="rounded-gov border border-[#DCE3EA] bg-white px-3 py-2 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#123B63]">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#F28C28]" />
                    Thinking · Analyzing schemes &amp; profile...
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[#DCE3EA] bg-white px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                disabled={isThinking}
                className="shrink-0 rounded-gov border border-[#DCE3EA] bg-[#F5F7FA] px-2.5 py-1 text-[11px] font-medium text-[#243447] transition-colors hover:border-[#1B5E91] hover:bg-[#EAF3FA] hover:text-[#123B63]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#DCE3EA] bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about schemes or business..."
              className="gov-input py-2 text-xs"
              aria-label="Ask AI Assistant"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="btn-gov-primary shrink-0 px-3 py-2 disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* ── Hover Quick-Preview Card (shown on hover when closed) ── */}
      {!isOpen && isHovered && (
        <div className="mb-3 w-72 rounded-gov-lg border border-[#DCE3EA] bg-white p-3.5 shadow-xl">
          <div className="flex items-center gap-2 border-b border-[#DCE3EA] pb-2">
            <Sparkles className="h-4 w-4 text-[#F28C28]" />
            <p className="text-xs font-bold text-[#123B63]">Ask UdyamSetu AI</p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[#64748B]">
            Get instant grounded answers across 30+ schemes, check missing info, or ask any business question.
          </p>
          <div className="mt-2.5 space-y-1.5">
            {QUICK_PROMPTS.slice(0, 3).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                className="block w-full rounded border border-[#DCE3EA] bg-[#F5F7FA] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#123B63] transition-colors hover:border-[#1B5E91] hover:bg-[#EAF3FA]"
              >
                → {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Floating Right-Corner Trigger Button ── */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setIsHovered(false);
        }}
        aria-label={isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
        className="group flex items-center gap-2.5 rounded-full border-2 border-white bg-[#123B63] px-4 py-3 text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1B5E91] hover:shadow-xl"
      >
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F28C28]">
          {isOpen ? <X className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
        </div>
        <span className="text-xs font-bold tracking-wide">
          {isOpen ? 'Close AI' : 'AI Assistant'}
        </span>
      </button>
    </div>
  );
}
