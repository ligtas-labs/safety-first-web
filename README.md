<div align="center">

# Safety First Web

[![React 19](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 7](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest tests](https://img.shields.io/badge/Vitest-tests-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![pnpm 10.25](https://img.shields.io/badge/pnpm-10.25-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)

</div>

[About](#about) · [Local development](#local-development) · [Configuration](#configuration) · [Testing](#testing) · [Repository layout](#repository-layout) · [Deployment](#deployment) · [Contributing](#contributing)

## About

Safety First Web is the teacher-facing web app for the Safety First construction safety learning platform. The current foundation serves a starter page at `/`. Classroom, assignment and progress workflows are planned.

| Area | Stack |
| --- | --- |
| UI and build | React 19, TypeScript 7, Vite 8 |
| Routing, server state and validation | TanStack Router, TanStack Query and Zod are installed for future features |
| Formatting and quality | Biome, Vitest, React Testing Library, jsdom, Husky and Commitlint |
| Container serving | Nginx with SPA fallback |

## Local development

Install [Node.js 24](https://nodejs.org/) and [Git](https://git-scm.com/). Install pnpm with `npm install --global pnpm@10.25.0`.

```sh
git clone https://github.com/ligtas-labs/safety-first-web.git
cd safety-first-web
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints. Use `pnpm build` then `pnpm preview` to inspect the production build locally. Use `pnpm format` for intentional formatting changes.

## Configuration

The starter runs with no environment file and makes no API requests.

| Setting | Where to set it | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `.env.local` for local Vite development or Docker build argument | Public API origin for the planned typed API client. The image passes this value to Vite at build time. |

Vite exposes `VITE_*` values to the browser. Keep secrets and connection strings on the server. When connecting the client, check that API CORS allows the exact web origin.

## Testing

Use **test-driven development** for new behavior and regressions. Start with one failing test, write the smallest fix, then refactor with the suite green. Colocate tests with the feature and verify accessible UI behavior through React Testing Library. See [the contributor workflow](CONTRIBUTING.md#test-driven-development).

```sh
pnpm test                    # run once
pnpm test:watch              # rerun during development
pnpm test src/App.test.tsx   # run one test file
pnpm lint
pnpm typecheck
pnpm build
```

The smoke test verifies the starter's visible counter interaction without a backend. Use a browser for keyboard controls, responsive layout and direct-link checks when relevant. Biome skips Markdown. If a Windows checkout produces CRLF diagnostics, verify formatting in an LF checkout matching CI.

## Repository layout

| Path | Purpose |
| --- | --- |
| `index.html`, `src/main.tsx` | Vite entry and React mount |
| `src/App.tsx`, `src/App.test.tsx` | Route selection and app-level interaction tests |
| `src/pages/`, `src/layouts/`, `src/features/` | Route screens, persistent shells and product features |
| `src/contexts/` | Auth context and signed-in dashboard query provider |
| `src/components/ui/`, `src/components/shared/` | Reusable primitives, branding and loading |
| `src/index.css`, `src/assets/`, `public/` | Global styles, imported assets and static files |
| `Dockerfile`, `nginx.conf`, `.github/workflows/image.yml` | Build checks and SPA serving |
| `docs/` | Product requirements and technical design |

Use kebab-case filenames ending in `-page.tsx` for route screens in `src/pages/`. Keep route selection in `src/App.tsx` and persistent shells in `src/layouts/`. Use the `@/` alias to import from `src/` across layers. Group product components, styles, validation and tests under `src/features/<feature>/`. Use explicit named exports in each feature?s `index.ts` for cross-folder imports. Import sibling files directly inside the feature. Keep reusable primitives in `src/components/ui/` and shared groups in `src/components/shared/`. Preserve existing URLs and deep-link refresh. [React + Vite folder structure guide](https://sandeshrathnayake.medium.com/mastering-modern-react-vite-folder-structure-a-production-ready-guide-for-scalable-applications-9ad8e233f8b9)

## Class invite links

Teachers can open Class Access and copy an invite link or use Share on supported devices. The share message includes the class name. Anyone with the link can read its code, so send it to the intended group. Replace the join code to invalidate old links.

Students can open `/classes/join?code=DEMO3401` in the web app. Sign-in resumes the invite in the same browser tab. Opening a link never submits a request. Use a synthetic class to check the editable code, Cancel, Request access, and the expired-code error.

The production build creates `dist/class-invite.html` for Nginx to serve at the exact join path. Set the HTTPS build argument `PUBLIC_WEB_ORIGIN` (CI variable `STAGING_WEB_URL` for staging) for the public preview image. It defaults to the production site. Render `docs/class-invite-preview.html` at 1200 × 630 to refresh `public/class-invite.jpg`. Verify the deployed invitation returns HTML with the Open Graph tags before JavaScript runs, and the absolute image URL returns a JPEG. Check the actual shared link in Messenger after deployment.

## Deployment

```sh
docker build -t safety-first-web:local .
docker run --rm -p 8080:8080 safety-first-web:local
```

Open `http://localhost:8080`. The image build runs lint, type checking, tests and the production build. Web and API images run behind Caddy on the Ubuntu VPS. Coordinate deployments using the [API deployment runbook](https://github.com/ligtas-labs/safety-first-api/blob/development/docs/deployment.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the Linear issue workflow, testing expectations and PR checklist. For agent-assisted work, use [AGENTS.md](AGENTS.md) and the [optional skills instructions](CONTRIBUTING.md#optional-agent-skills).

## Project links

[Web](https://github.com/ligtas-labs/safety-first-web) · [API](https://github.com/ligtas-labs/safety-first-api) · [Mobile](https://github.com/ligtas-labs/safety-first-mobile) · [Linear handbook](https://linear.app/ligtas-labs/document/developer-handbook-web-caa3c910b5ba)

[Product requirements](docs/PRD.md) · [Technical design](docs/DESIGN.md) · [Contributing](CONTRIBUTING.md) · [Agent instructions](AGENTS.md)

## Authentication

Set `VITE_NEON_AUTH_URL` to the public Neon Auth base URL for the same branch as the API. Set `VITE_API_BASE_URL` to the API origin. Local builds read these variables at build time. Container builds take the same values through the `PUBLIC_NEON_ENDPOINT` and `VITE_API_BASE_URL` build arguments.

### Android App Links

For deployments that serve the Android callback, mount the environment's approved Digital Asset Links statement read-only at `/usr/share/nginx/html/.well-known/assetlinks.json`, or serve the statement at the same URL from the HTTPS reverse proxy. Use the installed app's package name and SHA-256 app-signing certificate fingerprint. After deploying, verify that `https://<callback-host>/.well-known/assetlinks.json` returns HTTP 200 and the expected JSON without a redirect. The stock web image returns 404 until the deployment supplies the statement.

### GitHub Actions configuration

In the web repository, open **Settings ? Secrets and variables ? Actions ? Variables** and set:

| Repository variable | Value |
| --- | --- |
| `STAGING_API_URL` | Public HTTPS origin of the development API |
| `STAGING_NEON_AUTH_URL` | Public Neon Auth base URL for the development API?s Neon branch |
| `PRODUCTION_NEON_AUTH_URL` | Public Neon Auth base URL for the production API?s Neon branch |
| `IMAGE_PLATFORM` | VPS architecture. The workflow defaults to `linux/amd64`. Use `linux/arm64` for ARM64. |
| `DEPLOY_DEVELOPMENT` | Set to `true` to deploy web automatically after a successful image build on `development`. |

For automatic development delivery, open **Settings ? Environments ? development**. Set the environment variable `VPS_HOST` and add environment secrets `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`. The workflow connects as `deploy` and invokes `/opt/safety-first/release.sh`. Keep the SSH key in GitHub secrets and use the host key verified through the VPS provider console.

The production API origin is set in the web image workflow. GitHub variable changes take effect in a fresh build because Vite embeds those values in the image. Rerun the relevant branch?s Container workflow after changing a build variable, then verify the new image digest. Development deploys automatically when enabled. Production uses the API repository?s release workflow with the tested web and API image digests.

Use the Neon branch email verification code during student signup. Organization selection follows verification. Teachers must be provisioned operationally before creating an organization or accepting an email invitation. API authorization controls which account, classes, and directory entries appear.
