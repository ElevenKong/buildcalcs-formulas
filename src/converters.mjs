/**
 * Reference implementation of the five unit converters published on buildcalcs.io
 * under /conversions: cubic feet ↔ cubic yards, tons ↔ cubic yards (through bulk
 * density), square feet + depth → cubic yards, square yards ↔ square feet, and
 * cubic metres ↔ cubic yards with a per-unit price conversion.
 *
 * Dependency-free ES modules, the same arithmetic as the site, verified by
 * `node --test`. Volumes are carried internally in cubic feet, cubic yards are
 * ÷ 27, and every factor below is an exact definition (1 yd = 3 ft, 1 in = 25.4 mm,
 * 1 yd = 0.9144 m).
 */

/** 1 cubic yard = 27 cubic feet (definition) */
export const CU_FT_PER_YD = 27;
/** 1 cubic foot = 1,728 cubic inches (12³) */
export const CU_IN_PER_CU_FT = 1728;
/** 1 cubic yard = 0.764554857984 cubic metres (0.9144³, exact) */
export const M3_PER_YD3 = 0.764554857984;
/** 1 cubic foot = 0.028316846592 cubic metres (exact) */
export const M3_PER_CU_FT = 0.028316846592;
/** 1 cubic metre = 1.307950619 cubic yards (1 / 0.764554857984) */
export const YD3_PER_M3 = 1 / M3_PER_YD3;
/** 1 short ton = 2,000 lb (definition) */
export const LB_PER_SHORT_TON = 2000;
/** 1 metric tonne = 2,204.62 lb */
export const LB_PER_METRIC_TONNE = 2204.62;
/** 1 square yard = 9 square feet (definition) */
export const SQ_FT_PER_SQ_YD = 9;
/** 1 square metre = 10.7639104167097 square feet (exact) */
export const SQ_FT_PER_M2 = 10.7639104167097;
/** 1 square foot = 0.09290304 square metres (exact) */
export const M2_PER_SQ_FT = 1 / SQ_FT_PER_M2;

/**
 * Bulk densities in pounds per cubic yard, used as page defaults.
 * Published typical ranges for loose, dry material — not measurements of a pile.
 */
export const BULK_DENSITY_LB_PER_YD3 = {
  sand: 2700,
  gravel: 2850,
  crushed: 2700,
  topsoil: 2200,
  mulch: 800,
  rubble: 3200,
};

/* ------------------------------------------------------------------ */
/* Volume                                                             */
/* ------------------------------------------------------------------ */

/** Any supported volume unit → cubic feet ("ft3" / "in3" / "yd3" / "m3"). */
export const volumeToCuFt = (value, unit) => {
  if (unit === "in3") {
    return value / CU_IN_PER_CU_FT;
  }
  if (unit === "yd3") {
    return value * CU_FT_PER_YD;
  }
  if (unit === "m3") {
    return value / M3_PER_CU_FT;
  }
  return value;
};

/** Cubic feet → cubic yards. */
export const cuFtToCuYd = (value) => value / CU_FT_PER_YD;
/** Cubic feet → cubic metres. */
export const cuFtToM3 = (value) => value * M3_PER_CU_FT;
/** Cubic metres → cubic yards. */
export const m3ToCuYd = (value) => value * YD3_PER_M3;
/** Cubic yards → cubic metres. */
export const cuYdToM3 = (value) => value * M3_PER_YD3;

/** Rounded up to the next quarter yard — the increment most plants sell in. */
export const roundUpQuarterYard = (cuYd) => Math.ceil(cuYd * 4) / 4;

/** Volume from length, width (ft) and depth (in), with an optional waste allowance in %. */
export const volumeFromDimensions = (lengthFt, widthFt, depthIn, wastePct = 0) =>
  ((lengthFt * widthFt * depthIn) / 12) * (1 + wastePct / 100);

/** Square feet and a depth in inches → cubic yards, with an optional waste allowance in %. */
export const sqFtDepthToCuYd = (sqFt, depthIn, wastePct = 0) =>
  ((sqFt * depthIn) / 324) * (1 + wastePct / 100);

/** Square feet covered by one cubic yard at a depth in inches (27 × 12 ÷ depth). */
export const coverageSqFt = (depthIn) => (CU_FT_PER_YD * 12) / depthIn;

/* ------------------------------------------------------------------ */
/* Weight                                                             */
/* ------------------------------------------------------------------ */

/** A mass in short tons or metric tonnes → pounds. */
export const massToLb = (value, unit) => value * (unit === "tonne" ? LB_PER_METRIC_TONNE : LB_PER_SHORT_TON);

/** Tons → cubic yards at a bulk density in lb/yd³. */
export const tonsToCuYd = (tons, densityLbPerYd3, unit = "ton") =>
  massToLb(tons, unit) / densityLbPerYd3;

