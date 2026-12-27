import { useEffect, useRef, useState } from 'react';
import { api } from './Predict.jsx';

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    let ws, timer, stopped = false;
    function connect() {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${protocol}://${location.host}/ws?matchId=demo`);
      ws.onopen = () => api('/matches/demo/chat').then((d) => setMessages(d.messages)).catch(() => setError('Chat unavailable'));
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.type === 'chat') setMessages((list) => [...list.filter((x) => x.id !== m.id), m].slice(-30));
      };
      ws.onclose = () => { if (!stopped) timer = setTimeout(connect, 1000); };
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); ws?.close(); };
  }, []);

  async function send(e) {
    e.preventDefault();
    try {
      await api('/matches/demo/chat', { text }, localStorage.getItem('token'));
      setText(''); setError('');
    } catch (err) { setError(err.message); }
  }

  return (
    <section>
      <h2>Fan chat</h2>
      {messages.length === 0 ? <p>No messages yet.</p>
        : (
          <div className="chat-list" ref={listRef}>
            {messages.map((m) => (
              <div key={m.id} className={/\bbot$/i.test(m.name) ? 'msg bot' : 'msg'}>
                <div className="msg-head">
                  <b>{m.name}</b>
                  {m.created_at && <time dateTime={m.created_at}>{new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>}
                </div>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
        )}
      <form onSubmit={send}>
        <input aria-label="message" placeholder="Say something" maxLength={200} required value={text}
          onChange={(e) => setText(e.target.value)} />
        <button type="submit">Send</button>
      </form>
      <p role="alert">{error}</p>
    </section>
  );
}
