(() => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const sampleBtn = document.getElementById('sample-btn');
  const resultsSection = document.getElementById('results');
  const originalCanvas = document.getElementById('original-canvas');
  const heatmapCanvas = document.getElementById('heatmap-canvas');
  const opacitySlider = document.getElementById('opacity-slider');
  const gridToggle = document.getElementById('grid-toggle');
  const hBalEl = document.getElementById('h-balance');
  const vBalEl = document.getElementById('v-balance');
  const overallEl = document.getElementById('overall-score');
  const gradeEl = document.getElementById('grade');
  const heaviestEl = document.getElementById('heaviest');
  const lightestEl = document.getElementById('lightest');
  const comEl = document.getElementById('center-of-mass');

  let currentResult = null;

  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) loadFile(e.target.files[0]);
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
  });

  sampleBtn.addEventListener('click', loadSample);
  opacitySlider.addEventListener('input', () => { if (currentResult) renderHeatmap(); });
  gridToggle.addEventListener('change', () => { if (currentResult) renderHeatmap(); });

  function loadFile(file) {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    processImage(url);
  }

  function loadSample() {
    const c = document.createElement('canvas');
    c.width = 600; c.height = 400;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 600, 400);
    bg.addColorStop(0, '#f0f0f0');
    bg.addColorStop(1, '#d0d0e0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 600, 400);

    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath();
    ctx.arc(130, 110, 90, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e94560';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('HELLO', 60, 260);

    ctx.fillStyle = '#0f3460';
    ctx.fillRect(350, 50, 200, 120);

    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = `hsl(${i * 30}, 70%, 50%)`;
      ctx.fillRect(360 + (i % 4) * 48, 60 + Math.floor(i / 4) * 35, 40, 28);
    }

    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(50 + i * 20, 300);
      ctx.lineTo(50 + i * 20, 300 - (20 + Math.random() * 60));
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(400, 250, 180, 140);

    processImage(c.toDataURL());
  }

  function processImage(src) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      currentResult = PixelAnalyzer.analyze(img);
      drawOriginal(img);
      renderHeatmap();
      updateStats();
      resultsSection.classList.remove('hidden');
      dropZone.classList.add('has-image');
    };
    img.src = src;
  }

  function drawOriginal(img) {
    const maxW = originalCanvas.parentElement.clientWidth || 500;
    const scale = Math.min(maxW / img.naturalWidth, 1);
    originalCanvas.width = img.naturalWidth * scale;
    originalCanvas.height = img.naturalHeight * scale;
    const ctx = originalCanvas.getContext('2d');
    ctx.drawImage(img, 0, 0, originalCanvas.width, originalCanvas.height);

    heatmapCanvas.width = originalCanvas.width;
    heatmapCanvas.height = originalCanvas.height;
    heatmapCanvas._img = img;
    heatmapCanvas._scale = scale;
  }

  function viridis(t) {
    t = Math.max(0, Math.min(1, t));
    const r = Math.round(255 * Math.min(1, Math.max(0, -0.47 + 4.88 * t - 7.47 * t * t + 4.06 * t * t * t)));
    const g = Math.round(255 * Math.min(1, Math.max(0, -0.01 + 1.09 * t - 0.74 * t * t + 0.14 * t * t * t)));
    const b = Math.round(255 * Math.min(1, Math.max(0, 0.33 + 1.74 * t - 5.25 * t * t + 3.70 * t * t * t)));
    return [r, g, b];
  }

  function renderHeatmap() {
    const { weights, rows, cols, stats } = currentResult;
    const ctx = heatmapCanvas.getContext('2d');
    const w = heatmapCanvas.width;
    const h = heatmapCanvas.height;
    const opacity = parseFloat(opacitySlider.value);
    const showGrid = gridToggle.checked;
    const img = heatmapCanvas._img;
    const scale = heatmapCanvas._scale;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const cellW = w / cols;
    const cellH = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const [cr, cg, cb] = viridis(weights[r][c]);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${opacity})`;
        ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
      }
    }

    if (showGrid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 0.5;
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * cellH);
        ctx.lineTo(w, r * cellH);
        ctx.stroke();
      }
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cellW, 0);
        ctx.lineTo(c * cellW, h);
        ctx.stroke();
      }
    }

    const comX = stats.centerX * w;
    const comY = stats.centerY * h;
    ctx.strokeStyle = '#e94560';
    ctx.lineWidth = 2;
    const crossSize = 12;
    ctx.beginPath();
    ctx.moveTo(comX - crossSize, comY);
    ctx.lineTo(comX + crossSize, comY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(comX, comY - crossSize);
    ctx.lineTo(comX, comY + crossSize);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(comX, comY, 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function updateStats() {
    const { balance, stats } = currentResult;
    hBalEl.textContent = balance.horizontal + '%';
    vBalEl.textContent = balance.vertical + '%';
    overallEl.textContent = balance.overall + '%';
    gradeEl.textContent = balance.grade;
    gradeEl.className = 'grade grade-' + balance.grade.toLowerCase();
    heaviestEl.textContent = stats.heaviest;
    lightestEl.textContent = stats.lightest;
    comEl.textContent = `(${Math.round(stats.centerX * 100)}%, ${Math.round(stats.centerY * 100)}%)`;
  }
})();
