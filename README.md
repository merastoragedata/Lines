# Lines: 400 kV Karjat

Static site on GitHub Pages. No build step: every push to `main` goes live.

- **Line desk** (`#/`): pick a line, see its route, its LMSD sections and who to call. `#/line/girawali` opens a line.
- **Contacts** (`#/contacts`): LMSD contacts by line or person, with editing.
- **Weather** (`#/weather`): next 24 hours on each line and 16 days for each substation.
- **Substations** (`#/substations`): positions, with CSV and KML downloads.
- **Grid diagram** (`grid.html`): 400 kV side and 220 kV side as bus-bar sheets for the Karjat network (`#karjat`) or the
  main corridors of Maharashtra (`#maharashtra`). Add `/jeur` and so on to open on one substation.
- **Network & Outage** (`network.html`): load shift when lines or ICTs trip.

Old links (`#/lmsd`, `#/statewide`, `#/maintenance`, `#/teams`, `#/coordinates`) still work.

## Files

| File | What it holds |
|---|---|
| `data.js` | Substations, routes, the maintenance register, starting contacts, `CONTACTS_API` |
| `geo.js` | Distances and points along the drawn route |
| `contacts.js`, `code.gs` | Saving contacts in the browser, and in the shared Google Sheet |
| `weather.js` | Open-Meteo forecast and the watch levels (our own choice, not MSETCL limits) |
| `desk.js`, `pages.js`, `lines.css` | The pages |
| `grid-data.js` | The Grid diagram: substations, lines, stations on one circuit, LILOs and sources |
| `grid-bars.js` | Where each bus bar and circuit of the Karjat network is drawn, in the style of the Karjat Grid Connectivity sheets |
| `grid.js`, `grid.css` | Drawing both views |
| `shell.js` | Menu, top bar, day/dark, animations and search, used by every page |
| `assets/vendor` | Leaflet 1.9.4 and jsPDF 2.5.1 |

After changing a script or style, change the `?v=` in `index.html`, `grid.html` and `network.html` so browsers fetch the new file.

## Let contact edits reach everyone

Without this step, edits stay in the browser where they were made.

1. At script.google.com make a new project and paste in `code.gs`.
2. Project Settings > Script properties: add `EDIT_PIN` with a PIN of 6 or more characters. Never write the PIN in this repo, it is public.
3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
4. Copy the address ending in `/exec` into `CONTACTS_API` in `data.js` and push.

Anyone can read the list. Only people with the PIN can change it. Each save keeps the previous list in the "History" tab.

## Line routes

- Routes on the map are approximate: drawn from line lengths and a few known points.
- Register lengths to correct: Shirsuphal (19.84 km, but the straight line is 23.5 km), Lonikand II (equals the straight
  line beyond the tee) and Bhose / Belwandi (40.7 km, but the drawn route is 66 km).
- Teams on Karjat - Girawali were matched to its three sections by their order in the register.

## Network & Outage page (`network.html`)

Trip one or more lines/ICTs and see how loading shifts around 400 kV Karjat.

- `network-model.js`: network data and DC load-flow engine. Every line carries `src`
  (`both`, `diagram`, `map`, `sldc`, `sheet`, `equiv`) saying where the connection came from.
- `network.js`, `network.css`: the page. No libraries, no build step.
- `shell.js`: side menu, phone tab bar, top bar, day/dark switch, animation switch and search for every page.
- `assets/css/app.css` and `v3.css` are copied from the Karjat Energy Audit portal, so both look the same.
  Day view is the default. To restyle, change those files there and copy them again; page-only rules are in
  `lines.css` and `network.css`.
- Readings typed into the page stay in that browser (`localStorage`). This repo is public:
  do not commit real loading data. "Save as a file" and "Open a reading file" under Loading move a reading between
  devices; those files are ignored by git. Each reading is one moment, not usual loading.
- ICT impedance (12.70 %) is from the nameplate. Conductor ratings and reactances are typical
  values. Injections at other substations are illustrative until Karjat readings are entered.
- It gives real-power estimates only: no voltage, relay or cascade prediction.
- Tests: `node --test tests/*.test.js`
