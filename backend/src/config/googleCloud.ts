/**
 * backend/src/config/googleCloud.ts
 *
 * Shared constants and health-check utilities for Google Cloud services.
 * Actual client construction is handled by the Context system
 * (see config/context.ts → services use googleClientOptions()).
 */
import { logger } from '../utils/logger';

// Supported speech recognition languages
export const SUPPORTED_SPEECH_LANGUAGES = [
  'en-US', 'es-ES', 'fr-FR', 'de-DE', 'it-IT', 'pt-PT', 'ru-RU',
  'ja-JP', 'ko-KR', 'zh-CN', 'ar-SA', 'hi-IN', 'bn-IN', 'ur-PK',
  'tr-TR', 'pl-PL', 'nl-NL', 'sv-SE', 'da-DK', 'no-NO',
];

// Audio encoding presets
export const AUDIO_ENCODING_CONFIG = {
  WEBM_OPUS: { encoding: 'WEBM_OPUS' as const, sampleRateHertz: 48000, audioChannelCount: 1 },
  LINEAR16: { encoding: 'LINEAR16' as const, sampleRateHertz: 16000, audioChannelCount: 1 },
  MP3: { encoding: 'MP3' as const, sampleRateHertz: 44100, audioChannelCount: 1 },
};

/**
 * Quick check: is Google Cloud minimally configured in env?
 * (Does NOT attempt a live API call.)
 */
export function isGoogleCloudConfigured(): boolean {
  return !!process.env.GOOGLE_CLOUD_PROJECT_ID;
}