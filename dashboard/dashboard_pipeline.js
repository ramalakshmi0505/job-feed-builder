// =============================================================
// NL Job Watcher -> Command Center bridge
// Drop this into your dashboard. It reads the "pipeline" sheet
// that n8n appends to, and renders new sponsor-confirmed roles.
//
// SETUP (one time):
// 1. In your Google Sheet: File > Share > Publish to web
//    -> choose the "pipeline" tab -> Comma-separated values (.csv)
// 2. Copy the published URL and paste it into PIPELINE_CSV_URL below.
//    It looks like:
//    https://docs.google.com/spreadsheets/d/e/XXXX/pub?gid=0&single=true&output=csv
// 3. Add <div id="pipeline"></div> somewhere in your dashboard,
//    and <script src="dashboard_pipeline.js"></script> before </body>.
// =============================================================

const PIPELINE_CSV_URL = "PASTE_PUBLISHED_CSV_URL_HERE";

// Minimal CSV parser that handles quoted fields and embedded commas.
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], next = text[i + 1];
    if (inQuotes) {
      if (c === '"' && next === '"') { field += '"'; i++; }
      else if (c === '"') { inQuotes = false; }
      else { field += c; }
    } else {
      if (c === '"') { inQuotes = true; }
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c === "\r") { /* ignore */ }
      else { field += c; }
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function rowsToObjects(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1)
    .filter(r => r.some(cell => cell.trim() !== ""))
    .map(r => {
      const o = {};
      headers.forEach((h, i) => (o[h] = (r[i] || "").trim()));
      return o;
    });
}

function render(jobs) {
  const el = document.getElementById("pipeline");
  if (!el) return;

  // newest first
  jobs.sort((a, b) => (b.found_at || "").localeCompare(a.found_at || ""));

  if (!jobs.length) {
    el.innerHTML = '<p style="opacity:.7">No sponsor-confirmed roles yet. The watcher runs daily.</p>';
    return;
  }

  el.innerHTML = jobs.map(j => `
    <div class="pipeline-card" style="border:1px solid #e2e2e2;border-radius:10px;padding:14px 16px;margin:10px 0;">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline;">
        <a href="${j.url}" target="_blank" rel="noopener"
           style="font-weight:600;font-size:15px;text-decoration:none;">${j.title}</a>
        <span style="font-size:12px;opacity:.6;white-space:nowrap;">${j.found_at || ""}</span>
      </div>
      <div style="font-size:13px;margin-top:4px;">
        <strong>${j.company || ""}</strong>
        ${j.location ? " · " + j.location : ""}
        ${j.sponsor_confirmed ? ' · <span style="color:#1a7f37;">IND sponsor ✓</span>' : ""}
      </div>
    </div>
  `).join("");
}

async function loadPipeline() {
  const el = document.getElementById("pipeline");
  try {
    const res = await fetch(PIPELINE_CSV_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const text = await res.text();
    const jobs = rowsToObjects(parseCSV(text));
    render(jobs);
  } catch (err) {
    if (el) el.innerHTML =
      '<p style="color:#b00020">Could not load pipeline. Check the published CSV URL. (' + err.message + ')</p>';
    console.error("Pipeline load failed:", err);
  }
}

document.addEventListener("DOMContentLoaded", loadPipeline);
// refresh every 30 min while the dashboard is open
setInterval(loadPipeline, 30 * 60 * 1000);
