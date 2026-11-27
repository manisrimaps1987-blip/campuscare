import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.ts';
import { Complaint } from '../models/Complaint.ts';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/auth.ts';
import {
  CAMPUS_LOCATIONS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  DEPARTMENTS,
} from '../../src/shared/constants.ts';

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  password: z.string().min(6).max(100),
  department: z.enum(DEPARTMENTS),
  phone: z.string().trim().max(30).optional().default(''),
});

const updateStaffSchema = z.object({
  department: z.enum(DEPARTMENTS).optional(),
  isActive: z.boolean().optional(),
  phone: z.string().trim().max(30).optional(),
});

router.get('/users', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const query: Record<string, unknown> = { role: 'student' };

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ name: regex }, { email: regex }, { studentId: regex }];
    }

    const students = await User.find(query).sort({ createdAt: -1 });
    const counts = await Complaint.aggregate([
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]);
    const countMap = new Map<string, number>();
    for (const c of counts) {
      countMap.set(String(c._id), c.count);
    }

    res.json({
      users: students.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        studentId: u.studentId || '',
        phone: u.phone || '',
        hostelOrBlock: u.hostelOrBlock || '',
        isActive: u.isActive,
        isDemo: u.isDemo,
        complaintCount: countMap.get(String(u._id)) || 0,
        createdAt: u.createdAt,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load student accounts.' });
  }
});

router.patch('/users/:id/status', async (req: AuthenticatedRequest, res) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }

    if (req.user && String(req.user._id) === id) {
      res.status(400).json({ error: 'You cannot deactivate your own account.' });
      return;
    }

    const isActive = Boolean(req.body?.isActive);
    const updated = await User.findByIdAndUpdate(id, { $set: { isActive } }, { new: true });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    res.json({
      user: {
        id: String(updated._id),
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to update user status.' });
  }
});

