import { config } from '~/config';
import { startKeeper } from '~/keeper';

if (config.voiceChannelId) {
  startKeeper(config.voiceChannelId);
} else {
  console.log('VOICE_CHANNEL_ID is not set: keeper is idle.');
  // Stay alive: exiting would make `restart: unless-stopped` loop the container
  setInterval(() => undefined, 2 ** 31 - 1);
}
