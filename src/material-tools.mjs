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
/* Gravel, gravel yards, gravel driveway, drain cost, walkway, gravel cost, mulch */
/* ------------------------------------------------------------------ */

/** 1 short ton = 0.90718474 t; 1 lb/yd³ = 0.45359237 / 0.764554858 kg/m³ */
export const TONNE_PER_SHORT_TON = 0.90718474;
export const LB_YD3_TO_KG_M3 = LB_TO_KG / YD3_TO_M3;

const GRAVEL_DENSITY_LB_YD3 = {
  "57": 2850,
  "304": 2700,
  pea: 2800,
  river: 2800,
};

const WIDE_GRAVEL_DENSITY_LB_YD3 = {
  ...GRAVEL_DENSITY_LB_YD3,
  "3": 2800,
  riprap: 2600,
};

const WALKWAY_DENSITY_LB_YD3 = {
  "57": 2850,
  pea: 2800,
  crushed: 2700,
  dg: 2800,
};

const gravelAreaFt2 = (values, system, shape) =>
  shape === "circle"
    ? Math.PI * (toBase(num(values.diameter), "length", system) / 2) ** 2
    : toBase(num(values.length), "length", system) *
      toBase(num(values.width), "length", system);

/**
 * Gravel calculator: area × depth → cubic yards, weight and coverage per ton.
 * values: shape ("rectangle" | "circle"), length, width, diameter, depth,
 * stone ("57" | "304" | "pea" | "river"), waste (%), pricePerTon (optional).
 */
export const gravelCalculatorEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const shape = str(values.shape, "rectangle");
  const areaFt2 = gravelAreaFt2(values, system, shape);
  const depthIn = toBase(num(values.depth), "small", system);
  const stone = str(values.stone, "57");
  const density = GRAVEL_DENSITY_LB_YD3[stone] ?? 2850;
  const waste = clamp(num(values.waste, 0), 0, 30);
  const netFt3 = (areaFt2 * depthIn) / 12;
  const orderFt3 = netFt3 * (1 + waste / 100);
  const netVolume = metric ? netFt3 * CU_FT_TO_M3 : netFt3 / CU_FT_PER_YD;
  const orderVolume = metric ? orderFt3 * CU_FT_TO_M3 : orderFt3 / CU_FT_PER_YD;
  const densityKgM3 = density * LB_YD3_TO_KG_M3;
  const weight = metric
    ? (orderVolume * densityKgM3) / 1000
    : ((orderFt3 / CU_FT_PER_YD) * density) / LB_PER_SHORT_TON;
  const weightLb = metric ? (orderVolume * densityKgM3) / LB_TO_KG : orderVolume * density;
  const coverage = metric
    ? 1000 / densityKgM3 / ((depthIn / 12) * FT_TO_M)
    : (LB_PER_SHORT_TON / density) * (CU_FT_PER_YD * 12) / depthIn;
  const pricePerTon = num(values.pricePerTon, 0);
  const cost = pricePerTon > 0 ? weight * pricePerTon : 0;
  const roundedQuarter = Math.ceil(orderVolume * 4 - 1e-9) / 4;
  const roundedWholeTons = Math.ceil(weight - 1e-9);
  return {
    areaFt2,
    area: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    depthIn,
    densityLbYd3: density,
    densityKgM3,
    waste,
    netVolume,
    orderVolume,
    weight,
    weightLb,
    coverage,
    cost,
    roundedQuarter,
    roundedWholeTons,
  };
};

/**
 * Gravel yards: bidirectional cubic yards ↔ short tons at the stone density.
 * tab: "toTons" (yards) or "fromTons" (tons).
 */
export const gravelYardsEstimate = (tab, values, system = "us") => {
  const metric = system === "metric";
  const stone = str(values.stone, "57");
  const baseDensity = WIDE_GRAVEL_DENSITY_LB_YD3[stone] ?? 2850;
  const custom = str(values.densityMode, "default") === "custom" ? num(values.customDensity, 0) : 0;
  const densityLbYd3 = custom > 0 ? (metric ? custom / LB_YD3_TO_KG_M3 : custom) : baseDensity;
  const densityKgM3 = densityLbYd3 * LB_YD3_TO_KG_M3;
  const tonsPerVol = metric ? densityKgM3 / 1000 : densityLbYd3 / LB_PER_SHORT_TON;
  const volPerTon = 1 / tonsPerVol;
  const input = tab === "toTons" ? num(values.yards) : num(values.tons);
  const volume = tab === "toTons" ? input : input * volPerTon;
  const weight = tab === "toTons" ? input * tonsPerVol : input;
  return { volume, weight, tonsPerVol, volPerTon, densityLbYd3, densityKgM3 };
};

