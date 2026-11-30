import { bfetch } from '~/api/client';

import type { paths } from '~types';

export type NewCase = paths['/moderation/cases']['post']['requestBody']['content']['application/json'];
export type ModerationCase = paths['/moderation/cases']['post']['responses']['200']['content']['application/json']['case'];

/** Records an automod action; null when the backend is unavailable (the action itself already happened). */
export async function recordCase(input: NewCase): Promise<ModerationCase | null> {
  const response = await bfetch('/moderation/cases', { method: 'post', body: input }).catch(() => null);
  return response?.message === 'CASE_CREATED' ? response.case : null;
}
