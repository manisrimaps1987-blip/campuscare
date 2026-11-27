import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Complaint } from '../models/Complaint.ts';
import { Notification } from '../models/Notification.ts';
import { User } from '../models/User.ts';
import { Feedback } from '../models/Feedback.ts';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/auth.ts';
import {
  emitComplaintCreatedToAdmins,
  emitComplaintUpdated,
  emitNotificationToUser,
} from '../socket.ts';
import {
  CATEGORY_TO_DEPARTMENT,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  ComplaintCategory,
} from '../../src/shared/constants.ts';

const router = express.Router();

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = EXT_BY_MIME[file.mimetype] || '.jpg';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images up to 5MB are allowed.'));
    }
  },
});

const createComplaintSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(160),
  description: z.string().trim().min(10, 'Please provide at least 10 characters of detail').max(3000),
  category: z.enum(COMPLAINT_CATEGORIES),
  location: z.string().trim().min(2, 'Campus location is required').max(140),
  locationDetails: z.string().trim().max(140).optional().default(''),
  priority: z.enum(COMPLAINT_PRIORITIES).default('Medium'),
});

const assignComplaintSchema = z.object({
  department: z.enum(DEPARTMENTS),
  staffId: z.string().trim().min(1, 'Please select a staff member'),
  note: z.string().trim().max(500).optional().default(''),
});

const statusUpdateSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  workNote: z.string().trim().max(1000).optional().default(''),
});

const workNoteSchema = z.object({
  note: z.string().trim().min(2, 'Work note cannot be empty').max(1000),
});

async function generateComplaintCode(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await Complaint.countDocuments();
  let seq = 1001 + count;
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = `CMP-${year}-${seq + attempt}`;
    const exists = await Complaint.exists({ complaintCode: candidate });
    if (!exists) return candidate;
  }
  return `CMP-${year}-${crypto.randomInt(2000, 9999)}`;
}

// Serve uploaded complaint attachments safely with path containment
router.get('/uploads/:filename', requireAuth, (req, res) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Attachment not found.' });
    return;
  }
  res.sendFile(resolved);
});

router.post(
  '/',
  requireAuth,
  (req, res, next) => {
    upload.single('attachment')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid file attachment.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      const parsed = createComplaintSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid complaint submission.',
        });
        return;
      }

      const { title, description, category, location, locationDetails, priority } = parsed.data;
      const complaintCode = await generateComplaintCode();
      const suggestedDepartment = CATEGORY_TO_DEPARTMENT[category as ComplaintCategory];

      const attachments = req.file
        ? [
            {
              filename: req.file.originalname,
              url: `/api/complaints/uploads/${req.file.filename}`,
              mimetype: req.file.mimetype,
              size: req.file.size,
            },
          ]
        : [];

      const complaint = await Complaint.create({
        complaintCode,
        title,
        description,
        category,
        location,
        locationDetails,
        priority,
        status: 'Pending',
        student: req.user._id,
        suggestedDepartment,
        assignedDepartment: '',
        assignedStaff: null,
        attachments,
        statusHistory: [
          {
            status: 'Pending',
            note: 'Complaint submitted and awaiting department assignment.',
            updatedByName: req.user.name,
            updatedByRole: req.user.role,
            timestamp: new Date(),
          },
        ],
        isDemo: req.user.isDemo,
      });

      const populated = await Complaint.findById(complaint._id)
        .populate('student', 'name email studentId hostelOrBlock phone')
        .populate('assignedStaff', 'name email department');

      // Notify student
      const studentNotif = await Notification.create({
        recipient: req.user._id,
        title: `Complaint Registered · ${complaintCode}`,
        message: `Your complaint "${title}" has been received and queued for ${suggestedDepartment}.`,
        type: 'complaint_submitted',
        complaintId: complaint._id,
        complaintCode,
        isDemo: req.user.isDemo,
      });
      emitNotificationToUser(String(req.user._id), studentNotif);

      // Notify all active admins in real time
      const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
      for (const admin of admins) {
        const adminNotif = await Notification.create({
          recipient: admin._id,
          title: `New ${priority} Priority Complaint · ${complaintCode}`,
          message: `${req.user.name} reported "${title}" at ${location}.`,
          type: 'complaint_submitted',
          complaintId: complaint._id,
          complaintCode,
          isDemo: req.user.isDemo,
        });
        emitNotificationToUser(String(admin._id), adminNotif);
      }

      emitComplaintCreatedToAdmins(populated);

      res.status(201).json({ complaint: populated });
    } catch {
      res.status(500).json({ error: 'Failed to submit complaint.' });
    }
  }
);

