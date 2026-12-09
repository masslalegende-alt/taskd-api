import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class PublicProfileParamsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'L identifiant du collaborateur doit être un UUID.' })
  user_id!: string;
}

export class PublicProfileQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'L identifiant de la tâche doit être un UUID.' })
  task_id?: string;
}
