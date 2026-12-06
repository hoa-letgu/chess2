const fs = require('node:fs');
const path = require('node:path');
const pack = path.resolve('ui_chess/docs/image2code/20261201-home');
const write = (name, value) => fs.writeFileSync(path.join(pack, name), value + '\n');
write('00-brief.md', `# Board Arena homepage redesign

## Design Read
Gaming lobby for Vietnamese board-game players, with a restrained green-black club identity, constrained by the existing React/Vite app and bot/online entry flows.

## Goals
Make game discovery, mode choice and account access clear on desktop and phones. Keep the real 13-game catalog and administrator maintenance controls.

## Constraints
No API, wallet, game rules or payment changes. Existing Board Arena name, game titles and admin route stay. Existing cover art is reused; one generated chess image is new. No invented online counts, rankings or revenue.

## Adjustment Level
Level 3: refactor the homepage layout while preserving the product model and existing destinations.

## Visual Dials
Layout variance 5/10; motion intensity 3/10; visual density 6/10. This is an app lobby, so catalog access takes precedence over a full-screen marketing presentation.
`);
write('ui-spec.md', `# Existing UI specification

## Sources
src/App.tsx, src/lobby.css, src/components/game-card.tsx, src/features/arena/Promotions.tsx. No canonical homepage design document existed.

## Current Conventions
Dark teal surfaces, gold accents, Segoe UI, Lucide icons, Radix dialog. An 80px numbered rail and image-led game tiles. Numerous CSS overrides make newer tiles span the entire grid. Account and wallet live in ArenaHub; game mode choice is a dialog. Maintenance visibility comes from useGameCatalog; promotions come from the API.

## Style Policy
Intentionally refresh homepage styling at the user's request: green-black and bone, Sora/Figtree, uniform cards and descriptive navigation. Retain the Board Arena brand name, admin deep link and all game destination components.

## Adjustment Level
Level 3, homepage only. No new UI framework or backend model.
`);
write('01-current-state.md', `# Current state

## Inputs
input/before-desktop.png: Windows Edge headless, 1440×1000, isolated local API with an in-memory SQLite database. No production account or payment actions.

## Repository Findings
React 19, Vite 7, TypeScript, Tailwind 4 and Lucide. App.tsx controls SPA states. Homepage CSS is global and contains repeated overrides. Promotions and maintenance are dynamic. Bot and online use the same homepage game selection.

## UI Problems
1. Newer cards occupy entire rows and create an unusually long catalog.
2. Number-only navigation does not communicate destinations.
3. No search, category filters or local favorites.
4. Small text, inconsistent visual hierarchy, generic page title and incorrect document language.
5. Phone account access needs an explicit reachable control.
`);
write('02-design-system.md', `# Design system

## Color Tokens
Canvas #161c1a; sidebar #111714; surface #1f2725; primary ink #e3e2da; muted ink #aab7b0; accent #9fc7b8; border #34423b.

## Typography
Self-host Sora (display) and Figtree (body), both with Vietnamese support and font-display swap. Body 16px/1.6. Hero 56px desktop, 36px phone; card titles 22px; section title 28px. Small navigation metadata is secondary to readable main labels.

## Components
220px sidebar; 80px compact rail below 1100px; top navigation below 700px. Equal 36px workspace gutters, 28px tablet, 18px phone. Card grid 4/3/2/1 columns. Radii 8/12/20px. Controls at least 44px. Shared 46px hero action pair. Native labelled search, pressed category buttons, independent heart button and game launch button. Existing Radix mode dialog restyled with focus and overscroll containment. Empty/error/maintenance states include a clear next step when useful.

## Motion
0.55s one-time hero entrance; 2px card lift; 1.025 image zoom; press feedback. Reduced motion disables decorative transitions. No autoplay carousel or fabricated statistics.
`);
write('03-screen-specs.md', `# Screen specifications

## Screen Inventory
Homepage /: default desktop 1440×1000, laptop 1024×1000, tablet 820/768×844, phone 390/320×844. Target: images/10-home-concept.png. Actual captures: implementation-screenshots/.

## Regions
Sidebar navigation, account header, featured chess artwork with live copy/actions, concise benefits, optional API promotions, searchable library, play invitation and footer.

## States
Loading: library status. Error: explanatory message and reload. All games unavailable: maintenance message and disabled game quick starts. Search/category empty: clear filters. Favorites empty: explain local-browser storage. Dialog: bot and online options, existing game-specific labels retained. Favorite buttons are independent of game launch.

## Responsive Behavior
Desktop four equal cards; compact rail and 3/2 cards at laptop/tablet. Phone top navigation, reachable account button, artwork above copy and full-width search. One card per row below 480px. No fixed bottom controls. Browser zoom stays available.
`);
write('04-image-prompts.md', `# Image generation

## Prompt Log
Mode: built-in image_gen, not API/CLI. Two new bitmap outputs.

### Home concept
Use case: ui-mockup. Asset type: desktop webgame home screen design target, 1440x1000 landscape. Create a polished implementable Vietnamese board game portal named BOARD ARENA. Style policy: intentional homepage redesign level 3, preserve game/account/mode workflows. Layout variance 5, motion 3, density 6. Exact palette: canvas #161c1a, nav #111714, surface #1f2725, text #e3e2da, muted #aab7b0, mint accent #9fc7b8. Sora display and Figtree body. 220px left sidebar with small crown mark BOARD ARENA, links 'Thư viện game', 'Sảnh online', 'Luyện cùng bot', 'Yêu thích', bottom admin. Main workspace equal 36px gutters. Thin header says 'Sảnh game' on left, 'Tài khoản & ví xu' right. Hero 420px tall: dark green solid text left, cinematic ivory and black chess pieces on moss-green chessboard on right; title 'Thế giới cờ. Trong tầm tay.' short description and two clear buttons 'Chọn trò chơi' and 'Vào sảnh online'. Below hero short inline benefits rather than metric cards. Next section 'Thư viện trò chơi', search field 'Tìm trò chơi…', filter pills 'Tất cả', 'Chiến thuật', 'Dân gian', 'Giải trí'. Four equal art-forward cards first row: Cờ vua, Cờ tướng, Cờ caro, Cờ vây with beautiful 3D board game key art, English small subtitles, title, bot and online indicators. Crisp proper UI typography, precise grid, professional game launch platform, generous spacing but efficient catalog. 8/12/20px radii, no purple, no fake stats, no promotional price or leaderboard, no device mockup, no floating ornaments. This is visual design guidance; all buttons will be real HTML.

### Production hero
Use case: product-mockup. Asset type: production hero key art for a premium Vietnamese online board game portal, landscape 1536x1024. Cinematic macro photography / elegant realistic 3D render of a tall ivory white chess king and a polished charcoal black knight on a sage green and cream chessboard. White king slightly left of black knight, both occupy right 65 percent of frame. Small ivory pawn left foreground, distant pieces gently defocused. Real Staunton shapes, readable complete silhouettes. Dark forest green background with soft bokeh, tasteful warm late afternoon rim lighting, tactile ceramic and polished wood materials, sophisticated and welcoming. Main palette deep green #1f2725, sage #9fc7b8, ivory #e3e2da, charcoal. Left 30 percent naturally dark quiet green negative space. Subject stays within frame with comfortable margins, no cropping tops of king or horse. No text, no letters, no logo, no gold decorations, no neon, no purple, no UI. The scene should feel like a premium chess club, not a fantasy war.

Original generated files remain in the host image library. Concept copied into this pack; production artwork encoded as public/lobby/chess-club.jpg, approximately 157KB. Images are visual guidance and artwork; the UI itself is live React.
`);
write('05-review-log.md', `# Review log

## Round 1
Reviewed generated target and first browser rendering. Product fit 8, architecture 8, hierarchy 8, precision 7, typography 7, contrast 8, components 8, states 7, accessibility 7, implementation 8 (subjective design review, not measured benchmark). Found hero height expanding to the image intrinsic dimensions, missing font assets and phone account header obscured by navigation. Fixed image containment, installed local fonts with OFL licenses and raised the phone account header above its own navigation surface.

## Round 2
Reviewed desktop and phone captures. Kept equal cards and real existing game covers instead of the target's invented cover imagery. Removed gold-heavy hero in favor of neutral chess key art. Raised mobile account target to 44px. Practice navigation now directly launches the existing bot entry. No claim of pixel-for-pixel reproduction. Detailed verification results are stored in the QA report.

## Decisions
Use Taste's dealt green-black-bone palette and Sora/Figtree pairing. Awesome Design's PlayStation reference informs art-first game tiles and consistent geometry, without copying branding. Image2Code informs the concept-to-React comparison. Web Design Guidelines inform semantic controls, focus, dimensions, labels and reduced motion. Playwright CLI is the user-requested verification tool.

## Visual Quality Preflight
This is a game-selection app, so the catalog remains within easy reach instead of full-screen marketing chapters. Optional admin promotions retain their real titles and descriptions. No marketing moments, external stand-in photographs, fabricated user counts, paid feature claims or redesigned game rules. The concept is one desktop target; responsive layouts are specified and checked in real browser captures instead of additional generated phone mockups. A separate token bitmap is omitted because the written DESIGN.md is the implementation source.
`);
write('06-implementation-plan.md', `# Implementation and verification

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
`);
write('handoff-prompt.md', `# Board Arena handoff

Maintain the implemented homepage in ui_chess using DESIGN.md and this pack's design-model.yaml. Preserve React, existing routes, game IDs, admin visibility, promotions, auth/wallet/payment and bot/online flows. Use the actual screenshots in implementation-screenshots as responsive references. Run local Vite against an isolated test API; use Playwright CLI at 1440/1024/820/768/390/320. Verify keyboard, search, categories, favorites and all mode-dialog destinations after changes. Do not introduce fabricated statistics or promise pixel-perfect reproduction of the generated concept. Keep the generated artwork and fonts local with their licenses.
`);
write('design-model.yaml', `project: Board Arena
mode: redesign
platform: web
design_read:
  surface_type: game lobby
  audience: Vietnamese board-game players
  visual_language: green-black and bone club
style_policy:
  preserve_existing: false
  requested_change: professional homepage redesign with preserved game workflows
adjustment_level:
  level: 3
  rationale: homepage layout refactor
visual_dials:
  layout_variance: 5
  motion_intensity: 3
  visual_density: 6
source_provenance:
  screenshots: [input/before-desktop.png]
  source_files: [src/App.tsx, src/lobby.css, src/components/game-card.tsx]
  external_references: [Taste Skill, Awesome Design PlayStation, Web Design Guidelines, Image2Code]
visual_direction:
  summary: Art-first game selection with consistent cards and immediate play actions
tokens:
  colors: {canvas: '#161c1a', sidebar: '#111714', surface: '#1f2725', ink: '#e3e2da', muted: '#aab7b0', accent: '#9fc7b8', border: '#34423b'}
  typography: {display: Sora, body: Figtree, base: 16px, card: 22px, phone_hero: 36px}
  spacing: [4, 8, 12, 16, 24, 32, 48]
  radii: [8px, 12px, 20px]
  motion: {entrance: 550ms, lift: 2px, zoom: 1.025}
components:
  navigation:
    source: new
    evidence: user request for homepage redesign
    rationale: meaningful destinations replace numbered game rail
  game_card:
    source: derived
    evidence: src/components/game-card.tsx
    rationale: preserve game art and launch, unify geometry, add independent favorite action
  mode_dialog:
    source: observed
    evidence: src/App.tsx
    rationale: retain game-specific mode destinations and semantics
iconography:
  implementation_kit: lucide-react
  evidence: existing package and source imports
  limitations: no PlayStation marks or proprietary icon assets copied
hero_or_stage:
  applies: true
  subject: generated ivory king and charcoal knight
  background: deep green
  constraints: live React text and actions, no screenshot as UI
screens:
  - name: Homepage
    route: /
    final_image: images/10-home-concept.png
    states: [default, loading, error, maintenance, filtered, favorites, empty]
    regions: [navigation, account, hero, benefits, promotions, library, footer]
implementation_constraints:
  - Preserve existing API and all game rules
  - Preserve maintenance filtering and promotions
  - Local favorites only
  - Accessible 44px controls and reduced motion
  - No horizontal page overflow at 320px
`);
const shots = [1440,1024,820,768,390,320].map(w => `implementation-screenshots/home-${w}.png`);
write('manifest.json', JSON.stringify({ project:'Board Arena',mode:'redesign',created_at:'2026-12-01T19:00:00+07:00',platform:'web',status:'implemented',design_model:'design-model.yaml',viewport_targets:['desktop-1440x1000','laptop-1024x1000','tablet-820x844','tablet-768x844','phone-390x844','phone-320x844'],source_context:{repo:'../../..',input_images:[],current_screenshots:['input/before-desktop.png'],implementation_screenshots:shots},final_images:[{path:'images/10-home-concept.png',screen:'Homepage',viewport:'desktop concept',purpose:'Visual direction',source_prompt:'04-image-prompts.md#home-concept'}],review_rounds:[{round:1,result:'hero sizing and phone layering fixes'},{round:2,result:'neutral art, target sizes and browser verification'}],implementation:{target_repo:'../../..',handoff_prompt:'handoff-prompt.md'}},null,2));
