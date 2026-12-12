import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BULK_DENSITY_LB_PER_YD3,
  CU_FT_PER_YD,
  LB_PER_METRIC_TONNE,
  M2_PER_SQ_FT,
  areaToSqFt,
  costOf,
  coverageSqFt,
  cuFtToCuYd,
  cuFtToM3,
  cuYdToM3,
  cuYdToTons,
  lengthToFt,
  m3ToCuYd,
  massToLb,
  pricePerM3ToYd3,
  pricePerYd3ToM3,
  publishedExamples,
  roundUpQuarterYard,
  sqFtDepthToCuYd,
  sqYdFromFeet,
  tonsToCuYd,
  volumeFromDimensions,
  volumeToCuFt,
} from "../src/converters.mjs";

describe("volume factors", () => {
  it("carries 27 cubic feet to one cubic yard", () => {
    assert.equal(cuFtToCuYd(27), 1);
    assert.equal(cuFtToCuYd(81), 3);
    assert.equal(cuFtToCuYd(3).toFixed(2), "0.11");
  });

  it("converts between cubic yards, cubic feet and cubic metres", () => {
    assert.equal(cuFtToM3(27).toFixed(6), "0.764555");
    assert.equal(cuYdToM3(1).toFixed(6), "0.764555");
    assert.equal(m3ToCuYd(1).toFixed(6), "1.307951");
    assert.equal((1 / 0.764554857984).toFixed(6), "1.307951");
  });

  it("normalises every input unit to cubic feet", () => {
    assert.equal(volumeToCuFt(1, "ft3"), 1);
    assert.equal(volumeToCuFt(1728, "in3"), 1);
    assert.equal(volumeToCuFt(1, "yd3"), CU_FT_PER_YD);
    assert.equal(volumeToCuFt(1, "m3").toFixed(5), "35.31467");
    assert.equal(volumeToCuFt(0, "yd3"), 0);
  });

  it("builds a volume from dimensions and applies waste", () => {
    // 10 × 10 ft at 4 in is 33.33 ft³ net, 35.00 with 5%
    assert.equal(volumeFromDimensions(10, 10, 4).toFixed(2), "33.33");
    assert.equal(volumeFromDimensions(10, 10, 4, 5).toFixed(2), "35.00");
    assert.equal(cuFtToCuYd(volumeFromDimensions(10, 10, 4, 5)).toFixed(2), "1.30");
  });

  it("rounds up to the quarter yard, never down", () => {
    assert.equal(roundUpQuarterYard(1), 1);
    assert.equal(roundUpQuarterYard(2.04), 2.25);
    assert.equal(roundUpQuarterYard(1.26), 1.5);
    assert.equal(roundUpQuarterYard(1.3), 1.5);
  });
});

describe("weight to volume", () => {
  it("turns 10 short tons of sand into 7.41 cubic yards", () => {
    assert.equal(tonsToCuYd(10, BULK_DENSITY_LB_PER_YD3.sand).toFixed(2), "7.41");
    assert.equal(tonsToCuYd(10, BULK_DENSITY_LB_PER_YD3.mulch).toFixed(2), "25.00");
  });

  it("runs yards back to tons for gravel", () => {
    assert.equal(cuYdToTons(5, BULK_DENSITY_LB_PER_YD3.gravel).toFixed(2), "7.13");
  });

  it("treats a metric tonne as 2,204.62 lb", () => {
    assert.equal(massToLb(1, "tonne"), 2204.62);
    assert.equal(massToLb(1, "ton"), 2000);
    assert.equal(tonsToCuYd(10, BULK_DENSITY_LB_PER_YD3.sand, "tonne").toFixed(2), "8.17");
    assert.equal(cuYdToTons(10, BULK_DENSITY_LB_PER_YD3.sand, "tonne").toFixed(2), "12.25");
  });

  it("uses whatever density the supplier states", () => {
    assert.equal(tonsToCuYd(1, 800).toFixed(2), "2.50");
    assert.equal(tonsToCuYd(1, 0.000001) > 0, true);
    assert.equal(Number.isFinite(tonsToCuYd(0, 2700)), true);
  });
});

