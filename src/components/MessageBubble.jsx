// ============================================================
// MessageBubble Component — Premium Message Layout & Markdown
// ============================================================

import { useState, useMemo } from 'react';

const formatTimestamp = (date) => {
  try {
    return new Date(date).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return '';
  }
};

// Copy / Check SVG Icons
const CopyIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);

const RegenerateIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
  </svg>
);

// Component Code Block hỗ trợ Copy mã nguồn
const CodeBlock = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className="codeblock-container">
      <div className="codeblock-header">
        <span className="codeblock-lang">{language || 'code'}</span>
        <button className="codeblock-copy" onClick={handleCopy} title="Sao chép mã">
          {copied ? 'Đã sao chép' : 'Sao chép'}
        </button>
      </div>
      <pre className="codeblock-pre">
        <code>{code.trim()}</code>
      </pre>
    </div>
  );
};

// Xử lý định dạng inline (Bold, Italic, Link, Inline Code)
const parseInlineElements = (text, keyPrefix) => {
  if (!text) return '';

  const parts = text.split(/(`[^`\n]+`)/g);
  
  return parts.map((part, index) => {
    const key = `${keyPrefix}-inline-${index}`;
    
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={key} className="inline-code">{part.slice(1, -1)}</code>;
    }

    const linkParts = part.split(/(\[[^\]]+\]\([^)]+\))/g);
    
    return linkParts.map((lPart, lIndex) => {
      const lKey = `${key}-${lIndex}`;
      
      if (lPart.startsWith('[') && lPart.includes('](')) {
        const textMatch = lPart.match(/\[([^\]]+)\]/);
        const urlMatch = lPart.match(/\(([^)]+)\)/);
        if (textMatch && urlMatch) {
          return (
            <a 
              key={lKey} 
              href={urlMatch[1]} 
              target="_blank" 
              rel="noopener noreferrer"
              className="chat-link"
              style={{ color: '#60a5fa', textDecoration: 'underline' }}
            >
              {textMatch[1]}
            </a>
          );
        }
      }

      const boldParts = lPart.split(/(\*\*[^*]+\*\*)/g);
      
      return boldParts.map((bPart, bIndex) => {
        const bKey = `${lKey}-${bIndex}`;
        
        if (bPart.startsWith('**') && bPart.endsWith('**')) {
          return <strong key={bKey}>{bPart.slice(2, -2)}</strong>;
        }

        const italicParts = bPart.split(/(\*[^*]+\*|_[^_]+_)/g);
        
        return italicParts.map((iPart, iIndex) => {
          const iKey = `${bKey}-${iIndex}`;
          if ((iPart.startsWith('*') && iPart.endsWith('*')) || (iPart.startsWith('_') && iPart.endsWith('_'))) {
            return <em key={iKey}>{iPart.slice(1, -1)}</em>;
          }
          return iPart;
        });
      });
    });
  });
};

// Bộ phân tích cú pháp Markdown tự chế gọn nhẹ
const parseMarkdown = (content) => {
  if (!content) return [];

  const lines = content.split('\n');
  const elements = [];
  
  let inCodeBlock = false;
  let codeLanguage = '';
  let codeBuffer = [];
  
  let inList = false;
  let isOrderedList = false;
  let listItems = [];

  let inTable = false;
  let tableHeaders = [];
  let tableRows = [];

  const flushList = (index) => {
    if (listItems.length > 0) {
      const ListTag = isOrderedList ? 'ol' : 'ul';
      elements.push(
        <ListTag key={`list-${index}`} className={isOrderedList ? 'chat-ol' : 'chat-ul'}>
          {listItems.map((item, itemIdx) => (
            <li key={`list-${index}-item-${itemIdx}`} className="chat-li">
              {parseInlineElements(item, `list-item-${index}-${itemIdx}`)}
            </li>
          ))}
        </ListTag>
      );
      listItems = [];
      inList = false;
    }
  };

  const flushTable = (index) => {
    if (inTable) {
      elements.push(
        <div key={`table-wrapper-${index}`} className="table-wrapper">
          <table className="chat-table">
            <thead>
              <tr>
                {tableHeaders.map((h, i) => (
                  <th key={`th-${index}-${i}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, rIdx) => (
                <tr key={`tr-${index}-${rIdx}`}>
                  {row.map((cell, cIdx) => (
                    <td key={`td-${index}-${rIdx}-${cIdx}`}>
                      {parseInlineElements(cell, `cell-${index}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableRows = [];
      tableHeaders = [];
      inTable = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <CodeBlock
            key={`code-${i}`}
            language={codeLanguage}
            code={codeBuffer.join('\n')}
          />
        );
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        flushList(i);
        flushTable(i);
        inCodeBlock = true;
        codeLanguage = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    if (line.startsWith('> ')) {
      flushList(i);
      flushTable(i);
      elements.push(
        <blockquote key={`quote-${i}`} className="chat-blockquote">
          {parseInlineElements(line.slice(2), `q-${i}`)}
        </blockquote>
      );
      continue;
    }

    if (line.startsWith('#')) {
      flushList(i);
      flushTable(i);
      const match = line.match(/^(#{1,3})\s+(.*)$/);
      if (match) {
        const level = match[1].length;
        const text = match[2];
        const HeadingTag = `h${level}`;
        elements.push(
          <HeadingTag key={`h-${i}`} className={`chat-h${level}`}>
            {parseInlineElements(text, `h-text-${i}`)}
          </HeadingTag>
        );
        continue;
      }
    }

    const unorderedMatch = line.match(/^[\s]*[-*+]\s+(.*)$/);
    const orderedMatch = line.match(/^[\s]*\d+\.\s+(.*)$/);

    if (unorderedMatch || orderedMatch) {
      const match = unorderedMatch || orderedMatch;
      const currentOrdered = !!orderedMatch;
      const text = match[1];

      if (inList && isOrderedList !== currentOrdered) {
        flushList(i);
      }

      inList = true;
      isOrderedList = currentOrdered;
      listItems.push(text);
      continue;
    } else if (inList) {
      flushList(i);
    }

    const isTableRow = line.startsWith('|') && line.endsWith('|');
    if (isTableRow) {
      const cells = line.split('|').map(c => c.trim()).slice(1, -1);
      const isSeparator = cells.every(c => /^:?-+:?$/.test(c));
      
      if (isSeparator) continue;

      if (!inTable) {
        flushList(i);
        inTable = true;
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      flushTable(i);
    }

    if (line.trim() === '') {
      elements.push(<div key={`space-${i}`} className="paragraph-space" style={{ height: '10px' }} />);
    } else {
      elements.push(
        <p key={`p-${i}`} className="chat-paragraph">
          {parseInlineElements(line, `p-${i}`)}
        </p>
      );
    }
  }

  flushList(lines.length);
  flushTable(lines.length);

  return elements;
};

// Typing indicator
export const TypingIndicator = ({ streamingText }) => {
  const renderedContent = useMemo(() => parseMarkdown(streamingText), [streamingText]);

  if (streamingText) {
    return (
      <div className="message-row ai">
        <div className="ai-avatar-dot">✦</div>
        <div className="message-content">
          <div className="message-bubble ai">
            {renderedContent}
            <span className="streaming-cursor" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="message-row ai">
      <div className="ai-avatar-dot">✦</div>
      <div className="message-content">
        <div className="message-bubble ai">
          <div className="typing-indicator">
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Message Bubble
const MessageBubble = ({ message, userInitial = 'U', onEditMessage, onRegenerate, isLastAI }) => {
  const isUser = message.role === 'user';
  const [isEditing, setIsEditing] = useState(false);
  const [editVal, setEditVal] = useState(message.content);
  const [copied, setCopied] = useState(false);

  const renderedContent = useMemo(() => parseMarkdown(message.content), [message.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveEdit = () => {
    if (editVal.trim() && editVal.trim() !== message.content) {
      onEditMessage(message.id, editVal.trim());
    }
    setIsEditing(false);
  };

  return (
    <div className={`message-row ${isUser ? 'user' : 'ai'}`}>
      {!isUser && <div className="ai-avatar-dot">✦</div>}

      <div className="message-content">
        {isEditing ? (
          <div className="edit-message-container" style={{ width: '100%' }}>
            <textarea
              className="edit-message-textarea"
              value={editVal}
              onChange={(e) => setEditVal(e.target.value)}
              rows={4}
            />
            <div className="edit-message-actions">
              <button className="edit-cancel-btn" onClick={() => setIsEditing(false)}>
                Hủy
              </button>
              <button className="edit-confirm-btn" onClick={handleSaveEdit}>
                Lưu & Gửi
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={`message-bubble ${isUser ? 'user' : 'ai'}`}>
              {renderedContent}
            </div>
            
            {/* Action Bar */}
            <div className="message-timestamp">
              <span>{formatTimestamp(message.timestamp)}</span>
              <span>·</span>
              
              <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                {/* Copy Button */}
                <button 
                  className="msg-action-btn" 
                  onClick={handleCopy}
                  title="Sao chép câu trả lời"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? 'Đã sao chép' : 'Sao chép'}
                </button>

                {/* Edit Button for User message */}
                {isUser && onEditMessage && (
                  <button 
                    className="msg-action-btn" 
                    onClick={() => {
                      setIsEditing(true);
                      setEditVal(message.content);
                    }}
                    title="Chỉnh sửa tin nhắn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <EditIcon />
                    Sửa
                  </button>
                )}

                {/* Regenerate Button for last AI message */}
                {!isUser && isLastAI && onRegenerate && (
                  <button 
                    className="msg-action-btn" 
                    onClick={onRegenerate}
                    title="Thử lại câu trả lời"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <RegenerateIcon />
                    Thử lại
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {isUser && (
        <div className="ai-avatar-dot" style={{ background: '#2f2f3f', color: '#ececec', fontSize: '11px', boxShadow: 'none' }}>
          {userInitial}
        </div>
      )}
    </div>
  );
};

export default MessageBubble;
