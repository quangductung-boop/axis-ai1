// ============================================================
// App.jsx - Root Component — AXIS AI
// ============================================================

import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import SettingsModal from './components/SettingsModal';
import { useChat } from './hooks/useChat';
import './index.css';

const App = () => {
  const [user, setUser] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const {
    conversations,
    activeConversationId,
    activeConversation,
    messages,
    isLoading,
    streamingText,
    settings,
    sendUserMessage,
    editUserMessage,
    regenerateLastResponse,
    createNewConversation,
    deleteConversation,
    renameConversation,
    selectConversation,
    stopGeneration,
    updateSettings,
    exportHistory,
    importHistory,
    clearAllData,
  } = useChat();

  // Kích hoạt theme class cho document element
  useEffect(() => {
    const root = window.document.documentElement;
    if (settings?.theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [settings?.theme]);

  return (
    <div className={`app-layout ${settings?.theme === 'light' ? 'light' : 'dark'}`}>
      {/* ── Sidebar ── */}
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={selectConversation}
        onNewConversation={createNewConversation}
        onDeleteConversation={deleteConversation}
        onRenameConversation={renameConversation}
        onOpenSettings={() => setIsSettingsOpen(true)}
        user={user}
        isMobileOpen={isMobileSidebarOpen}
        onToggleMobile={() => setIsMobileSidebarOpen(p => !p)}
        onUserChange={setUser}
      />

      {/* Mobile sidebar overlay */}
      {isMobileSidebarOpen && (
        <div
          className="mobile-sidebar-overlay"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* ── Main chat area ── */}
      <ChatArea
        messages={messages}
        isLoading={isLoading}
        streamingText={streamingText}
        user={user}
        settings={settings}
        onSendMessage={sendUserMessage}
        onEditMessage={editUserMessage}
        onRegenerate={regenerateLastResponse}
        onStopGeneration={stopGeneration}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen(p => !p)}
        conversationTitle={activeConversation?.title}
        onUpdateSettings={updateSettings}
      />

      {/* ── Settings Modal ── */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        onExport={exportHistory}
        onImport={importHistory}
        onResetAll={clearAllData}
      />
    </div>
  );
};

export default App;
