import { Injectable } from '@nestjs/common';
import { User } from '../users/entities/user.entity';

@Injectable()
export class InMemoryStore {
  public readonly users = new Map<string, User>();
}