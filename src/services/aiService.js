// ============================================================
// AI Service — AXIS AI · Groq / Gemini / OpenRouter / Ollama
// ============================================================

const GROQ_API_KEY       = import.meta.env.VITE_GROQ_API_KEY;
const GEMINI_API_KEY     = import.meta.env.VITE_GEMINI_API_KEY;
const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const OLLAMA_API_URL     = import.meta.env.VITE_OLLAMA_API_URL;

const GROQ_URL       = 'https://api.groq.com/openai/v1/chat/completions';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Kiểm tra cấu hình
export const isGroqConfigured       = !!(GROQ_API_KEY       && GROQ_API_KEY       !== 'YOUR_GROQ_API_KEY_HERE');
export const isGeminiConfigured     = !!(GEMINI_API_KEY     && GEMINI_API_KEY     !== 'YOUR_GEMINI_API_KEY_HERE');
export const isOpenRouterConfigured = !!(OPENROUTER_API_KEY && OPENROUTER_API_KEY !== 'YOUR_OPENROUTER_API_KEY_HERE');
export const isOllamaConfigured     = !!(OLLAMA_API_URL);

// Offline fallback
const OFFLINE_RESPONSE = `Tôi là AXIS AI. Hiện tại chưa có API nào được cấu hình hoặc mất kết nối.\n\nVui lòng kiểm tra file \`.env\` và thử lại.`;

// ─── Streaming SSE helper (OpenAI-compatible) ────────────────────────────────
async function streamOpenAI(url, headers, body, onChunk, abortSignalRef) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ ...body, stream: true })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `HTTP ${response.status}`);
  }

  const reader  = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let accumulated = '';

  while (true) {
    if (abortSignalRef?.current) { reader.cancel(); break; }
    const { done, value } = await reader.read();
    if (done) break;

    const lines = decoder.decode(value, { stream: true }).split('\n');
    for (const line of lines) {
      if (!line.trim() || line.trim() === 'data: [DONE]') continue;
      if (line.startsWith('data: ')) {
        try {
          const json  = JSON.parse(line.slice(6));
          const delta = json.choices?.[0]?.delta?.content || '';
          if (delta) { accumulated += delta; onChunk(accumulated); }
        } catch (_) { /* bỏ qua lỗi parse */ }
      }
    }
  }
  return accumulated;
}

// ─── Non-streaming OpenAI-compatible ─────────────────────────────────────────
async function fetchOpenAI(url, headers, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `HTTP ${response.status}`);
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

// ─── Gemini pseudo-stream (word-by-word) ─────────────────────────────────────
async function geminiPseudoStream(text, onChunk, abortSignalRef) {
  let current = '';
  const words = text.split(/(\s+)/);
  for (const w of words) {
    if (abortSignalRef?.current) break;
    current += w;
    onChunk(current);
    await new Promise(r => setTimeout(r, 15 + Math.random() * 20));
  }
  return current;
}

