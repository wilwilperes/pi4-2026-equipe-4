import type { Response } from '../../commons/response/response.js';
import type { AuthenticatedUser } from '../strategies/jwt.strategy.js';

export const LOGOUT_SERVICE_TOKEN = Symbol('ILogoutService');

export interface ILogoutService {
  logout(token: string, user?: AuthenticatedUser, ip?: string): Promise<Response<null>>;
}
