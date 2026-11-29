/**
 * Verification suite for the three inline guide tools: yard coverage, curing
 * timeline and mix-ratio batching.
 *
 * Expected values are the published tables and worked examples on buildcalcs.io,
 * worked out by hand rather than read back from the implementation.
 * Run with `node --test` — no install step, no dependencies.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BATCH_INPUT_MODES,
  BATCH_VOLUME_UNITS,
  BATCH_VOLUME_UNIT_LABELS,
  COLD_BAND_MESSAGE,
  COVERAGE_THICKNESSES,
  CURING_BANDS,
  DEFAULT_BATCH_VOLUME,
  DEFAULT_COVERAGE_THICKNESS,
  DEFAULT_CURING_BAND,
  DEFAULT_MIX_RATIO,
  DEFAULT_SLAB_INPUTS,
  FREEZING_MESSAGE,
  HOT_BAND_NOTE,
  MIX_RATIOS,
  coverageAt,
  coverageSqFt,
  convertBatchVolume,
  convertSlabInputs,
  formatCoverage,
  formatCubicMetres,
  formatParts,
  formatRange,
  formatVolume,
  inputSystemOf,
  runBatchTool,
  runBatchToolFromSlab,
  runCuringTool,
  todayIso,
} from "../src/tools.mjs";

/** Equivalent of Vitest's toBeCloseTo(expected, digits). */
const closeTo = (actual, expected, digits = 9) => {
  assert.ok(
    Math.abs(actual - expected) < 10 ** -digits / 2,
    `expected ${actual} to be close to ${expected} (${digits} digits)`,
  );
};

const POUR_DATE = "2026-11-26";

const windowOf = (pouredAt, band, stage) =>
  runCuringTool(band, pouredAt).rows.find((row) => row.stage === stage)?.window;

const at = (iso) => new Date(`${iso}T00:00:00Z`);

describe("Yard coverage slider", () => {
  it("offers six thicknesses and defaults to 4 in", () => {
    assert.deepStrictEqual(COVERAGE_THICKNESSES, [3, 3.5, 4, 5, 6, 8]);
    assert.strictEqual(DEFAULT_COVERAGE_THICKNESS, 4);
  });

  it("matches the published coverage row for every thickness", () => {
    assert.deepStrictEqual(
      COVERAGE_THICKNESSES.map((thickness) => coverageAt(thickness).display),
      ["108", "93", "81", "65", "54", "40.5"],
    );
  });

  it("is always 27 divided by thickness in feet", () => {
    for (const thickness of COVERAGE_THICKNESSES) {
      closeTo(coverageSqFt(thickness), 27 / (thickness / 12));
    }
  });

  it("shows whole square feet except an exact half", () => {
    assert.strictEqual(formatCoverage(108), "108");
    assert.strictEqual(formatCoverage(81), "81");
    assert.strictEqual(formatCoverage(40.5), "40.5");
    assert.strictEqual(formatCoverage(92.57142857142857), "93");
    assert.strictEqual(formatCoverage(64.8), "65");
  });
});

describe("Curing timeline: bands and stages", () => {
  it("has the five published temperature bands and defaults to 50–70°F", () => {
    assert.deepStrictEqual(
      CURING_BANDS.map((band) => band.label),
      [
        "50–70°F (10–21°C)",
        "Above 85°F (29°C)",
        "40–50°F (4–10°C)",
        "Below 40°F (4°C)",
        "Freezing",
      ],
    );
    assert.strictEqual(DEFAULT_CURING_BAND, "normal");
  });

  it("returns the five stages in order", () => {
    assert.deepStrictEqual(
      runCuringTool("normal", POUR_DATE).rows.map((row) => row.stage),
      [
        "Initial set",
        "Walkable",
        "Driveable (car)",
        "Forms off (vertical faces)",
        "Full design strength",
      ],
    );
  });
});

describe("Curing timeline: 50–70°F baseline", () => {
  it("places every stage on the calendar from 2026-11-26", () => {
    const { rows, error } = runCuringTool("normal", POUR_DATE);
    assert.strictEqual(error, "");
    assert.deepStrictEqual(
      rows.map((row) => row.window),
      ["26 Nov", "27–28 Nov", "3 Dec", "27 Nov", "24 Dec"],
    );
  });

  it("handles a pour that crosses the new year", () => {
    assert.strictEqual(windowOf("2026-12-20", "normal", "Full design strength"), "17 Jan");
    assert.strictEqual(windowOf("2026-12-20", "normal", "Walkable"), "21–22 Dec");
  });
});

