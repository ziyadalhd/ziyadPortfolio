"use client";

import { useParams } from "next/navigation";
import {
  FormEvent,
  KeyboardEvent,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { ChatMessage } from "@/types/chat";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import {
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_CONTENT_LENGTH,
} from "@/lib/request-validation";

import { Icon } from "@/components/portfolio/Icon";
import { TWIN_OPEN_EVENT } from "@/components/portfolio/TwinTrigger";
import { personalInfo } from "@/data/portfolio";
import { findMentionedProjects } from "@/lib/mentioned-projects";

import { MessageContent } from "./DigitalTwinChat/renderMessageContent";

type ChatStatus = "idle" | "sending" | "success" | "error";

type UiMessage = ChatMessage & {
  id: string;
  isSeed?: boolean;
};

// v2 + locale: seed messages are persisted, so a shared key would restore an
// English greeting and English history on the Arabic page.
function storageKey(locale: Locale) {
  return `ziyad-digital-twin-chat:v2:${locale}`;
}
const MAX_STORED_MESSAGES = 50;

// Evaluated at call-time inside sendMessage (browser-only) so it reflects
// the actual runtime environment rather than the SSR pre-render context.
function supportsStreaming() {
  return (
    typeof ReadableStream !== "undefined" && typeof TextDecoder !== "undefined"
  );
}

function createMessage(message: ChatMessage, isSeed = false): UiMessage {
  return {
    ...message,
    id: createId(),
    isSeed,
  };
}

function createSeedMessages(greeting: string) {
  return [createMessage({ role: "assistant", content: greeting }, true)];
}

function createId() {
  return crypto.randomUUID();
}

/** Server errors are English and technical; visitors get localised guidance. */
function errorMessage(status: number, errors: Dictionary["twin"]["errors"]) {
  if (status === 429) return errors.busy;
  if (status === 400) return errors.offTopic;
  return errors.unavailable;
}

function loadStoredMessages(locale: Locale, greeting: string) {
  if (typeof window === "undefined") return createSeedMessages(greeting);

  try {
    const raw = window.localStorage.getItem(storageKey(locale));
    if (!raw) return createSeedMessages(greeting);

    const parsed = JSON.parse(raw) as UiMessage[];
    const validMessages = parsed.filter(
      (message) =>
        typeof message.id === "string" &&
        message.id.length > 0 &&
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0 &&
        message.content.length <= MAX_MESSAGE_CONTENT_LENGTH,
    );

    return validMessages.length > 0
      ? validMessages.map((message) =>
          message.isSeed ? { ...message, content: greeting } : message,
        )
      : createSeedMessages(greeting);
  } catch {
    return createSeedMessages(greeting);
  }
}

const MessageBubble = memo(function MessageBubble({
  message,
  roles,
  locale,
  streaming,
}: {
  message: UiMessage;
  roles: Dictionary["twin"]["roles"];
  locale: Locale;
  streaming: boolean;
}) {
  const { slug: current } = useParams<{ slug?: string }>() ?? {};
  const projects =
    message.role === "assistant" && !message.isSeed && !streaming
      ? findMentionedProjects(message.content).filter(
          ({ slug }) => slug !== current,
        )
      : [];
  return (
    <div
      className={`twin-message ${
        message.role === "user" ? "twin-user" : "twin-assistant"
      }`}
    >
      <span className="sr-only">
        {message.role === "user" ? roles.user : roles.assistant}
      </span>
      <MessageContent content={message.content} />
      {projects.length > 0 ? (
        <div className="twin-links">
          {projects.map((project) => (
            <a
              key={project.slug}
              href={localePath(locale, `/projects/${project.slug}`)}
            >
              {project.name[locale]}
              <Icon name="arrow" />
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
});

export function DigitalTwinChat({
  content,
  locale,
  closeLabel,
  onClose,
}: {
  content: Dictionary["twin"];
  locale: Locale;
  closeLabel: string;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<UiMessage[]>(() =>
    createSeedMessages(content.seedGreeting),
  );
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastUserPrompt, setLastUserPrompt] = useState<string | null>(null);
  const [showDelayMessage, setShowDelayMessage] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesRef = useRef(messages);
  const abortControllerRef = useRef<AbortController | null>(null);
  const storageReadyRef = useRef(false);

  const loading = status === "sending";

  const canSubmit = useMemo(
    () => input.trim().length > 0 && !loading,
    [input, loading],
  );

  const hasUserMessage = useMemo(
    () => messages.some((message) => message.role === "user"),
    [messages],
  );

  const lastMessageContentLength =
    messages[messages.length - 1]?.content.length ?? 0;

  useEffect(() => {
    messagesRef.current = messages;
    if (!storageReadyRef.current) return;

    const toStore =
      messages.length > MAX_STORED_MESSAGES
        ? messages.slice(-MAX_STORED_MESSAGES)
        : messages;
    window.localStorage.setItem(storageKey(locale), JSON.stringify(toStore));
  }, [messages, locale]);

  // Hydrate once per locale. The switcher does a full document load, so
  // locale is stable for the lifetime of this component.
  useEffect(() => {
    const storedMessages = loadStoredMessages(locale, content.seedGreeting);
    storageReadyRef.current = true;
    queueMicrotask(() => {
      messagesRef.current = storedMessages;
      setMessages(storedMessages);
    });
  }, [locale, content.seedGreeting]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "auto",
    });
  }, [messages.length, lastMessageContentLength, loading, error]);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const question = (event as CustomEvent<string | undefined>).detail;
      const container = messagesContainerRef.current;
      container?.scrollTo({ top: container.scrollHeight });
      // On a phone the focus would raise the keyboard over the conversation.
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches)
        inputRef.current?.focus();
      const asked = messagesRef.current.some(
        (message) => message.content === question,
      );
      if (question && !asked) void sendMessage(question);
    };
    window.addEventListener(TWIN_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(TWIN_OPEN_EVENT, onOpen);
  });

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setShowDelayMessage(true), 8_000);
    return () => {
      clearTimeout(timer);
      setShowDelayMessage(false);
    };
  }, [loading]);

  async function sendMessage(question: string, appendUserMessage = true) {
    abortControllerRef.current?.abort();
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const userMessage = createMessage({ role: "user", content: question });
    const nextMessages = appendUserMessage
      ? [...messagesRef.current, userMessage]
      : messagesRef.current;
    const history = nextMessages
      .filter((message) => !message.isSeed && message.content.trim().length > 0)
      .slice(-MAX_HISTORY_MESSAGES)
      .map(({ role, content }) => ({ role, content }));

    if (appendUserMessage) {
      setMessages(nextMessages);
    }

    setLastUserPrompt(question);
    setInput("");
    setError(null);
    setStatus("sending");

    let pendingStreamingMsgId: string | null = null;
    let failure = content.errors.unavailable;

    try {
      const streamingEnabled = supportsStreaming();
      const response = await fetch("/api/digital-twin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          stream: streamingEnabled,
          locale,
        }),
        signal: abortController.signal,
      });

      const contentType = response.headers?.get("content-type") ?? "";
      if (
        streamingEnabled &&
        response.ok &&
        response.body &&
        contentType.includes("text/plain")
      ) {
        const assistantMessage = createMessage({
          role: "assistant",
          content: "",
        });

        pendingStreamingMsgId = assistantMessage.id;
        setMessages((prev) => [...prev, assistantMessage]);
        const streamedReply = await readTextStream(response.body, (text) => {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantMessage.id
                ? { ...message, content: text }
                : message,
            ),
          );
        });

        if (!streamedReply) {
          throw new Error("The AI service returned an empty response.");
        }

        pendingStreamingMsgId = null;
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantMessage.id
              ? { ...message, content: streamedReply }
              : message,
          ),
        );
        setStatus("success");
        return;
      }

      const payload = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !payload.reply) {
        if (!response.ok)
          failure = errorMessage(response.status, content.errors);
        throw new Error(payload.error ?? "Failed to get a response.");
      }

      setMessages((prev) => [
        ...prev,
        createMessage({ role: "assistant", content: payload.reply as string }),
      ]);
      setStatus("success");
    } catch (err) {
      if (pendingStreamingMsgId !== null) {
        const msgId = pendingStreamingMsgId;
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        pendingStreamingMsgId = null;
      }

      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }

      setError(failure);
      setStatus("error");
    } finally {
      if (abortControllerRef.current === abortController) {
        abortControllerRef.current = null;
      }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    await sendMessage(input.trim());
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }

    event.preventDefault();
    if (canSubmit) {
      void sendMessage(input.trim());
    }
  }

  async function handleStarter(prompt: string) {
    if (loading) return;
    await sendMessage(prompt);
  }

  function resetChat() {
    abortControllerRef.current?.abort();
    const seedMessages = createSeedMessages(content.seedGreeting);
    setMessages(seedMessages);
    messagesRef.current = seedMessages;
    setInput("");
    setError(null);
    setLastUserPrompt(null);
    setStatus("idle");
  }

  function retryLastMessage() {
    if (!lastUserPrompt || loading) return;
    void sendMessage(lastUserPrompt, false);
  }

  const lastMessage = messages[messages.length - 1];
  const waiting =
    loading && !(lastMessage?.role === "assistant" && lastMessage.content);

  return (
    <div className="twin-shell">
      <header className="twin-header">
        <span className="twin-avatar" aria-hidden="true">
          <Icon name="spark" />
        </span>
        <div>
          <h2>{content.panelTitle}</h2>
          <p>{content.panelSubtitle}</p>
        </div>
        {hasUserMessage ? (
          <button
            type="button"
            onClick={resetChat}
            aria-label={content.reset}
            title={content.reset}
          >
            <Icon name="reset" />
          </button>
        ) : null}
        <button type="button" onClick={onClose} aria-label={closeLabel}>
          <Icon name="close" />
        </button>
      </header>

      <div
        className="twin-messages"
        aria-live="polite"
        aria-busy={loading}
        role="log"
        ref={messagesContainerRef}
      >
        {messages
          .filter((message) => message.content)
          .map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              roles={content.roles}
              locale={locale}
              streaming={loading && message === lastMessage}
            />
          ))}

        {!hasUserMessage ? (
          <div className="twin-prompts">
            {content.starterPrompts.map((prompt: string) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void handleStarter(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        ) : null}

        {waiting ? (
          <p className="twin-waiting" role="status">
            <span className="twin-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className={showDelayMessage ? undefined : "sr-only"}>
              {showDelayMessage ? content.stillWorking : content.thinking}
            </span>
          </p>
        ) : null}

        {error ? (
          <div className="twin-error" role="alert">
            <p>{error}</p>
            <div>
              <button type="button" onClick={retryLastMessage}>
                {content.retry}
              </button>
              <a
                href={personalInfo.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                {content.contact}
              </a>
            </div>
          </div>
        ) : null}
      </div>

      <form className="twin-form" onSubmit={handleSubmit}>
        <label htmlFor="digital-twin-input" className="sr-only">
          {content.inputLabel}
        </label>
        <div className="twin-composer">
          <textarea
            id="digital-twin-input"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={content.placeholder}
            rows={1}
          />
          <button
            type="submit"
            disabled={!canSubmit}
            aria-label={loading ? content.sending : content.send}
          >
            <Icon name="up" />
          </button>
        </div>
        <p>{content.disclaimer}</p>
      </form>
    </div>
  );
}

async function readTextStream(
  body: ReadableStream<Uint8Array>,
  onContent: (content: string) => void,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let content = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    content += decoder.decode(value, { stream: true });
    onContent(content);
  }

  const trimmed = content.trim();
  if (trimmed !== content) {
    onContent(trimmed);
  }

  return trimmed;
}
