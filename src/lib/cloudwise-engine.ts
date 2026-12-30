import {
  ABES_CLOUD_RATE_CARD,
  type IaasSizeKey,
  SYSTEM_PARAMETERS,
  VALIDATION_LIMITS,
} from "../config/cloudwise.config.ts";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";
export type ElasticityTierKey =
  | "iaas-small"
  | "iaas-medium"
  | "iaas-large"
  | "paas";

export interface WorkloadInput {
  name?: string;
  users: number;
  trafficCurve: number[]; // 24 hourly req/s values (0..23)
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  multiInstitution?: boolean;
  elasticityTier?: ElasticityTierKey;
}

export interface ValidationResult {
  valid: boolean;
  data?: WorkloadInput;
  errors: Record<string, string>;
}

export interface OptionCostBreakdown {
  id: string;
  label: string;
  subtitle: string;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  notes: string;
  isCheapest: boolean;
}

export interface IaasTierSummary {
  size: IaasSizeKey;
  name: string;
  specs: string;
  capacityRps: number;
  hourlyRateInr: number;
  onDemandComputeInr: number;
  reservedComputeInr: number;
  peakInstances: number;
  dailyInstanceHours: number;
}

export interface MixedPlanResult {
  tierSize: IaasSizeKey;
  tierName: string;
  reservedInstances: number;
  peakOnDemandInstances: number;
  maxInstancesNeeded: number;
  reservedComputeInr: number;
  onDemandBurstComputeInr: number;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  totalInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
}

export interface HourlySimulationPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  servingInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityRps: number;
  rawCapacityRps: number;
  slaBreach: boolean;
  deficitInstances: number;
}

export interface ElasticitySimulationResult {
  tierKey: ElasticityTierKey;
  tierName: string;
  capacityPerInstanceRps: number;
  hourlyRateInr: number;
  peakInstances: number;
  totalNeededInstanceHoursPerDay: number;
  totalFixedPeakInstanceHoursPerDay: number;
  overProvisioningWastePercent: number;
  moneySavedByScalingPerMonthInr: number;
  slaBreachHours: number[];
  slaBreachCount: number;
  hourly: HourlySimulationPoint[];
}

export interface RuleDefinition {
  id: string;
  category: "deployment" | "service";
  title: string;
  conditionSummary: string;
  outcome: string;
  cloudConcept: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  matchedServiceRuleId: string;
  matchedDeploymentRuleId: string;
  serviceReason: string;
  deploymentReason: string;
  combinedSummary: string;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  bestCloudCumulativeInr: number;
  onDemandIaasCumulativeInr: number;
  paasCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  horizonMonths: number;
  onPremiseServersNeeded: number;
  onPremiseUpfrontCapexInr: number;
  onPremiseMonthlyRecurringInr: number;
  bestCloudOptionLabel: string;
  bestCloudMonthlyInr: number;
  breakEvenMonthVsBestCloud: number | null;
  breakEvenMonthVsOnDemandIaas: number | null;
  points: BreakEvenPoint[];
}

export interface CloudWiseEstimate {
  input: WorkloadInput;
  parameters: typeof SYSTEM_PARAMETERS;
  trafficSummary: {
    peakRps: number;
    minRps: number;
    avgRps: number;
    peakToAvgRatio: number;
    peakHour: number;
  };
  iaasTiers: IaasTierSummary[];
  bestOnDemandIaasSize: IaasSizeKey;
  bestReservedIaasSize: IaasSizeKey;
  monthlyCosts: OptionCostBreakdown[];
  cheapestOptionId: string;
  mixedPlan: MixedPlanResult;
  elasticity: ElasticitySimulationResult;
  recommendation: RecommendationResult;
  breakEven: BreakEvenAnalysis;
}

