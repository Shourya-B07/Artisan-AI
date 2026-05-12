import { Request, Response } from 'express';
import { SpeechToTextService } from '../services/speechToTextService';
import { TranslationService } from '../services/translationService';
import { Story } from '../models/Story';
import { logger } from '../utils/logger';
import mongoose from 'mongoose';
import { requireContext } from '../config/context';

// -----------------------------------------------------------------------
// Helper: resolve services from request context
// -----------------------------------------------------------------------
function getServicesForRequest(req: Request): {
  speechService: SpeechToTextService;
  translationService: TranslationService;
} {
  // req.context is attached by requireContextMiddleware.
  const ctx = req.context ?? requireContext(req.headers['x-context-id'] as string | undefined);

  return {
    speechService: new SpeechToTextService(ctx),
    translationService: new TranslationService(ctx),
  };
}

// -----------------------------------------------------------------------
// Standalone translateText handler (used by /storytelling/translate-text)
// -----------------------------------------------------------------------
export const translateText = async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, targetLanguage, sourceLanguage } = req.body;

    if (!text || !targetLanguage) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'text and targetLanguage are required' },
      });
      return;
    }

    const { translationService } = getServicesForRequest(req);
    const result = await translationService.translateText(text, targetLanguage, sourceLanguage);

    res.json({
      success: true,
      data: {
        originalText: text,
        translatedText: result.translatedText,
        sourceLanguage: result.detectedSourceLanguage ?? sourceLanguage ?? 'auto',
        targetLanguage,
        languageName: result.languageName,
        confidence: result.confidence,
      },
    });
  } catch (error: any) {
    logger.error('translateText error:', error);
    res.status(error.statusCode ?? 500).json({
      success: false,
      error: {
        code: error.code ?? 'TRANSLATION_FAILED',
        message: error.message ?? 'Translation failed',
      },
    });
  }
};

