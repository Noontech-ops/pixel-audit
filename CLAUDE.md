# pixel-audit

Static single-page app. Vanilla HTML/CSS/JS, no build step, no dependencies.

## Structure
- index.html — entry point
- style.css — dark-mode-first styles with CSS custom properties
- analyzer.js — Canvas API image analysis (luminance, edges, contrast, balance)
- app.js — UI logic, drag-drop, heatmap rendering, stats display

## Rules
- No npm, no build tools, no frameworks
- All analysis is client-side via Canvas API
- Mobile-friendly, 16px side gutter minimum
