// Downloads the casino assets: Valorant icons from the community API (valorant-api.com) and the Russo One font (OFL).
// Run with `bun run assets` from apps/discord; the files are committed, so the bot never needs the network to render.
const API = 'https://valorant-api.com/v1';
const OUT = 'assets';

/** Rank -> tier number of its first division in the latest competitive season. */
const RANK_TIERS: Readonly<Record<string, number>> = {
  iron: 3,
  bronze: 6,
  silver: 9,
  gold: 12,
  platinum: 15,
  diamond: 18,
  ascendant: 21,
  immortal: 24,
  radiant: 27,
};

const WEAPONS = ['vandal', 'phantom'];

const FONT = 'https://github.com/google/fonts/raw/main/ofl/russoone';

interface ApiList<T> {
  readonly data: readonly T[];
}

/** GETs a valorant-api.com endpoint. */
async function api<T>(path: string): Promise<readonly T[]> {
  const response = await fetch(`${API}${path}`);
  return ((await response.json()) as ApiList<T>).data;
}

/** Rank icons, keyed by rank name. */
async function rankIcons(): Promise<[string, string][]> {
  const seasons = await api<{ tiers: { tier: number; largeIcon: string | null }[] }>('/competitivetiers');
  const tiers = seasons.at(-1)?.tiers ?? [];
  return Object.entries(RANK_TIERS).map(([rank, tier]) => [rank, tiers.find(entry => entry.tier === tier)?.largeIcon ?? '']);
}

/** Agent role icons, keyed by lowercase role name. */
async function roleIcons(): Promise<[string, string][]> {
  const agents = await api<{ role: { displayName: string; displayIcon: string } | null }>('/agents?isPlayableCharacter=true');
  const roles = new Map(
    agents.flatMap(agent => (agent.role ? [[agent.role.displayName.toLowerCase(), agent.role.displayIcon] as const] : []))
  );
  return [...roles];
}

/** Weapon icons for the coin faces, keyed by lowercase weapon name. */
async function weaponIcons(): Promise<[string, string][]> {
  const weapons = await api<{ displayName: string; displayIcon: string }>('/weapons');
  return weapons
    .filter(weapon => WEAPONS.includes(weapon.displayName.toLowerCase()))
    .map(weapon => [weapon.displayName.toLowerCase(), weapon.displayIcon]);
}

/** Downloads one file, failing loudly on a missing asset. */
async function download(url: string, path: string): Promise<void> {
  const response = await fetch(url);
  if (!url || !response.ok) throw new Error(`Cannot download ${path} from ${url || '(no url)'}`);
  await Bun.write(path, response);
}

const icons = (await Promise.all([rankIcons(), roleIcons(), weaponIcons()])).flat();

await Promise.all([
  ...icons.map(([key, url]) => download(url, `${OUT}/valorant/${key}.png`)),
  download(`${FONT}/RussoOne-Regular.ttf`, `${OUT}/fonts/RussoOne-Regular.ttf`),
  download(`${FONT}/OFL.txt`, `${OUT}/fonts/OFL.txt`),
]);

console.log(`Downloaded ${icons.length} icons: ${icons.map(([key]) => key).join(', ')}`);
