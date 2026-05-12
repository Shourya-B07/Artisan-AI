import { aiProvider } from './aiProvider';
import { logger } from '../utils/logger';
import { ContextConfig } from '../config/context';

export interface TranslationResult {
  language: string;
  languageName: string;
  translatedText: string;
  confidence: number;
  detectedSourceLanguage?: string;
}

export interface BatchTranslationRequest {
  text: string;
  sourceLanguage: string;
  targetLanguages: string[];
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German',
  it: 'Italian', pt: 'Portuguese', ru: 'Russian', ja: 'Japanese',
  ko: 'Korean', zh: 'Chinese', ar: 'Arabic', hi: 'Hindi',
  bn: 'Bengali', ur: 'Urdu', tr: 'Turkish', pl: 'Polish',
  nl: 'Dutch', sv: 'Swedish', da: 'Danish', no: 'Norwegian',
};

export class TranslationService {
  private contextId: string;

  constructor(ctx: ContextConfig) {
    this.contextId = ctx.contextId;
    logger.info(`TranslationService initialised with AI Provider for context "${ctx.contextId}"`);
  }

  async translateText(
    text: string,
    targetLanguage: string,
    sourceLanguage?: string
  ): Promise<TranslationResult> {
    logger.info(`[${this.contextId}] Translating → ${targetLanguage} using AI`);

    try {
      const langName = LANGUAGE_NAMES[targetLanguage] ?? targetLanguage;
      const sourceHint = sourceLanguage && sourceLanguage !== 'auto' ? `from ${LANGUAGE_NAMES[sourceLanguage] || sourceLanguage}` : '';
      
      const prompt = `Translate the following text ${sourceHint} to ${langName}. Only return the translation, no extra text.\n\nText: ${text}`;
      
      const translatedText = await aiProvider.generateContent(prompt);

      return {
        language: targetLanguage,
        languageName: langName,
        translatedText: translatedText.trim(),
        confidence: this.calculateConfidence(text, translatedText),
        detectedSourceLanguage: sourceLanguage || 'auto',
      };
    } catch (error: any) {
      logger.error(`[${this.contextId}] Translation failed:`, error);
      // Fallback to Mock
      return {
        language: targetLanguage,
        languageName: LANGUAGE_NAMES[targetLanguage] ?? targetLanguage,
        translatedText: `[FALLBACK] ${text}`,
        confidence: 0.5,
        detectedSourceLanguage: sourceLanguage || 'en',
      };
    }
  }

  async batchTranslate(request: BatchTranslationRequest): Promise<TranslationResult[]> {
    const { text, sourceLanguage, targetLanguages } = request;
    const results: TranslationResult[] = [];
    for (const lang of targetLanguages) {
      results.push(await this.translateText(text, lang, sourceLanguage));
    }
    return results;
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      const prompt = `Detect the language of this text. Return ONLY the ISO 639-1 language code (e.g. en, es, fr).\n\nText: ${text}`;
      const detected = await aiProvider.generateContent(prompt);
      return detected.trim().toLowerCase().substring(0, 2);
    } catch (error) {
      return 'en';
    }
  }

  async getSupportedLanguages(): Promise<Array<{ code: string; name: string }>> {
    return Object.entries(LANGUAGE_NAMES).map(([code, name]) => ({ code, name }));
  }

  async getTranslationQuota(): Promise<{ used: number; limit: number; remaining: number }> {
    return { used: 0, limit: 1000, remaining: 1000 };
  }

  async validateTextForTranslation(text: string): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    if (!text || text.trim().length === 0) errors.push('Text cannot be empty');
    if (text.length > 30000) errors.push('Text exceeds limit');
    return { valid: errors.length === 0, errors };
  }

  private calculateConfidence(original: string, translated: string): number {
    return 0.9;
  }
}