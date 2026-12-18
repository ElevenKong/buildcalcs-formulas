import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COMPACTION_FACTOR,
  LB_FT3_TO_KG_M3,
  cementEstimate,
  curbEstimate,
  mortarEstimate,
  publishedExamples,
  slabThicknessEstimate,
  stoneEstimate,
  weightEstimate,
} from "../src/material-tools.mjs";

const close = (actual, expected, digits = 2) =>
  assert.equal(Number(actual.toFixed(digits)), Number(expected));

describe("stone calculator", () => {
  const base = {
    shape: "rectangle",
    length: 20,
    width: 10,
    depth: 3,
    stone: "57",
    waste: 8,
    compaction: false,
  };

  it("US default: 20 × 10 ft, 3 in, #57, 8% waste", () => {
    const r = stoneEstimate(base, "us");
    close(r.netVolume, "1.85");
    close(r.orderVolume, "2.00");
    close(r.weight, "2.85");
    close(r.coverage, "76", 0);
    assert.equal(r.densityLbYd3, 2850);
  });

  it("metric default: 6 × 3 m, 75 mm, #57, 8% waste", () => {
    const r = stoneEstimate(
      { ...base, length: 6, width: 3, depth: 75 },
      "metric",
    );
    close(r.netVolume, "1.35", 3);
    close(r.weight, "2.47");
    close(r.coverage, "7.9", 1);
    close(r.densityKgM3, "1691", 0);
  });

  it("circle area uses πr²", () => {
    const r = stoneEstimate(
      { ...base, shape: "circle", diameter: 10, depth: 2, waste: 0 },
      "us",
    );
    // π × 25 × 2/12 ÷ 27 = 0.4846 yd³
    close(r.netVolume, "0.48");
  });

  it("compaction applies only to #304 and screenings", () => {
    const compacted = stoneEstimate(
      { ...base, stone: "304", waste: 0, compaction: true },
      "us",
    );
    assert.equal(compacted.compactionApplied, true);
    close(compacted.orderVolume, "2.26");
    close(compacted.orderVolume / compacted.netVolume, String(COMPACTION_FACTOR));
    const ignored = stoneEstimate({ ...base, stone: "57", compaction: true }, "us");
    assert.equal(ignored.compactionApplied, false);
  });
});

describe("cement calculator", () => {
  const usDefault = {
    length: 10,
    width: 10,
    thick: 4,
    mixRatio: "1:2:3",
    bagSize: "94",
    waste: 5,
  };

  it("US default 10 × 10 ft × 4 in, 1:2:3, 94 lb, 5% waste", () => {
    const r = cementEstimate("dimensions", usDefault, "us");
    close(r.netVolume, "1.23");
    close(r.orderVolume, "1.30");
    assert.equal(r.bags, 9);
    close(r.sandVolume, "0.67");
    close(r.stoneVolume, "1.00");
    close(r.water, "51", 0);
  });

  it("volume tab and 80 lb bags", () => {
    const r = cementEstimate(
      "volume",
      { ...usDefault, volume: 1.23, bagSize: "80", waste: 0 },
      "us",
    );
    assert.equal(r.bags, 11);
  });

  it("custom ratio accepts 1–9 parts and clamps", () => {
    const r = cementEstimate(
      "dimensions",
      {
        ...usDefault,
        mixRatio: "custom",
        cementParts: 1,
        sandParts: 1,
        stoneParts: 1,
        bagSize: "50",
        waste: 0,
      },
      "us",
    );
    assert.equal(r.bags, 33);
    assert.equal(r.ratioLabel, "1:1:1");
  });

  it("metric default 3 × 3 m × 100 mm", () => {
    const r = cementEstimate(
      "dimensions",
      {
        length: 3,
        width: 3,
        thick: 100,
        mixRatio: "1:2:3",
        bagSize: "25",
        waste: 5,
      },
      "metric",
    );
    close(r.netVolume, "0.900", 3);
    close(r.orderVolume, "0.945", 3);
    assert.equal(r.bags, 15);
    close(r.water, "183", 0);
  });
});