describe("Curing timeline: hot and cold bands", () => {
  it("does not shorten the windows above 85°F, only adds the care note", () => {
    const normal = runCuringTool("normal", POUR_DATE);
    const hot = runCuringTool("hot", POUR_DATE);
    assert.deepStrictEqual(hot.rows, normal.rows);
    assert.strictEqual(hot.note, HOT_BAND_NOTE);
    assert.strictEqual(hot.message, "");
  });

  it("doubles every stage between 40 and 50°F", () => {
    assert.deepStrictEqual(
      runCuringTool("cool", POUR_DATE).rows.map((row) => row.window),
      ["26 Nov", "28–30 Nov", "10 Dec", "28 Nov", "21 Jan"],
    );
  });

  it("returns a warning instead of dates below 40°F and when freezing", () => {
    const cold = runCuringTool("cold", POUR_DATE);
    assert.deepStrictEqual(cold.rows, []);
    assert.strictEqual(cold.message, COLD_BAND_MESSAGE);

    const freezing = runCuringTool("freezing", POUR_DATE);
    assert.deepStrictEqual(freezing.rows, []);
    assert.strictEqual(freezing.message, FREEZING_MESSAGE);
    assert.ok(freezing.message.startsWith("Do not pour"));
  });
});

describe("Curing timeline: input and formatting", () => {
  it("rejects an empty or malformed pour date", () => {
    for (const bad of ["", "2026-13-40", "26/11/2026"]) {
      const { rows, error } = runCuringTool("normal", bad);
      assert.deepStrictEqual(rows, []);
      assert.strictEqual(error, "Pick a pour date to see the timeline.");
    }
  });

  it("collapses same-month ranges and writes both sides when months differ", () => {
    assert.strictEqual(formatRange(at("2026-11-27"), at("2026-11-28")), "27–28 Nov");
    assert.strictEqual(formatRange(at("2026-11-30"), at("2026-12-01")), "30 Nov – 1 Dec");
    assert.strictEqual(formatRange(at("2026-12-03"), at("2026-12-03")), "3 Dec");
  });

  it("uses the local calendar date for today", () => {
    assert.strictEqual(todayIso(new Date(2026, 0, 5)), "2026-01-05");
    assert.strictEqual(todayIso(new Date(2026, 11, 31)), "2026-12-31");
  });
});

describe("Mix-ratio batcher: ratios and defaults", () => {
  it("lists the five published ratios and defaults to 1:2:3 at 1 cu ft", () => {
    assert.deepStrictEqual(
      MIX_RATIOS.map((ratio) => ratio.label),
      ["1 : 2 : 3", "1 : 2 : 4", "1 : 3 : 3", "1 : 1.5 : 3", "1 : 3 : 6"],
    );
    assert.strictEqual(DEFAULT_MIX_RATIO, "1-2-3");
    assert.strictEqual(DEFAULT_BATCH_VOLUME, 1);
    assert.deepStrictEqual(
      BATCH_INPUT_MODES.map((mode) => mode.label),
      ["I know the volume", "I have the slab size"],
    );
  });

  it("groups volume units by system: ft³ / yd³ in US, m³ in metric", () => {
    assert.deepStrictEqual(BATCH_VOLUME_UNITS.us, ["cu ft", "cu yd"]);
    assert.deepStrictEqual(BATCH_VOLUME_UNITS.metric, ["m3"]);
    assert.deepStrictEqual(
      [...BATCH_VOLUME_UNITS.us, ...BATCH_VOLUME_UNITS.metric].map(
        (unit) => BATCH_VOLUME_UNIT_LABELS[unit],
      ),
      ["ft³", "yd³", "m³"],
    );
    assert.strictEqual(inputSystemOf("cu yd"), "us");
    assert.strictEqual(inputSystemOf("m3"), "metric");
  });

  it("defaults the slab to 10 × 10 ft at 4 in and 3 × 3 m at 100 mm", () => {
    assert.deepStrictEqual(DEFAULT_SLAB_INPUTS.us, {
      length: 10,
      lengthIn: 0,
      width: 10,
      widthIn: 0,
      thick: 4,
    });
    assert.deepStrictEqual(DEFAULT_SLAB_INPUTS.metric, {
      length: 3,
      lengthIn: 0,
      width: 3,
      widthIn: 0,
      thick: 100,
    });
  });

  it("splits 1 cu ft of 1:2:3 into 0.17 / 0.33 / 0.5 cu ft, six parts", () => {
    const { rows, totalParts, error } = runBatchTool(1, "cu ft", "1-2-3");
    assert.strictEqual(error, "");
    assert.deepStrictEqual(
      rows.map((row) => row.material),
      ["Cement", "Sand", "Gravel"],
    );
    assert.deepStrictEqual(
      rows.map((row) => row.cuFt),
      ["0.17", "0.33", "0.5"],
    );
    // 94 lb ≈ 1 ft³: the bag column is a volume equivalent, not an order count.
    assert.deepStrictEqual(
      rows.map((row) => row.bags),
      ["0.17", "—", "—"],
    );
    assert.strictEqual(totalParts, "6");
  });

  it("prints starting water as 0.5 × cement weight ÷ 8.34 lb/gal", () => {
    const { water, waterUnit } = runBatchTool(1, "cu ft", "1-2-3");
    assert.strictEqual(water, "0.94");
    assert.strictEqual(waterUnit, "gallons");
  });

  it("splits 1 cu yd of 1:2:3 into 0.17 / 0.33 / 0.5 cu yd", () => {
    const { rows, water } = runBatchTool(1, "cu yd", "1-2-3");
    assert.deepStrictEqual(
      rows.map((row) => row.cuYd),
      ["0.17", "0.33", "0.5"],
    );
    assert.deepStrictEqual(
      rows.map((row) => row.cuFt),
      ["4.5", "9", "13.5"],
    );
    assert.deepStrictEqual(
      rows.map((row) => row.bags),
      ["4.5", "—", "—"],
    );
    assert.strictEqual(water, "25.36");
  });
});

