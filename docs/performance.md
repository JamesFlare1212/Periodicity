# Production performance measurements

The benchmark compares static builds in the same Playwright Chromium process. The production site only needs a static host. The measurement script starts temporary loopback servers for the directories you pass, closes them at the end, and writes a JSON report to stdout. Progress and a readable summary go to stderr.

The [detail navigation results](detail-navigation-results.md) compare the original React build, the prior optimized version and the current implementation. The [earlier measurements](optimization-results.md) cover the first two rounds of optimization.

## Reproducing a comparison

Use the Bun version in `package.json`. Install Chromium once with `bun --bun playwright install --with-deps chromium` on Linux. To reproduce the baseline for the browser runtime change, build commit `9a7d498` in a temporary directory. Run these commands from the project root with a POSIX shell.

```sh
baseline=$(mktemp -d)
git archive 9a7d498 | tar -x -C "$baseline"
(
  cd "$baseline" &&
  bun install --frozen-lockfile &&
  bun run build
)
bun install --frozen-lockfile
bun run build
ROUNDS=11 bun run perf "$baseline/build" build > /tmp/periodicity-desktop.json
MOBILE=1 ROUNDS=9 bun run perf "$baseline/build" build > /tmp/periodicity-mobile.json
```

Pass a single build to inspect it independently, or omit the directory to inspect `build/`. For a baseline and two candidates, supply three build directories in that order. Each page cycles through all six orders every six rounds. Use a multiple of six for balanced comparisons. The default is five measured runs plus one discarded warm-up. Set `ENCODING=br` for Brotli or `ENCODING=identity` to measure an uncompressed server. Set `REDUCED_MOTION=1` to exercise reduced motion. Run one benchmark at a time on an otherwise idle machine. Keep the build directories unchanged during a comparison.

## Workload

Each page gets its own new browser context, blank document, and cold browser cache. The runner alternates the two builds' order between rounds. It uses English formatting and the normal motion preference. Desktop runs use 1440 × 900. Mobile runs use a 390 × 844 touch-enabled Chromium viewport. They simulate a layout and input mode on the host CPU.

| Page                    | Actions after startup                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explorer                | Preview 24 elements with a pointer or select them on mobile. Switch to physical states and move the temperature slider from 300 to 3,200 K in 30 steps. Commit the final value. |
| Trends and iron details | Scroll each chart into view and move the pointer over 32 positions. Mobile uses touch pointer events.                                                                           |
| Comparison              | Add and remove eight selections, reaching the four-element limit twice.                                                                                                         |
| Calculator              | Type and submit `NaCl`, `C6H12O6`, `K4[Fe(CN)6]`, `Ca(OH)2`, and `H2O` one character at a time.                                                                                 |

The runner checks the resulting state of each page. The explorer visit then continues to chromium details, trends, comparison, the calculator, and back home in the same context. This separate journey measures network use across pages with a shared cache. It includes the explorer workload. It does not replay all the other independent page workloads.

### Detail tour

```sh
DETAIL_TOUR=1 bun run perf /path/to/previous/build build > /tmp/periodicity-elements.json
DETAIL_TOUR=1 ENCODING=br bun run perf build > /tmp/periodicity-elements-br.json
```

This mode runs one discarded warm-up and one measured session by default. It starts at `/?element=1`, opens hydrogen and follows each next-element link. Every step checks the new element name, URL and document continuity. It waits for pending responses, including any requests for the next batch, before recording bytes. For each sample, `result.detailBytes[0]` contains the starting page cost and `result.detailBytes[n]` includes the first n details. This is a separate workload from the five cold starts and the short navigation sequence.

## Reading the report

The JSON includes environment settings, each response path and encoded size, raw samples, per-page medians, and totals. The totals sum five independent page medians. For CPU, the runner adds the load and action costs within a visit before taking the median. Consequently the median of the combined work can differ from the sum of the two stage medians.