router.get('/stats', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const match: Record<string, unknown> = {};
    if (req.user.role === 'student') {
      match.student = req.user._id;
    } else if (req.user.role === 'staff') {
      match.assignedStaff = req.user._id;
    } else if (req.query.dataScope === 'live') {
      match.isDemo = false;
    } else if (req.query.dataScope === 'demo') {
      match.isDemo = true;
    }

    const [total, pending, assigned, inProgress, resolved, closed] = await Promise.all([
      Complaint.countDocuments(match),
      Complaint.countDocuments({ ...match, status: 'Pending' }),
      Complaint.countDocuments({ ...match, status: 'Assigned' }),
      Complaint.countDocuments({ ...match, status: 'In Progress' }),
      Complaint.countDocuments({ ...match, status: 'Resolved' }),
      Complaint.countDocuments({ ...match, status: 'Closed' }),
    ]);

    const extra: Record<string, number> = {};
    if (req.user.role === 'admin') {
      const [studentsCount, staffCount] = await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'staff' }),
      ]);
      extra.totalStudents = studentsCount;
      extra.totalStaff = staffCount;
    }

    res.json({
      stats: {
        total,
        pending,
        assigned,
        inProgress,
        resolved: resolved + closed,
        closed,
        ...extra,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to compute complaint statistics.' });
  }
});

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const query: Record<string, unknown> = {};

    if (req.user.role === 'student') {
      query.student = req.user._id;
    } else if (req.user.role === 'staff') {
      query.assignedStaff = req.user._id;
    } else {
      // Admin data scope filter
      if (req.query.dataScope === 'live') query.isDemo = false;
      if (req.query.dataScope === 'demo') query.isDemo = true;
    }

    const statusParam = typeof req.query.status === 'string' ? req.query.status : '';
    if (statusParam && COMPLAINT_STATUSES.includes(statusParam as never)) {
      query.status = statusParam;
    }

    const categoryParam = typeof req.query.category === 'string' ? req.query.category : '';
    if (categoryParam && COMPLAINT_CATEGORIES.includes(categoryParam as never)) {
      query.category = categoryParam;
    }

    const priorityParam = typeof req.query.priority === 'string' ? req.query.priority : '';
    if (priorityParam && COMPLAINT_PRIORITIES.includes(priorityParam as never)) {
      query.priority = priorityParam;
    }

    const departmentParam = typeof req.query.department === 'string' ? req.query.department : '';
    if (departmentParam && DEPARTMENTS.includes(departmentParam as never)) {
      query.assignedDepartment = departmentParam;
    }

    const searchParam = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (searchParam) {
      const escaped = searchParam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { complaintCode: regex },
        { title: regex },
        { location: regex },
        { description: regex },
      ];
    }

    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '10'), 10) || 10));
    const skip = (page - 1) * limit;

    const [complaints, total] = await Promise.all([
      Complaint.find(query)
        .populate('student', 'name email studentId hostelOrBlock phone')
        .populate('assignedStaff', 'name email department phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(query),
    ]);

    res.json({
      complaints,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to load complaints.' });
  }
});

router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    const complaint = await Complaint.findById(id)
      .populate('student', 'name email studentId hostelOrBlock phone')
      .populate('assignedStaff', 'name email department phone');

    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const isOwner = String(complaint.student._id || complaint.student) === String(req.user._id);
    const isAssignedStaff =
      complaint.assignedStaff &&
      String(complaint.assignedStaff._id || complaint.assignedStaff) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAssignedStaff && !isAdmin) {
      res.status(403).json({ error: 'You are not authorized to view this complaint.' });
      return;
    }

    const feedback = await Feedback.findOne({ complaint: complaint._id });

    res.json({ complaint, feedback });
  } catch {
    res.status(500).json({ error: 'Failed to load complaint details.' });
  }
});

