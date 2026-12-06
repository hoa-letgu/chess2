# Current state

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

