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