export interface WorkloadTemplate {
  id: string;
  name: string;
  tagline: string;
  input: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    tagline: "Morning attendance & portal rush, campus data residency",
    input: {
      name: "ABES College ERP Portal",
      users: 1800,
      trafficCurve: [
        10, 8, 8, 8, 10, 15, 35, 95, 240, 260, 230, 210, 190, 220, 210, 185,
        150, 90, 65, 50, 40, 30, 20, 12,
      ],
      storageGb: 150,
      dataOutGb: 180,
      osControlNeeded: false,
      dataOnCampus: true,
      multiInstitution: false,
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    tagline: "Sharp lunch & dinner peaks, public cloud elasticity",
    input: {
      name: "CampusBite Food Delivery",
      users: 3200,
      trafficCurve: [
        25, 15, 10, 10, 12, 18, 30, 55, 85, 110, 160, 290, 340, 280, 170, 120,
        150, 220, 350, 460, 430, 310, 160, 70,
      ],
      storageGb: 250,
      dataOutGb: 650,
      osControlNeeded: false,
      dataOnCampus: false,
      multiInstitution: false,
    },
  },
  {
    id: "ecommerce-flash",
    name: "E-Commerce Flash Sale",
    tagline: "Extreme 2-hour spike needing OS tuning & mixed capacity",
    input: {
      name: "CampusMart Flash Sale",
      users: 5000,
      trafficCurve: [
        40, 35, 30, 30, 35, 45, 65, 95, 120, 140, 150, 160, 165, 150, 140, 135,
        150, 190, 280, 680, 760, 420, 180, 80,
      ],
      storageGb: 400,
      dataOutGb: 1200,
      osControlNeeded: true,
      dataOnCampus: false,
      multiInstitution: false,
    },
  },
  {
    id: "steady-saas",
    name: "Steady B2B Tool",
    tagline: "15-person startup team — SaaS beats running dedicated VMs",
    input: {
      name: "Incubation CRM Workspace",
      users: 15,
      trafficCurve: [
        12, 10, 10, 10, 10, 12, 18, 30, 55, 75, 80, 85, 70, 80, 85, 78, 65, 45,
        30, 24, 20, 18, 15, 12,
      ],
      storageGb: 50,
      dataOutGb: 80,
      osControlNeeded: false,
      dataOnCampus: false,
      multiInstitution: false,
    },
  },
  {
    id: "campus-consortium",
    name: "University Consortium",
    tagline: "Shared inter-college academic workload (Community Cloud)",
    input: {
      name: "AKTU Shared Lab Grid",
      users: 900,
      trafficCurve: [
        20, 15, 15, 15, 20, 30, 50, 110, 180, 220, 210, 200, 175, 210, 205, 190,
        160, 120, 90, 75, 60, 45, 30, 25,
      ],
      storageGb: 500,
      dataOutGb: 300,
      osControlNeeded: true,
      dataOnCampus: false,
      multiInstitution: true,
    },
  },
];