/**
 * Gravel driveway: two-layer (#304 base + #57 surface) volumes, tonnage and truck loads.
 */
export const gravelDrivewayEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const lengthFt = toBase(num(values.length), "length", system);
  const widthFt = toBase(num(values.width), "length", system);
  const areaFt2 = lengthFt * widthFt;
  const baseIn = toBase(num(values.baseDepth), "small", system);
  const surfaceIn = toBase(num(values.surfaceDepth), "small", system);
  const compaction = clamp(num(values.compaction, 0), 0, 50);
  const factor = 1 + compaction / 100;
  const baseNetFt3 = (areaFt2 * baseIn) / 12;
  const surfaceNetFt3 = (areaFt2 * surfaceIn) / 12;
  const baseNet = metric ? baseNetFt3 * CU_FT_TO_M3 : baseNetFt3 / CU_FT_PER_YD;
  const surfaceNet = metric ? surfaceNetFt3 * CU_FT_TO_M3 : surfaceNetFt3 / CU_FT_PER_YD;
  const baseOrder = baseNet * factor;
  const surfaceOrder = surfaceNet * factor;
  const baseWeight = metric
    ? (baseOrder * 2700 * LB_YD3_TO_KG_M3) / 1000
    : (baseOrder * 2700) / LB_PER_SHORT_TON;
  const surfaceWeight = metric
    ? (surfaceOrder * 2850 * LB_YD3_TO_KG_M3) / 1000
    : (surfaceOrder * 2850) / LB_PER_SHORT_TON;
  const totalVolume = baseOrder + surfaceOrder;
  const totalWeight = baseWeight + surfaceWeight;
  const loads = Math.max(
    1,
    Math.max(
      Math.ceil(totalVolume / (metric ? 10.7 : 14) - 1e-9),
      Math.ceil(totalWeight / 20 - 1e-9),
    ),
  );
  return {
    areaFt2,
    area: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    baseNet,
    surfaceNet,
    baseOrder,
    surfaceOrder,
    baseWeight,
    surfaceWeight,
    totalVolume,
    totalWeight,
    loads,
    compaction,
  };
};

/**
 * Gravel driveway cost: the two-layer tonnage priced by layer, plus extras and labour.
 */
export const gravelDrivewayCostEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const lengthFt = toBase(num(values.length), "length", system);
  const widthFt = toBase(num(values.width), "length", system);
  const areaFt2 = lengthFt * widthFt;
  const baseIn = toBase(num(values.baseDepth), "small", system);
  const surfaceIn = toBase(num(values.surfaceDepth), "small", system);
  const compaction = clamp(num(values.compaction, 0), 0, 50);
  const factor = 1 + compaction / 100;
  const baseOrderFt3 = ((areaFt2 * baseIn) / 12) * factor;
  const surfaceOrderFt3 = ((areaFt2 * surfaceIn) / 12) * factor;
  const baseTons = metric
    ? ((baseOrderFt3 * CU_FT_TO_M3) * 2700 * LB_YD3_TO_KG_M3) / 1000
    : ((baseOrderFt3 / CU_FT_PER_YD) * 2700) / LB_PER_SHORT_TON;
  const surfaceTons = metric
    ? ((surfaceOrderFt3 * CU_FT_TO_M3) * 2850 * LB_YD3_TO_KG_M3) / 1000
    : ((surfaceOrderFt3 / CU_FT_PER_YD) * 2850) / LB_PER_SHORT_TON;
  const baseCost = baseTons * num(values.basePricePerTon, 0);
  const surfaceCost = surfaceTons * num(values.surfacePricePerTon, 0);
  const material = baseCost + surfaceCost;
  const delivery = num(values.delivery, 0);
  const extras = num(values.extras, 0);
  const labour = num(values.labour, 0);
  const total = material + delivery + extras + labour;
  const areaShown = metric ? areaFt2 * M2_PER_FT2 : areaFt2;
  const perArea = areaShown > 0 ? total / areaShown : 0;
  return {
    areaFt2,
    area: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    baseTons,
    surfaceTons,
    baseCost,
    surfaceCost,
    material,
    delivery,
    extras,
    labour,
    total,
    perArea,
  };
};

/**
 * Gravel for walkway: surface and optional base volumes, tonnage and bag count.
 */
