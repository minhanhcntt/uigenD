# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup (install deps + generate Prisma client + run migrations)
npm run setup

# Development server (Turbopack)
npm run dev

# Build
npm run build

# Lint
npm run lint

# Tests (Vitest + jsdom)
npm test

# Run a single test file
npx vitest run src/lib/__tests__/file-system.test.ts

# Reset database
npm run db:reset
```

> `NODE_OPTIONS='--require ./node-compat.cjs'` is automatically prepended to dev/build/start for Node.js compatibility on this platform.

## Architecture Overview

UIGen is an AI-powered React component generator. Users describe components in a chat interface; Claude generates JSX/TSX files into a **virtual file system**, and a live preview renders the result in-browser without writing anything to disk.

### Request / Data Flow

1. User sends a message in the chat UI.
2. Client POSTs to `POST /api/chat` with the current messages and serialized VFS state.
3. The route handler reconstructs a server-side `VirtualFileSystem`, calls `streamText` (Vercel AI SDK) with two tools:
   - `str_replace_editor` — create / view / str_replace / insert operations on files
   - `file_manager` — rename / delete operations
4. As the stream arrives on the client, tool calls are forwarded to `FileSystemContext.handleToolCall`, which mirrors the same mutations into the client-side `VirtualFileSystem`.
5. `PreviewFrame` detects VFS changes (via `refreshTrigger`) and rebuilds the iframe:
   - `createImportMap` (in `src/lib/transform/jsx-transformer.ts`) transpiles all JSX/TSX files via Babel standalone and creates blob URLs + an ES module import map. Third-party packages resolve to `esm.sh`.
   - `createPreviewHTML` injects the import map, Tailwind CDN, and a React error boundary into the iframe srcdoc.
6. On stream completion (`onFinish`), the server saves updated messages and VFS snapshot to the `Project` row in SQLite.

### Key Modules

| Path | Purpose |
|------|---------|
| `src/lib/file-system.ts` | `VirtualFileSystem` class — in-memory tree shared by both server and client |
| `src/lib/transform/jsx-transformer.ts` | Babel-based JSX transform, import map builder, preview HTML generator |
| `src/lib/provider.ts` | `getLanguageModel()` — returns real Claude (`claude-haiku-4-5`) when `ANTHROPIC_API_KEY` is set, otherwise a `MockLanguageModel` |
| `src/lib/auth.ts` | JWT sessions via `jose`, stored in `httpOnly` cookies (7-day expiry) |
| `src/lib/contexts/file-system-context.tsx` | Client React context wrapping `VirtualFileSystem`; `handleToolCall` is the bridge between streamed AI tool calls and the live VFS |
| `src/lib/anon-work-tracker.ts` | Persists anonymous session work to `sessionStorage` so it can be saved on signup |
| `src/lib/tools/str-replace.ts` | Vercel AI SDK tool definition for `str_replace_editor` |
| `src/lib/tools/file-manager.ts` | Vercel AI SDK tool definition for `file_manager` |
| `src/app/api/chat/route.ts` | Main streaming endpoint; orchestrates VFS, tools, and project persistence |
| `src/middleware.ts` | JWT auth guard for `/api/projects` and `/api/filesystem` routes |

### Database (Prisma / SQLite)

Two models: `User` (email + bcrypt password) and `Project`. A `Project` stores:
- `messages` — full chat history as JSON string
- `data` — serialized `VirtualFileSystem` snapshot as JSON string

Anonymous users have no DB row; their work lives in React state + `sessionStorage`.

### Auth

- Signup/login via Server Actions in `src/actions/`
- JWT stored in `httpOnly` cookie (`auth-token`)
- `getSession()` (server-only) and `verifySession()` (middleware) both use `jose` to validate the token
- No external auth provider — passwords hashed with `bcrypt`

### Preview Rendering

The preview iframe is built entirely client-side:
- Babel standalone transpiles JSX/TSX to plain JS
- Each file becomes a blob URL registered in an ES module import map
- `@/` path aliases and extensionless imports are resolved manually
- Missing local imports get placeholder stub modules; unknown npm packages resolve to `esm.sh`
- The entry point is `/App.jsx` or `/App.tsx` if present; otherwise the first root-level file

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | No | If absent, `MockLanguageModel` is used instead of Claude |
| `JWT_SECRET` | No | Falls back to `"development-secret-key"` if unset |
