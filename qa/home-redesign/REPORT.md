# Board Arena homepage verification — 2026-12-01

Implemented in the existing React/Vite project; this report concerns the homepage and its entry actions, not a new audit of every game engine or payment provider.

## Results

- Playwright CLI against current Vite source and a dedicated API on an in-memory SQLite database: **51/51 interaction/layout checks passed**. See [results.json](results.json) and [check-home.js](check-home.js).
- Browser-only network fixtures for maintenance, API errors and promotions, plus the final responsive matrix: **14/14 checks passed**. See [state-results.json](state-results.json). These fixtures did not modify the real administrator database.
- Six viewport widths: 1440, 1024, 820, 768, 390, 320px. No horizontal page overflow. Main navigation, filters, favorites and account actions have 44px minimum heights. Compact navigation controls retain accessible names. Search has a visible 2px focus outline.
- All 13 games retain their bot/online mode dialog entry actions. Direct practice opens the existing game without another homepage mode dialog. Online, mobile account/wallet and administrator login entries work.
- Accent-insensitive search, category results, empty results, favorite persistence, empty favorites, loading/error/maintenance and banner visibility checked. Favorites are browser-local.
- No application runtime exceptions or broken images in the tested homepage. Guest `/api/arena/me` requests return expected 401 responses; simulated outage tests intentionally return 503.
- Focused ESLint passed for App.tsx, game-lobby.tsx and game-card.tsx.
- Vite production bundling passed. It retains the project's existing warning about a JavaScript chunk exceeding 500KB.
- Project-wide TypeScript check remains blocked by **255 existing errors** in game files; no errors refer to App.tsx, game-lobby.tsx or game-card.tsx. See [typescript.log](typescript.log). Therefore the full `npm run build` command is not reported as passing.

## Design evidence

Before: [desktop](before-desktop.png).
After: [desktop](home-1440.png), [phone](home-390.png), [tablet](home-768.png), [full desktop](home-desktop-full.png), [full phone](home-mobile-full.png).

Design system: [DESIGN.md](../../ui_chess/DESIGN.md).
Image2Code package: [manifest](../../ui_chess/docs/image2code/20261201-home/manifest.json). The original Python package auditor could not run because Python is not installed. Files, manifest paths, image references and single-H1 document structure were checked with Node; [pack-check.json](pack-check.json). This is not represented as an original Python audit pass.

## Taste Skill gate limitation

The generic marketing-page gate did **not** pass. Its first run reported 36 findings; see [initial log](taste-gate.log). Real contrast issues in two small labels and search focus were subsequently fixed. The [last gate attempt](taste-gate-final.log) reused its cached first result for the dev-server URL, so it is not a fresh final measurement. Actual focus and responsive checks ran again through Playwright. Open gate findings are not suppressed or represented as passes.

Remaining categories concern the skill's full-screen marketing template: exactly one section per screen, its required `.wrap`/page shell, no sidebar offsets, no repeated catalog cards, no partial final card row, one marketing moment, equal H2 sizes, only two button treatments, marketing headline/action patterns and static hash-link checking. Board Arena is an app lobby with 13 selectable games and an existing SPA admin hash route. Uniform searchable cards, compact navigation and immediate library access are intentional product choices. The real admin hash destination was verified through browser navigation. Existing banner titles/descriptions are retained instead of applying the skill's no-caption rule to user-managed content. No marketing-only gate waiver was fabricated.

## Limits

Screenshots use Windows Edge emulation, not physical iOS/Android devices. Existing game rules, multiplayer state synchronization, account permissions and real payment processing were not modified or newly certified by this homepage redesign. No deployment or external publishing was performed. Production canonical/social absolute URLs await the real public domain.
