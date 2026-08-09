import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class GoogleCallbackRepository {
  /**
   * Finds a user by their Google OAuth subject ID.
   * @param googleId Google OAuth subject ID.
   * @returns IUser document or null.
   */
  public async findByGoogleId(googleId: string): Promise<IUser | null> {
    return User.findOne({ googleId: googleId.trim() }).exec();
  }

  /**
   * Finds a user by their email address.
   * @param email Email address to search for.
   * @returns IUser document or null.
   */
  public async findByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  /**
   * Creates a new user record associated with Google OAuth.
   * @param userData Partial user data from Google profile.
   * @returns Newly created IUser document.
   */
  public async createGoogleUser(userData: Partial<IUser>): Promise<IUser> {
    const user = new User({
      ...userData,
      email: userData.email?.toLowerCase().trim(),
      loginProvider: 'google',
      isVerified: true,
      emailVerifiedAt: new Date(),
      status: 'active',
    });
    return user.save();
  }

  /**
   * Links a Google ID and profile image to an existing user account.
   * @param userId User ID string.
   * @param googleId Google OAuth subject ID.
   * @param profileImage Optional profile image URL.
   * @returns Updated IUser document or null.
   */
  public async linkGoogleAccount(
    userId: string,
    googleId: string,
    profileImage?: string
  ): Promise<IUser | null> {
    const updateData: Partial<IUser> = {
      googleId: googleId.trim(),
      isVerified: true,
      emailVerifiedAt: new Date(),
      loginProvider: 'google',
    };

    if (profileImage) {
      updateData.profileImage = profileImage.trim();
    }

    return User.findByIdAndUpdate(userId, { $set: updateData }, { new: true }).exec();
  }

  /**
   * Updates the lastLogin timestamp for a user.
   * @param userId User ID string.
   * @returns Updated IUser document or null.
   */
  public async updateLastLogin(userId: string): Promise<IUser | null> {
    return User.findByIdAndUpdate(userId, { $set: { lastLogin: new Date() } }, { new: true }).exec();
  }
}

export const googleCallbackRepository = new GoogleCallbackRepository();
