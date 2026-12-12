# Shaunequa Be Good

An **Administrative-Action** browser game blending *Overcooked*-style chaotic time management, *Papers, Please* document auditing, and *Darkest Dungeon*'s psychological stress system in a healthcare admissions office.

## Play

- **Live (GitHub Pages):** https://costinvint.github.io/shaunequa-be-good/
- **Offline / Local:** Clone or download the repo and double-click `index.html` in any modern browser — no build step or server required.

## Core Gameplay Loop

1. **Print & Restock (`🖨️ Printer` / `📦 Supply Closet`):** Collect incoming patient referrals (consumes Paper & Toner), restock when low, and diagnose/repair breakdowns (*Murphy's Law*).
2. **Verify & Book (`💻 Shaunequa's Desk`):** Cross-reference Patient Files, Insurance Cards, and the Daily Rulebook (*Document Verification*), answer ringing callers (*Hold, Please*), and fit bookings onto the weekly grid (*Schedule Tetris*).
3. **Photo & Census (`🩺 Clinical` / `🖥️ Census Server`):** Snap smiling patient ID photos (*ID Photo Shoot*) to finalize admissions, and catch room mismatches (*Data Integrity Check*) for bonus cash and stress relief.
4. **Keep Your Cool (`☕ Break Room`):** Manage Shaunequa's 0–200 stress meter. Crossing **100** triggers a **Resolve Test** (Affliction vs. Virtue); hitting **200** triggers a Heart Attack.
5. **MLTSS Boss Gauntlet & Weekly Progression:** Survive Weeks 1–4 (*The Basics*, *The Renovation*, *The Fire Drill*, *The Inspection* with a patrolling JCAHO Inspector) and spend earnings in the between-shift **Upgrade Store**.

## Controls

- **Move / Interact:** Click any station (auto-detours around obstacles) or use `WASD` / Arrow keys + `Space` or `E`
- **Pause:** `P` or `Esc`
- **Mini-Games:** Mouse click, drag-and-drop (Calendar), number keys `0–9` (Phone IVR), and `Space` (Photo Shoot / Printer Repair)

## Project Structure

- `index.html` — Game shell, HUD, and native `<dialog>` modals
- `styles.css` — Cutesy-Corporate-Gothic UI theme and sanity/alarm overlays
- `js/audio.js` — Procedural Web Audio API adaptive soundtrack and SFX
- `js/data.js` — Weekly level configs, Upgrade Store catalog, and procedural case/puzzle generators
- `js/minigames.js` — All 6 mini-games and the 3-stage MLTSS Gauntlet
- `js/game.js` — Core office simulation, 2.5D Canvas renderer, pathfinding, hazards, and Resolve Test engine
- `Game Concept_ Shaunequa Be Good.pdf` — Original game design document
