# Arin Robot Controller

A phone-mounted autonomous robot controller app. The phone listens for a wake word, unlocks via face and voice recognition, shows a minimal robot-interface dashboard, takes spoken commands, routes them through a local AI (Termux/llama.cpp), and either speaks a response or sends a command to an Arduino over USB.

## Run & Operate

- `pnpm --filter @workspace/mobile run dev` — start the Expo dev server
- `pnpm --filter @workspace/api-server run dev` — start the API server (port configured via artifact)
- `pnpm run typecheck` — full typecheck across all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo SDK 54, React Native 0.81, Expo Router 6
- State: React Context (ArinContext) + AsyncStorage
- UI: Inter font, dark-first techy theme (navy + cyan)
- AI bridge: HTTP fetch to Termux/llama.cpp (`/completion` endpoint)
- Hardware: expo-camera, expo-av, expo-battery, expo-network, expo-device, expo-speech

## Where things live

- `artifacts/mobile/` — Expo app
  - `app/lock.tsx` — wake word idle screen with pulse animation
  - `app/unlock.tsx` — face + voice biometric unlock
  - `app/dashboard.tsx` — main post-unlock hub
  - `app/hardware.tsx` — hardware diagnostics grid (11 components)
  - `app/chat.tsx` — AI conversation with STT/TTS
  - `app/settings.tsx` — mode, Termux URL, biometrics, data
  - `context/ArinContext.tsx` — global state (lock, hardware status, settings, conversation)
  - `services/termux.ts` — Termux/llama.cpp HTTP bridge (request→response only)
  - `services/hardwareTests.ts` — per-component diagnostic functions
  - `constants/colors.ts` — dark techy design tokens (navy + cyan + orange)
  - `components/HardwareItem.tsx` — animated hardware status card
  - `components/ChatMessage.tsx` — chat bubble
  - `components/PulseRing.tsx` — animated concentric ring (wake word UI)

## Architecture decisions

- **Frontend-only first build**: all state in AsyncStorage/React Context; no DB or server-side routes.
- **Termux bridge contract**: strictly request→response. The bridge only handles `/completion`, `/arduino`, and `/health`. No orchestration logic in Termux.
- **Dark-first theme**: light/dark tokens are identical — the app is always dark (robot HUD aesthetic).
- **Wake word**: simulated in Phase 1 with a dev button. Real wake word requires a native module (not Expo Go compatible).
- **Face/voice recognition**: simulated with delay in Phase 1 — real ML matching requires Termux bridge endpoints or a native module.
- **Hardware tests**: run as isolated async functions in `services/hardwareTests.ts`. Each test is independently callable so the "Run All" sequence can run them in order.

## Product

- **Lock screen**: always-on idle with pulsing cyan ring + clock. Tap or say wake word to activate.
- **Unlock**: face scan (camera preview + scan line animation) or voice (mic recording). "Add Face/Voice" buttons always accessible from dashboard settings.
- **Dashboard**: system stats (battery, network, AI model, identities), quick-access cards, hardware summary, last conversation preview.
- **Hardware test suite**: 11 components (mic, speaker, camera, torch, internet, bluetooth, USB/Arduino, battery, LED, buzzer, motors) — each shows ✅/🚫 with tappable error detail.
- **Chat**: inverted FlatList conversation, mic button for STT, offline fallback intent routing, action badge for robot commands.
- **Settings**: offline/online mode, cloud fallback toggle, Termux URL + connection test, biometric enrollment, conversation clear.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- expo-speech ships with a temp directory that Metro sometimes fails to watch after package reinstall. Fix: `rm -rf node_modules/.pnpm/expo-speech*/node_modules/expo-speech_tmp_*` then restart.
- All package versions must match Expo SDK 54 expectations (run `expo doctor` or check Metro warning on startup for mismatches).
- `useAnimatedStyle` must never be called inside `.map()` — always extract animated list items into separate components (see `HardwareItem.tsx`, `ChatMessage.tsx`).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `expo` skill for Expo-specific patterns and pitfalls