/** Cubic yards → tons at a bulk density in lb/yd³; `unit` picks the answer's ton. */
export const cuYdToTons = (cuYd, densityLbPerYd3, unit = "ton") => {
  const lb = cuYd * densityLbPerYd3;
  return unit === "tonne" ? lb / LB_PER_METRIC_TONNE : lb / LB_PER_SHORT_TON;
};

/* ------------------------------------------------------------------ */
/* Area                                                               */
/* ------------------------------------------------------------------ */

/** Feet / inches / yards / metres → feet. */
export const lengthToFt = (value, unit) => {
  if (unit === "in") {
    return value / 12;
  }
  if (unit === "yd") {
    return value * 3;
  }
  if (unit === "m") {
    return value / 0.3048;
  }
  return value;
};

/** Square feet / square yards / square metres → square feet. */
export const areaToSqFt = (value, unit) => {
  if (unit === "sqyd") {
    return value * SQ_FT_PER_SQ_YD;
  }
  if (unit === "sqm") {
    return value * SQ_FT_PER_M2;
  }
  return value;
};

/** Square yards from length × width in feet. */
export const sqYdFromFeet = (lengthFt, widthFt) =>
  (lengthFt * widthFt) / SQ_FT_PER_SQ_YD;

/* ------------------------------------------------------------------ */
/* Price                                                             */
/* ------------------------------------------------------------------ */

/** Price per cubic metre → price per cubic yard. Convert the unit, never the total. */
export const pricePerM3ToYd3 = (pricePerM3) => pricePerM3 / YD3_PER_M3;

/** Price per cubic yard → price per cubic metre. */
export const pricePerYd3ToM3 = (pricePerYd3) => pricePerYd3 * YD3_PER_M3;

/** Cost of a quantity at a unit price. */
export const costOf = (quantity, unitPrice) => quantity * unitPrice;

/* ------------------------------------------------------------------ */
/* Worked values quoted on the pages                                  */
/* ------------------------------------------------------------------ */

/**
 * The five default results, so the page numbers can be reproduced without a browser.
 * Each entry is a list of [label, value] pairs in the order the page prints them.
 */
export const publishedExamples = {
  "cubic-feet-cubic-yards": () => {
    const cuFt = volumeToCuFt(27, "ft3");
    const cuYd = cuFtToCuYd(cuFt);
    return [
      ["Volume in cubic yards", cuYd.toFixed(2)],
      ["Volume in cubic feet", cuFt.toFixed(2)],
      ["Volume in cubic metres", cuFtToM3(cuFt).toFixed(2)],
      ["Rounded up to the nearest quarter yard", roundUpQuarterYard(cuYd).toFixed(2)],
      ["Bags at 2 cu ft", (cuFt / 2).toFixed(1)],
      ["Bags at 0.6 cu ft (80 lb concrete mix)", String(Math.ceil(cuFt / 0.6))],
    ];
  },
  "tons-to-cubic-yards": () => {
    const cuYd = tonsToCuYd(10, BULK_DENSITY_LB_PER_YD3.sand);
    return [
      ["Volume", cuYd.toFixed(2)],
      ["Volume in cubic feet", (cuYd * CU_FT_PER_YD).toFixed(2)],
      ["Volume in cubic metres", cuYdToM3(cuYd).toFixed(2)],
      ["Weight", `${"10.00"} short tons / ${(20000 / LB_PER_METRIC_TONNE).toFixed(2)} tonnes`],
      ["Volume with 5% waste", (cuYd * 1.05).toFixed(2)],
      ["Loads at 10 yd³ per truck", String(Math.ceil((cuYd * 1.05) / 10))],
    ];
  },
  "square-feet-to-cubic-yards": () => {
    const cuYd = sqFtDepthToCuYd(500, 3, 5);
    return [
      ["Volume", cuYd.toFixed(2)],
      ["Volume in cubic feet", (500 * (3 / 12) * 1.05).toFixed(2)],
      ["Coverage check", `${coverageSqFt(3).toFixed(0)} sq ft at 3.00 in`],
    ];
  },
  "square-yard": () => {
    const sqFt = lengthToFt(12, "ft") * lengthToFt(10, "ft");
    const sqYd = sqYdFromFeet(12, 10);
    return [
      ["Area", sqYd.toFixed(2)],
      ["Area in square feet", sqFt.toFixed(2)],
      ["Area in square metres", (sqFt * M2_PER_SQ_FT).toFixed(2)],
      ["With 10% waste", (sqYd * 1.1).toFixed(2)],
    ];
  },
  "cubic-meter-to-cubic-yard": () => {
    const yd3 = m3ToCuYd(1);
    return [
      ["Volume in cubic yards", yd3.toFixed(2)],
      ["Volume in cubic meters", "1.00"],
      ["Volume in cubic feet", (1 / M3_PER_CU_FT).toFixed(2)],
    ];
  },
};
