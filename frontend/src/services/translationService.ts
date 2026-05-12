import { TranslationRequest, TranslationResponse, Translation } from '../types/storytelling';
import { api } from './api';

export class TranslationService {
  static async translateStory(request: TranslationRequest): Promise<TranslationResponse> {
    try {
      const response = await api.post('/storytelling/translate', {
        text: request.text,
        sourceLanguage: request.sourceLanguage,
        targetLanguages: request.targetLanguages
      });

      const result = response.data;

      const raw = result.data?.translations;
      if (!Array.isArray(raw)) {
        throw new Error('Unexpected translation response shape');
      }
      const translations: Translation[] = raw.map((t: any) => ({
        id: t.id,
        storyId: t.storyId,
        language: t.language,
        languageName: t.languageName,
        translatedText: t.translatedText,
        confidence: t.confidence,
        createdAt: new Date(t.createdAt)
      }));

      return { success: true, translations } as TranslationResponse;
    } catch (error: any) {
      const message =
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        error.message ||
        'Translation failed';
      console.error('Translation error:', message);
      return { success: false, translations: [], error: message };
    }
  }

  static async detectLanguage(text: string): Promise<string> {
    try {
      const response = await api.post('/storytelling/detect-language', { text });
      const result = response.data;
      if (!result.data?.language) throw new Error('Missing language in response');
      return result.data.language;
    } catch (error) {
      console.error('Language detection error:', error);
      throw error;
    }
  }

  static async getTranslationQuota(): Promise<{ used: number; limit: number }> {
    try {
      const response = await api.get('/storytelling/utils/translation-quota');
      const result = response.data;
      if (!result.data) throw new Error('Missing quota in response');
      return result.data;
    } catch (error) {
      console.error('Error getting translation quota:', error);
      throw error;
    }
  }

  static async saveTranslations(storyId: string, translations: Translation[]): Promise<void> {
    try {
      await api.post(`/storytelling/${storyId}/translations`, { translations });
    } catch (error) {
      console.error('Error saving translations:', error);
      throw error;
    }
  }

  static validateText(text: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!text || text.trim().length === 0) errors.push('Text cannot be empty');
    if (text.length > 10000) errors.push('Text is too long (maximum 10,000 characters)');
    if (text.length < 10) errors.push('Text is too short (minimum 10 characters)');
    return { isValid: errors.length === 0, errors };
  }
}