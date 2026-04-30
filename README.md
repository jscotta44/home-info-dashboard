# Wall Dashboard (MVP)

A lightweight, static web dashboard for a wall-mounted iPad (Safari-compatible, low CPU usage, dark ambient design).

## What It Includes

- Main dashboard screen with:
  - Large clock
  - Date
  - Compact weather panel
  - Right-side placeholder/info panel
  - Compact Mississippi Powerball and Mega Millions jackpot strip
- Full-screen Weather detail page
- Full-screen Sailing on the Rez detail page
- Full-screen Lottery detail page with cash value and estimated take-home
- Secondary `Night Clock` screen
- Modular module and screen architecture
- Touch-first page navigation:
  - Swipe between enabled pages
  - Tap Weather or Sailing cards to open detail pages
  - Tap the clock or detail page `Pages` control to open the page menu
  - Use subtle page indicators for direct switching
- Optional timed screen rotation
- Scaffold for time-window screen rules
- Safe weather fallback behavior

## Project Structure

- `/index.html` app shell and root containers
- `/styles/reset.css` base reset
- `/styles/theme.css` design tokens and colors
- `/styles/layout.css` screen layout rules
- `/styles/modules.css` module and nav styling
- `/scripts/config.js` app configuration
- `/scripts/app.js` bootstrap, registry wiring, nav setup
- `/scripts/screen-manager.js` screen registration/switch lifecycle
- `/scripts/scheduler.js` rotation and time-rule scaffold
- `/scripts/utils/time.js` timer and time-window helpers
- `/scripts/utils/format.js` display formatting helpers
- `/scripts/services/weather-service.js` weather provider abstraction + mock default
- `/netlify/functions/lottery-jackpots.mjs` live Mississippi Lottery jackpot parser endpoint
- `/scripts/modules/*.js` reusable dashboard modules
- `/scripts/screens/*.js` screen composition definitions

## Run Locally

Use any static file server, then open in Safari:

```bash
cd /Volumes/External_1/Active-Projects/home_info
python3 -m http.server 8080
```

Then visit:

- `http://localhost:8080`

## Configuration

Edit `/scripts/config.js` to control:

- Clock mode (`12h` or `24h`), seconds visibility
- Date format style
- Weather enabled/provider/location/refresh interval
- Lottery enabled/source URLs/refresh interval/tax estimate defaults
- Placeholder panel title and lines
- Enabled pages, page order, and default screen
- Page indicator visibility
- Rotation enabled + interval
- Scheduled screen rule scaffold

## Weather Provider Swap

Current default provider is `mock` (`config.weather.provider = "mock"`).

To use live weather, switch to `open-meteo` and set coordinates in `config.weather.location`:

- Provider logic lives in `/scripts/services/weather-service.js`
- The weather module (`/scripts/modules/weather.js`) consumes normalized data and remains provider-agnostic
- Any fetch failure returns a safe state and shows `Weather unavailable` without breaking layout

## Lottery Jackpots

Live Powerball and Mega Millions data is fetched through the Netlify function at
`/.netlify/functions/lottery-jackpots`. Static local serving without Netlify will
show the safe unavailable state for lottery data.

The Lottery detail page estimates take-home from each game's cash value using
the configured 2026 single-filer federal brackets and Mississippi's 2026 state
rate. It is an estimate only, not tax advice.

## Screens and Modules

- Screens are declared in `/scripts/screens/` and composed from module instances.
- Modules are in `/scripts/modules/` and expose a lightweight `render/start/stop` lifecycle.
- Add new screens by creating a new screen file and registering it in `/scripts/app.js`.
- `config.screens.enabled` controls the available page order for swipes, indicators, and the page menu.
