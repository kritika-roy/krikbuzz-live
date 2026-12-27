import { useEffect, useState } from 'react';
import Predict from './Predict.jsx';
import Ask from './Ask.jsx';
import Summary from './Summary.jsx';
import Alerts from './Alerts.jsx';
import RunRate from './RunRate.jsx';
import Chat from './Chat.jsx';

function useLiveMatch(id) {
  const [balls, setBalls] = useState(() => {
    try { return JSON.parse(localStorage.getItem('scorecard')) ?? []; } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('scorecard', JSON.stringify(balls)); }, [balls]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let ws, timer, last = null, stopped = false;
    const retry = () => { if (!stopped) timer = setTimeout(connect, 1000); };

    async function connect() {
      try {
        if (last === null) {
          const res = await fetch('/api/matches');
          const { matches } = await res.json();
          last = Math.max(0, matches[0].lastSeq - 30);
        }
      } catch { setStatus('error'); return retry(); }
      if (stopped) return;
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${protocol}://${location.host}/ws?matchId=${id}&since=${last}`);
      ws.onopen = () => setStatus('live');
      ws.onmessage = (e) => {
        const ball = JSON.parse(e.data);
        if (ball.type === 'commentary') return setBalls((list) => list.map((b) => (b.seq === ball.seq ? { ...b, commentary: ball.text } : b)));
        if (ball.type !== 'ball' || ball.seq <= last) return;
        last = ball.seq;
        setBalls((list) => [ball, ...list.filter((b) => b.seq !== ball.seq)].sort((a, b) => b.seq - a.seq).slice(0, 30));
      };
      ws.onclose = () => { if (!stopped) { setStatus('reconnecting'); retry(); } };
    }

    connect();
    return () => { stopped = true; clearTimeout(timer); ws?.close(); };
  }, [id]);

  return { balls, status };
}

const label = (b) => (b.wicket ? 'W' : b.extra ? (b.extra === 'wide' ? 'Wd' : 'Nb') : b.runs);

export default function App() {
  const { balls, status } = useLiveMatch('demo');
  const now = balls[0];

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p role="status">{status === 'live' ? '● Live' : status === 'error' ? 'Offline. Showing the last saved scorecard. Retrying…' : `${status}…`}</p>
      {!now ? <p>Waiting for the first ball…</p> : (
        <div className="layout"><div>
          <section className="card" aria-live="polite">
            <h2>{now.team}</h2>
            <p className="score">{now.score.runs}/{now.score.wickets}</p>
            <p>Overs {now.score.overs} · Run rate {now.score.runRate}
              {now.score.target && ` · Target ${now.score.target}`}</p>
          </section>
          <RunRate balls={balls} />
          <section>
          <h2>Ball by ball</h2>
          <ul className="balls">
            {balls.map((b) => (
              <li key={b.seq}>
                <strong data-r={label(b)}>{label(b)}</strong>
                <span>{b.over - 1}.{b.ball} {b.bowler} to {b.batter}<br /><small>{b.commentary}</small></span>
              </li>
            ))}
          </ul>
          </section>
        </div><div><Alerts /><Summary /><Ask /><Predict now={now} /><Chat /></div></div>
      )}
    </main>
  );
}
