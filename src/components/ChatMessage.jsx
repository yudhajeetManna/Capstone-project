import { Bot, User, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEMO_SCHEMES } from '../data/schemes';

function renderFormattedText(text) {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIdx} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={partIdx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function ChatMessage({ message }) {
  const isUser = message.sender === 'user';
  const relatedSchemes = (message.relatedSchemeIds || [])
    .map((id) => DEMO_SCHEMES.find((s) => s.id === id))
    .filter(Boolean);

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded ${
          isUser ? 'bg-[#123B63] text-white' : 'bg-[#EAF3FA] text-[#1B5E91]'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-5 w-5" />}
      </div>

      {/* Bubble */}
      <div className={`max-w-[85%] space-y-2 sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded px-4 py-3 text-sm ${
            isUser
              ? 'bg-[#123B63] text-white'
              : 'border border-[#DCE3EA] bg-white text-[#243447]'
          }`}
        >
          <div className="space-y-1">{renderFormattedText(message.text)}</div>

          {!isUser && relatedSchemes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-[#DCE3EA] pt-3">
              {relatedSchemes.map((scheme) => (
                <Link
                  key={scheme.id}
                  to={`/schemes/${scheme.id}`}
                  className="inline-flex items-center gap-1 rounded border border-[#1B5E91]/30 bg-[#EAF3FA] px-2.5 py-1.5 text-xs font-semibold text-[#1B5E91] transition-colors hover:bg-[#D6E9F7]"
                >
                  {scheme.name.replace(' (Demo)', '').replace(' — Demo Entry', '')}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          )}
        </div>

        {message.timestamp && (
          <p
            className={`px-1 text-[11px] text-[#64748B] ${
              isUser ? 'text-right' : 'text-left'
            }`}
          >
            {message.timestamp}
          </p>
        )}
      </div>
    </div>
  );
}