describe("Mix-ratio batcher: metric output", () => {
  it("1 m³ of 1:2:3 gives m³ only, with no 94 lb bag column", () => {
    const { system, rows } = runBatchTool(1, "m3", "1-2-3");
    assert.strictEqual(system, "metric");
    assert.deepStrictEqual(
      rows.map((row) => row.cuM),
      ["0.167", "0.333", "0.5"],
    );
    assert.deepStrictEqual(
      rows.map((row) => row.bags),
      ["", "", ""],
    );
    assert.deepStrictEqual(
      rows.map((row) => row.cuFt),
      ["", "", ""],
    );
  });

  it("prints starting water in litres at 0.5 × cement weight", () => {
    const { water, waterUnit } = runBatchTool(1, "m3", "1-2-3");
    assert.strictEqual(waterUnit, "litres");
    assert.strictEqual(water, "125.48");
  });
});

describe("Mix-ratio batcher: other ratios", () => {
  it("1:2:4 is seven parts, cement is one seventh", () => {
    const { rows, totalParts } = runBatchTool(1, "cu ft", "1-2-4");
    assert.strictEqual(totalParts, "7");
    assert.deepStrictEqual(
      rows.map((row) => row.cuFt),
      ["0.14", "0.29", "0.57"],
    );
  });

  it("1:3:3 with 7 cu ft returns exact whole parts", () => {
    const { rows } = runBatchTool(7, "cu ft", "1-3-3");
    assert.deepStrictEqual(
      rows.map((row) => row.cuFt),
      ["1", "3", "3"],
    );
  });

  it("1:1.5:3 is 5.5 parts and 1:3:6 is 10 parts", () => {
    const rich = runBatchTool(5.5, "cu ft", "1-1.5-3");
    assert.strictEqual(rich.totalParts, "5.5");
    assert.deepStrictEqual(
      rich.rows.map((row) => row.cuFt),
      ["1", "1.5", "3"],
    );

    const fill = runBatchTool(10, "cu ft", "1-3-6");
    assert.strictEqual(fill.totalParts, "10");
    assert.deepStrictEqual(
      fill.rows.map((row) => row.cuFt),
      ["1", "3", "6"],
    );
  });

  it("falls back to 1:2:3 for an unknown ratio key", () => {
    assert.strictEqual(runBatchTool(1, "cu ft", "9-9-9").totalParts, "6");
  });
});

describe("Mix-ratio batcher: boundaries", () => {
  it("rejects zero, negative and non-numeric volumes", () => {
    for (const bad of [0, -1, Number.NaN, Number("")]) {
      const { rows, error, water } = runBatchTool(bad, "cu ft", "1-2-3");
      assert.deepStrictEqual(rows, []);
      assert.strictEqual(water, "");
      assert.strictEqual(error, "Enter a volume greater than zero.");
    }
  });

  it("formats ft³ with two decimals and m³ with three, both trimmed", () => {
    assert.strictEqual(formatVolume(0.1666666), "0.17");
    assert.strictEqual(formatVolume(0.5), "0.5");
    assert.strictEqual(formatVolume(1), "1");
    assert.strictEqual(formatVolume(13.5), "13.5");
    assert.strictEqual(formatCubicMetres(0.1666666), "0.167");
    assert.strictEqual(formatCubicMetres(0.45), "0.45");
    assert.strictEqual(formatParts(5.5), "5.5");
    assert.strictEqual(formatParts(6), "6");
  });
});