- `coldBytes` counts response bytes through startup, including assets and response headers reported by Chromium. `interactedBytes` includes subsequent page interactions. `journeyBytes` is the median of the explorer journey. Cached responses can transfer zero bytes. Both servers use the same cache lifetime of 600 seconds and gzip level 6 by default. Brotli uses quality 6. The servers compress HTML, JavaScript, CSS, JSON, SVG, and ICO. WOFF2 is already compressed.
- `coldAppHeap` and `interactedAppHeap` subtract the same context's blank-page JS heap from each forced-GC measurement. `coldHeap` and `interactedHeap` include that baseline. These are retained JavaScript bytes. They exclude native DOM storage, image buffers, and GPU allocations.
- `jsMs` adds the Chromium DevTools Protocol counters `ScriptDuration` and `V8CompileDuration`. `cpuMs` measures renderer main-thread task time using `TaskDuration` with `threadTicks`. It includes scripting, style calculation, layout, paint preparation, and other main-thread work. Forced collections between phases are excluded. The raw samples include layout and style duration separately.
- `nodes` and `listeners` are Chromium's node and event listener counts after startup collection. They provide context for memory and dispatch costs.

This local workload uses synthetic input at frame boundaries. Network results depend on server compression and caching. Timings depend on the browser version, host CPU, rendering environment, and other workloads. These measurements do not establish a whole-browser CPU, resident memory, GPU, or battery reduction. Use the Playwright regressions alongside the report to check behavior.

## Implementation

React DOM renders complete pages and versioned navigation fragments at build time. The browser attaches the current page controller to static markup and imports other controllers on demand. Repeated markup such as table cells, orbitals, and SVG points can be reconstructed from shared data on internal navigation. A direct link includes the full body. The fragments add files to the deployment, and visiting a new element can incur a separate small request.

The build subsets both local variable fonts while retaining source fonts for additional characters. It rewrites static Tailwind utility names consistently in HTML, templates, navigation fragments, and the stylesheet. Keep full class names in TypeScript and include new template locations in the Tailwind scan paths. After changing markup, verify both direct and in-app entry, including back navigation.

The first element fragment supplies a shared template, the current element and its adjacent elements. Direct entry documents include the same data as inert JSON and keep their complete HTML. Additional details share a batch file for each set of 12 atomic numbers, starting at 1. Only 10 batch files cover the catalog. After a move to an adjacent element, the browser prepares one more page in the same direction. This can start a batch download even if the reader stops there. A visit to just one element does not start a batch download. Clicks share in-flight requests. The next navigation drops any unused prepared view. Only the data rows remain cached for that document. A missing or invalid response falls back to the direct page.

Switching between details preserves the chart, atom SVG and configuration controls. The controller refreshes their state and replaces only the changed sections marked with `data-detail-part`. The test suite compares these transitions to the static documents across the catalog. The initial payload can be larger, and crossing a batch boundary may still need a network request.

## Historical reference run before the business logic changes

Baseline `9a7d498` and the optimized production build ran with Bun 1.5.0 and Chromium 161.0.8219.4 on the same Linux host. Desktop used 11 measured rounds and mobile emulation used 9. Normal animations were enabled. Sizes below use decimal KB and MB. Each cell shows the baseline, the result, and the reduction.

| Metric                               |                    Desktop |           Mobile emulation |
| ------------------------------------ | -------------------------: | -------------------------: |
| Five cold loads, gzip                |   975.3 → 392.6 KB (59.7%) |   975.3 → 386.0 KB (60.4%) |
| One cached navigation sequence, gzip |   251.9 → 124.5 KB (50.6%) |   233.5 → 116.0 KB (50.3%) |
| Script execution and compilation     |    324.2 → 43.2 ms (86.7%) |    308.6 → 46.5 ms (84.9%) |
| Main-thread tasks, load and actions  | 1,618.3 → 595.3 ms (63.2%) | 1,688.9 → 622.8 ms (63.1%) |
| Main-thread tasks, load only         |   351.3 → 172.2 ms (51.0%) |   318.9 → 159.4 ms (50.0%) |
| Main-thread tasks, actions only      | 1,290.6 → 428.5 ms (66.8%) | 1,362.5 → 449.3 ms (67.0%) |
| Incremental JS heap after load       |     8.44 → 2.00 MB (76.3%) |     8.31 → 1.62 MB (80.6%) |
| Incremental JS heap after actions    |    11.47 → 2.71 MB (76.4%) |    11.23 → 2.42 MB (78.5%) |
| Total JS heap after load             |    11.17 → 4.72 MB (57.7%) |    11.48 → 4.79 MB (58.3%) |
| Total JS heap after actions          |    14.20 → 5.43 MB (61.8%) |    14.40 → 5.59 MB (61.2%) |
| Nodes after load                     |      6,898 → 5,542 (19.7%) |      6,901 → 5,553 (19.5%) |
| Event listeners after load           |        1,050 → 119 (88.7%) |        1,050 → 119 (88.7%) |

