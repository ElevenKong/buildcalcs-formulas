/**
 * Reference implementation of the calculator branches published on buildcalcs.io:/n * nine geometry branches (calculateEstimate) and five tabbed price / bag tools
 * (calculateTool).
 *
 * This is a plain, dependency-free ES module so anyone can clone the repository and
 * verify the published numbers with `node --test`. The arithmetic is kept identical
 * to the site's calculation kernel; buildcalcs.io remains the source of truth for
 * page copy and displayed results.
 *
 * Unit conventions (inputs are normalized by the caller before reaching here):
 * - lengths are ft, linear dimensions are in, rates are $/yd³ or $/ft²
 * - volumes are computed in cubic feet, then ÷27 for yd³ and
 *   ×0.028316846592 for m³
 * - for post holes, depth stays in inches and is divided by 12 here
 */

/** 1 cubic foot = 0.028316846592 m³ (exact definition) */
export const CUBIC_FT_TO_M3 = 0.028316846592;
/** 1 yd³ = 27 cubic feet (definition) */
export const CU_FT_PER_YD = 27;
/** UK/Australia dry-mix bag yields, m³ */
export const KG25_BAG_M3 = 0.0117;
export const KG20_BAG_M3 = 0.00936;
/** Blocks laid per 80 lb mortar bag (midpoint of the published 30–35 range) */
export const BLOCKS_PER_MORTAR_BAG = 32;
/** Blocks per 25 kg mortar bag: weight ratio of 32 blocks per 80 lb (~36.29 kg) */
export const BLOCKS_PER_25KG_MORTAR_BAG = 22;
/** 1 lb = 0.45359237 kg (exact definition), for metric bar-weight display */
export const LB_TO_KG = 0.45359237;
/** 1 ft = 0.3048 m (exact definition), for metric bar-length display */
export const FT_TO_M = 0.3048;
/** Stock length of a reinforcing bar, ft */
export const STICK_LENGTH_FT = 20;
/** 1 m² = 0.09290304 ft² (exact definition), for metric area-price display */
export const M2_PER_FT2 = 0.09290304;
/** 1 m³ = 1.30795061931439 yd³, for metric volume-price display */
export const M3_PER_YD3 = 1.30795061931439;
/** 1 yd³ = 0.764554857984 m³, for converting a volume itself (opposite direction) */
export const YD3_TO_M3 = 1 / M3_PER_YD3;
/** Illustrative ready-mix rate used only for the bag-versus-truck comparison, $/yd³ */
export const ILLUSTRATIVE_READY_MIX_RATE = 165;
/** Published retail bag yields, cubic feet (Quikrete Concrete Mix No. 1101 data sheet) */
export const BAG_YIELDS_US = {
  "40": 0.3,
  "50": 0.375,
  "60": 0.45,
  "80": 0.6,
  "90": 0.675,
};
/** UK/Australia dry-mix bag yields, m³ */
export const BAG_YIELDS_METRIC = {
  "20": KG20_BAG_M3,
  "25": KG25_BAG_M3,
};

/** Standard unit weights by bar number, lb/ft (table values, not computed) */
export const REBAR_WEIGHT = {
  "3": 0.376,
  "4": 0.668,
  "5": 1.043,
  "6": 1.502,
  "7": 2.044,
  "8": 2.67,
  "9": 3.4,
  "10": 4.303,
  "11": 5.313,
  "14": 7.65,
  "18": 13.6,
};

/** Regional bag-size caveat shown when metric results are displayed */
export const BAG_MARKET_NOTE =
  "kg bag counts use UK/Australia dry-mix yields (20 kg ≈ 0.0094 m³, 25 kg ≈ 0.0117 m³); local bag sizes and yields vary. In the UK and Australia ready-mix is ordered by the cubic metre — check the bag weight on the shelf before ordering.";

/** Display a number with thousands separators and at most two decimals. */
export const display = (v) =>
  v.toLocaleString("en-US", { maximumFractionDigits: 2 });

/**
 * Round a count up with a floating-point tolerance.
 * A bare Math.ceil adds a unit whenever the exact result is an integer but the
 * binary arithmetic lands just above it: 1.2 m at 300 mm gives
 * 4.000000000000001 spaces, which would become 5 and add a bar. The tolerance
 * scales with magnitude to cover wider ulps at large counts.
 */