export const RECOMMENDATION_RULES_DOC: RuleDefinition[] = [
  {
    id: "DEP-1",
    category: "deployment",
    title: "Multi-Institution Shared Workload",
    conditionSummary: "multiInstitution === true",
    outcome: "Community Cloud",
    cloudConcept:
      "Community deployment pools infrastructure across organizations with shared governance and compliance.",
  },
  {
    id: "DEP-2",
    category: "deployment",
    title: "Campus Data Residency + High Burst or Egress",
    conditionSummary:
      "dataOnCampus === true AND (peakRps >= 250 OR peakToAvgRatio >= 2.5 OR dataOutGb >= 500)",
    outcome: "Hybrid Cloud",
    cloudConcept:
      "Hybrid deployment keeps sensitive campus data on-premise while bursting peak traffic to public cloud elasticity.",
  },
  {
    id: "DEP-3",
    category: "deployment",
    title: "Campus Data Residency + Predictable Load",
    conditionSummary: "dataOnCampus === true (without high burst/egress)",
    outcome: "Private Cloud",
    cloudConcept:
      "Private deployment isolates all compute and storage inside campus-controlled infrastructure.",
  },
  {
    id: "DEP-4",
    category: "deployment",
    title: "Standard Startup Workload",
    conditionSummary: "dataOnCampus === false AND multiInstitution === false",
    outcome: "Public Cloud",
    cloudConcept:
      "Public deployment leverages pay-as-you-go multi-tenant cloud economics with zero upfront CAPEX.",
  },
  {
    id: "SVC-1",
    category: "service",
    title: "OS-Level Control Required",
    conditionSummary: "osControlNeeded === true",
    outcome: "IaaS",
    cloudConcept:
      "Infrastructure as a Service provides root OS access, custom kernels, and VM sizing control.",
  },
  {
    id: "SVC-2",
    category: "service",
    title: "Turnkey Low-Traffic Per-User Workload",
    conditionSummary:
      "osControlNeeded === false AND saasMonthly <= paasMonthly AND saasMonthly <= bestIaasOnDemandMonthly AND peakRps <= 150",
    outcome: "SaaS",
    cloudConcept:
      "Software as a Service removes runtime/infrastructure management when ₹150/user/month beats elastic compute.",
  },
  {
    id: "SVC-3",
    category: "service",
    title: "Managed Application Runtime",
    conditionSummary: "osControlNeeded === false (default when SaaS rule not met)",
    outcome: "PaaS",
    cloudConcept:
      "Platform as a Service automates deployment and 1-instance-at-a-time elasticity without OS upkeep.",
  },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatHourLabel(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

export function validateWorkloadInput(raw: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: { body: "Request payload must be a JSON object." },
    };
  }

  const obj = raw as Record<string, unknown>;

  const users = Number(obj.users);
  if (
    !Number.isFinite(users) ||
    !Number.isInteger(users) ||
    users < VALIDATION_LIMITS.minUsers ||
    users > VALIDATION_LIMITS.maxUsers
  ) {
    errors.users = `Users must be an integer between ${VALIDATION_LIMITS.minUsers} and ${VALIDATION_LIMITS.maxUsers.toLocaleString("en-IN")}.`;
  }

  const storageGb = Number(obj.storageGb);
  if (
    !Number.isFinite(storageGb) ||
    storageGb < VALIDATION_LIMITS.minStorageGb ||
    storageGb > VALIDATION_LIMITS.maxStorageGb
  ) {
    errors.storageGb = `Storage (GB) must be between ${VALIDATION_LIMITS.minStorageGb} and ${VALIDATION_LIMITS.maxStorageGb.toLocaleString("en-IN")}.`;
  }

  const dataOutGb = Number(obj.dataOutGb);
  if (
    !Number.isFinite(dataOutGb) ||
    dataOutGb < VALIDATION_LIMITS.minDataOutGb ||
    dataOutGb > VALIDATION_LIMITS.maxDataOutGb
  ) {
    errors.dataOutGb = `Data-out (GB) must be between ${VALIDATION_LIMITS.minDataOutGb} and ${VALIDATION_LIMITS.maxDataOutGb.toLocaleString("en-IN")}.`;
  }

  if (typeof obj.osControlNeeded !== "boolean") {
    errors.osControlNeeded = "osControlNeeded must be a boolean.";
  }

  if (typeof obj.dataOnCampus !== "boolean") {
    errors.dataOnCampus = "dataOnCampus must be a boolean.";
  }

  let normalizedCurve: number[] = [];
  if (
    !Array.isArray(obj.trafficCurve) ||
    obj.trafficCurve.length !== VALIDATION_LIMITS.curveLength
  ) {
    errors.trafficCurve = `trafficCurve must be an array of exactly ${VALIDATION_LIMITS.curveLength} hourly req/s numbers.`;
  } else {
    normalizedCurve = obj.trafficCurve.map((val) => Number(val));
    const badIndex = normalizedCurve.findIndex(
      (n) =>
        !Number.isFinite(n) ||
        n < VALIDATION_LIMITS.minRps ||
        n > VALIDATION_LIMITS.maxRps
    );
    if (badIndex !== -1) {
      errors.trafficCurve = `Hour ${badIndex} req/s must be a number between ${VALIDATION_LIMITS.minRps} and ${VALIDATION_LIMITS.maxRps.toLocaleString("en-IN")}.`;
    }
  }

  const validTiers: ElasticityTierKey[] = [
    "iaas-small",
    "iaas-medium",
    "iaas-large",
    "paas",
  ];
  let elasticityTier: ElasticityTierKey | undefined;
  if (obj.elasticityTier !== undefined && obj.elasticityTier !== null) {
    if (validTiers.includes(obj.elasticityTier as ElasticityTierKey)) {
      elasticityTier = obj.elasticityTier as ElasticityTierKey;
    } else {
      errors.elasticityTier = `elasticityTier must be one of: ${validTiers.join(", ")}.`;
    }
  }

  const name =
    typeof obj.name === "string" && obj.name.trim().length > 0
      ? obj.name.trim().slice(0, 80)
      : undefined;

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      name,
      users,
      trafficCurve: normalizedCurve,
      storageGb,
      dataOutGb,
      osControlNeeded: obj.osControlNeeded as boolean,
      dataOnCampus: obj.dataOnCampus as boolean,
      multiInstitution: Boolean(obj.multiInstitution),
      elasticityTier,
    },
  };
}

