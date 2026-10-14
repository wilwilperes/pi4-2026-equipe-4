import type { Response } from '../../commons/response/response.js';

export const LOGOUT_SERVICE_TOKEN = Symbol('ILogoutService');

export interface ILogoutService {
  logout(token: string): Promise<Response<null>>;
}
