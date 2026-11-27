import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Feedback } from '../models/Feedback.ts';
import { Complaint } from '../models/Complaint.ts';
import { User } from '../models/User.ts';
import { Notification } from '../models/Notification.ts';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/auth.ts';
import { emitNotificationToUser } from '../socket.ts';

const router = express.Router();

const createFeedbackSchema = z.object({
  complaintId: z.string().trim().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = createFeedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid feedback data.' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(parsed.data.complaintId)) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    const complaint = await Complaint.findById(parsed.data.complaintId);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    if (String(complaint.student) !== String(req.user._id)) {
      res.status(403).json({ error: 'Only the submitting student can rate this complaint.' });
      return;
    }

    if (!['Resolved', 'Closed'].includes(complaint.status)) {
      res.status(400).json({
        error: 'Feedback can only be submitted after the complaint is Resolved or Closed.',
      });
      return;
    }

    const existing = await Feedback.findOne({ complaint: complaint._id });
    if (existing) {
      res.status(409).json({ error: 'Feedback has already been submitted for this complaint.' });
      return;
    }

    const feedback = await Feedback.create({
      complaint: complaint._id,
      student: req.user._id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isDemo: complaint.isDemo,
    });

    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    for (const admin of admins) {
      const notif = await Notification.create({
        recipient: admin._id,
        title: `Student Feedback · ${complaint.complaintCode}`,
        message: `${req.user.name} rated resolution ${parsed.data.rating}/5 stars.`,
        type: 'feedback_received',
        complaintId: complaint._id,
        complaintCode: complaint.complaintCode,
        isDemo: complaint.isDemo,
      });
      emitNotificationToUser(String(admin._id), notif);
    }

    res.status(201).json({ feedback });
  } catch {
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
});

router.get('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const query: Record<string, unknown> = {};
    if (req.query.dataScope === 'live') query.isDemo = false;
    if (req.query.dataScope === 'demo') query.isDemo = true;

    const ratingParam = parseInt(String(req.query.rating || ''), 10);
    if (ratingParam >= 1 && ratingParam <= 5) {
      query.rating = ratingParam;
    }

    const feedbackList = await Feedback.find(query)
      .populate({
        path: 'complaint',
        select: 'complaintCode title category assignedDepartment location assignedStaff',
        populate: { path: 'assignedStaff', select: 'name department' },
      })
      .populate('student', 'name email studentId')
      .sort({ createdAt: -1 });

    const allFeedback = await Feedback.find({});
    const avgRating =
      allFeedback.length > 0
        ? Number(
            (
              allFeedback.reduce((sum, item) => sum + item.rating, 0) / allFeedback.length
            ).toFixed(2)
          )
        : 0;

    res.json({
      feedback: feedbackList,
      summary: {
        total: allFeedback.length,
        averageRating: avgRating,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to load feedback records.' });
  }
});

export default router;
