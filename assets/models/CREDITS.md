# 3D Vehicle Models — Credits & Licenses

The per-class vehicle models rendered by `Vehicle3DView` come from two sources:

## Kenney "Car Kit" 3.1 (sedan, SUV, pickup, van, truck)

https://kenney.nl/assets/car-kit — created and distributed by **Kenney** (www.kenney.nl).

- **License:** Creative Commons Zero (CC0) — public domain.
  https://creativecommons.org/publicdomain/zero/1.0/
- Free for personal, educational, and commercial use. No attribution required
  (crediting "Kenney" or "www.kenney.nl" is appreciated but not a requirement).

## City Bus (bus class)

"Bus" by **Poly by Google** (via poly.pizza, https://poly.pizza/m/4CPpvEmrMoF).

- **License:** Creative Commons Attribution 3.0 (CC-BY 3.0).
  https://creativecommons.org/licenses/by/3.0/
- Downloaded from poly.pizza (model file `kenney/bus.glb` in this repo).
- Attribution: "Bus" model by Poly by Google, CC-BY 3.0, via poly.pizza.

## Class → model mapping

| Vehicle class   | Model file                    | License |
|-----------------|-------------------------------|---------|
| sedan / other   | `kenney/sedan.glb`            | CC0     |
| suv             | `kenney/suv.glb`              | CC0     |
| pickup          | `kenney/truck-flat.glb`       | CC0     |
| van             | `kenney/van.glb`              | CC0     |
| bus             | `kenney/bus.glb`              | CC-BY 3.0 |
| heavy_truck     | `kenney/truck.glb`            | CC0     |
| tractor_trailer | `kenney/truck.glb` (scaled)   | CC0     |

Notes:

- The Kenney models ship separate front/back wheel meshes, which the app spins
  with speed and steers (front wheels yaw with cornering).
- The bus is a single-mesh city bus — body pitch/roll/bounce still apply, but
  its wheels are baked into the body so they don't spin individually.
- The Car Kit has no tractor-trailer model, so that class reuses the truck with
  per-class scale.
