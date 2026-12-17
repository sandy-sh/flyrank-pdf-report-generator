import { getReportData } from "./db.js";
import { buildReportHTML } from "./templates/report.js";
import { renderPdf } from "./pdf.js";

const html = buildReportHTML(getReportData());
await renderPdf(html, 'reports/test.pdf');
console.log("Report Created!");