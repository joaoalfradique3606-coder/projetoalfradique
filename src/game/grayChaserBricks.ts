const SOLID_TILE_TYPES = new Set([
  'ground', 'brick', 'question', 'question_used',
  'pipe_tl', 'pipe_tr', 'pipe_bl', 'pipe_br',
]);

/**
 * Returns the row immediately above the real floor/stack in a column.
 * Search starts at the bottom of the visible arena, finds the lowest support,
 * then walks upward through its contiguous solid stack. This ignores floating
 * platforms above the floor and supports bricks stacked on previous bricks.
 */
export function findGrayChaserBrickLandingRow(
  tiles: ReadonlyArray<ReadonlyArray<{ type: string } | undefined>>,
  col: number,
  bottomVisibleRow: number,
): number | null {
  if (col < 0 || tiles.length === 0) return null;
  const bottom = Math.min(tiles.length - 1, Math.max(0, Math.floor(bottomVisibleRow)));
  const solidAt = (row: number) => SOLID_TILE_TYPES.has(tiles[row]?.[col]?.type ?? '');
  let supportRow = -1;

  for (let row = bottom; row >= 0; row--) {
    if (solidAt(row)) {
      supportRow = row;
      break;
    }
  }
  if (supportRow < 0) return null;

  while (supportRow > 0 && solidAt(supportRow - 1)) supportRow--;
  return supportRow - 1;
}

/** A falling brick is cancelled instead of damaging or trapping the player. */
export function grayChaserBrickOverlapsPlayer(
  brickX: number,
  brickY: number,
  tileSize: number,
  player: { x: number; y: number; width: number; height: number },
): boolean {
  return player.x < brickX + tileSize &&
    player.x + player.width > brickX &&
    player.y < brickY + tileSize &&
    player.y + player.height > brickY;
}

/** Returns whether a rectangular enemy hitbox overlaps any solid map tile. */
export function grayChaserHasObstacleAt(
  tiles: ReadonlyArray<ReadonlyArray<{ type: string } | undefined>>,
  x: number,
  y: number,
  width: number,
  height: number,
  tileSize: number,
): boolean {
  if (tileSize <= 0 || width <= 0 || height <= 0) return false;
  const left = Math.floor(x / tileSize);
  const right = Math.floor((x + width - 1) / tileSize);
  const top = Math.floor(y / tileSize);
  const bottom = Math.floor((y + height - 1) / tileSize);

  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      if (SOLID_TILE_TYPES.has(tiles[row]?.[col]?.type ?? '')) return true;
    }
  }
  return false;
}


/** Finds the real top surface of the floor/brick stack, searching nearby columns if needed. */
export function findGrayChaserFloorSurfaceY(
  tiles: ReadonlyArray<ReadonlyArray<{ type: string } | undefined>>,
  preferredCol: number,
  bottomVisibleRow: number,
  tileSize: number,
): number | null {
  if (tileSize <= 0 || tiles.length === 0) return null;
  const maxCol = tiles.reduce((max, row) => Math.max(max, row.length), 0) - 1;
  if (maxCol < 0) return null;
  const origin = Math.max(0, Math.min(maxCol, Math.floor(preferredCol)));
  const bottom = Math.min(tiles.length - 1, Math.max(0, Math.floor(bottomVisibleRow)));
  for (let distance = 0; distance <= maxCol; distance++) {
    const candidates = distance === 0 ? [origin] : [origin - distance, origin + distance];
    for (const col of candidates) {
      if (col < 0 || col > maxCol) continue;
      const landingRow = findGrayChaserBrickLandingRow(tiles, col, bottom);
      if (landingRow !== null) return (landingRow + 1) * tileSize;
    }
  }
  return null;
}

/** The target remains rendered during the entire aimed fall, not just while tracking. */
export function isGrayChaserAimVisible(
  phase: string | undefined,
  aimX: number | undefined,
  aimY: number | undefined,
): boolean {
  return ['tracking', 'locked', 'launch', 'fall', 'strike', 'air_hunt'].includes(phase ?? '') &&
    Number.isFinite(aimX) && Number.isFinite(aimY);
}


/** Moves the boss one axis at a time, resolving every solid tile like a platform/wall. */
export function moveGrayChaserWithTileCollision(
  tiles: ReadonlyArray<ReadonlyArray<{ type: string } | undefined>>,
  body: { x: number; y: number; width: number; height: number },
  dx: number,
  dy: number,
  tileSize: number,
): { hitWall: boolean; landed: boolean; hitCeiling: boolean } {
  const result = { hitWall: false, landed: false, hitCeiling: false };
  if (tileSize <= 0) return result;
  const solid = (col: number, row: number) => SOLID_TILE_TYPES.has(tiles[row]?.[col]?.type ?? '');

  if (dx !== 0) {
    const nextX = body.x + dx;
    const left = Math.floor(nextX / tileSize);
    const right = Math.floor((nextX + body.width - 1) / tileSize);
    const top = Math.floor(body.y / tileSize);
    const bottom = Math.floor((body.y + body.height - 1) / tileSize);
    let blocked = false;
    for (let row = top; row <= bottom && !blocked; row++) {
      for (let col = left; col <= right; col++) {
        if (!solid(col, row)) continue;
        blocked = true;
        if (dx > 0) body.x = col * tileSize - body.width;
        else body.x = (col + 1) * tileSize;
        break;
      }
    }
    if (!blocked) body.x = nextX;
    result.hitWall = blocked;
  }

  if (dy !== 0) {
    const nextY = body.y + dy;
    const left = Math.floor(body.x / tileSize);
    const right = Math.floor((body.x + body.width - 1) / tileSize);
    const top = Math.floor(nextY / tileSize);
    const bottom = Math.floor((nextY + body.height - 1) / tileSize);
    let blocked = false;
    for (let row = top; row <= bottom && !blocked; row++) {
      for (let col = left; col <= right; col++) {
        if (!solid(col, row)) continue;
        blocked = true;
        if (dy > 0) {
          body.y = row * tileSize - body.height;
          result.landed = true;
        } else {
          body.y = (row + 1) * tileSize;
          result.hitCeiling = true;
        }
        break;
      }
    }
    if (!blocked) body.y = nextY;
  }
  return result;
}
