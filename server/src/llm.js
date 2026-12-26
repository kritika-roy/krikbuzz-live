export async function askLLM(system, user, maxTokens = 300, model = "openai/gpt-oss-20b", timeout = 4000) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(timeout),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.LLM_API_KEY}` },
    body: JSON.stringify({
      model,
      reasoning_effort: 'low', temperature: 0, max_completion_tokens: maxTokens,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  return (await res.json()).choices[0].message.content?.trim() ?? '';
}
