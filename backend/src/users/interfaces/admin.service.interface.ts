import { Response } from '../../commons/response/response.js';
import type { UploadedFileDto } from '../../commons/utils/uploaded-file.dto.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { UpdateUserDto } from '../DTOs/update-user.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';

export const ADMIN_SERVICE_TOKEN = Symbol('IAdminService');

export interface IAdminService {
  createUser(dto: CreateUserDto): Promise<Response<UserResponse>>;
  getAllUsers(): Promise<Response<UserResponse[]>>;
  updateUser(id: string, dto: UpdateUserDto): Promise<Response<UserResponse>>;
  updatePhoto(id: string, file?: UploadedFileDto): Promise<Response<UserResponse>>;
  deletePhoto(id: string): Promise<Response<UserResponse>>;
  deactivateUser(id: string): Promise<Response<UserResponse>>;
  reactivateUser(id: string): Promise<Response<UserResponse>>;
}
