import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class JobProfileIdDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'L identifiant du profil doit être un UUID.' })
  job_profile_id!: string;
}
