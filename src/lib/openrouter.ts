import type { ChatMessage } from "@/types/chat";

import { createRepeatGuard, withoutRepeat } from "./repeat-guard";
import { normalizeWhitespace } from "./text";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Free models get withdrawn: in December 2026 all three previous choices
// returned 404 at once and the twin went silent, and weeks later the next one
// did, leaving its place to a weak model that got facts wrong. That one
// (Nemotron 3.5 Lightning) must not come back. When it happens again, pick
// replacements from https://openrouter.ai/models?max_price=0 and replay a few
// Arabic questions. The model must accept `reasoning: { enabled: false }`
// (GLM 5.3, Intellect 4 and Flint reject it).
const DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl:free";
// OpenRouter walks this list itself when the primary errors, so a busy
// provider degrades to a slightly weaker answer instead of an error card.
// The API caps the list at three entries in total, primary included.
const FALLBACK_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
];
const MODEL_TEMPERATURE = 0.5;
// A safety net, not the length control: the prompt asks for 45 words, and an
// answer that hits this limit stops mid-word. Nemotron spends about one
// token per 2.9 Arabic characters here, so 260 leaves room for roughly 750.
const MAX_TOKENS = 260;
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 1;

type OpenRouterResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

type OpenRouterStreamChunk = {
  choices?: Array<{
    delta?: {
      content?: string;
    };
  }>;
};

export class OpenRouterError extends Error {
  constructor(
    message: string,
    public readonly status = 502,
  ) {
    super(message);
    this.name = "OpenRouterError";
  }
}

export function getOpenRouterConfig(req: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  // Prefer the env var; the Origin header fallback is attacker-controlled
  // and used only for OpenRouter attribution (no security boundary).
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    req.headers.get("origin") ??
    "http://localhost:3000";

  return {
    apiKey,
    model: process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL,
    siteUrl,
  };
}

export async function requestOpenRouterChat({
  apiKey,
  model,
  siteUrl,
  systemPrompt,
  messages,
}: {
  apiKey: string;
  model: string;
  siteUrl: string;
  systemPrompt: string;
  messages: ChatMessage[];
}) {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const response = await fetchOpenRouter({
        apiKey,
        model,
        siteUrl,
        systemPrompt,
        messages,
      });

      if (!response.ok) {
        const upstreamBody = await response.text().catch(() => "");
        console.error("OpenRouter request failed", {
          status: response.status,
          body: upstreamBody,
        });

        if (response.status >= 500 && attempt < MAX_RETRIES) {
          await waitWithJitter();
          continue;
        }

        throw new OpenRouterError("The AI service is temporarily unavailable.");
      }

      const data = (await response.json()) as OpenRouterResponse;
      const reply = withoutRepeat(
        normalizeWhitespace(data.choices?.[0]?.message?.content?.trim() ?? ""),
      );

      if (!reply) {
        throw new OpenRouterError("The AI service returned an empty response.");
      }

      return reply;
    } catch (error) {
      if (isAbortError(error)) {
        throw new OpenRouterError(
          "The AI service took too long to respond.",
          504,
        );
      }

      if (attempt < MAX_RETRIES && !(error instanceof OpenRouterError)) {
        console.warn(
          "OpenRouter network request failed; retrying once.",
          error,
        );
        await waitWithJitter();
        continue;
      }

      if (error instanceof OpenRouterError) {
        throw error;
      }

      console.error("OpenRouter request failed unexpectedly", error);
      throw new OpenRouterError("The AI service is temporarily unavailable.");
    }
  }

  throw new OpenRouterError("The AI service is temporarily unavailable.");
}

