import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsIn, IsString } from 'class-validator';

export type ActiveRole = 'delegator' | 'collaborator';

export class ActiveRoleDto {
  @ApiProperty({
    enum: ['delegator', 'collaborator'],
    example: 'collaborator',
  })
  @IsDefined()
  @IsString({ message: 'Le rôle actif doit être du texte.' })
  @IsIn(['delegator', 'collaborator'], {
    message: 'Le rôle actif doit être delegator ou collaborator.',
  })
  activeRole: ActiveRole;
}
