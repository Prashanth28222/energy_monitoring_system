// src/components/chatbot/ChatBot.js
import React, { useState, useRef, useEffect } from 'react';
import { API } from '../../context/AuthContext';

const SUGGESTIONS = [
  'How to save on electricity?',
  'Explain my bill',
  'What uses most energy?',
  'Solar energy tips',
  'AC optimization',
  'Analyze my usage'
];

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `👋 Hi! I'm your **Energy Assistant**.\n\nI can help you:\n• Understand your energy usage\n• Reduce electricity bills\n• Get personalized tips\n\nWhat would you like to know?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(`session_${Date.now()}`);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');
    setMessages(m => [...m, { role: 'user', content: msg }]);
    setLoading(true);

    try {
      const { data } = await API.post('/chat/message', { message: msg, sessionId });
      setMessages(m => [...m, { role: 'assistant', content: data.response }]);
    } catch {
      setMessages(m => [...m, { role: 'assistant', content: '⚠️ Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const renderContent = (text) => {
    // Basic markdown-like rendering
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <div className="chatbot-widget">
      {open && (
        <div className="chat-window">
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-icon">⚡</div>
            <div>
              <div className="chat-header-title">Energy Assistant</div>
              <div className="chat-header-sub">🟢 Online · Powered by AI</div>
            </div>
            <button className="chat-minimize" onClick={() => setOpen(false)}>✕</button>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-msg ${msg.role}`}>
                {msg.role === 'assistant' && (
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--h-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, marginBottom: 4, flexShrink: 0 }}>⚡</div>
                )}
                <div className="chat-bubble" dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }} />
              </div>
            ))}
            {loading && (
              <div className="chat-msg assistant">
                <div className="chat-typing">
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 2 && (
            <div className="chat-suggestions">
              {SUGGESTIONS.map(s => (
                <button key={s} className="chat-suggestion-chip" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="chat-input-area">
            <textarea
              className="chat-input"
              placeholder="Ask about energy saving, bills..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
              disabled={loading}
            />
            <button className="chat-send-btn" onClick={() => send()} disabled={!input.trim() || loading}>
              ➤
            </button>
          </div>
        </div>
      )}

      <button className="chat-toggle-btn" onClick={() => setOpen(o => !o)} title="Energy Assistant">
        {open ? '✕' : '⚡'}
      </button>
    </div>
  );
}
