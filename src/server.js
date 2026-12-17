import express  from 'express';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createTableReports, getReportData, saveReport, getReportById, getReportByPath, getTodayReport } from './db.js';
import { buildReportHTML } from './templates/report.js';
import { renderPdf } from './pdf.js';


const app = express();
const PORT = process.env.PORT || 3000;
let pendingReportPromise = null;

/** Pick a unique human-readable PDF path for the given YYYY-MM-DD date. */
function buildReportFilePath(dateStr) {
  const baseName = `bookstore-report-${dateStr}`;
  let candidate = `reports/${baseName}.pdf`;
  let suffix = 2;

  while (existsSync(resolve(candidate)) || getReportByPath(candidate)) {
    candidate = `reports/${baseName}-${suffix}.pdf`;
    suffix += 1;
  }

  return candidate;
}

/** Query data, render PDF to disk, and persist report metadata. */
async function generateAndSaveReport() {
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const filePath = buildReportFilePath(createdAt.slice(0, 10));

  const html = buildReportHTML(getReportData());
  await renderPdf(html, filePath);
  saveReport({ id, path: filePath, createdAt });

  return { id, path: filePath, createdAt };
}

app.use(express.json());

app.get('/health', (_req, res) => {
  try {
    return res.json({ status: 'ok' });
  } catch (err) {
    console.error('Health check failed:', err);
    return res.status(500).json({ error: 'Health check failed' });
  }
});

app.post('/reports', async (req, res) => {
  try {
    const force = req.body?.force === true;

    if (!force) {
      const existing = getTodayReport();
      if (existing && existsSync(resolve(existing.path))) {
        return res.status(200).json({
          id: existing.id,
          file: `/reports/${existing.id}/file`
        });
      }

      // Deduplicate concurrent double-clicks while the first render is still running.
      if (pendingReportPromise) {
        const report = await pendingReportPromise;
        return res.status(200).json({
          id: report.id,
          file: `/reports/${report.id}/file`
        });
      }

      pendingReportPromise = generateAndSaveReport();
      try {
        const report = await pendingReportPromise;
        return res.status(201).json({
          id: report.id,
          file: `/reports/${report.id}/file`
        });
      } finally {
        pendingReportPromise = null;
      }
    }

    const report = await generateAndSaveReport();
    return res.status(201).json({
      id: report.id,
      file: `/reports/${report.id}/file`
    });
  } catch (err) {
    console.error('Failed to generate report:', err);
    return res.status(500).json({ error: 'Failed to generate report' });
  }
});

app.get('/reports/:id', (req, res) => {
  try {
    const report = getReportById(req.params.id);

    if (!report) {
      return res.status(404).json({
        error: "Unknown ID"
      });
    }

    return res.json({
      ...report,
      file: `/reports/${report.id}/file`
    });
  } catch (err) {
    console.error('Failed to fetch report:', err);
    return res.status(500).json({ error: 'Failed to fetch report' });
  }
});

app.get('/reports/:id/file', (req, res) => {
  try {
    const report = getReportById(req.params.id);

    if (!report) {
      return res.status(404).json({
        error: "Unknown ID"
      });
    }

    const absPath = resolve(report.path);
    if (!existsSync(absPath)) {
      return res.status(404).json({
        error: "Report file not found"
      });
    }

    const filename = basename(absPath);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);

    return res.sendFile(absPath, (err) => {
      if (err) {
        console.error('Failed to send report file:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to send report file' });
        }
      }
    });
  } catch (err) {
    console.error('Failed to serve report file:', err);
    return res.status(500).json({ error: 'Failed to serve report file' });
  }
});

createTableReports();

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
