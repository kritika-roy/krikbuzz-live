import { useState } from 'react';
import { api } from './Predict.jsx';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function Ask() {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [listening, setListening] = useState(false);

  async function ask(text, speak = false) {
    setReply('Checking the scorebook…');
    try {
      const { answer } = await api('/matches/demo/ask', { question: text });
      setReply(answer);
      if (speak) window.speechSynthesis?.speak(new SpeechSynthesisUtterance(answer));
    } catch (err) { setReply(err.message); }
  }

  function listen() {
    const mic = new Recognition();
    mic.lang = 'en-IN';
    mic.onresult = (e) => {
      const text = e.results[0][0].transcript.replace(/\b6'?s\b/g, 'sixes').replace(/\b4'?s\b/g, 'fours');
      setQuestion(text);
      ask(text, true);
    };
    mic.onerror = (e) => setReply(e.error === 'not-allowed' ? 'Allow microphone access to use voice.' : 'Did not catch that. Try again.');
    mic.onend = () => setListening(false);
    setListening(true);
    mic.start();
  }

  return (
    <section>
      <h2>Ask the match</h2>
      <form onSubmit={(e) => { e.preventDefault(); ask(question); }}>
        <input aria-label="question" placeholder="Who is the top scorer?" maxLength={200} required
          value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button type="submit">Ask</button>
        {Recognition && (
          <button type="button" onClick={listen} disabled={listening}>
            {listening ? 'Listening…' : '🎤 Speak'}
          </button>
        )}
      </form>
      <p role="status">{reply}</p>
    </section>
  );
}
