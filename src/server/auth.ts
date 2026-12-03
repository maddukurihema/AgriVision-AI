import crypto from 'node:crypto';
import { Request, Response, NextFunction, Router } from 'express';
import jwt from 'jsonwebtoken';
import { and, desc, eq, gt } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { passwordResets, users } from '../db/schema.ts';
import { getOrCreateGoogleUser, getUserByEmail, getUserById } from '../db/users.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET
    : EPHEMERAL_FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function signAppToken(user: { id: number; uid: string; email: string }): string {
  return jwt.sign(
    {
      sub: user.uid,
      dbUserId: user.id,
      email: user.email,
      type: 'agrivision_jwt',
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  farmLocation: string | null;
  primaryCrops: string | null;
  authProvider: string;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Missing bearer token.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Empty token.' });
  }

  // 1. Try Firebase ID token verification first (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || `${decoded.uid}@firebase.local`;
    const dbUser = await getOrCreateGoogleUser(decoded.uid, email, decoded.name);
    req.authUser = {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      fullName: dbUser.fullName,
      farmLocation: dbUser.farmLocation,
      primaryCrops: dbUser.primaryCrops,
      authProvider: dbUser.authProvider,
    };
    return next();
  } catch {
    // Fall through to app JWT check
  }

  // 2. Try AgriVision server-issued JWT (Email/Password Sign-In)
  try {
    const payload = jwt.verify(token, getJwtSecret()) as {
      dbUserId?: number;
      type?: string;
    };
    if (payload.type !== 'agrivision_jwt' || typeof payload.dbUserId !== 'number') {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
    const dbUser = await getUserById(payload.dbUserId);
    if (!dbUser) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    req.authUser = {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      fullName: dbUser.fullName,
      farmLocation: dbUser.farmLocation,
      primaryCrops: dbUser.primaryCrops,
      authProvider: dbUser.authProvider,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const authRouter = Router();

authRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, fullName, farmLocation, primaryCrops } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide your full name.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const uid = `local_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: fullName.trim(),
        farmLocation: typeof farmLocation === 'string' && farmLocation.trim() ? farmLocation.trim() : 'Guntur, Andhra Pradesh',
        primaryCrops: typeof primaryCrops === 'string' && primaryCrops.trim() ? primaryCrops.trim() : 'Tomato, Rice, Chilli',
        passwordHash,
        authProvider: 'email',
      })
      .returning();

    const user = inserted[0];
    const token = signAppToken({ id: user.id, uid: user.uid, email: user.email });

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        farmLocation: user.farmLocation,
        primaryCrops: user.primaryCrops,
        authProvider: user.authProvider,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Unable to complete registration. Please try again.' });
  }
});

authRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await getUserByEmail(normalizedEmail);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAppToken({ id: user.id, uid: user.uid, email: user.email });
    return res.json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        farmLocation: user.farmLocation,
        primaryCrops: user.primaryCrops,
        authProvider: user.authProvider,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

authRouter.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await getUserByEmail(normalizedEmail);

    if (!user || user.authProvider !== 'email') {
      return res.json({
        message: 'If an email-registered account exists for this address, a verification code has been issued.',
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const resetCodeHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await db.insert(passwordResets).values({
      email: normalizedEmail,
      resetCodeHash,
      expiresAt,
      used: false,
    });

    const isDevPreview = process.env.NODE_ENV !== 'production';
    return res.json({
      message: isDevPreview
        ? 'Verification code generated (preview mode — email delivery is not configured).'
        : 'If an email-registered account exists for this address, a verification code has been issued.',
      ...(isDevPreview ? { previewCode: code } : {}),
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Unable to process password reset request.' });
  }
});

authRouter.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const { email, code, newPassword } = req.body ?? {};
    if (
      typeof email !== 'string' ||
      typeof code !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 8
    ) {
      return res.status(400).json({
        error: 'Valid email, 6-digit verification code, and password (8+ characters) are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const codeHash = crypto.createHash('sha256').update(code.trim()).digest('hex');

    const matching = await db
      .select()
      .from(passwordResets)
      .where(
        and(
          eq(passwordResets.email, normalizedEmail),
          eq(passwordResets.resetCodeHash, codeHash),
          eq(passwordResets.used, false),
          gt(passwordResets.expiresAt, new Date())
        )
      )
      .orderBy(desc(passwordResets.createdAt))
      .limit(1);

    if (!matching.length) {
      return res.status(400).json({ error: 'Invalid or expired verification code.' });
    }

    const passwordHash = hashPassword(newPassword);
    await db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.email, normalizedEmail));

    await db
      .update(passwordResets)
      .set({ used: true })
      .where(eq(passwordResets.id, matching[0].id));

    return res.json({ message: 'Password updated successfully. You may now sign in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: 'Unable to reset password.' });
  }
});

authRouter.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  return res.json({ user: req.authUser });
});

authRouter.put('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const { fullName, farmLocation, primaryCrops } = req.body ?? {};
    const updates: Partial<{ fullName: string; farmLocation: string; primaryCrops: string }> = {};

    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      updates.fullName = fullName.trim();
    }
    if (typeof farmLocation === 'string' && farmLocation.trim().length >= 2) {
      updates.farmLocation = farmLocation.trim();
    }
    if (typeof primaryCrops === 'string' && primaryCrops.trim().length >= 2) {
      updates.primaryCrops = primaryCrops.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid profile fields provided.' });
    }

    const updated = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();

    const user = updated[0];
    return res.json({
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        farmLocation: user.farmLocation,
        primaryCrops: user.primaryCrops,
        authProvider: user.authProvider,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ error: 'Failed to update farmer profile.' });
  }
});
