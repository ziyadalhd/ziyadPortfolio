# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (Next.js)
npm run build        # Production build
npm run lint         # ESLint
npm run test         # Vitest unit/component tests (no build needed)
npm run test:e2e     # Playwright e2e tests (builds first, runs on port 3100)
npm run format       # Prettier write
npm run format:check # Prettier check
```

Run a single Vitest test file:

```bash
npx vitest run src/lib/request-validation.test.ts
```

E2E tests require a production build; they target `http://localhost:3100` and run only against mobile WebKit (iPhone 14).

## Environment variables

Copy `.env.example` to `.env` before running locally.

- `OPENROUTER_API_KEY` — required; the chat API will 500 without it.
- `OPENROUTER_MODEL` — optional; defaults to
  `nvidia/nemotron-3-ultra-550b-a55b:free`, with gemma and nemotron-lightning in
  `FALLBACK_MODELS` (OpenRouter caps that list at three entries in total).
  The request sets `reasoning: { enabled: false }`: current free models
  otherwise spend the whole `max_tokens` budget on hidden reasoning and
  return empty content.
- `NEXT_PUBLIC_SITE_URL` — optional; used as `HTTP-Referer` for OpenRouter attribution and in metadata.

## Architecture

Bilingual single-page portfolio on the Next.js App Router. English is
the default at `/`; the language button adds `?lang=ar` for Arabic.

### Localisation

- `src/proxy.ts` — **Next 16 renamed Middleware to Proxy**, so the file must be
  `proxy.ts` exporting a function named `proxy`. It serves each public
  address from the page under `[locale]` with a rewrite, and sends the older
  `/ar` and `/en` addresses to the new ones with a 308. Build links with
  `localePath`, never by hand.
  Its matcher excludes anything with a file extension, which is what keeps
  `/robots.txt`, `/sitemap.xml` and `/icon.png` reachable.
- Because of that rewrite, `usePathname` differs between the server and the
  browser. Use `useParams`.
- Run the server on `localhost`: with `--hostname 127.0.0.1` Next takes the
  rewrite for another site, and the page redirects to itself forever.
- `src/i18n/en.ts` is the shape source; `ar.ts` is declared `const ar:
Dictionary`, so a missing or misspelt key is a **compile error**.
- Every dictionary key must be in use: remove the words with the code.
- `page.tsx` resolves the dictionary once and hands it to `SpacePage`, a client
  component.
- Content entities (projects, station items) carry their own `Localized`
  translations in `src/data/portfolio.ts`, so adding one is one edit in one
  file. UI chrome lives in `src/i18n`.
- `src/app/global-not-found.tsx` handles unmatched routes. With the root layout
  inside `[locale]`, they have no document to render into, and a
  `[locale]/[...rest]` catch-all returned a soft 404 (HTTP 200).
- IBM Plex Sans (`src/app/fonts/plex.ts`) sets the homepage in both languages
  and the Arabic project pages; their English is Archivo. Components reference
  `--display`/`--serif`/`--mono`, never a font variable directly.
- Arabic copy goes through the `ux-araby` skill in `.claude/skills/` (invoke it
  with the Skill tool). It is vendored, not an npm dependency: the package ships
  only Markdown, with no `main` or `exports`, so under `node_modules` nothing
  would ever load it. Its non-obvious rules for this document: no em dash in
  Arabic (use `،` or `:`), no `...`, and tanween before the alif (`مرحبًا`,
  not `مرحباً`) — the English strings keep their own conventions.
- Text that mixes scripts on one line is isolated part by part (`<bdi>`, or
  the isolates in `StationInside`): a Latin name otherwise pulls a neighbouring
  number to its side.

### The space homepage

- `SpacePage` is real text over one fixed canvas. The scene (`scene/`) is loaded
  after the page, and without WebGL the page becomes plain text (`data-flat`).
- The visitor moves, not the page: scrolling drives the camera through
  `travelled.ts`, and `settle.ts` glides to a stop when resting near one. Words
  wait until the picture has arrived (`aim` and `reached`).
- On phones the finger drives the journey and its speed goes into one calm glide
  (`swipe.ts`): any flick, however light, arrives at the next stop and never
  flies past it, and a slow finger stays in control. The stops lie 1.2 screens
  apart there: at 2.5 it took four swipes, and people gave up. The phone's own
  scrolling coasted to a halt and then set off again.
- While a finger moves, a light at the side climbs to the next stop (`Trail`).
  `Onward`, the button there, shows only to a visitor who has waited, in place
  of the words at the bottom: nothing should stay over the scene.
- Safari drops the moves of a finger while the scene loads, so `speedOf` looks
  back past the gap. Test the first swipe on a freshly opened page.
- With reduced motion nothing moves by itself, but the journey still follows the
  visitor. It once stood still between stops, and looked broken.
- In the station a phone shows one whole screen at each stop, and has no open
  space between them (`restsOf`, `swipedTo`). A screen's words show only while
  the whole screen is in view (`data-view`), and choosing one brings the visitor
  to it: otherwise they drift on, and its words hang in the air.
- The view leans towards a mouse, never a finger: test phones with the thumb at
  the side, where a lean left the screens half out of sight.
- On touch the document stands still and only `.journey` scrolls
  (`scroller.ts`): Safari on iOS 26 otherwise resizes the scene with its bar.
- The corridor model holds exactly four screens, one for each entry of
  `stationScreens`. Their words, and the planets' names, are HTML laid over the
  scene, so they stay sharp and reachable by keyboard.
