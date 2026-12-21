/**
 * Isometric 2:1 projection utilities for the 2D arena.
 */

export const GRID_SIZE = 5;

/**
 * Compute responsive isometric layout for a given canvas CSS size.
 * @param {number} width
 * @param {number} height
 */
export function computeIsoLayout(width, height) {
  const tileW = Math.min(width / 5.4, height / 3.1, 86);
  const tileH = tileW * 0.5;
  const originX = width * 0.5;
  const originY = height * 0.5 - (GRID_SIZE * tileH) * 0.5 + tileH * 0.35;
  return { tileW, tileH, originX, originY };
}

/**
 * Project isometric grid coordinates (gx, gy, z) to 2D canvas coordinates.
 */
export function gridToScreen(gx, gy, z, layout) {
  return {
    x: layout.originX + (gx - gy) * (layout.tileW * 0.5),
    y: layout.originY + (gx + gy) * (layout.tileH * 0.5) - z,
  };
}

/**
 * Trace an isometric diamond tile path centered at (gx, gy).
 */
export function traceIsoDiamond(ctx, gx, gy, size, layout) {
  const half = size * 0.5;
  const top = gridToScreen(gx - half, gy - half, 0, layout);
  const right = gridToScreen(gx + half, gy - half, 0, layout);
  const bottom = gridToScreen(gx + half, gy + half, 0, layout);
  const left = gridToScreen(gx - half, gy + half, 0, layout);

  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();
}
