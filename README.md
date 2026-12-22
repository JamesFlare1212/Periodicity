# Periodicity

An interactive atlas of all 118 chemical elements, built with **React 19, Bun 1.5, TypeScript, and Tailwind CSS 4**.

[![Periodicity desktop periodic table in dark appearance](docs/screenshots/periodicity-desktop.png)](docs/screenshots/periodicity-desktop.png)

Explore the periodic table, follow six periodic trends, compare up to four elements, and calculate molecular mass from a chemical formula.

Click any screenshot to view the full-size image.

## Run locally

Install [Bun](https://bun.com/) 1.5.0, the version pinned in `package.json`. Bun runs the entire JavaScript toolchain, including Vite and Playwright. Its built-in checker handles TS and TSX, so local development and CI require no separate Node.js or TypeScript installation. The application serves fonts and element data locally.

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Run diagnostics, unit tests, data checks, and formatting checks before building. The build prerenders all 122 pages and the 404 page. It verifies titles, descriptions, main headings, the periodic tables, navigation fragments, and asset links.

```sh
bun run check
bun run lint
bun test
bun run data:check
bun run format:check
bun run build
bun run preview
```

Use `bun run format` to run `bun fmt` on source files and documentation. It sorts Tailwind utilities in JSX and `classes()` calls with the project stylesheet. `bun run check` caches local TypeScript and TSX diagnostics in the ignored `tsconfig.bun-check.tsbuildinfo` file. CI uses `bun run check:ci` to recheck the full project. `bun run lint` enables Bun’s type-aware rules and fails on any warning or error.

Browser regressions run against the production build. Install Chromium once, including system libraries on Linux, then run:

```sh
bun --bun playwright install --with-deps chromium
bun run build
bun run test:e2e
```

The Playwright suite starts its own local preview server and covers startup failure/retry, URL initialization, batched updates, search aliases, comparison limits, mixed pointer/keyboard previews, responsive focus recovery, clipboard races, history failures, mobile keyboard navigation, and saved appearance. It will not silently reuse an occupied port; set `PERIODICITY_TEST_PORT` to choose another, or explicitly set `PERIODICITY_TEST_URL` to test a known existing build.

Chromium is the default. Weekly and manually dispatched CI runs also exercise Firefox and WebKit. With the required browser binaries and system libraries installed, set `PERIODICITY_TEST_BROWSERS=chromium,firefox,webkit` to exercise all three engines (POSIX shell syntax). See the developer guide below for commands and environment limitations.

Shared links keep the requested view hidden until it is initialized. If scripts fail or initialization exceeds 15 seconds, **Retry loading** preserves the link; **Open default view** explicitly opens the prerendered default instead. Slow initialization can still finish after the recovery prompt appears.

## Explore

### Periodic table

Find an element by name, symbol, or atomic number. The search also accepts spellings such as aluminium, sulphur and caesium. Use the arrow keys and Enter to select a suggestion. Choosing a result outside the current families clears that filter.

Select a tile to lock its preview. Select it again to open its detail page, or use the close button or Escape to unlock it. A locked preview stays available when you filter out its family. Use **Color by** to switch between family colors, physical states, and property heatmaps; the example below maps electronegativity with fluorine selected.

[![Periodic table colored by electronegativity with fluorine selected](docs/screenshots/periodicity-heatmap.png)](docs/screenshots/periodicity-heatmap.png)

### Full electron configuration

Select **Full configuration** in an element preview to expand its noble-gas core without leaving the table. Switch between **Short**, **Full**, and **By shell**, or copy the current view as plain text; the screenshot shows iron’s electrons grouped by principal shell. Close with Escape, **Close**, or the backdrop to return focus to the entry button.

The element page uses the same viewer, defaults to Full, and preserves the view when browsing neighboring elements. Share a shell view with `/element/26/?configuration=shell#electronic-heading`.

[![Iron electron configuration dialog in By shell view](docs/screenshots/periodicity-configuration.png)](docs/screenshots/periodicity-configuration.png)

### Quick molar mass

Build a formula directly on the periodic table: right-click tiles or focus a tile and press Shift+Enter to add atoms. On touch screens, select an element and use **Add [symbol] to mass**. Repeated elements become subscripts, and the preview shows each atomic mass and the total; adding two hydrogen atoms and one oxygen atom gives `H2O`, at **18.015 g/mol**.

**Undo** removes the last atom; **Close** or Escape clears the calculation. Open **Full calculator** to see the composition and mass percentages.

[![Quick molar mass preview calculating water from two hydrogen atoms and one oxygen atom](docs/screenshots/periodicity-quick-mass.png)](docs/screenshots/periodicity-quick-mass.png)

### Temperature and physical states

Choose **Physical state** in the **Color by** menu, then adjust the slider or enter a temperature from **0–6,000 K**. The table updates its colors and solid, liquid, gas, and unknown counts; the example shows the estimated states at **1,000 K**.

The number field accepts fractional kelvin. Dragging updates the colors and counts immediately and saves the temperature in the link when you finish. The visible scale gives the endpoints and unit of each heatmap. A dashed, hatched tile indicates a missing measurement.

These states are educational approximations at ordinary pressure. Element pages and comparison rows label the recorded standard state separately. Missing measurements remain unknown, and transitions without a liquid interval are handled separately. Desktop controls keep their layout space when hidden; small windows collapse it to keep the grid close to the toolbar.

[![Periodic table showing estimated physical states at 1000 kelvin](docs/screenshots/periodicity-temperature.png)](docs/screenshots/periodicity-temperature.png)

### Periodic trends

Click a chart point, use the keyboard, or pick an element from the menu to share its exact selection. For example, `/trends/?property=density&element=79` opens gold. Pointer movement temporarily previews other elements without changing the link.

Follow six properties: ionization energy, electronegativity, atomic radius, electron affinity, density, and melting point. Filter by period and inspect exact values on the interactive chart, or switch to **Data** for a sortable, searchable, paginated table. Missing measurements appear as gaps or unavailable values, rather than zeroes.

[![Ionization energy chart across all periods with an exact hydrogen value and recorded extremes](docs/screenshots/periodicity-trends.png)](docs/screenshots/periodicity-trends.png)

<details>
<summary>Data view: electronegativity in period 3</summary>

[![Electronegativity data table filtered to period 3 with sorting, search, and pagination controls](docs/screenshots/periodicity-trends-data.png)](docs/screenshots/periodicity-trends-data.png)

</details>

### Element pages

Open an element’s page to read its original summary, discovery information, and physical properties. Inspect an illustrative electron-shell model, expand the electron configuration, and see the element’s position on a periodic trend chart. Neighbor links let you continue through the table; the example below explores iron.

[![Iron detail page with its summary, shell model, physical properties, full electron configuration, and trend chart](docs/screenshots/periodicity-element.png)](docs/screenshots/periodicity-element.png)

### Compare elements

Select up to four elements using search or the comparison table. The action on an element page adds it to the comparison you last viewed in the current app session. A new visit to an element link starts a fresh comparison. The comparison URL contains the full selection. On small screens the selected symbols and a jump to the results stay in reach as you scroll through the grid. Full electron configurations highlight orbitals whose occupancies differ; the example compares **carbon, silicon, germanium, and tin** from group 14.

Click a selected tile again or its label to remove it, or use **Clear all** to start over. Arrow keys move between tiles, and Enter or Space selects them. Small screens offer a grid and a horizontally scrollable full table, and selections are saved in the page’s URL for sharing.

[![Side-by-side comparison of carbon, silicon, germanium, and tin with differing orbital occupancies highlighted](docs/screenshots/periodicity-compare.png)](docs/screenshots/periodicity-compare.png)

### Molar mass calculator

Enter a chemical formula to calculate its molar mass, atom counts, each element’s contribution, and mass percentages. Formulas such as `H2O`, `C6H12O6`, `Ca(OH)2`, and `K4[Fe(CN)6]` support nested parentheses and brackets, pasted subscripts, and middle-dot hydrates.

The example calculates **copper sulfate pentahydrate**, `CuSO4·5H2O`, at **249.682 g/mol**, with a breakdown of all four elements. On small screens the answer appears immediately after the input, above the examples. An invalid symbol is selected for correction. Use the built-in examples to try another formula, or share a calculated formula through the page’s URL.

[![Copper sulfate pentahydrate molar mass calculation with atom counts, elemental contributions, and mass percentages](docs/screenshots/periodicity-calculator.png)](docs/screenshots/periodicity-calculator.png)

### Mobile layout, appearance, and accessibility

On small screens the grid opens without a default preview. Selecting an element opens a bottom panel with its properties, configuration, mass and detail actions. The Table control shows the complete 18-group layout in a labeled scroll region. Selecting an element locks its preview; select it again to open its detail page. Family filtering remains available above the grid.

<details>
<summary>Mobile preview</summary>

<a href="docs/screenshots/periodicity-mobile.png">
<img src="docs/screenshots/periodicity-mobile.png" alt="Periodicity mobile element grid and carbon preview in dark appearance" width="390" />
</a>

</details>

Use Tab to enter or leave the element tiles, arrow keys to move within them, and Enter or Space to select. All controls have visible focus indicators. Both appearances are paired independently, respect reduced motion, and remember the selected appearance when browser storage is available.

<details>
<summary>Light appearance</summary>

[![Periodic table and carbon preview in light appearance](docs/screenshots/periodicity-light.png)](docs/screenshots/periodicity-light.png)

</details>

## Deployment

`bun run build` writes a fully prerendered static site to `build/`. Serve that directory with a static host that supports directory index files. Every element has its own HTML page at `/element/1/` through `/element/118/`, preserving the original numeric routes.

Deploy the entire directory, including `_app/views/`. That directory holds versioned JSON fragments for in-app navigation. Each element has a `view.json` with a shared template and its nearest neighbors. Later visits use `slots.json` files in groups of 12, beginning at element 1, 13, 25, and so on. Enable gzip or Brotli for HTML, JavaScript, CSS, and JSON. Versioned assets can be cached long term. Allow HTML to revalidate so it can find each new release.

The build also emits `404.html`. Configure your host to serve it for unknown paths. Do not deploy the source tree or Vite development server as the production site.

## Project structure

```text
index.html                 HTML shell and startup recovery controls
src/App.tsx                React page composition for static rendering
src/client.ts              Browser startup, navigation, and session state
src/client/                Page controllers, shared DOM updates, and event handlers
src/Layout.tsx             Theme, page structure, and navigation
src/pages/                 Explorer, trends, comparison, calculator, element details, and 404
src/lib/app/               Routing, startup, theme, and URL persistence
src/lib/chemistry/         Formula parsing, atom selection, and electron configurations
src/lib/components/        Calculator, compare, configuration, table, trends, and shared UI
src/lib/data/              Typed element lookup, metadata, and number formatting
src/lib/data/reference/    Original data, normalization, provenance, and license
src/lib/data/generated/    Full records, mass data, interactive catalog, and previews
src/styles/                Tailwind entry point and shared theme
scripts/                   Static rendering, font subsets, Tailwind compaction, and build checks
scripts/performance/       Chromium benchmarks for up to three production builds
scripts/verification/      Differential checks, kernel benchmarks, and standalone Lean proofs
e2e/                       Playwright browser regressions
docs/                      Developer guide, design notes, prototype, and screenshots
```

Bun renders every route to HTML with React DOM at build time. In development Vite renders the same components for each request. In production the browser downloads TypeScript compiled to JavaScript for the current page and its shared dependencies. The controllers attach to the existing markup without shipping the React DOM runtime. Shared links initialize from the URL while the default content stays hidden. Each production page includes only its own startup query logic. The bootstrap and page controllers use the same parsers in [view-state.ts](src/lib/app/view-state.ts).

The [client router](src/lib/app/navigation.ts) handles same-origin navigation, hash links, and browser history. It loads versioned fragments for new routes. A direct element entry includes its own detail data. The router can reuse the original document URL for other entry pages. A missing fragment falls back to a full navigation. The client keeps the selected trend between neighboring elements and the comparison selection across pages in the same session. Individual interactions replace the current URL with complete view state. Each write checks that its source page and request are still current before changing history.

The explorer and comparison picker share `PeriodicTable.tsx`, `ElementButton.tsx`, layout controls, and keyboard navigation. The explorer mounts one set of 118 tiles and one preview; CSS adapts that same tree for the desktop table, mobile grid, and mobile table. Bun unit tests live beside the modules they protect; browser tests live in `e2e/`.

See the [developer state and regression guide](docs/development-state-machines.md) for transition invariants, reproduced failure sequences, test coverage, and remaining risks. Keep it in sync when changing URL persistence, input priority, modal focus, or async feedback.

### Measuring performance

Run the [production benchmark](docs/performance.md) with Chromium installed. Pass an older build directory first to compare versions. The summary goes to stderr and the JSON samples go to stdout.

```sh
bun run build
bun run perf build > /tmp/periodicity-current.json
ROUNDS=7 bun run perf /path/to/previous/build build > /tmp/periodicity-comparison.json
DETAIL_TOUR=1 bun run perf build > /tmp/periodicity-elements.json
bun scripts/verification/check.ts
```

The detail tour visits all 118 elements in order. The [detail navigation results](docs/detail-navigation-results.md) compare the network impact of that long session with shorter visits. The [earlier measurements](docs/optimization-results.md) document the previous implementation. The [proofs and assumptions](docs/optimization-proof.md) describe the models behind the algorithms.

### Styling and design prototype

The Tailwind Vite plugin compiles [the application stylesheet](src/styles/app.css) from the HTML shell, React components, pages, and TypeScript controllers. The production build shortens static utility names in the stylesheet and both HTML outputs. It also renames private Tailwind variables consistently across declarations, references and registrations. Classes referenced by JavaScript and named component styles stay readable. It also makes local WOFF2 subsets for common characters and keeps the source fonts available for the remaining Unicode ranges. Put component utilities in the templates and keep shared controls in the Tailwind layers. The [tile utilities](src/styles/tiles.css) group the classes repeated on all 118 buttons to keep the prerendered pages small. The [theme](src/styles/theme.css) defines typography, breakpoints, and paired light and dark colors. Use complete utility names with CSS variables for data-dependent values such as tile coordinates and heatmap colors.

The [design guide](docs/design/README.md) describes table layouts and interactions. To try the [electron configuration prototype](docs/design/electron-configuration.md), run `bun run prototype:build` and open `docs/design/prototype/dist/index.html`. The prototype shares the app’s local fonts, theme, element records, and electron configuration logic. Keep its generated assets together when copying it. The main site build excludes the prototype.

## Reference data

This rewrite preserves the original project's 118-element dataset and its curated property corrections. The original general records came from [Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON); numeric properties came from `periodic-table@0.0.8`. Both are vendored as reference data. See [provenance and units](src/lib/data/reference/PROVENANCE.md) and the [upstream data license](src/lib/data/reference/periodic-table-LICENSE.txt).

`scripts/generate-elements.ts` normalizes the reference records into four committed files. The prerenderer and prototype use `elements.generated.json`. The calculator only needs the five fields in `masses.generated.json`. Other interactive pages combine those fields with `catalog.generated.json`, which stores numeric and categorical properties by column. The explorer loads `previews.generated.json` when descriptions are visible on wide screens. Development and production builds verify all four files. Regenerate and commit them after changing records or normalization.

```sh
bun run data:generate
bun run data:check
```

Values are historical reference measurements, with some representative isotope mass numbers for unstable elements. Unknown properties remain unavailable. The displayed atomic radius is the source's covalent radius; electron affinity uses the energy-released convention, converted from the legacy electron-attachment enthalpy signs. The shell model shows electron counts, with illustrative positions.

## License

[MIT](LICENSE). Original project by Kadin Zhang and contributors.
