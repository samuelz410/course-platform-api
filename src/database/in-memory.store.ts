import { Injectable } from '@nestjs/common';
import { Course } from '../courses/entities/course.entity';
import { Lesson } from '../lessons/entities/lesson.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class InMemoryStore {
  public readonly users = new Map<string, User>();
  public readonly courses = new Map<string, Course>();
  public readonly lessons = new Map<string, Lesson>();
}
