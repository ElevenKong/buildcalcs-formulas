/**
 * Reference implementation of the material tools published on buildcalcs.io:
 * the stone calculator, cement calculator, concrete weight calculator, mortar
 * calculator, concrete curb calculator and the slab-thickness inline calculator.
 *
 * Dependency-free ES modules, the same arithmetic as the site, verified by
 * `node --test`. Inputs are entered in the current unit system (US customary:
 * ft / in / yd³ / lb / short tons, or metric: m / mm / m³ / kg / tonnes); each
 * function converts to base units, runs the same formula as the site, and
 * returns results in the requested unit system only.
 */

import { ceilCount } from "./calculations.mjs";

/* Exact conversion factors */
export const FT_TO_M = 0.3048;
export const IN_TO_MM = 25.4;
export const CU_FT_PER_YD = 27;
export const CU_FT_TO_M3 = 0.028316846592;
export const M2_PER_FT2 = 0.09290304;
export const LB_TO_KG = 0.45359237;
export const YD3_TO_M3 = 0.764554857984;
/** 1 lb/ft³ in kg/m³ */
export const LB_FT3_TO_KG_M3 = 16.01846337396014;
export const GAL_PER_FT3 = 7.48051948051948;
export const L_PER_FT3 = 28.316846592;
export const LB_PER_SHORT_TON = 2000;
export const LB_PER_GAL_WATER = 8.34;
/** 25 kg dry-mix bag yield in m³ (UK/Australia retail convention) */
export const KG25_BAG_M3 = 0.0117;

/* Stone densities in lb/yd³, typical dry loose values */
export const STONE_DENSITY_LB_YD3 = {
  "57": 2850,
  "304": 2900,
  "3": 2800,
  pea: 2800,
  river: 2800,
  screenings: 2700,
};
export const COMPACTION_STONES = new Set(["304", "screenings"]);
export const COMPACTION_FACTOR = 1.22;

/* Cement/cement bag yields in ft³ */
export const CEMENT_US_BAG_YIELD_FT3 = {
  "94": 1.0,
  "80": 0.85,
  "60": 0.64,
  "50": 0.53,
};
export const CEMENT_METRIC_BAG_YIELD_FT3 = {
  "25": (25 / LB_TO_KG / 94) * 1.0,
  "50": (50 / LB_TO_KG / 94) * 1.0,
};

export const MIX_RATIOS = {
  "1:2:3": [1, 2, 3],
  "1:2:4": [1, 2, 4],
  "1:3:3": [1, 3, 3],
  "1:3:4": [1, 3, 4],
  "1:4:8": [1, 4, 8],
};

/* Concrete mix densities: US lb/ft³ and metric kg/m³ */
export const MIX_DENSITY = {
  normalReinforced: { us: 150, metric: 2400 },
  normalPlain: { us: 145, metric: 2320 },
  lightweight: { us: 105, metric: 1680 },
  heavyweight: { us: 200, metric: 3200 },
};

/* Mortar per ft² of wall at a 3/8 in joint */
export const MORTAR_PER_FT2 = {
  "4": 0.015,
  "8": 0.02,
  "12": 0.03,
  brick: 0.045,
};
/** Mortar bag yields in ft³ by bag size and unit system */
export const MORTAR_BAG_YIELD = {
  "80": { us: 0.7, metric: 0.7 },
  "60": { us: 0.53, metric: 0.53 },
  "25": { us: 0.48, metric: 0.48 },
  "50": { us: 0.96, metric: 0.96 },
};

/* Weight units */
const WEIGHT_UNIT_TO_LB = {
  lb: 1,
  "short-ton": LB_PER_SHORT_TON,
  kg: 1 / LB_TO_KG,
  tonne: 1000 / LB_TO_KG,
};

const defaultWeightUnit = (system) => (system === "metric" ? "kg" : "lb");

/** Convert a displayed value → base units (ft / in / ft² / ft³ / lb/ft³ / lb). */
const toBase = (value, kind, system, weightUnit) => {
  switch (kind) {
    case "length":
      return system === "metric" ? value / FT_TO_M : value;
    case "small":
      return system === "metric" ? value / IN_TO_MM : value;
    case "area":
      return system === "metric" ? value / M2_PER_FT2 : value;
    case "volume":
      return system === "metric" ? value / CU_FT_TO_M3 : value * CU_FT_PER_YD;
    case "density":
      return system === "metric" ? value / LB_FT3_TO_KG_M3 : value;
    case "weight":
      return value * WEIGHT_UNIT_TO_LB[weightUnit ?? defaultWeightUnit(system)];
    default:
      return value;
  }
};

