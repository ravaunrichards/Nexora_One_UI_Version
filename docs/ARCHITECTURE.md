# NEXORA OS architecture

## Current implementation

The standalone application is a Vite + React + TypeScript single-page application. The desktop shell owns the desktop surface, open-window state, active-window selection, Start menu, taskbar, quick settings, and notification panel.

Application windows are registered in one typed application catalogue. The initial apps are Explorer, Settings, Notepad, Calculator, Task Manager, and About. The current Explorer is a virtual workspace, not a physical-disk browser. Notes and the selected edition are persisted in browser local storage when permitted.

## Edition model

The edition selector changes a shared shell theme and edition identity. It currently includes NEXORA 11, 10, 8, 7, and Classic. This is only the initial edition-profile mechanism; it does not yet implement every historical Windows generation or every edition-specific subsystem requested in the product specification.

Future edition work should use configuration profiles and capability manifests rather than duplicating the OS core. Keep user files, installed applications, and identity independent of the selected visual edition.

## TIKORA integration

TIKORA now has a NEXORA feature route and navigation entry. It loads the standalone NEXORA production origin inside an iframe through `src/NexoraFeature.tsx`. The bridge uses strict origin and window-source checks with the allowlisted production origins:

- TIKORA: `https://tikora-frontend-v2-tgs5.onrender.com`
- NEXORA: `https://nexora-os-mu.vercel.app`

TIKORA sends only the authenticated user ID and profile display fields to NEXORA. It does not send access or refresh tokens. NEXORA keeps the bridged identity in memory and scopes local workspace notes/folders by TIKORA user ID. A NEXORA sign-out request is routed back to TIKORA's existing local sign-out flow. A separate NEXORA close request returns the user to TIKORA Home without signing out. When TIKORA session state is cleared, its NEXORA feature is removed with the authenticated route.

This is a profile/session-presence bridge, not yet full backend authorization. NEXORA does not currently call TIKORA APIs or Supabase with the user's bearer token, and standalone direct sign-in is not configured. Cloud file sync, server-side user storage, role-based permissions, admin controls, and session revocation across independent browser contexts remain unimplemented. Do not describe those as complete.

The Vercel GitHub integration is not installed, so production releases are created explicitly from exact GitHub commit SHAs. The current production deployment is built from the standalone NEXORA repository. The TIKORA feature route is committed in the TIKORA repository; production use requires the updated NEXORA snapshot to be redeployed and the TIKORA production build to finish successfully.

## Native companion boundary

A normal browser page cannot safely or generally perform physical shutdown/restart, unrestricted disk access, kernel driver installation, OS firewall configuration, or kernel-level antivirus. Those functions require platform-specific privileged software and explicit user consent. The web application must not imitate successful completion of operations it cannot perform.


## Clock and Calendar applications

The Clock app displays the browser device's local time and date, provides a stopwatch, and runs a countdown timer while the NEXORA page remains open. The Calendar app supports month navigation, selecting dates, and creating/deleting personal events. Calendar events are stored in browser local storage under a user-specific key (or a guest key in standalone mode). Neither app currently synchronizes with external calendar providers or a server; the Clock timer is not a background service and may pause when the browser suspends the page.


## Historical edition catalogue

The selector includes 64 original NEXORA profiles across Windows 11, Windows 10, Windows 8/8.1, Windows 7, Vista, XP, Windows 2000, ME, 98, 95, NT and 3.x reference generations. NEXORA applies its own generation-level visual backgrounds and icon treatments while retaining one shared application/window manager. The profile names are reference categories, not Microsoft editions, licensed builds, binary compatibility layers, or replicas of proprietary Windows subsystems. User data and application state remain independent of the selected profile.


## Paint application

NEXORA Paint uses a browser canvas with pointer/touch drawing, adjustable brush color and size, clear, and PNG export. Drawings remain in the active page session until exported; no cloud or persistent project storage is configured.


Clock formatting and countdown-duration validation are isolated in `src/utils/clock.ts` and covered by `tests/clock.test.mjs`. Countdown completion is handled through React effects rather than nested state updates.


## Photos application

Photos reads raster images from the Pictures folder in the existing per-user IndexedDB workspace. It supports importing JPG, JPEG, PNG, GIF, WebP, AVIF and BMP files, image previews, downloads, and moving unwanted images to the existing Recycle Bin. SVG is intentionally excluded from image preview. Object URLs are revoked when the library refreshes or the app unmounts. The library is browser-local and does not upload or synchronize images.


## Media Player application

Media Player scans the current user's existing IndexedDB workspace Music and Videos folders. It imports supported audio (MP3, WAV, OGG, M4A/AAC where the browser supplies a recognized MIME type, WebA and audio WebM) and video (MP4, WebM, OGV) into those folders using the shared 25 MB file-size limit and duplicate-name validation. It offers a playlist, browser-native audio/video controls, download, and move-to-Recycle-Bin. Playback codec support is browser/device dependent. It does not upload, stream from external services, or synchronize media to cloud storage. Object URLs are revoked on refresh and unmount.


## Camera application

Camera uses the browser MediaDevices API after the user explicitly starts it. It supports still-photo capture to the current user's Pictures folder and MediaRecorder video capture to Videos, where the Media Player can access compatible recordings. Camera tracks are stopped when the app unmounts or the user turns the camera off. Browser permissions, secure-context requirements, available devices, recording MIME types, and codec support are controlled by the browser and hardware. Camera content remains in the local IndexedDB workspace; no remote upload is performed.


## Snipping Tool

Snipping Tool uses the browser Screen Capture API (`getDisplayMedia`) after the user explicitly starts capture. It previews the selected display, window, or browser tab and captures a PNG still into the current user's Pictures folder. It does not record system audio or video and does not upload captured content. Browser support, secure-context requirements, permission prompts, and share-picker behavior are controlled by the browser. The share tracks are stopped when the app unmounts, when the user selects Stop sharing, or when the browser reports that sharing ended.


## Voice Recorder

Voice Recorder requests microphone access only after the user selects Start recording. It uses the browser MediaRecorder API with a supported audio MIME type (WebM, OGG or MP4 where available), records without camera input, and saves the resulting file in the current user's Music folder. Media Player can play supported recordings. The existing 25 MB workspace file-size limit applies. Browser permissions, codecs and device support vary; no audio is uploaded or synchronized.
