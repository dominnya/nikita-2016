import { GlobalFonts, loadImage } from '@napi-rs/canvas';

import type { Image } from '@napi-rs/canvas';

// Icons come from valorant-api.com via `bun run assets` (scripts/fetch-valorant-assets.ts) and live in apps/discord/assets
export const RANKS = ['iron', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'ascendant', 'immortal', 'radiant'] as const;
export const ROLES = ['duelist', 'controller', 'initiator', 'sentinel'] as const;
export const WEAPONS = ['vandal', 'phantom'] as const;

export type AssetKey = (typeof RANKS)[number] | (typeof ROLES)[number] | (typeof WEAPONS)[number];
export type Assets = Readonly<Record<AssetKey, Image>>;

export const FONT_FAMILY = 'Russo One';

const ASSET_DIR = 'assets';
const loaded = new Map<'assets', Promise<Assets>>();

/** Reads every icon from disk and registers the font. */
async function readAssets(): Promise<Assets> {
  GlobalFonts.registerFromPath(`${ASSET_DIR}/fonts/RussoOne-Regular.ttf`, FONT_FAMILY);

  const keys: readonly AssetKey[] = [...RANKS, ...ROLES, ...WEAPONS];
  const images = await Promise.all(
    keys.map(async key => [key, await loadImage(Buffer.from(await Bun.file(`${ASSET_DIR}/valorant/${key}.png`).arrayBuffer()))] as const)
  );

  return Object.fromEntries(images) as Assets;
}

/** Icons and font, loaded on first use and shared afterwards. */
export function loadAssets(): Promise<Assets> {
  const cached = loaded.get('assets');
  if (cached) return cached;

  const loading = readAssets();
  loaded.set('assets', loading);
  return loading;
}
