import { jsPDF } from "jspdf";
import { STUDENT_META } from "@/config/cloudwise.config";
import { type CloudWiseEstimate, formatInr } from "@/lib/cloudwise-engine";

export function exportScenarioPdf(
  estimate: CloudWiseEstimate,
  scenarioId?: string
): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 42;
  let y = 46;

  const line = (
    text: string,
    opts?: { size?: number; bold?: boolean; color?: [number, number, number] }
  ) => {
    doc.setFont("helvetica", opts?.bold ? "bold" : "normal");
    doc.setFontSize(opts?.size ?? 10);
    if (opts?.color) {
      doc.setTextColor(...opts.color);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    const lines = doc.splitTextToSize(text, pageW - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * ((opts?.size ?? 10) * 1.45);
  };

  // Header
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageW, 68, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("CloudWise — Service-Model & Cost Report", margin, 32);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `${STUDENT_META.studentName} (${STUDENT_META.rollNo}, ${STUDENT_META.section}) · Problem 2 · ABES Cloud Rate Card`,
    margin,
    50
  );

  y = 92;

  const scenarioTitle = estimate.input.name || "Custom Cloud Workload";
  line(`Scenario: ${scenarioTitle}${scenarioId ? ` (${scenarioId})` : ""}`, {
    size: 13,
    bold: true,
  });
  y += 4;

  line(
    `Users: ${estimate.input.users.toLocaleString("en-IN")}   |   Storage: ${estimate.input.storageGb} GB   |   Data Transfer Out: ${estimate.input.dataOutGb} GB`,
    { size: 10 }
  );
  line(
    `OS Control Needed: ${estimate.input.osControlNeeded ? "Yes" : "No"}   |   Data On Campus: ${estimate.input.dataOnCampus ? "Yes" : "No"}   |   Peak Traffic: ${estimate.trafficSummary.peakRps} req/s`,
    { size: 10 }
  );
  y += 8;

  // Recommendation Box
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(margin, y, pageW - margin * 2, 76, 6, 6, "F");
  y += 18;
  doc.setTextColor(30, 64, 175);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(
    `Recommended Architecture: ${estimate.recommendation.combinedSummary}`,
    margin + 12,
    y
  );
  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  const recText = doc.splitTextToSize(
    `Service (${estimate.recommendation.matchedServiceRuleId}): ${estimate.recommendation.serviceReason} Deployment (${estimate.recommendation.matchedDeploymentRuleId}): ${estimate.recommendation.deploymentReason}`,
    pageW - margin * 2 - 24
  );
  doc.text(recText, margin + 12, y);
  y += 58;

  // Monthly Cost Breakdown
  line("Monthly Cost Breakdown (30-day month = 720 hours)", {
    size: 12,
    bold: true,
  });
  y += 2;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, pageW - margin * 2, 20, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Option", margin + 8, y + 13);
  doc.text("Compute", margin + 190, y + 13);
  doc.text("Storage", margin + 275, y + 13);
  doc.text("Transfer", margin + 350, y + 13);
  doc.text("Total / mo", margin + 430, y + 13);
  y += 24;

  doc.setFont("helvetica", "normal");
  for (const row of estimate.monthlyCosts) {
    doc.setFont("helvetica", row.isCheapest ? "bold" : "normal");
    doc.text(
      `${row.label}${row.isCheapest ? " *" : ""}`,
      margin + 8,
      y + 10
    );
    doc.text(formatInr(row.computeInr), margin + 190, y + 10);
    doc.text(formatInr(row.storageInr), margin + 275, y + 10);
    doc.text(formatInr(row.transferInr), margin + 350, y + 10);
    doc.text(formatInr(row.totalInr), margin + 430, y + 10);
    y += 18;
  }
  y += 10;

  // Elasticity Summary
  line(`Elasticity Simulator (${estimate.elasticity.tierName})`, {
    size: 12,
    bold: true,
  });
  line(
    `Peak Instances: ${estimate.elasticity.peakInstances}   |   Over-Provisioning Waste: ${estimate.elasticity.overProvisioningWastePercent}%   |   Monthly Scaling Savings: ${formatInr(estimate.elasticity.moneySavedByScalingPerMonthInr)}`
  );
  line(
    `SLA Breach Hours (1h scale-up delay): ${
      estimate.elasticity.slaBreachHours.length > 0
        ? estimate.elasticity.slaBreachHours
            .map((h) => `${h.toString().padStart(2, "0")}:00`)
            .join(", ")
        : "None (0 breaches)"
    }`
  );
  y += 10;

  // Bonus Features Summary
  line("Optimization & Break-Even Insights", { size: 12, bold: true });
  line(
    `Optimal Mixed Plan: ${estimate.mixedPlan.reservedInstances} reserved + up to ${estimate.mixedPlan.peakOnDemandInstances} on-demand (${estimate.mixedPlan.tierName}) = ${formatInr(estimate.mixedPlan.totalInr)}/mo (saves ${formatInr(estimate.mixedPlan.savingsVsOnDemandInr)} vs On-Demand).`
  );
  line(
    `On-Premise Break-Even vs ${estimate.breakEven.bestCloudOptionLabel}: ${
      estimate.breakEven.breakEvenMonthVsBestCloud !== null
        ? `Month ${estimate.breakEven.breakEvenMonthVsBestCloud}`
        : `Does not break even within ${estimate.breakEven.horizonMonths} months`
    }.`
  );

  y += 12;
  line(
    `Generated by CloudWise · Parameters: 70% target utilisation, min ${estimate.parameters.minInstances} instance, ${estimate.parameters.scaleUpDelayHours}h scale-up delay.`,
    { size: 8.5, color: [100, 116, 139] }
  );

  const safeName = (estimate.input.name || "cloudwise-scenario")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`${safeName || "cloudwise"}-report.pdf`);
}
