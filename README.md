# Differential Planetary Gearbox Calculator

A premium, high-aesthetic web application for designing and visualizing **Differential Planetary Gearboxes** (split-ring compound epicyclic systems).

## Features
- **Brute-force Combinator**: Finds 100+ valid tooth combinations based on target ratios and module constraints.
- **Dynamic 2D Visualization**: Real-time SVG rendering of the gear mesh (Sun, Planets, and dual Rings).
- **Interactive Animation**: Watch the gears rotate in sync with mechanical kinematics.
- **CAD Export**: One-click copying of gear parameters (z-counts, modules, ratios) for downstream design.

## Technical Kinematics
The simulation uses exact planetary gear formulas:
- **Input**: Sun 1 (`zs1`)
- **Fixed**: Ring 1 (`zr1`)
- **Output**: Ring 2 (`zr2`)
- **Gear Ratio Formula**:
  `gr = 1 / ((1 - (zr1 * zp2) / (zr2 * zp1)) / (1 + (zr1 / zs1)))`

## How to Run Locally
1. Clone the repository.
2. Run `npm start` (requires Node.js) to view at `http://localhost:8080`.

## License
ISC
