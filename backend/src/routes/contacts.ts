import { Router } from 'express';
import { ContactDiscoveryService } from '../services/contactDiscoveryService';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validation';

const router = Router();
const contactService = new ContactDiscoveryService();

router.get('/', (_req, res) => {
  res.json({ success: true, data: { message: 'Contacts route working' } });
});

router.post(
  '/discover',
  [
    body('region').notEmpty().withMessage('region is required'),
    body('type').notEmpty().withMessage('type is required'),
    body('product').notEmpty().withMessage('product is required'),
  ],
  validateRequest,
  async (req: any, res: any) => {
    try {
      const { region, type, product } = req.body;
      const contacts = await contactService.findContacts(region, type, product);
      res.json({ success: true, data: { contacts } });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: { code: 'DISCOVERY_FAILED', message: error.message ?? 'Contact discovery failed' },
      });
    }
  }
);

export default router;
