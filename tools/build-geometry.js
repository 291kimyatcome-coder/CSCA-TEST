#!/usr/bin/env node
/*
 * Builds the Khmer geometry handouts in geometry/ from geometry/triangle-lines.html:
 *   Lesson-Triangle-Lines-KM.pdf      lesson (definitions, figures, worked examples)
 *   Worksheet-Triangle-Lines-KM.pdf   15 exercises with writing space, for students
 *   Answers-Triangle-Lines-KM.pdf     the same exercises with full solutions, for the teacher
 *   Poster-Triangle-Lines-KM.pdf/.png A3 step-by-step poster, from geometry/poster-triangle-lines.html
 *   node tools/build-geometry.js      (needs Playwright)
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const DIR = path.join(__dirname, '..', 'geometry');
const SRC = 'file://' + path.join(DIR, 'triangle-lines.html');
const DOCS = [
  ['lesson', 'Lesson-Triangle-Lines-KM.pdf'],
  ['worksheet', 'Worksheet-Triangle-Lines-KM.pdf'],
  ['answers', 'Answers-Triangle-Lines-KM.pdf'],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ media: 'print' });
  for (const [doc, file] of DOCS) {
    await page.goto(`${SRC}?doc=${doc}`);
    await page.waitForFunction(() => window.__done === true, null, { timeout: 60000 });
    await page.pdf({
      path: path.join(DIR, file),
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#666;font-family:Times New Roman,Liberation Serif,serif">Science Master Academic · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      margin: { top: '11mm', bottom: '14mm', left: '13mm', right: '13mm' },
    });
    console.log('wrote', 'geometry/' + file, Math.round(fs.statSync(path.join(DIR, file)).size / 1024) + ' KB');
  }
  // A3 poster: one-page PDF and a PNG for sharing on phones
  const poster = await browser.newPage({ viewport: { width: 1123, height: 1588 }, deviceScaleFactor: 2 });
  poster.on('pageerror', (e) => errors.push(e.message));
  await poster.goto('file://' + path.join(DIR, 'poster-triangle-lines.html'));
  await poster.waitForFunction(() => window.__done === true, null, { timeout: 60000 });
  await poster.pdf({ path: path.join(DIR, 'Poster-Triangle-Lines-KM.pdf'), preferCSSPageSize: true, printBackground: true });
  await poster.locator('.poster').screenshot({ path: path.join(DIR, 'Poster-Triangle-Lines-KM.png') });
  for (const f of ['Poster-Triangle-Lines-KM.pdf', 'Poster-Triangle-Lines-KM.png'])
    console.log('wrote', 'geometry/' + f, Math.round(fs.statSync(path.join(DIR, f)).size / 1024) + ' KB');
  if (errors.length) { console.log('page errors:', errors); process.exitCode = 1; }
  await browser.close();
})();
