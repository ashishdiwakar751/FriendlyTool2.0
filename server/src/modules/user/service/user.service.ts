import { User } from '../../../models/user.model.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { logger } from '../../../utils/logger.js';

export class UserService {
  public async updateProfile(userId: string, data: Record<string, any>) {
    logger.info(`Updating user profile for user ID: ${userId}`);

    const allowedFields = ['name', 'phone', 'bio', 'location', 'website'];
    const updateData: Record<string, any> = {};

    for (const key of allowedFields) {
      if (data[key] !== undefined) {
        updateData[key] = data[key];
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser || updatedUser.isDeleted) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User profile not found');
    }

    return updatedUser;
  }

  public async getPreferences(userId: string) {
    const user = await User.findById(userId).select('theme language').lean().exec();
    if (!user) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
    }

    return {
      themeMode: user.theme || 'system',
      language: user.language || 'en',
      autoSave: true,
      defaultOutputFormat: 'pdf',
      compactView: false,
      enableAnimations: true,
      soundEffects: true,
    };
  }

  public async updatePreferences(userId: string, data: Record<string, any>) {
    const updateData: Record<string, any> = {};
    if (data.themeMode) updateData.theme = data.themeMode;
    if (data.language) updateData.language = data.language;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true }
    ).select('theme language').lean().exec();

    if (!user) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
    }

    return {
      themeMode: user.theme || 'system',
      language: user.language || 'en',
      autoSave: data.autoSave ?? true,
      defaultOutputFormat: data.defaultOutputFormat || 'pdf',
      compactView: data.compactView ?? false,
      enableAnimations: data.enableAnimations ?? true,
      soundEffects: data.soundEffects ?? true,
    };
  }

  public async updateAvatar(userId: string, avatarUrl: string) {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { profileImage: avatarUrl } },
      { new: true }
    ).select('profileImage').lean().exec();

    if (!user) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found');
    }

    return { avatarUrl: user.profileImage };
  }

  public async deleteAccount(userId: string) {
    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
          status: 'inactive',
        },
      },
      { new: true }
    );

    if (!user) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User account not found');
    }

    return { success: true, message: 'Account deleted successfully' };
  }
}

export const userService = new UserService();
