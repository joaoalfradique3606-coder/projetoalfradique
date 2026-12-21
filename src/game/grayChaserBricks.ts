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
