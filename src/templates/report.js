function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function buildReportHTML(reportData) {
    const date = new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });

    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8" />
        <title>Bookstore Report</title>
        <style>
            @page {
                size: A4;
                margin: 18mm 16mm;
            }

            * {
                box-sizing: border-box;
            }

            body {
                margin: 0;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
                color: #111827;
                background: #ffffff;
                font-size: 13px;
                line-height: 1.5;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }

            .report-card {
                width: 100%;
                margin: 0 auto;
            }

            .report-header {
                text-align: center;
                margin-bottom: 28px;
            }

            .report-header h1 {
                margin: 0 0 4px;
                font-size: 22px;
                font-weight: 700;
                letter-spacing: -0.01em;
                color: #111827;
            }

            .report-header .generated-date {
                margin: 0;
                font-size: 12px;
                color: #6b7280;
            }

            .kpi-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 24px;
                margin-bottom: 28px;
            }

            .kpi-label {
                margin: 0 0 4px;
                font-size: 12px;
                color: #6b7280;
            }

            .kpi-value {
                margin: 0;
                font-size: 24px;
                font-weight: 700;
                color: #111827;
                font-variant-numeric: tabular-nums;
            }

            .section {
                margin-bottom: 28px;
            }

            .section-title {
                margin: 0 0 12px;
                font-size: 15px;
                font-weight: 700;
                color: #111827;
                break-after: avoid;
                page-break-after: avoid;
            }

            table {
                width: 100%;
                border-collapse: collapse;
                font-variant-numeric: tabular-nums;
            }

            thead {
                display: table-header-group;
            }

            tr {
                break-inside: avoid;
                page-break-inside: avoid;
            }

            th {
                padding: 10px 4px;
                font-size: 12px;
                font-weight: 600;
                color: #374151;
                text-align: left;
                border-bottom: 1px solid #d1d5db;
                background: #ffffff;
            }

            td {
                padding: 10px 4px;
                font-size: 12.5px;
                color: #111827;
                border-bottom: 1px solid #e5e7eb;
                vertical-align: top;
            }

            .num {
                text-align: right;
                white-space: nowrap;
                width: 90px;
            }

            .section-divider {
                border: 0;
                border-top: 1px solid #e5e7eb;
                margin: 24px 0;
            }
        </style>
    </head>
    <body>
    <div class="report-card">
        <header class="report-header">
            <h1>Bookstore Report</h1>
            <p class="generated-date">Generated: ${date}</p>
        </header>

        <section class="kpi-grid">
            <div>
                <p class="kpi-label">Total Books</p>
                <p class="kpi-value">${reportData.total_books}</p>
            </div>
            <div>
                <p class="kpi-label">Average Price</p>
                <p class="kpi-value">£${reportData.average_price.toFixed(2)}</p>
            </div>
        </section>

        <section class="section">
            <h2 class="section-title">Top 5 Most Expensive Books</h2>
            <table>
                <thead>
                    <tr>
                        <th>Book</th>
                        <th class="num">Price</th>
                    </tr>
                </thead>
                <tbody>
                    ${reportData.topBooks.map(book => `
                        <tr>
                            <td>${escapeHtml(book.title)}</td>
                            <td class="num">£${book.price.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </section>

        <hr class="section-divider" />

        <section class="section">
            <h2 class="section-title">All Books</h2>
            <table>
                <thead>
                    <tr>
                        <th>Title</th>
                        <th class="num">Price</th>
                        <th class="num">Rating</th>
                    </tr>
                </thead>
                <tbody>
                    ${reportData.allBooks.map(book => `
                        <tr>
                            <td>${escapeHtml(book.title)}</td>
                            <td class="num">£${book.price.toFixed(2)}</td>
                            <td class="num">${book.rating}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </section>
    </div>
    </body>
    </html>
    `;

    return html;
}

export {
    buildReportHTML
};