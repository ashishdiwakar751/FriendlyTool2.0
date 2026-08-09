import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class RefreshRepository {
  /**
   * Finds a user by ID for token refresh checks.
   * @param userId MongoDB User ID string.
   * @returns IUser document or null if not found.
   */
  public async findById(userId: string): Promise<IUser | null> {
    return User.findById(userId).exec();
  }
}

export const refreshRepository = new RefreshRepository();
