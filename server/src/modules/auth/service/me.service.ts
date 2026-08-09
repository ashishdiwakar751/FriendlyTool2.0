import { User } from '../../../models/user.model.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';

export class MeService {
  /**
   * Fetches current authenticated user profile from database.
   * Removes sensitive credentials and security fields before returning.
   * @param userId Authenticated user ID string.
   */
  public async getAuthenticatedUser(userId: string) {
    logger.info(`Fetching authenticated user details for user ID: ${userId}`);

    const user = await User.findById(userId).lean().exec();

    if (!user || user.isDeleted) {
      logger.warn(`Fetch authenticated user failed: User not found or soft-deleted for ID: ${userId}`);
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authenticated user no longer exists');
    }

    const {
      _id,
      password,
      refreshToken,
      tokens,
      secrets,
      emailVerificationToken,
      passwordResetToken,
      ...userData
    } = user as Record<string, any>;

    return {
      id: _id.toString(),
      ...userData,
    };
  }
}

export const meService = new MeService();