describe("concrete weight calculator", () => {
  it("US slab default weighs 5,000 lb / 2.5 short tons", () => {
    const r = weightEstimate(
      "slab",
      { length: 10, width: 10, thick: 4, mixType: "normalReinforced" },
      "us",
    );
    close(r.volume, "1.23");
    close(r.weightUs.lb, "5000", 0);
    close(r.weightUs.shortTons, "2.50");
    assert.equal(r.density, 150);
  });

  it("metric slab default weighs 2,160 kg / 2.16 tonnes", () => {
    const r = weightEstimate(
      "slab",
      { length: 3, width: 3, thick: 100, mixType: "normalReinforced" },
      "metric",
    );
    close(r.volume, "0.900", 3);
    close(r.weightMetric.kg, "2160", 0);
    close(r.weightMetric.tonnes, "2.16");
    assert.equal(r.density, 2400);
  });

  it("volume, reverse weight, custom density and unit isolation", () => {
    const vol = weightEstimate(
      "volume",
      { volume: 2, mixType: "normalReinforced" },
      "us",
    );
    close(vol.weightUs.lb, "8100", 0);

    const reverseTon = weightEstimate(
      "fromWeight",
      { weight: 1, weightUnit: "short-ton", mixType: "normalReinforced" },
      "us",
    );
    close(reverseTon.volume, "0.49");

    const reverseTonne = weightEstimate(
      "fromWeight",
      { weight: 1, weightUnit: "tonne", mixType: "normalReinforced" },
      "metric",
    );
    close(reverseTonne.volume, "0.417", 3);

    const custom = weightEstimate(
      "slab",
      { length: 10, width: 10, thick: 4, mixType: "custom", customDensity: 160 },
      "us",
    );
    close(custom.weightUs.lb, "5333", 0);
    // 160 lb/ft³ = 160 × LB_FT3_TO_KG_M3 kg/m³
    assert.ok(Math.abs(160 * LB_FT3_TO_KG_M3 - 2562.95) < 0.1);
  });
});

describe("mortar calculator", () => {
  const usDefault = {
    wallArea: 100,
    blockType: "8",
    jointWidth: 0.375,
    mixType: "S",
    bagSize: "80",
    waste: 10,
  };

  it("US default premixed: 100 sq ft, 8 in block, 3/8 in, Type S", () => {
    const r = mortarEstimate("premixed", usDefault, "us");
    close(r.netVolume, "2.00");
    close(r.orderVolume, "2.20");
    assert.equal(r.bags, 4);
    close(r.water, "3", 0);
  });

  it("US site mix 1:4 splits cement and sand", () => {
    const r = mortarEstimate(
      "site",
      { wallArea: 100, blockType: "8", jointWidth: 0.375, mixRatio: "1:4", waste: 10 },
      "us",
    );
    close(r.sandVolume, "1.76");
    close(r.cementVolume, "0.44");
    close(r.cementLb, "41", 0);
    assert.equal(r.cementBags, 1);
  });

  it("metric default uses m², mm, m³, 25 kg bags and litres", () => {
    const r = mortarEstimate(
      "premixed",
      {
        wallArea: 10,
        blockType: "8",
        jointWidth: 10,
        mixType: "S",
        bagSize: "25",
        waste: 10,
      },
      "metric",
    );
    close(r.netVolume, "0.064", 3);
    assert.equal(r.bags, 6);
  });

  it("brick, wide joint and 1:3 ratio", () => {
    const brick = mortarEstimate(
      "premixed",
      { ...usDefault, blockType: "brick", waste: 0 },
      "us",
    );
    close(brick.netVolume, "4.50");
    assert.equal(brick.bags, 7);

    const wide = mortarEstimate(
      "premixed",
      { ...usDefault, jointWidth: 0.75, waste: 0 },
      "us",
    );
    close(wide.netVolume, "4.00");

    const ratio = mortarEstimate(
      "site",
      { wallArea: 100, blockType: "8", jointWidth: 0.375, mixRatio: "1:3", waste: 0 },
      "us",
    );
    close(ratio.sandVolume, "1.50");
    close(ratio.cementVolume, "0.50");
  });
});

