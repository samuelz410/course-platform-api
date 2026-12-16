import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { InMemoryStore } from '../database/in-memory.store';
import { SafeUser, User, UserRole } from './entities/user.entity';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly saltRounds = 10;

  constructor(private readonly store: InMemoryStore) {}

  async onModuleInit(): Promise<void> {
    if (this.store.users.size === 0) {
      await this.create({
        name: 'System Admin',
        email: 'admin@courseplatform.com',
        password: 'Password123!',
        role: UserRole.ADMIN,
      });
      await this.create({
        name: 'Dr. Selam Instructor',
        email: 'instructor@courseplatform.com',
        password: 'Password123!',
        role: UserRole.INSTRUCTOR,
      });
      await this.create({
        name: 'Abebe Student',
        email: 'student@courseplatform.com',
        password: 'Password123!',
        role: UserRole.STUDENT,
      });
    }
  }

  sanitize(user: User): SafeUser {
    const { passwordHash: _ignored, ...safeUser } = user;
    return safeUser;
  }

  async create(input: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
  }): Promise<SafeUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, this.saltRounds);
    const user: User = {
      id: randomUUID(),
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: input.role ?? UserRole.STUDENT,
      createdAt: new Date().toISOString(),
    };

    this.store.users.set(user.id, user);
    return this.sanitize(user);
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const normalizedEmail = email.trim().toLowerCase();
    for (const user of this.store.users.values()) {
      if (user.email === normalizedEmail) {
        return user;
      }
    }
    return undefined;
  }

  async findById(id: string): Promise<SafeUser> {
    const user = this.store.users.get(id);
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }
    return this.sanitize(user);
  }

  findAll(): SafeUser[] {
    return Array.from(this.store.users.values()).map((u) => this.sanitize(u));
  }
}


