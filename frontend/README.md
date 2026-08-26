# frontend

React (Vite) build of the "UNPOL Policy Assistant" mockup, translated from
the Claude Design project "Chatbot UI mockups"
(`UN Policy Assistant.dc.html`) and its Modernist design tokens.

This is a standalone UI: it runs entirely on its own with the same canned
demo answers the design mockup uses (`src/answers.js`) and does not depend
on `gui.py` / `retrieval.py` / any other file in this repo. Those keep
running exactly as before via `streamlit run gui.py` — this is a second,
independent front end, not a replacement.

## Run

```bash
cd frontend
npm install
npm run dev
```

Opens at `http://localhost:5173`.

## Wiring to a real backend later

`src/api.js` already calls `POST /api/chat` (proxied to `http://localhost:8000`
by `vite.config.js`) and falls back to the canned answer whenever that call
fails — which is always, today, since no backend exists yet. To go live:

1. Stand up a backend (e.g. FastAPI) that imports `retrieval.py` directly
   (via `sys.path`, the same pattern `backend-api/app/main.py` uses for
   `policy_bot/graph.py`) and exposes `POST /api/chat`.
2. Point it at port 8000, or update the proxy target in `vite.config.js`.

No component in `src/` needs to change for that — only `api.js`.

## Structure

- `src/theme.css` — design tokens + component classes (buttons, tags,
  inputs, tables, nav, segmented controls, etc.), ported verbatim from the
  mockup's `styles.css`.
- `src/answers.js` — the canned Q&A data from the mockup's script block.
- `src/api.js` — the (currently mocked) call site for a real backend.
- `src/components/` — `Nav`, `Footer`, and one component per screen:
  `HomeScreen`, `GateScreen`, `ChatScreen`, `DashboardScreen`,
  `UnrelatedScreen`, `SettingsScreen`.
- `src/App.jsx` — screen state (home / gate / chat / dashboard / unrelated /
  settings) and the chat/password logic, ported from the mockup's
  `data-dc-script` `Component` class.

## Notes on fidelity to the mockup

The mockup exposed three cosmetic layout variants per screen (home:
split-panels vs. numbered rows; chat: thread-sidebar vs. source-rail;
dashboard: metric-grid vs. ruled-report) as a design-tool feature for
comparing options. This build implements each screen's default variant
only (split panels / thread sidebar / metric grid) since that's what a
real deployment would ship — not a switchable setting.
