import express from 'express';
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.ts';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.ts';

const router = express.Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const filterParam = typeof req.query.filter === 'string' ? req.query.filter : 'all';
    const query: Record<string, unknown> = { recipient: req.user._id };
    if (filterParam === 'unread') {
      query.isRead = false;
    } else if (filterParam === 'read') {
      query.isRead = true;
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(60),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({ notifications, unreadCount });
  } catch {
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

router.patch('/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to mark notifications as read.' });
  }
});

router.patch('/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!notification) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }

    res.json({ notification });
  } catch {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

export default router;
