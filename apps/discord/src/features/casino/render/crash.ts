import { loadAssets } from '~/features/casino/assets';
import { renderGif } from '~/features/casino/gif';
import { centeredText, COLORS, crashRank, drawFitted, formatMultiplier } from '~/features/casino/theme';

import type { SKRSContext2D } from '@napi-rs/canvas';
import type { Round } from '~/api/casino';
import type { Assets } from '~/features/casino/assets';

const WIDTH = 380;
const HEIGHT = 230;
const GRAPH = { left: 16, top: 16, width: 252, height: 198 } as const;
const SIDE_X = 324;
/** Normal climb speed (multiplier = e^(GROWTH t)); big crash points climb faster to land inside the GIF */
const GROWTH = 0.55;
const LATEST_CRASH = 4.2;
const CURVE_POINTS = 40;

/** Second at which the run crashes. */
function crashTime(point: number): number {
  return point <= 1 ? 0.4 : Math.min(Math.log(point) / GROWTH, LATEST_CRASH);
}

/** Multiplier at a second of the climb towards the crash point. */
function multiplierAt(point: number, time: number, crashAt: number): number {
  return point <= 1 ? 1 : Math.min(point ** (time / crashAt), point);
}

/** Rank ladder on the right: the icon of the rank the climb has reached. */
function drawRank(ctx: SKRSContext2D, assets: Assets, multiplier: number): void {
  const rank = crashRank(multiplier);
  drawFitted(ctx, assets[rank], { x: SIDE_X, y: 70, size: 76 });
  centeredText(ctx, rank.toUpperCase(), { x: SIDE_X, y: 124, size: 13, color: COLORS.white });
}

/** "Ranked" crash: the multiplier climbs the rank ladder until the derank; the cash-out line marks the bet. */
export async function renderCrash(round: Round<'/casino/crash'>): Promise<Buffer> {
  const assets = await loadAssets();
  const { target, crash_point: point } = round.outcome;
  const crashAt = crashTime(point);
  const won = point >= target;

  return renderGif({
    width: WIDTH,
    height: HEIGHT,
    draw: (ctx, time) => {
      const crashed = time >= crashAt;
      const shown = Math.min(time, crashAt);
      const current = multiplierAt(point, shown, crashAt);
      const ceiling = Math.max(2, current * 1.25);
      // Linear axes: the climb bends upwards like a real crash graph and leaves the upper left free for the text
      const x = (second: number): number => GRAPH.left + (second / Math.max(shown, 0.5)) * GRAPH.width;
      const y = (multiplier: number): number => GRAPH.top + GRAPH.height - ((multiplier - 1) / (ceiling - 1)) * GRAPH.height;

      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = COLORS.panel;
      ctx.fillRect(GRAPH.left, GRAPH.top, GRAPH.width, GRAPH.height);

      if (target <= ceiling) {
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(GRAPH.left, y(target));
        ctx.lineTo(GRAPH.left + GRAPH.width, y(target));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      Array.from({ length: CURVE_POINTS }, (_, index) => (shown * index) / (CURVE_POINTS - 1)).forEach(second =>
        ctx.lineTo(x(second), y(multiplierAt(point, second, crashAt)))
      );
      ctx.strokeStyle = crashed ? COLORS.red : COLORS.white;
      ctx.lineWidth = 3;
      ctx.stroke();

      const label = { x: GRAPH.left + GRAPH.width * 0.36, y: GRAPH.top + 70 };
      centeredText(ctx, formatMultiplier(current), { ...label, size: 36, color: crashed ? COLORS.red : COLORS.white });
      if (crashed) centeredText(ctx, 'ДЕРАНК', { x: label.x, y: label.y + 34, size: 18, color: COLORS.red });
      if (won && current >= target) {
        centeredText(ctx, `КЭШАУТ ${formatMultiplier(target)}`, { x: label.x, y: GRAPH.top + 22, size: 14, color: COLORS.green });
      }

      drawRank(ctx, assets, current);
      centeredText(ctx, `ЦЕЛЬ ${formatMultiplier(target)}`, { x: SIDE_X, y: 160, size: 13, color: COLORS.gold });
      if (crashed) centeredText(ctx, won ? 'ВЫИГРЫШ' : 'СГОРЕЛО', { x: SIDE_X, y: 192, size: 16, color: won ? COLORS.green : COLORS.red });
    },
  });
}
