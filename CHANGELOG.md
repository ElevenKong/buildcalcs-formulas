# Changelog

All notable changes to the public reference implementation behind the [calculators on buildcalcs.io](https://buildcalcs.io/) are recorded here.

## Unreleased

- Added the five construction unit converters published under `/conversions`, as `src/converters.mjs` with a matching suite: cubic feet ↔ cubic yards (÷ 27), tons ↔ cubic yards through bulk density (2,000 lb per short ton, 2,204.62 lb per tonne), square feet + depth → cubic yards (÷ 324, which is 27 × 12), square yards ↔ square feet (÷ 9) and cubic metres ↔ cubic yards (× 1.307950619) with a per-unit price conversion. Unlike the concrete tools these take the unit of each number in its own dropdown, so every result is printed in cubic yards, cubic feet and cubic metres together, and the density of a material is the whole weight-to-volume calculation rather than a footnote.
- Added the square footage guide's numbers to `guides.md`: feet-and-inches conversion, an L-shaped room split into two rectangles, triangle and circle formulas, and the square-yard and cubic-yard conversions that follow an area figure.
- The mix-ratio tool now takes either a volume or a slab size and has a ft · in / m · mm switch. Slab mode is `(L ft + L in ÷ 12) × (W ft + W in ÷ 12) × T(in) ÷ 12`, defaulting to 10 × 10 ft at 4 in (3 × 3 m at 100 mm in metric). US results add a 94 lb cement-bag volume equivalent and starting water in gallons; metric results report cubic metres and litres, with no bag column because a 94 lb bag is a US retail size. Bag figures are volume equivalents, not rounded order counts. The matching tests and the guide's formula notes were updated.
- Added the three inline tools that sit inside the practical guides, as `src/tools.mjs` with a matching suite: yard coverage at a given thickness (27 ÷ thickness in feet), a curing timeline that turns the published stage windows into calendar dates, and a mix-ratio batcher that splits a volume into cement, sand and gravel. Above 85°F the curing windows are deliberately not shortened, and the batcher never converts water to a volume, because neither number is published.
- Every calculator now opens on a worked example instead of an empty form: the default dimensions are computed on load, so the first screen — and any reader that does not execute JavaScript — shows a result without anyone pressing a button. The rebar page gained the 10 × 10 ft default it previously left blank, and its numbers match the published FAQ answer (22 bars, 242 linear ft, 13 stocks). No default is blank except the optional unit price, which stays empty to mean "no cost line".

## v0.1.1 — 2026-11-26

- Result rows now show only the selected unit system: volume in yd³/ft³ under US units or m³ under metric, bag sizes 60/80 lb or 20/25 kg ordered lightest first, bar length and weight in m/kg under metric, and metric mortar as a 25 kg bag at 22 blocks per bag.
- Clarified net volume versus order quantity: a 10 × 10 ft slab at 4 in is 1.23 yd³ net, while the calculator's default 5% waste allowance reports about 1.3 yd³; the earlier rounded 1.29 figure was removed from the guides and llms.txt.
- Bag-yield source now points at the Quikrete Concrete Mix No. 1101 data sheet, which prints a yield for each of the 40/50/60/80/90 lb bags; the product-line page it replaced listed sizes but no yields.
- Documented that the 90 lb bag is a regional size and that fast-setting concrete is a separate product with its own published 50 lb yield — bag weight alone is not a universal yield.
- Rebar unit weights are described as nominal values per bar size, with the grade setting yield strength rather than weight.
- Rebar notes now separate the lap-and-cut allowance from a splice schedule: a 20 ft run needs no splice, the stock-stick figure is total length ÷ 20 rather than a nesting plan, and both directions of that error are spelled out.
- Counts (bars, sticks, blocks, bags per course) round up with a floating-point tolerance, so an exact division such as 1.2 m at 300 mm centres no longer adds a bar.
- Source registry naming: the industry association at cement.org is now the American Cement Association (renamed from the Portland Cement Association in May 2025).

## v0.1.0 — 2026-11-23

First tagged release.

- Published the nine calculator branches as a dependency-free ESM reference implementation, with unit conversions, bag yields, waste allowances and upward rounding kept identical to buildcalcs.io.
- Ported all 40 site test cases to `node:test`; `node --test` runs the full suite with no install step.
- Added a zero-dependency CLI for reproducing published [slab quantities](https://buildcalcs.io/concrete/slab-calculator) from dimensions.
- Documented plain-text formulas, assumptions, limitations and sources for every branch, plus the bag-yield tables, guide numbers and source registry.
- Added a test workflow that runs `node --test` on every push and pull request, with a README status badge.
- Added internal document navigation maintained by `scripts/generate-links.mjs`.
- Set the domain contact address `devinkong@buildcalcs.io`.
