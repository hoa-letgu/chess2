# Implementation and verification

## Code Mapping
src/App.tsx delegates homepage rendering to src/components/game-lobby.tsx. src/components/game-card.tsx contains independent launch/favorite controls. src/lobby.css provides a single homepage system. index.html supplies Vietnamese metadata; public/fonts and public/lobby contain local assets. DESIGN.md is the reusable design contract.

## Phases
Inspect existing app and screenshot; establish design read/tokens; generate concept and chess art; implement React shell/cards/search; compare browser captures and refine; verify destinations and responsive states.

## Verification Targets
Playwright CLI against local Vite source with a dedicated in-memory API. Widths 1440,1024,820,768,390,320. Search/category/favorites persistence, 13 mode dialogs, direct bot entry, online login entry, phone wallet and admin entry, keyboard skip link, reduced motion, image loading, maintenance and API failure. QA artifacts: ../../../../qa/home-redesign/. Vite bundling and focused ESLint checked separately from pre-existing project-wide TypeScript errors.

## Preservation Boundaries
Existing /admin and #admin routes, game titles and IDs, mode labels, catalog maintenance, promotions, auth/payment/wallet APIs, all game engines and online synchronization. Favorites are browser-local and not represented as account data. Search/filter query parameters preserve unrelated parameters.

## Fidelity and Tradeoffs
The mockup guides overall palette, hierarchy and composition; actual game art and Vietnamese copy come from the project. Actual captures are the shipped reference, not a promise of exact mockup reproduction. No new brand name or canonical production domain was invented.

