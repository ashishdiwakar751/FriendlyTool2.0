import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class LoginRepository {
  /**
   * Finds a user by their email address, explicitly selecting the password field.
   * @param email Email address to search for.
   * @returns IUser document or null if not found.
   */
  public async findByEmailWithPassword(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim() }).select('+password').exec();
  }

  /**
   * Updates user document fields by user ID.
   * @param userId User ID string.
   * @param updateFields Partial fields to update.
   * @returns Updated IUser document or null.
   */
  public async updateUser(userId: string, updateFields: Partial<IUser>): Promise<IUser | null> {
    return User.findByIdAndUpdate(userId, { $set: updateFields }, { new: true }).exec();
  }
}

export const loginRepository = new LoginRepository();
