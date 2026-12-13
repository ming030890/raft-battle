# Tiny Raft Battle

A vertical-screen (`9:16`) physics-based raft construction and kawaii auto-battle game inspired by 《激突要塞》.

Build a `5 × 4` wooden battle raft within a `700g` budget, place your free **Captain's Cabin** (`300 HP`), mount **Side/Rear Rails** and a prow **Battering Ram**, assemble cute miniature soldiers (**Swordsman**, **Shield Bearer**, **Archer**, **Knight**, **Bomber**, **Cannon**), and watch deterministic `60Hz` ocean collisions, boarding rushes, recoil knockbacks, and overboard splashes unfold automatically.

## Features

- **Deterministic 60Hz continuous physics**: Approach → Collision → Contact (Boarding) → Retreat cycle; soldierless rafts keep colliding; timeout awards victory to higher remaining Cabin HP.
- **Tactical construction**: `700g` budget, freely placeable mandatory Captain's Cabin, destructible Barricades, breakable Side/Rear Rails that catch knocked-back soldiers & Cannon recoil, and a prow Battering Ram (max 1) that amplifies collision shock without blocking boarding.
- **8 Rival Rafts + Friend Duels**: Compact `TR1-` build codes and direct duel URLs (`#c=TR1-...`), plus multi-raft local persistence (`My Rafts`).
- **Portrait-first kawaii art & WebAudio SFX**: Custom Canvas chibi sprites, wooden rafts, splashes, explosions, and zero floating damage numbers.

## Development & Tests

```bash
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # TypeScript strict check
npm test           # Run Node physics & engine unit tests
npm run balance    # Run headless round-robin balance & symmetry suite
npm run benchmark  # Run parameter-free meta, Nash, ablation & exploit benchmark
npm run replay -- <code|url|stage> <stage|all> [--events] [--every 2] [--at 12,18]
npm run build      # Build standalone single-file bundle in dist/
npm run test:e2e   # Run Playwright portrait E2E tests
```