const num = (value, fallback = 0) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const str = (value, fallback) => (typeof value === "string" && value ? value : fallback);

/** Format with at most `digits` decimals, matching the site's `display()` helper. */
export const fmt = (value, digits = 2) =>
  Number.isFinite(value)
    ? value.toLocaleString("en-US", { maximumFractionDigits: digits })
    : "—";

/* ------------------------------------------------------------------ */
/* Stone                                                              */
/* ------------------------------------------------------------------ */

/**
 * Stone volume, weight and coverage.
 * values: shape ("rectangle" | "circle"), length, width, diameter, depth,
 * stone (key of STONE_DENSITY_LB_YD3), waste (%), compaction (boolean).
 */
export const stoneEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const shape = str(values.shape, "rectangle");
  const depthIn = toBase(num(values.depth), "small", system);
  const areaFt2 =
    shape === "circle"
      ? Math.PI * (toBase(num(values.diameter), "length", system) / 2) ** 2
      : toBase(num(values.length), "length", system) *
        toBase(num(values.width), "length", system);
  const stone = str(values.stone, "57");
  const densityLbYd3 = STONE_DENSITY_LB_YD3[stone] ?? 2850;
  const waste = clamp(num(values.waste, 0), 0, 30);
  const compactionApplied = Boolean(values.compaction) && COMPACTION_STONES.has(stone);
  const compFactor = compactionApplied ? COMPACTION_FACTOR : 1;
  const netFt3 = (areaFt2 * depthIn) / 12;
  const orderFt3 = netFt3 * (1 + waste / 100) * compFactor;

  const netVolume = metric ? netFt3 * CU_FT_TO_M3 : netFt3 / CU_FT_PER_YD;
  const orderVolume = metric ? orderFt3 * CU_FT_TO_M3 : orderFt3 / CU_FT_PER_YD;
  const densityKgM3 = (densityLbYd3 * LB_TO_KG) / YD3_TO_M3;
  const weight = metric
    ? (orderVolume * densityKgM3) / 1000
    : ((orderFt3 / CU_FT_PER_YD) * densityLbYd3) / LB_PER_SHORT_TON;
  const coverage = metric
    ? 1000 / densityKgM3 / ((depthIn / 12) * FT_TO_M)
    : (LB_PER_SHORT_TON / densityLbYd3) * CU_FT_PER_YD / (depthIn / 12);

  return {
    areaFt2,
    depthIn,
    densityLbYd3,
    densityKgM3,
    waste,
    compactionApplied,
    netVolume,
    orderVolume,
    weight,
    coverage,
  };
};

/* ------------------------------------------------------------------ */
/* Cement                                                             */
/* ------------------------------------------------------------------ */

const cementRatio = (values) => {
  const preset = str(values.mixRatio, "1:2:3");
  if (preset !== "custom" && MIX_RATIOS[preset]) {
    return { parts: MIX_RATIOS[preset], label: preset };
  }
  const cement = clamp(Math.round(num(values.cementParts, 1)), 1, 9);
  const sand = clamp(Math.round(num(values.sandParts, 2)), 1, 9);
  const stone = clamp(Math.round(num(values.stoneParts, 3)), 1, 9);
  return { parts: [cement, sand, stone], label: `${cement}:${sand}:${stone}` };
};

/**
 * Cement bags, sand, stone and estimated water.
 * tab: "dimensions" (length/width/thick) or "volume" (volume).
 */