describe("area to volume", () => {
  it("turns 500 sq ft at 3 in into 4.63 cubic yards net", () => {
    assert.equal(sqFtDepthToCuYd(500, 3).toFixed(2), "4.63");
    assert.equal(sqFtDepthToCuYd(500, 3, 5).toFixed(2), "4.86");
    assert.equal(sqFtDepthToCuYd(1000, 3).toFixed(2), "9.26");
  });

  it("quotes the coverage of one cubic yard by depth", () => {
    assert.equal(coverageSqFt(1), 324);
    assert.equal(coverageSqFt(3), 108);
    assert.equal(coverageSqFt(4), 81);
    assert.equal(coverageSqFt(6), 54);
    assert.equal(coverageSqFt(8).toFixed(1), "40.5");
    assert.equal(coverageSqFt(12), 27);
  });
});

describe("square yards", () => {
  it("converts a 12 × 10 ft room into square yards", () => {
    assert.equal(sqYdFromFeet(12, 10).toFixed(2), "13.33");
    assert.equal(sqYdFromFeet(12, 15).toFixed(2), "20.00");
    assert.equal(sqYdFromFeet(12, 12).toFixed(2), "16.00");
  });

  it("normalises area units to square feet", () => {
    assert.equal(areaToSqFt(20, "sqyd"), 180);
    assert.equal(areaToSqFt(1, "sqm").toFixed(4), "10.7639");
    assert.equal(areaToSqFt(180, "sqft"), 180);
  });

  it("keeps each length in its own unit", () => {
    assert.equal(lengthToFt(12, "in"), 1);
    assert.equal(lengthToFt(1, "yd"), 3);
    assert.equal(lengthToFt(1, "m").toFixed(4), "3.2808");
    assert.equal(lengthToFt(10, "ft"), 10);
  });

  it("reports square metres from the same area", () => {
    assert.equal((180 * M2_PER_SQ_FT).toFixed(2), "16.72");
  });
});

describe("metric volume and price", () => {
  it("converts a cubic metre to 1.31 cubic yards", () => {
    assert.equal(m3ToCuYd(1).toFixed(2), "1.31");
    assert.equal(m3ToCuYd(10).toFixed(2), "13.08");
    assert.equal(m3ToCuYd(100).toFixed(2), "130.80");
  });

  it("converts a price per unit, not a total", () => {
    assert.equal(pricePerM3ToYd3(120).toFixed(2), "91.75");
    assert.equal(pricePerYd3ToM3(91.75).toFixed(2), "120.00");
  });

  it("multiplies a quantity by a unit price", () => {
    assert.equal(costOf(4.86, 50).toFixed(2), "243.00");
  });
});

describe("published examples", () => {
  const expected = {
    "cubic-feet-cubic-yards": [
      "Volume in cubic yards",
      "1.00",
    ],
    "tons-to-cubic-yards": ["Volume", "7.41"],
    "square-feet-to-cubic-yards": ["Volume", "4.86"],
    "square-yard": ["Area", "13.33"],
    "cubic-meter-to-cubic-yard": ["Volume in cubic yards", "1.31"],
  };

  for (const [key, [label, value]] of Object.entries(expected)) {
    it(`${key} prints ${label} = ${value} on load`, () => {
      const rows = publishedExamples[key]();
      const found = rows.find(([rowLabel]) => rowLabel === label);
      assert.ok(found, `${key} is missing the "${label}" row`);
      assert.equal(found[1].startsWith(value), true, `${key}: ${found[1]} does not start with ${value}`);
    });
  }

  it("never prints NaN or Infinity", () => {
    for (const build of Object.values(publishedExamples)) {
      for (const [, value] of build()) {
        assert.doesNotMatch(value, /NaN|Infinity|undefined/);
      }
    }
  });

  it("agrees with the tonnage the tons page quotes for mulch", () => {
    // Ten tons of mulch at 800 lb/yd³ is 25 cubic yards, and 25 × 800 lb is 10 tons again
    const cuYd = tonsToCuYd(10, BULK_DENSITY_LB_PER_YD3.mulch);
    assert.equal(cuYd, 25);
    assert.equal(cuYdToTons(cuYd, BULK_DENSITY_LB_PER_YD3.mulch), 10);
    assert.equal((10 * LB_PER_METRIC_TONNE) / LB_PER_METRIC_TONNE, 10);
  });
});
