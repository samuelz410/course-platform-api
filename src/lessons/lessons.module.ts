import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CoursesModule } from '../courses/courses.module';
import { AiSummarizerService } from './ai-summarizer.service';
import { LessonsController } from './lessons.controller';
import { LessonsService } from './lessons.service';

@Module({
  imports: [AuthModule, CoursesModule],
  controllers: [LessonsController],
  providers: [LessonsService, AiSummarizerService],
  exports: [LessonsService],
})
export class LessonsModule {}