/**
 * Page 1 formula:
 * Instances needed in an hour = ceiling(requests per second / (instance capacity * target utilisation)),
 * never below minimum instances.
 */
export function calculateInstancesNeeded(
  rps: number,
  capacityRps: number
): number {
  const effectiveCap = capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  if (effectiveCap <= 0) return SYSTEM_PARAMETERS.minInstances;
  const computed = Math.ceil(rps / effectiveCap);
  return Math.max(SYSTEM_PARAMETERS.minInstances, computed);
}

/**
 * Simulates hourly elasticity with scale-up delay (default 1 hour) and immediate scale-down.
 * Uses a 48-hour warmup + steady-state cycle so flat traffic has zero artificial midnight breaches,
 * while every upward ramp triggers an SLA breach during the boot-delay window.
 */
export function simulateElasticity(
  trafficCurve: number[],
  tierKey: ElasticityTierKey
): ElasticitySimulationResult {
  const tierSpec =
    tierKey === "paas"
      ? ABES_CLOUD_RATE_CARD.paas
      : tierKey === "iaas-small"
        ? ABES_CLOUD_RATE_CARD.iaas.small
        : tierKey === "iaas-medium"
          ? ABES_CLOUD_RATE_CARD.iaas.medium
          : ABES_CLOUD_RATE_CARD.iaas.large;

  const needed = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, tierSpec.capacityRps)
  );
  const peakInstances = Math.max(...needed);
  const delay = Math.max(0, Math.floor(SYSTEM_PARAMETERS.scaleUpDelayHours));

  // Simulate 2 cycles (48 hours) to reach steady periodic behavior
  const totalSimHours = 48;
  const readyAtHour = new Array<number>(totalSimHours + delay + 2).fill(
    SYSTEM_PARAMETERS.minInstances
  );
  let running: number = SYSTEM_PARAMETERS.minInstances;

  const servingFull = new Array<number>(totalSimHours).fill(
    SYSTEM_PARAMETERS.minInstances
  );

  for (let t = 0; t < totalSimHours; t++) {
    const h = t % 24;
    if (readyAtHour[t] > running) {
      running = readyAtHour[t];
    }

    const target = needed[h];
    if (target <= running) {
      // Scale-down is immediate
      running = target;
      servingFull[t] = running;
      // Cap any pending boot targets above current target
      for (let f = t + 1; f <= t + delay; f++) {
        if (readyAtHour[f] > target) {
          readyAtHour[f] = target;
        }
      }
    } else {
      // Scale-up: new instances serve only after scaleUpDelayHours
      if (delay === 0) {
        running = target;
        servingFull[t] = running;
      } else {
        servingFull[t] = running;
        const arriveAt = t + delay;
        if (target > readyAtHour[arriveAt]) {
          readyAtHour[arriveAt] = target;
        }
      }
    }
  }

  const serving = servingFull.slice(24, 48);

  const hourly: HourlySimulationPoint[] = trafficCurve.map((rps, hour) => {
    const neededInstances = needed[hour];
    const servingInstances = serving[hour];
    const slaBreach = servingInstances < neededInstances;
    return {
      hour,
      label: formatHourLabel(hour),
      rps,
      neededInstances,
      servingInstances,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps: round2(
        servingInstances *
          tierSpec.capacityRps *
          SYSTEM_PARAMETERS.targetUtilisation
      ),
      rawCapacityRps: servingInstances * tierSpec.capacityRps,
      slaBreach,
      deficitInstances: Math.max(0, neededInstances - servingInstances),
    };
  });

  const totalNeededInstanceHoursPerDay = needed.reduce((a, b) => a + b, 0);
  const totalFixedPeakInstanceHoursPerDay =
    peakInstances * SYSTEM_PARAMETERS.hoursPerDay;

  const overProvisioningWastePercent =
    totalFixedPeakInstanceHoursPerDay > 0
      ? round2(
          ((totalFixedPeakInstanceHoursPerDay -
            totalNeededInstanceHoursPerDay) /
            totalFixedPeakInstanceHoursPerDay) *
            100
        )
      : 0;

  const moneySavedByScalingPerMonthInr = round2(
    (totalFixedPeakInstanceHoursPerDay - totalNeededInstanceHoursPerDay) *
      SYSTEM_PARAMETERS.daysPerMonth *
      tierSpec.pricePerHourInr
  );

  const slaBreachHours = hourly
    .filter((pt) => pt.slaBreach)
    .map((pt) => pt.hour);

  return {
    tierKey,
    tierName: tierSpec.name,
    capacityPerInstanceRps: tierSpec.capacityRps,
    hourlyRateInr: tierSpec.pricePerHourInr,
    peakInstances,
    totalNeededInstanceHoursPerDay,
    totalFixedPeakInstanceHoursPerDay,
    overProvisioningWastePercent,
    moneySavedByScalingPerMonthInr,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    hourly,
  };
}

