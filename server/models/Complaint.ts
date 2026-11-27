import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from '../../src/shared/constants.ts';

export interface IAttachment {
  filename: string;
  url: string;
  mimetype: string;
  size: number;
}

export interface IWorkNote {
  note: string;
  authorName: string;
  authorRole: string;
  createdAt: Date;
}

export interface IStatusHistoryEntry {
  status: ComplaintStatus;
  note: string;
  updatedByName: string;
  updatedByRole: string;
  timestamp: Date;
}

export interface IComplaint extends Document {
  complaintCode: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  location: string;
  locationDetails?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  student: Types.ObjectId;
  suggestedDepartment: string;
  assignedDepartment?: string;
  assignedStaff?: Types.ObjectId | null;
  attachments: IAttachment[];
  workNotes: IWorkNote[];
  statusHistory: IStatusHistoryEntry[];
  resolvedAt?: Date | null;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<IAttachment>(
  {
    filename: { type: String, required: true },
    url: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false }
);

const WorkNoteSchema = new Schema<IWorkNote>(
  {
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    authorName: { type: String, required: true },
    authorRole: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const StatusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: { type: String, enum: [...COMPLAINT_STATUSES], required: true },
    note: { type: String, default: '' },
    updatedByName: { type: String, required: true },
    updatedByRole: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ComplaintSchema = new Schema<IComplaint>(
  {
    complaintCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    category: {
      type: String,
      enum: [...COMPLAINT_CATEGORIES],
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    locationDetails: {
      type: String,
      trim: true,
      default: '',
      maxlength: 140,
    },
    priority: {
      type: String,
      enum: [...COMPLAINT_PRIORITIES],
      default: 'Medium',
      required: true,
    },
    status: {
      type: String,
      enum: [...COMPLAINT_STATUSES],
      default: 'Pending',
      required: true,
    },
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    suggestedDepartment: {
      type: String,
      enum: [...DEPARTMENTS],
      required: true,
    },
    assignedDepartment: {
      type: String,
      enum: [...DEPARTMENTS, ''],
      default: '',
    },
    assignedStaff: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    attachments: {
      type: [AttachmentSchema],
      default: [],
    },
    workNotes: {
      type: [WorkNoteSchema],
      default: [],
    },
    statusHistory: {
      type: [StatusHistorySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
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

export const Complaint =
  mongoose.models.Complaint || mongoose.model<IComplaint>('Complaint', ComplaintSchema);
