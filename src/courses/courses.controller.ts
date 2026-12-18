import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Roles } from '../auth/decorators/roles.decorator';
import { type AuthenticatedRequest, JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';
import { CoursesService, type PaginatedCoursesResult } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import type { Course } from './entities/course.entity';

interface UploadedThumbnailFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  findAll(@Query() query: QueryCoursesDto): PaginatedCoursesResult {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Course {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  create(
    @Body() dto: CreateCourseDto,
    @Req() req: AuthenticatedRequest,
  ): Course {
    if (!req.user?.sub) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.coursesService.create(dto, req.user.sub);
  }

  @Post(':id/thumbnail')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @UseInterceptors(
    FileInterceptor('thumbnail', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadThumbnail(
    @Param('id') id: string,
    @UploadedFile() file: UploadedThumbnailFile | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<Course> {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.coursesService.uploadThumbnail(
      id,
      file?.buffer,
      req.user.sub,
      req.user.role,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCourseDto,
    @Req() req: AuthenticatedRequest,
  ): Course {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.coursesService.update(id, dto, req.user.sub, req.user.role);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): { deletedId: string } {
    if (!req.user?.sub || !req.user?.role) {
      throw new UnauthorizedException('Invalid token payload');
    }
    return this.coursesService.remove(id, req.user.sub, req.user.role);
  }
}