router.patch(
  '/:id/assign',
  requireAuth,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid complaint ID.' });
        return;
      }

      const parsed = assignComplaintSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid assignment data.' });
        return;
      }

      if (!mongoose.Types.ObjectId.isValid(parsed.data.staffId)) {
        res.status(400).json({ error: 'Invalid staff member selected.' });
        return;
      }

      const [complaint, staffUser] = await Promise.all([
        Complaint.findById(id),
        User.findOne({ _id: parsed.data.staffId, role: 'staff', isActive: true }),
      ]);

      if (!complaint) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      if (!staffUser) {
        res.status(404).json({ error: 'Selected active staff member not found.' });
        return;
      }

      complaint.assignedDepartment = parsed.data.department;
      complaint.assignedStaff = staffUser._id;
      if (complaint.status === 'Pending') {
        complaint.status = 'Assigned';
      }

      const historyNote =
        parsed.data.note ||
        `Assigned to ${parsed.data.department} · Specialist: ${staffUser.name}.`;

      complaint.statusHistory.push({
        status: complaint.status,
        note: historyNote,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        timestamp: new Date(),
      });

      await complaint.save();

      const updated = await Complaint.findById(complaint._id)
        .populate('student', 'name email studentId hostelOrBlock phone')
        .populate('assignedStaff', 'name email department phone');

      // Notify student
      const studentNotif = await Notification.create({
        recipient: complaint.student,
        title: `Complaint Assigned · ${complaint.complaintCode}`,
        message: `Your complaint has been assigned to ${parsed.data.department} (${staffUser.name}).`,
        type: 'complaint_assigned',
        complaintId: complaint._id,
        complaintCode: complaint.complaintCode,
        isDemo: complaint.isDemo,
      });
      emitNotificationToUser(String(complaint.student), studentNotif);

      // Notify assigned staff
      const staffNotif = await Notification.create({
        recipient: staffUser._id,
        title: `New Task Assigned · ${complaint.complaintCode}`,
        message: `You have been assigned "${complaint.title}" (${complaint.priority} Priority) at ${complaint.location}.`,
        type: 'complaint_assigned',
        complaintId: complaint._id,
        complaintCode: complaint.complaintCode,
        isDemo: complaint.isDemo,
      });
      emitNotificationToUser(String(staffUser._id), staffNotif);

      emitComplaintUpdated(String(complaint._id), updated, [
        String(complaint.student),
        String(staffUser._id),
      ]);

      res.json({ complaint: updated });
    } catch {
      res.status(500).json({ error: 'Failed to assign complaint.' });
    }
  }
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin', 'staff'),
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid complaint ID.' });
        return;
      }

      const parsed = statusUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status update.' });
        return;
      }

      const complaint = await Complaint.findById(id);
      if (!complaint) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }

      if (
        req.user.role === 'staff' &&
        String(complaint.assignedStaff) !== String(req.user._id)
      ) {
        res.status(403).json({ error: 'You can only update complaints assigned to you.' });
        return;
      }

      complaint.status = parsed.data.status;
      if (parsed.data.status === 'Resolved' && !complaint.resolvedAt) {
        complaint.resolvedAt = new Date();
      }
      if (parsed.data.status === 'Closed' && !complaint.resolvedAt) {
        complaint.resolvedAt = new Date();
      }

      if (parsed.data.workNote) {
        complaint.workNotes.push({
          note: parsed.data.workNote,
          authorName: req.user.name,
          authorRole: req.user.role,
          createdAt: new Date(),
        });
      }

      complaint.statusHistory.push({
        status: parsed.data.status,
        note:
          parsed.data.workNote ||
          `Status updated to ${parsed.data.status} by ${req.user.name}.`,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        timestamp: new Date(),
      });

      await complaint.save();

      const updated = await Complaint.findById(complaint._id)
        .populate('student', 'name email studentId hostelOrBlock phone')
        .populate('assignedStaff', 'name email department phone');

      const isResolved = parsed.data.status === 'Resolved';
      const studentNotif = await Notification.create({
        recipient: complaint.student,
        title: isResolved
          ? `Complaint Resolved · ${complaint.complaintCode}`
          : `Status Updated · ${complaint.complaintCode}`,
        message: isResolved
          ? `Your complaint "${complaint.title}" has been resolved. Please share your feedback.`
          : `${req.user.name} changed status to ${parsed.data.status}${
              parsed.data.workNote ? `: ${parsed.data.workNote}` : '.'
            }`,
        type: isResolved ? 'complaint_resolved' : 'status_updated',
        complaintId: complaint._id,
        complaintCode: complaint.complaintCode,
        isDemo: complaint.isDemo,
      });
      emitNotificationToUser(String(complaint.student), studentNotif);

      emitComplaintUpdated(String(complaint._id), updated, [
        String(complaint.student),
        complaint.assignedStaff ? String(complaint.assignedStaff) : '',
      ]);

      res.json({ complaint: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update complaint status.' });
    }
  }
);

router.post(
  '/:id/notes',
  requireAuth,
  requireRole('admin', 'staff'),
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }

      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid complaint ID.' });
        return;
      }

      const parsed = workNoteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid work note.' });
        return;
      }

      const complaint = await Complaint.findById(id);
      if (!complaint) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }

      if (
        req.user.role === 'staff' &&
        String(complaint.assignedStaff) !== String(req.user._id)
      ) {
        res.status(403).json({ error: 'You can only add notes to complaints assigned to you.' });
        return;
      }

      complaint.workNotes.push({
        note: parsed.data.note,
        authorName: req.user.name,
        authorRole: req.user.role,
        createdAt: new Date(),
      });

      await complaint.save();

      const updated = await Complaint.findById(complaint._id)
        .populate('student', 'name email studentId hostelOrBlock phone')
        .populate('assignedStaff', 'name email department phone');

      emitComplaintUpdated(String(complaint._id), updated, [
        String(complaint.student),
        complaint.assignedStaff ? String(complaint.assignedStaff) : '',
      ]);

      res.status(201).json({ complaint: updated });
    } catch {
      res.status(500).json({ error: 'Failed to add work progress note.' });
    }
  }
);

export default router;
