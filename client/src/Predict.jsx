import { useEffect, useState } from 'react';

export async function api(path, body, token) {
  const res = await fetch(`/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

export default function Predict({ now }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [isNew, setIsNew] = useState(true);
  const [message, setMessage] = useState('');
  const [board, setBoard] = useState([]);

  useEffect(() => {
    const load = () => api('/matches/demo/leaderboard').then((d) => setBoard(d.leaderboard)).catch(() => {});
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  const next = now.inningsOver || now.over >= 20 ? { innings: 3 - now.innings, over: 1 } : { innings: now.innings, over: now.over + 1 };
  useEffect(() => { setMessage(''); }, [next.over, next.innings]);

  async function authenticate(e) {
    e.preventDefault();
    try {
      const data = await api(`/auth/${isNew ? 'signup' : 'login'}`, form);
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setMessage('');
    } catch (err) { setMessage(err.message); }
  }

  async function predict(bucket) {
    try {
      await api('/matches/demo/predictions', { ...next, bucket }, token);
      setMessage(`Saved ${bucket} for over ${next.over}`);
    } catch (err) {
      setMessage(err.message);
      if (err.message === 'Login required') { localStorage.removeItem('token'); setToken(null); }
    }
  }

  const field = (key, type) => (
    <input aria-label={key} placeholder={key} type={type} required value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  );

  return (
    <>
    <section>
      <h2>Predict over {next.over <= 20 ? next.over : '-'}</h2>
      {token ? (
        <div>{['0-5', '6-10', '11+'].map((b) => <button key={b} onClick={() => predict(b)}>{b} runs</button>)}<button type="button" onClick={() => { localStorage.removeItem('token'); setToken(null); setMessage(''); }}>Log out</button></div>
      ) : (
        <form onSubmit={authenticate}>
          {isNew && field('name', 'text')}
          {field('email', 'email')}
          {field('password', 'password')}
          <button type="submit">{isNew ? 'Sign up' : 'Log in'}</button>
          <button type="button" onClick={() => setIsNew(!isNew)}>{isNew ? 'I have an account' : 'Create account'}</button>
        </form>
      )}
      <p role="status">{message}</p>
    </section>
    <section>
      <h2>Leaderboard</h2>
      {board.length === 0 ? <p>No predictions yet.</p> : (
        <ol>{board.map((u) => <li key={u.userId}><strong>{u.points}</strong>{u.name}</li>)}</ol>
      )}
    </section>
    </>
  );
}
