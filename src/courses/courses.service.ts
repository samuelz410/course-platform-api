import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { InMemoryStore } from '../database/in-memory.store';
import { UserRole } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import type { Course } from './entities/course.entity';
import { validateAndProcessThumbnail } from './utils/image-validation.util';

export interface PaginatedCoursesResult {
  items: Course[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class CoursesService implements OnModuleInit {
  private readonly uploadsDir = path.join(process.cwd(), 'uploads', 'thumbnails');

  constructor(
    private readonly store: InMemoryStore,
    private readonly usersService: UsersService,
  ) {}

  async onModuleInit(): Promise<void> {
    await fs.mkdir(this.uploadsDir, { recursive: true });

    if (this.store.courses.size === 0) {
      const instructor = await this.usersService.findByEmail(
        'instructor@courseplatform.com',
      );
      const ownerId = instructor?.id ?? 'seed-instructor-id';

      const now = new Date().toISOString();
      const seedCourses: Course[] = [
        {
          id: randomUUID(),
          title: 'NestJS Backend Engineering Foundations',
          description:
            'Build modular, secure REST APIs with validation pipes, guards, interceptors, and clean architecture.',
          category: 'Backend Development',
          instructorId: ownerId,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: randomUUID(),
          title: 'TypeScript & System Design Essentials',
          description:
            'Master strict typing, domain modeling, error handling, and scalable service boundaries.',
          category: 'Software Architecture',
          instructorId: ownerId,
          createdAt: now,
          updatedAt: now,
        },
      ];

      for (const course of seedCourses) {
        this.store.courses.set(course.id, course);
      }
    }
  }

  create(dto: CreateCourseDto, instructorId: string): Course {
    const now = new Date().toISOString();
    const course: Course = {
      id: randomUUID(),
      title: dto.title.trim(),
      description: dto.description.trim(),
      category: dto.category.trim(),
      instructorId,
      createdAt: now,
      updatedAt: now,
    };

    this.store.courses.set(course.id, course);
    return course;
  }

  findAll(query: QueryCoursesDto): PaginatedCoursesResult {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const searchTerm = query.search?.trim().toLowerCase();

    let allCourses = Array.from(this.store.courses.values());

    if (searchTerm) {
      allCourses = allCourses.filter(
        (course) =>
          course.title.toLowerCase().includes(searchTerm) ||
          course.description.toLowerCase().includes(searchTerm) ||
          course.category.toLowerCase().includes(searchTerm),
      );
    }

    const total = allCourses.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const startIndex = (safePage - 1) * limit;
    const items = allCourses.slice(startIndex, startIndex + limit);

    return {
      items,
      meta: {
        total,
        page: safePage,
        limit,
        totalPages,
      },
    };
  }

  findOne(id: string): Course {
    const course = this.store.courses.get(id);
    if (!course) {
      throw new NotFoundException(`Course with ID "${id}" not found`);
    }
    return course;
  }

  update(
    id: string,
    dto: UpdateCourseDto,
    actorId: string,
    actorRole: UserRole,
  ): Course {
    const course = this.findOne(id);
    this.assertCanManageCourse(course, actorId, actorRole);

    const updated: Course = {
      ...course,
      title: dto.title !== undefined ? dto.title.trim() : course.title,
      description:
        dto.description !== undefined
          ? dto.description.trim()
          : course.description,
      category:
        dto.category !== undefined ? dto.category.trim() : course.category,
      updatedAt: new Date().toISOString(),
    };

    this.store.courses.set(id, updated);
    return updated;
  }

  async uploadThumbnail(
    id: string,
    fileBuffer: Buffer | undefined,
    actorId: string,
    actorRole: UserRole,
  ): Promise<Course> {
    const course = this.findOne(id);
    this.assertCanManageCourse(course, actorId, actorRole);

    const filename = `${course.id}-${Date.now()}.webp`;
    const outputPath = path.join(this.uploadsDir, filename);

    await validateAndProcessThumbnail(fileBuffer, outputPath);

    if (course.thumbnailUrl) {
      const previousName = path.basename(course.thumbnailUrl);
      const previousPath = path.join(this.uploadsDir, previousName);
      await fs.unlink(previousPath).catch(() => undefined);
    }

    const updated: Course = {
      ...course,
      thumbnailUrl: `/uploads/thumbnails/${filename}`,
      updatedAt: new Date().toISOString(),
    };

    this.store.courses.set(id, updated);
    return updated;
  }

  remove(id: string, actorId: string, actorRole: UserRole): { deletedId: string } {
    const course = this.findOne(id);
    this.assertCanManageCourse(course, actorId, actorRole);

    if (course.thumbnailUrl) {
      const fileName = path.basename(course.thumbnailUrl);
      void fs.unlink(path.join(this.uploadsDir, fileName)).catch(() => undefined);
    }

    this.store.courses.delete(id);
    return { deletedId: id };
  }

  private assertCanManageCourse(
    course: Course,
    actorId: string,
    actorRole: UserRole,
  ): void {
    if (actorRole === UserRole.ADMIN) {
      return;
    }
    if (course.instructorId !== actorId) {
      throw new ForbiddenException(
        'You can only modify or delete courses that you own',
      );
    }
  }
}
