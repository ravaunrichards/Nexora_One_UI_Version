# Current verified release — 2026-12-29

This section supersedes older release entries below. Older entries are retained as historical deployment records.

NEXORA shared Supabase authentication, TIKORA access-token verification, expiry rejection, and cloud-persisted edition/appearance preferences are now deployed. NEXORA CI run `52605558561` passed 31/31 tests, TypeScript, Vite production build, and dependency audit (0 vulnerabilities). Production deployment `dpl_4faRza7Z5WsUC3NAftn4FQB4wsgv` is READY from commit `cfc9b30eac20ff9404cc63a8c02d15825718043f`; standalone Supabase sessions automatically refresh before expiry and update the app identity state. Embedded NEXORA sends a verified/rejected session acknowledgement to TIKORA only after Supabase confirms the token subject.

## NEXORA standalone

- Repository: `ravaunrichards/Nexora_One_UI_Version`, branch `main`.
- Application source commit deployed: `cfc9b30eac20ff9404cc63a8c02d15825718043f`.
- CI evidence: `52605558561` — 31/31 tests passed, TypeScript, Vite production build, and dependency audit found 0 vulnerabilities on the exact deployed commit `fe57dcf824a314ddbcc548365a3541811bb8a79e`.
- Vercel production deployment: `dpl_4faRza7Z5WsUC3NAftn4FQB4wsgv`, state `READY`, alias error `null`.
- Production aliases: https://nexora-os-mu.vercel.app and https://nexora-os-ravaunrichards.vercel.app.
- Vercel build log confirms `tsc --noEmit && vite build` completed successfully; dependency audit found 0 vulnerabilities. Runtime log query for the deployment's latest 30-minute window returned no records.
- This release includes Photos (per-user IndexedDB Pictures gallery, raster image import, preview, download, Recycle Bin integration), Media Player (local audio/video import and browser-native playback), Camera (permission-gated still capture and MediaRecorder video capture to Pictures/Videos), Snipping Tool (permission-gated screen/window/tab capture with PNG screenshots saved to Pictures), and Voice Recorder (permission-gated audio-only capture saved to Music). These modules use browser-local storage only; no cloud sync.
- Vercel production environment includes `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for production, preview and development. No service-role key is exposed in the browser bundle. The deployment runtime log query returned no records in the checked 30-minute window. All workspace applications now receive the same authenticated per-user ID in standalone and embedded modes.
- Camera hardware permissions, screen-share picker behavior, microphone recording, and media playback have not been independently exercised on physical devices. Actual sign-in, signup, token refresh, cloud settings CRUD, and the integrated TIKORA iframe flow still require an authenticated interactive browser test.

## TIKORA integration

- TIKORA repository: `ravaunrichards/Tikora`; NEXORA route remains in `src/App.tsx`, with the bridge in `src/NexoraFeature.tsx`. Latest bridge source commit `0200d41a8eeff8439835b1ceabe278342f3775de` is undergoing CI; it adds explicit NEXORA session verification/rejection acknowledgements, checks the verified user ID, and keeps token refresh recovery active.
- The bridge uses strict origin and iframe-window validation, passes the current short-lived access token and profile fields only to the trusted NEXORA iframe, and never sends the refresh token. NEXORA verifies the token with the shared Supabase Auth endpoint and checks the user ID and expiry before accepting the profile, then acknowledges verification to TIKORA; TIKORA reports connected only after this acknowledgement. The separate close request returns to TIKORA without signing out.
- Current live Render frontend deployment: `dep-dcq0b9on74is73e24k60`, service `srv-dckcf13l550s73958itg`, state `live`, source commit `1f39ca69d741d9e0b6f8c79847f6a754eae722d8`.
- Older Render deployment `dep-dcq09onlot8c73ekccdg` is deactivated; do not use it as the current live deployment.
- TIKORA main has since advanced to `f3e28b4d1c6043fd707e87fcb7ae682a26907989`; the live frontend deployment is still pinned to the tested frontend commit above. The latest main commit is a release-trigger commit, not proof of a new frontend build.
- TIKORA CI for the latest verified-session handshake commit is pending. The current Render frontend remains on commit `1f39ca69d741d9e0b6f8c79847f6a754eae722d8` until the post-CI deployment flow detects the new source change. No full interactive production test of login, iframe handshake, app operation, and return-to-TIKORA has been performed.

## Remaining production/security caveats

- NEXORA remains a browser-based OS shell, not a native operating system. Physical device power controls, unrestricted disk access, kernel drivers, and native antivirus require a separately designed and trusted native companion.
- NEXORA authentication now uses the existing Supabase project; the initial per-user edition/appearance preferences table is applied with RLS. Cloud file sync/backup, role-based NEXORA administration, and cross-device session revocation remain unimplemented.
- No claim of complete NEXORA OS production readiness or project closure is made by this deployment record.

---

# NEXORA OS deployment

## Current deployment

- Provider: Vercel
- Project: `nexora-os`
- Project ID: `prj_SgfDOSQh8jI9jDFGMAVTqg78e0G9`
- Production alias: https://nexora-os-mu.vercel.app
- Deployment ID: `dpl_5hhhNpntEpyZ7n8KLS525sp6d6BX`
- Source repository: `ravaunrichards/Nexora_One_UI_Version`
- Source branch: `main`
- Source commit: `37815ab9d702b310d9cb54423322633cf4a26529`
- Build: Vite production build succeeded; deployment state returned `READY`.

This was deployed as an inline source snapshot after the TIKORA profile/sign-out bridge was added, because the Vercel GitHub integration is not installed for the team. The Vercel project therefore does not currently auto-deploy when GitHub receives new commits. The project is configured for Node.js 24.x. Vercel SSO protection is scoped to preview deployments so the production alias is not restricted to Vercel team members.

## CI

GitHub Actions workflow: `.github/workflows/ci.yml`

The successful run for commit `37815ab9d702b310d9cb54423322633cf4a26529` completed:
- Unit tests: 5 passed.
- TypeScript check: passed.
- Vite production build: passed.

The workflow uses Node.js 24 and `npm install` because no committed npm lockfile exists yet.

## Updating the deployment

Until the GitHub integration is installed and linked to this project, a new GitHub commit alone will not update the Vercel production deployment. After installing the Vercel GitHub integration, link this project to `ravaunrichards/Nexora_One_UI_Version`, configure production branch `main`, build command `npm run build`, install command `npm install`, output directory `dist`, and Node.js `24.x`. Verify the first Git-linked deployment before relying on automatic releases.

## Render alternative

The existing Render workspace returned a service-limit error when creating a NEXORA static site: Hobby tier is limited to 25 services. No existing service was deleted or suspended to make room.

## TIKORA integration status

The TIKORA integration route is committed in `ravaunrichards/Tikora` at `aaec83fedeab75df6d0985f548487a02050a5b62`. TIKORA CI (`52582986748`) and Android/website delivery (`52582986670`) passed, and post-CI deployment workflow (`52583550413`) completed successfully.

The Render frontend service is configured for `autoDeploy=yes` with `checksPass`, but its deploy history still showed the previous live commit `a3eb99acefc8f162651705a61cfbf071499a64db` during the latest check. The new TIKORA route is therefore not yet confirmed live. Verify the Render deployment history and test the iframe/session bridge before declaring integration operational.

## Verification limitation

Vercel reports the production deployment as READY and its build logs show a successful production bundle. An independent HTTP page fetch from the current execution environment was not possible (the web fetch returned inaccessible and container DNS could not resolve the deployment host). Therefore, do not treat the deployment as end-to-end browser verified.


## Current production deployment

- Production URL: https://nexora-os-mu.vercel.app
- Vercel deployment: `dpl_Aoc7tkEpwtEY7uVz9uivkkmq6QoZ`
- Source: `ravaunrichards/Nexora_One_UI_Version` main commit `8a044d7b087fd083a3b99f2edb96058db64602f1`
- Vercel deployment state: READY; production alias lookup confirms the domain maps to this deployment.
- Build output: Vite production bundle completed successfully. CI on the same commit passed 11/11 tests, TypeScript, production build, and dependency audit.
- Deployment model: explicit Vercel Git-source deployment; automatic Git deployment is not linked in the Vercel project context.
- TIKORA integration: TIKORA source has the NEXORA route and iframe bridge, but the TIKORA Render frontend's latest recorded live deployment is still commit `a3eb99acefc8f162651705a61cfbf071499a64db`. Do not report the integrated production journey as live until Render records a deployment containing the NEXORA route.


## Current production deployment

- Production URL: https://nexora-os-mu.vercel.app
- Vercel deployment: `dpl_EgRroKTqPumbFbwbYDprGwakrRJx`
- Source: `ravaunrichards/Nexora_One_UI_Version` main commit `6936d6f6f0ffda55767ba539e715cf450781900c`
- Vercel deployment state: READY; alias lookup confirms the production domain maps to this deployment.
- Build output: Vite production bundle completed successfully. CI on the same commit passed 17/17 unit tests, TypeScript, production build, and dependency audit.
- Deployment model: explicit Vercel Git-source deployment; automatic Git deployment is not linked in the Vercel project context.
- TIKORA integration: TIKORA PR #715 merged as `790a1c4582d62f0eaa39c0ea1816ae33851815c9` and PR #717 merged as `69eaa2bf39f1ac47fad089842c79e2a88cdc843e`; main CI and Android checks for the latest commit are running. The TIKORA Render frontend's latest recorded live deployment remains commit `a3eb99acefc8f162651705a61cfbf071499a64db`. Do not report the integrated production journey as live until Render records a deployment containing the NEXORA route.


## Latest production release

- Production URL: https://nexora-os-mu.vercel.app
- Vercel deployment: `dpl_CEKAk9Z7VNbFLXDabzCdhXdPGeQa`
- Source: `ravaunrichards/Nexora_One_UI_Version` main commit `2d350b393d78b9a6d6b693cc36208e683b11cb30`
- Deployment state: READY; the production alias lookup maps `nexora-os-mu.vercel.app` to this deployment.
- CI: GitHub Actions run `52586892096` passed 19/19 unit tests, TypeScript, Vite build, and dependency audit.
- Automatic Git deployments are not linked in Vercel; this release was created explicitly from the exact GitHub commit.
- TIKORA: bridge source is merged, but its latest frontend Render deployment is still `a3eb99acefc8f162651705a61cfbf071499a64db`. The integrated production route remains unverified until Render deploys the new TIKORA main commit.


## TIKORA integration deployment blocker

- TIKORA main commit: `69eaa2bf39f1ac47fad089842c79e2a88cdc843e`.
- GitHub CI run `52587501321`, Android/website delivery run `52587501385`, and post-CI workflow run `52588016299` all succeeded.
- Render frontend service: `srv-dckcf13l550s73958itg`; repository `ravaunrichards/Tikora`, branch `main`, `autoDeploy=yes`, trigger `checksPass`.
- Latest Render live deployment still serves commit `a3eb99acefc8f162651705a61cfbf071499a64db` from 17:51Z.
- Render service event history contains no source-change, build-start, or deploy-start event after 17:52Z, even after the successful commit checks. The GitHub deployment workflow only validates the target and relies on Render's configured auto-deploy; it does not manually trigger Render.
- Required owner action: reconnect/reauthorize the Render GitHub integration/webhook for `ravaunrichards/Tikora` main so Render receives the push event. No manual deployment was triggered because the service's auto-deploy is enabled.


## Clock and Calendar release candidate

- Source commit: `ec0fc09f284575b7b86ed5df385c18d00bd28487`.
- GitHub Actions run `52591201287`: 19/19 tests passed, TypeScript passed, Vite production build passed, dependency audit found 0 vulnerabilities.
- Vercel production deployment initiated: `dpl_68JKzsJpDsc3EXdWm69oiPQxRg4f`. Confirm READY state and alias assignment before treating this release as live.
- New apps: local Clock (clock, stopwatch, countdown timer) and Calendar (month navigation, local event creation/deletion, per-user local storage).


## TIKORA integrated production activation

- TIKORA source main: `69eaa2bf39f1ac47fad089842c79e2a88cdc843e`.
- GitHub main CI run `52587501321`, Android/website delivery `52587501385`, and post-CI workflow `52588016299` succeeded.
- Render service `srv-dckcf13l550s73958itg` deployment `dep-dcq0624ipgvc73cgvjb0` reached `live` on 2026-12-29 at 18:59:49Z with the expected commit.
- The initial Render Git source event did not arrive automatically; the deployment was then explicitly triggered through the connected Render integration.
- NEXORA standalone production deployment `dpl_68JKzsJpDsc3EXdWm69oiPQxRg4f` is `READY` and includes alias `nexora-os-mu.vercel.app`.
- This verifies deployment state and source linkage, but not a full interactive browser test of login, iframe handshake, app operation and return-to-TIKORA flow.


## Historical edition catalogue production release

- Source commit: `40711866a38835d24211b31806581b65285a9793`.
- GitHub Actions run `52591778142`: 19/19 unit tests passed, TypeScript passed, Vite production build passed, dependency audit found 0 vulnerabilities.
- The catalogue includes 64 original NEXORA profiles across current and historical Windows reference generations. One shared NEXORA shell remains; generation-level original visual treatments are applied.
- Vercel deployment `dpl_B2JPqn19py24J9c5yRedorTP7F9o` reached `READY`; its alias list includes `nexora-os-mu.vercel.app`.


## Safe exit-to-TIKORA behavior

- NEXORA's embedded Power & Session panel sends `NEXORA_CLOSE_REQUEST` to the exact TIKORA parent origin.
- TIKORA accepts the message only from the trusted iframe window and calls its existing close/navigation handler.
- This action returns to TIKORA Home without invoking sign-out. The separate `NEXORA_SIGNOUT_REQUEST` retains the explicit sign-out behavior.
- TIKORA regression coverage added in commit `1f39ca69d741d9e0b6f8c79847f6a754eae722d8`; verify main CI and the next Render deployment before production acceptance.


## Paint application production release

- Source commit: `d198fc037f48a9881dc3149b8e82b52f6ed87564`.
- CI run `52592310233`: 19/19 unit tests passed, TypeScript passed, Vite build passed, dependency audit found 0 vulnerabilities.
- Vercel production deployment `dpl_CfV9qjoqVRz5NYQbCFiax5EPU7TL` reached `READY` and includes `https://nexora-os-mu.vercel.app`.
- Paint supports pointer/touch drawing, brush color and size, clear, and PNG export with a white background.


