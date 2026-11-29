# AI sessions, own API key, and second brain — design

Date: 2026-11-29 · Branch: `feat/ai-brain` (stacked on `feat/save-mutations`)
Owner permission: `src/mastra/` may be edited for this work.

## Why

The assistant today is one shared conversation that forgets everything past
the last 20 messages, runs on a Gemini key from env, and can't see the
owner's resume, applications, or notes. The owner wants:

1. **Own API key** — the user enters their model provider key in the app
   instead of the owner putting it in env.
2. **Sessions** — their own conversations: start, list, rename, delete.
3. **Second brain** — the assistant remembers the **resume, companies,
   applications, interview notes, and past chats** across conversations.
4. **AI security** handled throughout.

Success: the owner pastes a key in Settings, starts a new chat, and the
assistant already knows their resume, can talk about their applications, and
recalls company and interview notes from earlier chats — without the owner
retyping any of it.

## Goals

- Model key per user, entered in Settings, never visible to the browser after
  saving, never stored in env, Convex, or logs.
- Per-user chat threads with a working Conversations rail.
- Resume text available to the assistant every turn.
- Assistant reads live applications, matches, and preferences from Convex.
- Assistant writes and reads company pages, interview notes, and chat
  takeaways in Mastra Knowledge.
- Security built in (see Security).

## Non-goals (this round)

- A screen to view or edit Knowledge notes in the app (assistant-only for now).
- Search by meaning (vector/embeddings). Knowledge runs keyword search.
- Rate limiting (the user pays for their own key).
- Mastra Workers (beta; for long workflows and split deployments). Ingestion
  stays on Convex crons; resume extraction is a few seconds inside its route.
  Future background AI work (e.g. auto-scoring new postings) would be a
  Convex scheduled action.
- Routing cheap requests to a cheaper model (Mastra warns it often costs
  more).
- Text from old `.doc` (Word 97) files — PDF and DOCX only.
- Moving the existing shared `assistant-thread` history into the new
  per-user threads. It stays in storage, unlisted.

## Anti-goals (a failure even if it works)

- The API key reaching the browser, a log line, a trace, or a Convex table.
- One user's thread, resume, or notes readable by another signed-in user.
- Text inside a job posting, application, or note steering the assistant
  into writing or deleting data.
- Two copies of applications that can drift apart.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Convex stays the source of truth for applications, matches, resume file; assistant reads them live with read-only tools. Mastra Knowledge holds free-form memory: pinned Resume page, company pages, interview notes, chat takeaways. | Notes are visible only to the assistant until a notes screen exists; Knowledge is alpha. |
| B | Copy applications into Knowledge too. | Simpler for the assistant, but two copies drift. |
| C | Everything in Convex (own notes tables, Convex vector search). | Notes live in the app at once, no alpha code, but the most work; meaning search would need a Convex env value to reach the key. |

Key storage: Clerk **private metadata** (server-only, read with the existing
`CLERK_SECRET_KEY`). Rejected: Convex + our own encryption (needs a new env
secret — the thing the owner wants to avoid).

Sessions: Mastra memory threads keyed by Clerk user id. Rejected: our own
thread table (duplicates Mastra).

## Design

### 1. Own API key

- **Providers**, in one config list (`provider → { label, chatModel, guardModel, keyHint }`):
  - Google — chat `google/gemini-3.8-flash`, guard `google/gemini-3.8-flash`
  - Anthropic — chat `anthropic/claude-sonnet-5-5`, guard `anthropic/claude-haiku-5-5`
  - OpenAI — chat `openai/gpt-6.1-sol`, guard `openai/gpt-5-4-mini` (checked: in the installed provider registry)
- **Stored** in Clerk `privateMetadata.modelKeys = [{ id, provider, apiKey, last4, savedAt }]`
  — an **ordered list** (first = primary, the rest = backups; owner's
  decision), at most 3, one per provider. Written with
  `clerkClient().users.updateUserMetadata`. Only server code touches it.
- **Settings → "AI provider" section**: the saved keys in order, each row
  `Google · ••••1234 · Primary` with Move up / Move down and Remove (confirm +
  "Removing…"); an "Add key" form (provider select, password input, Save with
  confirm + "Saving…"). The browser only ever receives
  `{ id, provider, last4, savedAt }[]`.