export const cementEstimate = (tab, values, system = "us") => {
  const metric = system === "metric";
  const wetFt3 =
    tab === "volume"
      ? toBase(num(values.volume), "volume", system)
      : (toBase(num(values.length), "length", system) *
          toBase(num(values.width), "length", system) *
          toBase(num(values.thick), "small", system)) /
        12;
  const waste = clamp(num(values.waste, 0), 0, 20);
  const orderWetFt3 = wetFt3 * (1 + waste / 100);
  const dryFt3 = orderWetFt3 * 1.54;
  const { parts, label: ratioLabel } = cementRatio(values);
  const total = parts[0] + parts[1] + parts[2];
  const cementFt3 = (dryFt3 * parts[0]) / total;
  const sandFt3 = (dryFt3 * parts[1]) / total;
  const stoneFt3 = (dryFt3 * parts[2]) / total;

  const bagSize = str(values.bagSize, metric ? "25" : "94");
  const yieldFt3 = metric
    ? (CEMENT_METRIC_BAG_YIELD_FT3[bagSize] ?? CEMENT_METRIC_BAG_YIELD_FT3["25"])
    : (CEMENT_US_BAG_YIELD_FT3[bagSize] ?? 1.0);
  const bags = ceilCount(cementFt3 / yieldFt3);
  const cementWeightLb = cementFt3 * 94;
  const waterLb = cementWeightLb * 0.5;
  const water = metric ? waterLb * LB_TO_KG : waterLb / LB_PER_GAL_WATER;

  return {
    netVolume: metric ? wetFt3 * CU_FT_TO_M3 : wetFt3 / CU_FT_PER_YD,
    orderVolume: metric ? orderWetFt3 * CU_FT_TO_M3 : orderWetFt3 / CU_FT_PER_YD,
    bagSize,
    bags,
    sandVolume: metric ? sandFt3 * CU_FT_TO_M3 : sandFt3 / CU_FT_PER_YD,
    stoneVolume: metric ? stoneFt3 * CU_FT_TO_M3 : stoneFt3 / CU_FT_PER_YD,
    water,
    ratioLabel,
    waste,
  };
};

/* ------------------------------------------------------------------ */
/* Concrete weight                                                    */
/* ------------------------------------------------------------------ */

const weightMixDensity = (values, system) => {
  const mixType = str(values.mixType, "normalReinforced");
  if (mixType === "custom") {
    return clamp(num(values.customDensity, system === "metric" ? 2400 : 150), 0, 10000);
  }
  const entry = MIX_DENSITY[mixType] ?? MIX_DENSITY.normalReinforced;
  return system === "metric" ? entry.metric : entry.us;
};

/**
 * Concrete weight or volume.
 * tab: "slab" (length/width/thick), "volume" (volume), "fromWeight" (weight + weightUnit).
 */
export const weightEstimate = (tab, values, system = "us") => {
  const metric = system === "metric";
  const density = weightMixDensity(values, system);
  if (tab === "fromWeight") {
    const unit = str(values.weightUnit, defaultWeightUnit(system));
    const rawWeight = num(values.weight);
    const weightLb = rawWeight * WEIGHT_UNIT_TO_LB[unit];
    const volumeFt3 = weightLb / (metric ? density / LB_FT3_TO_KG_M3 : density);
    return {
      density,
      weightUnit: unit,
      weight: rawWeight,
      volume: metric ? volumeFt3 * CU_FT_TO_M3 : volumeFt3 / CU_FT_PER_YD,
    };
  }
  const volumeFt3 =
    tab === "volume"
      ? toBase(num(values.volume), "volume", system)
      : (toBase(num(values.length), "length", system) *
          toBase(num(values.width), "length", system) *
          toBase(num(values.thick), "small", system)) /
        12;
  const volume = metric ? volumeFt3 * CU_FT_TO_M3 : volumeFt3 / CU_FT_PER_YD;
  const weightKg = metric ? volume * density : volumeFt3 * density * LB_TO_KG;
  return {
    density,
    volume,
    weight: weightKg,
    weightUs: { lb: weightKg / LB_TO_KG, shortTons: weightKg / (LB_TO_KG * LB_PER_SHORT_TON) },
    weightMetric: { kg: weightKg, tonnes: weightKg / 1000 },
  };
};

/* ------------------------------------------------------------------ */
/* Mortar                                                             */
/* ------------------------------------------------------------------ */

/**
 * Mortar volume, bags or sand and cement.
 * tab: "premixed" (mixType + bagSize) or "site" (mixRatio).
 */
