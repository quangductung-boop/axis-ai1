// ============================================================
// InputBar Component — AXIS AI Chat Input (No Voice)
// ============================================================

import { useRef, useState, useEffect } from 'react';

const AttachIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
  </svg>
);

const SendIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="19" x2="12" y2="5"/>
    <polyline points="5 12 12 5 19 12"/>
  </svg>
);

const StopIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
    <rect x="4" y="4" width="16" height="16" rx="3"/>
  </svg>
);

const InputBar = ({ onSend, isLoading, onStop }) => {
  const [text, setText] = useState('');
  const [attachedFiles, setAttachedFiles] = useState([]);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 210) + 'px';
  }, [text]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed && attachedFiles.length === 0) return;
    if (isLoading) return;

    let fullText = trimmed;
    if (attachedFiles.length > 0) {
      const fileTexts = attachedFiles.map(f => `[File: ${f.name}]\n${f.content}`).join('\n\n');
      fullText = trimmed ? `${trimmed}\n\n${fileTexts}` : fileTexts;
    }

    onSend(fullText);
    setText('');
    setAttachedFiles([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const readFiles = await Promise.all(
      files.map(file => new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve({ name: file.name, content: ev.target.result });
        reader.onerror = () => resolve({ name: file.name, content: '[Lỗi đọc file]' });
        reader.readAsText(file);
      }))
    );

    setAttachedFiles(prev => [...prev, ...readFiles]);
    e.target.value = '';
  };

  const removeFile = (idx) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const canSend = (text.trim().length > 0 || attachedFiles.length > 0) && !isLoading;

  return (
    <div className="input-bar">
      {/* File chips */}
      {attachedFiles.length > 0 && (
        <div className="attached-files-row">
          {attachedFiles.map((f, i) => (
            <div key={i} className="file-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--text-muted)' }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <span style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>{f.name}</span>
              <button className="file-chip-remove" onClick={() => removeFile(i)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {/* Main input */}
      <div className="input-wrapper">
        {/* Attach */}
        <button
          type="button"
          className="input-icon-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Đính kèm file"
        >
          <AttachIcon />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".txt,.md,.json,.csv,.js,.ts,.jsx,.tsx,.py,.html,.css"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          id="chat-input"
          className="chat-input"
          placeholder="Nhập câu hỏi..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          autoFocus
          aria-label="Nhập tin nhắn"
        />

        {/* Send / Stop */}
        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          {isLoading ? (
            <button
              className="send-btn-circle stop"
              onClick={onStop}
              title="Dừng phản hồi"
            >
              <StopIcon />
            </button>
          ) : (
            <button
              className={`send-btn-circle ${canSend ? 'active' : 'inactive'}`}
              onClick={handleSend}
              disabled={!canSend}
              title="Gửi tin nhắn"
            >
              <SendIcon />
            </button>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="input-footer">
        <span className="input-hint">
          AXIS AI có thể mắc sai sót.&nbsp;·&nbsp;
          <kbd style={{ fontFamily: 'inherit', fontSize: '10px', background: 'rgba(255,255,255,0.06)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(255,255,255,0.08)' }}>Enter</kbd> để gửi&nbsp;
          <kbd style={{ fontFamily: 'inherit', fontSize: '10px', background: 'rgba(255,255,255,0.06)', padding: '1px 5px', borderRadius: '3px', border: '1px solid rgba(255,255,255,0.08)' }}>Shift+Enter</kbd> để xuống dòng
        </span>
      </div>
    </div>
  );
};

export default InputBar;
