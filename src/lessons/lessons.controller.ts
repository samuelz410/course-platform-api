import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { type AuthenticatedRequest, JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';
import type { Lesson } from './entities/lesson.entity';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { LessonsService } from './lessons.service';

@Controller()
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get('courses/:courseId/lessons')
  findByCourse(@Param('courseId') courseId: string): Lesson[] {
    return this.lessonsService.findByCourse(courseId);
  }

  @Post('courses/:courseId/lessons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  create(
    @Param('courseId') courseId: string,
    @Body() dto: CreateLessonDto,
    @Req() req: AuthenticatedRequest,
  ): Lesson {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.lessonsService.create(courseId, dto, req.user.sub, req.user.role);
  }

  @Get('lessons/:id')
  findOne(@Param('id') id: string): Lesson {
    return this.lessonsService.findOne(id);
  }

  @Patch('lessons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateLessonDto,
    @Req() req: AuthenticatedRequest,
  ): Lesson {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.lessonsService.update(id, dto, req.user.sub, req.user.role);
  }

  @Delete('lessons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): { deletedId: string } {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.lessonsService.remove(id, req.user.sub, req.user.role);
  }

  @Post('lessons/:id/summarize')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  async summarize(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Lesson> {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.lessonsService.summarize(id, req.user.sub, req.user.role);
  }
}
