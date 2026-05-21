// ============================================================
// Storage Service - Quản lý lưu trữ localStorage
// ============================================================

const CONVERSATIONS_KEY = 'axis_ai_conversations';
const ACTIVE_CONV_KEY = 'axis_ai_active_conv_id';
const SETTINGS_KEY = 'axis_ai_settings';

// Cấu hình settings mặc định tối giản
export const DEFAULT_SETTINGS = {
  theme: 'dark', // 'dark' | 'light'
  systemPrompt: 'Bạn là một trợ lý ảo thông minh AXIS AI. Hãy trả lời một cách tự nhiên, ngắn gọn, đi thẳng vào vấn đề, và hỗ trợ người dùng hết mình.',
  model: 'groq-llama', // 'groq-llama' | 'gemini-flash' | 'openrouter-free' | 'ollama-local'
};

export const storageService = {
  // Lấy danh sách hội thoại từ localStorage
  getConversations: () => {
    try {
      const data = localStorage.getItem(CONVERSATIONS_KEY);
      if (!data) return [];
      const list = JSON.parse(data);
      return list.map(conv => ({
        ...conv,
        createdAt: new Date(conv.createdAt),
        updatedAt: new Date(conv.updatedAt),
        messages: conv.messages.map(m => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }))
      }));
    } catch (e) {
      console.error('Error reading conversations:', e);
      return [];
    }
  },

  // Lưu danh sách hội thoại vào localStorage
  saveConversations: (conversations) => {
    try {
      localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
    } catch (e) {
      console.error('Error saving conversations:', e);
    }
  },

  // Lấy ID hội thoại đang kích hoạt
  getActiveConversationId: () => {
    return localStorage.getItem(ACTIVE_CONV_KEY) || null;
  },

  // Lưu ID hội thoại đang kích hoạt
  saveActiveConversationId: (id) => {
    if (id) {
      localStorage.setItem(ACTIVE_CONV_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CONV_KEY);
    }
  },

  // Lấy cấu hình settings
  getSettings: () => {
    try {
      const data = localStorage.getItem(SETTINGS_KEY);
      if (!data) return DEFAULT_SETTINGS;
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch (e) {
      console.error('Error reading settings:', e);
      return DEFAULT_SETTINGS;
    }
  },

  // Lưu cấu hình settings
  saveSettings: (settings) => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
      console.error('Error saving settings:', e);
    }
  },

  // Export toàn bộ dữ liệu ra file JSON
  exportData: (conversations) => {
    try {
      const dataStr = JSON.stringify({
        conversations,
        settings: storageService.getSettings(),
        exportedAt: new Date().toISOString()
      }, null, 2);
      
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `axis-ai-history-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return true;
    } catch (e) {
      console.error('Error exporting data:', e);
      return false;
    }
  },

  // Import dữ liệu từ chuỗi JSON
  importData: (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || !Array.isArray(parsed.conversations)) {
        throw new Error('Dữ liệu không đúng định dạng');
      }
      
      const conversations = parsed.conversations.map(conv => ({
        ...conv,
        createdAt: new Date(conv.createdAt || Date.now()),
        updatedAt: new Date(conv.updatedAt || Date.now()),
        messages: (conv.messages || []).map(m => ({
          ...m,
          timestamp: new Date(m.timestamp || Date.now())
        }))
      }));

      storageService.saveConversations(conversations);
      if (parsed.settings) {
        storageService.saveSettings(parsed.settings);
      }
      return { success: true, conversations, settings: parsed.settings };
    } catch (e) {
      console.error('Error importing data:', e);
      return { success: false, error: e.message };
    }
  }
};
