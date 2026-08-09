import { logger } from '../../../utils/logger.js';

export class LogoutService {
  /**
   * Handles domain logic for logging out a user.
   * @param userId The ID of the authenticated user logging out.
   */
  public async logoutUser(userId?: string): Promise<void> {
    logger.info(`User logout operation processed for user ID: ${userId ?? 'unknown'}`);
  }
}

export const logoutService = new LogoutService();