export const gravelWalkwayEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const lengthFt = toBase(num(values.length), "length", system);
  const widthFt = toBase(num(values.width), "length", system);
  const areaFt2 = lengthFt * widthFt;
  const depthIn = toBase(num(values.depth), "small", system);
  const baseIn = toBase(num(values.baseDepth, 0), "small", system);
  const stone = str(values.stone, "57");
  const density = WALKWAY_DENSITY_LB_YD3[stone] ?? 2850;
  const waste = clamp(num(values.waste, 0), 0, 30);
  const surfaceNetFt3 = (areaFt2 * depthIn) / 12;
  const baseNetFt3 = baseIn > 0 ? (areaFt2 * baseIn) / 12 : 0;
  const factor = 1 + waste / 100;
  const surfaceNet = metric ? surfaceNetFt3 * CU_FT_TO_M3 : surfaceNetFt3 / CU_FT_PER_YD;
  const baseNet = metric ? baseNetFt3 * CU_FT_TO_M3 : baseNetFt3 / CU_FT_PER_YD;
  const surfaceOrder = surfaceNet * factor;
  const baseOrder = baseNet * factor;
  const surfaceTons = metric
    ? (surfaceOrder * density * LB_YD3_TO_KG_M3) / 1000
    : (surfaceOrder * density) / LB_PER_SHORT_TON;
  const baseTons = metric
    ? (baseOrder * 2700 * LB_YD3_TO_KG_M3) / 1000
    : (baseOrder * 2700) / LB_PER_SHORT_TON;
  const surfaceOrderFt3 = metric ? surfaceOrder / CU_FT_TO_M3 : surfaceOrder * CU_FT_PER_YD;
  const bags = metric
    ? ceilCount(surfaceOrder / (25 / 1600))
    : ceilCount(surfaceOrderFt3 / 0.5);
  return {
    areaFt2,
    area: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    depthIn,
    baseIn,
    surfaceNet,
    baseNet,
    surfaceTons,
    baseTons,
    totalVolume: surfaceOrder + baseOrder,
    bags,
    waste,
  };
};

/**
 * Gravel cost: area + depth priced by the ton, cubic yard or square foot, plus tax.
 * basis: "ton" | "yd3" | "sqft".
 */
export const gravelCostEstimate = (basis, values, system = "us") => {
  const metric = system === "metric";
  const stone = str(values.stone, "57");
  const density = WIDE_GRAVEL_DENSITY_LB_YD3[stone] ?? 2850;
  const areaFt2 = toBase(num(values.area), "area", system);
  const depthIn = toBase(num(values.depth), "small", system);
  const volumeFt3 = (areaFt2 * depthIn) / 12;
  const volume = metric ? volumeFt3 * CU_FT_TO_M3 : volumeFt3 / CU_FT_PER_YD;
  const tons = metric
    ? (volume * density * LB_YD3_TO_KG_M3) / 1000
    : ((volumeFt3 / CU_FT_PER_YD) * density) / LB_PER_SHORT_TON;
  const areaShown = metric ? areaFt2 * M2_PER_FT2 : areaFt2;
  const rate = num(values.rate, 0);
  const cost = basis === "ton" ? tons * rate : basis === "yd3" ? volume * rate : areaShown * rate;
  const perTon = tons > 0 ? cost / tons : 0;
  const perVol = volume > 0 ? cost / volume : 0;
  const perArea = areaShown > 0 ? cost / areaShown : 0;
  const delivery = num(values.delivery, 0);
  const taxRate = clamp(num(values.taxRate, 0), 0, 30);
  const tax = ((cost + delivery) * taxRate) / 100;
  return {
    area: areaShown,
    volume,
    tons,
    cost,
    perTon,
    perVol,
    perArea,
    delivery,
    taxRate,
    tax,
    total: cost + delivery + tax,
  };
};

/**
 * Mulch calculator: area + depth into cubic yards and bags by bag size.
 */
