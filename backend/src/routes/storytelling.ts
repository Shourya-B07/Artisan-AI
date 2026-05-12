import express from 'express';
import multer from 'multer';
import { storytellingController, translateText } from '../controllers/storytellingController';
import { authMiddleware } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { rateLimiters } from '../middleware/rateLimiter';
import { requireContextMiddleware, attachContextMiddleware } from '../middleware/context';
import { body, param, query } from 'express-validator';

const router = express.Router();

// Configure multer for audio file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['audio/webm', 'audio/wav', 'audio/mp3', 'audio/ogg', 'audio/m4a'];
    if (allowedTypes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid audio format. Supported: webm, wav, mp3, ogg, m4a'));
  },
});

// ---------------------------------------------------------------------------
// Validation chains
// ---------------------------------------------------------------------------
const speechToTextValidation = [
  body('language').optional().isString().isLength({ min: 2, max: 5 }),
];

const translateValidation = [
  body('text').notEmpty().isLength({ min: 3, max: 30000 }).withMessage('Text: 3–30 000 chars'),
  body('sourceLanguage').optional().isString().isLength({ min: 2, max: 5 }),
  body('targetLanguages').isArray({ min: 1 }).withMessage('≥ 1 target language required'),
  body('targetLanguages.*').isString().isLength({ min: 2, max: 5 }),
];

const simpleTranslateValidation = [
  body('text').notEmpty().isLength({ min: 1, max: 10000 }).withMessage('Text: 1–10 000 chars'),
  body('targetLanguage').notEmpty().isString().isLength({ min: 2, max: 5 }).withMessage('targetLanguage required'),
];

const saveStoryValidation = [
  body('title').notEmpty().isLength({ min: 1, max: 200 }),
  body('originalText').notEmpty().isLength({ min: 10, max: 10000 }),
  body('originalLanguage').optional().isString().isLength({ min: 2, max: 5 }),
  body('inputType').isIn(['voice', 'text']),
  body('tags').optional().isArray(),
  body('tags.*').optional().isString().isLength({ max: 50 }),
  body('isPublic').optional().isBoolean(),
  body('audioUrl').optional().isURL({ protocols: ['https'] }),
];

const updateStoryValidation = [
  param('id').isMongoId().withMessage('Invalid story ID'),
  body('title').optional().isLength({ min: 1, max: 200 }),
  body('originalText').optional().isLength({ min: 10, max: 10000 }),
  body('tags').optional().isArray(),
  body('tags.*').optional().isString().isLength({ max: 50 }),
  body('isPublic').optional().isBoolean(),
];

// ---------------------------------------------------------------------------
// All routes require authentication
// ---------------------------------------------------------------------------
router.use(authMiddleware);

// ---------------------------------------------------------------------------
// Provider routes — require valid context (X-Context-Id header)
// ---------------------------------------------------------------------------
router.post(
  '/speech-to-text',
  requireContextMiddleware,
  rateLimiters.speechToText,
  upload.single('audio'),
  speechToTextValidation,
  validateRequest,
  storytellingController.speechToText
);

router.post(
  '/translate-text',
  requireContextMiddleware,
  rateLimiters.translation,
  simpleTranslateValidation,
  validateRequest,
  translateText
);

router.post(
  '/translate',
  requireContextMiddleware,
  rateLimiters.translation,
  translateValidation,
  validateRequest,
  storytellingController.translateStory
);

router.post(
  '/detect-language',
  requireContextMiddleware,
  rateLimiters.languageDetection,
  [body('text').notEmpty().isLength({ min: 3, max: 1000 })],
  validateRequest,
  storytellingController.detectLanguage
);

// ---------------------------------------------------------------------------
// CRUD routes — context is optional (attached if present)
// ---------------------------------------------------------------------------
router.post(
  '/',
  attachContextMiddleware,
  rateLimiters.storySave,
  saveStoryValidation,
  validateRequest,
  storytellingController.saveStory
);

router.get(
  '/my-stories',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('includePrivate').optional().isBoolean(),
  ],
  validateRequest,
  storytellingController.getUserStories
);

router.get(
  '/public',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('language').optional().isString().isLength({ min: 2, max: 5 }),
  ],
  validateRequest,
  storytellingController.getPublicStories
);

router.get(
  '/search',
  [
    query('q').notEmpty().isLength({ min: 1, max: 200 }).withMessage('Search query is required'),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
  ],
  validateRequest,
  storytellingController.searchStories
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid story ID')],
  validateRequest,
  storytellingController.getStory
);

router.put(
  '/:id',
  rateLimiters.storyUpdate,
  updateStoryValidation,
  validateRequest,
  storytellingController.updateStory
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid story ID')],
  validateRequest,
  storytellingController.deleteStory
);

// Translation management (per story)
router.post(
  '/:id/translations',
  rateLimiters.translationSave,
  [
    param('id').isMongoId().withMessage('Invalid story ID'),
    body('translations').isArray({ min: 1 }),
    body('translations.*.language').isString().isLength({ min: 2, max: 5 }),
    body('translations.*.languageName').isString().isLength({ min: 2, max: 100 }),
    body('translations.*.translatedText').isString().isLength({ min: 1, max: 30000 }),
    body('translations.*.confidence').isFloat({ min: 0, max: 1 }),
  ],
  validateRequest,
  storytellingController.saveTranslation
);

// Utility endpoints
router.get(
  '/utils/supported-languages',
  attachContextMiddleware,
  storytellingController.getSupportedLanguages
);

router.get(
  '/utils/translation-quota',
  attachContextMiddleware,
  storytellingController.getTranslationQuota
);

// ---------------------------------------------------------------------------
// Router-level error handler (multer errors)
// ---------------------------------------------------------------------------
router.use((error: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: { code: 'FILE_TOO_LARGE', message: 'Audio file max 50 MB.' },
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: { code: 'TOO_MANY_FILES', message: 'Only 1 audio file allowed.' },
      });
    }
  }
  if (error?.message?.includes('Invalid audio format')) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_FORMAT', message: error.message },
    });
  }
  next(error);
});

export default router;