/**
 * Isometric 2:1 projection utilities for the highland forest clearing arena.
 * Leaves room at the top for pixel-art mountains and forest skyline.
 */

export const GRID_SIZE = 5;

/**
 * Compute responsive isometric layout for a given canvas CSS size.
 * @param {number} width
 * @param {number} height
 */
export function computeIsoLayout(width, height) {
  const tileW = Math.min(width / 5.2, height / 3.35, 84);
  const tileH = tileW * 0.5;
  const originX = width * 0.5;
  // Push plateau slightly lower so pixel sky, mountains & pine ridge frame the battle cleanly
  const originY = height * 0.58 - (GRID_SIZE * tileH) * 0.5;
  return { tileW, tileH, originX, originY };
}

export function gridToScreen(gx, gy, z, layout) {
  return {
    x: layout.originX + (gx - gy) * (layout.tileW * 0.5),
    y: layout.originY + (gx + gy) * (layout.tileH * 0.5) - z,
  };
}

export function traceIsoDiamond(ctx, gx, gy, size, layout) {
  const half = size * 0.5;
  const top = gridToScreen(gx - half, gy - half, 0, layout);
  const right = gridToScreen(gx + half, gy - half, 0, layout);
  const bottom = gridToScreen(gx + half, gy + half, 0, layout);
  const left = gridToScreen(gx - half, gy + half, 0, layout);

  ctx.beginPath();
  ctx.moveTo(Math.round(top.x), Math.round(top.y));
  ctx.lineTo(Math.round(right.x), Math.round(right.y));
  ctx.lineTo(Math.round(bottom.x), Math.round(bottom.y));
  ctx.lineTo(Math.round(left.x), Math.round(left.y));
  ctx.closePath();
}
