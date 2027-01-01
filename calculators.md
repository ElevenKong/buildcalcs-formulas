# Calculator formulas and assumptions

Every calculator in the [buildcalcs.io calculator set](https://buildcalcs.io/concrete) uses one of the branches below. The formulas are written here as plain text so they can be read and checked without rendering software. The live pages on buildcalcs.io are the source of truth for displayed results; this file is the reference copy.

The nine geometry branches were first published `2026-11-20`; the five tabbed price and bag-branch entries were added `2026-12-04`; the five unit converters were added `2026-12-12`; the stone, cement, concrete weight, mortar and curb calculators and the slab-thickness inline calculator were added `2026-12-18`. Last updated `2026-12-18`. No named reviewer (`reviewedBy` is null). These are quantity estimates, not structural design.

Shared unit facts used by every branch:

- `1 yd³ = 0.7646 m³ (one cubic yard is 0.7646 cubic metres).`
- `1 ft = 0.3048 m (one foot is exactly 0.3048 metres).`
- `1 in = 25.4 mm (one inch is exactly 25.4 millimetres).`

Source ids below refer to [SOURCES.md](SOURCES.md).

The tabbed entries share the `calculateTool()` entry point and run the same unit conventions, but each page offers two to five tabs (for example "from dimensions" versus "from volume") instead of one fixed form. The construction unit converters take the unit of the number in a dropdown on each field rather than a global ft · in / m · mm switch, and every result is printed in cubic yards, cubic feet and cubic metres together. The six material entries (stone, cement, concrete weight, mortar, concrete curb and slab thickness) use one shared global ft · in / m · mm switch: both the inputs and the results stay inside the chosen unit system, and the two systems are never mixed on screen.

## Concrete calculator — `/`

Formulas:

- **Rectangular volume (slab / footing)**: `V(yd³) = L(ft) × W(ft) × T(in) / (12 × 27)`
- **Circular cross-section (column / pier)**: `A(ft²) = π × (d(in) / 24)²`
- **Post-hole ring volume**: `V(ring) = (A(hole) − A(post)) × h(ft) × n`

Assumptions:

- Length and width are in feet; thickness in inches is divided by 12 to become feet.
- 1 cubic yard = 27 cubic feet; 1 cubic foot = 0.028316846592 cubic metres (NIST SP 811).
- Rectangular pours include the entered waste allowance, expressed as 1 + waste%. Circular pours return net geometric volume.
- Bag counts are rounded up once after the full pour is totaled. Yields for 40/50/60/80/90 lb bags are 0.30/0.375/0.45/0.60/0.675 cu ft; UK/Australia 25 kg and 20 kg bags are counted at 0.0117 m³ and 0.00936 m³ each (roughly 85 and 107 bags per cubic metre).
- Each lb yield is the figure printed on the Quikrete Concrete Mix (No. 1101) data sheet for that bag size — a published value per product, not a weight-to-volume rule applied to any bag. The 90 lb bag is a regional size, and another brand prints its own yield.
- The bag rows printed on this page are 60 lb and 80 lb in US units, or 20 kg and 25 kg instead in the metric form — never both systems at once. Counts for the 40, 50 and 90 lb sizes are printed on the Quikrete calculator page from the same yields.
- Irregular shapes must be split into rectangles or circles and calculated separately, then added.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Ready-mix material cost is an illustrative national range; plant minimums, short-load and delivery fees are not modelled.
- No deduction for steel displacement, voids, over-excavation or an uneven subgrade beyond the entered waste percentage.

Sources: `nist-sp811`, `quikrete-concrete-mix`, `quikrete-fast-setting`, `pca-basics`


## [Cinder block quantities](https://buildcalcs.io/concrete/block-calculator) — `/concrete/block-calculator`

Formulas:

- **Net blocks from wall area**: `N(net) = ceil(L(ft) × H(ft) × 1.125)`
- **Order quantity and mortar bags**: `N(order) = ceil(N(net) × (1 + w)); B(mortar) = ceil(N(order) / 32)`
- **Where 1.125 comes from (nominal face area)**: `1.125 = (144 in²/ft²) / (8 × 16 in²)`

Assumptions:

- Standard 8 × 8 × 16 in CMU laid with 3/8 in mortar joints; the actual block is 7 5/8 × 15 5/8 in.
- 1.125 blocks per square foot is the nominal-face figure, not 1.0 — using 1.0 is the most common estimating error here.
- An 80 lb mortar bag lays about 32 standard blocks, the midpoint of the common 30–35 range. In metric the bag is labelled 25 kg at 22 blocks per bag, the weight ratio of that figure (80 lb ≈ 36.29 kg); check the bag you actually buy.
- Openings are not deducted automatically; subtract door and window area from the wall before entering dimensions.

Limitations:

- Quantities only. Walls over 4 ft, freestanding walls and retaining walls need engineering for reinforcement and footings.
- Core fill, grout, bond beams and rebar are excluded from the block and mortar totals.
- The waste percentage covers ordinary cutting and breakage; complicated corners and many openings need a higher value entered manually.

Sources: `cmha-technical`, `quikrete-concrete-mix`, `quikrete-mortar-mix`, `nist-sp811`


## Concrete yard calculator — `/concrete/yard-calculator`

Formulas:

- **Cubic yards from slab dimensions**: `V(yd³) = L(ft) × W(ft) × (T(in) / 12) / 27 × (1 + w)`
- **Bags from cubic feet (example: 80 lb)**: `B(80 lb) = ceil(V(ft³) / 0.60)`

Assumptions:

- Thickness in inches is converted to feet by dividing by 12 before multiplying.
- 1 cubic yard = 27 cubic feet; the conversion is defined in NIST SP 811.
- Bag yields are 0.30 cu ft (40 lb), 0.375 (50 lb), 0.45 (60 lb) and 0.60 (80 lb) at the recommended water content.
- Bag counts round up on the total volume, not on each rectangle of an L-shaped pour.

Limitations:

- Net volume is not the same as the order quantity: plants sell in quarter-yard increments and may charge short-load fees.
- No allowance for rebar displacement, voids or subgrade preparation beyond the entered waste percentage.
- Volume only — the tool does not check slab thickness against code or structural requirements.

Sources: `nist-sp811`, `quikrete-concrete-mix`, `pca-basics`


## Slab calculator — `/concrete/slab-calculator`

Formulas:

- **Slab volume**: `V(yd³) = L(ft) × W(ft) × (T(in) / 12) / 27 × (1 + w)`
- **Area covered by one cubic yard**: `A(ft² per yd³) = 27 / T(ft)`

Assumptions:

- The slab is treated as a true rectangle; L-shapes and a pad plus apron are split into separate rectangles and summed.
- Thickness is entered in inches and divided by 12 to become feet.
- 1 cubic yard = 27 cubic feet (NIST SP 811). The entered waste allowance is applied before the result is shown.
- A concrete pad uses the same arithmetic as a slab — the difference is size, not formula.

Limitations:

- Thickness guidance is for flatwork on grade and is not a structural design; vehicle loads and suspended slabs need engineering.
- Frost depth, soil bearing and control-joint spacing are local code questions the calculator does not evaluate.
- Base preparation, forms, reinforcement and finishing are separate quantities and costs, not included here.

Sources: `nist-sp811`, `aci-practice`, `quikrete-concrete-mix`


## Quikrete calculator — `/concrete/quikrete-calculator`

Formulas:

- **Bags needed**: `B = ceil(V(ft³) / y)`
- **Published yields by bag size (cu ft)**: `y(40 lb) = 0.30; y(50 lb) = 0.375; y(60 lb) = 0.45; y(80 lb) = 0.60; y(90 lb) = 0.675 cu ft`

Assumptions:

- Yields assume the recommended water content. Concrete Mix is treated as the general-purpose ~4,000 psi product; the five lb values are the yields printed on its No. 1101 data sheet, where the 90 lb bag is marked as a regional size.
- Sakrete yields are assumed equivalent to Quikrete at the same bag weight.
- Bag counts are rounded up once on the total pour, so a split pour does not buy an extra partial bag per section.
- Volume is in cubic feet; divide cubic feet by 27 first if you are starting from a cubic-yard figure.

Limitations:

- Extra water changes the yield-and-strength trade-off; the calculator cannot adjust for water added beyond the bag's stated range.
- Fast-Setting is not a substitute for Concrete Mix in a slab — it sets in 20–40 minutes and leaves almost no working time.
- Cold-weather protection, curing and hot-weather batching are site decisions not reflected in the count.

Sources: `quikrete-concrete-mix`, `quikrete-fast-setting`, `nist-sp811`


## Concrete slab cost calculator — `/cost/concrete-slab-cost-calculator`

Formulas:

- **Material cost**: `C(mat) = V(yd³) × (1 + w) × r(per yd)`
- **Installed total**: `C(tot) = C(mat) + A × (r(labor) + r(base)) + F(delivery)`
- **Installed cost per square foot**: `C(per ft²) = C(tot) / A; A = L(ft) × W(ft)`

Assumptions:

- Default rates ($165/yd³ material, $5/ft² labor, $1.5/ft² base and forms — $216/m³, $54/m² and $16/m² under metric units) are national illustrative midpoints; entering local rates is expected.
- Concrete volume is converted to cubic yards before multiplying by the per-yard rate — a missed ÷27 is a 27× error.
- Labor and base costs are charged on slab area, not on volume; the waste allowance applies only to the concrete line.
- 1 cubic yard = 27 cubic feet (NIST SP 811).

Limitations:

- An estimate, not a quote. Regional labor can move the total by roughly 30% in either direction.
- Excludes rebar and mesh, demolition and haul-off, excavation and grading, permits, pumping, decorative finishes and sales tax.
- Short-load fees, truck access and pour-day logistics are not modelled; add them to the delivery input if known.

Sources: `rsmeans-cost`, `nist-sp811`, `quikrete-concrete-mix`


## Post-hole calculator — `/concrete/post-hole-calculator`

Formulas:

- **Hole cross-section (diameter in inches)**: `A(hole) = π × (d(hole, inches) / 24)²`
- **Post cross-section (square / round)**: `A(post) = w(in) × b(in) / 144  or  π × (d(post, inches) / 24)²`
- **Concrete per hole and total**: `V(ring) = (A(hole) − A(post)) × h(in) / 12; V(total) = V(ring) × n`

Assumptions:

- The hole is a cylinder of constant diameter; the post is a straight prism running the full depth.
- Hole diameter and post dimensions are in inches; depth in inches is divided by 12 to become feet.
- A square post displaces width × breadth / 144 sq ft; a round post displaces π(d/24)² sq ft.
- Circular volumes are net: no waste percentage is added. Fast-setting yields are 0.375 cu ft (50 lb) and 0.60 (80 lb).
- The tool checks that the post's widest span is smaller than the hole, leaving a grout gap.

Limitations:

- Hole diameter and depth are quantity inputs, not a frost-line or load design; local code decides how deep the footing must go.
- No footing bell, gravel drainage layer or soil conditions are modelled.
- Set time and cure time depend on product and temperature; the tool does not predict them.

Sources: `quikrete-fast-setting`, `nist-sp811`, `aci-practice`


## Sonotube calculator — `/concrete/sonotube-calculator`

Formulas:

- **Volume per pier**: `V(pier) = π × (d(in) / 24)² × h(ft)`
- **Total for n piers, converted to cubic yards**: `V(total) = Σ V(i) for i = 1 to n; V(yd³) = V(total) / 27`

Assumptions:

- The form is a perfect cylinder and the labelled tube diameter is the finished pier diameter — measure the form, not the post inside it.
- Diameter in inches is converted with d/24: halve it for the radius, then divide by 12 to reach feet.
- Height is entered in feet. Standard diameters are 8, 10, 12, 14, 16, 18 and 24 in.
- Circular volumes are net: no waste allowance is added; bag counts round up on the total.

Limitations:

- A pier is a short version of the same cylinder; the calculator does not include a bell footing below the tube.
- Cardboard forms bow under pressure and are poured in lifts in practice; deformation and voids are not modelled.
- Depth below frost line and structural reinforcement are local code and engineering questions, not calculator outputs.

Sources: `nist-sp811`, `quikrete-concrete-mix`, `aci-practice`


## [Rebar estimating](https://buildcalcs.io/concrete/rebar-calculator) — `/concrete/rebar-calculator`

Formulas:

- **Bars along one run**: `n(s) = ceil(12 × s(ft) / a(in)) + 1`
- **Total bar length with lap allowance**: `L(total) = (n(y) × L + n(x) × W) × (1 + λ)`
- **Stock sticks and weight**: `N(sticks) = ceil(L(total) / 20); W(steel) = L(total) × w(bar)`

Unit weights (lb/ft): #3 0.376, #4 0.668, #5 1.043, #6 1.502, #7 2.044, #8 2.67, #9 3.4, #10 4.303, #11 5.313, #14 7.65, #18 13.6. Stock bars are assumed to be 20 ft.

Assumptions:

- Spacing is centre-to-centre in inches; run lengths are in feet and converted by ×12 before dividing.
- The +1 bar closes the last space of the grid. One-way placement sets the other direction's count to zero. A spacing wider than the run still returns two bars, one at each edge.
- The lap percentage is a blanket allowance on total length, not a splice schedule: a splice is only physically required where a run exceeds the stock length, and on shorter runs the same percentage covers the offcut instead. The percentage is capped at 100 and may be set to 0.
- Unit weights are the nominal lb/ft value for each bar size; the grade sets yield strength, not weight, so one size weighs the same in Grade 40, 60 or 80.
- Stock bars are assumed to be 20 ft; longer 30/40/60 ft lengths exist but are less commonly stocked.

Limitations:

- The result is a quantity take-off, not a cut list: individual bar lengths and splice locations must be worked out before ordering.
- Stock sticks are total length ÷ 20 with no offcut nesting, so the count is a floor rather than a cut plan when the run does not divide into stock lengths — a 12 ft bar leaves an 8 ft offcut and one stick per bar. Bar cover, hooks and bent bars are not modelled.
- Spacing tables cover flatwork on grade. Suspended slabs, retaining walls and structural members need an engineered design.
- Rebar price is an illustrative national range; scrap-steel movement, cutting charges and small-order premiums are not modelled.

Sources: `crsi-rebar`, `aci-practice`, `nist-sp811`


## [Concrete cost per yard](https://buildcalcs.io/cost/concrete-cost-per-yard) — `/cost/concrete-cost-per-yard`

Tabs: `from dimensions` / `from volume`.

Formulas:

- **Material cost from dimensions**: `C(mat) = L(ft) × W(ft) × T(in) / (12 × 27) × r(per yd)`
- **Total with plant fees**: `C(tot) = C(mat) + F(short load) + F(delivery) + F(pump)`
- **Cost per square foot of the same pour**: `C(per ft²) = C(tot) / (L(ft) × W(ft))`

Assumptions:

- The rate is entered by the user in the unit the form is showing: $/yd³ under US units, $/m³ under metric units. Switching units converts the rate, it does not re-price the pour.
- Ordering volume is net geometry; this calculator has no waste field, so an allowance has to be added to the volume before pricing it.
- Short-load, delivery and pump fees are each added only when a value above zero is entered. Waiting time, Saturday slots and fuel surcharges are folded into the plant's rate, not modelled separately.
- 1 cubic yard = 27 cubic feet; 1 cubic metre = 1.30795 cubic yards.

Limitations:

- An estimate, not a quote. The published bands on the page are comparison ranges, not rates measured on the site.
- The default rate ($165/yd³, $216/m³) is an illustrative midpoint; replace it with a local quote.
- Excludes placing labour, base and forms, reinforcement, taxes and overage on concrete returned unused.

Sources: `rsmeans-cost`, `nist-sp811`, `nj-monmouth-2025-bid`, `maui-2025-price-list`, `concrete-network-prices`


## [Concrete price calculator](https://buildcalcs.io/cost/concrete-price-calculator) — `/cost/concrete-price-calculator`

Tabs: `price per sq ft` / `price per cubic yard`.

Formulas:

- **Volume and ordering volume**: `V(ft³) = L(ft) × W(ft) × T(in) / 12; V(order) = V(ft³) × (1 + w)`
- **Material cost, area path**: `C(area) = L(ft) × W(ft) × p(per ft²)`
- **Material cost, volume path**: `C(volume) = V(order) / 27 × r(per yd)`

Assumptions:

- Labour, base and forms, reinforcement, plant fees and taxes are excluded; the result is the concrete line only.
- Waste is applied to the ordering volume before the volume-path total, at the percentage entered (default 5%). Set it to 0 to price the net geometry.
- A per-square-foot rate is usually rounded by whoever quoted it, so $2.04/sq ft and $165/yd³ at 4 in agree to within a few tenths of a percent rather than exactly.
- Under metric units the price fields are $/m² and $/m³ and coverage is reported in m²; the US form never mixes the two systems, and neither does the metric form.

Limitations:

- Material only. An installed bid measures a different half of the job.
- Default rates are illustrative published bands, not rates measured on the site.
- Irregular or multi-depth pours must be priced as separate rectangles and added.

Sources: `nist-sp811`, `rsmeans-cost`, `quikrete-concrete-mix`, `nj-monmouth-2025-bid`, `maui-2025-price-list`, `concrete-network-prices`


## [Concrete price per square foot](https://buildcalcs.io/cost/concrete-price-per-square-foot) — `/cost/concrete-price-per-square-foot`

Tabs: `from a per-yard rate` / `from a per-sq-ft price`.

Formulas:

- **Coverage of one cubic yard**: `A(ft² per yd³) = 27 / T(ft); T(ft) = T(in) / 12`
- **Price per square foot from a yard rate**: `p(per ft²) = r(per yd) / A(ft² per yd³)`
- **Back to a yard rate, and a size total**: `r(per yd) = p(per ft²) × A(ft² per yd³); C = A(size) × p(per ft²)`

Assumptions:

- Uniform thickness across the slab; coverage is pure geometry and includes no waste allowance.
- The three reference sizes are 10 × 10, 12 × 12 and 20 × 20 ft under US units, and 3 × 3, 3.6 × 3.6 and 6 × 6 m under metric units. The metric form never shows a size in feet.
- Installed pricing is optional; when it is zero the installed rows are not printed, so a material-only comparison is never padded with a guessed labour rate.
- Coverage at 4 in is 81 sq ft/yd³, 65 at 5 in, 54 at 6 in and 40.5 at 8 in.

Limitations:

- Material prices only unless an installed rate is entered; the page's installed bands are collected market ranges.
- Thickness drives the conversion more than anything else, and the converter cannot judge whether the thickness entered is the right design depth.
- Finishes, reinforcement, pumping, demolition, permits and sales tax sit outside both prices.

Sources: `nist-sp811`, `rsmeans-cost`, `nj-monmouth-2025-bid`, `maui-2025-price-list`, `concrete-network-prices`


## [How much does concrete cost](https://buildcalcs.io/cost/how-much-does-concrete-cost) — `/cost/how-much-does-concrete-cost`

Tabs: `walkway` / `patio` / `driveway` / `garage slab` / `footing`.

Formulas:

- **Area-priced project**: `C(installed) = L(ft) × W(ft) × r(per ft²); range = C(installed) × (1 ± 0.20)`
- **Footing, priced per linear foot**: `C(installed) = L(ft) × r(per linear ft); V(ft³) = L(ft) × w(in) × d(in) / 144`
- **Illustrative material share**: `C(mat) = V(ft³) / 27 × 165`

Assumptions:

- The installed rate is entered by the user and covers material, base, forms, placing and a standard finish; the tool does not itemise those components.
- The range is ±20% around the entered rate: a budgeting band, not a confidence interval derived from data.
- The concrete line uses the site's illustrative ready-mix rate ($165/yd³, $216/m³ in metric) to show the material share, never to price the job.
- Footing volume uses trench width and pour depth as entered; belling, stepping and over-excavation are not modelled.
- Under metric units every dimension, rate and result is metric: no ft, yd³ or lb appears in the form or the output.

Limitations:

- A budgeting band, not a bid. Regional labour alone moves an installed price by about 30% either way.
- Excludes demolition, grading, permits, pumping, decorative finishes, reinforcement and sales tax unless they are inside the rate entered.
- Project bands on the page are collected published ranges, not rates measured on the site.

Sources: `rsmeans-cost`, `nist-sp811`, `nj-monmouth-2025-bid`, `maui-2025-price-list`, `concrete-network-prices`


## [How many bags of concrete in a yard](https://buildcalcs.io/concrete/how-many-bags-in-a-yard) — `/concrete/how-many-bags-in-a-yard`

Tabs: `from dimensions` / `from volume`. Bag size select: 40 / 50 / 60 / 80 / 90 lb in US units, 20 / 25 kg in metric.

Formulas:

- **Bags for a pour**: `B = ceil(V(ft³) × (1 + w) / y)`
- **Bags per cubic yard and per cubic metre**: `B(per yd³) = round(27 / y); B(per m³) = round(1 / y in m³)`
- **Bag cost against ready-mix**: `C(bags) = B × p(bag); C(ready-mix) = V(ft³) × (1 + w) / 27 × 165 (illustrative)`

Assumptions:

- Yields are the manufacturer's published figures at the recommended water content: 0.30 / 0.375 / 0.45 / 0.60 / 0.675 cu ft for 40 / 50 / 60 / 80 / 90 lb bags, and 0.00936 / 0.0117 m³ for 20 / 25 kg bags.
- The bag-size list follows the unit system: US units offer 40–90 lb, metric offers 20 and 25 kg. The two lists are never shown together.
- Waste is applied to the volume before the bag count (default 5%).
- Bags per cubic yard is the rounded 27 ÷ yield, the number the page chart prints; the pour count itself is always rounded up.
- The ready-mix comparison uses the site's illustrative $165/yd³ rate and only appears when a bag price is entered.

Limitations:

- An ordering estimate, not a mix design or a strength specification. Yields change with brand, product, age and moisture.
- The bag price and ready-mix comparison are illustrative; neither includes delivery, short-load fees or tax.
- Bag counts assume one continuous pour; hand-mixing adds labour time the count cannot reflect.

Sources: `quikrete-concrete-mix`, `quikrete-fast-setting`, `nist-sp811`, `nj-monmouth-2025-bid`, `maui-2025-price-list`, `concrete-network-prices`


## [Cubic feet to cubic yards](https://buildcalcs.io/conversions/cubic-feet-cubic-yards) — `/conversions/cubic-feet-cubic-yards`

Tabs: `cubic feet → cubic yards` / `cubic yards → cubic feet`. The volume field carries its own unit select (ft³ / in³ / yd³ / m³), and an optional "by dimensions" group builds the volume from length, width and depth.

Formulas:

- **Cubic feet to cubic yards**: `V(yd³) = V(ft³) / 27`
- **Cubic yards to cubic feet**: `V(ft³) = 27 × V(yd³)`
- **By dimensions, with waste**: `V(ft³) = L(ft) × W(ft) × D(in) / 12 × (1 + w)`
- **Quarter-yard rounding**: `V(order) = ceil(4 × V(yd³)) / 4`

Assumptions:

- 1 cubic yard = 27 cubic feet exactly, and 1 cubic foot = 1,728 cubic inches exactly.
- 1 cubic yard = 0.764554858 cubic metres (1 ft = 0.3048 m exactly, cubed).
- The volume unit selector sets the unit of the number typed in; cubic yards, cubic feet and cubic metres are always printed together.
- Depth is entered in inches and divided by 12 before it meets an area.
- The quarter-yard row rounds up on the final figure, never on an intermediate one.
- Bag counts use nominal yields: 2 cu ft for bagged mulch and 0.60 cu ft for an 80 lb bag of concrete mix.

Limitations:

- A unit conversion, not a quantity estimate. It does not know the thickness of your pour or the material in your pile.
- Loose bulk material settles in the truck, so a delivered pile can measure smaller than the calculated volume.
- Bag nominal yields vary by product line and brand.

Sources: `nist-sp811`, `quikrete-concrete-mix`


## [Tons to cubic yards](https://buildcalcs.io/conversions/tons-to-cubic-yards) — `/conversions/tons-to-cubic-yards`

Tabs: `tons → cubic yards` / `cubic yards → tons`. The quantity field switches between short tons and metric tonnes; the material select loads a typical density that can be overwritten.

Formulas:

- **Tons to cubic yards**: `V(yd³) = m(tons) × 2,000 / density(lb/yd³)`
- **Cubic yards to tons**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`
- **Metric tonnes**: `V(yd³) = m(tonnes) × 2,204.62 / density(lb/yd³)`
- **Order volume with waste**: `V(order) = V(yd³) × (1 + w)`

Assumptions:

- 1 short ton = 2,000 lb exactly; 1 metric tonne = 2,204.62 lb.
- Densities are pounds per cubic yard of loose, dry material: sand 2,700, gravel ¾ in 2,850, crushed stone 2,700, topsoil 2,200, mulch 800, concrete rubble 3,200. Published typical ranges, not measurements of a pile.
- Selecting a material loads its typical density; the value can be overwritten with the supplier's figure.
- Waste applies to the volume used for the order and the load count, not to the tonnage quoted.
- Loads are counted at 10 cubic yards per truck and rounded up.

Limitations:

- An ordering estimate, not a weight certificate. Density varies with gradation, moisture and loading; ±10% is normal.
- Water adds weight without adding usable volume, so wet material buys less volume per ton.
- Plant truck sizes and legal payloads are not modelled.

Sources: `nist-sp811`


## [Square feet to cubic yards](https://buildcalcs.io/conversions/square-feet-to-cubic-yards) — `/conversions/square-feet-to-cubic-yards`

One tab, `area and depth`. The area field switches between sq ft and sq m, the depth between inches and centimetres, and the material select only adds the weight and bag rows.

Formulas:

- **Square feet and inches to cubic yards**: `V(yd³) = A(ft²) × d(in) / 324 × (1 + w)`
- **Coverage of one cubic yard**: `A(ft²) per yd³ = 324 / d(in)`
- **Weight from the same volume**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`

Assumptions:

- 1 cubic yard = 27 cubic feet and 1 foot = 12 inches, both exact; 324 is 27 × 12.
- Depth is uniform across the area entered; sloped or stepped ground is entered as separate rectangles.
- Waste is applied to the volume before rounding, and the weight and bag rows use the volume with waste.
- Material density is used only for the weight and bag rows; the cubic-yard figure is independent of it.
- Bag counts use a nominal 2 cu ft bag and are rounded up.

Limitations:

- A quantity estimate, not a grading plan. A single average depth on a sloped site can be wrong by 20% in both directions.
- Compaction reduces placed volume for soil and gravel; settling reduces apparent depth for mulch.
- Over-excavation, subbase thickness and edge loss are not modelled beyond the waste percentage entered.

Sources: `nist-sp811`, `quikrete-concrete-mix`


## [Square yard calculator](https://buildcalcs.io/conversions/square-yard) — `/conversions/square-yard`

Tabs: `length × width` / `square yards ↔ square feet`. Each dimension keeps its own unit select (ft / in / yd / m), so a tape reading can be entered as it comes.

Formulas:

- **Square yards from length and width**: `A(sq yd) = L(ft) × W(ft) / 9`
- **Square yards to square feet**: `A(ft²) = 9 × A(sq yd)`
- **Square yards to square metres**: `A(m²) = 0.836127 × A(sq yd)`
- **Cost of the order area**: `C = A(sq yd) × (1 + w) × price per sq yd`

Assumptions:

- 1 square yard = 9 square feet exactly; 1 square yard = 0.83612736 square metres.
- Inches are divided by 12, yards multiplied by 3 and metres divided by 0.3048 before multiplying.
- Multiple identical pieces are counted before converting.
- Waste is added to the area before rounding and before pricing.
- The price row is optional and prices the area with waste, not the net area.

Limitations:

- A quantity estimate for flooring, sod and turf, not an installation plan. Pallet coverage and carpet roll width vary by supplier.
- Pattern matching, roll width and offcuts can add 10–20% to carpet.
- Skirting, stairs and fitted furniture are excluded.

Sources: `nist-sp811`


## [Cubic meter to cubic yard](https://buildcalcs.io/conversions/cubic-meter-to-cubic-yard) — `/conversions/cubic-meter-to-cubic-yard`

Tabs: `cubic meters → cubic yards` / `cubic yards → cubic meters`, each with a decimals select and an optional per-unit price.

Formulas:

- **Cubic meters to cubic yards**: `V(yd³) = 1.307950619 × V(m³)`
- **Cubic yards to cubic meters**: `V(m³) = 0.764554858 × V(yd³)`
- **Price per cubic yard**: `P(per yd³) = P(per m³) / 1.307950619`
- **Cubic meters to cubic feet**: `V(ft³) = 35.314667 × V(m³)`

Assumptions:

- 1 yard = 0.9144 m exactly (international yard), so 1 yd³ = 0.764554858 m³ exactly.
- Rounding happens once, on the final figure; the decimals selector sets how many places print.
- Prices convert per unit, not by converting the invoice total.
- The direction tab sets the unit of the number entered; both volume units are always printed in the result.

Limitations:

- A unit and price conversion, not a quantity takeoff. A 0.1% factor rounding is irrelevant below about 100 cubic metres.
- Bulk material measured in metres on a drawing and delivered in yards by truck can still disagree by 5% because of loading, not conversion.
- Imperial gallons, long tons and other non-SI units are deliberately not handled.

Sources: `nist-sp811`


## [Stone Calculator](https://buildcalcs.io/landscaping/stone-calculator) — `/landscaping/stone-calculator`

One tab, `stone dimensions`. Shape switches between rectangle (length × width) and circle (diameter), stone type picks one of six gradations, waste is a percentage, and compaction (+22%) is offered for #304 and screenings only.

Formulas:

- **Order volume from area and depth**: `V(yd³) = A(ft²) × d(in) / (12 × 27) × (1 + w) × c`
- **Weight from volume and density**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`
- **Coverage of one ton at depth d**: `A(ft² per ton) = 2,000 / density(lb/yd³) × 27 / (d(in) / 12)`

Assumptions:

- Areas are rectangles (L × W) or circles (πr²); depth is uniform across the area entered.
- Densities are typical dry loose values: #57 2,850 lb/yd³, #304 2,900, #3 2,800, pea gravel and river rock 2,800, screenings 2,700.
- Compaction adds 22% only when it is switched on and the selected stone is #304 or screenings; waste and compaction multiply.
- Weight is computed on the ordered volume (net × waste × compaction); coverage per ton is independent of waste.
- Metric uses kg/m³ (lb/yd³ × 0.45359237 ÷ 0.764554858) and metric tonnes (1,000 kg; 1 tonne = 2,204.62 lb).

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Moisture, gradation and compaction move real weights by 10–20%; riprap and oversized stone vary more.
- Densities are published typical values, not measurements of your pile.

Sources: `nist-sp811`, `pca-basics`


## [Cement Calculator](https://buildcalcs.io/concrete/cement-calculator) — `/concrete/cement-calculator`

Tabs: `from dimensions` (L × W × thickness) / `enter cubic yards` (volume typed in). Mix ratio is one of five presets or custom parts, and the bag size switches with the unit system.

Formulas:

- **Dry volume from finished concrete**: `V(dry) = V(wet) × 1.54 × (1 + w)`
- **Cement volume and bags**: `V(cement) = V(dry) × c / (c + s + g); Bags = ceil(V(cement) / y)`
- **Sand and stone volumes**: `V(sand) = V(dry) × s / (c + s + g); V(stone) = V(dry) × g / (c + s + g)`
- **Water at 0.5 water-cement ratio by weight**: `m(water, lb) = 0.5 × 94 × V(cement, ft³)`

Assumptions:

- 1 cubic yard = 27 cubic feet; the dry-volume factor is 1.54 for damp, uncompacted sand and stone.
- A 94 lb bag of Portland cement is 1 ft³; US yields are 1.00 (94 lb), 0.85 (80 lb), 0.64 (60 lb) and 0.53 (50 lb) ft³.
- Metric bags are 25 kg (0.586 ft³) and 50 kg (1.173 ft³), derived from the 94 lb = 1 ft³ basis.
- Bag counts round up once on the total cement volume; sand and stone are rounded only for display.
- Water is an estimate at a 0.5 water-cement ratio by weight and excludes water in damp sand.
- Custom mix ratios accept cement, sand and stone parts from 1 to 9; presets use the listed volume proportions.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Sand moisture, aggregate grading and the water-cement ratio move the real yield by 5–10%.
- For anything structural, use a designed mix rather than a volume ratio.
- Cement, sand and stone only — admixtures, fibre and reinforcement are excluded.

Sources: `pca-basics`, `aci-practice`, `nist-sp811`


## [Concrete Weight Calculator](https://buildcalcs.io/concrete/weight-calculator) — `/concrete/weight-calculator`

Tabs: `slab dimensions` / `volume` / `weight to volume`. The weight tab accepts lb or short tons under US units and kg or tonnes under metric units.

Formulas:

- **Weight from volume (US)**: `m(lb) = V(ft³) × density(lb/ft³); m(short tons) = m(lb) / 2,000`
- **Weight from volume (metric)**: `m(kg) = V(m³) × density(kg/m³); m(tonnes) = m(kg) / 1,000`
- **Volume from weight**: `V(ft³) = m(lb) / density(lb/ft³); V(m³) = m(kg) / density(kg/m³)`

Assumptions:

- Normal reinforced concrete is 150 lb/ft³ (4,050 lb/yd³) or 2,400 kg/m³; normal plain is 145 lb/ft³ (3,915 lb/yd³) or 2,320 kg/m³.
- Lightweight is 105 lb/ft³ (2,835 lb/yd³) or 1,680 kg/m³ and heavyweight 200 lb/ft³ (5,400 lb/yd³) or 3,200 kg/m³ — midpoints of the published ranges.
- The weight-to-volume tab converts the selected weight unit to pounds, then divides by the density of the current unit system; the volume result uses the current unit system.
- Custom density is entered in the current unit system: lb/ft³ under US units, kg/m³ under metric units.
- Rebar weight is not added automatically; the page text notes it is typically 1–2% at normal reinforcement ratios.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Moisture at delivery, aggregate type and reinforcement vary the real weight by ±5%.
- Weight of concrete only — formwork, rebar and base material are excluded.

Sources: `aci-practice`, `nist-sp811`


## [Mortar Calculator](https://buildcalcs.io/concrete/mortar-calculator) — `/concrete/mortar-calculator`

Tabs: `premixed bags` (wall area + block type + joint + mix type + bag size) / `sand and cement` (wall area + block type + joint + mix ratio).

Formulas:

- **Mortar volume from wall area and joint**: `V(ft³) = A(ft²) × m(block) × j(in) / 0.375 × (1 + w)`
- **Premixed bags**: `B = ceil(V(ft³) / y)`
- **Site mix: cement and sand shares**: `V(cement) = V(ft³) / (1 + r); V(sand) = r × V(ft³) / (1 + r)`

Assumptions:

- Mortar per ft² at a 3/8 in joint: 4 in block 0.015 ft³, 8 in block 0.02 ft³, 12 in block 0.03 ft³, modular brick 0.045 ft³.
- Joint width scales the mortar volume linearly from the 3/8 in (0.375 in) baseline.
- Premixed yields: 0.7 ft³ for an 80 lb bag, 0.53 ft³ for 60 lb, 0.48 ft³ for 25 kg and 0.96 ft³ for 50 kg.
- Site mix splits the mortar volume into cement and sand parts; a 94 lb bag of Portland cement is 1 ft³ and a 25 kg bag is treated as 25 kg of cement.
- Water is about 0.2 ft³ per cubic foot of mortar (about 1.5 gal/ft³).
- Waste is applied before bag counts and before sand and cement volumes are split.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Joint width, block absorption and site mixing waste move real consumption by 10–20%; add 10% waste on any wall over 100 sq ft.
- Mortar only — block, reinforcement, ties and flashing are excluded.
- The mortar type is chosen by name; the calculator does not check exposure or code requirements.

Sources: `quikrete-mortar-mix`, `cmha-technical`, `nist-sp811`


## [Concrete Curb Calculator](https://buildcalcs.io/concrete/curb-calculator) — `/concrete/curb-calculator`

One tab, `curb dimensions`. Run length and curb height/width are entered in feet/inches or metres/millimetres; buried depth (default 0) and an apron are optional.

Formulas:

- **Curb and apron volume**: `V(ft³) = L(ft) × (H(in) + D(in)) / 12 × W(in) / 12 + L(ft) × W(apron, ft) × T(apron, in) / 12`
- **Order volume with waste**: `V(yd³) = V(ft³) / 27 × (1 + w)`
- **Bag count**: `B = ceil(V(order, ft³) / 0.60)` in US units; `B = ceil(V(order, m³) / 0.0117)` in metric units

Assumptions:

- The curb is a rectangular section of constant height and width along the run; buried depth is added to the height above grade.
- The apron selector is None, 18 in / 450 mm or 24 in / 600 mm wide, with a separate apron thickness; it is computed only when an apron is chosen.
- Waste applies to the combined curb and apron volume before the bag count; the per-linear-foot row uses the net volume.
- An 80 lb bag of concrete mix yields 0.60 ft³; the metric bag is 25 kg at 0.0117 m³.
- Dimensions are the finished section; no allowance for a sub-base is included.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Formed curbs are usually poured slightly over section, adding 5–10%; add 10% waste for a run over 50 ft.
- Concrete only — forming, excavation and reinforcement are excluded.

Sources: `nist-sp811`, `pca-basics`, `quikrete-concrete-mix`


## [Concrete Slab Thickness](https://buildcalcs.io/concrete/slab-thickness) — `/concrete/slab-thickness`

Guide page with an inline calculator (one tab, `slab dimensions`). Thickness is a preset of 4, 5, 6 or 8 in (100, 125, 150 or 200 mm in metric) or a custom value.

Formulas:

- **Volume**: `V(yd³) = area(ft²) × thickness(in) ÷ 324`
- **Bags**: `B = ceil(V(yd³) × 27 ÷ bag yield)` — 0.60 ft³ per 80 lb bag in US units, 0.0117 m³ per 25 kg bag in metric units

Assumptions:

- Thickness is the finished slab, not including base; subgrade is compacted and drained; residential loads up to a passenger vehicle unless noted.
- US presets are 4, 5, 6 and 8 in; metric presets are tidy 100, 125, 150 and 200 mm rather than mechanical inch conversions.
- Waste is applied to the net volume before the bag count.

Limitations:

- Frost depth, expansive clay and heavy vehicle loads all override the thickness table.
- Volume only — base, forms, reinforcement and finishing are excluded.

Sources: ACI 332 residential concrete practice for minimum thickness by use; state DOT driveway standards for approach thickness.


## [Gravel Calculator](https://buildcalcs.io/landscaping/gravel-calculator) — `/landscaping/gravel-calculator`

One tab, `gravel dimensions`. Shape switches between rectangle (length × width) and circle (diameter), gravel type picks #57, #304, pea gravel or river rock, waste is a percentage and an optional price per ton adds a material cost row.

Formulas:

- **Gravel volume from area and depth**: `V(yd³) = A(ft²) × d(in) / 12 × 1/27 × (1 + w)`
- **Weight from volume and density**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`
- **Coverage of one ton at depth d**: `A(ft² per ton) = 2,000 / density(lb/yd³) × 27 / (d(in) / 12)`

Assumptions:

- Areas are rectangles (L × W) or circles (πr²); depth is uniform across the area entered.
- Densities are typical dry loose values: #57 2,850 lb/yd³, #304 2,700, pea gravel and river rock 2,800.
- The order volume includes the waste allowance; coverage per ton is independent of waste.
- Metric uses kg/m³ (lb/yd³ × 0.45359237 ÷ 0.764554858) and metric tonnes (1,000 kg).

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Moisture, gradation and compaction move real weights by 10–20%; riprap and oversized stone vary more.
- Densities are published typical values, not measurements of your pile.

Sources: `nist-sp811`, `pca-basics`


## [Gravel Calculator Yards](https://buildcalcs.io/landscaping/gravel-yards) — `/landscaping/gravel-yards`

Tabs: `cubic yards to tons` / `tons to cubic yards`. Stone selector picks #57, #304, pea gravel, river rock, #3 or riprap; a custom density overrides the typical value in lb/yd³ (kg/m³ in metric).

Formulas:

- **Tons from cubic yards**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`
- **Cubic yards from tons**: `V(yd³) = m(tons) × 2,000 / density(lb/yd³)`

Assumptions:

- Short tons are 2,000 lb; metric tonnes are 1,000 kg.
- Densities are typical dry loose values: #57 2,850 lb/yd³, #304 2,700, pea gravel and river rock 2,800, #3 2,800, riprap 2,600.
- The custom density field overrides the typical value for the selected stone in the current unit system.

Limitations:

- Quantity and weight estimates only — not structural design, code compliance, or a substitute for an engineer.
- Moisture, gradation and compaction change real weights by 10–20%.
- The result is a planning number for comparing quotes, not a settlement figure.

Sources: `nist-sp811`, `pca-basics`


## [Gravel Driveway Calculator](https://buildcalcs.io/landscaping/gravel-driveway-calculator) — `/landscaping/gravel-driveway-calculator`

One tab, `driveway dimensions`. Two layers: #304 base and #57 surface at their own depths, with a compaction allowance applied to both.

Formulas:

- **Volume per layer**: `V(yd³) = L(ft) × W(ft) × d(in) / (12 × 27) × (1 + c)`
- **Tons per layer**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`
- **Truck loads**: `Loads = max(ceil(total yd³ / 14), ceil(total tons / 20))`

Assumptions:

- #304 base density 2,700 lb/yd³, #57 surface density 2,850 lb/yd³, loose values.
- Compaction allowance applies to both layers; the default 15% follows common two-layer specifications.
- Truck loads assume a 14 cubic yard or 20 short ton load, whichever the total hits first.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Subgrade condition, drainage and compaction method move the real requirement by 20% or more.
- Geotextile, edging, excavation and compaction equipment are excluded.

Sources: `nist-sp811`, `pca-basics`


## [Gravel Driveway Cost Calculator](https://buildcalcs.io/landscaping/gravel-driveway-cost-calculator) — `/landscaping/gravel-driveway-cost-calculator`

One tab, `driveway budget`. Same two-layer tonnage priced by layer, plus delivery, geotextile and edging extras and an optional labour line.

Formulas:

- **Material cost per layer**: `Cost(layer) = tons(layer) × price per ton`
- **Total installed cost**: `Total = material + delivery + extras + labour`
- **Cost per square foot**: `Cost per ft² = total / area(ft²)`

Assumptions:

- #304 base density 2,700 lb/yd³, #57 surface density 2,850 lb/yd³, 15% compaction allowance default.
- Prices are material only unless delivery is entered; labour, geotextile and edging are separate optional lines.
- Price ranges shown on the page are public quote bands, not local measurements.

Limitations:

- Quantity and budget estimates only — not structural design, code compliance, or a substitute for an engineer.
- Site access and subgrade condition can move the total by 30%, and no estimate includes permits or drainage works.
- Replace the default ranges with 2–3 local quotes before relying on the total.

Sources: `nist-sp811`, `pca-basics`


## [Gravel for Walkway](https://buildcalcs.io/landscaping/gravel-for-walkway) — `/landscaping/gravel-for-walkway`

One tab, `walkway dimensions`. Surface depth plus an optional base depth, stone selector for #57 / pea gravel / crushed stone with fines / decomposed granite.

Formulas:

- **Surface volume**: `V(yd³) = L(ft) × W(ft) × d(in) / (12 × 27) × (1 + w)`
- **Surface weight**: `m(tons) = V(yd³) × density(lb/yd³) / 2,000`
- **Bag count**: `Bags = ceil(surface ft³ / 0.5)` in US units

Assumptions:

- Stone densities: #57 2,850 lb/yd³, pea gravel 2,800, crushed stone with fines 2,700, decomposed granite 2,800.
- The optional base layer uses #304 at 2,700 lb/yd³ and is compacted.
- Bag count is for the surface layer only; metric uses 25 kg bags.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- A curved path measured as a rectangle over-orders by 10–15%.
- Edging, fabric and installation labour are excluded.

Sources: `nist-sp811`, `pca-basics`


## [Gravel Cost Calculator](https://buildcalcs.io/landscaping/gravel-cost-calculator) — `/landscaping/gravel-cost-calculator`

Tabs: `price per ton` / `price per cubic yard` / `price per sq ft` (metric: per tonne / per m³ / per m²). Area and depth set the quantity; a quote prices it on the chosen basis and the same cost is printed in all three units.

Formulas:

- **Volume and weight**: `V(yd³) = A(ft²) × d(in) / 12 × 1/27; tons = V(yd³) × density / 2,000`
- **Material cost on any basis**: `Cost = quantity × price per ton, per cubic yard or per square foot`
- **Total with delivery and tax**: `Total = (material cost + delivery) × (1 + tax rate)`

Assumptions:

- Densities are typical dry loose values: #57 2,850 lb/yd³, #304 2,700, pea gravel and river rock 2,800, #3 2,800, riprap 2,600.
- Prices are material only; delivery and sales tax are separate optional inputs.
- Published ranges on the page are public quote bands, not local measurements.

Limitations:

- Quantity and cost estimates only — not structural design, code compliance, or a substitute for an engineer.
- Regional price spread is wide; delivery, minimums and tax are frequently excluded from a headline price.
- Replace the default ranges with 2–3 local quotes before relying on the total.

Sources: `nist-sp811`, `pca-basics`


## [Mulch Calculator](https://buildcalcs.io/landscaping/mulch-calculator) — `/landscaping/mulch-calculator`

One tab, `bed dimensions`. Bed area and depth into cubic yards and bags; bag size selector is 2 / 3 cubic feet (US) or 50 L / 75 L (metric). Mulch does not compact, so no compaction allowance is applied.

Formulas:

- **Mulch volume**: `V(yd³) = L(ft) × W(ft) × d(in) / (12 × 27) × (1 + w)`
- **Bag count**: `Bags = ceil(V(ft³) / bag size in ft³)`
- **Coverage per unit volume**: `Coverage(ft² per yd³) = 27 / (d(in) / 12)`

Assumptions:

- 1 cubic yard = 27 cubic feet; bags are 2 or 3 cubic feet (US) or 50 L / 75 L (metric).
- Mulch does not compact, so no compaction allowance is applied.
- Bag volume is the nominal loose volume printed on the label.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- A curved or irregular bed measured as a rectangle over-orders; mulch settles 20–30% over a season.
- Depths for playground use must follow the product's published fall-height chart.

Sources: `nist-sp811`, `pca-basics`


## [Grass Seed Calculator](https://buildcalcs.io/landscaping/grass-seed-calculator) — `/landscaping/grass-seed-calculator`

Tabs: `length × width` / `total square feet` (metric: total square metres). Grass type and job (new lawn / overseeding) set the species rate; the rate field stays editable so a bag label can override it.

Formulas:

- **Seed weight**: `seed(lb) = area(ft²) / 1,000 × rate(lb per 1,000 ft²) × (1 + waste)`
- **Bag count**: `bags = ceil(seed(lb) / bag(lb))`
- **Coverage per bag**: `coverage(ft²) = bag(lb) / rate(lb per 1,000 ft²) × 1,000`

Assumptions:

- 1 acre = 43,560 ft²; 1 lb = 0.4536 kg; 1 lb per 1,000 ft² = 0.488242 kg per 100 m² (NIST SP 811).
- Species rates (lb per 1,000 ft², new / overseeding): Kentucky bluegrass 2.5 / 1.25, tall fescue 6 / 3, perennial ryegrass 6 / 2.5, fine fescue 4.5 / 2.5, Bermudagrass 1.25 / 0.75, zoysia 1.5 / 0.75, centipede 0.375 / 0.25 — mid-range label values for uncoated seed.
- The waste allowance defaults to 10% (range 0–30%) and is applied to total weight before bag rounding.
- Coated seed needs 1.5–2× the uncoated weight for the same coverage.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Rates vary by cultivar, region and irrigation; the label always wins.
- The tool does not judge germination percentage, soil temperature or climate suitability.

Sources: `nist-sp811`, `pca-basics`


## [Sod Calculator](https://buildcalcs.io/landscaping/sod-calculator) — `/landscaping/sod-calculator`

Tabs: `rectangle` / `circle` / `triangle` / `total square feet`. Area is converted to square feet (or m²), the waste allowance is applied, then pieces and pallets are rounded up.

Formulas:

- **Sod area**: `sod_area = area × (1 + waste)`
- **Rolls and pallets**: `rolls = ceil(sod_area / roll_area); pallets = ceil(sod_area / pallet_area)`
- **Costs**: `material cost = sod_area × price per ft²; installed = sod_area × (price + labor) + delivery`

Assumptions:

- 1 acre = 43,560 ft²; 1 sq yd = 9 ft²; 1 m² = 10.7639 ft² (NIST SP 811).
- Default roll 10 sq ft (2.5 × 4 ft), default pallet 450 sq ft; metric rolls are 1 m² and pallets 40 m².
- Waste defaults to 5% (range 0–20%).
- Pallet weight 1,500–2,500 lb (0.7–1.1 t), used only for the delivery line.
- Prices are editable defaults, not live quotes.

Limitations:

- Quantity and budget estimates only — not structural design, code compliance, or a substitute for an engineer.
- Roll and pallet sizes are supplier-specific; area is treated as flat and simple in shape.
- Soil prep, old lawn removal and irrigation are excluded; the tool does not judge soil quality, drainage or species suitability.

Sources: `nist-sp811`, `pca-basics`


## [Topsoil Calculator](https://buildcalcs.io/landscaping/topsoil-calculator) — `/landscaping/topsoil-calculator`

Tabs: `length × width` / `total square feet`. Volume is area × depth with depth converted to feet; cubic feet, cubic yards or cubic metres and bags derive from the same volume, with the compaction allowance applied before rounding.

Formulas:

- **Volume**: `cu_yd = area(ft²) × depth(in) / 12 / 27; cu_ft = area(ft²) × depth(in) / 12`
- **Order volume with allowance**: `order = net × (1 + compaction allowance)`
- **Bags and weight**: `bags = ceil(order(ft³) / bag volume(ft³)); weight = order(ft³) × density(lb/ft³)`

Assumptions:

- 1 cu yd = 27 cu ft = 0.7646 m³; 1 in = 25.4 mm (NIST SP 811).
- Bag volumes: 40 lb ≈ 0.75 cu ft, 1 cu ft bag = 1.00, 2 cu ft bag = 2.00; metric 25 L / 50 L / 70 L.
- Densities: screened topsoil 1,430 kg/m³, topsoil-compost blend 1,400 kg/m³, fill dirt 1,600 kg/m³.
- Bulk density 2,200–2,600 lb per cubic yard, used only for the weight line.
- The allowance defaults to 10% (range 0–30%) and is applied to volume, not to depth.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Moisture, organic content and screening change weight and settled volume, so deliveries vary by load.
- The tool does not test soil quality, pH or drainage, and does not decide whether your subsoil needs amendment.

Sources: `nist-sp811`, `pca-basics`


## [Sand Calculator](https://buildcalcs.io/landscaping/sand-calculator) — `/landscaping/sand-calculator`

Tabs: `length × width` / `total square feet`. Sand type sets a density (or a custom density is entered); bags use the selected bag size, and joints are deliberately left out.

Formulas:

- **Volume**: `cu_yd = area(ft²) × depth(in) / 12 / 27; cu_ft = cu_yd × 27`
- **Weight and tons**: `tons = cu_yd × density(lb/ft³) × 27 / 2,000`
- **Bags**: `bags = ceil(cu_ft × (1 + waste) / bag volume(ft³))`

Assumptions:

- 1 cubic yard = 27 cubic feet = 0.7646 m³; 1 short ton = 2,000 lb (NIST SP 811).
- Dry sand density 100 lb/ft³ (1,600 kg/m³); wet sand 115 lb/ft³ (2,900–3,100 lb/cu yd).
- 50 lb bag = 0.5 cu ft; 60 lb bag = 0.6 cu ft; metric 15 L / 20 L / 30 L.
- The waste allowance defaults to 5% (range 0–30%) and is applied to volume before bag rounding.
- Joint sand is not calculated from the bedding volume — it uses the bag-per-area figure (roughly one 50 lb bag per 80–100 sq ft).

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Moisture content changes weight by up to 15%, and gradation changes how sand compacts.
- The tool does not design a pavement section, check drainage or calculate the aggregate base layer.

Sources: `nist-sp811`, `pca-basics`


## [Pea Gravel Calculator](https://buildcalcs.io/landscaping/pea-gravel-calculator) — `/landscaping/pea-gravel-calculator`

Tabs: `length × width` / `total square feet`. Application presets set the depth (path 2 in, driveway 3 in, beds 2 in, play area 9 in, dry creek 3 in); stone size drives the density.

Formulas:

- **Volume**: `cu_yd = area(ft²) × depth(in) / 12 / 27`
- **Tons and bags**: `tons = cu_yd × tons per cu yd; bags = ceil(cu_ft × (1 + waste) / bag volume(ft³))`
- **Coverage per ton**: `coverage per ton = 324 / depth(in) / 1.4`

Assumptions:

- 1 cubic yard = 27 cubic feet = 0.7646 m³; 1 short ton = 2,000 lb (NIST SP 811).
- Stone sizes: ⅜ in 1.35 short tons per cubic yard, ½ in 1.40, ⅝ in 1.40 — about 105 lb/ft³ (1,680 kg/m³), dry.
- 0.5 cu ft bag = 1.0 cu ft per two bags; the form uses 0.5 cu ft for the standard 50 lb bag; metric 15 L / 30 L.
- The waste allowance defaults to 10% (range 0–30%) and is applied to volume before bag rounding.
- Coverage figures are loose spread depth over a flat surface.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Density varies with moisture and gradation, so a supplier's weighed tonnage is the authority.
- The tool does not design a driveway section, check drainage or rate fall protection for a specific play structure.

Sources: `nist-sp811`, `pca-basics`


## [River Rock Calculator](https://buildcalcs.io/landscaping/river-rock-calculator) — `/landscaping/river-rock-calculator`

Tabs: `length × width` / `total square feet`. Rock size sets the density; volume comes from area × depth, and tons, bags and coverage per ton derive from that volume with one waste allowance.

Formulas:

- **Volume**: `cu_yd = area(ft²) × depth(in) / 12 / 27`
- **Tons**: `tons = cu_yd × density(short tons per cu yd)`
- **Bags**: `bags = ceil(cu_ft × (1 + waste) / bag volume(ft³))`; bulk 1-ton bags count `ceil(tons × (1 + waste))`

Assumptions:

- 1 cubic yard = 27 cubic feet = 0.7646 m³; 1 short ton = 2,000 lb (NIST SP 811).
- Densities by rock size: ¾–1½ in 1.30 short tons per cu yd, 1½–3 in 1.25, 3–5 in 1.15, 5–8 in cobble 1.05.
- 0.5 cu ft bag = 54 bags per cubic yard; 1-ton bulk bag = about 0.8 cu yd; metric 15 L / 30 L.
- Waste allowance defaults to 10% (range 0–30%) for decorative beds and dry creeks.
- Depth is the finished spread depth.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Rock shape, moisture and how tightly the stones nest move the tons-per-yard figure by up to 10%.
- The tool does not size a retaining structure, design drainage, or calculate how much stone a slope will hold.

Sources: `nist-sp811`, `pca-basics`


## [Fill Dirt Calculator](https://buildcalcs.io/landscaping/fill-dirt-calculator) — `/landscaping/fill-dirt-calculator`

Tabs: `length × width` / `total square feet`. Volume comes from area × depth; the compaction allowance converts compacted volume to loose yards, and tons and loads derive from the loose figure.

Formulas:

- **Compacted volume**: `cu_yd = area(ft²) × depth(in) / 12 / 27`
- **Loose yards to order**: `loose = compacted × (1 + compaction allowance)`
- **Tons and loads**: `tons = loose × density(short tons per cu yd); loads = ceil(loose / load size)`

Assumptions:

- 1 cubic yard = 27 cubic feet = 0.7646 m³; 1 short ton = 2,000 lb (NIST SP 811).
- Compaction allowance defaults to 20% (range 0–40%; typical subsoil 15–25%).
- Densities: fill dirt 2,400 lb/cu yd (1.2 short tons), topsoil 2,100 lb/cu yd (1.05), screened fill 2,600 lb/cu yd (1.3).
- Load sizes: 6–8 cu yd trailer, 10–14 cu yd standard dump, 20 cu yd tandem; metric 5 / 7.5 / 10 / 15 m³.
- Volume assumes a level, uncompacted surface with vertical sides; sloped or battered fills need more.

Limitations:

- Quantity estimates only — not structural design, code compliance, or a substitute for an engineer.
- Soil type, moisture at delivery and how well each lift is compacted all move the allowance by several percent.
- The tool does not test bearing capacity, design a retaining wall, or account for unsuitable soil found in the excavation.

Sources: `nist-sp811`, `pca-basics`
