import { loadAssets } from '~/features/casino/assets';
import { easeOut, renderGif } from '~/features/casino/gif';
import { centeredText, COLORS, drawFitted, formatMultiplier } from '~/features/casino/theme';

import type { SKRSContext2D } from '@napi-rs/canvas';
import type { Round } from '~/api/casino';
import type { AssetKey, Assets } from '~/features/casino/assets';

const WIDTH = 360;
const HEIGHT = 200;
const REEL = { width: 104, height: 124, top: 18, gap: 12 } as const;
const ICON = 84;
/** Every reel shows the symbols in this order; the backend decides where each one stops */
const STRIP: readonly AssetKey[] = ['duelist', 'gold', 'controller', 'diamond', 'initiator', 'immortal', 'sentinel', 'radiant'];
/** Second at which each reel stops */
const STOPS = [2, 3, 4] as const;
const TURNS = 3;

interface ReelFrame {
  readonly index: number;
  readonly target: AssetKey;
  readonly time: number;
  readonly highlighted: boolean;
}

/** Left edge of a reel window. */
function reelLeft(index: number): number {
  return (WIDTH - (3 * REEL.width + 2 * REEL.gap)) / 2 + index * (REEL.width + REEL.gap);
}

/** Strip scroll in px: a few fast turns, then easing into the target symbol by the reel's stop time. */
function scroll(index: number, target: AssetKey, time: number): number {
  const landing = (STRIP.indexOf(target) + STRIP.length * (TURNS + index)) * REEL.height;
  return landing * easeOut(time / STOPS[index]);
}

/** One reel window with the symbols its scroll position shows. */
function drawReel(ctx: SKRSContext2D, assets: Assets, reel: ReelFrame): void {
  const left = reelLeft(reel.index);
  const offset = scroll(reel.index, reel.target, reel.time);
  const first = Math.floor(offset / REEL.height);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, REEL.top, REEL.width, REEL.height, 10);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.clip();
  [first, first + 1].forEach(position =>
    drawFitted(ctx, assets[STRIP[position % STRIP.length]], {
      x: left + REEL.width / 2,
      y: REEL.top + REEL.height / 2 + position * REEL.height - offset,
      size: ICON,
    })
  );
  ctx.restore();

  ctx.lineWidth = reel.highlighted ? 4 : 2;
  ctx.strokeStyle = reel.highlighted ? COLORS.gold : COLORS.line;
  ctx.beginPath();
  ctx.roundRect(left, REEL.top, REEL.width, REEL.height, 10);
  ctx.stroke();
}

/** Three reels of Valorant roles and ranks landing on the backend's result. */
export async function renderSlots(round: Round<'/casino/slots'>): Promise<Buffer> {
  const assets = await loadAssets();
  const reels = round.outcome.reels as AssetKey[];
  const won = round.multiplier > 0;

  return renderGif({
    width: WIDTH,
    height: HEIGHT,
    draw: (ctx, time) => {
      const landed = time >= STOPS[2];
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      reels.forEach((target, index) =>
        drawReel(ctx, assets, { index, target, time, highlighted: landed && round.outcome.symbol === target })
      );

      const result = won ? `ВЫИГРЫШ ${formatMultiplier(round.multiplier)}` : 'МИМО';
      const caption = landed ? result : 'КРУТИМ...';
      centeredText(ctx, caption, {
        x: WIDTH / 2,
        y: HEIGHT - 26,
        size: 22,
        color: landed ? (won ? COLORS.green : COLORS.red) : COLORS.muted,
      });
    },
  });
}
