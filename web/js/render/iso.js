/**
 * Side-View 2.5D Scroll Stage projection (maps logical grid coords gx/gy
 * onto cinematic Sumi-e scroll positions for heroes, prism & enemies).
 */

export const GRID_SIZE = 5;

/**
 * Compute responsive 2.5D Sumi-e stage layout for the canvas CSS size.
 * @param {number} width
 * @param {number} height
 */
export function computeIsoLayout(width, height) {
  return {
    width,
    height,
    groundY: Math.round(height * 0.84),
    depthSpan: Math.min(34, height * 0.09),
  };
}

/**
 * Project logical arena coordinates (gx: 0.4..4.2, gy: 1.2..3.5, z) to 2D scroll coords.
 */
export function gridToScreen(gx, gy, z, layout) {
  const normX = Math.max(0, Math.min(1, (gx - 0.2) / 4.25));
  const normY = Math.max(0, Math.min(1, (gy - 1.1) / 2.5));
  return {
    x: Math.round(layout.width * (0.08 + normX * 0.83)),
    y: Math.round(layout.groundY - layout.depthSpan * (1 - normY) - z),
  };
}
