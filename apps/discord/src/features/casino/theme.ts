import { FONT_FAMILY, RANKS } from '~/features/casino/assets';

import type { Image, SKRSContext2D } from '@napi-rs/canvas';
import type { AssetKey } from '~/features/casino/assets';

// Valorant UI palette
export const COLORS = {
  background: '#0f1923',
  panel: '#1f2731',
  line: '#364150',
  red: '#ff4655',
  white: '#ece8e1',
  muted: '#8b978f',
  green: '#3ee6a8',
  gold: '#f0c75e',
} as const;

/** Wheel multiplier from which each rank icon paints a segment, ascending: Iron for nothing, Radiant for the jackpot. */
const WHEEL_RANKS: readonly (readonly [number, AssetKey])[] = [
  [0, 'iron'],
  [0.5, 'bronze'],
  [1, 'silver'],
  [1.5, 'gold'],
  [1.8, 'platinum'],
  [2, 'diamond'],
  [3, 'ascendant'],
  [4, 'immortal'],
  [5, 'radiant'],
];

/** Rank icon of a wheel segment by its multiplier. */
export function wheelRank(multiplier: number): AssetKey {
  return WHEEL_RANKS.filter(([from]) => multiplier >= from).at(-1)?.[1] ?? 'iron';
}

/** Rank reached on the crash ladder: one rank per step of the multiplier, Radiant from 34x. */
export function crashRank(multiplier: number): AssetKey {
  const steps = [1, 1.5, 2, 3, 5, 8, 13, 21, 34];
  return RANKS[steps.filter(step => multiplier >= step).length - 1] ?? 'iron';
}

/** Canvas font string in the Valorant-like display face. */
export function font(size: number): string {
  return `${size}px "${FONT_FAMILY}"`;
}

/** Draws text centered on a point. */
export function centeredText(ctx: SKRSContext2D, text: string, position: { x: number; y: number; size: number; color: string }): void {
  ctx.font = font(position.size);
  ctx.fillStyle = position.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, position.x, position.y);
}

/** Draws an image scaled to fit a square box centered on a point, keeping its aspect ratio. */
export function drawFitted(ctx: SKRSContext2D, image: Image, box: { x: number; y: number; size: number }): void {
  const scale = box.size / Math.max(image.width, image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  ctx.drawImage(image, box.x - width / 2, box.y - height / 2, width, height);
}

/** Multiplier as shown on screen: "x2", "x1.5", "x12.34". */
export function formatMultiplier(multiplier: number): string {
  return `x${Number(multiplier.toFixed(2))}`;
}
