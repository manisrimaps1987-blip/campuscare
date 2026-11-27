import type { Request, Response, NextFunction } from 'express';
import { User, IUser } from '../models/User.ts';
import {
  verifyAuthToken,
  parseCookies,
  isValidCookieMutationOrigin,
} from '../utils/security.ts';
import { UserRole } from '../../src/shared/constants.ts';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  authToken?: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined;
    let authSource: 'bearer' | 'cookie' | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
      authSource = 'bearer';
    } else {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies.cc_token) {
        token = cookies.cc_token;
        authSource = 'cookie';
      }
    }

    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }

    if (
      authSource === 'cookie' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())
    ) {
      if (!isValidCookieMutationOrigin(req)) {
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }

    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Account unavailable or deactivated.' });
      return;
    }

    req.user = user;
    req.authToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}