export const ceilCount = (x) =>
  Math.ceil(x - Math.max(1e-9, Math.abs(x) * 1e-12));

/**
 * The single calculation entry point. Pure: no network, DOM or framework dependency.
 *
 * ctx = {
 *   unitSystem: "us" | "metric",
 *   values: { length, width, thick, diameter, depth, ... },  // already normalized
 *   flags: { home, block, cost, steel, tube, holes, mix, isHole, round },
 *   shape, direction, bar, post, morePiers, priced, tool, tab, bagSize
 * }
 *
 * `tool` selects the tabbed price / bag calculators; without it the nine
 * geometry branches below run exactly as before.
 */
export function calculateEstimate(ctx) {
  if (ctx.tool) {
    return calculateTool(ctx);
  }
  const { unitSystem, values, flags, direction, bar, post, morePiers, priced } =
    ctx;
  const { home, block, cost, steel, tube, holes, mix, isHole, round } = flags;
  const v = (key) => values[key] ?? 0;

  const bag = (volume, yieldFt) => ceilCount(volume / yieldFt);
  const bagM3 = (volumeM3, yieldM3) => ceilCount(volumeM3 / yieldM3);

  const result = [];
  const add = (key, value, unit) =>
    result.push([key, `${display(value)} ${unit}`.trim()]);
  const money = (key, value) => result.push([key, `$${display(value)}`]);

  /**
   * Volume rows use one unit per system; the unit is carried by the value,
   * never repeated in the label. US orders in yd³ and shows bag-basis ft³;
   * metric uses m³ throughout.
   */
  const addVol = (label, cubicFeet, kind) => {
    if (unitSystem === "metric") {
      add(label, cubicFeet * CUBIC_FT_TO_M3, "m³");
    } else if (kind === "order") {
      add(label, cubicFeet / CU_FT_PER_YD, "yd³");
    } else {
      add(label, cubicFeet, "ft³");
    }
  };

  /** Order-quantity row; metric also lists net volume when waste was applied. */
  const addVolume = (
    cubicFeet,
    label = "Concrete volume",
    netCubicFeet = cubicFeet,
  ) => {
    addVol(label, cubicFeet, "order");
    if (unitSystem === "metric" && netCubicFeet !== cubicFeet) {
      addVol("Net volume", netCubicFeet, "order");
    }
  };

  /** Bag rows use only the current system's sizes, lightest bag first. */
  const addBags = (cubicFeet, usSizes) => {
    if (unitSystem === "metric") {
      const volumeM3 = cubicFeet * CUBIC_FT_TO_M3;
      add("20 kg bags", bagM3(volumeM3, KG20_BAG_M3), "bags");
      add("25 kg bags", bagM3(volumeM3, KG25_BAG_M3), "bags");
      return;
    }
    for (const [label, yieldFt] of usSizes) {
      add(label, bag(cubicFeet, yieldFt), "bags");
    }
  };

  const fail = (error) => ({ rows: [], error, note: "", bagNote: "" });
  const finish = (note) => ({
    rows: result,
    error: "",
    note,
    bagNote:
      unitSystem === "metric" && result.some(([label]) => /bags/i.test(label))
        ? BAG_MARKET_NOTE
        : "",
  });

  // Rectangular volume: thickness is entered in inches and divided by 12.
  const feet = (v("length") * v("width") * v("thick")) / 12;
  // Waste is entered as a percentage, e.g. 5 means +5%.
  const factor = 1 + v("waste") / 100;
  let note = "";

  if (steel) {
    /**
     * Rebar:
     *   runs(span) = ceil(span(in) / spacing(in)) + 1
     *   total length = (runs(width) × length + runs(length) × width) × (1 + lap%)
     *   sticks = ceil(total length / 20)
     *   weight = total length × unit weight (lb/ft)
     */
    const runs = (span) => ceilCount((span * 12) / v("spacing")) + 1;
    // Bars running along the length are spaced across the width.
    const along = runs(v("width"));
    // The perpendicular direction is zero when only one way is specified.
    const across = direction === "Both ways" ? runs(v("length")) : 0;
    const length =
      (along * v("length") + across * v("width")) * (1 + v("lap") / 100);
    const sticks = ceilCount(length / STICK_LENGTH_FT);
    add("Total bar length", unitSystem === "metric" ? length * FT_TO_M : length, unitSystem === "metric" ? "m" : "linear ft");
    add("Bars to cut", along + across, "pieces");
    add(`#${bar} stock (20 ft)`, sticks, "sticks");
    add("Total weight", length * (REBAR_WEIGHT[bar] ?? 0) * (unitSystem === "metric" ? LB_TO_KG : 1), unitSystem === "metric" ? "kg" : "lb");
    if (priced) money("Estimated cost", sticks * v("price"));
    note =
      "Bar count comes from total length, not a cut list — check individual cuts and lap locations before ordering.";
  } else if (block) {
    /**
     * Masonry units:
     *   net blocks = ceil(length × height × 1.125)
     *   order = ceil(net × waste factor)
     *   mortar bags = ceil(order / 32)
     *   blocks per course = ceil(length(in) / 16)
     */
    const net = ceilCount(v("length") * v("height") * 1.125);
    const order = ceilCount(net * factor);
    add("Blocks with waste", order, "blocks");
    add("Net block count", net, "blocks");
    if (unitSystem === "metric") {
      add("Mortar (25 kg)", ceilCount(order / BLOCKS_PER_25KG_MORTAR_BAG), "bags");
    } else {
      add("Mortar (80 lb)", ceilCount(order / BLOCKS_PER_MORTAR_BAG), "bags");
    }
    add("Blocks per course", ceilCount((v("length") * 12) / 16), "blocks");
  } else if (cost) {
    /**
     * Installed cost:
     *   concrete = (volume / 27) × waste factor × $/yd³
     *   labor = area × $/ft², base and delivery are separate
     *   unit rate = total / area
     */
    const area = v("length") * v("width");
    const material = (feet / CU_FT_PER_YD) * factor * v("material");
    const labor = area * v("labor");
    const base = area * v("base");
    const total = material + labor + base + v("delivery");
    addVolume(feet * factor, "Concrete volume", feet);
    money("Estimated installed cost", total);
    money("Concrete", material);
    money("Labor", labor);
    money("Base & forms", base);
    money("Delivery", v("delivery"));
    money("Price per square foot", total / area);
  } else {
    /**
     * Volume branches (home / slab / yard / quikrete / post hole / sonotube):
     *   rectangular: L × W × T(in) / 12 × waste factor
     *   circular:    area = π × (diameter/24)²
     */
    let volume = feet * factor;
    if (round) {
      const diameter = v("diameter");
      const area = Math.PI * (diameter / 24) ** 2;
      // Hole depth is entered in inches; pier depth is already in feet.
      const depthFt = isHole ? v("depth") / 12 : v("depth");
      const gross = area * depthFt;
      let displaced = 0;
      if (isHole) {
        // A round post is checked by diameter; a square one by its diagonal.
        const span =
          post === "Round"
            ? v("postDiameter")
            : Math.hypot(v("postWidth"), v("postDepth"));
        if (post !== "None" && span >= diameter) {
          return fail("The post must fit inside the hole. Check its dimensions.");
        }
        displaced =
          post === "Square"
            ? ((v("postWidth") * v("postDepth")) / 144) * depthFt
            : post === "Round"
              ? Math.PI * (v("postDiameter") / 24) ** 2 * depthFt
              : 0;
      }
      // `per` is the net volume of one hole/pier; the order uses per × count.
      const per = gross - displaced;
      volume = per * v("count");
      if (isHole) {
        addVol("Hole volume", gross, "detail");
        addVol("Minus post", displaced, "detail");
        addVol("Concrete per hole", per, "detail");
        // Bag counts are rounded up on the total, not once per hole.
        addBags(per, [
          ["50 lb bags per hole", 0.375],
          ["80 lb bags per hole", 0.6],
        ]);
        addVolume(volume, "Total concrete");
        if (unitSystem === "us") {
          addVol("Volume for bags", volume, "detail");
        }
        addBags(volume, [
          ["Total 50 lb bags", 0.375],
          ["Total 80 lb bags", 0.6],
        ]);
        if (priced) money("Estimated bag cost", bag(volume, 0.375) * v("price"));
        if (!displaced) note = "No post? You only need the hole volume.";
      }
      if (tube) {
        // Additional piers arrive already normalized in the caller's units.
        for (const pier of morePiers) {
          volume += Math.PI * (pier.diameter / 24) ** 2 * pier.depth * pier.count;
        }
        add("Cross-section", area, "square feet");
        addVol("Volume per pier", per, "detail");
        addBags(per, [
          ["60 lb bags per pier", 0.45],
          ["80 lb bags per pier", 0.6],
        ]);
        addVolume(volume, "Total concrete");
        if (priced) money("Estimated cost (80 lb)", bag(volume, 0.6) * v("price"));
      }
    }
    // Hole results already include a total; slab/piers get the standard rows.
    if (!isHole) {
      addVolume(volume, "Concrete volume", feet);
      if (unitSystem === "us") {
        addVol("Volume for bags", volume, "detail");
      }
      addBags(volume, [
        ["60 lb bags", 0.45],
        ["80 lb bags", 0.6],
        ...(mix
          ? [
              ["40 lb bags", 0.3],
              ["50 lb bags", 0.375],
              ["90 lb bags", 0.675],
            ]
          : []),
      ]);
      if (mix && priced) money("Estimated cost (80 lb)", bag(volume, 0.6) * v("price"));
      if (home) {
        result.push([
          "Ready-mix material",
          `$${display((volume / CU_FT_PER_YD) * 130)}–$${display((volume / CU_FT_PER_YD) * 180)}`,
        ]);
      }
      note =
        "Volume includes the waste allowance above; bag counts are rounded up after totaling the pour.";
    }
  }
  return finish(note);
}

