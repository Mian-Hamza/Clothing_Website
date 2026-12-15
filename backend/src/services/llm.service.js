// Works with any OpenAI-compatible API (Groq, Gemini, OpenRouter, etc.)
const config = () => ({
  baseUrl: (process.env.AI_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, ""),
  apiKey: process.env.AI_API_KEY,
  model: process.env.AI_MODEL || "llama-3.3-70b-versatile",
});

export const aiConfigured = () => Boolean(process.env.AI_API_KEY);

const request = async (body) => {
  const { baseUrl, apiKey } = config();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    return await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
};

export const chat = async (messages, { json = false, temperature = 0.2, maxTokens = 400 } = {}) => {
  const body = { model: config().model, messages, temperature, max_tokens: maxTokens };

  let res = await request(json ? { ...body, response_format: { type: "json_object" } } : body);
  // Some providers/models don't support JSON mode: retry as plain text
  if (!res.ok && json && res.status === 400) res = await request(body);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`AI provider error ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
};

// Parses JSON even if the model wrapped it in extra text
export const parseJsonLoose = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    const m = String(text).match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]);
      } catch {
        /* fall through */
      }
    }
    return null;
  }
};