/**
 * backend/src/routes/translate.ts
 *
 * Standalone POST /api/translate endpoint.
 * Requires X-Context-Id header (or contextId body field).
 * Delegates to the storytelling controller's translateText handler.
 */
import express from 'express';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import { requireContextMiddleware } from '../middleware/context';
import { translateText } from '../controllers/storytellingController';

const router = express.Router();

router.post(
  '/',
  requireContextMiddleware,
  [
    body('text')
      .notEmpty()
      .isLength({ min: 1, max: 10000 })
      .withMessage('text is required (1–10 000 chars)'),
    body('targetLanguage')
      .notEmpty()
      .isString()
      .isLength({ min: 2, max: 5 })
      .withMessage('targetLanguage is required (2–5 char code)'),
    body('sourceLanguage')
      .optional()
      .isString()
      .isLength({ min: 2, max: 5 }),
  ],
  validateRequest,
  translateText
);

export default router;
