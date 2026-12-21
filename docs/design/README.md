# Periodicity: an atlas of matter

Periodicity is a chemistry reference and exploration tool. Its primary job is to make the relationships between 118 elements visible, then let curious learners inspect and compare them. The periodic table itself is the opening visual.

## Visual direction

Keep the periodic table as the main navigation surface. Ten family colors, aligned atomic numbers and a static shell diagram help readers follow patterns and inspect one element at a time. The [electron configuration guide](electron-configuration.md) covers the viewer and the independent prototype.

## Tokens

| Role           | Dark      | Light     |
| -------------- | --------- | --------- |
| Background     | `#10151e` | `#f5f7fa` |
| Surface        | `#171e29` | `#ffffff` |
| Raised surface | `#202a36` | `#edf1f5` |
| Primary text   | `#e9edf3` | `#1c2938` |
| Secondary text | `#a1adbd` | `#526172` |
| Accent         | `#9de1c6` | `#216b52` |

Space Grotesk carries the chemical symbols, titles, and wordmark. DM Sans carries navigation, labels, and descriptions. Fonts are served locally. Numeric properties use tabular figures. The application and prototype share the [Tailwind theme](../../src/styles/theme.css). Each family has a foreground and background with independently paired light and dark values. The root color scheme selects the active pair. Keep these colors in `@theme static` because some token names are selected at runtime.

## Layout

Desktop keeps all 18 groups visible. Selection occupies the table's natural empty space, rather than displacing its scientific geometry. Search sits alongside the heading. The “Color by” selector occupies the toolbar's left side. Temperature controls and state counts appear only when physical-state coloring is selected. On desktop, the borderless temperature panel sits on the right and retains its space when hidden, so changing coloring modes does not move the selector or table. Hidden controls are inert and excluded from accessibility navigation. At widths up to 1000px, the temperature panel follows the toolbar and collapses entirely when inactive. In the narrow layout, search and the layout toggle share a row. Color and family filters sit side by side below them. The grid opens with no preview. Selection, keyboard preview or quick calculation opens a scrollable bottom panel with an upper bound of half the viewport height. Keep the focused tile visible above the panel. Category filters sit beneath the table. Every page has the same top navigation.

```text
wordmark           Explore / Trends / Compare        Calculator / Theme
The periodic table.                     element search
display                  physical-state temperature / counts
group labels 1 ......................................... 18
H             element preview in natural gap             He
Li Be         symbol / facts / simplified shell model     B ... Ne
...                 complete periodic table                 ...
                  lanthanides / actinides
family legend and filters                      reset
selection hint                                 project / source
```

Mobile defaults to a readable element grid. An explicit Table control exposes the complete scientific layout inside one labeled horizontal scroll region; the page itself never overflows. Detail, comparison, and formula pages reflow vertically. All content is left aligned except centered symbols and numeric cells.

## Interaction principles

- A visible click or keyboard action selects an element; focus previews it without requiring hover.
- A locked element takes precedence over temporary previews. Without a lock, pointer preview takes precedence over keyboard context, then carbon or the first matching element. Escape dismisses a dialog, a mass calculation or a lock in that order, one at a time. Leaving a pointer target restores the keyboard context; moving focus to preview actions must not change the element being acted on.
- The element tiles share one Tab stop. Arrow keys move within the visible layout.
- URLs encode useful filters, confirmed chart choices, comparisons, and formulas. Pointer previews stay local.
- Heatmaps label the scale and unit. Missing values have a dashed outline and hatch pattern. Small densities may use scientific notation in tiles. Preserve the full readout in the preview.
- Unknown properties remain unknown. Zero is a valid measurement.
- Temperature states are educational approximations at ordinary pressure, with missing data and exceptions explicitly acknowledged.
- Focus rings, native form controls, 44px controls, reduced motion, clear empty states, real source links, and both appearances are mandatory. If resize hides a focused tile, move focus to the nearest visible element without stealing focus from controls outside the table.
- A shared view that cannot initialize must offer an explicit retry or default-view action, never silently reveal default content that disagrees with the link.
- No decorative gradients, motion loops, or repeated marketing cards. Color represents chemical families.

Implementation invariants, reproduced edge cases, and regression coverage are documented in the [developer state guide](../development-state-machines.md).