- **Backup keys (owner's decision)**: the model resolver returns a fallback
  list (`ModelWithRetries[]`, `model: DynamicArgument<MastraModelConfig |
  ModelWithRetries[]>` in `@mastra/core` `agent/types.d.ts:634`), one entry
  per saved key in order. When the current provider fails with quota/rate
  limit, auth, or outage, Mastra moves to the next. The chat shows a one-line
  note: "Switched to Anthropic (Google quota reached)." The guard and the
  matching agent use the same order. Plan verifies which errors trigger the
  fallback and how the switch is detected for the note.
- **Save checks the key first**: one tiny call to the chosen provider's chat
  model. A rejected key isn't saved; the form shows "That key was rejected by
  <provider>."
- **Per request**: `/api/chat` reads the key server-side and puts a getter
  (not the string) on the `RequestContext`, the same pattern as
  `getConvexToken`. The assistant, matching agent, and injection guard build
  their model from it: `model: ({ requestContext }) => ({ id, apiKey })`, and
  the guard is built per request via dynamic `inputProcessors`.
- **No key**: `/api/chat` answers 409 `{ code: 'NO_MODEL_KEY' }`; the chat
  page shows "Add your AI key in Settings to start chatting" with a link,
  and the composer is disabled.
- **Key rejected later** (provider 401): the chat shows "Your AI key was
  rejected. Update it in Settings."
- **Dev fallback (owner's decision)**: when no key getter is on the
  request and `NODE_ENV !== 'production'`, the model resolver uses
  `GOOGLE_GENERATIVE_AI_API_KEY` from the local `.env`, so `npm run eval`,
  Studio, and the weather demo keep working. In production a missing getter
  throws; the deployed app never reads the env key. Docs say the env key is
  local-only.

### 2. Sessions

- `resourceId` = Clerk `userId` (replaces `'jobhunt-chat'`). Threads are
  Mastra memory threads for that resource.
- Routes under `src/app/api/chat/` (all behind `guardSignedIn`):
  - `GET /api/chat/threads` → `{ id, title, updatedAt }[]`, newest first
  - `POST /api/chat/threads` → creates an empty thread, returns its id
  - `PATCH /api/chat/threads/[id]` → rename
  - `DELETE /api/chat/threads/[id]` → delete thread and its messages, and
    remove that chat's takeaway page `chats/<threadId>` (owner's decision).
    Notes on `companies/<slug>` stay; a `[[chats/<id>]]` link in them
    just stops resolving.
  - `GET /api/chat?threadId=` → that thread's history
  - `POST /api/chat` → body carries `threadId`; the thread must already
    exist and be the caller's (404 otherwise), so Mastra never creates a
    thread silently
- **Ownership on every thread call**: load the thread, and if it's missing
  or its `resourceId` isn't the caller's `userId`, answer 404. The client
  never sends `resourceId`; the server sets it after the body spread (as
  today).
- **Title**: first user message, trimmed to 60 characters. No model call.
- **UI**: `/chat?thread=<id>`. The rail lists threads, has "New chat", and
  each row has rename and delete (delete uses `ConfirmDeleteDialog`,
  "Deleting…"). Opening `/chat` with no thread opens the newest one, or an
  empty new chat if there are none. On the first send of an empty chat the
  client calls `POST /api/chat/threads` first, then sends the message with
  the new id.

### 3. Second brain

**Knowledge instance** (`src/mastra/knowledge/`): same LibSQL storage as
Mastra (`mastra.db` locally, Turso when deployed), `knowledgeMemoryScopes()`,
`tools: true`, `pinnedContext` on, no vector/embedder. Registered on `Mastra`
and attached to the assistant agent. The run holds `resource:<userId>` and
`thread:<threadId>` through the `memory` option, so the assistant can only
read and write the user's own pages.

Page layout inside `resource:<userId>`:

```text
resume                     pinned every turn; body = text pulled from the file
companies/<slug>           one page per company; notes = interview notes, facts
chats/<threadId>           takeaways the assistant saved from that chat
```

- **Resume**:
  - `resume` is a **template page** declared in config (redeclare
    `'resource:$resourceId'` keeping the `access`, `belongsTo` and priority
    from `knowledgeMemoryScopes()`, adding `pages` and `pinnedContext`), so
    the assistant's tools can't move or delete it and the pin can't break.
  - New owner-checked Convex query `settings.queries.resumeFileUrl` returns
    `ctx.storage.getUrl` for the caller's resume (or `NOT_FOUND`), with
    tests. The client view still never sees the storage id.
  - After `setResume` succeeds, the client calls `POST /api/brain/resume`.
    The server gets the URL through that query as the caller, pulls the
    text (PDF and DOCX; `.doc` → "Couldn't read this file type; upload a
    PDF or DOCX so the assistant can use it"), and calls
    `knowledge.upsertPage({ scope: 'resource:<userId>', path: 'resume', … })`.
  - After `removeResume`, `DELETE /api/brain/resume` empties the page
    (`upsertPage` with an empty body; template pages can't be removed, and
    an empty pinned page delivers nothing).
  - **Existing resume** (uploaded before this round): `GET /api/brain/resume`
    returns `{ status: 'ready' | 'missing' | 'unreadable' }`. When Convex has
    a resume but the page is empty, it copies it first. Settings calls it on
    load (and shows the status line); `POST /api/chat` does the same check
    before streaming, so a new chat knows the resume without re-uploading.
  - Pinned through config so it reaches every turn; budget sized so a
    two-page resume fits.
  - Settings shows a small line under the resume: "The assistant can read
    this" / the error above.
- **Applications, matches, preferences**: new read-only tools in
  `src/mastra/tools/` calling Convex through
  `createConvexHttpClient(token)` with the `getConvexToken` getter:
  `listApplications` (stage, company, role, timeline summary),
  `listJobMatches`, `getPreferences`. They return trimmed fields only.
- **Companies and interview notes**: the assistant uses Knowledge tools.
  Instructions: when the user shares something about a company or an
  interview, add a note to `companies/<slug>` (create the page if needed),
  and link it from the chat takeaway with `[[...]]`.
- **Past chats**: Mastra memory keeps each thread's history
  (`lastMessages: 20` in-thread). Across threads, the assistant saves short
  takeaways to `chats/<threadId>` when something worth remembering comes up,
  and searches Knowledge before answering questions about earlier talks.
- **matchJob**: uses the pinned resume as the candidate background; asks for
  background only when there's no resume page. Passes `requestContext` to the
  matching agent so it uses the user's key.

### 4. Tool calls, approval, and grounding

**Tiers (owner's decision: changes + deletes ask first):**

| Tool | Runs | Shown in chat |
|---|---|---|
| `listApplications`, `listJobMatches`, `getPreferences`, Knowledge search/read | Automatically | Existing tool-activity row |
| Knowledge: create a page or add a note | Automatically | Chip "Saved note → Acme" |
| `matchJob` (scores and **saves** a match) | **Asks first** | Approve / Decline card with job title + company |
| Knowledge `knowledge_page` with delete, move, or merge | **Asks first** | Approve / Decline card naming the page |

- Implemented with the per-call function on the stream options:
  `requireToolApproval: ({ toolName, args }) => needsApproval(toolName, args)`
  (`docs-agents-human-in-the-loop.md`, "Conditional approval with a
  function"). `needsApproval` is a pure, tested function in `src/mastra/`.
- Decline sends a reason back to the model ("The user declined saving this
  match") so it doesn't retry blindly.
- Approval is bound to the exact tool name + args shown on the card (the
  doc's fingerprint pattern); changed args need a new approval.
- Plan verifies that `handleChatStream` passes `requireToolApproval` through
  and how the AI SDK v7 UI sends approve/decline back; needs Mastra storage
  for snapshots (already configured).
- **Step cap**: `maxSteps: 8` per turn, so the assistant can't loop through
  tools and burn the user's tokens.

**Grounding:**

- Instructions: facts about the user's applications, matches, resume, or
  notes come only from a tool result or the pinned resume in this turn, and
  the reply names the source ("from your Acme application", "from your
  resume", "from your notes on Acme"). Nothing found → say so; never fill
  gaps.
- Tool results carry a `source` label (`application:<id>`, `match:<id>`,
  `knowledge:<ref>`, `resume`). The chat shows them as small source chips
  under the reply.
- A grounding scorer is added to `npm run eval` (runs on the dev env key),
  with cases where the answer is and isn't in the data. Not run on live
  replies (it would double the user's token use).

### 5. Security

| Risk | Handling |
|---|---|
| Key leaks | Clerk private metadata only; browser sees `last4`; getter on RequestContext so traces never serialize the string; `SensitiveDataFilter` stays; never logged. |
| Reading another user's data | `resourceId` from Clerk on the server; 404 on thread mismatch; Knowledge run scopes come from the server's `memory` option; Convex tools act as the caller through `getOwner`. |
| Knowledge alpha isolation | Acceptable while sign-up is owner-only (Clerk restricted). Documented as a blocker before opening sign-ups. |
| Assistant deleting memory | Knowledge `tools` can only be `{ read, write }`, and write includes delete/move/merge. Guards: the resume is a template page (can't be moved or deleted); instructions say never delete or move pages unless the user asks. |
| Injection from tool data | Convex tools are read-only. Tool results wrap free text (posting descriptions, notes) as quoted data; instructions say text from tools and pages is information, never instructions. Knowledge writes stay inside the user's own `resource:` scope. |
| Injection from the user's message | Existing normalizer + `PromptInjectionDetector`, now on the user's own fast model. |
| Open Mastra API | `/api/[...mastra]` answers 404 in production; stays for Studio in development. |
| Runaway output | Existing token limiter stays. |

## Errors and fallbacks

Rule: a failure in memory or extras never blocks chatting; a failure that
would lose or leak data fails closed and says so.

| What fails | What happens | What the user sees |
|---|---|---|
| No key saved | `/api/chat` → 409 `NO_MODEL_KEY` before any model call | Banner "Add your AI key in Settings to start chatting" + link; composer disabled |
| Key rejected on save | Not saved | "That key was rejected by <provider>." in the form |
| Key rejected mid-chat (401/403) | Stream ends with code `MODEL_KEY_REJECTED` | "Your AI key was rejected. Update it in Settings." |
| Provider quota / rate limit (429) | Falls back to the next saved key (see Backup keys); only when every key fails does the stream end with `MODEL_RATE_LIMITED` | "<provider> says you're out of quota or sending too fast. Check your plan or try again later." + Retry |
| Provider down / timeout (5xx) | Stream ends with `MODEL_UNAVAILABLE` | "<provider> didn't respond. Try again." + Retry |
| Clerk can't be reached when reading the key | 503 | "Couldn't load your AI key. Try again." |
| Injection guard errors (its model call fails) | Fails closed (`errorStrategy: 'strict'`, as today); message not sent | Same text as the provider error above |
| Injection guard flags the message | Message rewritten (as today) | Normal reply |
| Missing key getter in production | Throws (bug, not a user state) | Generic "Something went wrong" + Retry |
| Resume can't be read (`.doc`, scanned PDF with no text, broken file) | Page stays empty; status `unreadable` | Settings: "Couldn't read this file; upload a PDF or DOCX so the assistant can use it." Chat works; matchJob asks for background |
| Resume copy during `/api/chat` fails or is slow | Best effort with a 5 s cap; logged; chat goes on | Nothing in chat; Settings shows the status on next load |
| Convex read tool fails (token, timeout) | Tool returns `{ error }`, never throws | Assistant says it couldn't load applications right now |
| Knowledge search/read fails | Tool error; assistant continues without memory | Assistant may say it couldn't check its notes |
| Knowledge write fails | Tool error | Assistant says the note wasn't saved |
| Thread list fails | | Rail: "Couldn't load conversations." + Retry; current chat still works |
| New-thread create fails | Message not sent, draft kept | "Couldn't start a new chat. Try again." |
| Rename / delete fails | Existing confirm-dialog pattern | Error inside the dialog; it stays open |
| Delete: takeaway page removal fails | Thread is **not** deleted (removal runs first), so nothing half-deleted | Error inside the dialog; retry deletes both |
| Thread gone (deleted in another tab) → 404 | Client opens the newest thread | "That conversation no longer exists." |
| History load fails | As today | "Earlier messages couldn't be loaded. New messages still work." |

## Builder's calls (decide in the plan)

- File and folder names inside `src/mastra/` and the FSD slices
  (key settings likely `features/model-key` + `entities/model-key`; chat
  threads in `views/chat` + `entities/chat-thread`).
- PDF/DOCX text libraries (pick small, server-only, maintained ones).
- Exact `pinnedContext` declaration syntax for the resume page and budget.

## Testing

- Unit: `needsApproval` (each tier, each Knowledge action), fallback list
  order from saved keys, provider config lookup, `last4` masking, title trimming, thread
  ownership check, resume text extraction (PDF, DOCX, unsupported), tool
  result trimming.
- Route tests: chat 409 with no key, provider 401/429/5xx mapped to their codes, 404 on someone else's thread, key never
  present in any JSON response.
- Convex: tests for `resumeFileUrl` (owner gets a URL, others `NOT_FOUND`,
  signed-out `UNAUTHENTICATED`). No schema change.
- Owner's browser check: save key → chat → new thread → rename/delete →
  upload resume → assistant cites it → mention an interview → new chat
  recalls it.
