import Groq from 'groq-sdk';
import { logger } from '../utils/logger';

export class GroqService {
  private groq: Groq | null;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;
    if (apiKey) {
      this.groq = new Groq({ apiKey });
      logger.info('GroqService initialised');
    } else {
      this.groq = null;
      logger.warn('GROQ_API_KEY is not set. GroqService will be unavailable.');
    }
  }

  async generateContent(prompt: string, model: string = 'llama-3.3-70b-versatile'): Promise<string> {
    if (!this.groq) throw new Error('Groq client not initialised');

    try {
      const completion = await this.groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model,
      });

      return completion.choices[0]?.message?.content || '';
    } catch (error) {
      logger.error('Groq generation failed:', error);
      throw error;
    }
  }
}
