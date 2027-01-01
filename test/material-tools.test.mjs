import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COMPACTION_FACTOR,
  LB_FT3_TO_KG_M3,
  cementEstimate,
  curbEstimate,
  fillDirtEstimate,
  grassSeedEstimate,
  gravelCalculatorEstimate,
  gravelCostEstimate,
  gravelDrivewayCostEstimate,
  gravelDrivewayEstimate,
  gravelWalkwayEstimate,
  gravelYardsEstimate,
  mortarEstimate,
  mulchEstimate,
  peaGravelApplicationDepth,
  peaGravelEstimate,
  publishedExamples,
  riverRockEstimate,
  sandEstimate,
  slabThicknessEstimate,
  sodEstimate,
  stoneEstimate,
  topsoilEstimate,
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
    "gravel-calculator": ["With 10% waste", "2.72 yd³"],
    "gravel-yards": ["Weight", "7.13 short tons"],
    "gravel-driveway-calculator": ["Total weight", "14.18 short tons"],
    "gravel-driveway-cost-calculator": ["Total", "$2,105.73"],
    "gravel-for-walkway": ["Bags (0.5 cu ft, surface)", "45 bags"],
    "gravel-cost-calculator": ["Material cost", "$211.11"],
    "mulch-calculator": ["Bags (2 cu ft)", "28 bags"],
    "grass-seed-calculator": ["Grass seed needed", "9.9 lb"],
    "sod-calculator": ["Installed cost", "$717"],
    "topsoil-calculator": ["Topsoil volume", "2.04 cu yd"],
    "sand-calculator": ["50 lb bags", "35 bags"],
    "pea-gravel-calculator": ["Weight in tons", "3.46 short tons"],
    "river-rock-calculator": ["Weight", "2.31 short tons (4,630 lb)"],
    "fill-dirt-calculator": ["Loose volume to order", "4.44 cu yd (120 cu ft)"],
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

describe("gravel calculator (batch 3)", () => {
  it("US default 20 × 10 ft, 4 in, #57, 10% waste", () => {
    const r = gravelCalculatorEstimate({
      shape: "rectangle",
      length: 20,
      width: 10,
      depth: 4,
      stone: "57",
      waste: 10,
      pricePerTon: "",
    });
    close(r.netVolume, "2.47");
    close(r.orderVolume, "2.72");
    close(r.weight, "3.87");
    close(r.coverage, "57", 0);
    assert.equal(r.densityLbYd3, 2850);
  });

  it("metric default 6 × 3 m, 100 mm, #57, 10% waste", () => {
    const r = gravelCalculatorEstimate(
      { shape: "rectangle", length: 6, width: 3, depth: 100, stone: "57", waste: 10 },
      "metric",
    );
    close(r.netVolume, "1.80", 3);
    close(r.weight, "3.35");
    close(r.coverage, "5.9", 1);
  });

  it("circle uses πr² and price adds a material cost", () => {
    const r = gravelCalculatorEstimate({
      shape: "circle",
      diameter: 10,
      depth: 2,
      waste: 0,
      pricePerTon: 30,
    });
    close(r.netVolume, "0.48");
    close(r.cost, "20.73");
  });
});

describe("gravel yards converter", () => {
  it("5 cubic yards of #57 → 7.13 short tons and back to 4.91", () => {
    const toTons = gravelYardsEstimate("toTons", { yards: 5, stone: "57", densityMode: "default" });
    close(toTons.volume, "5");
    close(toTons.weight, "7.13");
    close(toTons.tonsPerVol, "1.43");
    const fromTons = gravelYardsEstimate("fromTons", { tons: 7, stone: "57", densityMode: "default" });
    close(fromTons.volume, "4.91");
  });

  it("metric 4 m³ of #57 is 6.76 tonnes", () => {
    const r = gravelYardsEstimate(
      "toTons",
      { yards: 4, stone: "57", densityMode: "default" },
      "metric",
    );
    close(r.volume, "4");
    close(r.weight, "6.76");
  });
});

describe("gravel driveway calculator", () => {
  it("US default 40 × 12 ft, 3 in layers, 15% compaction", () => {
    const r = gravelDrivewayEstimate({
      length: 40,
      width: 12,
      baseDepth: 3,
      surfaceDepth: 3,
      compaction: 15,
    });
    close(r.area, "480");
    close(r.baseNet, "4.44");
    close(r.surfaceNet, "4.44");
    close(r.totalVolume, "10.22");
    close(r.totalWeight, "14.18");
    assert.equal(r.loads, 1);
  });

  it("metric 12 × 3.6 m, 75 mm layers, 15% compaction", () => {
    const r = gravelDrivewayEstimate(
      { length: 12, width: 3.6, baseDepth: 75, surfaceDepth: 75, compaction: 15 },
      "metric",
    );
    close(r.area, "43.2");
    close(r.totalVolume, "7.452", 3);
    close(r.totalWeight, "12.27");
  });
});

