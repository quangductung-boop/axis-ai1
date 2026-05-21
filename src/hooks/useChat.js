// ============================================================
// useChat Hook - Quản lý toàn bộ trạng thái & logic chat
// ============================================================

import { useState, useCallback, useRef, useEffect } from 'react';
import { aiService } from '../services/aiService';
import { storageService, DEFAULT_SETTINGS } from '../services/storageService';

// ID generator
let msgCounter = 0;
const generateId = () => `msg_${Date.now()}_${++msgCounter}`;

// Tin nhắn chào mừng mặc định cực tối giản
const getWelcomeMessage = () => {
  return {
    id: generateId(),
    role: 'assistant',
    content: 'Xin chào! Tôi là **AXIS AI**. Tôi có thể giúp gì cho bạn hôm nay?',
    timestamp: new Date(),
  };
};

// Tạo conversation mới
const createConversation = (title = 'Cuộc trò chuyện mới') => ({
  id: `conv_${Date.now()}`,
  title,
  messages: [{ ...getWelcomeMessage(), id: generateId() }],
  createdAt: new Date(),
  updatedAt: new Date(),
});

// Sinh tiêu đề tự động ngắn gọn
const generateTitle = (text) => {
  const words = text.split(/\s+/);
  const cleanText = words.slice(0, 5).join(' ');
  return cleanText.length > 30 ? cleanText.substring(0, 30) + '...' : cleanText;
};

