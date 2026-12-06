import { describe, expect, it } from 'vitest';
import { cityCamera, stageBackgroundY, stepStageCamera, stepStageCameraX } from './camera';

describe('camera boundaries', () => {
  it('keeps the panorama at a fixed height', () => {
    expect(stageBackgroundY(480)).toBe(-48);
  });
  it('follows the player both forward and backward within horizontal stage bounds', () => {
    expect(stepStageCameraX(100, 3000, 960)).toBe(0);
    expect(stepStageCameraX(1200, 3000, 960)).toBe(880);
    expect(stepStageCameraX(600, 3000, 960)).toBe(280);
    expect(stepStageCameraX(2900, 3000, 960)).toBe(2040);
  });
  it('does not follow jumps within the vertical dead zone', () => {
    expect(stepStageCamera(384, 650, 960, 480)).toBe(384);
    expect(stepStageCamera(384, 530, 960, 480)).toBe(384);
  });
  it('stops at the sky ceiling even when the player climbs above it', () => {
    expect(stepStageCamera(0, -200, 960, 480)).toBe(0);
    expect(stepStageCamera(-50, -200, 960, 480)).toBe(0);
  });
  it('never descends beyond the bottom of the level', () => {
    expect(stepStageCamera(480, 1200, 960, 480)).toBe(480);
  });
  it.each([[1280, 1800], [844, 390], [3840, 2160]])('keeps all four city edges covered at %sx%s', (w, h) => {
    for (const [x, y] of [[0, 0], [1402, 1122], [0, 1122], [1402, 0]]) {
      const camera = cityCamera(x, y, w, h, 1402, 1122, 2.6);
      expect(camera.x - w / (2 * camera.zoom)).toBeGreaterThanOrEqual(-0.000001);
      expect(camera.y - h / (2 * camera.zoom)).toBeGreaterThanOrEqual(-0.000001);
      expect(camera.x + w / (2 * camera.zoom)).toBeLessThanOrEqual(1402.000001);
      expect(camera.y + h / (2 * camera.zoom)).toBeLessThanOrEqual(1122.000001);
    }
  });
});