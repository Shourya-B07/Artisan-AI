import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage extends Document {
  userId: mongoose.Types.ObjectId;
  senderName: string;
  contactName: string;
  businessName: string;
  phone: string;
  email?: string;
  subject: string;
  content: string;
  status: 'sent' | 'draft';
  createdAt: Date;
}

const MessageSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  contactName: { type: String, required: true },
  businessName: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String },
  subject: { type: String, required: true },
  content: { type: String, required: true },
  status: { type: String, enum: ['sent', 'draft'], default: 'draft' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IMessage>('Message', MessageSchema);