// -----------------------------------------------------------------------
// Main controller
// -----------------------------------------------------------------------
export const storytellingController = {

  // ---- Speech-to-text --------------------------------------------------
  async speechToText(req: Request, res: Response): Promise<void> {
    try {
      const { language } = req.body;
      const audioFile = req.file;

      logger.info(
        `Speech-to-text: user=${req.user?.id}, lang=${language}, ` +
        `file=${audioFile ? audioFile.size + ' bytes' : 'MISSING'}`
      );

      if (!audioFile) {
        res.status(400).json({
          success: false,
          error: { code: 'MISSING_AUDIO', message: 'Audio file is required' },
        });
        return;
      }

      const { speechService } = getServicesForRequest(req);
      if (!language && !req.context?.defaultLanguage) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_LANGUAGE',
            message:
              'Missing language. Provide body.language or set CONTEXT_<ID>_DEFAULT_LANGUAGE for this context.',
          },
        });
        return;
      }

      const valid = await speechService.validateAudioFormat(audioFile.buffer);
      if (!valid) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_AUDIO', message: 'Invalid audio format or file too large/small' },
        });
        return;
      }

      const result = await speechService.convertSpeechToText(
        audioFile.buffer,
        language ?? req.context?.defaultLanguage
      );

      res.json({ success: true, data: result });
    } catch (error: any) {
      logger.error('speechToText error:', error);
      res.status(error.statusCode ?? 500).json({
        success: false,
        error: {
          code: error.code ?? 'STT_FAILED',
          message: error.message ?? 'Speech processing failed',
        },
      });
    }
  },

  // ---- Translate story (batch) -----------------------------------------
  async translateStory(req: Request, res: Response): Promise<void> {
    try {
      const { text, sourceLanguage, targetLanguages } = req.body;

      if (!text || !Array.isArray(targetLanguages) || targetLanguages.length === 0) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'text and targetLanguages[] are required' },
        });
        return;
      }

      const { translationService } = getServicesForRequest(req);
      const effectiveSourceLanguage = sourceLanguage ?? req.context?.defaultLanguage;
      if (!effectiveSourceLanguage) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_SOURCE_LANGUAGE',
            message:
              'Missing sourceLanguage. Provide body.sourceLanguage or set CONTEXT_<ID>_DEFAULT_LANGUAGE for this context.',
          },
        });
        return;
      }

      const validation = await translationService.validateTextForTranslation(text);
      if (!validation.valid) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: validation.errors.join(', ') },
        });
        return;
      }

      logger.info(`translateStory: user=${req.user?.id}, langs=${targetLanguages.join(',')}`);

      const translations = await translationService.batchTranslate({
        text,
        sourceLanguage: effectiveSourceLanguage,
        targetLanguages,
      });

      res.json({
        success: true,
        data: {
          translations: translations.map((t) => ({
            id: new mongoose.Types.ObjectId().toString(),
            storyId: '',
            language: t.language,
            languageName: t.languageName,
            translatedText: t.translatedText,
            confidence: t.confidence,
            createdAt: new Date(),
          })),
        },
      });
    } catch (error: any) {
      logger.error('translateStory error:', error);
      res.status(error.statusCode ?? 500).json({
        success: false,
        error: {
          code: error.code ?? 'TRANSLATION_FAILED',
          message: error.message ?? 'Translation failed',
        },
        translations: [],
      });
    }
  },

  // ---- Detect language -------------------------------------------------
  async detectLanguage(req: Request, res: Response): Promise<void> {
    try {
      const { text } = req.body;
      if (!text) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'text is required' },
        });
        return;
      }

      const { translationService } = getServicesForRequest(req);
      const language = await translationService.detectLanguage(text);

      res.json({ success: true, data: { language } });
    } catch (error: any) {
      logger.error('detectLanguage error:', error);
      res.status(error.statusCode ?? 500).json({
        success: false,
        error: {
          code: error.code ?? 'DETECTION_FAILED',
          message: error.message ?? 'Language detection failed',
        },
      });
    }
  },

  // ---- Save story ------------------------------------------------------
  async saveStory(req: Request, res: Response): Promise<void> {
    try {
      const {
        title,
        originalText,
        originalLanguage,
        translations = [],
        inputType,
        tags = [],
        isPublic = false,
        audioUrl,
      } = req.body;

      if (!title || !originalText) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'title and originalText are required' },
        });
        return;
      }
      const effectiveOriginalLanguage = originalLanguage ?? req.context?.defaultLanguage;
      if (!effectiveOriginalLanguage) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_ORIGINAL_LANGUAGE',
            message:
              'Missing originalLanguage. Provide body.originalLanguage or set CONTEXT_<ID>_DEFAULT_LANGUAGE for this context.',
          },
        });
        return;
      }

      const story = new Story({
        userId: req.user?.id,
        title,
        originalText,
        originalLanguage: effectiveOriginalLanguage,
        translations: translations.map((t: any) => ({
          id: new mongoose.Types.ObjectId().toString(),
          language: t.language,
          languageName: t.languageName,
          translatedText: t.translatedText,
          confidence: t.confidence,
          createdAt: new Date(),
        })),
        inputType: inputType ?? 'text',
        tags,
        isPublic,
        audioUrl,
      });

      await story.save();
      logger.info(`Story saved: user=${req.user?.id}, id=${story._id}`);

      res.status(201).json({ success: true, data: story });
    } catch (error: any) {
      logger.error('saveStory error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'SAVE_FAILED', message: error.message ?? 'Failed to save story' },
      });
    }
  },

  // ---- Get user stories -----------------------------------------------
  async getUserStories(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;
      const userId = req.user?.id;

      const [stories, total] = await Promise.all([
        Story.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Story.countDocuments({ userId }),
      ]);

      res.json({
        success: true,
        data: {
          stories,
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        },
      });
    } catch (error: any) {
      logger.error('getUserStories error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'FETCH_FAILED', message: 'Failed to fetch user stories' },
      });
    }
  },

  // ---- Get public stories ---------------------------------------------
  async getPublicStories(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
      const skip = (page - 1) * limit;
      const { language, tags } = req.query;

      const query: any = { isPublic: true };
      if (language) {
        query.$or = [
          { originalLanguage: language },
          { 'translations.language': language },
        ];
      }
      if (tags) {
        const tagArray = Array.isArray(tags) ? tags : [tags];
        query.tags = { $in: tagArray };
      }

      const [stories, total] = await Promise.all([
        Story.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Story.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: {
          stories,
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        },
      });
    } catch (error: any) {
      logger.error('getPublicStories error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'FETCH_FAILED', message: 'Failed to fetch public stories' },
      });
    }
  },

  // ---- Get single story -----------------------------------------------
  async getStory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const story = await Story.findById(id);
      if (!story) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Story not found' },
        });
        return;
      }

      if (!story.isPublic && story.userId.toString() !== userId) {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Access denied' },
        });
        return;
      }

      if (story.isPublic && story.userId.toString() !== userId) {
        Story.findByIdAndUpdate(id, { $inc: { 'engagement.views': 1 } }).exec();
      }

      res.json({ success: true, data: story });
    } catch (error: any) {
      logger.error('getStory error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'FETCH_FAILED', message: 'Failed to fetch story' },
      });
    }
  },

  // ---- Update story ---------------------------------------------------
  async updateStory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const story = await Story.findById(id);
      if (!story) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Story not found' },
        });
        return;
      }

      if (story.userId.toString() !== userId) {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Access denied' },
        });
        return;
      }

      const allowed = ['title', 'originalText', 'tags', 'isPublic', 'translations'];
      const updateData: any = {};
      for (const field of allowed) {
        if (req.body[field] !== undefined) updateData[field] = req.body[field];
      }

      const updated = await Story.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      logger.info(`Story updated: user=${userId}, id=${id}`);
      res.json({ success: true, data: updated });
    } catch (error: any) {
      logger.error('updateStory error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'UPDATE_FAILED', message: error.message ?? 'Failed to update story' },
      });
    }
  },

  // ---- Delete story ---------------------------------------------------
  async deleteStory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const story = await Story.findById(id);
      if (!story) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Story not found' },
        });
        return;
      }

      if (story.userId.toString() !== userId) {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Access denied' },
        });
        return;
      }

      await Story.findByIdAndDelete(id);
      logger.info(`Story deleted: user=${userId}, id=${id}`);

      res.json({ success: true, message: 'Story deleted successfully' });
    } catch (error: any) {
      logger.error('deleteStory error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'DELETE_FAILED', message: 'Failed to delete story' },
      });
    }
  },

  // ---- Save translation -----------------------------------------------
  async saveTranslation(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { translations } = req.body;
      const userId = req.user?.id;

      const story = await Story.findById(id);
      if (!story) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Story not found' },
        });
        return;
      }

      if (story.userId.toString() !== userId) {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Access denied' },
        });
        return;
      }

      if (!Array.isArray(translations)) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'translations must be an array' },
        });
        return;
      }

      const updated = await Story.findByIdAndUpdate(
        id,
        { $push: { translations: { $each: translations } } },
        { new: true, runValidators: true }
      );

      res.json({ success: true, data: updated });
    } catch (error: any) {
      logger.error('saveTranslation error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'SAVE_FAILED', message: 'Failed to save translation' },
      });
    }
  },

  // ---- Supported languages --------------------------------------------
  async getSupportedLanguages(req: Request, res: Response): Promise<void> {
    try {
      const { translationService } = getServicesForRequest(req);
      const languages = await translationService.getSupportedLanguages();
      res.json({ success: true, data: languages });
    } catch (error: any) {
      logger.error('getSupportedLanguages error:', error);
      res.status(error.statusCode ?? 500).json({
        success: false,
        error: {
          code: error.code ?? 'FETCH_FAILED',
          message: error.message ?? 'Failed to fetch languages',
        },
      });
    }
  },

  // ---- Translation quota ----------------------------------------------
  async getTranslationQuota(req: Request, res: Response): Promise<void> {
    try {
      const { translationService } = getServicesForRequest(req);
      const quota = await translationService.getTranslationQuota();
      res.json({ success: true, data: quota });
    } catch (error: any) {
      logger.error('getTranslationQuota error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'FETCH_FAILED', message: 'Failed to fetch quota' },
      });
    }
  },

  // ---- Search stories -------------------------------------------------
  async searchStories(req: Request, res: Response): Promise<void> {
    try {
      const { q, languages, tags, page: rawPage = 1, limit: rawLimit = 10 } = req.query;

      if (!q || typeof q !== 'string') {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Search query q is required' },
        });
        return;
      }

      const page = Math.max(1, Number(rawPage));
      const limit = Math.min(50, Math.max(1, Number(rawLimit)));
      const skip = (page - 1) * limit;
      const searchRegex = new RegExp(q, 'i');

      let query: any = {
        isPublic: true,
        $or: [
          { title: searchRegex },
          { originalText: searchRegex },
          { tags: { $in: [searchRegex] } },
        ],
      };

      if (languages) {
        const langArray = Array.isArray(languages) ? languages : [languages];
        query = {
          ...query,
          $and: [
            { $or: query.$or },
            { $or: [{ originalLanguage: { $in: langArray } }, { 'translations.language': { $in: langArray } }] },
          ],
        };
        delete query.$or;
      }

      if (tags) {
        const tagArray = Array.isArray(tags) ? tags : [tags];
        query.tags = { $in: tagArray };
      }

      const [stories, total] = await Promise.all([
        Story.find(query)
          .sort({ 'engagement.views': -1, 'engagement.likes': -1, createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Story.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: {
          stories,
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
          searchQuery: q,
        },
      });
    } catch (error: any) {
      logger.error('searchStories error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'SEARCH_FAILED', message: 'Search failed' },
      });
    }
  },
};