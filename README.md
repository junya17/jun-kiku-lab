# jun-kiku-lab — 規矩術の実験室

Interactive geometry laboratory for traditional Japanese carpentry (規矩術, *kikujutsu*).

差し金・墨付け・刻みの考え方を、三角関数、座標計算、動く図、自由回転する3Dモデルで学ぶWebアプリです。

## Features

- Trigonometry: angle, rise, run, and the relationship between sine, cosine and tangent.
- Rafters: roof pitch, horizontal span, overhang and reference length.
- Hip rafters and skew hips: plan angles, spatial length and roof geometry.
- Winder stairs: 90° turns with 3, 4 or 6 treads, perpendicular nosing offsets, left/right mirroring, individual board outlines and coordinate CSV export.
- Basic joinery and coordinate rotation.
- Interactive orthographic 3D viewer: orbit, zoom, top/front/oblique presets, keyboard and touch controls.
- Formula explanations and short quizzes.

## Run locally

No external runtime dependencies. From this directory:

```bash
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000 in a browser.

## Tests

Node.js 22 (or any compatible modern Node.js release):

```bash
npm test
```

The test suite checks trigonometry, roof geometry, stair nosing offsets, polygon triangulation, and 3D camera projection.

## Structure

- `dist/index.html` — application shell
- `dist/style.css` — responsive UI
- `dist/geometry.js` — geometry calculations
- `dist/orbit3d.js` — 3D model and orbit camera
- `dist/app.js` — interactive learning interface
- `tests/` — automated calculation tests

## Scope

This is a learning and geometry exploration tool, not a validated CAD/CAM production system. Actual joinery, side-board insertion, riser grooves, construction tolerances, site measurements, code compliance and structural safety require independent verification. The stair 3D view uses illustrative 180 mm risers and 30 mm treads.

This repository is independent of the private hosting configuration.
