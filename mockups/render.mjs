// Renderiza os mockups HTML desta pasta em WebP para ../imgs/
//
// Uso (dentro de /mockups):
//   npm install
//   npm run render            -> renderiza todos
//   npm run render -- 01      -> renderiza só os arquivos que começam com "01"
//
// Usa o Google Chrome instalado na máquina (channel: 'chrome'), então não
// precisa baixar navegador. Canvas 504x392 CSS px, exportado em 1152x896.

import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, process.env.OUT_DIR || '../imgs');
const filter = process.argv[2] || '';

const CSS_W = 504;
const CSS_H = 392;
const OUT_W = 1152;
const OUT_H = 896;

const pages = (await readdir(here))
    .filter((f) => /^\d\d-.*\.html$/.test(f) && f.startsWith(filter))
    .sort();

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
// Em vez de deviceScaleFactor fracionário (que distorce o espaçamento das letras),
// a página é ampliada com CSS zoom e capturada em escala 1:1.
const context = await browser.newContext({
    viewport: { width: OUT_W, height: OUT_H },
    deviceScaleFactor: 1,
});

for (const file of pages) {
    const page = await context.newPage();
    await page.goto(pathToFileURL(path.join(here, file)).href, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: `html { zoom: ${OUT_W / CSS_W}; }` });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ type: 'png' });
    await page.close();

    const name = 'carrossel-' + file.replace(/\.html$/, '.webp');
    const outFile = path.join(outDir, name);
    const info = await sharp(png)
        .resize(OUT_W, OUT_H)
        .webp({ quality: 86, effort: 6, smartSubsample: true })
        .toFile(outFile);
    console.log(`${name}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(1)} KB`);
}

await browser.close();
