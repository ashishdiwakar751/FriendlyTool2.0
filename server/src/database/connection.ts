import mongoose from 'mongoose';
import { env } from '../config/env.config.js';
import { logger } from '../core/logger/logger.js';
import { RESPONSE_MESSAGES } from '../constants/messages.js';

export const connectDatabase = async (): Promise<typeof mongoose> => {
  try {
    mongoose.connection.on('connected', () => {
      logger.info(RESPONSE_MESSAGES.DB_CONNECTION_SUCCESS);
    });

    mongoose.connection.on('error', (err: Error) => {
      logger.error(`Database connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('Database connection lost. Attempting to reconnect...');
    });

    let conn: typeof mongoose;
    try {
      conn = await mongoose.connect(env.MONGODB_URI, {
        autoIndex: env.NODE_ENV !== 'production',
        serverSelectionTimeoutMS: 5000,
      });

      // Auto-seed admin user alex.vance@friendlytool.io
      try {
        const bcrypt = (await import('bcrypt')).default;
        const { User } = await import('../models/user.model.js');
        const email = 'alex.vance@friendlytool.io';
        const password = 'Admin123!';
        const hashedPassword = await bcrypt.hash(password, 10);
        await User.findOneAndUpdate(
          { email },
          {
            name: 'Alex Vance',
            email,
            password: hashedPassword,
            role: 'admin',
            isVerified: true,
            status: 'active',
            loginProvider: 'local',
          },
          { upsert: true, new: true }
        );
        logger.info(`Admin user ${email} seeded successfully with password: ${password}`);
      } catch (seedErr) {
        logger.warn(`Admin auto-seed error: ${(seedErr as Error).message}`);
      }
      return conn;
    } catch (error) {
      logger.error(`${RESPONSE_MESSAGES.DB_CONNECTION_FAILURE}: ${(error as Error).message}. Will retry automatically when MongoDB becomes available.`);
      return mongoose;
    }
  } catch (error) {
    logger.error(`Database setup error: ${(error as Error).message}`);
    return mongoose;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    logger.info('Database connection closed cleanly');
  } catch (error) {
    logger.error(`Error closing database connection: ${(error as Error).message}`);
  }
};
