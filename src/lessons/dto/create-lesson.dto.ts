import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateLessonDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  order: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(600)
  durationMinutes: number;
}
