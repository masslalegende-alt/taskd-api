import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  Equals,
  Matches,
  MaxLength,
  MinLength,
  registerDecorator,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NormalizeEmail, TrimString } from '../../common/transforms.js';

export type RequestedRole = 'delegator' | 'collaborator';

export class RegisterDto {
  @ApiProperty({ example: 'Houngbo', minLength: 2, maxLength: 100 })
  @TrimString()
  @IsString({ message: 'Le nom doit être du texte.' })
  @IsNotEmpty({ message: 'Le nom est obligatoire.' })
  @MinLength(2, { message: 'Le nom doit contenir au moins 2 caractères.' })
  @MaxLength(100, { message: 'Le nom ne peut pas dépasser 100 caractères.' })
  last_name!: string;

  @ApiProperty({ example: 'Aïcha Marie', minLength: 2, maxLength: 100 })
  @TrimString()
  @IsString({ message: 'Les prénoms doivent être du texte.' })
  @IsNotEmpty({ message: 'Les prénoms sont obligatoires.' })
  @MinLength(2, {
    message: 'Les prénoms doivent contenir au moins 2 caractères.',
  })
  @MaxLength(100, {
    message: 'Les prénoms ne peuvent pas dépasser 100 caractères.',
  })
  first_name!: string;

  @ApiProperty({ example: '+2290197123456', pattern: '^\\+[1-9]\\d{7,14}$' })
  @TrimString()
  @IsString({ message: 'Le téléphone doit être du texte.' })
  @IsNotEmpty({ message: 'Le téléphone est obligatoire.' })
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message: 'Format international requis (ex. +2290197123456).',
  })
  phone_number!: string;

  @ApiProperty({ example: 'aicha.houngbo@example.com', format: 'email' })
  @NormalizeEmail()
  @IsString({ message: "L'email doit être du texte." })
  @IsNotEmpty({ message: "L'email est obligatoire." })
  @MaxLength(254, { message: "L'email ne peut pas dépasser 254 caractères." })
  @IsEmail({}, { message: 'Veuillez saisir une adresse email valide.' })
  email!: string;

  @ApiProperty({
    example: 'Développeuse front-end',
    minLength: 2,
    maxLength: 100,
  })
  @TrimString()
  @IsString({ message: 'La profession doit être du texte.' })
  @IsNotEmpty({ message: 'La profession est obligatoire.' })
  @MinLength(2, {
    message: 'La profession doit contenir au moins 2 caractères.',
  })
  @MaxLength(100, {
    message: 'La profession ne peut pas dépasser 100 caractères.',
  })
  profession!: string;

  @ApiProperty({
    example: 'Motdepasse2026',
    format: 'password',
    minLength: 8,
    maxLength: 128,
  })
  @IsString({ message: 'Le mot de passe doit être du texte.' })
  @IsNotEmpty({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(8, {
    message: 'Le mot de passe doit contenir au moins 8 caractères.',
  })
  @MaxLength(128, {
    message: 'Le mot de passe ne peut pas dépasser 128 caractères.',
  })
  @MatchesRule(
    'passwordNeedsLetter',
    /\p{L}/u,
    'Le mot de passe doit contenir au moins une lettre.',
  )
  @MatchesRule(
    'passwordNeedsDigit',
    /\d/,
    'Le mot de passe doit contenir au moins un chiffre.',
  )
  password!: string;

  @ApiProperty({ enum: ['delegator', 'collaborator'], example: 'collaborator' })
  @IsString({ message: 'Le rôle doit être du texte.' })
  @IsNotEmpty({ message: 'Le rôle est obligatoire.' })
  @IsIn(['delegator', 'collaborator'], {
    message: 'Le rôle doit être delegator ou collaborator.',
  })
  role!: RequestedRole;

  @ApiProperty({ example: true })
  @IsBoolean({ message: "L'acceptation des CGU doit être un booléen." })
  @IsNotEmpty({ message: "L'acceptation des CGU est obligatoire." })
  @Equals(true, { message: 'Vous devez accepter les CGU.' })
  accept_cgu!: boolean;
}

function MatchesRule(
  name: string,
  pattern: RegExp,
  message: string,
): PropertyDecorator {
  return (target, propertyKey) => {
    registerDecorator({
      name,
      target: target.constructor,
      propertyName: propertyKey.toString(),
      options: { message },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && pattern.test(value);
        },
      },
    });
  };
}
