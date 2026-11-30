import { loadAssets } from '~/features/casino/assets';
import { easeOut, renderGif } from '~/features/casino/gif';
import { centeredText, COLORS, drawFitted, font, formatMultiplier, wheelRank } from '~/features/casino/theme';

import type { SKRSContext2D } from '@napi-rs/canvas';
import type { Round } from '~/api/casino';
import type { Assets } from '~/features/casino/assets';

const WIDTH = 320;
const HEIGHT = 330;
const WHEEL = { x: 160, y: 176, radius: 142 } as const;
const HUB = 36;
const SPIN_SECONDS = 4.4;
const TURNS = 5;
/** The pointer sits at the top of the wheel */
const POINTER_ANGLE = -Math.PI / 2;

interface WheelFrame {
  readonly segments: readonly number[];
  readonly rotation: number;
  /** Segment to outline in gold, once the wheel has landed */
  readonly highlight: number | null;
}

/** Segment fill: dark for nothing, panel shades for small wins, red for the jackpot. */
function segmentColor(multiplier: number, index: number): string {
  if (multiplier >= 5) return COLORS.red;
  if (multiplier === 0) return '#151d26';
  return index % 2 === 0 ? COLORS.panel : '#2a3542';
}

/** Draws every segment with its rank icon and multiplier, rotated by `rotation`. */
function drawWheel(ctx: SKRSContext2D, assets: Assets, frame: WheelFrame): void {
  const arc = (2 * Math.PI) / frame.segments.length;

  frame.segments.forEach((multiplier, index) => {
    const start = frame.rotation + index * arc;
    ctx.beginPath();
    ctx.moveTo(WHEEL.x, WHEEL.y);
    ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius, start, start + arc);
    ctx.closePath();
    ctx.fillStyle = segmentColor(multiplier, index);
    ctx.fill();
    ctx.lineWidth = frame.highlight === index ? 4 : 1;
    ctx.strokeStyle = frame.highlight === index ? COLORS.gold : COLORS.line;
    ctx.stroke();

    ctx.save();
    ctx.translate(WHEEL.x, WHEEL.y);
    ctx.rotate(start + arc / 2);
    drawFitted(ctx, assets[wheelRank(multiplier)], { x: WHEEL.radius - 26, y: 0, size: 30 });
    ctx.font = font(13);
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatMultiplier(multiplier), WHEEL.radius - 70, 0);
    ctx.restore();
  });
}

/** Index of the segment under the pointer at a rotation. */
function segmentAtPointer(count: number, rotation: number): number {
  const arc = (2 * Math.PI) / count;
  const angle = (((POINTER_ANGLE - rotation) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return Math.floor(angle / arc) % count;
}

/** A wheel of fortune with rank-painted segments landing on the backend's segment. */
export async function renderWheel(round: Round<'/casino/wheel'>): Promise<Buffer> {
  const assets = await loadAssets();
  const { segment, segments } = round.outcome;
  const arc = (2 * Math.PI) / segments.length;
  const landing = POINTER_ANGLE - (segment + 0.5) * arc - TURNS * 2 * Math.PI;

  return renderGif({
    width: WIDTH,
    height: HEIGHT,
    draw: (ctx, time) => {
      const rotation = landing * easeOut(time / SPIN_SECONDS);
      const landed = time >= SPIN_SECONDS;
      const current = segments[segmentAtPointer(segments.length, rotation)];

      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      drawWheel(ctx, assets, { segments, rotation, highlight: landed ? segment : null });

      ctx.beginPath();
      ctx.arc(WHEEL.x, WHEEL.y, HUB, 0, 2 * Math.PI);
      ctx.fillStyle = COLORS.background;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.red;
      ctx.stroke();
      const hubColor = landed ? (current >= 1 ? COLORS.green : COLORS.red) : COLORS.white;
      centeredText(ctx, formatMultiplier(current), { x: WHEEL.x, y: WHEEL.y, size: 18, color: hubColor });

      ctx.beginPath();
      ctx.moveTo(WHEEL.x - 14, WHEEL.y - WHEEL.radius - 16);
      ctx.lineTo(WHEEL.x + 14, WHEEL.y - WHEEL.radius - 16);
      ctx.lineTo(WHEEL.x, WHEEL.y - WHEEL.radius + 10);
      ctx.closePath();
      ctx.fillStyle = COLORS.red;
      ctx.fill();
    },
  });
}
