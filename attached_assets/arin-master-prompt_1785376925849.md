# ARIN — Master Build Prompt

**Project:** Arin — Android-native control ecosystem for a hybrid mobile autonomous robot
**Role:** You are building a single Android app that is the entire brain/UI of a robot. Termux is ONLY a local inference server. Everything else — wake word, unlock, dashboard, hardware I/O, Arduino comms, workflow orchestration — lives in the app.

---

## 1. Core Concept

Arin is a phone-mounted (but standalone-capable) autonomous robot controller. The phone:
- Listens for a wake word
- Unlocks via face and/or voice recognition
- Shows a minimal robot-interface dashboard
- Takes spoken commands, converts to text, sends to a local (or optional cloud) AI, and either speaks a response or sends a command to the Arduino/robot hardware
- Loops continuously without workflows interfering with each other

The app must run lean: outside of the AI model's own RAM/CPU usage, the app's footprint should stay minimal.

## 2. Core Loop (must always hold)

```
[Idle: wake-word listening]
   -> wake word detected
   -> unlock (face recognition primary, voice/fingerprint optional, dev "skip" button while building)
   -> dashboard shown
   -> user speaks
   -> STT (on-device)
   -> send text to AI server (Termux/llama.cpp, or cloud if explicitly requested + internet available)
   -> AI server returns response
        -> if it's a question/conversation -> TTS speaks the answer
        -> if it's an action/command -> parse intent -> send command to Arduino (via USB) or trigger an in-app action
   -> return to listening state
   -> loop
```

## 3. Phase 1 Scope (build this first)

1. **Wake word engine** — always-on, low-power listener.
2. **Unlock flow** — face recognition (primary) + voice recognition; first-run registration flow with "Add Face" / "Add Voice" buttons living in the dashboard (not a separate onboarding-only screen — must be re-accessible later).
3. **Dashboard (post-unlock home)**
   - System details panel (battery, connectivity, storage, model status)
   - Hardware test screen: torch, mic, speaker, camera, internet, Bluetooth, USB-to-Arduino link, LED, buzzer, motor connection + command test
   - Every testable item shows a status icon: ✅ connected/success/accessible, 🚫 failed/inaccessible (tapping a 🚫 shows the error)
   - Layout: scrollable card/box grid, minimal chrome
4. **Termux AI bridge** — Python-based bridge from the app to Termux's llama.cpp instance (Qwen 2.5 1.5B). Strict request → response contract; Termux does nothing else.

## 4. Full System Architecture

- **App (Android, Kotlin/Java or React Native/Flutter — pick one and stay consistent)**
  - Wake word detection
  - Face recognition + voice recognition (biometric unlock)
  - STT (speech-to-text) and TTS (text-to-speech)
  - Dashboard UI + hardware test suite
  - Settings: offline/online mode toggle, cloud fallback opt-in
  - Location services (whereami)
  - Command router: classifies AI response as "answer" vs "action" and dispatches accordingly
  - USB/serial bridge to Arduino Uno
- **Termux (on-device, headless)**
  - Runs llama.cpp with Qwen 2.5 1.5B
  - Exposes a local request → response endpoint only
  - No orchestration logic — purely inference
- **Arduino Uno (robot hardware)**
  - Motor controller + servo motors
  - Buzzer
  - Receives simple command strings over USB from the app
  - Example: buzz once after robot has moved forward 1 meter
- **Modes**
  - Offline: on-device STT/TTS + local Termux model only
  - Online: same, but can hand off to a cloud model when the user explicitly asks and internet is available

## 5. Feature Set

- **Whoami** — identify/describe the currently recognized user
- **Whereami** — location detection, describe current location
- **Follow me / follow object** — vision-based tracking + motor commands
- **Explain topic** — general knowledge Q&A via the AI server
- **Conversation** — open-ended chat, routed through STT → AI → TTS
- **Movement feedback** — buzzer ping after moving 1 meter forward

## 6. Non-Functional Requirements

- Minimal RAM/CPU footprint outside of the AI model itself
- No workflow (wake word listener, STT, hardware polling, Arduino comms) may block or interfere with another — design for concurrency/isolation (separate services/threads, not one blocking main loop)
- Robust hardware status reporting: every component the robot depends on (mic, camera, speaker, torch, internet, Bluetooth, USB/Arduino link, motors, buzzer, LED) must have a live, testable ✅/🚫 status
- Works standalone (phone off the robot chassis) as well as mounted
- Graceful degradation: if Arduino/USB is disconnected, app still functions for conversation/Q&A; if internet is down, falls back to offline/local mode automatically

## 7. Build Order (suggested)

1. Hardware test dashboard (verifies environment before anything else is trustworthy)
2. Termux + llama.cpp bridge (request/response only, test with hardcoded text input)
3. STT/TTS pipeline
4. Wake word + face/voice unlock
5. Command router (question vs. action classification)
6. Arduino serial command layer + buzzer/motor test commands
7. Feature workflows: whoami, whereami, follow me/object, explain topic, conversation
8. Full loop integration + concurrency hardening
