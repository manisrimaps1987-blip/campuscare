import mongoose, { Schema, Document, Types } from 'mongoose';

export type NotificationType =
  | 'complaint_submitted'
  | 'complaint_assigned'
  | 'status_updated'
  | 'new_message'
  | 'complaint_resolved'
  | 'feedback_received';

export interface INotification extends Document {
  recipient: Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  complaintId?: Types.ObjectId;
  complaintCode?: string;
  isRead: boolean;
  isDemo: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        'complaint_submitted',
        'complaint_assigned',
        'status_updated',
        'new_message',
        'complaint_resolved',
        'feedback_received',
      ],
      required: true,
    },
    complaintId: {
      type: Schema.Types.ObjectId,
      ref: 'Complaint',
    },
    complaintCode: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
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

export const Notification =
  mongoose.models.Notification ||
  mongoose.model<INotification>('Notification', NotificationSchema);
