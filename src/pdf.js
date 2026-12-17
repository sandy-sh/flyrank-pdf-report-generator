import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

async function renderPdf(html, outputPath) {
    mkdirSync(dirname(outputPath), { recursive: true });

    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        
        await page.setContent(html, { waitUntil: 'load' });
        await page.pdf({ path: outputPath, format: 'A4', printBackground: true });

    } finally {
        await browser.close();
    }
}

export {
    renderPdf
}