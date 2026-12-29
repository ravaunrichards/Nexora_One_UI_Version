# Security and browser capability boundaries

## Implemented safeguards

- The calculator uses a constrained arithmetic parser; it does not evaluate arbitrary JavaScript.
- The current workspace stores only notes and edition preference in browser local storage.
- Storage access is guarded because private browsing and browser policies can deny it.
- No service-role keys, API credentials, or privileged tokens are included.
- No physical device, driver, antivirus, or network configuration changes are attempted.

## Browser limitations

A browser-only application cannot promise unrestricted filesystem access, physical power controls, kernel-level device management, native antivirus, or full operating-system firewall control. Access to user-selected files and directories must use browser-supported APIs and explicit user permission. Device access must be feature-detected and permission-gated.

## Future security requirements

Before production integration, implement and verify:
- TIKORA SSO using the existing approved authentication flow.
- Server-side authorization for user data and administration.
- Secure persistence and backup with documented retention and recovery.
- CSP and security headers in the hosting layer.
- Dependency and vulnerability scanning.
- File type/size validation and safe file handling.
- Audit logging for privileged operations.
- Explicit permission prompts for browser device APIs.
- A native companion threat model and signed update mechanism if privileged OS capabilities are ever added.

Do not present a UI toggle as proof that a physical system setting has changed.

## Workspace file storage

- User-selected files are stored in a browser IndexedDB database scoped to the active TIKORA user ID; standalone sessions use a separate guest database. This prevents one browser profile's signed-in users from sharing the same NEXORA file namespace.
- The Explorer limits individual files to 25 MB and rejects path separators, control characters, empty names, and names longer than 120 characters.
- Files are not uploaded to a server or synchronized between browsers. Clearing browser site data can remove this workspace; users should keep independent copies of important files.
- File upload requires an explicit user selection or drag-and-drop action. No background disk scanning or unrestricted directory access is attempted.

## Explorer operations

- Copy and move operations are confined to the current browser workspace and enforce destination-name uniqueness and folder-cycle prevention.
- Delete moves an item to the per-user Recycle Bin; permanent deletion is explicit and confirmation-gated in the Explorer UI.
- Restore returns an item to its original folder when that folder still exists and no same-name conflict exists.
- The workspace is not a replacement for device filesystem access or cloud backup. Browser site-data removal can delete stored workspace content.


## Photos safety

The Photos app accepts a fixed allowlist of raster image MIME types and extensions. SVG is excluded to avoid rendering active vector documents as images. Imported images use the existing workspace file-size and filename validation; delete actions move files to the Recycle Bin rather than permanently erasing them. Photos previews use object URLs that are revoked when replaced or when the app unmounts.


## Media Player safety and scope

Media Player accepts only an allowlist of audio/video MIME types or recognized filename extensions when MIME metadata is absent. An explicit unrecognized MIME type is rejected rather than trusting the extension. Files are saved through the shared workspace validator (25 MB maximum, safe names, no same-folder duplicate names). Removal moves the file to Recycle Bin. Browser-native playback is sandboxed by the browser; this app does not execute imported files. No media is uploaded to a server.


## Camera privacy

Camera does not request access on app launch. The user must select Start camera, which triggers the browser permission prompt when needed. The UI exposes camera-on status and a Turn off camera action; tracks are stopped on unmount. Audio capture is disabled. Captured stills and video recordings are stored in the active user's local workspace through the existing file-size and filename validation. No camera stream or media is sent to a server.


## Screen capture privacy

Screen capture is never requested automatically. The user must select Start screen capture and choose a source in the browser-controlled share picker. Audio is disabled; only a still PNG screenshot is saved locally to Pictures. The user can stop sharing from the app or the browser's own sharing indicator. No screenshot or stream is sent to a server.


## Microphone privacy

Voice Recorder does not request microphone access on launch. Recording begins only after explicit user action and the browser permission prompt. It captures audio only, saves the recording to the local per-user Music folder through the shared workspace validation, and stops the microphone tracks when the recording ends or the app unmounts. No audio is transmitted to a server.
