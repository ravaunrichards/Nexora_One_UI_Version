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

The successful run for commit `38099fdd3944f859cc7d02737f508c25cbd9b7a1` completed:
- Unit tests: 5 passed.
- TypeScript check: passed.
- Vite production build: passed.

The workflow uses Node.js 24 and `npm install` because no committed npm lockfile exists yet.

## Updating the deployment

Until the GitHub integration is installed and linked to this project, a new GitHub commit alone will not update the Vercel production deployment. After installing the Vercel GitHub integration, link this project to `ravaunrichards/Nexora_One_UI_Version`, configure production branch `main`, build command `npm run build`, install command `npm install`, output directory `dist`, and Node.js `24.x`. Verify the first Git-linked deployment before relying on automatic releases.

## Render alternative

The existing Render workspace returned a service-limit error when creating a NEXORA static site: Hobby tier is limited to 25 services. No existing service was deleted or suspended to make room.

## Verification limitation

Vercel reports the production deployment as READY and its build logs show a successful production bundle. An independent HTTP page fetch from the current execution environment was not possible (the web fetch returned inaccessible and container DNS could not resolve the deployment host). Therefore, do not treat the deployment as end-to-end browser verified.
