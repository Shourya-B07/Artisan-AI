import { Request, Response } from 'express';
import Message from '../models/Message';
import { logger } from '../utils/logger';

export const saveMessage = async (req: Request, res: Response) => {
  try {
    const { contactName, businessName, phone, email, subject, content, status } = req.body;
    const userId = (req as any).user?.id;
    const senderName = (req as any).user?.name || 'Artisan AI User';
    
    const message = new Message({
      userId,
      senderName,
      contactName,
      businessName,
      phone,
      email,
      subject,
      content,
      status
    });
    
    await message.save();
    
    res.status(201).json({
      success: true,
      data: message
    });
  } catch (error: any) {
    logger.error('Failed to save message:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SAVE_FAILED', message: error.message }
    });
  }
};

export const getMessages = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const messages = await Message.find({ userId }).sort({ createdAt: -1 });
    res.json({
      success: true,
      data: messages
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'FETCH_FAILED', message: error.message }
    });
  }
};
export const updateMessage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const message = await Message.findByIdAndUpdate(id, updateData, { new: true });
    res.json({
      success: true,
      data: message
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'UPDATE_FAILED', message: error.message }
    });
  }
};

export const deleteMessage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await Message.findByIdAndDelete(id);
    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: error.message }
    });
  }
};
