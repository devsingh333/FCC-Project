import fs from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";

const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
const W = doc.internal.pageSize.getWidth(); // ~841
const H = doc.internal.pageSize.getHeight(); // ~595

// Background
doc.setFillColor(248, 250, 252);
doc.rect(0, 0, W, H, "F");

// Header bar
doc.setFillColor(29, 78, 216);
doc.rect(0, 0, W, 64, "F");
doc.setTextColor(255, 255, 255);
doc.setFont("helvetica", "bold");
doc.setFontSize(18);
doc.text("CloudWise — Technical Cloud Architecture Diagram", 30, 30);
doc.setFont("helvetica", "normal");
doc.setFontSize(10.5);
doc.text(
  "Problem 2 · DEV SINGH (Roll No: 2500320100430, CSE-14) · Next.js on Vercel (PaaS) + Cloud PostgreSQL (DBaaS)",
  30,
  48
);

const drawBox = (
  x,
  y,
  w,
  h,
  title,
  headerColor,
  borderColor,
  lines
) => {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(1.5);
  doc.roundedRect(x, y, w, h, 8, 8, "FD");

  doc.setFillColor(...headerColor);
  doc.roundedRect(x, y, w, 26, 8, 8, "F");
  doc.rect(x, y + 16, w, 10, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(title, x + 10, y + 17);

  doc.setTextColor(30, 41, 59);
  let cy = y + 44;
  for (const line of lines) {
    doc.setFont("helvetica", line.bold ? "bold" : "normal");
    doc.setFontSize(line.size ?? 9.5);
    if (line.color) {
      doc.setTextColor(...line.color);
    } else {
      doc.setTextColor(30, 41, 59);
    }
    doc.text(line.text, x + 10, cy);
    cy += line.gap ?? 15;
  }
};

// 1. Client Browser
drawBox(30, 105, 185, 200, "1. Client Browser", [37, 99, 235], [148, 163, 184], [
  { text: "Next.js React UI", bold: true, size: 10.5 },
  { text: "• Workload Form & Presets" },
  { text: "• 24h Traffic Curve Editor" },
  { text: "• Elasticity & Break-Even SVGs" },
  { text: "• Client-side PDF Report (jsPDF)" },
  { text: "Service Model: Static CDN + SaaS", bold: true, color: [37, 99, 235], gap: 18 },
  { text: "Runs on: User Browser / Edge CDN", size: 8.5, color: [100, 116, 139] },
]);

// 2. Vercel Serverless Platform
drawBox(265, 95, 290, 315, "2. Vercel Platform (PaaS · Stateless)", [29, 78, 216], [59, 130, 246], [
  { text: "App Router Frontend & SSR", bold: true, size: 10.5 },
  { text: "/  ·  /scenarios  ·  /scenario/[id]" },
  { text: "/compare  ·  /how-we-decide", gap: 20 },
  { text: "Serverless API Functions", bold: true, size: 10.5, color: [30, 64, 175] },
  { text: "GET  /health  &  /api/health" },
  { text: "POST /api/estimate" },
  { text: "GET / POST /api/scenarios" },
  { text: "GET / DELETE /api/scenarios/[id]" },
  { text: "POST /api/ai-parse", gap: 20 },
  { text: "Core Engine & Single Config", bold: true, size: 10.5, color: [5, 150, 105] },
  { text: "src/config/cloudwise.config.ts" },
  { text: "src/lib/cloudwise-engine.ts" },
  { text: "Service Model: PaaS (Scale-to-zero)", bold: true, color: [29, 78, 216], gap: 16 },
]);

// 3. Cloud PostgreSQL
drawBox(605, 95, 205, 155, "3. Cloud PostgreSQL (DBaaS)", [5, 150, 105], [16, 185, 129], [
  { text: "Neon Free / Supabase Free", bold: true, size: 10.5 },
  { text: "Table: scenarios (JSONB + idx)" },
  { text: "Persists shareable /scenario/{id}" },
  { text: "Connected via DATABASE_URL", color: [4, 120, 87] },
  { text: "Service Model: PaaS / DBaaS", bold: true, color: [5, 150, 105] },
  { text: "Zero server disk / memory state", size: 8.5, color: [100, 116, 139] },
]);

// 4. Optional AI API
drawBox(605, 275, 205, 135, "4. Optional AI Bonus (SaaS)", [124, 58, 237], [139, 92, 246], [
  { text: "Hugging Face Inference API", bold: true, size: 10.5 },
  { text: "Qwen2.5-7B-Instruct (card-free)" },
  { text: "Plain English -> Workload JSON" },
  { text: "Fallback: Local Rule-NLP Parser" },
  { text: "Service Model: SaaS Inference", bold: true, color: [109, 40, 217] },
]);

// Arrows
doc.setDrawColor(71, 85, 105);
doc.setLineWidth(1.8);
// Browser -> Vercel
doc.line(215, 195, 265, 195);
// Vercel -> Postgres
doc.setDrawColor(5, 150, 105);
doc.line(555, 175, 605, 175);
// Vercel -> Hugging Face
doc.setDrawColor(124, 58, 237);
doc.line(555, 340, 605, 340);

// 5. GitHub & Env Footer Box
doc.setFillColor(15, 23, 42);
doc.roundedRect(30, 445, W - 60, 105, 8, 8, "F");
doc.setTextColor(255, 255, 255);
doc.setFont("helvetica", "bold");
doc.setFontSize(11);
doc.text("5. Source Control, Zero-Cost Guarantee & Deployment Pipeline (SaaS)", 46, 470);
doc.setFont("helvetica", "normal");
doc.setFontSize(9.5);
doc.setTextColor(203, 213, 225);
doc.text(
  "• Public GitHub Repository: https://github.com/devsingh333/FCC-Project.git  →  Auto-deploys to Vercel Hobby Free Plan",
  46,
  492
);
doc.text(
  "• Secrets stored strictly in platform Environment Variables (DATABASE_URL, HUGGINGFACE_API_KEY); .env.example commits names only",
  46,
  510
);
doc.text(
  "• 100% Free-Tier Stack: Vercel Hobby + Neon/Supabase Free + GitHub Free + Hugging Face Free (No credit/debit card entered)",
  46,
  528
);

const outPath = path.join(process.cwd(), "docs", "architecture.pdf");
const arrayBuffer = doc.output("arraybuffer");
fs.writeFileSync(outPath, Buffer.from(arrayBuffer));
console.log("Generated:", outPath);
