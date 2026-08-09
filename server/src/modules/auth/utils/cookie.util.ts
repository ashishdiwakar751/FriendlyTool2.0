import { Response, CookieOptions } from 'express';
import { AUTH_CONSTANTS, DEFAULT_COOKIE_OPTIONS } from '../constants/auth.constants.js';

export class CookieUtil {
  public static setAccessTokenCookie(res: Response, token: string, customOptions?: CookieOptions): void {
    const options: CookieOptions = {
      ...DEFAULT_COOKIE_OPTIONS,
      maxAge: AUTH_CONSTANTS.TOKEN_EXPIRATION_MS.ACCESS_TOKEN,
      ...customOptions,
    };

    res.cookie(AUTH_CONSTANTS.COOKIES.ACCESS_TOKEN_NAME, token, options);
  }

  public static setRefreshTokenCookie(res: Response, token: string, customOptions?: CookieOptions): void {
    const options: CookieOptions = {
      ...DEFAULT_COOKIE_OPTIONS,
      maxAge: AUTH_CONSTANTS.TOKEN_EXPIRATION_MS.REFRESH_TOKEN,
      ...customOptions,
    };

    res.cookie(AUTH_CONSTANTS.COOKIES.REFRESH_TOKEN_NAME, token, options);
  }

  public static clearAuthCookies(res: Response): void {
    const clearOptions: CookieOptions = {
      ...DEFAULT_COOKIE_OPTIONS,
      maxAge: 0,
    };

    res.clearCookie(AUTH_CONSTANTS.COOKIES.ACCESS_TOKEN_NAME, clearOptions);
    res.clearCookie(AUTH_CONSTANTS.COOKIES.REFRESH_TOKEN_NAME, clearOptions);
  }
}
