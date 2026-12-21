import { Inject, Injectable } from '@nestjs/common';
import { IAdminUseCases } from '../ports/admin-use-cases.port';
import {
  ADMIN_REPOSITORY,
  IAdminRepository,
} from '../ports/admin.repository.port';

@Injectable()
export class AdminUseCases implements IAdminUseCases {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly adminRepository: IAdminRepository
  ) {}

  getUsers() {
    return this.adminRepository.getUsers();
  }

  getInvitations() {
    return this.adminRepository.getPendingInvitations();
  }
}