describe("gravel driveway cost calculator", () => {
  it("US default total and per-square-foot cost", () => {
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
    close(r.baseTons, "6.90");
    close(r.surfaceTons, "7.28");
    close(r.total, "2105.73");
    close(r.perArea, "4.39");
  });

  it("metric default total and per-m² cost", () => {
    const r = gravelDrivewayCostEstimate(
      {
        length: 12,
        width: 3.6,
        baseDepth: 75,
        surfaceDepth: 75,
        compaction: 15,
        basePricePerTon: 20,
        surfacePricePerTon: 25,
        delivery: 150,
        extras: 400,
        labour: 1200,
      },
      "metric",
    );
    close(r.total, "2026.87");
    close(r.perArea, "46.92");
  });
});

describe("gravel for walkway calculator", () => {
  it("US 30 × 3 ft, 3 in surface over 4 in base — 45 bags", () => {
    const r = gravelWalkwayEstimate({
      length: 30,
      width: 3,
      depth: 3,
      baseDepth: 4,
      stone: "57",
      waste: 0,
    });
    close(r.areaFt2, "90");
    close(r.surfaceNet, "0.83");
    close(r.surfaceTons, "1.19");
    close(r.baseTons, "1.50");
    assert.equal(r.bags, 45);
  });

  it("metric 9 × 0.9 m, 75 mm over 100 mm base", () => {
    const r = gravelWalkwayEstimate(
      { length: 9, width: 0.9, depth: 75, baseDepth: 100, stone: "57", waste: 0 },
      "metric",
    );
    close(r.area, "8.10");
    close(r.surfaceNet, "0.607", 3);
    assert.equal(r.bags, 39);
  });
});

describe("gravel cost calculator", () => {
  it("US price per ton, cubic yard and square foot agree", () => {
    const base = { area: 400, depth: 4, stone: "57", rate: 30, delivery: 150, taxRate: 0 };
    const ton = gravelCostEstimate("ton", base);
    close(ton.volume, "4.94");
    close(ton.tons, "7.04");
    close(ton.cost, "211.11");
    close(ton.perVol, "42.75");
    close(ton.total, "361.11");

    const yd3 = gravelCostEstimate("yd3", { ...base, rate: 43, taxRate: 8 });
    close(yd3.cost, "212.35");
    close(yd3.tax, "28.99");

    const sqft = gravelCostEstimate("sqft", { ...base, rate: 0.53 });
    close(sqft.cost, "212.00");
  });

  it("metric 37 m² at 100 mm", () => {
    const r = gravelCostEstimate(
      "ton",
      { area: 37, depth: 100, stone: "57", rate: 27, delivery: 150, taxRate: 0 },
      "metric",
    );
    close(r.volume, "3.70", 3);
    close(r.cost, "168.91");
  });
});

describe("mulch calculator", () => {
  it("US 10 × 20 ft at 3 in, 2 cu ft bags, 10% waste", () => {
    const r = mulchEstimate({ length: 10, width: 20, depth: 3, bagSize: "2", waste: 10 });
    close(r.netVolume, "1.85");
    close(r.orderVolume, "2.04");
    assert.equal(r.bags, 28);
    close(r.yardCoverage, "108", 0);
    close(r.bagCoverage, "8", 1);
  });

  it("metric 3 × 6 m at 75 mm with 50 L bags", () => {
    const r = mulchEstimate(
      { length: 3, width: 6, depth: 75, bagSize: "50", waste: 10 },
      "metric",
    );
    close(r.netVolume, "1.35", 3);
    close(r.orderVolume, "1.485", 3);
    assert.equal(r.bags, 30);
  });

  it("3 cu ft bags and zero waste", () => {
    const r = mulchEstimate({ length: 10, width: 20, depth: 3, bagSize: "3", waste: 0 });
    assert.equal(r.bags, 17);
  });
});

describe("grass seed calculator (batch 4)", () => {
  it("US default 50 × 30 ft, fescue new lawn at 6 lb, 10% waste", () => {
    const r = grassSeedEstimate(
      "dims",
      { length: 50, width: 30, rate: 6, bagSize: "50", waste: 10 },
      "us",
    );
    close(r.areaFt2, "1500");
    close(r.seedLb, "9.9");
    assert.equal(r.bags, 1);
    close(r.coverageFt2, "8333", 0);
  });

  it("metric area tab 135 m², 2.93 kg per 100 m², 25 kg bags", () => {
    const r = grassSeedEstimate(
      "area",
      { area: 135, rate: 2.93, bagSize: "25", waste: 10 },
      "metric",
    );
    close(r.areaM2, "135");
    close(r.seedKg, "4.35");
    assert.equal(r.bags, 1);
    close(r.coverageM2, "853", 0);
  });

  it("zero waste and 5 lb bags round up on the total", () => {
    const r = grassSeedEstimate(
      "area",
      { area: 1000, rate: 6, bagSize: "5", waste: 0 },
      "us",
    );
    close(r.seedLb, "6");
    assert.equal(r.bags, 2);
    close(r.coverageFt2, "833", 0);
  });
});