describe("Mix-ratio batcher: slab size mode", () => {
  it("default 10 × 10 ft at 4 in matches 33.33 cu ft of volume mode", () => {
    const slab = runBatchToolFromSlab(DEFAULT_SLAB_INPUTS.us, "1-2-3", "us");
    const direct = runBatchTool((10 * 10 * 4) / 12, "cu ft", "1-2-3");
    assert.strictEqual(slab.error, "");
    assert.deepStrictEqual(
      slab.rows.map((row) => row.cuFt),
      direct.rows.map((row) => row.cuFt),
    );
    assert.deepStrictEqual(
      slab.rows.map((row) => row.bags),
      ["5.56", "—", "—"],
    );
    assert.strictEqual(slab.water, "31.31");
  });

  it("adds feet and inches before multiplying by thickness ÷ 12", () => {
    const { rows, error } = runBatchToolFromSlab(
      { length: 10, lengthIn: 6, width: 8, widthIn: 0, thick: 4 },
      "1-2-3",
      "us",
    );
    assert.strictEqual(error, "");
    // 10.5 × 8 × 4 ÷ 12 = 28 cu ft, cement one sixth = 4.67
    assert.deepStrictEqual(
      rows.map((row) => row.cuFt),
      ["4.67", "9.33", "14"],
    );
    assert.deepStrictEqual(
      rows.map((row) => row.bags),
      ["4.67", "—", "—"],
    );
  });

  it("metric default 3 × 3 m at 100 mm is 0.9 m³, cement 0.15 m³", () => {
    const { system, rows, water, waterUnit } = runBatchToolFromSlab(
      DEFAULT_SLAB_INPUTS.metric,
      "1-2-3",
      "metric",
    );
    assert.strictEqual(system, "metric");
    assert.deepStrictEqual(
      rows.map((row) => row.cuM),
      ["0.15", "0.3", "0.45"],
    );
    assert.strictEqual(waterUnit, "litres");
    assert.strictEqual(water, "112.93");
  });

  it("rejects zero or negative thickness", () => {
    for (const thick of [0, -1, Number("")]) {
      const { rows, error, water } = runBatchToolFromSlab(
        { ...DEFAULT_SLAB_INPUTS.us, thick },
        "1-2-3",
        "us",
      );
      assert.deepStrictEqual(rows, []);
      assert.strictEqual(water, "");
      assert.strictEqual(error, "Enter slab dimensions greater than zero.");
    }
  });

  it("falls back to defaults on blank or NaN dimensions", () => {
    for (const blank of ["", Number.NaN]) {
      const { rows, error } = runBatchToolFromSlab(
        {
          length: blank,
          lengthIn: blank,
          width: blank,
          widthIn: blank,
          thick: blank,
        },
        "1-2-3",
        "us",
      );
      assert.strictEqual(error, "");
      assert.deepStrictEqual(
        rows.map((row) => row.cuFt),
        ["5.56", "11.11", "16.67"],
      );
    }
  });
});

describe("Mix-ratio batcher: unit switching", () => {
  it("switches unedited volumes to the other system's tidy default", () => {
    assert.strictEqual(convertBatchVolume(1, "cu ft", "metric"), 1);
    assert.strictEqual(convertBatchVolume(1, "m3", "us"), 1);
  });

  it("converts edited volumes and folds yards into feet first", () => {
    // 1 cu yd = 27 cu ft = 0.765 m³, 2 cu ft = 0.057 m³, 1.5 m³ = 52.972 cu ft
    assert.strictEqual(convertBatchVolume(1, "cu yd", "metric"), 0.765);
    assert.strictEqual(convertBatchVolume(2, "cu ft", "metric"), 0.057);
    assert.strictEqual(convertBatchVolume(1.5, "m3", "us"), 52.972);
  });

  it("switches unedited slab dimensions to the tidy default", () => {
    assert.deepStrictEqual(
      convertSlabInputs(DEFAULT_SLAB_INPUTS.us, "us", "metric"),
      DEFAULT_SLAB_INPUTS.metric,
    );
    assert.deepStrictEqual(
      convertSlabInputs(DEFAULT_SLAB_INPUTS.metric, "metric", "us"),
      DEFAULT_SLAB_INPUTS.us,
    );
  });

  it("converts edited dimensions both ways", () => {
    // 10.5 ft = 3.20 m, 8 ft = 2.44 m, 5 in = 127 mm
    assert.deepStrictEqual(
      convertSlabInputs(
        { length: 10, lengthIn: 6, width: 8, widthIn: 0, thick: 5 },
        "us",
        "metric",
      ),
      { length: 3.2, lengthIn: 0, width: 2.44, widthIn: 0, thick: 127 },
    );
    // 3.5 m = 11 ft 5.8 in, 150 mm = 5.9 in
    assert.deepStrictEqual(
      convertSlabInputs(
        { length: 3.5, lengthIn: 0, width: 3.5, widthIn: 0, thick: 150 },
        "metric",
        "us",
      ),
      { length: 11, lengthIn: 5.8, width: 11, widthIn: 5.8, thick: 5.9 },
    );
  });
});
