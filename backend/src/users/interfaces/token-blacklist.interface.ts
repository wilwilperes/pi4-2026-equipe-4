export const TOKEN_BLACKLIST_TOKEN = Symbol('ITokenBlacklist');

export interface ITokenBlacklist {
  revoke(jti: string, ttlSeconds: number): Promise<void>;
  isRevoked(jti: string): Promise<boolean>;
}
