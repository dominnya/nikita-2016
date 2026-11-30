export enum GeneralMessage {
  HEALTHY = 'HEALTHY',
  UNHEALTHY = 'UNHEALTHY',
}

export enum ValidationMessage {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
}

export enum AuthMessage {
  MISSING_SERVICE_TOKEN = 'MISSING_SERVICE_TOKEN',
  INVALID_SERVICE_TOKEN = 'INVALID_SERVICE_TOKEN',
}

export enum ProfileMessage {
  PROFILE_FETCHED = 'PROFILE_FETCHED',
}

export enum VoiceMessage {
  VOICE_ACTIVITY_SYNCED = 'VOICE_ACTIVITY_SYNCED',
  VOICE_STATS_FETCHED = 'VOICE_STATS_FETCHED',
  LEADERBOARD_FETCHED = 'LEADERBOARD_FETCHED',
}

export enum ModerationMessage {
  CASE_CREATED = 'CASE_CREATED',
}

export enum CasinoMessage {
  WALLET_FETCHED = 'WALLET_FETCHED',
  ROUND_PLAYED = 'ROUND_PLAYED',
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
}

export type ApiResponseMessage =
  GeneralMessage | ValidationMessage | AuthMessage | ProfileMessage | VoiceMessage | ModerationMessage | CasinoMessage;
