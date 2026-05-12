import { Router } from 'express';
import { saveMessage, getMessages, deleteMessage, updateMessage } from '../controllers/messageController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Apply auth protection to all message routes
router.use(authMiddleware);

router.post('/', saveMessage);
router.get('/', getMessages);
router.put('/:id', updateMessage);
router.delete('/:id', deleteMessage);

export default router;
