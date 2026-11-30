# pixel-audit

See where your design's visual weight actually lives.

Drop any image and get an instant heatmap of visual weight — luminance, edge density, and contrast mapped to a viridis color scale. Balance scores tell you if the composition leans left, right, top, or bottom. The red crosshair marks the visual center of mass.

## How it works

1. Image is loaded onto a hidden Canvas
2. Divided into a 20×20 grid
3. Each cell is scored on three factors:
   - **Darkness** (darker = heavier, 40% weight)
   - **Edge density** (more detail = heavier, 35% weight)
   - **Neighbor contrast** (stands out from surroundings = heavier, 25% weight)
4. Scores are normalized and mapped to a viridis color scale
5. Balance is computed by comparing weight distribution across halves

## Use it

Open `index.html` in a browser. No build step, no dependencies, no server needed.

- Drag and drop any image, or click to upload
- Hit "Try with sample image" to see it in action
- Adjust heatmap opacity and toggle the grid

## Live

[Try it here](https://noontech-ops.github.io/pixel-audit/)

## License

MIT
