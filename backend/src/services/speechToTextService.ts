import { aiProvider } from './aiProvider';
import { logger } from '../utils/logger';
import { ContextConfig } from '../config/context';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

export interface SpeechToTextResult {
  text: string;
  confidence: number;
  language: string;
  alternatives?: Array<{ text: string; confidence: number }>;
}

const LANGUAGE_MAP: Record<string, string> = {
  en: 'en', es: 'es', fr: 'fr', de: 'de',
  it: 'it', pt: 'pt', ru: 'ru', ja: 'ja',
  ko: 'ko', zh: 'zh', ar: 'ar', hi: 'hi',
  bn: 'bn', ur: 'ur', tr: 'tr', pl: 'pl',
  nl: 'nl', sv: 'sv', da: 'da', no: 'no',
};

async function convertAudioToMp3(buffer: Buffer): Promise<{ path: string, mimeType: string }> {
  const tempDir = os.tmpdir();
  const inPath = path.join(tempDir, `in_${Date.now()}.webm`);
  const outPath = path.join(tempDir, `out_${Date.now()}.mp3`);
  
  await fs.writeFile(inPath, buffer);
  
  return new Promise((resolve, reject) => {
    ffmpeg(inPath)
      .outputOptions([
        '-ar 16000',
        '-ac 1',
        '-b:a 64k'
      ])
      .save(outPath)
      .on('end', async () => {
        await fs.unlink(inPath).catch(() => {});
        resolve({ path: outPath, mimeType: 'audio/mp3' });
      })
      .on('error', async (err) => {
        await fs.unlink(inPath).catch(() => {});
        reject(err);
      });
  });
}

export class SpeechToTextService {
  private contextId: string;

  constructor(ctx: ContextConfig) {
    this.contextId = ctx.contextId;
    logger.info(`SpeechToTextService initialised for context "${ctx.contextId}"`);
  }

  async convertSpeechToText(
    audioBuffer: Buffer,
    language?: string,
    options?: {
      model?: string;
    }
  ): Promise<SpeechToTextResult> {
    const languageCode = language && language !== 'auto' 
      ? (LANGUAGE_MAP[language] || language) 
      : undefined;
    
    logger.info(`[${this.contextId}] Speech-to-text using Whisper (Groq): language=${languageCode}`);

    try {
      const audioFile = await convertAudioToMp3(audioBuffer);
      
      const text = await aiProvider.transcribe(audioFile.path, languageCode);
      
      await fs.unlink(audioFile.path).catch(() => {});
      
      return {
        text: text.trim() || '[No speech detected]',
        confidence: 0.95,
        language: languageCode || 'auto'
      };
    } catch (err) {
      logger.error('Whisper speech recognition failed:', err);
      // Mock fallback if both fail
      return {
        text: "Speech recognition failed. Falling back to mock. Ensure GROQ_API_KEY is set.",
        confidence: 0.5,
        language: languageCode || 'en'
      };
    }
  }

  async validateAudioFormat(audioBuffer: Buffer): Promise<boolean> {
    return !!(audioBuffer && audioBuffer.length > 1000);
  }

  getSupportedLanguages(): string[] {
    return Object.keys(LANGUAGE_MAP);
  }
}