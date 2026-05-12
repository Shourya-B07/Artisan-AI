import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { logger } from '../utils/logger';
import fs from 'fs';

export class AIProvider {
  private gemini: GoogleGenerativeAI | null = null;
  private groq: Groq | null = null;

  constructor() {
    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    if (geminiKey) {
      this.gemini = new GoogleGenerativeAI(geminiKey);
    }
    if (groqKey) {
      this.groq = new Groq({ apiKey: groqKey });
    }
  }

  async generateContent(prompt: string, options: { preferredProvider?: 'gemini' | 'groq' } = {}): Promise<string> {
    // Determine provider
    let provider = options.preferredProvider;
    if (!provider) {
      provider = this.groq ? 'groq' : (this.gemini ? 'gemini' : undefined);
    }

    if (provider === 'groq' && this.groq) {
      try {
        const completion = await this.groq.chat.completions.create({
          messages: [{ role: 'user', content: prompt }],
          model: 'llama-3.3-70b-versatile',
        });
        return completion.choices[0]?.message?.content || '';
      } catch (error) {
        logger.error('Groq failed, falling back to Gemini if available', error);
        if (!this.gemini) throw error;
        provider = 'gemini';
      }
    }

    if (provider === 'gemini' && this.gemini) {
      try {
        const model = this.gemini.getGenerativeModel({ model: "gemini-1.5-flash" }, { apiVersion: "v1" });
        const result = await model.generateContent(prompt);
        return result.response.text();
      } catch (error) {
        logger.error('Gemini failed', error);
        throw error;
      }
    }

    throw new Error('No AI provider available. Please set GEMINI_API_KEY or GROQ_API_KEY.');
  }

  async transcribe(filePath: string, language?: string): Promise<string> {
    if (!this.groq) throw new Error('Groq provider (Whisper) is not available. Please set GROQ_API_KEY.');
    
    try {
      const transcription = await this.groq.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: 'whisper-large-v3',
        language: language,
        response_format: 'text',
      });
      return transcription as any as string; 
    } catch (error) {
      logger.error('Groq transcription failed:', error);
      throw error;
    }
  }
}

export const aiProvider = new AIProvider();
