import { useState } from 'react';
import { api } from './Predict.jsx';

export default function Ask() {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');

  async function ask(e) {
    e.preventDefault();
    setReply('Checking the scorebook…');
    try {
      setReply((await api('/matches/demo/ask', { question })).answer);
    } catch (err) { setReply(err.message); }
  }

  return (
    <section>
      <h2>Ask the match</h2>
      <form onSubmit={ask}>
        <input aria-label="question" placeholder="Who is the top scorer?" maxLength={200} required
          value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button type="submit">Ask</button>
      </form>
      <p role="status">{reply}</p>
    </section>
  );
}