export async function requestOpenRouterChatStream({
  apiKey,
  model,
  siteUrl,
  systemPrompt,
  messages,
}: {
  apiKey: string;
  model: string;
  siteUrl: string;
  systemPrompt: string;
  messages: ChatMessage[];
}) {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const response = await fetchOpenRouter({
        apiKey,
        model,
        siteUrl,
        systemPrompt,
        messages,
        stream: true,
      });

      if (!response.ok || !response.body) {
        const upstreamBody = await response.text().catch(() => "");
        console.error("OpenRouter streaming request failed", {
          status: response.status,
          body: upstreamBody,
        });

        if (response.status >= 500 && attempt < MAX_RETRIES) {
          await waitWithJitter();
          continue;
        }

        throw new OpenRouterError("The AI service is temporarily unavailable.");
      }

      return transformOpenRouterStream(response.body);
    } catch (error) {
      if (isAbortError(error)) {
        throw new OpenRouterError(
          "The AI service took too long to respond.",
          504,
        );
      }

      if (error instanceof OpenRouterError) throw error;

      if (attempt < MAX_RETRIES) {
        console.warn(
          "OpenRouter streaming request failed; retrying once.",
          error,
        );
        await waitWithJitter();
        continue;
      }

      console.error("OpenRouter streaming request failed unexpectedly", error);
      throw new OpenRouterError("The AI service is temporarily unavailable.");
    }
  }

  throw new OpenRouterError("The AI service is temporarily unavailable.");
}

async function fetchOpenRouter({
  apiKey,
  model,
  siteUrl,
  systemPrompt,
  messages,
  stream = false,
}: {
  apiKey: string;
  model: string;
  siteUrl: string;
  systemPrompt: string;
  messages: ChatMessage[];
  stream?: boolean;
}) {
  return fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": siteUrl,
      "X-Title": "Ziyad Portfolio Digital Twin",
    },
    body: JSON.stringify({
      model,
      models: [model, ...FALLBACK_MODELS.filter((m) => m !== model)],
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        ...messages,
      ],
      temperature: MODEL_TEMPERATURE,
      max_tokens: MAX_TOKENS,
      // Verified against the API: these models' hidden reasoning scales with
      // the system prompt's length, not a token cap — reasoning.max_tokens
      // is silently ignored and it still burns the whole MAX_TOKENS budget
      // on <think> chatter once the real persona prompt is used, leaving
      // content empty. Disabling reasoning outright is what actually works.
      reasoning: { enabled: false },
      stream,
    }),
    cache: "no-store",
    next: { revalidate: 0 },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

function isAbortError(error: unknown) {
  return (
    error instanceof DOMException &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

async function waitWithJitter() {
  const delayMs = 250 + Math.floor(Math.random() * 250);
  await new Promise((resolve) => setTimeout(resolve, delayMs));
}

// Uses a push-based TransformStream instead of a pull-based ReadableStream.
// Next.js (Turbopack dev server) buffers pull-based streams until they close
// before forwarding to the HTTP client; with TransformStream, each write is
// flushed immediately as it is produced.
function transformOpenRouterStream(body: ReadableStream<Uint8Array>) {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const guard = createRepeatGuard();
  let buffer = "";

  void (async () => {
    try {
      while (true) {
        const { done, value } = await reader.read();
        buffer += done ? "\n" : decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        const { part, repeated } = guard.push(tokensIn(lines));
        const text = done && !repeated ? part + guard.rest() : part;
        if (text) await writer.write(encoder.encode(text));
        if (!done && !repeated) continue;

        await writer.close();
        if (!done) await reader.cancel();
        return;
      }
    } catch {
      await writer.abort().catch(() => {});
    }
  })();

  return readable;
}

/** The words inside complete lines of the event stream. */
function tokensIn(lines: string[]) {
  return lines
    .map((rawLine) => {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) return "";

      const payload = line.replace(/^data:\s*/, "");
      if (!payload || payload === "[DONE]") return "";

      try {
        const parsed = JSON.parse(payload) as OpenRouterStreamChunk;
        return parsed.choices?.[0]?.delta?.content ?? "";
      } catch {
        console.warn("Skipping malformed OpenRouter stream chunk.");
        return "";
      }
    })
    .join("");
}
