import express from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { authMiddleware } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = express.Router();

// ---------------------------------------------------------------------------
// JWT helpers
// ---------------------------------------------------------------------------
function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
}

const JWT_EXPIRES_IN: string = process.env.JWT_EXPIRES_IN || '7d';

function generateToken(userId: string, email: string, name: string): string {
  const options: jwt.SignOptions = {
    expiresIn: JWT_EXPIRES_IN as any,
    issuer: 'artisan-ai',
    audience: 'artisan-ai-users',
  };
  return jwt.sign({ userId, email, name }, getJWTSecret(), options);
}

// ---------------------------------------------------------------------------
// Validation chains
// ---------------------------------------------------------------------------
const signupValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password ≥ 6 chars'),
  body('firstName').trim().isLength({ min: 1, max: 50 }).withMessage('First name required (≤ 50)'),
  body('lastName').trim().isLength({ min: 1, max: 50 }).withMessage('Last name required (≤ 50)'),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

// ---------------------------------------------------------------------------
// POST /api/auth/signup
// ---------------------------------------------------------------------------
router.post('/signup', signupValidation, async (req: any, res: any) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors.array() },
      });
    }

    const { email, password, firstName, lastName } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE', message: 'User already registered. Please login.' },
      });
    }

    const user = new User({ email, password, firstName, lastName });
    const saved = await user.save();

    const token = generateToken(saved._id.toString(), saved.email, `${saved.firstName} ${saved.lastName}`);
    logger.info(`New user registered: ${email} (${saved._id})`);

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: saved._id,
          email: saved.email,
          firstName: saved.firstName,
          lastName: saved.lastName,
          isEmailVerified: saved.isEmailVerified,
          createdAt: saved.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    logger.error('Signup error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Server error during registration' },
    });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/login
// ---------------------------------------------------------------------------
router.post('/login', loginValidation, async (req: any, res: any) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors.array() },
      });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'AUTH_FAILED', message: "User doesn't exist. Please sign up first." },
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: { code: 'AUTH_FAILED', message: 'Invalid password.' },
      });
    }

    const token = generateToken(user._id.toString(), user.email, `${user.firstName} ${user.lastName}`);
    logger.info(`User logged in: ${email}`);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          isEmailVerified: user.isEmailVerified,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Server error during login' },
    });
  }
});

// ---------------------------------------------------------------------------
// GET /api/auth/me
// ---------------------------------------------------------------------------
router.get('/me', authMiddleware, async (req: any, res: any) => {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found' },
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          isEmailVerified: user.isEmailVerified,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch profile' },
    });
  }
});

// ---------------------------------------------------------------------------
// PUT /api/auth/profile
// ---------------------------------------------------------------------------
router.put(
  '/profile',
  authMiddleware,
  [
    body('firstName').optional().trim().isLength({ min: 1, max: 50 }),
    body('lastName').optional().trim().isLength({ min: 1, max: 50 }),
  ],
  async (req: any, res: any) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: errors.array() },
        });
      }

      const user = await User.findByIdAndUpdate(req.user?.id, req.body, {
        new: true,
        runValidators: true,
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'User not found' },
        });
      }

      res.json({
        success: true,
        data: {
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            isEmailVerified: user.isEmailVerified,
            createdAt: user.createdAt,
          },
        },
      });
    } catch (error) {
      logger.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Failed to update profile' },
      });
    }
  }
);

// ---------------------------------------------------------------------------
// POST /api/auth/logout
// ---------------------------------------------------------------------------
router.post('/logout', authMiddleware, (req: any, res: any) => {
  logger.info(`User logged out: ${req.user?.id}`);
  res.json({ success: true, message: 'Logged out successfully' });
});

// ---------------------------------------------------------------------------
// Debug (dev-only)
// ---------------------------------------------------------------------------
if (process.env.NODE_ENV !== 'production') {
  router.get('/debug-users', async (_req: any, res: any) => {
    try {
      const users = await User.find({}).sort({ createdAt: -1 }).limit(5);
      const count = await User.countDocuments();
      res.json({
        success: true,
        data: {
          count,
          recent: users.map((u) => ({ id: u._id, email: u.email, createdAt: u.createdAt })),
        },
      });
    } catch (error) {
      logger.error('Debug users error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch users' },
      });
    }
  });
}

export default router;
