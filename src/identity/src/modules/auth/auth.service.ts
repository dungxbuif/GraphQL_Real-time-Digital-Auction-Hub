import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthService {
  private readonly secret = (() => {
    const val = process.env.JWT_SECRET;
    if (process.env.NODE_ENV === 'production' && (!val || val === 'secret')) {
      throw new Error('FATAL: JWT_SECRET environment variable is missing or insecure in production mode!');
    }
    return val || 'secret';
  })();

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  issueToken(payload: any): string {
    return jwt.sign(payload, this.secret, { expiresIn: '1h' });
  }

  verifyToken(token: string): any {
    try {
      return jwt.verify(token, this.secret);
    } catch {
      return null;
    }
  }
}
