// ============================================================
// SettingsModal Component — AXIS AI Configuration
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { isGroqConfigured, isGeminiConfigured, isOpenRouterConfigured, isOllamaConfigured } from '../services/aiService';

const SettingsModal = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onExport,
  onImport,
  onResetAll,
}) => {
  const [localSettings, setLocalSettings] = useState({ ...settings });
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setLocalSettings({ ...settings });
      setConfirmReset(false);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleChange = (key, value) => {
    setLocalSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    onUpdateSettings(localSettings);
    onClose();
  };

  const handleReset = () => {
    if (confirmReset) {
      onResetAll();
      onClose();
    } else {
      setConfirmReset(true);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        const success = onImport(result);
        if (success) {
          alert('Nhập lịch sử chat thành công!');
          onClose();
        } else {
          alert('File JSON không hợp lệ. Vui lòng kiểm tra lại!');
        }
      }
    };
    reader.readAsText(file);
  };

  // Xây dựng danh sách model thực tế từ API keys có sẵn
  const availableModels = [];
  if (isGroqConfigured)       availableModels.push({ value: 'groq-llama',      label: '⚡ Llama 3.3 70B · Groq' });
  if (isGeminiConfigured)     availableModels.push({ value: 'gemini-flash',    label: '✦ Gemini 1.5 Flash · Google' });
  if (isOpenRouterConfigured) availableModels.push({ value: 'openrouter-free', label: '🌐 Llama 3.1 8B · OpenRouter (Free)' });
  if (isOllamaConfigured)     availableModels.push({ value: 'ollama-local',    label: '🖥️ Llama 3 · Ollama Local' });

  return (
    <div className="modal-overlay" onClick={onClose} id="settings-modal">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Cài đặt AXIS AI</h2>
            <p className="modal-subtitle">Tùy chỉnh cấu hình của bạn</p>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Đóng">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">

          {/* Section: Model AI */}
          {availableModels.length > 0 && (
            <div className="settings-section">
              <h3 className="section-title">Model AI</h3>
              <div className="form-group">
                <label className="form-label">Model đang sử dụng</label>
                <select
                  className="form-select"
                  value={localSettings.model || 'groq-llama'}
                  onChange={(e) => handleChange('model', e.target.value)}
                >
                  {availableModels.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '-4px' }}>
                Chỉ hiển thị các model đã được cấu hình API key hợp lệ.
              </p>
            </div>
          )}

          {/* Section: Giao diện */}
          <div className="settings-section">
            <h3 className="section-title">Giao diện</h3>
            <div className="form-group">
              <label className="form-label">Chế độ màu</label>
              <select
                className="form-select"
                value={localSettings.theme}
                onChange={(e) => handleChange('theme', e.target.value)}
              >
                <option value="dark">Tối (Dark Mode)</option>
                <option value="light">Sáng (Light Mode)</option>
              </select>
            </div>
          </div>

          {/* Section: System Prompt */}
          <div className="settings-section">
            <h3 className="section-title">Chỉ thị hệ thống</h3>
            <div className="form-group">
              <textarea
                className="form-textarea"
                rows={3}
                value={localSettings.systemPrompt}
                onChange={(e) => handleChange('systemPrompt', e.target.value)}
                placeholder="Nhập chỉ thị để định hình phong cách trả lời của AXIS AI..."
              />
            </div>
          </div>

          {/* Section: Dữ liệu */}
          <div className="settings-section">
            <h3 className="section-title">Dữ liệu & Lịch sử</h3>
            <div className="data-actions-row">
              <button className="data-btn" onClick={() => onExport()}>
                Xuất lịch sử
              </button>
              <button className="data-btn" onClick={handleImportClick}>
                Nhập lịch sử
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <button
                className={`data-btn reset-btn`}
                onClick={handleReset}
              >
                {confirmReset ? 'Xác nhận xóa hết?' : 'Xóa tất cả chat'}
              </button>
            </div>

            {confirmReset && (
              <div className="reset-alert-box animate-fade-in">
                ⚠️ Thao tác này sẽ xóa toàn bộ lịch sử hội thoại và không thể hoàn tác.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button className="settings-footer-btn cancel-btn" onClick={onClose}>
            Hủy
          </button>
          <button className="settings-footer-btn save-btn" onClick={handleSave}>
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
