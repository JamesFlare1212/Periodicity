# Periodicity

An interactive atlas of all 118 chemical elements, rebuilt with **Bun, SvelteKit 3, Svelte 5, and TypeScript**.

[![Periodicity desktop periodic table in dark appearance](screenshots/periodicity-desktop.png)](screenshots/periodicity-desktop.png)

Explore the periodic table, follow six periodic trends, compare up to four elements, and calculate molecular mass from a chemical formula.

Click any screenshot to view the full-size image.

## Run locally

Requires Bun 1.4.2 or newer. Dependencies and variable fonts are served locally; the application does not need external data requests.

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

```sh
bun run check       # Svelte and strict TypeScript diagnostics
bun test            # Data, URL state, keyboard navigation, and chemistry
bun run data:check  # Verify the element and calculator datasets
bun run build       # Prerender and check descriptions on all 122 pages
bun run preview     # Serve the production build locally
bun run format      # Format the source and documentation
bun run format:check
```

Browser regressions run against the production build. Install Chromium once, including system libraries on Linux, then run:

```sh
bunx playwright install --with-deps chromium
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

[![Periodic table colored by electronegativity with fluorine selected](screenshots/periodicity-heatmap.png)](screenshots/periodicity-heatmap.png)

### Full electron configuration

Select **Full configuration** in an element preview to expand its noble-gas core without leaving the table. Switch between **Short**, **Full**, and **By shell**, or copy the current view as plain text; the screenshot shows iron’s electrons grouped by principal shell. Close with Escape, **Close**, or the backdrop to return focus to the entry button.

The element page uses the same viewer, defaults to Full, and preserves the view when browsing neighboring elements. Share a shell view with `/element/26/?configuration=shell#electronic-heading`.

[![Iron electron configuration dialog in By shell view](screenshots/periodicity-configuration.png)](screenshots/periodicity-configuration.png)

### Quick molar mass

Build a formula directly on the periodic table: right-click tiles or focus a tile and press Shift+Enter to add atoms. On touch screens, select an element and use **Add [symbol] to mass**. Repeated elements become subscripts, and the preview shows each atomic mass and the total; adding two hydrogen atoms and one oxygen atom gives `H2O`, at **18.015 g/mol**.

**Undo** removes the last atom; **Close** or Escape clears the calculation. Open **Full calculator** to see the composition and mass percentages.

[![Quick molar mass preview calculating water from two hydrogen atoms and one oxygen atom](screenshots/periodicity-quick-mass.png)](screenshots/periodicity-quick-mass.png)

### Temperature and physical states

Choose **Physical state** in the **Color by** menu, then adjust the slider or enter a temperature from **0–6,000 K**. The table updates its colors and solid, liquid, gas, and unknown counts; the example shows the estimated states at **1,000 K**.

The number field accepts fractional kelvin. Dragging updates the colors and counts immediately and saves the temperature in the link when you finish. The visible scale gives the endpoints and unit of each heatmap. A dashed, hatched tile indicates a missing measurement.

These states are educational approximations at ordinary pressure. Element pages and comparison rows label the recorded standard state separately. Missing measurements remain unknown, and transitions without a liquid interval are handled separately. Desktop controls keep their layout space when hidden; small windows collapse it to keep the grid close to the toolbar.

[![Periodic table showing estimated physical states at 1000 kelvin](screenshots/periodicity-temperature.png)](screenshots/periodicity-temperature.png)

### Periodic trends

Click a chart point, use the keyboard, or pick an element from the menu to share its exact selection. For example, `/trends/?property=density&element=79` opens gold. Pointer movement temporarily previews other elements without changing the link.

Follow six properties: ionization energy, electronegativity, atomic radius, electron affinity, density, and melting point. Filter by period and inspect exact values on the interactive chart, or switch to **Data** for a sortable, searchable, paginated table. Missing measurements appear as gaps or unavailable values, rather than zeroes.

[![Ionization energy chart across all periods with an exact hydrogen value and recorded extremes](screenshots/periodicity-trends.png)](screenshots/periodicity-trends.png)

<details>
<summary>Data view: electronegativity in period 3</summary>

[![Electronegativity data table filtered to period 3 with sorting, search, and pagination controls](screenshots/periodicity-trends-data.png)](screenshots/periodicity-trends-data.png)

</details>

### Element pages

Open an element’s page to read its original summary, discovery information, and physical properties. Inspect an illustrative electron-shell model, expand the electron configuration, and see the element’s position on a periodic trend chart. Neighbor links let you continue through the table; the example below explores iron.

[![Iron detail page with its summary, shell model, physical properties, full electron configuration, and trend chart](screenshots/periodicity-element.png)](screenshots/periodicity-element.png)

### Compare elements

Select up to four elements using search or the comparison table. The action on an element page adds it to the comparison you last viewed in the current app session. A new visit to an element link starts a fresh comparison. The comparison URL contains the full selection. On small screens the selected symbols and a jump to the results stay in reach as you scroll through the grid. Full electron configurations highlight orbitals whose occupancies differ; the example compares **carbon, silicon, germanium, and tin** from group 14.

