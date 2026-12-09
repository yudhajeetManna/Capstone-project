import { useEffect, useRef, useState } from 'react';
import { Bot, Info, RotateCcw, Send, ShieldAlert, Sparkles } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ChatMessage from '../components/ChatMessage';
import { useApp } from '../context/AppContext';
import { SUGGESTED_ASSISTANT_QUESTIONS } from '../data/schemes';
import {
  generateGroundedAssistantResponse,
  getConfiguredGeminiKey,
} from '../services/schemeExplainer';
import { generateAssistantReply } from '../utils/assistantMock';

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_MESSAGE = {
  id: 'welcome-msg',
  sender: 'assistant',
  text:
    'Namaste! I am the **UdyamSetu Scheme Assistant** (frontend demo simulation).\n\n' +
    'Ask me about government schemes for new founders, women entrepreneurs, manufacturing units, eligibility requirements, or required loan documents.\n\n' +
    'Please verify all information through official government sources before applying.',
  relatedSchemeIds: [],
  timestamp: 'Demo Ready',
};

export default function Assistant() {
  const { profile, settings, updateSettings } = useApp();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const groundedReply = await generateGroundedAssistantResponse(
      trimmed,
      profile,
      null,
      messages,
      settings.language || 'English'
    );
    const reply = groundedReply || generateAssistantReply(trimmed, profile);

    const botMsg = {
      id: `bot-${Date.now()}`,
      sender: 'assistant',
      text: reply.text,
      relatedSchemeIds: reply.relatedSchemeIds,
      timestamp: formatTime(),
    };
    setMessages((prev) => [...prev, botMsg]);
    setIsTyping(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <AppLayout
      title="Scheme Assistant"
      subtitle="Ask questions about government schemes, eligibility criteria, documents, and business support."
    >
      {/* Disclaimer Banner */}
      <div className="gov-warning-banner mb-5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D97320]" />
        <div className="text-xs">
          <strong>Grounded AI Guardrail Active:</strong>{' '}
          {getConfiguredGeminiKey()
            ? 'Connected to Gemini LLM with strict scheme-catalog grounding (no invented eligibility or benefits).'
            : 'Running in deterministic grounded mode on 30 verified schemes (configure a Gemini API key in Settings for live LLM explanations).'}{' '}
          Always verify final rules through{' '}
          <a
            href="https://www.myscheme.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1B5E91] underline"
          >
            official government sources
          </a>
          .
        </div>
      </div>

      {/* Chat Container */}
      <div className="gov-card flex h-[640px] flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b border-[#DCE3EA] bg-[#123B63] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-[#F28C28]">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Scheme Assistant</p>
              <p className="text-xs text-blue-200">Simulated Q&amp;A · Demo Guidance Only</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Assistant language"
              value={settings.language || 'English'}
              onChange={(e) => updateSettings({ language: e.target.value })}
              className="rounded border border-white/25 bg-[#00295A] px-2.5 py-1 text-xs font-semibold text-white focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Punjabi">ਪੰਜਾਬੀ (Punjabi)</option>
            </select>
            <button
              type="button"
              onClick={() => setMessages([INITIAL_MESSAGE])}
              className="inline-flex items-center gap-1.5 rounded border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Chat
            </button>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#F5F7FA] p-4 sm:p-5">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isTyping && (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded bg-[#EAF3FA] text-[#1B5E91]">
                <Bot className="h-5 w-5" />
              </div>
              <div className="rounded border border-[#DCE3EA] bg-white px-4 py-3 text-xs text-[#64748B]">
                Checking demo scheme guidance…
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Suggested Questions */}
        <div className="border-t border-[#DCE3EA] bg-[#F5F7FA] px-4 pb-2 pt-3 sm:px-5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            <Sparkles className="h-3.5 w-3.5 text-[#F28C28]" />
            Suggested Questions
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_ASSISTANT_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                disabled={isTyping}
                className="rounded border border-[#DCE3EA] bg-white px-3 py-1.5 text-xs font-medium text-[#243447] transition-colors hover:border-[#1B5E91]/40 hover:bg-[#EAF3FA] hover:text-[#1B5E91] disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2.5 border-t border-[#DCE3EA] bg-white p-4 sm:px-5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about schemes, eligibility, documents…"
            aria-label="Ask Scheme Assistant"
            className="gov-input flex-1"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="btn-gov-primary shrink-0 px-5"
          >
            <span className="hidden sm:inline">Send</span>
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Disclaimer note at bottom */}
      <div className="gov-info-banner mt-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E91]" />
        <p className="text-xs">
          Official government scheme information is available at{' '}
          <a href="https://www.myscheme.gov.in" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            MyScheme.gov.in
          </a>
          ,{' '}
          <a href="https://www.india.gov.in" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            India.gov.in
          </a>
          , and respective ministry portals.
        </p>
      </div>
    </AppLayout>
  );
}
