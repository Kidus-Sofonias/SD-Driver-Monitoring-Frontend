# 3D Vehicle Models — Credits & Licenses

Archived attribution record: these model assets have been removed from the
mobile app along with the vehicle simulator. This file is retained to preserve
the models' original credit and license information.

The per-class vehicle models rendered by `Vehicle3DView` come from three sources:

## Realistic Sketchfab models (primary — used for all common classes)

Phase 9 swapped the stylized defaults for realistic per-class models. All are
free-download GLB files with permissive licenses:

| File | Model | Artist / source | License |
|------|-------|-----------------|---------|
| `realistic/generic_sedan.glb` | Generic Sedan Car | MMC Works (Sketchfab) | CC Attribution |
| `realistic/pajero_4wd.glb` | Mitsubishi Pajero 4WD [FREE/GAMEREADY] | Sketchfab | Free / game-ready |
| `realistic/hilux_pickup.glb` | Hilux-like pick-up truck | matisosanimation (Sketchfab) | CC Attribution |
| `realistic/van.glb` | Van | Rabit (Sketchfab) | CC Attribution |
| `realistic/busscar_micruss.glb` | Busscar Micruss bus | Red Fox (Sketchfab) | Free |

Attribution per the CC-BY models is recorded in the Sketchfab pages linked in
`docs/MODEL_DOWNLOADS.md`.

## Sketchfab models (previous generation — kept as fallback/archive)

- `byd_seagull.glb` — BYD Seagull (sedan) — used before Phase 9.
- `land_cruiser.glb` — Toyota Land Cruiser (SUV) — used before Phase 9.
- `osaka_bus.glb` — Osaka city bus — used before Phase 9.
- `tata_signa.glb` — Tata Signa heavy truck — still used for `heavy_truck`.
- `road_hd.glb` — scrolling road surface (treadmill environment).

## Kenney "Car Kit" 3.1 (CC0 — fallback classes)

https://kenney.nl/assets/car-kit — created and distributed by **Kenney** (www.kenney.nl).

- **License:** Creative Commons Zero (CC0) — public domain.
  https://creativecommons.org/publicdomain/zero/1.0/
- Free for personal, educational, and commercial use. No attribution required
  (crediting "Kenney" or "www.kenney.nl" is appreciated but not a requirement).
- The Kenney `truck.glb` is still used for the `tractor_trailer` class.

## Class → model mapping

| Vehicle class   | Model file                          | License      |
|-----------------|-------------------------------------|--------------|
| sedan / other   | `sketchfab/realistic/generic_sedan.glb` | CC-BY    |
| suv             | `sketchfab/realistic/pajero_4wd.glb`    | Free     |
| pickup          | `sketchfab/realistic/hilux_pickup.glb`  | CC-BY    |
| van             | `sketchfab/realistic/van.glb`           | CC-BY    |
| bus             | `sketchfab/realistic/busscar_micruss.glb` | Free    |
| heavy_truck     | `sketchfab/tata_signa.glb`              | Free     |
| tractor_trailer | `kenney/truck.glb` (scaled)             | CC0      |

Notes:

- The realistic models are authored in real-world meters with the length axis
  along Z (sedan, SUV, bus) or X (pickup, van); `preRotateY` normalizes the
  X-axis models to the Z convention before layout.
- Wheel detection: the bus names its wheels (`Tire*_Front/Back`), the others
  use generic `Object_N` names — a geometric fallback (round-in-vertical-plane,
  low, near a corner) detects wheels so they still spin and steer.
- The bus has separate rim + tire meshes, so its wheels spin individually.