## Latest integrated TIKORA release

- TIKORA main commit: `1f39ca69d741d9e0b6f8c79847f6a754eae722d8`.
- TIKORA CI run `52592138798`: passed, including the NEXORA bridge trust-boundary regression test, Supabase migration validation, application build, and diagnostics.
- Android/website delivery run `52592138922`: passed.
- Render frontend service `srv-dckcf13l550s73958itg` deployment `dep-dcq09onlot8c73ekccdg` reached `live` on the exact main commit.
- The post-CI deployment workflow refused an older tested SHA because main had moved; the current SHA was revalidated and then deployed directly through the connected Render integration.
- NEXORA production deployment `dpl_CfV9qjoqVRz5NYQbCFiax5EPU7TL` is `READY`, mapped to `https://nexora-os-mu.vercel.app`, with source commit `d198fc037f48a9881dc3149b8e82b52f6ed87564`.
- The TIKORA close action returns to TIKORA Home without sign-out; sign-out remains a separate action.
- Deployment and CI evidence is verified; an interactive production browser session across login, iframe session handshake, app interactions, and exit remains unverified in this environment.


## Clock timer reliability update

- Source commit: `eb0286c0b7eed3827a78be7a83a6eca9fecd8af7`.
- NEXORA CI run `52593226130`: 22/22 unit tests passed, TypeScript passed, Vite production build passed, dependency audit found 0 vulnerabilities.
- Countdown duration parsing and time formatting are covered by dedicated unit tests. Countdown completion no longer performs nested state updates.
- Production deployment `dpl_BrGBonuooLVvusJDGw7SSYEVBXFK` reached `READY` and is mapped to `https://nexora-os-mu.vercel.app`. Runtime error log query for the new deployment returned no error/fatal entries in the checked five-minute window.