- Icons come from Tabler. Do not draw them by hand.
- `public/space/share-{locale}.jpg` is the first screen, for shared links.
  Take it again when that screen changes.

### Twin answer quality

The model and the token budget were both set by measurement, not taste.
Re-measure with real Arabic questions before changing either.

**Free models get withdrawn.** In December 2026 all three earlier choices
returned 404 and every question failed. Pick replacements from OpenRouter's free
list; they must accept `reasoning: { enabled: false }`. Its successor
vanished weeks later without a sound: OpenRouter fell back to Nemotron 3.5
Lightning, which gave one project another's status. Do not use it as a fallback.
Nemotron 3.5 Super VL answered 15 of 15 questions with correct facts, most in
about 2 s.

Never put the email address or phone number in the prompt: it is sent to a third
party. The twin points to "Send a Signal" instead, and `prompt.test.ts`
checks this. Facts the profile does not state (remote work, salary) are listed
as undecided, because the model otherwise invents them.

The Arabic style rules in `LOCALE_RULES.ar` mirror the `ux-araby` skill, and
each one exists because the model produced that fault: قم بـ in **both** tenses
(a past-tense-only rule was ignored in the present), تم + مصدر, بشكل +
adjective, tanween on the alif, and translating "shipped" as شحن (freight),
which also produced the hybrid مُShipped. That phrase was removed from
`CAREER_KNOWLEDGE` for the same reason: do not put untranslatable idioms in the
grounding.

The free model writes about one answer in three twice, word for word.
`repeat-guard.ts` ends the answer where it begins again.

Length is controlled by the prompt (45 words, repeated at its end). `MAX_TOKENS`
is only a safety net: at 170 a long answer stopped mid-word, so it is 260.

**Known and accepted.** On a free model, roughly one answer in three still
translates Agile (أجايل, رشيقة) despite the glossary, and it occasionally fuses
an Arabic word to an English one (وحمايةconsole). A deterministic fix is not
safe: وTypeScript is correct Arabic typography, so a space-insertion rule would
break more than it repairs. A paid model is the real answer if this matters.

### Data flow for the Digital Twin chat

```
DigitalTwinChat (client)
  → POST /api/digital-twin  (Next.js Route Handler, nodejs runtime)
      ↓ checkRateLimit (in-memory, 6 req/60 s per IP)
      ↓ validateRequestBodyText (Zod + prompt-injection patterns)
      ↓ buildSystemPrompt(locale) — cached per locale in a Map
      ↓ requestOpenRouterChat / requestOpenRouterChatStream
          → OpenRouter API (20 s timeout, 1 retry on 5xx)
          → returns raw SSE stream forwarded as text/plain
```

The client detects streaming support via `ReadableStream` / `TextDecoder` availability and requests `stream: true` when available. The server transforms OpenRouter's SSE into a raw token stream (`text/plain`).

### Key modules

| Path                                   | Purpose                                                                                                                                                                                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/api/digital-twin/route.ts`    | API handler: rate limiting, validation, OpenRouter dispatch                                                                                                                                                                                                                                                     |
| `src/lib/openrouter.ts`                | OpenRouter fetch wrapper with retry/timeout/streaming                                                                                                                                                                                                                                                           |
| `src/lib/prompt.ts`                    | System prompt builder. The projects/journey/skills blocks are **derived from `portfolio.ts`**, so the twin cannot contradict the page — update the data, not the prompt. Cache is keyed by locale; a single cached string would pin a warm instance to one language. Grounding stays English (facts, not prose) |
| `src/i18n/`                            | Dictionaries, locale config, `getDictionary`                                                                                                                                                                                                                                                                    |
| `src/proxy.ts`                         | Locale negotiation and redirect                                                                                                                                                                                                                                                                                 |
| `src/lib/request-validation.ts`        | Zod request schema + prompt-injection regex patterns                                                                                                                                                                                                                                                            |
| `src/lib/rate-limit.ts`                | In-memory IP bucket; `resetRateLimitForTests()` available for tests                                                                                                                                                                                                                                             |
| `src/data/linkedin.json`               | LinkedIn profile summary injected into the system prompt                                                                                                                                                                                                                                                        |
| `src/data/portfolio.ts`                | Projects, station screens, skills and personal facts. Single source for the page and the twin                                                                                                                                                                                                                   |
| `src/components/space/SpacePage.tsx`   | The homepage: the journey, its words and its stops                                                                                                                                                                                                                                                              |
| `src/components/digital-twin-chat.tsx` | Client component: chat state, streaming reader, localStorage persistence                                                                                                                                                                                                                                        |

### Content Security Policy

`next.config.ts` sets a strict CSP for all routes. The `connect-src` directive only allows `'self'` and localhost origins. If any new client-side external fetch is added (e.g., analytics, fonts CDN), it must be added to the CSP there.

### Chat history persistence

Chat history is stored in `localStorage` under `ziyad-digital-twin-chat:v2:{locale}`.
The key **must** stay locale-scoped: seed messages are persisted, so a shared
key restores an English greeting and English history on the Arabic page. Seed
messages are filtered out before sending to the API via the `isSeed` flag.

### Known gaps

- Prompt-injection patterns in `request-validation.ts` are English-only. An
  Arabic list would be trivially bypassed and would false-positive on ordinary
  Arabic, so the system prompt remains the primary defence.
- The 429 and malformed-JSON 400 responses stay English: rate limiting runs
  before validation, so the locale is not yet known.