export const useChat = () => {
  // 1. Quản lý Settings State
  const [settings, setSettings] = useState(() => {
    return storageService.getSettings();
  });

  // 2. Quản lý Conversations State (đồng bộ từ localStorage)
  const [conversations, setConversations] = useState(() => {
    const stored = storageService.getConversations();
    if (stored && stored.length > 0) return stored;
    
    // Nếu chưa có lịch sử nào, tạo mặc định
    const initial = createConversation('Bắt đầu');
    storageService.saveConversations([initial]);
    return [initial];
  });

  // 3. Quản lý Active Conversation ID State
  const [activeConversationId, setActiveConversationId] = useState(() => {
    const storedActive = storageService.getActiveConversationId();
    if (storedActive && conversations.some(c => c.id === storedActive)) {
      return storedActive;
    }
    return conversations?.[0]?.id ?? null;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const abortRef = useRef(false);

  // Lưu activeConversationId vào storage khi thay đổi
  useEffect(() => {
    storageService.saveActiveConversationId(activeConversationId);
  }, [activeConversationId]);

  // Đồng bộ danh sách hội thoại vào storage
  useEffect(() => {
    storageService.saveConversations(conversations);
  }, [conversations]);

  // Cuộc trò chuyện hiện tại đang active
  const activeConversation = conversations.find(c => c.id === activeConversationId);
  const messages = activeConversation?.messages || [];

  // Helper cập nhật tin nhắn trong một cuộc trò chuyện
  const updateConversation = useCallback((convId, updater) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === convId) {
          const next = updater(c);
          return { ...next, updatedAt: new Date() };
        }
        return c;
      })
    );
  }, []);

  const updateSettings = useCallback((newSettings) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      storageService.saveSettings(updated);
      return updated;
    });
  }, []);

  // Gửi tin nhắn
  const sendUserMessage = useCallback(
    async (text) => {
      if (!text.trim() || isLoading) return;

      const convId = activeConversationId;
      const userMsg = {
        id: generateId(),
        role: 'user',
        content: text.trim(),
        timestamp: new Date(),
      };

      // Thêm tin nhắn người dùng
      updateConversation(convId, (conv) => {
        const newMessages = [...conv.messages, userMsg];
        const isFirstUserMsg = !conv.messages.some((m) => m.role === 'user');
        return {
          ...conv,
          messages: newMessages,
          title: isFirstUserMsg ? generateTitle(text) : conv.title,
        };
      });

      setIsLoading(true);
      setStreamingText('');
      abortRef.current = false;

      // Lọc bỏ welcome và chuẩn bị lịch sử gửi cho AI service
      const history = [...messages, userMsg]
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.content }));

      // Gọi AI Service xử lý
      let finalText = '';
      const { text: responseText, error } = await aiService.sendMessage(
        history,
        settings,
        (chunk) => {
          if (!abortRef.current) {
            setStreamingText(chunk);
            finalText = chunk;
          }
        },
        abortRef
      );

      if (!abortRef.current) {
        const aiMsg = {
          id: generateId(),
          role: 'assistant',
          content: error ? error : (responseText || finalText),
          timestamp: new Date(),
          isError: !!error,
        };

        updateConversation(convId, (conv) => ({
          ...conv,
          messages: [...conv.messages, aiMsg],
        }));
      }

      setStreamingText('');
      setIsLoading(false);
    },
    [activeConversationId, isLoading, messages, updateConversation, settings]
  );

  // Sửa tin nhắn người dùng và resend từ điểm đó
  const editUserMessage = useCallback(
    async (messageId, newText) => {
      if (!newText.trim() || isLoading) return;

      const convId = activeConversationId;
      const activeConv = conversations.find(c => c.id === convId);
      if (!activeConv) return;

      // Tìm vị trí tin nhắn cần sửa
      const msgIndex = activeConv.messages.findIndex(m => m.id === messageId);
      if (msgIndex === -1) return;

      // Cắt bỏ toàn bộ tin nhắn phía sau tin nhắn được sửa
      const truncatedMessages = activeConv.messages.slice(0, msgIndex);
      
      // Tạo tin nhắn user mới đã sửa đổi
      const updatedUserMsg = {
        ...activeConv.messages[msgIndex],
        content: newText.trim(),
        timestamp: new Date()
      };

      const finalMessages = [...truncatedMessages, updatedUserMsg];

      // Cập nhật lại cuộc trò chuyện
      updateConversation(convId, (conv) => ({
        ...conv,
        messages: finalMessages,
      }));

      setIsLoading(true);
      setStreamingText('');
      abortRef.current = false;

      // Chuẩn bị lịch sử
      const history = finalMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.content }));

      // Gọi AI Service xử lý
      let finalText = '';
      const { text: responseText, error } = await aiService.sendMessage(
        history,
        settings,
        (chunk) => {
          if (!abortRef.current) {
            setStreamingText(chunk);
            finalText = chunk;
          }
        },
        abortRef
      );

      if (!abortRef.current) {
        const aiMsg = {
          id: generateId(),
          role: 'assistant',
          content: error ? error : (responseText || finalText),
          timestamp: new Date(),
          isError: !!error,
        };

        updateConversation(convId, (conv) => ({
          ...conv,
          messages: [...conv.messages, aiMsg],
        }));
      }

      setStreamingText('');
      setIsLoading(false);
    },
    [activeConversationId, conversations, isLoading, updateConversation, settings]
  );

  // Sinh lại câu trả lời cuối cùng
  const regenerateLastResponse = useCallback(
    async () => {
      if (isLoading) return;

      const convId = activeConversationId;
      const activeConv = conversations.find(c => c.id === convId);
      if (!activeConv || activeConv.messages.length <= 1) return;

      // Lấy danh sách tin nhắn hiện tại
      let list = [...activeConv.messages];
      
      // Nếu tin nhắn cuối là của assistant, xóa bỏ nó
      if (list[list.length - 1].role === 'assistant') {
        list.pop();
      }

      // Cập nhật lại giao diện trước
      updateConversation(convId, (conv) => ({
        ...conv,
        messages: list,
      }));

      setIsLoading(true);
      setStreamingText('');
      abortRef.current = false;

      // Chuẩn bị lịch sử
      const history = list
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.content }));

      // Gọi AI
      let finalText = '';
      const { text: responseText, error } = await aiService.sendMessage(
        history,
        settings,
        (chunk) => {
          if (!abortRef.current) {
            setStreamingText(chunk);
            finalText = chunk;
          }
        },
        abortRef
      );

      if (!abortRef.current) {
        const aiMsg = {
          id: generateId(),
          role: 'assistant',
          content: error ? error : (responseText || finalText),
          timestamp: new Date(),
          isError: !!error,
        };

        updateConversation(convId, (conv) => ({
          ...conv,
          messages: [...conv.messages, aiMsg],
        }));
      }

      setStreamingText('');
      setIsLoading(false);
    },
    [activeConversationId, conversations, isLoading, updateConversation, settings]
  );

  // Tạo conversation mới
  const createNewConversation = useCallback(() => {
    const newConv = createConversation('Cuộc trò chuyện mới');
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
  }, []);

  // Xóa một cuộc trò chuyện
  const deleteConversation = useCallback(
    (convId) => {
      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== convId);
        if (filtered.length === 0) {
          const newConv = createConversation('Bắt đầu');
          if (activeConversationId === convId) {
            setActiveConversationId(newConv.id);
          }
          return [newConv];
        }
        if (activeConversationId === convId) {
          setActiveConversationId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeConversationId]
  );

  // Đổi tên cuộc trò chuyện
  const renameConversation = useCallback((convId, newTitle) => {
    if (!newTitle.trim()) return;
    updateConversation(convId, (conv) => ({
      ...conv,
      title: newTitle.trim(),
    }));
  }, [updateConversation]);

  // Chọn cuộc trò chuyện khác
  const selectConversation = useCallback((convId) => {
    setActiveConversationId(convId);
  }, []);

  // Dừng sinh câu trả lời
  const stopGeneration = useCallback(() => {
    abortRef.current = true;
    setIsLoading(false);
    setStreamingText('');
  }, []);

  // Xuất dữ liệu JSON
  const exportHistory = useCallback(() => {
    return storageService.exportData(conversations);
  }, [conversations]);

  // Nhập dữ liệu JSON
  const importHistory = useCallback((jsonString) => {
    const res = storageService.importData(jsonString);
    if (res.success) {
      setConversations(res.conversations);
      if (res.settings) {
        setSettings(res.settings);
      }
      if (res.conversations.length > 0) {
        setActiveConversationId(res.conversations[0].id);
      }
      return true;
    }
    return false;
  }, []);

  // Xóa toàn bộ dữ liệu (Reset ứng dụng)
  const clearAllData = useCallback(() => {
    const initial = createConversation('Bắt đầu');
    setConversations([initial]);
    setActiveConversationId(initial.id);
    setSettings(DEFAULT_SETTINGS);
    storageService.saveConversations([initial]);
    storageService.saveActiveConversationId(initial.id);
    storageService.saveSettings(DEFAULT_SETTINGS);
  }, []);

  return {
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
  };
};