The comparison workload crosses the four-element limit twice. This has a large effect on aggregate CPU time. The optimized table animates hovered, keyboard-focused, and selected tiles with normal motion. Other tiles switch immediately when a bulk update changes the palette or selection limit. Reduced-motion users get immediate updates for every tile.

The uncompressed sum of deployed files grew from 7.78 MB to 8.65 MB. Of the new total, 2.18 MB consists of route fragments. The browser requests individual fragments as needed. Server settings, cache misses, and trips through multiple distinct element pages can change the network savings.

### Breakdown by page

The main-thread reduction is for the combined workload. It varies by page and by run. The table compares the same operations, including the cost of rendering each change. The five mobile measurements use touch emulation.

| Page         |      Desktop main thread |       Mobile main thread |   Desktop cold transfer |    Mobile cold transfer |
| ------------ | -----------------------: | -----------------------: | ----------------------: | ----------------------: |
| Explorer     | 525.8 → 248.3 ms (52.8%) | 516.9 → 251.4 ms (51.4%) | 211.0 → 95.5 KB (54.7%) | 211.0 → 89.0 KB (57.8%) |
| Trends       |  126.6 → 63.9 ms (49.5%) |  114.8 → 69.3 ms (39.6%) | 194.2 → 74.5 KB (61.7%) | 194.2 → 74.5 KB (61.7%) |
| Comparison   | 712.6 → 132.8 ms (81.4%) | 808.2 → 145.5 ms (82.0%) | 201.1 → 81.1 KB (59.7%) | 201.1 → 81.1 KB (59.7%) |
| Calculator   |  128.9 → 78.0 ms (39.5%) |  131.3 → 80.9 ms (38.4%) | 169.3 → 65.0 KB (61.6%) | 169.3 → 65.0 KB (61.6%) |
| Iron details |  124.6 → 72.3 ms (42.0%) |  117.6 → 75.7 ms (35.6%) | 199.8 → 76.5 KB (61.7%) | 199.8 → 76.5 KB (61.7%) |

Summing all pages within each paired round instead gives a main-thread reduction range of 55.4–67.8% on desktop and 52.5–66.9% on mobile. The reported totals above use the sum of per-page medians so outliers in one page have less influence on the rest.

### Server compression

Two additional measured rounds per viewport checked transfer sizes with Brotli and without encoding. The navigation sequence uses a 600-second HTTP cache. A host that forces another document download on every visit will transfer more data.

| Encoding     |                 Desktop cold |                  Mobile cold |          Desktop journey |           Mobile journey |
| ------------ | ---------------------------: | ---------------------------: | -----------------------: | -----------------------: |
| gzip         |     975.3 → 392.6 KB (59.7%) |     975.3 → 386.0 KB (60.4%) | 251.9 → 124.5 KB (50.6%) | 233.5 → 116.0 KB (50.3%) |
| Brotli       |     927.0 → 377.6 KB (59.3%) |     927.0 → 371.6 KB (59.9%) | 239.6 → 118.2 KB (50.7%) | 221.2 → 110.2 KB (50.2%) |
| Uncompressed | 2,959.5 → 1,075.4 KB (63.7%) | 2,959.5 → 1,053.0 KB (64.4%) | 767.1 → 378.3 KB (50.7%) | 748.7 → 353.9 KB (52.7%) |
