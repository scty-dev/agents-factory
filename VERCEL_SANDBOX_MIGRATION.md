# Vercel sandbox migration

Voice, the stale-path cleanup, and the Node route handlers are in this branch. Sandbox previews run when Vercel credentials are present. Without them, run still streams a mission and serves the preview from this app.

## Decision

All four routes run as Node.js route handlers. There is no Edge runtime. `run` and `missions` use `@vercel/sandbox`. `chat` calls the AI Gateway directly, with no VM. `status` is a Node route as well.

Voice does not go through that backend. Kokoro runs in the browser. A cleanup pass removes references to folders that no longer exist after the wipe.

## Current backend

This checkout is only the Jarvis HUD. The agents server is a separate process.

- The browser calls `NEXT_PUBLIC_JARVIS_API_URL`, which defaults to `http://localhost:4111` in `lib/voice/config.ts` (`getApiBase`).
- `next.config.ts` rewrites `/jarvis/:path*` to that host.
- The HUD uses `GET /jarvis/status`, `POST /jarvis/chat`, `POST /jarvis/run` (server-sent events), `GET /jarvis/missions`, and `GET /jarvis/missions/:id`.
- `status` reports `dockerAvailable`. Agent work runs in Docker, and a finished app comes back as an `app.ready` event with a preview URL.

`lib/sources/live.ts` stays an HTTP client for status, chat, run, and missions.

## Voice

Client-side Kokoro replaces the server-side Kokoro TTS. This part is in the tree.

- Package: `kokoro-js`.
- Load `KokoroTTS.from_pretrained` on `onnx-community/Kokoro-82M-v1.0-ONNX`, device `webgpu`, dtype `fp32`.
- Weights download on first speak. They are not bundled in the Next app.
- Keep the existing voice ids: `am_michael`, `am_adam`, `am_eric`, `af_heart`, `bm_george`, `bm_daniel`, `bm_fable`, `bm_lewis`.
- In `lib/voice/speaker.ts`, the order stays: cached greeting mp3s first, then in-browser Kokoro, then `speechSynthesis`.
- `warm()` loads the model. It does not POST a "Ready." clip.
- Sample rate is 24 kHz. Generated samples become an `AudioBuffer`.
- Do not add `POST /jarvis/speak`. That route stays unimplemented.
- The Kokoro health ping to port `8880` and the "Kokoro ready / Kokoro offline" settings copy are removed. Kokoro is no longer a server.

The mic path in `lib/voice/listener.ts` is unchanged. It never called Kokoro.

## Why the Next app becomes the backend

`@vercel/sandbox` is a Node.js SDK. It cannot run in the browser. The Next app hosts the routes that create sandboxes.

On Vercel, the SDK authenticates with the deployment OIDC token. Locally, `vercel link` and `vercel env pull` put `VERCEL_OIDC_TOKEN` in `.env.local` (about 12 hours; pull again when it expires). Those credentials stay on the server. They must not be `NEXT_PUBLIC_`.

Do not set `export const runtime`. Node.js is the default on Fluid Compute.

## Target routes

| Route | Runtime | What it does |
|---|---|---|
| `GET /jarvis/status` | Node | Reports live, model configured, sandbox auth instead of Docker, voice configured. |
| `POST /jarvis/chat` | Node | Calls the AI Gateway with `fetch`. No sandbox. |
| `POST /jarvis/run` | Node | Creates or resumes a named sandbox, runs the agent inside it, streams the same Jarvis events the HUD already parses. |
| `GET /jarvis/missions` and `GET /jarvis/missions/:id` | Node | Lists and reads missions from sandbox name or tags. |

A mission uses `Sandbox.getOrCreate({ name, ports: [3000] })`. The agent reaches models through `https://ai-gateway.vercel.sh` with the OIDC token passed in `env`, or injected at the firewall so the VM never holds the secret. The preview server must listen on `0.0.0.0`. The preview URL is `sandbox.domain(3000)`, sent as the existing `app.ready` event. Start the server in both `onCreate` and `onResume`, because only the filesystem survives a stop.

The HUD "Docker" light becomes a sandbox-auth light: true when the server can create a sandbox, not when Docker is installed.

**Duration.** A sandbox session can last 45 minutes on Hobby and 24 hours on Pro. The Node function in front of it cannot. The default is 300 seconds on every plan, 800 seconds on Pro, 1800 seconds in the extended beta. `run` should set `maxDuration` as high as the plan allows, stream events while the function is alive, and let the client reconnect to `GET /jarvis/missions/:id` if the stream ends before the mission does. The sandbox keeps running after the function returns.

## File-level changes in this branch

- `package.json` — add `@vercel/sandbox`. `kokoro-js` is already added.
- `next.config.ts` — remove the rewrite to `localhost:4111`. A rewrite would steal the new routes.
- `lib/voice/config.ts` — `getApiBase()` returns `''` so status, chat, run, and missions stay on this app. Drop the default of `http://localhost:4111`.
- `app/jarvis/status/route.ts`, `app/jarvis/chat/route.ts`, `app/jarvis/run/route.ts`, `app/jarvis/missions/route.ts`, `app/jarvis/missions/[id]/route.ts` — the Node handlers. No `runtime` export. No speak route.
- `lib/sandbox/session.ts` — `getOrCreate`, port wait, and `domain(3000)`. Server-only. Do not import it from client components.
- `components/ambient/FloatingWidgets.tsx`, `lib/store.ts`, `lib/telemetry.ts` — relabel Docker to Sandbox. Keep the JSON field the client already reads, or rename it in both the route and the HUD together.

`lib/sources/live.ts` stays an HTTP client.

## Cleanup already in this branch

- `lib/types.ts` no longer imports `../../shared/events`. Event, roster, and mission types live in this file. The store already switches on `jarvis.say`, `file.changed`, `command.run`, `app.ready`, and `mission.completed`. The new `run` route must emit that same shape.
- `tsconfig.json` no longer maps `@shared/*` to `../shared/*` or includes `../shared/**/*.ts`. `@/*` points at this repo.
- `Dockerfile` copies the root `package.json` and the app in this tree. It does not copy `web/` or `shared`. Do not use it to boot the agents server. A custom sandbox image is a separate `vercel vcr` build, and the sandbox does not run a Dockerfile `CMD`.
