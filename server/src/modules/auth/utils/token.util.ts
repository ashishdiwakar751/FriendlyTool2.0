import crypto from 'crypto';

export class TokenUtil {
  public static generateRandomToken(byteLength: number = 32): string {
    return crypto.randomBytes(byteLength).toString('hex');
  }

  public static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  public static compareTokens(tokenA: string, tokenB: string): boolean {
    const bufferA = Buffer.from(tokenA);
    const bufferB = Buffer.from(tokenB);

    if (bufferA.length !== bufferB.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufferA, bufferB);
  }
}
