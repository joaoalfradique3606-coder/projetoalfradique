// Panorama alignment is screen-relative, never tied to player height.
export function stageBackgroundY(viewHeight: number): number {
  return -Math.round(viewHeight * 0.1);
}

export function stepStageCameraX(playerX: number, levelWidth: number, viewWidth: number): number {
  const maxX = Math.max(0, levelWidth - viewWidth);
  return Math.max(0, Math.min(maxX, playerX - viewWidth / 3));
}

export function stepStageCamera(current: number, playerY: number, levelHeight: number, viewHeight: number): number {
  const maxY = Math.max(0, levelHeight - viewHeight);
  const camera = Math.max(0, Math.min(maxY, current));
  const screenY = playerY - camera;
  // Keep the player in the upper-middle area so lower platforms enter view sooner.
  const top = viewHeight * 0.32;
  const bottom = viewHeight * 0.62;
  const target = screenY < top ? playerY - top : screenY > bottom ? playerY - bottom : camera;
  const bounded = Math.max(0, Math.min(maxY, target));
  return Math.max(0, Math.min(maxY, camera + (bounded - camera) * 0.16));
}

export function cityCamera(x: number, y: number, width: number, height: number, mapWidth: number, mapHeight: number, preferredZoom: number) {
  // Oversized windows must still be fully covered by the map.
  const zoom = Math.max(preferredZoom, width / mapWidth, height / mapHeight);
  const halfW = width / (2 * zoom);
  const halfH = height / (2 * zoom);
  return {
    x: Math.max(halfW, Math.min(mapWidth - halfW, x)),
    y: Math.max(halfH, Math.min(mapHeight - halfH, y)),
    zoom,
  };
}
