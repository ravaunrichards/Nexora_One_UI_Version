# NEXORA OS

NEXORA OS is an original, browser-based operating environment designed to run independently and integrate with TIKORA.

## Project status

This repository was empty when implementation began. This initial commit establishes the standalone application foundation. It is **not** a claim that the full NEXORA OS specification is complete or production-ready.

## Principles

- Original NEXORA branding, code, UI, and assets.
- Windows generations are design and workflow references only; no proprietary Windows binaries or Microsoft branding are redistributed.
- Shared OS shell with edition profiles rather than duplicated codebases.
- Browser capability boundaries are explicit: physical shutdown, unrestricted disk access, kernel drivers, and native antivirus require trusted native integration and are not simulated.
- Standalone operation is independent; TIKORA integration must reuse TIKORA identity and services when configured.
- Existing TIKORA applications and services must not be rebuilt or modified unnecessarily.

## Development

Requires Node.js 24 or later.

```bash
npm install
npm run dev
npm run typecheck
npm run build
npm test
```

## Current foundation

- Desktop shell with draggable/resizable application windows, multi-desktop switching, and keyboard shortcuts.
- Start menu, taskbar, quick settings, notification panel.
- Edition profile selector with 64 original NEXORA historical-generation and edition profiles using a shared application shell.
- Clock application with local time, stopwatch and countdown timer.
- Calendar application with month navigation and per-user local event reminders.
- Paint application with pointer/touch drawing and PNG export.
- Photos application with a per-user image library, raster-image import, preview, download, and Recycle Bin integration.
- Media Player with local audio/video import, playlist, browser-native playback, download, and Recycle Bin integration.
- Camera with permission-gated photo capture and video recording saved to the local Pictures and Videos folders.
- Snipping Tool with permission-gated screen/window/tab capture and PNG screenshots saved to Pictures.
- Voice Recorder with permission-gated microphone recording saved to the local Music folder.
- IndexedDB-backed browser workspace with folders, file upload/drop, download, rename, and delete.
- Browser-safe storage model with explicit capability and size-limit notices.
- Responsive layout and keyboard-accessible controls.

## Planned integration

The TIKORA integration must be completed against the existing TIKORA application architecture and verified using its current authentication, profile, permissions, and deployment systems. Do not embed a production URL until the standalone service has been deployed and verified.

## Documentation

See `docs/ARCHITECTURE.md`, `docs/SECURITY-AND-CAPABILITIES.md`, and `docs/COMPLETION-REGISTER.md`.


Production preview: https://nexora-os-mu.vercel.app
