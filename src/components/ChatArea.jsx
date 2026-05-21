// ============================================================
// ChatArea Component — AXIS AI Main Layout
// ============================================================

import { useEffect, useRef } from 'react';
import MessageBubble, { TypingIndicator } from './MessageBubble';
import InputBar from './InputBar';
import { isGroqConfigured, isGeminiConfigured, isOpenRouterConfigured, isOllamaConfigured } from '../services/aiService';

const SUGGESTED_PROMPTS = [
  { icon: '✍️', text: 'Viết email xin nghỉ phép chuyên nghiệp' },
  { icon: '💡', text: 'Giải thích Quantum Computing đơn giản' },
  { icon: '📋', text: 'Lập kế hoạch tập luyện 7 ngày' },
  { icon: '🔍', text: 'Phân tích ưu nhược điểm của Remote Work' },
];

const ChatArea = ({
  messages,
  isLoading,
  streamingText,
  user,
  settings,
  onSendMessage,
  onEditMessage,
  onRegenerate,
  onStopGeneration,
  onOpenSettings,
  onToggleMobileSidebar,
  conversationTitle,
  onUpdateSettings,
}) => {
  const messagesEndRef = useRef(null);
  const messagesAreaRef = useRef(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, streamingText]);

  const showWelcome = messages.length <= 1;

  // Xác định tên model đang dùng dựa trên settings và API availability
  const MODEL_LABELS = {
    'groq-llama':      '⚡ Llama 3.3 · Groq',
    'gemini-flash':    '✦ Gemini 1.5 Flash · Google',
    'openrouter-free': '🌐 Llama 3.1 8B · OpenRouter',
    'ollama-local':    '🖥️ Llama 3 · Ollama Local',
  };
  const getModelName = () => {
    const m = settings?.model;
    if (m && MODEL_LABELS[m]) return MODEL_LABELS[m];
    // fallback: dùng cái nào có sẵn
    if (isGroqConfigured) return '⚡ Llama 3.3 · Groq';
    if (isGeminiConfigured) return '✦ Gemini 1.5 Flash · Google';
    if (isOpenRouterConfigured) return '🌐 Llama 3.1 8B · OpenRouter';
    if (isOllamaConfigured) return '🖥️ Llama 3 · Ollama Local';
    return 'Offline Mode';
  };

  return (
    <div className="main-area">
      {/* ── Top Bar ── */}
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="mobile-menu-btn"
            onClick={onToggleMobileSidebar}
            title="Mở menu"
            aria-label="Menu"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>

          <div className="topbar-model-badge">
            <span className="topbar-model-dot" />
            {getModelName()}
          </div>
        </div>

        <div className="topbar-right">
          <button
            className="topbar-action-btn"
            onClick={onOpenSettings}
            title="Cài đặt"
            id="open-settings-btn"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '5px', verticalAlign: 'middle' }}>
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Cài đặt
          </button>
        </div>
      </header>

      {/* ── Messages Area ── */}
      <div className="messages-area" ref={messagesAreaRef} id="messages-area">
        {showWelcome ? (
          <div className="welcome-screen">
            {/* AXIS AI Logo */}
            <div className="welcome-orb">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-primary)' }}>
                <path d="M4.5 16.5 L12 3 L19.5 16.5 Z" />
                <path d="M8 12 L16 12" />
              </svg>
            </div>

            <div>
              <h1 className="welcome-title">How can I help you today?</h1>
              <p className="welcome-subtitle">Fast. Clean. Intelligent.</p>
            </div>

            <div className="welcome-chips">
              {SUGGESTED_PROMPTS.map(({ icon, text }) => (
                <button
                  key={text}
                  className="welcome-chip"
                  onClick={() => onSendMessage(text)}
                  id={`chip-${text.replace(/\s+/g, '-').toLowerCase().slice(0, 30)}`}
                >
                  <span style={{ marginRight: '8px' }}>{icon}</span>
                  {text}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const isLastAI = msg.role === 'assistant' && index === messages.length - 1;
              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  userInitial={user?.displayName?.[0]?.toUpperCase() || 'U'}
                  onEditMessage={onEditMessage}
                  onRegenerate={onRegenerate}
                  isLastAI={isLastAI}
                />
              );
            })}
          </>
        )}

        {isLoading && <TypingIndicator streamingText={streamingText} />}

        <div ref={messagesEndRef} style={{ height: 8 }} />
      </div>

      {/* ── Input Bar ── */}
      <InputBar
        onSend={onSendMessage}
        isLoading={isLoading}
        onStop={onStopGeneration}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
      />
    </div>
  );
};

export default ChatArea;
