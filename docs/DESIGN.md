# Safety First Web technical design

## Implemented foundation and feature layout

Name route screens in `src/pages/` with PascalCase and a `Page` suffix. Keep route selection in `src/App.tsx` and persistent shells in `src/layouts/`. Use the `@/` alias to import from `src/` across layers. Group product components, styles, validation and tests under `src/features/<feature>/`. Use explicit named exports in each feature?s `index.ts` for cross-folder imports. Import sibling files directly inside the feature. Keep reusable primitives in `src/components/ui/` and shared groups in `src/components/shared/`. Preserve existing URLs and deep-link refresh.

## Planned integration

Use TanStack Router for navigation, Query for server state and Zod where contract validation is needed. Scope queries by account, class or assignment as relevant. Clear protected cached data on logout or revoked access. Use the API for authority and retain Nginx’s SPA fallback.

See the [PRD](PRD.md) for stable requirement IDs, the proposed cross-app workflow and unresolved contracts. Add planned folders with their first implementation.

## Verification

Preserve Vite entry points and route URLs. Verify keyboard use, phone/desktop layout, navigation and loading, empty, denied and failure states when editing dashboard features. See the [README](../README.md) for current commands and the [PRD](PRD.md) for acceptance checks.
