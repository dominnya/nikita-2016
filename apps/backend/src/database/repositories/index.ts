import { casino } from '~/database/repositories/casino';
import { moderation } from '~/database/repositories/moderation';
import { profile } from '~/database/repositories/profile';
import { voice } from '~/database/repositories/voice';

export const repo = {
  casino,
  moderation,
  profile,
  voice,
};
