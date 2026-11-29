const PixelAnalyzer = (() => {
  const GRID = 20;

  function getPixels(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return { data: ctx.getImageData(0, 0, c.width, c.height), w: c.width, h: c.height };
  }

  function luminance(r, g, b) {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function analyze(img, gridSize = GRID) {
    const { data, w, h } = getPixels(img);
    const px = data.data;
    const cols = gridSize;
    const rows = gridSize;
    const cellW = w / cols;
    const cellH = h / rows;

    const lumGrid = [];
    for (let r = 0; r < rows; r++) {
      lumGrid[r] = [];
      for (let c = 0; c < cols; c++) {
        lumGrid[r][c] = computeCell(px, w, h, c * cellW, r * cellH, cellW, cellH);
      }
    }

    const weights = [];
    let maxWeight = 0;
    for (let r = 0; r < rows; r++) {
      weights[r] = [];
      for (let c = 0; c < cols; c++) {
        const cell = lumGrid[r][c];
        const contrastVal = neighborContrast(lumGrid, r, c, rows, cols);
        const weight = 0.4 * (1 - cell.avgLum / 255) + 0.35 * cell.edgeDensity + 0.25 * contrastVal;
        weights[r][c] = weight;
        if (weight > maxWeight) maxWeight = weight;
      }
    }

    if (maxWeight > 0) {
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          weights[r][c] /= maxWeight;
    }

    const balance = computeBalance(weights, rows, cols);
    const stats = computeStats(weights, rows, cols);

    return { weights, rows, cols, balance, stats, imgW: w, imgH: h };
  }

  function computeCell(px, w, h, x0, y0, cw, ch) {
    const sx = Math.floor(x0), sy = Math.floor(y0);
    const ex = Math.min(Math.floor(x0 + cw), w);
    const ey = Math.min(Math.floor(y0 + ch), h);
    let sumLum = 0, count = 0, edgeSum = 0;

    for (let y = sy; y < ey; y++) {
      for (let x = sx; x < ex; x++) {
        const i = (y * w + x) * 4;
        const lum = luminance(px[i], px[i + 1], px[i + 2]);
        sumLum += lum;
        count++;

        if (x > sx && x < ex - 1 && y > sy && y < ey - 1) {
          const left = luminance(px[(y * w + x - 1) * 4], px[(y * w + x - 1) * 4 + 1], px[(y * w + x - 1) * 4 + 2]);
          const right = luminance(px[(y * w + x + 1) * 4], px[(y * w + x + 1) * 4 + 1], px[(y * w + x + 1) * 4 + 2]);
          const top = luminance(px[((y - 1) * w + x) * 4], px[((y - 1) * w + x) * 4 + 1], px[((y - 1) * w + x) * 4 + 2]);
          const bot = luminance(px[((y + 1) * w + x) * 4], px[((y + 1) * w + x) * 4 + 1], px[((y + 1) * w + x) * 4 + 2]);
          const gx = right - left;
          const gy = bot - top;
          edgeSum += Math.sqrt(gx * gx + gy * gy);
        }
      }
    }

    const avgLum = count > 0 ? sumLum / count : 128;
    const edgeDensity = count > 4 ? Math.min(edgeSum / (count * 255), 1) : 0;
    return { avgLum, edgeDensity };
  }

  function neighborContrast(lumGrid, r, c, rows, cols) {
    const center = lumGrid[r][c].avgLum;
    let diff = 0, n = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          diff += Math.abs(center - lumGrid[nr][nc].avgLum);
          n++;
        }
      }
    }
    return n > 0 ? Math.min(diff / (n * 255), 1) : 0;
  }

  function computeBalance(weights, rows, cols) {
    let leftSum = 0, rightSum = 0, topSum = 0, botSum = 0;
    const midC = cols / 2, midR = rows / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const w = weights[r][c];
        if (c < midC) leftSum += w; else rightSum += w;
        if (r < midR) topSum += w; else botSum += w;
      }
    }

    const total = leftSum + rightSum;
    const hBalance = total > 0 ? 1 - Math.abs(leftSum - rightSum) / total : 1;
    const vBalance = total > 0 ? 1 - Math.abs(topSum - botSum) / total : 1;
    const overall = (hBalance + vBalance) / 2;

    const grade = overall >= 0.92 ? 'A' : overall >= 0.82 ? 'B' : overall >= 0.70 ? 'C' : overall >= 0.55 ? 'D' : 'F';

    return {
      horizontal: Math.round(hBalance * 100),
      vertical: Math.round(vBalance * 100),
      overall: Math.round(overall * 100),
      grade
    };
  }

  function computeStats(weights, rows, cols) {
    const quadrants = [0, 0, 0, 0];
    const qCounts = [0, 0, 0, 0];
    const midR = rows / 2, midC = cols / 2;
    let comX = 0, comY = 0, totalW = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const w = weights[r][c];
        const qi = (r < midR ? 0 : 2) + (c < midC ? 0 : 1);
        quadrants[qi] += w;
        qCounts[qi]++;
        comX += (c + 0.5) * w;
        comY += (r + 0.5) * w;
        totalW += w;
      }
    }

    const qNames = ['Top-Left', 'Top-Right', 'Bottom-Left', 'Bottom-Right'];
    const qAvg = quadrants.map((s, i) => qCounts[i] > 0 ? s / qCounts[i] : 0);
    const heaviest = qNames[qAvg.indexOf(Math.max(...qAvg))];
    const lightest = qNames[qAvg.indexOf(Math.min(...qAvg))];

    const centerX = totalW > 0 ? comX / totalW / cols : 0.5;
    const centerY = totalW > 0 ? comY / totalW / rows : 0.5;

    return { heaviest, lightest, centerX, centerY };
  }

  return { analyze };
})();
