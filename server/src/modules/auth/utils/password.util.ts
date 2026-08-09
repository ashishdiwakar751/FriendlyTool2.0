import bcrypt from 'bcrypt';
import { AUTH_CONSTANTS } from '../constants/auth.constants.js';

export class PasswordUtil {
  public static async hash(
    plainTextPassword: string,
    saltRounds: number = AUTH_CONSTANTS.BCRYPT_SALT_ROUNDS
  ): Promise<string> {
    return bcrypt.hash(plainTextPassword, saltRounds);
  }

  public static async compare(
    plainTextPassword: string,
    hashedPassword?: string | null
  ): Promise<boolean> {
    if (!plainTextPassword || !hashedPassword) {
      return false;
    }
    return bcrypt.compare(plainTextPassword, hashedPassword);
  }
}