describe("sod calculator (batch 4)", () => {
  it("US default rectangle 40 × 30 ft with 5% waste", () => {
    const r = sodEstimate(
      "rect",
      {
        length: 40,
        width: 30,
        rollSize: "10",
        palletSize: "450",
        waste: 5,
        price: 0.45,
        labor: 0,
        delivery: 150,
      },
      "us",
    );
    close(r.sodArea, "1260");
    assert.equal(r.rolls, 126);
    assert.equal(r.pallets, 3);
    close(r.material, "567");
    close(r.installed, "717");
  });

  it("circle and triangle shapes", () => {
    const circle = sodEstimate(
      "circle",
      { diameter: 20, rollSize: "10", palletSize: "450", waste: 5, price: 0.45, delivery: 150 },
      "us",
    );
    close(circle.areaFt2, "314.16");
    close(circle.sodArea, "329.87");
    assert.equal(circle.rolls, 33);

    const triangle = sodEstimate(
      "triangle",
      { base: 30, height: 20, rollSize: "10", palletSize: "450", waste: 5, price: 0.45, delivery: 150 },
      "us",
    );
    close(triangle.sodArea, "315");
    assert.equal(triangle.rolls, 32);
  });

  it("metric uses 1 m² rolls and 40 m² pallets; labour adds to installed cost", () => {
    const metric = sodEstimate(
      "rect",
      {
        length: 12,
        width: 9,
        rollSize: "1",
        palletSize: "40",
        waste: 5,
        price: 4.84,
        labor: 0,
        delivery: 150,
      },
      "metric",
    );
    close(metric.sodArea, "113.4");
    assert.equal(metric.rolls, 114);
    assert.equal(metric.pallets, 3);
    close(metric.material, "548.86");

    const withLabor = sodEstimate(
      "rect",
      { length: 40, width: 30, rollSize: "10", palletSize: "450", waste: 5, price: 0.45, labor: 0.9, delivery: 150 },
      "us",
    );
    close(withLabor.installed, "1851");
  });
});

describe("topsoil calculator (batch 4)", () => {
  it("US default 10 × 10 ft at 6 in, screened, 10% compaction, 40 lb bags", () => {
    const r = topsoilEstimate(
      "dims",
      { length: 10, width: 10, depth: 6, material: "screened", compaction: 10, bagSize: "40lb", deliveredPrice: 0 },
      "us",
    );
    close(r.orderFt3, "55");
    close(r.orderYd3, "2.04");
    assert.equal(r.bags, 74);
    close(r.weightLb, "4909.96");
  });

  it("metric 3 × 3 m at 150 mm, 50 L bags", () => {
    const r = topsoilEstimate(
      "dims",
      { length: 3, width: 3, depth: 150, material: "screened", compaction: 10, bagSize: "50l", deliveredPrice: 0 },
      "metric",
    );
    close(r.areaFt2, "96.88");
    close(r.orderM3, "1.485", 3);
    assert.equal(r.bags, 30);
    close(r.weightKg, "2124", 0);
  });

  it("2 cu ft bags and a delivered price", () => {
    const bags = topsoilEstimate(
      "area",
      { area: 100, depth: 6, material: "screened", compaction: 10, bagSize: "2cuft" },
      "us",
    );
    assert.equal(bags.bags, 28);

    const priced = topsoilEstimate(
      "area",
      { area: 100, depth: 6, material: "screened", compaction: 10, bagSize: "40lb", deliveredPrice: 40 },
      "us",
    );
    close(priced.cost, "81.48");
  });
});

describe("sand calculator (batch 4)", () => {
  it("US default 20 × 10 ft at 1 in, masonry sand, 5% waste", () => {
    const r = sandEstimate(
      "dims",
      { length: 20, width: 10, depth: 1, sandType: "masonry", waste: 5, bagSize: "50lb" },
      "us",
    );
    close(r.netYd3, "0.62");
    close(r.weightLb, "1666.67");
    close(r.tons, "0.83");
    assert.equal(r.bags, 35);
    assert.equal(r.densityLbFt3, 100);
  });

  it("wet sand changes the weight only", () => {
    const r = sandEstimate(
      "dims",
      { length: 20, width: 10, depth: 1, sandType: "wet", waste: 5, bagSize: "50lb" },
      "us",
    );
    assert.equal(r.densityLbFt3, 115);
    close(r.weightLb, "1916.67");
    close(r.tons, "0.96");
  });

  it("metric 18 m² at 25 mm with 15 L bags", () => {
    const r = sandEstimate(
      "area",
      { area: 18, depth: 25, sandType: "masonry", waste: 5, bagSize: "15l" },
      "metric",
    );
    close(r.netM3, "0.45");
    close(r.weightKg, "721", 0);
    assert.equal(r.bags, 32);
  });
});

