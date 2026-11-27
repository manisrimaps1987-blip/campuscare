import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Complaint } from '../models/Complaint.ts';
import { Message } from '../models/Message.ts';
import { Notification } from '../models/Notification.ts';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.ts';
import { emitChatMessage, emitNotificationToUser } from '../socket.ts';

const router = express.Router();

const createMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
});

async function verifyComplaintChatAccess(
  complaintId: string,
  userId: string,
  userRole: string
) {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    return { ok: false as const, error: 'Invalid complaint ID.', status: 400 as const };
  }
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    return { ok: false as const, error: 'Complaint not found.', status: 404 as const };
  }

  const isOwner = String(complaint.student) === userId;
  const isAssignedStaff =
    complaint.assignedStaff && String(complaint.assignedStaff) === userId;
  const isAdmin = userRole === 'admin';

  if (!isOwner && !isAssignedStaff && !isAdmin) {
    return {
      ok: false as const,
      error: 'You are not authorized to access this complaint chat.',
      status: 403 as const,
    };
  }

  return { ok: true as const, complaint };
}

router.get('/:id/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const access = await verifyComplaintChatAccess(
      String(req.params.id),
      String(req.user._id),
      req.user.role
    );
    if (!access.ok) {
      res.status(access.status).json({ error: access.error });
      return;
    }

    const messages = await Message.find({ complaint: access.complaint._id }).sort({
      createdAt: 1,
    });

    res.json({ messages });
  } catch {
    res.status(500).json({ error: 'Failed to load chat history.' });
  }
});

router.post('/:id/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = createMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message.' });
      return;
    }

    const access = await verifyComplaintChatAccess(
      String(req.params.id),
      String(req.user._id),
      req.user.role
    );
    if (!access.ok) {
      res.status(access.status).json({ error: access.error });
      return;
    }

    const { complaint } = access;

    const message = await Message.create({
      complaint: complaint._id,
      sender: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      content: parsed.data.content,
      isDemo: complaint.isDemo,
    });

    emitChatMessage(String(complaint._id), message);

    // Notify counterparty in real time
    if (req.user.role === 'student') {
      if (complaint.assignedStaff) {
        const staffNotif = await Notification.create({
          recipient: complaint.assignedStaff,
          title: `New Message · ${complaint.complaintCode}`,
          message: `${req.user.name}: ${parsed.data.content.slice(0, 90)}`,
          type: 'new_message',
          complaintId: complaint._id,
          complaintCode: complaint.complaintCode,
          isDemo: complaint.isDemo,
        });
        emitNotificationToUser(String(complaint.assignedStaff), staffNotif);
      }
    } else {
      const studentNotif = await Notification.create({
        recipient: complaint.student,
        title: `New Reply · ${complaint.complaintCode}`,
        message: `${req.user.name} (${req.user.role === 'admin' ? 'Admin' : 'Staff'}): ${parsed.data.content.slice(0, 90)}`,
        type: 'new_message',
        complaintId: complaint._id,
        complaintCode: complaint.complaintCode,
        isDemo: complaint.isDemo,
      });
      emitNotificationToUser(String(complaint.student), studentNotif);
    }

    res.status(201).json({ message });
  } catch {
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

export default router;
