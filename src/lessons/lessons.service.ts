import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CoursesService } from '../courses/courses.service';
import { InMemoryStore } from '../database/in-memory.store';
import { UserRole } from '../users/entities/user.entity';
import { AiSummarizerService } from './ai-summarizer.service';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import type { Lesson } from './entities/lesson.entity';

@Injectable()
export class LessonsService {
  constructor(
    private readonly store: InMemoryStore,
    private readonly coursesService: CoursesService,
    private readonly aiSummarizerService: AiSummarizerService,
  ) {}

  findByCourse(courseId: string): Lesson[] {
    this.coursesService.findOne(courseId);
    return Array.from(this.store.lessons.values())
      .filter((lesson) => lesson.courseId === courseId)
      .sort((a, b) => a.order - b.order);
  }

  findOne(id: string): Lesson {
    const lesson = this.store.lessons.get(id);
    if (!lesson) {
      throw new NotFoundException(`Lesson with ID "${id}" not found`);
    }
    return lesson;
  }

  create(
    courseId: string,
    dto: CreateLessonDto,
    actorId: string,
    actorRole: UserRole,
  ): Lesson {
    const course = this.coursesService.findOne(courseId);
    this.assertCourseOwnership(course.instructorId, actorId, actorRole);

    const now = new Date().toISOString();
    const lesson: Lesson = {
      id: randomUUID(),
      courseId,
      title: dto.title.trim(),
      content: dto.content.trim(),
      order: dto.order,
      durationMinutes: dto.durationMinutes,
      createdAt: now,
      updatedAt: now,
    };

    this.store.lessons.set(lesson.id, lesson);
    return lesson;
  }

  update(
    id: string,
    dto: UpdateLessonDto,
    actorId: string,
    actorRole: UserRole,
  ): Lesson {
    const lesson = this.findOne(id);
    const course = this.coursesService.findOne(lesson.courseId);
    this.assertCourseOwnership(course.instructorId, actorId, actorRole);

    const updated: Lesson = {
      ...lesson,
      title: dto.title !== undefined ? dto.title.trim() : lesson.title,
      content: dto.content !== undefined ? dto.content.trim() : lesson.content,
      order: dto.order ?? lesson.order,
      durationMinutes: dto.durationMinutes ?? lesson.durationMinutes,
      updatedAt: new Date().toISOString(),
    };

    this.store.lessons.set(id, updated);
    return updated;
  }

  remove(id: string, actorId: string, actorRole: UserRole): { deletedId: string } {
    const lesson = this.findOne(id);
    const course = this.coursesService.findOne(lesson.courseId);
    this.assertCourseOwnership(course.instructorId, actorId, actorRole);

    this.store.lessons.delete(id);
    return { deletedId: id };
  }

  async summarize(
    id: string,
    actorId: string,
    actorRole: UserRole,
  ): Promise<Lesson> {
    const lesson = this.findOne(id);
    const course = this.coursesService.findOne(lesson.courseId);
    this.assertCourseOwnership(course.instructorId, actorId, actorRole);

    const summary = await this.aiSummarizerService.summarizeLesson(
      lesson.title,
      lesson.content,
    );

    const updated: Lesson = {
      ...lesson,
      summary,
      updatedAt: new Date().toISOString(),
    };

    this.store.lessons.set(id, updated);
    return updated;
  }

  private assertCourseOwnership(
    instructorId: string,
    actorId: string,
    actorRole: UserRole,
  ): void {
    if (actorRole === UserRole.ADMIN) {
      return;
    }
    if (instructorId !== actorId) {
      throw new ForbiddenException(
        'You can only manage lessons in courses that you own',
      );
    }
  }
}