export const mortarEstimate = (tab, values, system = "us") => {
  const metric = system === "metric";
  const areaFt2 = toBase(num(values.wallArea), "area", system);
  const jointIn = toBase(num(values.jointWidth), "small", system);
  const blockType = str(values.blockType, "8");
  const perFt2 = MORTAR_PER_FT2[blockType] ?? 0.02;
  const waste = clamp(num(values.waste, 0), 0, 25);
  const netFt3 = areaFt2 * perFt2 * (jointIn / 0.375);
  const orderFt3 = netFt3 * (1 + waste / 100);
  const water = orderFt3 * 0.2;
  const base = {
    wallArea: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    netVolume: metric ? netFt3 * CU_FT_TO_M3 : netFt3,
    orderVolume: metric ? orderFt3 * CU_FT_TO_M3 : orderFt3,
    water: metric ? water * L_PER_FT3 : water * GAL_PER_FT3,
    waste,
  };
  if (tab === "premixed") {
    const bagSize = str(values.bagSize, metric ? "25" : "80");
    const yieldFt3 =
      MORTAR_BAG_YIELD[bagSize]?.[system] ??
      (metric ? MORTAR_BAG_YIELD["25"][system] : MORTAR_BAG_YIELD["80"][system]);
    return {
      ...base,
      bags: ceilCount(orderFt3 / yieldFt3),
      bagSize,
      mixType: str(values.mixType, "S"),
    };
  }
  const ratio = str(values.mixRatio, "1:4");
  const sandParts = num(ratio.split(":")[1], 4);
  const totalParts = 1 + sandParts;
  const cementFt3 = (orderFt3 * 1) / totalParts;
  const sandFt3 = (orderFt3 * sandParts) / totalParts;
  const cementKg = cementFt3 * 94 * LB_TO_KG;
  return {
    ...base,
    ratio,
    cementVolume: metric ? cementFt3 * CU_FT_TO_M3 : cementFt3,
    sandVolume: metric ? sandFt3 * CU_FT_TO_M3 : sandFt3,
    cementKg,
    cementLb: cementKg / LB_TO_KG,
    cementBags: metric ? ceilCount(cementKg / 25) : ceilCount(cementFt3),
  };
};

/* ------------------------------------------------------------------ */
/* Curb                                                               */
/* ------------------------------------------------------------------ */

export const curbEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const lengthFt = toBase(num(values.runLength), "length", system);
  const heightIn = toBase(num(values.curbHeight), "small", system);
  const widthIn = toBase(num(values.curbWidth), "small", system);
  const buriedIn = toBase(num(values.buriedDepth, 0), "small", system);
  const apronIn = toBase(num(values.apron, 0), "small", system);
  const apronFt = apronIn / 12;
  const apronThickIn = toBase(num(values.apronThickness, 0), "small", system);
  const waste = clamp(num(values.waste, 0), 0, 25);

  const curbFt3 = lengthFt * ((heightIn + buriedIn) / 12) * (widthIn / 12);
  const apronFt3 = apronFt > 0 ? lengthFt * apronFt * (apronThickIn / 12) : 0;
  const netFt3 = curbFt3 + apronFt3;
  const orderFt3 = netFt3 * (1 + waste / 100);
  const netVolume = metric ? netFt3 * CU_FT_TO_M3 : netFt3 / CU_FT_PER_YD;
  const orderVolume = metric ? orderFt3 * CU_FT_TO_M3 : orderFt3 / CU_FT_PER_YD;
  const perLinear = metric ? netVolume / (lengthFt * FT_TO_M) : netVolume / lengthFt;
  const bags = metric
    ? ceilCount((orderFt3 * CU_FT_TO_M3) / KG25_BAG_M3)
    : ceilCount(orderFt3 / 0.6);
  return {
    netVolume,
    orderVolume,
    bags,
    perLinear,
    waste,
    lengthDisplay: metric ? lengthFt * FT_TO_M : lengthFt,
    heightDisplay: metric ? heightIn * IN_TO_MM : heightIn,
    widthDisplay: metric ? widthIn * IN_TO_MM : widthIn,
  };
};

/* ------------------------------------------------------------------ */
/* Slab thickness                                                     */
/* ------------------------------------------------------------------ */

const SLAB_PRESET_IN = { "4": 4, "5": 5, "6": 6, "8": 8 };
/** Metric presets use tidy whole millimetres (100 / 125 / 150 / 200 mm). */
const SLAB_PRESET_MM = { "4": 100, "5": 125, "6": 150, "8": 200 };

const slabThicknessIn = (values, system) => {
  const preset = str(values.thicknessPreset, "4");
  if (preset === "custom") {
    return toBase(num(values.customThickness), "small", system);
  }
  if (system === "metric") {
    return (SLAB_PRESET_MM[preset] ?? 100) / IN_TO_MM;
  }
  return SLAB_PRESET_IN[preset] ?? 4;
};

