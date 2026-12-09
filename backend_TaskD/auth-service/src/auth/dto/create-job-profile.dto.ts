import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { TrimString } from '../../common/transforms.js';

export class CreateJobProfileDto {
  @ApiProperty({ example: 'Développeur front-end', minLength: 3, maxLength: 80 })
  @TrimString()
  @IsString({ message: 'Le titre doit être du texte.' })
  @IsNotEmpty({ message: 'Le titre est obligatoire.' })
  @MinLength(3, { message: 'Le titre doit contenir au moins 3 caractères.' })
  @MaxLength(80, { message: 'Le titre ne peut pas dépasser 80 caractères.' })
  title!: string;
}
