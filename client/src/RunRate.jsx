export default function RunRate({ balls }) {
  const now = balls[0];
  const rates = balls.filter((b) => b.game === now.game && b.innings === now.innings)
    .map((b) => b.score.runRate).reverse();
  const max = Math.max(12, ...rates);
  const x = (i) => (i / Math.max(rates.length - 1, 1)) * 290;
  const y = (r) => 110 - (r / max) * 100;

  return (
    <section>
      <h2>Run rate: {now.score.runRate} per over</h2>
      <svg viewBox="0 0 320 120" role="img" aria-label={`Run rate over the last ${rates.length} balls, now ${now.score.runRate}`}>
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <line x1="0" x2="320" y1={y(v)} y2={y(v)} stroke="#d8c6b0" />
            <text x="320" y={y(v) - 2} fontSize="9" textAnchor="end" fill="#6b5f55">{Math.round(v)}</text>
          </g>
        ))}
        <polyline fill="none" stroke="#0a6b8f" strokeWidth="2.5" points={rates.map((r, i) => `${x(i)},${y(r)}`).join(' ')} />
      </svg>
    </section>
  );
}
