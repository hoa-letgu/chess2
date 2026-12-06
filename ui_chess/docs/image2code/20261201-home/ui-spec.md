# Existing UI specification

## Sources
src/App.tsx, src/lobby.css, src/components/game-card.tsx, src/features/arena/Promotions.tsx. No canonical homepage design document existed.

## Current Conventions
Dark teal surfaces, gold accents, Segoe UI, Lucide icons, Radix dialog. An 80px numbered rail and image-led game tiles. Numerous CSS overrides make newer tiles span the entire grid. Account and wallet live in ArenaHub; game mode choice is a dialog. Maintenance visibility comes from useGameCatalog; promotions come from the API.

## Style Policy
Intentionally refresh homepage styling at the user's request: green-black and bone, Sora/Figtree, uniform cards and descriptive navigation. Retain the Board Arena brand name, admin deep link and all game destination components.

## Adjustment Level
Level 3, homepage only. No new UI framework or backend model.