export const mulchEstimate = (values, system = "us") => {
  const metric = system === "metric";
  const lengthFt = toBase(num(values.length), "length", system);
  const widthFt = toBase(num(values.width), "length", system);
  const areaFt2 = lengthFt * widthFt;
  const depthIn = toBase(num(values.depth), "small", system);
  const waste = clamp(num(values.waste, 0), 0, 30);
  const bagSize = str(values.bagSize, metric ? "50" : "2");
  const bagFt3 = metric
    ? Number(bagSize) / 28.316846592
    : bagSize === "3"
      ? 3
      : 2;
  const netFt3 = (areaFt2 * depthIn) / 12;
  const orderFt3 = netFt3 * (1 + waste / 100);
  const netVolume = metric ? netFt3 * CU_FT_TO_M3 : netFt3 / CU_FT_PER_YD;
  const orderVolume = metric ? orderFt3 * CU_FT_TO_M3 : orderFt3 / CU_FT_PER_YD;
  const bags = ceilCount(orderFt3 / bagFt3);
  const yardCoverage = metric
    ? 1 / ((depthIn / 12) * FT_TO_M)
    : CU_FT_PER_YD / (depthIn / 12);
  const bagCoverage = metric
    ? (bagFt3 * CU_FT_TO_M3) / ((depthIn / 12) * FT_TO_M)
    : bagFt3 / (depthIn / 12);
  return {
    areaFt2,
    area: metric ? areaFt2 * M2_PER_FT2 : areaFt2,
    depthIn,
    netVolume,
    orderVolume,
    bags,
    bagSize,
    bagsPerVol: metric ? 1 / (bagFt3 * CU_FT_TO_M3) : CU_FT_PER_YD / bagFt3,
    yardCoverage,
    bagCoverage,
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
  "gravel-calculator": () => {
    const r = gravelCalculatorEstimate({
      shape: "rectangle",
      length: 20,
      width: 10,
      depth: 4,
      stone: "57",
      waste: 10,
      pricePerTon: "",
    });
    return {
      Area: `${fmt(r.areaFt2)} ft²`,
      "Gravel volume (net)": `${fmt(r.netVolume * 27, 1)} ft³ (${fmt(r.netVolume)} yd³)`,
      "With 10% waste": `${fmt(r.orderVolume)} yd³`,
      Weight: `${fmt(r.weightLb, 0)} lb (${fmt(r.weight)} short tons)`,
      "Density used": `${fmt(r.densityLbYd3, 0)} lb/yd³`,
      Coverage: `1 ton covers ${fmt(r.coverage, 0)} sq ft at 4 in`,
    };
  },
  "gravel-yards": () => {
    const r = gravelYardsEstimate("toTons", { yards: 5, stone: "57", densityMode: "default" });
    return {
      "Cubic yards": `${fmt(r.volume)} yd³`,
      Weight: `${fmt(r.weight)} short tons`,
      "Short tons per cubic yard": fmt(r.tonsPerVol),
    };
  },
  "gravel-driveway-calculator": () => {
    const r = gravelDrivewayEstimate({
      length: 40,
      width: 12,
      baseDepth: 3,
      surfaceDepth: 3,
      compaction: 15,
    });
    return {
      Area: `${fmt(r.areaFt2)} ft²`,
      "Base volume (#304, net)": `${fmt(r.baseNet)} yd³`,
      "Surface volume (#57, net)": `${fmt(r.surfaceNet)} yd³`,
      "Total weight": `${fmt(r.totalWeight)} short tons`,
      "Truck loads (14 yd³ / 20 t)": `${r.loads} load${r.loads === 1 ? "" : "s"}`,
    };
  },
  "gravel-driveway-cost-calculator": () => {
    const r = gravelDrivewayCostEstimate({
      length: 40,
      width: 12,
      baseDepth: 3,
      surfaceDepth: 3,
      compaction: 15,
      basePricePerTon: 22,
      surfacePricePerTon: 28,
      delivery: 150,
      extras: 400,
      labour: 1200,
    });
    return {
      Total: `$${fmt(r.total)}`,
      "Cost per sq ft": `$${fmt(r.perArea)} per sq ft`,
    };
  },
  "gravel-for-walkway": () => {
    const r = gravelWalkwayEstimate({
      length: 30,
      width: 3,
      depth: 3,
      baseDepth: 4,
      stone: "57",
      waste: 0,
    });
    return {
      Area: `${fmt(r.areaFt2)} sq ft`,
      "Surface volume (net)": `${fmt(r.surfaceNet)} yd³`,
      "Bags (0.5 cu ft, surface)": `${r.bags} bags`,
    };
  },
  "gravel-cost-calculator": () => {
    const r = gravelCostEstimate("ton", {
      area: 400,
      depth: 4,
      stone: "57",
      rate: 30,
      delivery: 150,
      taxRate: 0,
    });
    return {
      Area: `${fmt(r.area)} sq ft`,
      Volume: `${fmt(r.volume)} yd³`,
      Weight: `${fmt(r.tons)} short tons`,
      "Material cost": `$${fmt(r.cost)}`,
      "Price per yd³": `$${fmt(r.perVol)}`,
      Total: `$${fmt(r.total)}`,
    };
  },
  "mulch-calculator": () => {
    const r = mulchEstimate({
      length: 10,
      width: 20,
      depth: 3,
      bagSize: "2",
      waste: 10,
    });
    return {
      Area: `${fmt(r.areaFt2)} sq ft`,
      "Mulch volume (net)": `${fmt(r.netVolume)} yd³`,
      "With 10% waste": `${fmt(r.orderVolume)} yd³`,
      "Bags (2 cu ft)": `${r.bags} bags`,
    };
  },

};
