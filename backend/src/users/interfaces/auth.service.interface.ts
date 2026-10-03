import { Response } from '../../commons/response/response.js';
import { UserResponse } from '../DTOs/user-response.dto.js';

export const AUTH_SERVICE_TOKEN = Symbol('IAuthService');

export interface IAuthService {
  me(userId: string): Promise<Response<UserResponse>>;
}