export function calculateMixedPlan(
  trafficCurve: number[],
  storageInr: number,
  transferInr: number,
  bestOnDemandTotalInr: number,
  bestReservedTotalInr: number
): MixedPlanResult {
  const sizes: IaasSizeKey[] = ["small", "medium", "large"];
  let best: MixedPlanResult | null = null;

  for (const size of sizes) {
    const spec = ABES_CLOUD_RATE_CARD.iaas[size];
    const needed = trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, spec.capacityRps)
    );
    const maxNeeded = Math.max(...needed);
    const reservedRate =
      spec.pricePerHourInr *
      (1 - ABES_CLOUD_RATE_CARD.reservedIaas.discountRate);

    for (let r = 0; r <= maxNeeded; r++) {
      const reservedComputeInr =
        r * ABES_CLOUD_RATE_CARD.reservedIaas.billedHoursPerMonth * reservedRate;
      const dailyBurstHours = needed.reduce(
        (sum, n) => sum + Math.max(0, n - r),
        0
      );
      const onDemandBurstComputeInr =
        dailyBurstHours *
        SYSTEM_PARAMETERS.daysPerMonth *
        spec.pricePerHourInr;
      const computeInr = round2(reservedComputeInr + onDemandBurstComputeInr);
      const totalInr = round2(computeInr + storageInr + transferInr);

      if (!best || totalInr < best.totalInr) {
        best = {
          tierSize: size,
          tierName: spec.name,
          reservedInstances: r,
          peakOnDemandInstances: Math.max(0, maxNeeded - r),
          maxInstancesNeeded: maxNeeded,
          reservedComputeInr: round2(reservedComputeInr),
          onDemandBurstComputeInr: round2(onDemandBurstComputeInr),
          computeInr,
          storageInr,
          transferInr,
          totalInr,
          savingsVsOnDemandInr: round2(bestOnDemandTotalInr - totalInr),
          savingsVsReservedInr: round2(bestReservedTotalInr - totalInr),
        };
      }
    }
  }

  return best!;
}

