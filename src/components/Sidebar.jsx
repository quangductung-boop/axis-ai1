// ============================================================
// Sidebar Component — Premium Navigation & Profile
// ============================================================

import { useState, useRef, useEffect } from 'react';
import LoginButton from './LoginButton';

const formatTime = (date) => {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  return `${days} ngày trước`;
};

const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);

const MiniEditIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
  </svg>
);

const MiniTrashIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);

const Sidebar = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  onOpenSettings,
  user,
  isMobileOpen,
  onToggleMobile,
  onUserChange,
}) => {
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const editInputRef = useRef(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const handleStartEdit = (e, conv) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleSaveEdit = (e, convId) => {
    e.stopPropagation();
    if (editingTitle.trim()) {
      onRenameConversation(convId, editingTitle.trim());
    }
    setEditingId(null);
  };

  const handleCancelEdit = (e) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleKeyDown = (e, convId) => {
    if (e.key === 'Enter') {
      handleSaveEdit(e, convId);
    } else if (e.key === 'Escape') {
      handleCancelEdit(e);
    }
  };

  return (
    <aside className={`sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: 'var(--text-primary)' }}>
            <path d="M4.5 16.5 L12 3 L19.5 16.5 Z" />
            <path d="M8 12 L16 12" />
          </svg>
          <span className="sidebar-brand-name" style={{ fontWeight: 600, fontSize: '14px', letterSpacing: '-0.1px' }}>AXIS AI</span>
        </div>
        
        {/* Nút Tạo đoạn chat mới */}
        <button
          className="new-chat-btn"
          onClick={() => {
            onNewConversation();
            if (isMobileOpen) onToggleMobile();
          }}
          title="Tạo cuộc trò chuyện mới"
          id="new-conversation-btn"
        >
          <span>Đoạn chat mới</span>
          <PlusIcon />
        </button>
      </div>

      {/* Conversation List */}
      <div className="sidebar-history">
        <div className="history-section-label">Gần đây</div>
        {conversations.map((conv) => {
          const isActive = conv.id === activeConversationId;
          const isEditing = conv.id === editingId;

          return (
            <div
              key={conv.id}
              className={`conversation-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                if (!isEditing) {
                  onSelectConversation(conv.id);
                  if (isMobileOpen) onToggleMobile();
                }
              }}
              id={`conv-item-${conv.id}`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isEditing) {
                  onSelectConversation(conv.id);
                  if (isMobileOpen) onToggleMobile();
                }
              }}
            >
              {isEditing ? (
                <div className="editing-wrapper" onClick={(e) => e.stopPropagation()}>
                  <input
                    ref={editInputRef}
                    type="text"
                    className="editing-input"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, conv.id)}
                    onBlur={(e) => handleSaveEdit(e, conv.id)}
                  />
                </div>
              ) : (
                <>
                  <div className="conversation-meta" onDoubleClick={(e) => handleStartEdit(e, conv)}>
                    <div className="conversation-title">{conv.title}</div>
                    <div className="conversation-time">{formatTime(conv.updatedAt)}</div>
                  </div>

                  <div className="item-actions">
                    <button
                      className="conversation-action-btn"
                      onClick={(e) => handleStartEdit(e, conv)}
                      title="Đổi tên"
                    >
                      <MiniEditIcon />
                    </button>
                    <button
                      className="conversation-action-btn delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Bạn có chắc chắn muốn xóa cuộc hội thoại "${conv.title}"?`)) {
                          onDeleteConversation(conv.id);
                        }
                      }}
                      title="Xóa hội thoại"
                      id={`delete-conv-${conv.id}`}
                    >
                      <MiniTrashIcon />
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="sidebar-footer">
        {user ? (
          <div className="user-profile-box" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt="avatar" 
                  style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid var(--border-light)' }} 
                />
              ) : (
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg-tertiary)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold' }}>
                  {user.displayName?.[0]?.toUpperCase() || 'U'}
                </div>
              )}
              <div className="user-profile-name">{user.displayName || 'User'}</div>
            </div>
            {user.email && <div className="user-profile-plan" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{user.email}</div>}
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', marginTop: '4px' }}>
          <LoginButton user={user} onUserChange={onUserChange} />
          
          <button 
            className="upgrade-benefits-btn" 
            onClick={onOpenSettings}
            style={{ fontSize: '12.5px', background: 'var(--accent-dim)', border: '1px solid var(--border-light)', color: 'var(--text-secondary)' }}
          >
            Cài đặt
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
