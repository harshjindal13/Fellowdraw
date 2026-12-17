# Fellowdraw

A real-time collaborative whiteboard in the making, inspired by Excalidraw and
built as a TypeScript monorepo. An Express API handles accounts and rooms, a
WebSocket server relays room messages, PostgreSQL stores the history, and
Next.js apps provide the client side.

> **Status: work in progress.** Authentication, rooms and real-time chat work on
> the backend. The canvas is an early prototype (local rectangle drawing) and is
> not yet synced between users. See [Roadmap](#roadmap).

---

## Contents

- [Features](#features)
- [System design](#system-design)
- [Project layout](#project-layout)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [WebSocket protocol](#websocket-protocol)
- [Data model](#data-model)
- [Roadmap](#roadmap)

## Features

- **Accounts.** The Excalidraw frontend supports email/password sign-up and
  sign-in with Neon Managed Better Auth. The Express API retains its separate
  `bcrypt`/JWT account endpoints.
- **Rooms.** Signed-in users create uniquely named rooms, looked up by slug.
- **Real-time messaging.** Messages are broadcast over WebSockets to everyone who
  joined the room.
- **Persistent history.** Messages are saved to PostgreSQL, and the latest 50 can
  be fetched when a user opens a room.
- **Shared validation.** Request schemas are defined once with Zod in
  `@repo/common`.
- **Canvas prototype.** Click and drag to draw a rectangle on an HTML canvas.

## System design

```
 ┌──────────────────────┐            ┌──────────────────────┐
 │   web  (:3000)       │            │ excalidraw-fe (:3002)│
 │   chat room client   │            │ landing page, canvas │
 └─────┬──────────┬─────┘            └──────────────────────┘
       │ HTTP     │ WebSocket
       ▼          ▼
 ┌───────────┐  ┌───────────┐
 │http-backend│ │ ws-backend│
 │  (:3001)  │  │  (:8080)  │
 └─────┬─────┘  └─────┬─────┘
       └──────┬───────┘
              ▼
     @repo/db (Prisma) ──▶ PostgreSQL
```

The HTTP and WebSocket servers run as separate processes. They share the database
client and the JWT secret through workspace packages.

## Project layout

```
apps/
├── http-backend/        # REST API: auth, rooms, message history
├── ws-backend/          # WebSocket server: join, leave, chat
├── web/                 # Next.js chat room client
└── excalidraw-fe/       # Next.js landing page, auth screens, canvas

packages/
├── db/                  # Prisma schema, migrations, client
├── common/              # Zod schemas
├── backend-common/      # shared server config (JWT secret)
├── ui/                  # shared React components
├── eslint-config/
└── typescript-config/
```

## Tech stack

| Area      | Choice                                    |
|-----------|-------------------------------------------|
| Language  | TypeScript                                |
| Monorepo  | Turborepo, pnpm workspaces                |
| Frontend  | Next.js, React, Tailwind CSS              |
| Backend   | Express 5, `ws`                           |
| Database  | PostgreSQL, Prisma 7                      |
| Auth      | Neon Managed Better Auth (frontend), JWT/`bcrypt` (API) |
| Validation| Zod                                       |

## Getting started

### Prerequisites

- Node.js 20.19+
- pnpm 9
- A PostgreSQL database

### Install

```bash
git clone https://github.com/harshjindal13/Fellowdraw.git
cd Fellowdraw
pnpm install
```

### Configure

Create `packages/db/.env`:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/fellowdraw"
```

Set the JWT secret in the shell of **each** backend terminal, using the same
value in both:

```bash
export JWT_SECRET="replace-with-a-long-random-string"
```

The Excalidraw frontend's `/signup` and `/signin` pages use Neon Managed Better
Auth. From the repository root, link your Neon project with the Postgres and
Auth services, then deploy:

```bash
neon init
neon deploy
```

`neon deploy` pulls `NEON_AUTH_BASE_URL` into the root `.env.local`. The Next.js
app also needs that variable and a `NEON_AUTH_COOKIE_SECRET` (at least 32
characters) in `apps/excalidraw-fe/.env.local`. Generate a secret locally, for
example with `openssl rand -base64 32`; do not commit either env file.

### Set up the database

```bash
pnpm --filter @repo/db db:generate
pnpm --filter @repo/db db:deploy
```

### Run

Start each service in its own terminal:

```bash
pnpm --filter http-backend dev    # http://localhost:3001
pnpm --filter ws-backend dev      # ws://localhost:8080
pnpm --filter web dev             # http://localhost:3000
pnpm --filter excalidraw-fe dev   # http://localhost:3002
```

The `web` client currently uses a hardcoded token in
`apps/web/app/hooks/useSocket.ts`. To test chat, replace it with a token returned
by `/signin`.

## API reference

Base URL: `http://localhost:3001`

| Method | Endpoint        | Auth | Body                           | Description          |
|--------|-----------------|------|--------------------------------|----------------------|
| POST   | `/signup`       | No   | `username`, `password`, `name` | Create an account    |
| POST   | `/signin`       | No   | `username`, `password`         | Get a JWT            |
| POST   | `/room`         | Yes  | `name`                         | Create a room        |
| GET    | `/room/:slug`   | No   | none                           | Find a room by name  |
| GET    | `/chat/:roomId` | No   | none                           | Last 50 messages     |

Authenticated requests send the raw token, without a `Bearer` prefix:

```
Authorization: <token>
```

Limits: `username` 3–20 characters, `password` at least 8, `name` 3–25, room
name 3–20.

## WebSocket protocol

Connect with the token as a query parameter:

```
ws://localhost:8080?token=<token>
```

Then send JSON messages:

```json
{ "type": "join_room", "roomId": "1" }
{ "type": "chat", "roomId": "1", "message": "Hello!" }
{ "type": "leave_room", "room": "1" }
```

## Data model

| Model  | Key fields                                  |
|--------|---------------------------------------------|
| `User` | `id`, `email` (unique), `password`, `name`, `photo` |
| `Room` | `id`, `slug` (unique), `adminId`, `createdAt` |
| `Chat` | `id`, `roomId`, `userId`, `message`         |

## Roadmap

- [ ] More shapes on the canvas, keeping earlier shapes while drawing
- [ ] Sync and persist canvas shapes over WebSockets
- [ ] Unify the Express API's JWT auth with Neon Managed Better Auth
- [ ] Remove the hardcoded token from the chat client
- [ ] Require `JWT_SECRET` instead of using a fallback value
- [ ] Require authentication and room checks for message history
- [ ] Fix `leave_room` handling
- [ ] Add tests