describe("curb calculator", () => {
  const base = {
    runLength: 100,
    curbHeight: 8,
    curbWidth: 6,
    buriedDepth: 0,
    apron: "0",
    apronThickness: 6,
    waste: 10,
  };

  it("US default: 100 ft, 6 × 8 in, 10% waste", () => {
    const r = curbEstimate(base, "us");
    close(r.netVolume, "1.23");
    close(r.orderVolume, "1.36");
    assert.equal(r.bags, 62);
    close(r.perLinear, "0.0123", 4);
  });

  it("buried depth and apron are separate volumes", () => {
    const buried = curbEstimate({ ...base, buriedDepth: 12, waste: 0 }, "us");
    close(buried.netVolume, "3.09");
    const apron = curbEstimate(
      { ...base, apron: "24", apronThickness: 6, waste: 0 },
      "us",
    );
    close(apron.netVolume, "4.94");
  });

  it("metric default and apron in mm", () => {
    const metric = curbEstimate(
      {
        runLength: 30,
        curbHeight: 200,
        curbWidth: 150,
        buriedDepth: 0,
        apron: "0",
        apronThickness: 150,
        waste: 10,
      },
      "metric",
    );
    close(metric.netVolume, "0.900", 3);
    close(metric.orderVolume, "0.990", 3);
    assert.equal(metric.bags, 85);
    close(metric.perLinear, "0.03", 3);

    const withApron = curbEstimate(
      {
        runLength: 30,
        curbHeight: 200,
        curbWidth: 150,
        buriedDepth: 0,
        apron: "600",
        apronThickness: 150,
        waste: 0,
      },
      "metric",
    );
    close(withApron.netVolume, "3.600", 3);
  });
});

describe("slab thickness calculator", () => {
  it("US default 10 × 10 ft, 4 in, 5% waste", () => {
    const r = slabThicknessEstimate(
      { length: 10, width: 10, thicknessPreset: "4", waste: 5 },
      "us",
    );
    close(r.area, "100");
    close(r.netVolume, "1.23");
    close(r.orderVolume, "1.30");
    assert.equal(r.bags, 59);
  });

  it("metric default 3 × 3 m, 100 mm and 150 mm preset", () => {
    const r = slabThicknessEstimate(
      { length: 3, width: 3, thicknessPreset: "4", waste: 5 },
      "metric",
    );
    close(r.area, "9.00");
    close(r.netVolume, "0.900", 3);
    close(r.orderVolume, "0.945", 3);
    assert.equal(r.bags, 81);

    const six = slabThicknessEstimate(
      { length: 10, width: 10, thicknessPreset: "6", waste: 0 },
      "us",
    );
    close(six.netVolume, "1.85");
  });

  it("custom thickness converts mm to inches", () => {
    const r = slabThicknessEstimate(
      {
        length: 3,
        width: 3,
        thicknessPreset: "custom",
        customThickness: 250,
        waste: 0,
      },
      "metric",
    );
    close(r.netVolume, "2.250", 3);
  });
});

describe("published default examples", () => {
  const expected = {
    "stone-calculator": ["Weight", "2.85 short tons"],
    "cement-calculator": ["Cement", "9 bags (94 lb)"],
    "weight-calculator": ["Weight", "5,000 lb"],
    "mortar-calculator": ["Bags of Type S (80 lb)", "4 bags"],
    "curb-calculator": ["Curb volume (net)", "1.23 yd³"],
    "slab-thickness": ["Concrete", "1.23 yd³"],
  };
  for (const [key, [label, value]] of Object.entries(expected)) {
    it(`${key} prints ${label} = ${value} on load`, () => {
      const rows = publishedExamples[key]();
      assert.equal(rows[label], value);
    });
  }

  it("never prints NaN or Infinity", () => {
    for (const build of Object.values(publishedExamples)) {
      for (const value of Object.values(build())) {
        assert.doesNotMatch(String(value), /NaN|Infinity|undefined/);
      }
    }
  });
});
