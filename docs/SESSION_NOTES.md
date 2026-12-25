# Session notes

- **Branch:** `devmade/vite-security-upgrade` — Vite 6 (CVE-2026-140097) + Svelte 5 runes migration. No PR yet: a reviewer checks the HEAD SHA first.
- **Verify:** `pnpm build` before `pnpm test` (the precache tests skip without `build/`), and `PLAYWRIGHT_USE_SYSTEM_CHROME=1 pnpm test:e2e` for the browser suite.
