import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { TrimString } from '../../common/transforms.js';

export class UpdateJobProfileDto {
  @ApiProperty({
    example: 'Développeur React',
    minLength: 3,
    maxLength: 80,
    required: false,
  })
  @IsOptional()
  @TrimString()
  @IsString({ message: 'Le titre doit être du texte.' })
  @IsNotEmpty({ message: 'Le titre est obligatoire.' })
  @MinLength(3, { message: 'Le titre doit contenir au moins 3 caractères.' })
  @MaxLength(80, { message: 'Le titre ne peut pas dépasser 80 caractères.' })
  title?: string;
}
