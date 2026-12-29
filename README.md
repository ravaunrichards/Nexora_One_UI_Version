# NEXORA OS

NEXORA OS is an original, browser-based operating environment designed to run independently and integrate with TIKORA.

## Project status

The repository now contains the standalone browser shell, local workspace applications, a shared TIKORA Supabase authentication bridge, and private cloud-synced user preferences. The full NEXORA OS specification remains incomplete; see the completion register for verified gaps.

## Principles

- Original NEXORA branding, code, UI, and assets.
- Windows generations are design and workflow references only; no proprietary Windows binaries or Microsoft branding are redistributed.
- Shared OS shell with edition profiles rather than duplicated codebases.
- Browser capability boundaries are explicit: physical shutdown, unrestricted disk access, kernel drivers, and native antivirus require trusted native integration and are not simulated.
- Standalone sign-in and TIKORA embedding reuse the existing TIKORA Supabase Auth project and publishable client key; no second identity store is created.
- Embedded access tokens are validated by Supabase and kept in memory in NEXORA. The TIKORA refresh token is never passed to the iframe.
- Private edition and appearance preferences use the shared TIKORA profile identity and owner-only RLS; workspace file blobs remain browser-local.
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
- Standalone email/password sign-in and account creation using the existing TIKORA Supabase Auth project.
- TIKORA iframe SSO with exact origin/source validation, Supabase token verification, and no refresh-token transfer.
- Per-user cloud persistence for NEXORA edition and appearance preferences through the RLS-protected `public.nexora_user_settings` table.

## TIKORA integration

TIKORA embeds the deployed NEXORA origin using a trusted iframe bridge. The parent sends the current short-lived Supabase access token and profile fields to the exact NEXORA origin. NEXORA verifies the token against the shared Supabase Auth endpoint and confirms that the token subject matches the supplied user ID. The refresh token is not shared. Standalone NEXORA sign-in uses the same Supabase project, so existing TIKORA credentials work across both entry points.

NEXORA edition and appearance preferences are stored in the shared Supabase database with owner-only RLS. Workspace files, notes and media remain browser-local; cloud file sync and the remaining full OS subsystems are not yet implemented.

## Documentation

See `docs/ARCHITECTURE.md`, `docs/SECURITY-AND-CAPABILITIES.md`, and `docs/COMPLETION-REGISTER.md`.


Production preview: https://nexora-os-mu.vercel.app