/* ------------------------------------------------------------------ */
/* Tabbed tools: four cost pages and the bags-per-yard page            */
/*                                                                    */
/* Same unit conventions as the branches above: values arrive already  */
/* normalized to ft / in / $per yd³ / $per ft². Only the output labels */
/* switch between US and metric units, and the two systems are never   */
/* mixed in one result set.                                            */
/* ------------------------------------------------------------------ */

/** Area-price row label for the current unit system. */
const areaPriceLabel = (metric) =>
  metric ? "Price per m²" : "Price per ft²";
/** Volume-price row label for the current unit system. */
const volumePriceLabel = (metric) =>
  metric ? "Price per m³" : "Price per yd³";

/**
 * Tabbed-tool entry point. Pure, like calculateEstimate.
 *
 * ctx adds: tool ("cost-per-yard" | "price-calculator" | "price-per-sq-ft" |
 * "project-cost" | "bags-per-yard"), tab (the selected tab id) and bagSize
 * ("40"…"90" in US units, "20" / "25" in metric).
 */
export function calculateTool(ctx) {
  const { unitSystem, values, tool, tab = "", bagSize } = ctx;
  const metric = unitSystem === "metric";
  const v = (key) => values[key] ?? 0;
  const rows = [];

  const push = (label, value) => rows.push([label, value]);
  const num = (label, value, unit) =>
    push(label, `${display(value)} ${unit}`.trim());
  const cash = (label, value) => push(label, `$${display(value)}`);
  const cashRange = (label, low, high) =>
    push(label, `$${display(low)} – $${display(high)}`);
  const unitPrice = (label, value, unit) =>
    push(label, `$${display(value)}/${unit}`);
  /** Volume row: yd³ under US units, m³ under metric — never both. */
  const volumeRow = (label, cubicFeet) =>
    num(
      label,
      metric ? cubicFeet * CUBIC_FT_TO_M3 : cubicFeet / CU_FT_PER_YD,
      metric ? "m³" : "yd³",
    );
  /** Total ÷ normalized area, reported per m² or per ft². */
  const perArea = (total, areaFt2) =>
    areaFt2 > 0 ? total / (metric ? areaFt2 * M2_PER_FT2 : areaFt2) : 0;
  /** Total ÷ normalized volume, reported per m³ or per yd³. */
  const perVolume = (total, cubicFeet) => {
    const volume = metric
      ? cubicFeet * CUBIC_FT_TO_M3
      : cubicFeet / CU_FT_PER_YD;
    return volume > 0 ? total / volume : 0;
  };

  if (tool === "cost-per-yard") {
    // Material line only, plus three optional plant fees the user can switch on.
    const volumeFt3 =
      tab === "volume"
        ? v("volume") * CU_FT_PER_YD
        : (v("length") * v("width") * v("thick")) / 12;
    const material = (volumeFt3 / CU_FT_PER_YD) * v("rate");
    const fees = v("shortLoad") + v("delivery") + v("pump");
    volumeRow("Concrete volume", volumeFt3);
    cash("Material cost", material);
    if (v("shortLoad") > 0) cash("Short-load fee", v("shortLoad"));
    if (v("delivery") > 0) cash("Delivery fee", v("delivery"));
    if (v("pump") > 0) cash("Pump fee", v("pump"));
    const total = material + fees;
    cash("Total", total);
    if (tab !== "volume") {
      unitPrice(
        metric ? "Cost per m²" : "Cost per ft²",
        perArea(total, v("length") * v("width")),
        metric ? "m²" : "ft²",
      );
    }
    return {
      rows,
      error: "",
      note:
        "Material cost is the volume multiplied by the rate you entered; the fees above are added on top.",
      bagNote: "",
    };
  }

  if (tool === "price-calculator") {
    // Area path multiplies footprint by $/ft²; volume path multiplies yards by $/yd³.
    const areaFt2 = v("length") * v("width");
    const volumeFt3 = (areaFt2 * v("thick")) / 12;
    const waste = v("waste");
    const orderFt3 = volumeFt3 * (1 + waste / 100);
    volumeRow("Concrete volume (net)", volumeFt3);
    if (waste > 0) {
      volumeRow(`Concrete volume with ${display(waste)}% waste`, orderFt3);
    }
    const total =
      tab === "area"
        ? areaFt2 * v("priceSqFt")
        : (orderFt3 / CU_FT_PER_YD) * v("rate");
    cash("Material cost", total);
    unitPrice(areaPriceLabel(metric), perArea(total, areaFt2), metric ? "m²" : "ft²");
    unitPrice(
      volumePriceLabel(metric),
      perVolume(total, orderFt3),
      metric ? "m³" : "yd³",
    );
    return {
      rows,
      error: "",
      note:
        "Material only — placing labour, base and forms, reinforcement, plant fees and taxes are excluded.",
      bagNote: "",
    };
  }

  if (tool === "price-per-sq-ft") {
    // The bridge between a per-yard and a per-square-foot price is coverage.
    const thickFt = v("thick") / 12;
    const coverFt2 = thickFt > 0 ? CU_FT_PER_YD / thickFt : 0;
    num(
      "Coverage",
      metric ? (coverFt2 * M2_PER_FT2) / YD3_TO_M3 : coverFt2,
      metric ? "m²/m³" : "ft²/yd³",
    );
    const sizes = metric
      ? [
          [3, 3],
          [3.6, 3.6],
          [6, 6],
        ]
      : [
          [10, 10],
          [12, 12],
          [20, 20],
        ];
    const sizeLabel = ([l, w]) => `${display(l)} × ${display(w)} ${metric ? "m" : "ft"}`;
    const sizeAreaFt2 = ([l, w]) => (metric ? (l * w) / M2_PER_FT2 : l * w);
    const perFt2 =
      tab === "area"
        ? v("priceSqFt")
        : coverFt2 > 0
          ? v("rate") / coverFt2
          : 0;
    const perYd3 = perFt2 * coverFt2;
    unitPrice(
      areaPriceLabel(metric),
      metric ? perFt2 / M2_PER_FT2 : perFt2,
      metric ? "m²" : "ft²",
    );
    unitPrice(
      volumePriceLabel(metric),
      metric ? perYd3 * M3_PER_YD3 : perYd3,
      metric ? "m³" : "yd³",
    );
    for (const size of sizes) {
      cash(`Material, ${sizeLabel(size)}`, sizeAreaFt2(size) * perFt2);
    }
    const installed = v("installed");
    if (installed > 0) {
      for (const size of sizes) {
        cash(`Installed, ${sizeLabel(size)}`, sizeAreaFt2(size) * installed);
      }
    }
    return {
      rows,
      error: "",
      note: metric
        ? "Coverage is 1 ÷ thickness in metres: a thicker slab always covers less area per m³ of concrete."
        : "Coverage is 27 ÷ thickness in feet: a thicker slab always covers less area per yd³ of concrete.",
      bagNote: "",
    };
  }

  if (tool === "project-cost") {
    // Project type sets the geometry; a footing is priced per linear foot instead.
    const footing = tab === "footing";
    const areaFt2 = v("length") * v("width");
    const volumeFt3 = footing
      ? v("length") * (v("trenchWidth") / 12) * (v("trenchDepth") / 12)
      : (areaFt2 * v("thick")) / 12;
    const mid = footing
      ? v("length") * v("installedLinear")
      : areaFt2 * v("installed");
    volumeRow("Concrete volume", volumeFt3);
    cash("Installed cost", mid);
    cashRange("Range (±20%)", mid * 0.8, mid * 1.2);
    cash(
      "Concrete material (illustrative)",
      (volumeFt3 / CU_FT_PER_YD) * ILLUSTRATIVE_READY_MIX_RATE,
    );
    if (footing) {
      unitPrice(
        metric ? "Installed per linear m" : "Installed per linear ft",
        metric ? v("installedLinear") / FT_TO_M : v("installedLinear"),
        metric ? "m" : "ft",
      );
    } else {
      unitPrice(
        metric ? "Installed per m²" : "Installed per ft²",
        metric ? v("installed") / M2_PER_FT2 : v("installed"),
        metric ? "m²" : "ft²",
      );
    }
    return {
      rows,
      error: "",
      note:
        "The range is ±20% around the installed rate you entered. The concrete line uses the site's illustrative ready-mix rate, not a local quote.",
      bagNote: "",
    };
  }

  if (tool === "bags-per-yard") {
    // Bag size follows the unit system: 40–90 lb in US units, 20 / 25 kg in metric.
    const size = bagSize || (metric ? "25" : "80");
    const yieldFt3 = metric
      ? (BAG_YIELDS_METRIC[size] ?? KG25_BAG_M3) / CUBIC_FT_TO_M3
      : (BAG_YIELDS_US[size] ?? 0.6);
    const netFt3 =
      tab === "volume"
        ? v("volume") * CU_FT_PER_YD
        : (v("length") * v("width") * v("thick")) / 12;
    const waste = v("waste");
    const orderFt3 = netFt3 * (1 + waste / 100);
    volumeRow("Concrete volume (net)", netFt3);
    if (waste > 0) volumeRow(`Volume with ${display(waste)}% waste`, orderFt3);
    const bags = yieldFt3 > 0 ? ceilCount(orderFt3 / yieldFt3) : 0;
    num(metric ? `${size} kg bags` : `${size} lb bags`, bags, "bags");
    const perUnit = metric
      ? 1 / (BAG_YIELDS_METRIC[size] ?? KG25_BAG_M3)
      : CU_FT_PER_YD / yieldFt3;
    num(metric ? "Bags per m³" : "Bags per yd³", Math.round(perUnit), "bags");
    const priced = ctx.priced && v("price") > 0;
    if (priced) {
      cash("Bag material cost", bags * v("price"));
      cash(
        "Ready-mix at illustrative rate",
        (orderFt3 / CU_FT_PER_YD) * ILLUSTRATIVE_READY_MIX_RATE,
      );
    }
    return {
      rows,
      error: "",
      note: priced
        ? metric
          ? "Bag counts round up on the total pour. Bagged concrete usually costs two to three times the ready-mix rate per m³; the comparison uses the site's illustrative $216/m³ rate, not a quote."
          : "Bag counts round up on the total pour. Bagged concrete usually costs two to three times the ready-mix rate per yd³; the comparison uses the site's illustrative $165/yd³ rate, not a quote."
        : "Bag counts round up on the total pour, not per rectangle. Check the yield printed on the bag you actually buy.",
      bagNote: "",
    };
  }

  return { rows: [], error: "Unknown calculator.", note: "", bagNote: "" };
}
