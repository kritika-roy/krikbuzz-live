export const REFUSAL = "I can't answer that from this match's data.";
const UNSUPPORTED = /\bwill\b|who.*\bwin|predict|weather|toss|venue|stadium|captain|career|average|yesterday|last (match|game|over|season)|powerplay|partnership|extras|economy|strike rate|\d+(st|nd|rd|th)? over|over \d+/;
const sum = (list) => list.reduce((total, b) => total + b.runs, 0);

export function findIntent(q) {
  if (/top.*scor|most runs|highest scor|best bats/.test(q)) return 'top_scorer';
  if (/most wickets|top wicket|best bowl/.test(q)) return 'top_bowler';
  if (/six/.test(q)) return 'sixes';
  if (/four|boundar/.test(q)) return 'fours';
  if (/run ?rate/.test(q)) return 'run_rate';
  if (/target|need|chas/.test(q)) return 'target';
  if (/last wicket|who.*out/.test(q)) return 'last_wicket';
  if (/score|wicket|overs|how many runs/.test(q)) return 'score';
  return null;
}

function leaders(balls, key, value) {
  const totals = {};
  for (const b of balls) totals[b[key]] = (totals[b[key]] ?? 0) + value(b);
  const best = Math.max(0, ...Object.values(totals));
  return { best, names: Object.keys(totals).filter((n) => totals[n] === best).join(' and ') };
}

export function answer(question, balls, intent) {
  const q = question.toLowerCase();
  if (UNSUPPORTED.test(q) || !balls.length) return REFUSAL;
  const team = ['India', 'Australia'].find((t) => q.includes(t.toLowerCase()));
  const list = team ? balls.filter((b) => b.team === team) : balls;
  if (!list.length) return `${team} has not batted in this match yet.`;

  const names = [...new Set(balls.flatMap((b) => [b.batter, b.bowler]))];
  const player = names.find((n) => new RegExp(`\\b${n.toLowerCase()}\\b`).test(q));
  if (player) {
    if (/wicket|bowl/.test(q)) {
      const spell = balls.filter((b) => b.bowler === player);
      return `${player} has taken ${spell.filter((b) => b.wicket).length} wicket(s) and conceded ${sum(spell)} runs.`;
    }
    if (!/run|score|ball|six|four/.test(q)) return REFUSAL;
    const faced = balls.filter((b) => b.batter === player);
    const hit = faced.filter((b) => !b.extra);
    return `${player} has ${sum(hit)} runs from ${faced.filter((b) => b.extra !== 'wide').length} balls, with ${hit.filter((b) => b.runs === 4).length} four(s) and ${hit.filter((b) => b.runs === 6).length} six(es).`;
  }

  const now = list[list.length - 1], s = now.score;
  const off = list.filter((b) => !b.extra);
  switch (intent ?? findIntent(q)) {
    case 'top_scorer': {
      const t = leaders(off, 'batter', (b) => b.runs);
      return `Top scorer: ${t.names} with ${t.best} runs.`;
    }
    case 'top_bowler': {
      const t = leaders(list, 'bowler', (b) => (b.wicket ? 1 : 0));
      return t.best ? `Most wickets: ${t.names} with ${t.best}.` : 'No wickets have fallen yet.';
    }
    case 'sixes': return `${off.filter((b) => b.runs === 6).length} sixes${team ? ` by ${team}` : ' in this match'}.`;
    case 'fours': return `${off.filter((b) => b.runs === 4).length} fours${team ? ` by ${team}` : ' in this match'}.`;
    case 'run_rate': return `${now.team}'s run rate is ${s.runRate}.`;
    case 'target': return s.target === null ? 'There is no target yet; this is the first innings.'
      : `${now.team} is chasing ${s.target} and needs ${Math.max(s.target - s.runs, 0)} more runs.`;
    case 'last_wicket': {
      const w = list.filter((b) => b.wicket).pop();
      return w ? `${w.batter} was the last out, to ${w.bowler}.` : 'No wickets have fallen yet.';
    }
    case 'score': return `${now.team} is ${s.runs}/${s.wickets} after ${s.overs} overs.`;
    default: return REFUSAL;
  }
}
