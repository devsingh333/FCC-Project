import assert from "node:assert/strict";
import test from "node:test";
import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMETERS,
} from "../src/config/cloudwise.config.ts";
import {
  calculateInstancesNeeded,
  estimateCloudWise,
  simulateElasticity,
  validateWorkloadInput,
  WORKLOAD_TEMPLATES,
} from "../src/lib/cloudwise-engine.ts";

test("Page 1 system parameters and instance formula", () => {
  assert.equal(SYSTEM_PARAMETERS.targetUtilisation, 0.7);
  assert.equal(SYSTEM_PARAMETERS.minInstances, 1);
  assert.equal(SYSTEM_PARAMETERS.scaleUpDelayHours, 1);

  // Small VM = 100 req/s * 0.7 = 70 req/s effective capacity
  assert.equal(calculateInstancesNeeded(0, 100), 1); // never below minimum
  assert.equal(calculateInstancesNeeded(70, 100), 1);
  assert.equal(calculateInstancesNeeded(71, 100), 2);
  assert.equal(calculateInstancesNeeded(260, 150), 3); // ceil(260 / 105) = 3
});

test("Validation rejects invalid payloads clearly", () => {
  const bad = validateWorkloadInput({
    users: -5,
    trafficCurve: [10, 20],
    storageGb: -1,
    dataOutGb: "abc",
    osControlNeeded: "yes",
    dataOnCampus: false,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.users);
  assert.ok(bad.errors.trafficCurve);
  assert.ok(bad.errors.storageGb);
  assert.ok(bad.errors.dataOutGb);
  assert.ok(bad.errors.osControlNeeded);
});

test("Elasticity simulator detects SLA breach hours caused by 1h scale-up delay", () => {
  // Flat 20 req/s except a sudden jump to 200 req/s at hour 8
  const curve = new Array(24).fill(20);
  curve[8] = 200;
  curve[9] = 200;

  const sim = simulateElasticity(curve, "iaas-small");
  // At hour 8: needed = ceil(200/70) = 3, serving = 1 -> SLA breach at hour 8
  // At hour 9: new instances arrive -> serving = 3, needed = 3 -> no breach at hour 9
  assert.deepEqual(sim.slaBreachHours, [8]);
  assert.equal(sim.peakInstances, 3);
  assert.ok(sim.overProvisioningWastePercent > 50);
  assert.ok(sim.moneySavedByScalingPerMonthInr > 0);
});

test("Monthly cost comparison separates compute, storage, and transfer across 5 options", () => {
  const erp = WORKLOAD_TEMPLATES[0].input;
  const result = estimateCloudWise(erp);

  assert.equal(result.monthlyCosts.length, 5);
  for (const opt of result.monthlyCosts) {
    assert.equal(
      opt.storageInr,
      erp.storageGb * ABES_CLOUD_RATE_CARD.storagePerGbMonthInr
    );
    assert.equal(
      opt.transferInr,
      erp.dataOutGb * ABES_CLOUD_RATE_CARD.dataTransferOutPerGbInr
    );
    assert.equal(
      Math.round((opt.computeInr + opt.storageInr + opt.transferInr) * 100) /
        100,
      opt.totalInr
    );
  }
});

test("Recommendation rules cover Public, Private, Hybrid, Community and IaaS, PaaS, SaaS", () => {
  const erp = estimateCloudWise(WORKLOAD_TEMPLATES[0].input); // dataOnCampus=true, peak=260 -> Hybrid + PaaS
  assert.equal(erp.recommendation.deploymentModel, "Hybrid");
  assert.equal(erp.recommendation.serviceModel, "PaaS");

  const flash = estimateCloudWise(WORKLOAD_TEMPLATES[2].input); // osControlNeeded=true -> IaaS + Public
  assert.equal(flash.recommendation.deploymentModel, "Public");
  assert.equal(flash.recommendation.serviceModel, "IaaS");

  const saas = estimateCloudWise(WORKLOAD_TEMPLATES[3].input); // 35 users, low traffic -> SaaS + Public
  assert.equal(saas.recommendation.deploymentModel, "Public");
  assert.equal(saas.recommendation.serviceModel, "SaaS");

  const consortium = estimateCloudWise(WORKLOAD_TEMPLATES[4].input); // multiInstitution=true -> Community
  assert.equal(consortium.recommendation.deploymentModel, "Community");
});

test("Mixed plan never costs more than pure On-Demand or pure Reserved IaaS", () => {
  for (const tpl of WORKLOAD_TEMPLATES) {
    const res = estimateCloudWise(tpl.input);
    const onDemand = res.monthlyCosts.find(
      (o) => o.id === "on-demand-iaas"
    )!.totalInr;
    const reserved = res.monthlyCosts.find(
      (o) => o.id === "reserved-iaas"
    )!.totalInr;
    assert.ok(res.mixedPlan.totalInr <= onDemand + 0.01);
    assert.ok(res.mixedPlan.totalInr <= reserved + 0.01);
  }
});
