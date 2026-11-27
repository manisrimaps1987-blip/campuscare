import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.ts';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.ts';
import { signAuthToken, setAuthCookie, clearAuthCookie } from '../utils/security.ts';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid college email').max(150),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  studentId: z.string().trim().max(40).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  hostelOrBlock: z.string().trim().max(120).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const demoLoginSchema = z.object({
  role: z.enum(['student', 'staff', 'admin']).optional(),
  email: z.string().trim().email().optional(),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  hostelOrBlock: z.string().trim().max(120).optional(),
  studentId: z.string().trim().max(40).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(100).optional(),
});

function serializeUser(user: {
  _id: unknown;
  name: string;
  email: string;
  role: string;
  department?: string;
  studentId?: string;
  phone?: string;
  hostelOrBlock?: string;
  isActive: boolean;
  isDemo: boolean;
  createdAt?: Date;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department || '',
    studentId: user.studentId || '',
    phone: user.phone || '',
    hostelOrBlock: user.hostelOrBlock || '',
    isActive: user.isActive,
    isDemo: user.isDemo,
    createdAt: user.createdAt,
  };
}

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const { name, email, password, studentId, phone, hostelOrBlock } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'student',
      studentId,
      phone,
      hostelOrBlock,
      isActive: true,
      isDemo: false,
    });

    const token = signAuthToken({
      sub: String(user._id),
      role: user.role,
      isDemo: user.isDemo,
    });
    setAuthCookie(res, req, token);

    res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch {
    res.status(500).json({ error: 'Unable to complete registration right now.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
      return;
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Your account has been deactivated. Contact Campus Administration.' });
      return;
    }

    const isMatch = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({
      sub: String(user._id),
      role: user.role,
      isDemo: user.isDemo,
    });
    setAuthCookie(res, req, token);

    res.json({
      token,
      user: serializeUser(user),
    });
  } catch {
    res.status(500).json({ error: 'Authentication failed. Please try again.' });
  }
});

router.get('/demo-accounts', async (_req, res) => {
  try {
    const demoUsers = await User.find({ isDemo: true, isActive: true })
      .select('name email role department studentId')
      .sort({ role: 1, name: 1 });

    res.json({
      accounts: demoUsers.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department || '',
        studentId: u.studentId || '',
      })),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load demo accounts.' });
  }
});

router.post('/demo-login', async (req, res) => {
  try {
    const parsed = demoLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid demo sign-in request.' });
      return;
    }

    const query: Record<string, unknown> = { isDemo: true, isActive: true };
    if (parsed.data.email) {
      query.email = parsed.data.email.toLowerCase();
    } else if (parsed.data.role) {
      query.role = parsed.data.role;
    } else {
      query.role = 'student';
    }

    const demoUser = await User.findOne(query);
    if (!demoUser) {
      res.status(404).json({ error: 'Requested demo account was not found.' });
      return;
    }

    const token = signAuthToken({
      sub: String(demoUser._id),
      role: demoUser.role,
      isDemo: true,
    });
    setAuthCookie(res, req, token);

    res.json({
      token,
      user: serializeUser(demoUser),
    });
  } catch {
    res.status(500).json({ error: 'Unable to sign in to demo workspace.' });
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res, req);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }
  const freshToken = signAuthToken({
    sub: String(req.user._id),
    role: req.user.role,
    isDemo: req.user.isDemo,
  });
  res.json({
    token: freshToken,
    user: serializeUser(req.user),
  });
});

router.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
      return;
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (parsed.data.name) user.name = parsed.data.name;
    if (parsed.data.phone !== undefined) user.phone = parsed.data.phone;
    if (parsed.data.hostelOrBlock !== undefined) user.hostelOrBlock = parsed.data.hostelOrBlock;
    if (parsed.data.studentId !== undefined) user.studentId = parsed.data.studentId;

    if (parsed.data.newPassword) {
      if (user.isDemo) {
        res.status(400).json({ error: 'Demo account passwords cannot be modified.' });
        return;
      }
      if (!parsed.data.currentPassword) {
        res.status(400).json({ error: 'Current password is required to set a new password.' });
        return;
      }
      const matches = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
      if (!matches) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    }

    await user.save();
    res.json({ user: serializeUser(user) });
  } catch {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

export default router;
