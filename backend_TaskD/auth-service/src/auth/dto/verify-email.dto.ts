import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({ example: 'jeton-reçu-par-email' })
  @IsString({ message: 'Le jeton doit être du texte.' })
  @IsNotEmpty({ message: 'Le jeton est obligatoire.' })
  token!: string;
}
