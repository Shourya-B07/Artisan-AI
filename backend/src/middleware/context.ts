/**
 * backend/src/middleware/context.ts
 *
 * Reads X-Context-Id from the request header (or contextId from body),
 * validates it against the registry, and attaches it to req.context.
 *
 * Routes that call external providers MUST use this middleware.
 * Auth routes and health check are exempt.
 */

import { Request, Response, NextFunction } from 'express';
import { requireContext, ContextConfig, getDefaultContextId } from '../config/context';

// Extend Express Request globally (merged with auth.ts declaration)
declare global {
  namespace Express {
    interface Request {
      context?: ContextConfig;
    }
  }
}

/**
 * Strict middleware: rejects requests without a valid context.
 * Use on routes that MUST have a context (translation, speech, etc.)
 */
export const requireContextMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const contextId =
      (req.headers['x-context-id'] as string | undefined) ||
      req.body?.contextId ||
      req.query?.contextId;

    const ctx = requireContext(contextId as string | undefined);
    req.context = ctx;
    next();
  } catch (err: any) {
    res.status(err.statusCode || 400).json({
      success: false,
      error: {
        code: err.code || 'INVALID_CONTEXT',
        message: err.message,
      },
    });
  }
};

/**
 * Soft middleware: attaches context if provided, falls back to default.
 * Does NOT reject the request if the header is missing.
 * Use on routes that have a sensible default (e.g. market analysis).
 */
export const attachContextMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const contextId =
    (req.headers['x-context-id'] as string | undefined) ||
    req.body?.contextId ||
    req.query?.contextId ||
    getDefaultContextId() ||
    undefined;

  if (contextId) {
    try {
      req.context = requireContext(String(contextId));
    } catch {
      // keep context undefined
    }
  }
  next();
};
