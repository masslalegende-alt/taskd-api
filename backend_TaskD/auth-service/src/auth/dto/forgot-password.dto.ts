import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { NormalizeEmail } from '../../common/transforms.js';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'awa@example.com', format: 'email' })
  @NormalizeEmail()
  @IsString({ message: 'L email doit être du texte.' })
  @IsNotEmpty({ message: 'L email est obligatoire.' })
  @MaxLength(254, { message: 'L email ne peut pas dépasser 254 caractères.' })
  @IsEmail({}, { message: 'Veuillez saisir une adresse email valide.' })
  email!: string;
}
