import { randomUUID } from 'crypto';
import { registerRepository, RegisterRepository } from '../repository/register.repository.js';
import { PasswordUtil } from '../utils/password.util.js';
import { JwtUtil } from '../utils/jwt.util.js';
import { RegisterInput } from '../validators/auth.schema.js';
import { IUser } from '../../../interfaces/user.interface.js';
import { ApiError } from '../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';

export interface RegisteredUserResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    isVerified: boolean;
    isPremium: boolean;
    loginProvider: string;
    createdAt: Date;
    updatedAt: Date;
  };
  accessToken: string;
  refreshToken: string;
}

export class RegisterService {
  constructor(private readonly repository: RegisterRepository = registerRepository) {}

  /**
   * Registers a new user account after checking for duplicate email, hashing password, and issuing JWT tokens.
   * @param input Validated registration input payload containing name, email, and password.
   * @returns Sanitized registered user data and authentication tokens.
   */
  public async registerUser(input: RegisterInput): Promise<RegisteredUserResponse> {
    const normalizedEmail = input.email.toLowerCase().trim();

    // Check duplicate email
    const existingUser = await this.repository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        'User with this email address already exists'
      );
    }

    // Hash password using existing password.util.ts
    const hashedPassword = await PasswordUtil.hash(input.password);

    // Save user using repository pattern
    const newUser: Partial<IUser> = {
      name: input.name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'user',
      status: 'active',
      loginProvider: 'local',
      isVerified: false,
      isPremium: false,
      failedLoginAttempts: 0,
      isDeleted: false,
    };

    const savedUser = await this.repository.createUser(newUser);
    const userIdStr = savedUser._id.toString();

    // Generate Access and Refresh Tokens for auto-login after registration
    const accessToken = JwtUtil.generateAccessToken({
      userId: userIdStr,
      email: savedUser.email,
      role: savedUser.role,
      status: savedUser.status,
    });

    const refreshToken = JwtUtil.generateRefreshToken({
      userId: userIdStr,
      tokenId: randomUUID(),
    });

    // Transform and return sanitized user response with tokens
    return {
      user: {
        id: userIdStr,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        status: savedUser.status,
        isVerified: savedUser.isVerified,
        isPremium: savedUser.isPremium,
        loginProvider: savedUser.loginProvider,
        createdAt: savedUser.createdAt,
        updatedAt: savedUser.updatedAt,
      },
      accessToken,
      refreshToken,
    };
  }
}

export const registerService = new RegisterService();