describe("pea gravel calculator (batch 4)", () => {
  it("US default 40 × 10 ft at 2 in, ⅝ in stone, 10% waste", () => {
    const r = peaGravelEstimate(
      "dims",
      { length: 40, width: 10, depth: 2, stoneSize: "5/8", waste: 10, bagSize: "0.5" },
      "us",
    );
    close(r.netYd3, "2.47");
    close(r.tons, "3.46");
    close(r.coverageFt2, "116", 0);
    assert.equal(r.bags, 147);
  });

  it("application presets set the depth in each unit system", () => {
    assert.equal(peaGravelApplicationDepth("driveway", "us"), 3);
    assert.equal(peaGravelApplicationDepth("driveway", "metric"), 75);
    assert.equal(peaGravelApplicationDepth("play", "metric"), 225);
    assert.equal(peaGravelApplicationDepth("drycreek", "us"), 3);
  });

  it("metric 36 m² at 50 mm with 15 L bags", () => {
    const r = peaGravelEstimate(
      "area",
      { area: 36, depth: 50, stoneSize: "5/8", waste: 10, bagSize: "15l" },
      "metric",
    );
    close(r.netM3, "1.80", 3);
    close(r.tonnes, "2.99");
    close(r.coverageM2, "12", 0);
    assert.equal(r.bags, 132);
  });
});

describe("river rock calculator (batch 4)", () => {
  it("US default 20 × 10 ft at 3 in, 1½–3 in rock, 10% waste", () => {
    const r = riverRockEstimate(
      "dims",
      { length: 20, width: 10, depth: 3, rockSize: "1.5", waste: 10, bagSize: "0.5" },
      "us",
    );
    close(r.netYd3, "1.85");
    close(r.tons, "2.31");
    close(r.weightLb, "4629.63");
    close(r.coverageFt2, "86", 0);
    assert.equal(r.bags, 110);
  });

  it("larger rock lowers tons per yard", () => {
    const r = riverRockEstimate(
      "dims",
      { length: 20, width: 10, depth: 3, rockSize: "3", waste: 10, bagSize: "0.5" },
      "us",
    );
    close(r.tons, "2.13");
    close(r.coverageFt2, "94", 0);
    assert.equal(r.densityLbYd3, 2300);
  });

  it("bulk 1-ton bags count by weight, not volume", () => {
    const r = riverRockEstimate(
      "dims",
      { length: 20, width: 10, depth: 3, rockSize: "1.5", waste: 10, bagSize: "bulk" },
      "us",
    );
    assert.equal(r.isBulk, true);
    assert.equal(r.bags, 3);
  });

  it("metric 18 m² at 75 mm with 15 L bags", () => {
    const r = riverRockEstimate(
      "area",
      { area: 18, depth: 75, rockSize: "1.5", waste: 10, bagSize: "15l" },
      "metric",
    );
    close(r.netM3, "1.35", 3);
    close(r.tonnes, "2.00");
    assert.equal(r.bags, 99);
  });
});

describe("fill dirt calculator (batch 4)", () => {
  it("US default 200 sq ft at 6 in, 20% compaction, 10 cu yd load", () => {
    const r = fillDirtEstimate(
      "dims",
      { length: 20, width: 10, depth: 6, material: "fill", compaction: 20, loadSize: "10" },
      "us",
    );
    close(r.compactedYd3, "3.70");
    close(r.looseYd3, "4.44");
    close(r.looseFt3, "120");
    close(r.tons, "5.33");
    assert.equal(r.loads, 1);
  });

  it("material density changes tons; load size changes truckloads", () => {
    const topsoil = fillDirtEstimate(
      "area",
      { area: 200, depth: 6, material: "topsoil", compaction: 20, loadSize: "10" },
      "us",
    );
    close(topsoil.tons, "4.67");

    const small = fillDirtEstimate(
      "dims",
      { length: 40, width: 20, depth: 6, material: "fill", compaction: 20, loadSize: "6" },
      "us",
    );
    assert.equal(small.loads, 3);
  });

  it("metric 18 m² at 150 mm with 7.5 m³ loads", () => {
    const r = fillDirtEstimate(
      "dims",
      { length: 6, width: 3, depth: 150, material: "fill", compaction: 20, loadSize: "7.5" },
      "metric",
    );
    close(r.compactedM3, "2.7");
    close(r.looseM3, "3.24");
    close(r.tonnes, "4.61");
    assert.equal(r.loads, 1);
  });
});
