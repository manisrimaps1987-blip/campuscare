import mongoose, { Schema, Document, Types } from 'mongoose';
import { UserRole } from '../../src/shared/constants.ts';

export interface IMessage extends Document {
  complaint: Types.ObjectId;
  sender: Types.ObjectId;
  senderName: string;
  senderRole: UserRole;
  content: string;
  isDemo: boolean;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    complaint: {
      type: Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderName: {
      type: String,
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['student', 'staff', 'admin'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Message =
  mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);
