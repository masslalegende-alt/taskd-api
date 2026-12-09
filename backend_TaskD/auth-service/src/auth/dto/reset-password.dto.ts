import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'jeton-reçu-par-email' })
  @IsString({ message: 'Le jeton doit être du texte.' })
  @IsNotEmpty({ message: 'Le jeton est obligatoire.' })
  token!: string;

  @ApiProperty({ example: 'Motdepasse2026', format: 'password' })
  @IsString({ message: 'Le mot de passe doit être du texte.' })
  @IsNotEmpty({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(8, {
    message: 'Le mot de passe doit contenir au moins 8 caractères.',
  })
  @MaxLength(128, {
    message: 'Le mot de passe ne peut pas dépasser 128 caractères.',
  })
  @Matches(/\p{L}/u, {
    message: 'Le mot de passe doit contenir au moins une lettre.',
  })
  @Matches(/\d/, {
    message: 'Le mot de passe doit contenir au moins un chiffre.',
  })
  new_password!: string;
}
