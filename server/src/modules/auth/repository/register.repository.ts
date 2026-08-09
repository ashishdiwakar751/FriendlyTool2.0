import { User } from '../../../models/user.model.js';
import { IUser } from '../../../interfaces/user.interface.js';

export class RegisterRepository {
  /**
   * Finds a user by their email address.
   * @param email Email address to search for.
   * @returns IUser document or null if not found.
   */
  public async findByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  /**
   * Creates and saves a new user record in MongoDB.
   * @param userData Partial user data containing name, email, password, etc.
   * @returns Newly created IUser document.
   */
  public async createUser(userData: Partial<IUser>): Promise<IUser> {
    const user = new User(userData);
    return user.save();
  }
}

export const registerRepository = new RegisterRepository();