// ─── Main export ─────────────────────────────────────────────────────────────
export const aiService = {
  sendMessage: async (messages, settings, onChunk = null, abortSignalRef = null) => {
    const { systemPrompt, model } = settings;

    // ── 1. GROQ ──────────────────────────────────────────────────────────────
    if (model === 'groq-llama' && isGroqConfigured) {
      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role, content: m.content }))
      ];
      try {
        if (!onChunk) {
          const text = await fetchOpenAI(
            GROQ_URL,
            { Authorization: `Bearer ${GROQ_API_KEY}` },
            { model: 'llama-3.3-70b-versatile', messages: apiMessages, temperature: 0.7, max_tokens: 2048 }
          );
          return { text, error: null };
        }
        const text = await streamOpenAI(
          GROQ_URL,
          { Authorization: `Bearer ${GROQ_API_KEY}` },
          { model: 'llama-3.3-70b-versatile', messages: apiMessages, temperature: 0.7, max_tokens: 2048 },
          onChunk, abortSignalRef
        );
        return { text, error: null };
      } catch (e) {
        console.error('[Groq Error]', e);
        return { text: '', error: `Groq: ${e.message}` };
      }
    }

    // ── 2. GEMINI ─────────────────────────────────────────────────────────────
    if (model === 'gemini-flash' && isGeminiConfigured) {
      // Thử lần lượt các model name (fallback nếu 1 model không khả dụng)
      const modelCandidates = [
        'gemini-1.5-flash',
        'gemini-1.5-flash-latest',
        'gemini-1.0-pro',
        'gemini-pro'
      ];

      const contents = [
        { role: 'user',  parts: [{ text: `SYSTEM INSTRUCTION: ${systemPrompt}` }] },
        { role: 'model', parts: [{ text: 'Đã hiểu. Tôi sẽ tuân theo chỉ thị này.' }] },
        ...messages.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        }))
      ];

      let lastError = null;
      for (const modelName of modelCandidates) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents, generationConfig: { temperature: 0.7, maxOutputTokens: 2048 } })
          });

          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            lastError = new Error(err.error?.message || `HTTP ${response.status}`);
            continue; // thử model tiếp theo
          }

          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

          if (!onChunk) return { text, error: null };
          const finalText = await geminiPseudoStream(text, onChunk, abortSignalRef);
          return { text: finalText, error: null };

        } catch (e) {
          lastError = e;
        }
      }

      console.error('[Gemini Error]', lastError);
      return { text: '', error: `Gemini: ${lastError?.message}` };
    }

    // ── 3. OPENROUTER ─────────────────────────────────────────────────────────
    if (model === 'openrouter-free' && isOpenRouterConfigured) {
      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role, content: m.content }))
      ];
      const headers = {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'https://axis-ai.app',
        'X-Title': 'AXIS AI'
      };
      try {
        if (!onChunk) {
          const text = await fetchOpenAI(
            OPENROUTER_URL, headers,
            { model: 'meta-llama/llama-3.1-8b-instruct:free', messages: apiMessages, temperature: 0.7, max_tokens: 2048 }
          );
          return { text, error: null };
        }
        const text = await streamOpenAI(
          OPENROUTER_URL, headers,
          { model: 'meta-llama/llama-3.1-8b-instruct:free', messages: apiMessages, temperature: 0.7, max_tokens: 2048 },
          onChunk, abortSignalRef
        );
        return { text, error: null };
      } catch (e) {
        console.error('[OpenRouter Error]', e);
        return { text: '', error: `OpenRouter: ${e.message}` };
      }
    }

    // ── 4. OLLAMA (LOCAL) ─────────────────────────────────────────────────────
    if (model === 'ollama-local' && isOllamaConfigured) {
      const apiMessages = [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role, content: m.content }))
      ];
      // Dùng llama3 hoặc fallback mistral (tuỳ model người dùng pull sẵn)
      const ollamaModel = 'llama3';
      const ollamaUrl   = `${OLLAMA_API_URL}/api/chat`;

      try {
        const response = await fetch(ollamaUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: ollamaModel, messages: apiMessages, stream: !!onChunk })
        });

        if (!response.ok) {
          const err = await response.text();
          throw new Error(err || `HTTP ${response.status}`);
        }

        if (!onChunk) {
          const data = await response.json();
          const text = data.message?.content || '';
          return { text, error: null };
        }

        // Ollama stream: mỗi dòng là JSON object riêng biệt
        const reader  = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let accumulated = '';

        while (true) {
          if (abortSignalRef?.current) { reader.cancel(); break; }
          const { done, value } = await reader.read();
          if (done) break;
          const lines = decoder.decode(value, { stream: true }).split('\n');
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const json = JSON.parse(line);
              const delta = json.message?.content || '';
              if (delta) { accumulated += delta; onChunk(accumulated); }
              if (json.done) break;
            } catch (_) { /* bỏ qua */ }
          }
        }
        return { text: accumulated, error: null };

      } catch (e) {
        console.error('[Ollama Error]', e);
        const msg = e.message?.includes('fetch') 
          ? 'Ollama chưa chạy. Hãy mở Ollama trên máy rồi thử lại.'
          : e.message;
        return { text: '', error: `Ollama: ${msg}` };
      }
    }

    // ── Fallback: không có model nào khả dụng ────────────────────────────────
    if (!onChunk) return { text: OFFLINE_RESPONSE, error: null };

    let current = '';
    for (const w of OFFLINE_RESPONSE.split(/(\s+)/)) {
      if (abortSignalRef?.current) break;
      current += w;
      onChunk(current);
      await new Promise(r => setTimeout(r, 10));
    }
    return { text: current, error: null };
  }
};
