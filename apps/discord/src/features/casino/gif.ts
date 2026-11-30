import { createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';

import type { SKRSContext2D } from '@napi-rs/canvas';

export const FPS = 20;
export const SPIN_SECONDS = 5;
/** The result frame stays this long, so even clients that loop GIFs show the outcome for a minute */
export const FINAL_HOLD_MS = 60_000;

const FRAMES = FPS * SPIN_SECONDS;

export interface Animation {
  readonly width: number;
  readonly height: number;
  /** Draws the scene at `time` seconds (0 to SPIN_SECONDS); the scene at SPIN_SECONDS is the result */
  readonly draw: (ctx: SKRSContext2D, time: number) => void;
}

/**
 * Renders an animation into a GIF that plays once and then holds its final frame for a minute.
 * Frames are drawn on a Skia canvas; sharp (libvips + cgif + libimagequant) builds the palette and encodes
 * off the main thread, keeping only what changes between frames.
 */
export async function renderGif(animation: Animation): Promise<Buffer> {
  const { width, height } = animation;
  const ctx = createCanvas(width, height).getContext('2d');

  const frames = Array.from({ length: FRAMES + 1 }, (_, index) => {
    animation.draw(ctx, (index / FRAMES) * SPIN_SECONDS);
    return Buffer.from(ctx.getImageData(0, 0, width, height).data.buffer);
  });

  // All frames stacked into one tall image; pageHeight tells sharp where each frame starts
  return sharp(Buffer.concat(frames), { raw: { width, height: height * frames.length, channels: 4, pageHeight: height } })
    .gif({
      delay: frames.map((_, index) => (index === FRAMES ? FINAL_HOLD_MS : 1000 / FPS)),
      loop: 1,
      effort: 4,
      dither: 0.4,
      interFrameMaxError: 6,
    })
    .toBuffer();
}

/** Ease-out cubic: fast start, gentle landing. */
export function easeOut(progress: number): number {
  return 1 - (1 - Math.min(Math.max(progress, 0), 1)) ** 3;
}