router.get('/staff', async (req, res) => {
  try {
    const dept = typeof req.query.department === 'string' ? req.query.department : '';
    const query: Record<string, unknown> = { role: 'staff' };
    if (dept && DEPARTMENTS.includes(dept as never)) {
      query.department = dept;
    }

    const staffList = await User.find(query).sort({ department: 1, name: 1 });
    const workload = await Complaint.aggregate([
      { $match: { assignedStaff: { $ne: null } } },
      {
        $group: {
          _id: '$assignedStaff',
          totalAssigned: { $sum: 1 },
          activeAssigned: {
            $sum: {
              $cond: [{ $in: ['$status', ['Assigned', 'In Progress']] }, 1, 0],
            },
          },
          resolvedCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
    ]);

    const workloadMap = new Map<
      string,
      { totalAssigned: number; activeAssigned: number; resolvedCount: number }
    >();
    for (const w of workload) {
      workloadMap.set(String(w._id), {
        totalAssigned: w.totalAssigned,
        activeAssigned: w.activeAssigned,
        resolvedCount: w.resolvedCount,
      });
    }

    res.json({
      staff: staffList.map((s) => {
        const stats = workloadMap.get(String(s._id)) || {
          totalAssigned: 0,
          activeAssigned: 0,
          resolvedCount: 0,
        };
        return {
          id: String(s._id),
          name: s.name,
          email: s.email,
          department: s.department || 'General Administration',
          phone: s.phone || '',
          isActive: s.isActive,
          isDemo: s.isDemo,
          ...stats,
        };
      }),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load staff members.' });
  }
});

router.post('/staff', async (req, res) => {
  try {
    const parsed = createStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid staff details.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const exists = await User.findOne({ email });
    if (exists) {
      res.status(409).json({ error: 'A user with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const staff = await User.create({
      name: parsed.data.name,
      email,
      passwordHash,
      role: 'staff',
      department: parsed.data.department,
      phone: parsed.data.phone,
      isActive: true,
      isDemo: false,
    });

    res.status(201).json({
      staff: {
        id: String(staff._id),
        name: staff.name,
        email: staff.email,
        department: staff.department,
        phone: staff.phone,
        isActive: staff.isActive,
        isDemo: staff.isDemo,
        totalAssigned: 0,
        activeAssigned: 0,
        resolvedCount: 0,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to create staff account.' });
  }
});

router.patch('/staff/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid staff ID.' });
      return;
    }

    const parsed = updateStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
      return;
    }

    const staff = await User.findOne({ _id: id, role: 'staff' });
    if (!staff) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }

    if (parsed.data.department !== undefined) staff.department = parsed.data.department;
    if (parsed.data.isActive !== undefined) staff.isActive = parsed.data.isActive;
    if (parsed.data.phone !== undefined) staff.phone = parsed.data.phone;
    await staff.save();

    res.json({
      staff: {
        id: String(staff._id),
        name: staff.name,
        email: staff.email,
        department: staff.department,
        phone: staff.phone,
        isActive: staff.isActive,
        isDemo: staff.isDemo,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to update staff account.' });
  }
});

router.get('/analytics', async (req, res) => {
  try {
    const match: Record<string, unknown> = {};
    if (req.query.dataScope === 'live') match.isDemo = false;
    if (req.query.dataScope === 'demo') match.isDemo = true;

    const complaints = await Complaint.find(match).lean();

    // Category breakdown
    const categoryCounts = COMPLAINT_CATEGORIES.map((cat) => ({
      category: cat,
      count: complaints.filter((c) => c.category === cat).length,
    }));

    // Priority breakdown
    const priorityCounts = COMPLAINT_PRIORITIES.map((pri) => ({
      priority: pri,
      count: complaints.filter((c) => c.priority === pri).length,
    }));

    // Department breakdown (assigned or suggested)
    const departmentCounts = DEPARTMENTS.map((dept) => {
      const matching = complaints.filter(
        (c) => (c.assignedDepartment || c.suggestedDepartment) === dept
      );
      return {
        department: dept,
        total: matching.length,
        resolved: matching.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length,
        open: matching.filter((c) => !['Resolved', 'Closed'].includes(c.status)).length,
      };
    });

    // Resolved vs Pending/Active
    const resolvedCount = complaints.filter((c) =>
      ['Resolved', 'Closed'].includes(c.status)
    ).length;
    const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
    const activeCount = complaints.filter((c) =>
      ['Assigned', 'In Progress'].includes(c.status)
    ).length;

    const resolutionBreakdown = [
      { name: 'Resolved & Closed', value: resolvedCount },
      { name: 'Assigned & In Progress', value: activeCount },
      { name: 'Pending Triage', value: pendingCount },
    ];

    // Average resolution time (hours)
    const resolvedWithDates = complaints.filter((c) => c.resolvedAt && c.createdAt);
    const avgResolutionHours =
      resolvedWithDates.length > 0
        ? Number(
            (
              resolvedWithDates.reduce((sum, c) => {
                const diffMs =
                  new Date(c.resolvedAt as Date).getTime() -
                  new Date(c.createdAt as Date).getTime();
                return sum + Math.max(0.5, diffMs / (1000 * 60 * 60));
              }, 0) / resolvedWithDates.length
            ).toFixed(1)
          )
        : 0;

    // 14-day trend series
    const trendDays = 14;
    const trends: Array<{ date: string; submitted: number; resolved: number }> = [];
    for (let i = trendDays - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dayKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const submittedOnDay = complaints.filter(
        (c) => new Date(c.createdAt).toISOString().slice(0, 10) === dayKey
      ).length;
      const resolvedOnDay = complaints.filter(
        (c) =>
          c.resolvedAt && new Date(c.resolvedAt).toISOString().slice(0, 10) === dayKey
      ).length;
      trends.push({ date: label, submitted: submittedOnDay, resolved: resolvedOnDay });
    }

    // Location & Heatmap aggregation
    const locationMap = new Map<
      string,
      {
        location: string;
        count: number;
        highPriority: number;
        openCount: number;
        categories: Record<string, number>;
      }
    >();

    for (const zone of CAMPUS_LOCATIONS) {
      locationMap.set(zone.name, {
        location: zone.name,
        count: 0,
        highPriority: 0,
        openCount: 0,
        categories: {},
      });
    }

    for (const c of complaints) {
      const existing = locationMap.get(c.location) || {
        location: String(c.location),
        count: 0,
        highPriority: 0,
        openCount: 0,
        categories: {} as Record<string, number>,
      };
      existing.count += 1;
      if (c.priority === 'High') existing.highPriority += 1;
      if (!['Resolved', 'Closed'].includes(c.status)) existing.openCount += 1;
      const catKey = String(c.category || 'General');
      existing.categories[catKey] = (existing.categories[catKey] || 0) + 1;
      locationMap.set(String(c.location), existing);
    }

    const locations = Array.from(locationMap.values()).sort((a, b) => b.count - a.count);

    res.json({
      analytics: {
        totalComplaints: complaints.length,
        resolvedCount,
        pendingCount,
        activeCount,
        avgResolutionHours,
        categoryCounts,
        priorityCounts,
        departmentCounts,
        resolutionBreakdown,
        trends,
        locations,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to generate analytics.' });
  }
});

export default router;
