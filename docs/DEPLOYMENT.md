# NEXORA OS — production handover
Last verified: 2026-12-29

## NEXORA standalone production

- Repository: `ravaunrichards/Nexora_One_UI_Version`, branch `main`.
- Deployed application source commit: `cfc9b30eac20ff9404cc63a8c02d15825718043f`.
- Full CI run: `52605558561` — 31/31 tests passed, TypeScript passed, Vite production build passed, dependency audit reported 0 vulnerabilities.
- Latest documentation/regression run: `52606756230` — 31/31 tests passed, TypeScript and Vite production build passed on the latest docs commit `6e4839d292c9b2f3e1f38875e7a09e2e65954e89`.
- Vercel deployment: `dpl_4faRza7Z5WsUC3NAftn4FQB4wsgv`, state `READY`, alias error `null`.
- Production URL: https://nexora-os-mu.vercel.app
- Additional aliases: https://nexora-os-ravaunrichards.vercel.app and https://nexora-os-git-main-ravaunrichards.vercel.app
- Runtime log query for the deployment's checked 30-minute window returned no records.
- Vercel GitHub integration is not installed for this project; production deployments are created explicitly from exact, CI-tested commit SHAs.

### Environment

Vercel has the following browser-safe variables configured for production, preview and development:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Only the Supabase publishable key is included in the browser bundle. No service-role key or secret key is configured in the frontend.

## Shared TIKORA Supabase database

- Existing project: `wqakxkumflxptmhwktoz`.
- NEXORA does not create a second account system or Supabase project.
- Canonical TIKORA migration: `supabase/migrations/239_Nexora_User_Settings.sql`.
- Migration manifest sequence: `239`; applied database version: `20261229195847`.
- Table: `public.nexora_user_settings`, keyed to `public.profiles(id)`.
- The existing `auth.users` trigger `on_auth_user_created_tikora` creates the profile row used by this foreign key.
- RLS is enabled with owner-only SELECT, INSERT, UPDATE and DELETE policies.
- SQL privilege checks confirmed anon has no SELECT/INSERT/UPDATE/DELETE privileges; authenticated has the required CRUD grants.
- The table currently has zero rows; real-user settings CRUD has not yet been exercised in an interactive browser.
- TIKORA CI run `52605633086` completed 105/105 build steps successfully, including the local Supabase migration application and migration/security validation.

## TIKORA integrated production

- Repository: `ravaunrichards/Tikora`, branch `main`.
- Deployed bridge source commit: `0200d41a8eeff8439835b1ceabe278342f3775de`.
- TIKORA CI run: `52605633086` — 105/105 build steps passed; responsive UI browser smoke passed; automated test groups reported 334, 6 and 42 passes with zero failures.
- Android/website delivery run: `52605633098`, success.
- Post-CI production workflow: `52606248920`, success; it confirmed the current main SHA and detected runtime changes.
- Render service: `srv-dckcf13l550s73958itg`.
- Render deployment: `dep-dcq1dno8v5cc73fjhb60`, state `live`, exact source commit `0200d41a8eeff8439835b1ceabe278342f3775de`.
- Service URL: https://tikora-frontend-v2-tgs5.onrender.com
- Render did not start an automatic deployment after the successful post-CI check despite its `checksPass` auto-deploy setting. A cache-cleared deployment was therefore triggered after CI passed and verified live.

### SSO protocol

1. TIKORA sends the current short-lived Supabase access token and profile fields to the exact trusted NEXORA origin.
2. TIKORA never sends its refresh token to the iframe.
3. NEXORA rejects missing or expired tokens, calls Supabase `/auth/v1/user`, and verifies the returned subject matches the supplied profile ID.
4. NEXORA replies with `NEXORA_SESSION_VERIFIED` or `NEXORA_SESSION_REJECTED`.
5. TIKORA reports the iframe as connected only after receiving the verified acknowledgement from the exact trusted iframe window.
6. TIKORA remains responsible for refreshing its session and sends the updated access token when its session changes.
7. NEXORA close returns to TIKORA Home without signing out; the separate sign-out action retains its sign-out behavior.

## Security findings

- Supabase Security Advisor reported zero critical findings.
- Four project-wide warnings remain: public-executable SECURITY DEFINER functions, signed-in-user-executable SECURITY DEFINER functions, leaked-password protection disabled, and an extension installed in the public schema. None names the NEXORA settings table.
- The broader TIKORA warnings were not changed because altering existing RPC grants or global Auth policy without mapping their consumers could break established TIKORA features.
- NEXORA's new settings table has owner-only RLS and no anon privileges.
- Dependency audit for NEXORA reports zero vulnerabilities.

## Known limitations and owner verification

The source, CI, database migration, Vercel deployment and Render deployment are verified. A complete interactive production journey has **not** been independently tested because this session has no originating connected browser context. Do not interpret a READY/LIVE deployment or clean runtime-log query as proof that real-user authentication and device permissions were exercised.

Owner verification still required:

- Sign in to standalone NEXORA using an existing TIKORA email/password account; test sign-out and session refresh. Standalone direct login currently supports email/password; OAuth-only accounts should open NEXORA through the integrated TIKORA session until standalone OAuth redirects are implemented.
- Open NEXORA from the TIKORA menu and confirm the two-way verified SSO status, app access, return-to-TIKORA behavior and separate sign-out behavior.
- Test camera, microphone, screen capture and media playback on supported browsers and real devices.

NEXORA edition and appearance preferences sync to Supabase. Workspace files, Notes, Calendar events, Paint exports, Photos, Media Player assets, Camera captures, Snipping Tool screenshots and Voice Recorder files remain browser-local; cloud file sync/backup is not implemented.

The full NEXORA OS specification is not closed. Major outstanding modules include the full Office suite, Mail Harbor, independent browser, Store, Defender, Device Manager, full Settings/Control Panel, role-based NEXORA administration, cloud file storage/backup, complete historical-edition behavior, and the future native companion. Browser-only NEXORA cannot provide kernel drivers, unrestricted physical disk access, real device shutdown or kernel-level antivirus.

**Project status: deployed foundation with shared authentication and preferences; full project closure not achieved.**