Click a selected tile again or its label to remove it, or use **Clear all** to start over. Arrow keys move between tiles, and Enter or Space selects them. Small screens offer a grid and a horizontally scrollable full table, and selections are saved in the page’s URL for sharing.

[![Side-by-side comparison of carbon, silicon, germanium, and tin with differing orbital occupancies highlighted](screenshots/periodicity-compare.png)](screenshots/periodicity-compare.png)

### Molar mass calculator

Enter a chemical formula to calculate its molar mass, atom counts, each element’s contribution, and mass percentages. Formulas such as `H2O`, `C6H12O6`, `Ca(OH)2`, and `K4[Fe(CN)6]` support nested parentheses and brackets, pasted subscripts, and middle-dot hydrates.

The example calculates **copper sulfate pentahydrate**, `CuSO4·5H2O`, at **249.682 g/mol**, with a breakdown of all four elements. On small screens the answer appears immediately after the input, above the examples. An invalid symbol is selected for correction. Use the built-in examples to try another formula, or share a calculated formula through the page’s URL.

[![Copper sulfate pentahydrate molar mass calculation with atom counts, elemental contributions, and mass percentages](screenshots/periodicity-calculator.png)](screenshots/periodicity-calculator.png)

### Mobile layout, appearance, and accessibility

On small screens the grid opens without a default preview. Selecting an element opens a bottom panel with its properties, configuration, mass and detail actions. The Table control shows the complete 18-group layout in a labeled scroll region. Selecting an element locks its preview; select it again to open its detail page. Family filtering remains available above the grid.

<details>
<summary>Mobile preview</summary>

<a href="screenshots/periodicity-mobile.png">
<img src="screenshots/periodicity-mobile.png" alt="Periodicity mobile element grid and carbon preview in dark appearance" width="390" />
</a>

</details>

Use Tab to enter or leave the element tiles, arrow keys to move within them, and Enter or Space to select. All controls have visible focus indicators. Both appearances are paired independently, respect reduced motion, and remember the selected appearance when browser storage is available.

<details>
<summary>Light appearance</summary>

[![Periodic table and carbon preview in light appearance](screenshots/periodicity-light.png)](screenshots/periodicity-light.png)

</details>

## Deployment

`bun run build` writes a fully prerendered static site to `build/`. Serve that directory with a static host that supports directory index files. Every element has its own HTML page at `/element/1/` through `/element/118/`, preserving the original numeric routes.

The static adapter also emits `404.html`. Configure your host to serve it for unknown paths. Do not deploy the source tree or Vite development server as the production site.

## Project structure

```text
src/routes/                 Explorer, trends, comparison, calculator, and element routes
src/lib/components/         Shared table layout, element buttons, viewers, and charts
src/lib/data/               Generated runtime data, original records, metadata, and provenance
src/lib/chemistry/          Formula and electron-configuration logic with unit tests
src/lib/ui/                 Keyboard navigation, view-link persistence, and unit tests
src/lib/view-state.ts       Shared route defaults, URL parsing and serialization
scripts/                    Reference-data generation
e2e/                        Playwright browser regressions
src/app.css                 Paired theme tokens, fonts, and shared controls
design-system/periodicity/  Design decisions and interaction principles
help/                       Developer invariants, risk notes, and regression guidance
```

Svelte 5 runes drive the interface. SvelteKit 3 uses package subpath imports (`#lib/*`) and its current configuration in `vite.config.ts`. Shared route parsers also drive the pre-hydration bootstrap. URL state uses the effective shallow-navigation URL so repeated interactions preserve selections, display modes, temperature, and filters. Shallow writes are guarded by request ownership before history changes; canceled or stale requests cannot report a successful save or overwrite a newer view.

The explorer and comparison picker share `PeriodicTable.svelte`, `ElementButton.svelte`, layout controls, and keyboard navigation. The explorer mounts one set of 118 tiles and one preview; CSS adapts that same tree for the desktop table, mobile grid, and mobile table. Bun unit tests live beside the modules they protect; browser tests live in `e2e/`.

See the [developer state and regression guide](help/development-state-machines.md) for transition invariants, reproduced failure sequences, test coverage, and remaining risks. Keep it in sync when changing URL persistence, input priority, modal focus, or async feedback.

## Reference data

This rewrite preserves the original project's 118-element dataset and its curated property corrections. The original general records came from [Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON); numeric properties came from `periodic-table@0.0.8`. Both are vendored as reference data. See [provenance and units](src/lib/data/PROVENANCE.md) and the [upstream data license](src/lib/data/periodic-table-LICENSE.txt).

`scripts/generate-elements.ts` normalizes those records into the committed `elements.generated.json`, containing the properties used by the application. The calculator loads only the five fields in `masses.generated.json`. Both datasets are generated from the same records. Development and production builds check its freshness; after changing reference records or normalization, regenerate and commit both files.

```sh
bun run data:generate
bun run data:check
```

Values are historical reference measurements, with some representative isotope mass numbers for unstable elements. Unknown properties remain unavailable. The displayed atomic radius is the source's covalent radius; electron affinity uses the energy-released convention, converted from the legacy electron-attachment enthalpy signs. The shell model shows electron counts, with illustrative positions.

## License

[MIT](LICENSE). Original project by Kadin Zhang and contributors.
