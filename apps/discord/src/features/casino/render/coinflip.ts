import { loadAssets } from '~/features/casino/assets';
import { easeOut, renderGif } from '~/features/casino/gif';
import { centeredText, COLORS, drawFitted } from '~/features/casino/theme';

import type { SKRSContext2D } from '@napi-rs/canvas';
import type { Round } from '~/api/casino';
import type { Assets } from '~/features/casino/assets';

type Side = 'vandal' | 'phantom';

const WIDTH = 300;
const HEIGHT = 270;
const COIN = { x: 150, y: 118, radius: 88 } as const;
const FLIP_SECONDS = 4.2;
/** The coin starts on this face; an even number of half turns lands back on it */
const START: Side = 'vandal';

const FACES: Readonly<Record<Side, { readonly rim: string; readonly label: string }>> = {
  vandal: { rim: COLORS.red, label: 'VANDAL' },
  phantom: { rim: COLORS.green, label: 'PHANTOM' },
};

/** The coin seen edge-on as it turns: squeezed horizontally by the cosine of its angle. */
function drawCoin(ctx: SKRSContext2D, assets: Assets, coin: { readonly side: Side; readonly angle: number; readonly lift: number }): void {
  ctx.save();
  ctx.translate(COIN.x, COIN.y - coin.lift);
  ctx.scale(Math.max(Math.abs(Math.cos(coin.angle)), 0.04), 1);

  ctx.beginPath();
  ctx.arc(0, 0, COIN.radius, 0, 2 * Math.PI);
  ctx.fillStyle = FACES[coin.side].rim;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, COIN.radius - 9, 0, 2 * Math.PI);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  drawFitted(ctx, assets[coin.side], { x: 0, y: 0, size: COIN.radius * 1.55 });

  ctx.restore();
}

/** A Vandal / Phantom coin toss landing on the backend's result. */
export async function renderCoinflip(round: Round<'/casino/coinflip'>): Promise<Buffer> {
  const assets = await loadAssets();
  const { choice, result } = round.outcome;
  const halfTurns = result === START ? 14 : 15;
  const won = choice === result;

  return renderGif({
    width: WIDTH,
    height: HEIGHT,
    draw: (ctx, time) => {
      const angle = Math.PI * halfTurns * easeOut(time / FLIP_SECONDS);
      const side: Side = Math.round(angle / Math.PI) % 2 === 0 ? START : START === 'vandal' ? 'phantom' : 'vandal';
      const lift = Math.sin(Math.PI * Math.min(time / FLIP_SECONDS, 1)) * 36;
      const landed = time >= FLIP_SECONDS;

      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = COLORS.panel;
      ctx.beginPath();
      ctx.ellipse(COIN.x, COIN.y + COIN.radius + 14, COIN.radius * (1 - lift / 90), 8, 0, 0, 2 * Math.PI);
      ctx.fill();
      drawCoin(ctx, assets, { side, angle, lift });

      const verdict = won ? 'ПОБЕДА' : 'МИМО';
      const caption = landed ? `${FACES[result].label} · ${verdict}` : `СТАВКА НА ${FACES[choice].label}`;
      centeredText(ctx, caption, {
        x: WIDTH / 2,
        y: HEIGHT - 26,
        size: 20,
        color: landed ? (won ? COLORS.green : COLORS.red) : COLORS.muted,
      });
    },
  });
}