export const slabThicknessEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const lengthFt = toBase(num(values.length), "length", system);
  const widthFt = toBase(num(values.width), "length", system);
  const areaFt2 = lengthFt * widthFt;
  const thicknessIn = slabThicknessIn(values, system);
  const waste = clamp(num(values.waste, 0), 0, 20);
  const netFt3 = (areaFt2 * thicknessIn) / 12;
  const orderFt3 = netFt3 * (1 + waste / 100);
  const netVolume = metric ? netFt3 * CU_FT_TO_M3 : netFt3 / CU_FT_PER_YD;
  const orderVolume = metric ? orderFt3 * CU_FT_TO_M3 : orderFt3 / CU_FT_PER_YD;
  const bags = metric
    ? ceilCount((orderFt3 * CU_FT_TO_M3) / KG25_BAG_M3)
    : ceilCount(orderFt3 / 0.6);
  return {
    area: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    thicknessIn,
    netVolume,
    orderVolume,
    bags,
    waste,
  };
};

/* ------------------------------------------------------------------ */
/* Default examples printed on each page                              */
/* ------------------------------------------------------------------ */

export const publishedExamples = {
  "stone-calculator": () => {
    const r = stoneEstimate({
      shape: "rectangle",
      length: 20,
      width: 10,
      depth: 3,
      stone: "57",
      waste: 8,
      compaction: false,
    });
    return {
      "Stone volume (net)": `${fmt(r.netVolume)} yd³`,
      "With 8% waste": `${fmt(r.orderVolume)} yd³`,
      Weight: `${fmt(r.weight)} short tons`,
      "Density used": `${fmt(r.densityLbYd3, 0)} lb/yd³`,
      Coverage: `1 ton covers ${fmt(r.coverage, 0)} sq ft at 3 in`,
    };
  },
  "cement-calculator": () => {
    const r = cementEstimate(
      "dimensions",
      {
        length: 10,
        width: 10,
        thick: 4,
        mixRatio: "1:2:3",
        bagSize: "94",
        waste: 5,
      },
      "us",
    );
    return {
      "Concrete volume (net)": `${fmt(r.netVolume)} yd³`,
      "With 5% waste": `${fmt(r.orderVolume)} yd³`,
      Cement: `${r.bags} bags (94 lb)`,
      Sand: `${fmt(r.sandVolume)} yd³`,
      Stone: `${fmt(r.stoneVolume)} yd³`,
      Water: `≈ ${fmt(r.water, 0)} gal`,
    };
  },
  "weight-calculator": () => {
    const r = weightEstimate(
      "slab",
      { length: 10, width: 10, thick: 4, mixType: "normalReinforced" },
      "us",
    );
    return {
      Volume: `${fmt(r.volume)} yd³`,
      Weight: `${fmt(r.weightUs.lb, 0)} lb`,
      "Short tons": `${fmt(r.weightUs.shortTons)} short tons`,
      "Density used": `${fmt(r.density, 0)} lb/ft³ (${fmt(r.density * CU_FT_PER_YD, 0)} lb/yd³)`,
    };
  },
  "mortar-calculator": () => {
    const r = mortarEstimate(
      "premixed",
      {
        wallArea: 100,
        blockType: "8",
        jointWidth: 0.375,
        mixType: "S",
        bagSize: "80",
        waste: 10,
      },
      "us",
    );
    return {
      "Mortar volume (net)": `${fmt(r.netVolume)} ft³`,
      "With 10% waste": `${fmt(r.orderVolume)} ft³`,
      "Bags of Type S (80 lb)": `${r.bags} bags`,
      Water: `≈ ${fmt(r.water, 0)} gal`,
    };
  },
  "curb-calculator": () => {
    const r = curbEstimate(
      {
        runLength: 100,
        curbHeight: 8,
        curbWidth: 6,
        buriedDepth: 0,
        apron: "0",
        apronThickness: 6,
        waste: 10,
      },
      "us",
    );
    return {
      "Curb volume (net)": `${fmt(r.netVolume)} yd³`,
      "With 10% waste": `${fmt(r.orderVolume)} yd³`,
      "Bags (80 lb)": `${r.bags} bags`,
      "Per linear foot": `${fmt(r.perLinear, 4)} yd³`,
    };
  },
  "slab-thickness": () => {
    const r = slabThicknessEstimate(
      { length: 10, width: 10, thicknessPreset: "4", waste: 5 },
      "us",
    );
    return {
      Area: `${fmt(r.area)} ft²`,
      Concrete: `${fmt(r.netVolume)} yd³`,
      "With 5% waste": `${fmt(r.orderVolume)} yd³`,
      "Bags (80 lb)": `${r.bags} bags`,
    };
  },
};
