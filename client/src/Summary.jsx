import { useEffect, useState } from 'react';
import { api } from './Predict.jsx';

export default function Summary() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const load = () => api('/matches/demo/summary').then((d) => setSummary(d.summary)).catch(() => {});
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  if (!summary) return null;
  return (
    <section>
      <h2>Last innings: {summary.team}</h2>
      <p>{summary.text}</p>
      <ul>{summary.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
    </section>
  );
}
