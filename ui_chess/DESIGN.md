# Board Arena — Webgame lobby

Gaming portal for Vietnamese players. The primary action is choosing a game, then choosing bot or online play.

## Direction

Green-black and bone: canvas `#161c1a`, surface `#1f2725`, text `#e3e2da`, accent `#9fc7b8`. This Taste Skill palette echoes green chess squares and makes the existing colourful game art prominent. Use a darker navigation surface `#111714`, muted text `#aab7b0`, and hairlines `#34423b`.

References: [Taste Skill](https://github.com/Leonxlnx/taste-skill), [PlayStation DESIGN.md in Awesome Design](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/playstation/DESIGN.md), [Web Design Guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines), [Image2Code](https://github.com/Octo-o-o-o/Image2Code). These inform hierarchy and spacing; no brand assets or proprietary fonts are copied.

## Typography and spacing

Self-host Sora for display and Figtree for body, including Vietnamese. Body 16px/1.6, captions 13px/1.5, nav 14px/500, card titles 22px/600, section headings 32px/500. Hero 56px/1.12 desktop, 36px/1.18 phone. Spacing: 4, 8, 12, 16, 24, 32, 48. Controls at least 44px; radii 8, 12, 20px.

## Layout

Desktop: 220px navigation sidebar; workspace max-width 1480px with equal 36px gutters. Compact account header; featured game art on the first view; immediate access to the game library. Uniform four-column game tiles at wide widths, three at laptop, two at tablet, one on narrow phones. No full-screen marketing sections: this is a working game lobby with 13 choices, so browsing takes priority over Taste's marketing-page screen-height recipe.

Below 1100px the sidebar becomes a compact navigation rail. Below 700px use a normal top brand row and wrapping navigation links, with no fixed bottom bar obscuring content. Hero art is cropped separately on phones, text stays readable on a solid surface. No horizontal page overflow at 320px or greater.

## Components and behavior

- Hero: real existing chess artwork, live text, two working actions. No carousel, fabricated counts, reviews or online-player metrics.
- Library: search (accent-insensitive Vietnamese), category filters, result count, clear-filter action and distinct loading/error/maintenance states. Filters are reflected in the URL.
- Cards: one family, 16:10 artwork, short genre label, title, bot/online availability. Never stretch individual games across the entire grid.
- Sidebar: library, online room entry, practice filter; favourite games stored locally per browser. No account-level synchronisation claim.
- Keep administrator-controlled game visibility and promotional banners. Maintenance applies to featured and quick-start actions too.
- Preserve existing account, wallet, payment, admin, bot and online-room entry behavior.

## Access and motion

Semantic links/buttons, visible labels, keyboard focus, skip link and status announcements. Decorative images have empty alt, explicit dimensions and lazy loading below the fold. Hero artwork has high fetch priority. Linked cards lift 2px; images zoom 1.025; press feedback and a short entrance use transform/opacity. Disable decorative animation for reduced motion. Modal traps focus using existing Radix components and contains overscroll.

## Verification

Playwright CLI: 1440, 1024, 768, 390 and 320px; search/filter/favourites, empty results, all game mode dialogs, bot entry, online entry, admin entry, keyboard focus, broken images, maintenance/error states and console diagnostics. Vite bundle plus focused lint; pre-existing project-wide TypeScript failures reported separately.
