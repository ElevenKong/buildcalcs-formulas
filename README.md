# buildcalcs-formulas

[![test](https://github.com/ElevenKong/buildcalcs-formulas/actions/workflows/test.yml/badge.svg)](https://github.com/ElevenKong/buildcalcs-formulas/actions/workflows/test.yml)

Public formulas, tests and reference data behind the [calculators on buildcalcs.io](https://buildcalcs.io/).

The numbers published on buildcalcs.io are reproducible here. The site shows [every formula and source](https://buildcalcs.io/calculation-methodology); this repository adds the runnable code and the full test vectors behind them, so a figure can be checked rather than taken on trust. The site source itself stays private.

**buildcalcs.io is the source of truth for displayed results.** If a number here ever disagrees with the live site, the site wins — please open an issue with the page and the dimensions used. [The developer behind buildcalcs.io](https://buildcalcs.io/about) keeps the site source private; this reference implementation is MIT licensed.

## Run the checks

No install step, no dependencies, Node.js 20+:

```sh
node --test
```

That runs the full suite covering rectangular and circular volumes, unit conversion, bag yields, waste allowances, upward rounding (including float boundaries), and the block, rebar, cost, post-hole and Sonotube branches, plus the three inline guide tools (yard coverage, curing dates, mix-ratio batching), the five [construction unit converters](https://buildcalcs.io/conversions) (cubic feet ↔ cubic yards, tons ↔ cubic yards by density, square feet + depth → cubic yards, square yards, cubic metres with a price conversion) the six material tools added on 2026-12-18 (stone, cement, concrete weight, mortar, concrete curb and the slab-thickness inline calculator), the seven gravel and mulch tools added on 2026-12-27 (gravel, gravel calculator yards, gravel driveway, gravel driveway cost, gravel for walkway, gravel cost and mulch), and the seven landscaping material tools added on 2027-01-01 (grass seed, sod, topsoil, sand, pea gravel, river rock and fill dirt). Every expected value was worked out by hand from the published formula. The same suite runs in GitHub Actions on every push.

## Use the CLI

```sh
node cli.mjs slab --length 10 --width 10 --thick 4 --waste 0
node cli.mjs quikrete --length 10 --width 10 --thick 4
node cli.mjs block --length 10 --height 8 --waste 5
node cli.mjs --help
```

A 10 × 10 ft slab at 4 in thick returns **1.23 cubic yards** and **56 bags of 80 lb mix** — the same figures published on buildcalcs.io.

## What is in here

<!-- BUILDCALCS_LINKS:START -->
- [Calculator formulas and assumptions](calculators.md) — every branch, geometry and tabbed tools, in plain text
- [Bag yields and counts](bag-yields.md) — US and UK/AU yields, bags per cubic yard
- [Practical guide numbers](guides.md) — worked examples from the four guides
- [Source registry](SOURCES.md) — authoritative links with manual check dates
- [Reference implementation](src/) — dependency-free ESM kernel and unit helpers
- [Verification suite](test/) — node:test cases and document checks
- [CLI reference](cli.mjs) — reproduce a published quantity from dimensions
<!-- BUILDCALCS_LINKS:END -->

The navigation block above is generated from `links.json` by `npm run links`; it only links to files inside this repository.

## Scope and limits

These are quantity estimates for ordering material, not structural design. Nothing here checks soil, frost depth, local code or the load a structure carries. No engineer has reviewed the formulas. Price figures are illustrative ranges, never a live quote.

## Contact

Questions about a number or a formula: devinkong@buildcalcs.io

## License

MIT — see [LICENSE](LICENSE). The buildcalcs.io site source remains private and is not part of this repository.
