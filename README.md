# PDF Report Generator

A backend report pipeline built with **Node.js**, **Express**, **SQLite (`node:sqlite`)**, and **Playwright**.  
It implements the classic `query → render → store → serve` pipeline using the **store and link** pattern: SQL aggregations turn rows into summary metrics, an HTML template renders a multi-page A4 PDF via headless Chromium, the PDF artifact is saved to disk (`reports/bookstore-report-YYYY-MM-DD.pdf`), and the API returns a download link instead of passing PDF bytes in JSON.

## Dataset

- **Option B — Bookstore (`books.json`)**: 60 validated book records scraped from `books.toscrape.com` (title, price in GBP, star rating `1–5`, and product URL).
- `report.db` and `reports/` are gitignored; `src/seed.js` recreates and populates `report.db` cleanly from `books.json` (even when run multiple times).

## Prerequisites

- **Node.js 22+** (required for built-in `node:sqlite`)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Install Playwright's headless Chromium browser
npx playwright install chromium

# 3. Create report.db and seed the 60 books (safe to run twice)
npm run seed

# 4. Start the API server (http://localhost:3000)
npm run server
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check (`{ "status": "ok" }`) |
| `POST` | `/reports` | Generates today's PDF report (`201`), or returns today's existing report (`200`). Pass `{ "force": true }` to generate a fresh PDF (`201`). |
| `GET` | `/reports/:id` | Returns report metadata (`id`, `path`, `created_at`, `file`), or `404` if unknown |
| `GET` | `/reports/:id/file` | Streams the stored PDF file inline (`Content-Disposition: inline; filename="bookstore-report-YYYY-MM-DD.pdf"`), or `404` if missing |

## Aggregation SQL

From `src/db.js` (`getReportData()`):

```sql
-- Total number of books & average price
SELECT COUNT(*) AS total_books, AVG(price) AS average_price from books;

-- Top 5 most expensive books
SELECT * FROM books ORDER BY price DESC LIMIT 5;

-- Number of books per star rating
SELECT rating, COUNT(*) AS total FROM books GROUP BY rating;

-- Full catalog table for the multi-page PDF
SELECT * FROM books;
```

## Proof: Seed → Generate → Download & Idempotency

### 1. Seed & Generate (`POST /reports` → `GET /reports/:id/file`)

```bash
npm run seed
# Seeded 60 books successfully
# SELECT COUNT(*) -> 60 books

# First request generates the PDF (~2s pause) and returns 201 + link
curl -i -X POST http://localhost:3000/reports
# HTTP/1.1 201 Created
# {"id":"c1ad6842-b07f-4781-9a64-642f7d2b1f06","file":"/reports/c1ad6842-b07f-4781-9a64-642f7d2b1f06/file"}

# Fetch metadata record
curl -i http://localhost:3000/reports/c1ad6842-b07f-4781-9a64-642f7d2b1f06
# HTTP/1.1 200 OK
# {"id":"c1ad6842-b07f-4781-9a64-642f7d2b1f06","path":"reports/bookstore-report-2026-12-17.pdf","created_at":"2026-12-17T15:54:42.417Z","file":"/reports/c1ad6842-b07f-4781-9a64-642f7d2b1f06/file"}

# Preview inline or download with the readable filename
curl -o my-report.pdf http://localhost:3000/reports/c1ad6842-b07f-4781-9a64-642f7d2b1f06/file
# Content-Type: application/pdf
# Content-Disposition: inline; filename="bookstore-report-2026-12-17.pdf"
```

### 2. Double-Click & `force: true` Proof

```bash
# Second POST on the same day returns 200 with the exact same ID (0 extra files created)
curl -i -X POST http://localhost:3000/reports
# HTTP/1.1 200 OK
# {"id":"c1ad6842-b07f-4781-9a64-642f7d2b1f06","file":"/reports/c1ad6842-b07f-4781-9a64-642f7d2b1f06/file"}

# Passing force: true skips the check and creates a fresh PDF (201 + new ID & -2 suffix)
curl -i -X POST http://localhost:3000/reports \
  -H "Content-Type: application/json" \
  -d '{"force": true}'
# HTTP/1.1 201 Created
# {"id":"9e61b1c5-8eae-4941-9de9-fcfa969f7b0c","file":"/reports/9e61b1c5-8eae-4941-9de9-fcfa969f7b0c/file"}
```

After all three `POST` requests above, `reports/` gained **2** readable files total (`bookstore-report-2026-12-17.pdf` and `bookstore-report-2026-12-17-2.pdf`) — the duplicate request created none.

## Architecture Notes

- **When to move generation out of the request (Stage 4):** Once queries or Playwright PDF rendering regularly take more than a couple of seconds, or when multiple users request reports concurrently, generation should move to an asynchronous background job queue (returning `202 Accepted`) so slow headless browser work does not block request handlers or hit HTTP timeouts.
- **Why idempotency matters (Stage 5):** The same-day check protects against accidental double-clicks, impatient retries, and duplicate requests triggering redundant headless browser work and duplicate PDF files on disk. In a real-world system, missing an idempotency check can directly cost money — for example, charging a customer twice on a retried payment request or emailing duplicate paid invoices/alerts to users.

## Sample Output (Page 1 of 4)

![Bookstore Report - Page 1](docs/report-page-1.png)
