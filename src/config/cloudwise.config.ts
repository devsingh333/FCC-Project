/**
 * CloudWise System Parameters & ABES Cloud Rate Card
 * --------------------------------------------------------------------------
 * Single source of truth for Problem 2 (CloudWise) parameters from Page 1.
 * Evaluators may ask to modify a value here during the viva and redeploy.
 */

export const STUDENT_META = {
  projectName: "CloudWise",
  studentName: "DEV SINGH",
  rollNo: "2500320100430",
  section: "CSE-14",
  problemNumber: 2,
  problemName: "CloudWise — A service-model and cost advisor",
} as const;

export const SYSTEM_PARAMETERS = {
  /** Target CPU/throughput utilisation per instance (70% = 0.70) */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour of the day */
  minInstances: 1,
  /** Hours before a newly requested instance begins serving traffic */
  scaleUpDelayHours: 1,
  /** Standard billing month length (30 days = 720 hours) */
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 30 * 24, // 720 hours
} as const;

export type IaasSizeKey = "small" | "medium" | "large";

export interface ComputeTierSpec {
  id: string;
  name: string;
  specs: string;
  pricePerHourInr: number;
  capacityRps: number;
}

export const ABES_CLOUD_RATE_CARD = {
  iaas: {
    small: {
      id: "iaas-small",
      name: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      pricePerHourInr: 4,
      capacityRps: 100,
    },
    medium: {
      id: "iaas-medium",
      name: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      pricePerHourInr: 8,
      capacityRps: 200,
    },
    large: {
      id: "iaas-large",
      name: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      pricePerHourInr: 16,
      capacityRps: 400,
    },
  } satisfies Record<IaasSizeKey, ComputeTierSpec>,

  reservedIaas: {
    discountRate: 0.4, // 40% off on-demand hourly rate
    billedHoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth, // 720 hours
  },

  paas: {
    id: "paas",
    name: "PaaS App Instance",
    specs: "Managed runtime, scales 1 instance at a time",
    pricePerHourInr: 6,
    capacityRps: 150,
  } satisfies ComputeTierSpec,

  saas: {
    id: "saas",
    name: "SaaS Subscription",
    specs: "Unlimited throughput, per-user license",
    pricePerUserPerMonthInr: 150,
    capacityRps: Infinity,
  },

  onPremise: {
    id: "on-premise",
    name: "On-Premise Server (= VM Large)",
    specs: "8 vCPU, 16 GB RAM dedicated hardware",
    capexInr: 240_000, // ₹2,40,000 one-time
    amortizationMonths: 36, // over 36 months
    monthlyPowerAndUpkeepInr: 3_000, // ₹3,000/month
    capacityRps: 400,
  },

  storagePerGbMonthInr: 2, // ₹2 per GB-month
  dataTransferOutPerGbInr: 5, // ₹5 per GB
} as const;

export const VALIDATION_LIMITS = {
  minUsers: 1,
  maxUsers: 1_000_000,
  minStorageGb: 0,
  maxStorageGb: 1_000_000,
  minDataOutGb: 0,
  maxDataOutGb: 1_000_000,
  minRps: 0,
  maxRps: 100_000,
  curveLength: 24,
} as const;
