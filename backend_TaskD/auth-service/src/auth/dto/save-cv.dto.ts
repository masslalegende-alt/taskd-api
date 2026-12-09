import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { MAX_CV_BIOGRAPHY } from '../../common/constants.js';
import { TrimString } from '../../common/transforms.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export class ExperienceInputDto {
  @ApiProperty({ example: 'Développeuse React chez TaskD' })
  @TrimString()
  @IsString({ message: 'Le nom doit être du texte.' })
  @IsNotEmpty({ message: 'Le nom est obligatoire.' })
  @MaxLength(150, { message: 'Le nom ne peut pas dépasser 150 caractères.' })
  name!: string;

  @ApiProperty({ example: '2022-03', description: 'YYYY-MM' })
  @Matches(MONTH_PATTERN, {
    message: 'La date de début doit être au format AAAA-MM.',
  })
  start_date!: string;

  @ApiPropertyOptional({ example: '2024-06', description: 'YYYY-MM, null = en cours' })
  @IsOptional()
  @Matches(MONTH_PATTERN, {
    message: 'La date de fin doit être au format AAAA-MM.',
  })
  end_date!: string | null;

  @ApiPropertyOptional({ example: 'Conception d interfaces accessibles' })
  @IsOptional()
  @IsString({ message: 'L activité doit être du texte.' })
  activity?: string;
}

export class CvSkillInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'L identifiant de compétence doit être un UUID.' })
  skill_id!: string;

  @ApiPropertyOptional({ example: 'Intégration des maquettes' })
  @IsOptional()
  @TrimString()
  @IsString({ message: 'La fonction doit être du texte.' })
  @MaxLength(150, { message: 'La fonction ne peut pas dépasser 150 caractères.' })
  function?: string;
}

export class SaveCvDto {
  @ApiProperty({ example: 'Développeuse front-end' })
  @TrimString()
  @IsString({ message: 'La fonction doit être du texte.' })
  @IsNotEmpty({ message: 'La fonction est obligatoire.' })
  @MaxLength(120, { message: 'La fonction ne peut pas dépasser 120 caractères.' })
  function!: string;

  @ApiPropertyOptional({ maxLength: MAX_CV_BIOGRAPHY })
  @IsOptional()
  @IsString({ message: 'La biographie doit être du texte.' })
  @MaxLength(MAX_CV_BIOGRAPHY, {
    message: 'La biographie ne peut pas dépasser 2000 caractères.',
  })
  biography?: string;

  @ApiPropertyOptional({ type: [ExperienceInputDto] })
  @IsOptional()
  @IsArray({ message: 'Les expériences doivent être une liste.' })
  @ValidateNested({ each: true })
  @Type(() => ExperienceInputDto)
  experiences?: ExperienceInputDto[];

  @ApiPropertyOptional({ type: [CvSkillInputDto] })
  @IsOptional()
  @IsArray({ message: 'Les compétences doivent être une liste.' })
  @ValidateNested({ each: true })
  @Type(() => CvSkillInputDto)
  skills?: CvSkillInputDto[];
}