export function estimateCloudWise(input: WorkloadInput): CloudWiseEstimate {
  const peakRps = Math.max(...input.trafficCurve);
  const minRps = Math.min(...input.trafficCurve);
  const avgRps = round2(
    input.trafficCurve.reduce((a, b) => a + b, 0) / input.trafficCurve.length
  );
  const peakHour = input.trafficCurve.indexOf(peakRps);
  const peakToAvgRatio = avgRps > 0 ? round2(peakRps / avgRps) : 1;

  const storageInr = round2(
    input.storageGb * ABES_CLOUD_RATE_CARD.storagePerGbMonthInr
  );
  const transferInr = round2(
    input.dataOutGb * ABES_CLOUD_RATE_CARD.dataTransferOutPerGbInr
  );

  // Evaluate all 3 IaaS VM sizes
  const sizes: IaasSizeKey[] = ["small", "medium", "large"];
  const iaasTiers: IaasTierSummary[] = sizes.map((size) => {
    const spec = ABES_CLOUD_RATE_CARD.iaas[size];
    const needed = input.trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, spec.capacityRps)
    );
    const dailyInstanceHours = needed.reduce((a, b) => a + b, 0);
    const peakInstances = Math.max(...needed);
    const onDemandComputeInr = round2(
      dailyInstanceHours * SYSTEM_PARAMETERS.daysPerMonth * spec.pricePerHourInr
    );
    const reservedHourlyRate =
      spec.pricePerHourInr *
      (1 - ABES_CLOUD_RATE_CARD.reservedIaas.discountRate);
    const reservedComputeInr = round2(
      peakInstances *
        ABES_CLOUD_RATE_CARD.reservedIaas.billedHoursPerMonth *
        reservedHourlyRate
    );

    return {
      size,
      name: spec.name,
      specs: spec.specs,
      capacityRps: spec.capacityRps,
      hourlyRateInr: spec.pricePerHourInr,
      onDemandComputeInr,
      reservedComputeInr,
      peakInstances,
      dailyInstanceHours,
    };
  });

  const bestOnDemandTier = iaasTiers.reduce((prev, curr) =>
    curr.onDemandComputeInr < prev.onDemandComputeInr ? curr : prev
  );
  const bestReservedTier = iaasTiers.reduce((prev, curr) =>
    curr.reservedComputeInr < prev.reservedComputeInr ? curr : prev
  );

  // PaaS cost
  const paasNeeded = input.trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, ABES_CLOUD_RATE_CARD.paas.capacityRps)
  );
  const paasDailyHours = paasNeeded.reduce((a, b) => a + b, 0);
  const paasComputeInr = round2(
    paasDailyHours *
      SYSTEM_PARAMETERS.daysPerMonth *
      ABES_CLOUD_RATE_CARD.paas.pricePerHourInr
  );

  // SaaS cost
  const saasComputeInr = round2(
    input.users * ABES_CLOUD_RATE_CARD.saas.pricePerUserPerMonthInr
  );

  // On-premise cost (VM Large equivalent servers needed for peak)
  const onPremServers = Math.max(
    ...input.trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, ABES_CLOUD_RATE_CARD.onPremise.capacityRps)
    )
  );
  const onPremAmortizedCapexPerServer =
    ABES_CLOUD_RATE_CARD.onPremise.capexInr /
    ABES_CLOUD_RATE_CARD.onPremise.amortizationMonths;
  const onPremComputeInr = round2(
    onPremServers *
      (onPremAmortizedCapexPerServer +
        ABES_CLOUD_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr)
  );

  const rawOptions: Omit<OptionCostBreakdown, "isCheapest">[] = [
    {
      id: "on-demand-iaas",
      label: "On-Demand IaaS",
      subtitle: `${bestOnDemandTier.name} (${bestOnDemandTier.dailyInstanceHours} inst-hrs/day)`,
      computeInr: bestOnDemandTier.onDemandComputeInr,
      storageInr,
      transferInr,
      totalInr: round2(
        bestOnDemandTier.onDemandComputeInr + storageInr + transferInr
      ),
      notes: `Elastic hourly scaling on ${bestOnDemandTier.name} at ₹${bestOnDemandTier.hourlyRateInr}/hr.`,
    },
    {
      id: "reserved-iaas",
      label: "Reserved IaaS (40% Off)",
      subtitle: `${bestReservedTier.peakInstances}x ${bestReservedTier.name} × 720 hrs`,
      computeInr: bestReservedTier.reservedComputeInr,
      storageInr,
      transferInr,
      totalInr: round2(
        bestReservedTier.reservedComputeInr + storageInr + transferInr
      ),
      notes: `40% discount across all 720 hours/month provisioned for peak (${bestReservedTier.peakInstances} instances).`,
    },
    {
      id: "paas",
      label: "PaaS App Instances",
      subtitle: `${paasDailyHours} inst-hrs/day @ ₹${ABES_CLOUD_RATE_CARD.paas.pricePerHourInr}/hr`,
      computeInr: paasComputeInr,
      storageInr,
      transferInr,
      totalInr: round2(paasComputeInr + storageInr + transferInr),
      notes: `Scales 1 instance at a time (${ABES_CLOUD_RATE_CARD.paas.capacityRps} req/s per instance) without OS overhead.`,
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      subtitle: `${input.users.toLocaleString("en-IN")} users × ₹${ABES_CLOUD_RATE_CARD.saas.pricePerUserPerMonthInr}/mo`,
      computeInr: saasComputeInr,
      storageInr,
      transferInr,
      totalInr: round2(saasComputeInr + storageInr + transferInr),
      notes: "Unlimited throughput; billed strictly per user subscription plus storage & transfer.",
    },
    {
      id: "on-premise",
      label: "On-Premise Server",
      subtitle: `${onPremServers} server(s) (= VM Large, 36-mo amort.)`,
      computeInr: onPremComputeInr,
      storageInr,
      transferInr,
      totalInr: round2(onPremComputeInr + storageInr + transferInr),
      notes: `₹2,40,000 CAPEX/server over 36 mo + ₹3,000/mo power & upkeep (${onPremServers} server${onPremServers > 1 ? "s" : ""} for peak).`,
    },
  ];

  const minTotal = Math.min(...rawOptions.map((o) => o.totalInr));
  const monthlyCosts: OptionCostBreakdown[] = rawOptions.map((o) => ({
    ...o,
    isCheapest: o.totalInr === minTotal,
  }));
  const cheapestOption = monthlyCosts.find((o) => o.isCheapest)!;

  // Mixed plan bonus
  const onDemandTotal = monthlyCosts.find((o) => o.id === "on-demand-iaas")!.totalInr;
  const reservedTotal = monthlyCosts.find((o) => o.id === "reserved-iaas")!.totalInr;
  const mixedPlan = calculateMixedPlan(
    input.trafficCurve,
    storageInr,
    transferInr,
    onDemandTotal,
    reservedTotal
  );

  // Recommendation engine (Page 1 rules)
  let deploymentModel: DeploymentModel;
  let matchedDeploymentRuleId: string;
  let deploymentReason: string;

  if (input.multiInstitution) {
    deploymentModel = "Community";
    matchedDeploymentRuleId = "DEP-1";
    deploymentReason =
      "Shared multi-institution workload fits Community Cloud, pooling infrastructure and compliance across partner campuses.";
  } else if (
    input.dataOnCampus &&
    (peakRps >= 250 || peakToAvgRatio >= 2.5 || input.dataOutGb >= 500)
  ) {
    deploymentModel = "Hybrid";
    matchedDeploymentRuleId = "DEP-2";
    deploymentReason = `Data must stay on campus, while bursty traffic (peak ${peakRps} req/s, ${peakToAvgRatio}x avg) or high transfer (${input.dataOutGb} GB) benefits from Hybrid Cloud bursting.`;
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    matchedDeploymentRuleId = "DEP-3";
    deploymentReason = `Campus data residency is required and traffic (peak ${peakRps} req/s) stays predictable enough for a dedicated Private Cloud.`;
  } else {
    deploymentModel = "Public";
    matchedDeploymentRuleId = "DEP-4";
    deploymentReason =
      "No campus data residency constraint is required, so Public Cloud delivers maximum pay-as-you-go elasticity with zero upfront hardware CAPEX.";
  }

  let serviceModel: ServiceModel;
  let matchedServiceRuleId: string;
  let serviceReason: string;

  const saasTotal = monthlyCosts.find((o) => o.id === "saas")!.totalInr;
  const paasTotal = monthlyCosts.find((o) => o.id === "paas")!.totalInr;

  if (input.osControlNeeded) {
    serviceModel = "IaaS";
    matchedServiceRuleId = "SVC-1";
    serviceReason = `OS-level control is required, so IaaS (${bestOnDemandTier.name}) is recommended for full VM/kernel access.`;
  } else if (
    saasTotal <= paasTotal &&
    saasTotal <= onDemandTotal &&
    peakRps <= 150
  ) {
    serviceModel = "SaaS";
    matchedServiceRuleId = "SVC-2";
    serviceReason = `With no OS-level control needed, ${input.users} users, and moderate peak (${peakRps} req/s), SaaS (₹${saasTotal.toLocaleString("en-IN")}/mo) beats managing custom compute.`;
  } else {
    serviceModel = "PaaS";
    matchedServiceRuleId = "SVC-3";
    serviceReason = `No OS-level control is needed and traffic peaks at ${peakRps} req/s, making PaaS (150 req/s/instance @ ₹6/hr) ideal for hands-off elastic scaling.`;
  }

  // Elasticity tier selection
  const defaultElasticityTier: ElasticityTierKey =
    input.elasticityTier ??
    (serviceModel === "PaaS"
      ? "paas"
      : (`iaas-${bestOnDemandTier.size}` as ElasticityTierKey));

  const elasticity = simulateElasticity(
    input.trafficCurve,
    defaultElasticityTier
  );

  // Break-even analysis (Months 1 to 48)
  const horizonMonths = 48;
  const onPremUpfrontCapex =
    onPremServers * ABES_CLOUD_RATE_CARD.onPremise.capexInr;
  const onPremMonthlyRecurring = round2(
    onPremServers * ABES_CLOUD_RATE_CARD.onPremise.monthlyPowerAndUpkeepInr +
      storageInr +
      transferInr
  );

  const cloudCandidates = [
    { label: "On-Demand IaaS", monthly: onDemandTotal },
    { label: "Reserved IaaS", monthly: reservedTotal },
    { label: "PaaS", monthly: paasTotal },
    { label: "Mixed Plan", monthly: mixedPlan.totalInr },
  ];
  const bestCloud = cloudCandidates.reduce((p, c) =>
    c.monthly < p.monthly ? c : p
  );

  const points: BreakEvenPoint[] = [];
  let breakEvenMonthVsBestCloud: number | null = null;
  let breakEvenMonthVsOnDemandIaas: number | null = null;

  for (let month = 1; month <= horizonMonths; month++) {
    const onPremCum = round2(
      onPremUpfrontCapex + month * onPremMonthlyRecurring
    );
    const bestCloudCum = round2(month * bestCloud.monthly);
    const onDemandCum = round2(month * onDemandTotal);
    const paasCum = round2(month * paasTotal);

    if (breakEvenMonthVsBestCloud === null && onPremCum <= bestCloudCum) {
      breakEvenMonthVsBestCloud = month;
    }
    if (breakEvenMonthVsOnDemandIaas === null && onPremCum <= onDemandCum) {
      breakEvenMonthVsOnDemandIaas = month;
    }

    points.push({
      month,
      onPremiseCumulativeInr: onPremCum,
      bestCloudCumulativeInr: bestCloudCum,
      onDemandIaasCumulativeInr: onDemandCum,
      paasCumulativeInr: paasCum,
    });
  }

  return {
    input,
    parameters: SYSTEM_PARAMETERS,
    trafficSummary: {
      peakRps,
      minRps,
      avgRps,
      peakToAvgRatio,
      peakHour,
    },
    iaasTiers,
    bestOnDemandIaasSize: bestOnDemandTier.size,
    bestReservedIaasSize: bestReservedTier.size,
    monthlyCosts,
    cheapestOptionId: cheapestOption.id,
    mixedPlan,
    elasticity,
    recommendation: {
      serviceModel,
      deploymentModel,
      matchedServiceRuleId,
      matchedDeploymentRuleId,
      serviceReason,
      deploymentReason,
      combinedSummary: `${serviceModel} on ${deploymentModel} Cloud`,
    },
    breakEven: {
      horizonMonths,
      onPremiseServersNeeded: onPremServers,
      onPremiseUpfrontCapexInr: onPremUpfrontCapex,
      onPremiseMonthlyRecurringInr: onPremMonthlyRecurring,
      bestCloudOptionLabel: bestCloud.label,
      bestCloudMonthlyInr: bestCloud.monthly,
      breakEvenMonthVsBestCloud,
      breakEvenMonthVsOnDemandIaas,
      points,
    },
  };
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
