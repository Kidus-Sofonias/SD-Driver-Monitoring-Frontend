# 3D Vehicle Models — Credits & Licenses

The per-class vehicle models rendered by `Vehicle3DView` come from the
**Kenney "Car Kit" 3.1** asset pack (https://kenney.nl/assets/car-kit),
created and distributed by **Kenney** (www.kenney.nl).

- **License:** Creative Commons Zero (CC0) — public domain.
  https://creativecommons.org/publicdomain/zero/1.0/
- Free for personal, educational, and commercial use. No attribution required
  (crediting "Kenney" or "www.kenney.nl" is appreciated but not a requirement).

## Class → model mapping

| Vehicle class   | Model file                    |
|-----------------|-------------------------------|
| sedan / other   | `kenney/sedan.glb`            |
| suv             | `kenney/suv.glb`              |
| pickup          | `kenney/truck-flat.glb`       |
| van             | `kenney/van.glb`              |
| bus             | `kenney/van.glb` (scaled up)  |
| heavy_truck     | `kenney/truck.glb`            |
| tractor_trailer | `kenney/truck.glb` (scaled)   |

Note: the Car Kit has no bus or tractor-trailer model, so those classes reuse
the van / truck models with per-class scale. Each model ships separate wheel
meshes, which the app spins with speed.
