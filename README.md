# The Living City

A responsive city operations dashboard for the CodeChef VIT simulation. The server owns the simulation and the client displays its live state and sends district actions.

## Setup

Install Node.js 18 or newer. No third-party packages are required.

From the repository root, start the simulation in one terminal.

```sh
cd server
npm start
```

In a second terminal, start the dashboard.

```sh
cd client
npm start
```

Open [http://localhost:5173](http://localhost:5173). The API defaults to `http://localhost:4000`. To use a different API address, append an encoded `api` query parameter, for example `http://localhost:5173/?api=http%3A%2F%2Flocalhost%3A4001`. Set the server's `PORT` environment variable to match.

## Features

- Interactive, illustrated isometric map with four selectable districts and a district inspector
- Citywide averages and happiness score, plus color-coded district metrics
- Live polling every two seconds, with a connection-loss banner, retained data and automatic retries
- Bus routes, tree planting and power controls with server feedback and a temporary success highlight
- Active event alerts with elapsed time, district filters and a timestamped, newest-first event log
- Happiness history chart and responsive layouts for smaller screens
- Keyboard-accessible controls and reduced-motion support

Metric levels are green for 0–39, yellow for 40–69 and red for 70–100. Power-off districts are darkened. The server can reject tree planting when power is off.

## Screenshots

### City overview

![City overview with illustrated map and city metrics](docs/screenshots/city-overview.png)

### Districts and activity

![District controls, power-off state, happiness trend and event log](docs/screenshots/district-activity.png)

## Verification

Run the automated checks from `client`.

```sh
npm test
```

The tests cover metric thresholds, elapsed time, map output and the simulation API's actions, errors, event log and history. To exercise connection recovery, stop the server while the dashboard is open and start it again. The starter also supports `npm run start:chaos` in `server` to introduce intermittent HTTP errors.

## Project structure

```text
client/             Dashboard HTML, CSS, JavaScript and tests
server/             Original starter simulation, unchanged
docs/screenshots/   Dashboard screenshots
AI_USE.md           AI assistance disclosure
```

The frontend uses the browser's native APIs and SVG. The simulation server remains unchanged from the [starter repository](https://github.com/CodeChefVIT/living-city-starter).
