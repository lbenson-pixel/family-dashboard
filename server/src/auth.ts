import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export type Role = 'parent' | 'child';

export interface AuthPayload {
  userId: number;
  email: string;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthPayload;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Login required' });
    return;
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as unknown as Partial<AuthPayload>;
    req.user = {
      userId: payload.userId as number,
      email: payload.email as string,
      role: payload.role === 'parent' ? 'parent' : 'child',
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireRole(role: Role) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.user?.role !== role) {
      res.status(403).json({ error: 'Your account is not allowed to do that' });
      return;
    }
    next();
  };
}