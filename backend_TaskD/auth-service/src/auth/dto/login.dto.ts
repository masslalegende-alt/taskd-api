import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NormalizeEmail } from '../../common/transforms.js';

export class LoginDto {
  @ApiProperty({ example: 'aicha.houngbo@example.com', format: 'email' })
  @NormalizeEmail()
  @IsString({ message: "L'identifiant doit être du texte." })
  @IsNotEmpty({ message: "L'identifiant est obligatoire." })
  @MinLength(1, { message: "L'identifiant est obligatoire." })
  @MaxLength(254, {
    message: "L'identifiant ne peut pas dépasser 254 caractères.",
  })
  identifier!: string;

  @ApiProperty({
    example: 'Motdepasse2026',
    format: 'password',
    maxLength: 128,
  })
  @IsString({ message: 'Le mot de passe doit être du texte.' })
  @IsNotEmpty({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(1, { message: 'Le mot de passe est obligatoire.' })
  @MaxLength(128, {
    message: 'Le mot de passe ne peut pas dépasser 128 caractères.',
  })
  password!: string;
}
