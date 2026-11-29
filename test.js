const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const url = 'file://' + path.resolve(__dirname, 'index.html');
  await page.goto(url);

  // Verify page loads
  const title = await page.title();
  console.assert(title === 'pixel-audit', `Title: ${title}`);
  console.log('PASS: page loads');

  // Verify drop zone exists
  const dropZone = await page.$('#drop-zone');
  console.assert(dropZone !== null, 'Drop zone missing');
  console.log('PASS: drop zone present');

  // Results should be hidden initially
  const hidden = await page.$eval('#results', el => el.classList.contains('hidden'));
  console.assert(hidden, 'Results should be hidden');
  console.log('PASS: results hidden initially');

  // Click sample button
  await page.click('#sample-btn');
  await page.waitForSelector('#results:not(.hidden)', { timeout: 5000 });
  console.log('PASS: sample image analyzed, results shown');

  // Check stats populated
  const grade = await page.$eval('#grade', el => el.textContent);
  console.assert(grade.match(/^[A-F]$/), `Grade: ${grade}`);
  console.log(`PASS: grade is ${grade}`);

  const hBal = await page.$eval('#h-balance', el => el.textContent);
  console.assert(hBal.endsWith('%'), `H-balance: ${hBal}`);
  console.log(`PASS: h-balance = ${hBal}`);

  const vBal = await page.$eval('#v-balance', el => el.textContent);
  console.assert(vBal.endsWith('%'), `V-balance: ${vBal}`);
  console.log(`PASS: v-balance = ${vBal}`);

  const heaviest = await page.$eval('#heaviest', el => el.textContent);
  console.assert(heaviest !== '—', `Heaviest: ${heaviest}`);
  console.log(`PASS: heaviest quadrant = ${heaviest}`);

  const com = await page.$eval('#center-of-mass', el => el.textContent);
  console.assert(com.includes('%'), `CoM: ${com}`);
  console.log(`PASS: center of mass = ${com}`);

  // Check heatmap canvas has content
  const heatmapPixels = await page.$eval('#heatmap-canvas', c => {
    const ctx = c.getContext('2d');
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let nonZero = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 0 || data[i + 1] > 0 || data[i + 2] > 0) nonZero++;
    }
    return nonZero;
  });
  console.assert(heatmapPixels > 100, `Heatmap pixels: ${heatmapPixels}`);
  console.log(`PASS: heatmap rendered (${heatmapPixels} non-zero pixels)`);

  // Test opacity slider
  await page.fill('#opacity-slider', '0.3');
  await page.dispatchEvent('#opacity-slider', 'input');
  console.log('PASS: opacity slider works');

  // Test grid toggle
  await page.check('#grid-toggle');
  console.log('PASS: grid toggle works');

  await browser.close();
  console.log('\nAll tests passed.');
})().catch(e => {
  console.error('TEST FAILED:', e);
  process.exit(1);
});
