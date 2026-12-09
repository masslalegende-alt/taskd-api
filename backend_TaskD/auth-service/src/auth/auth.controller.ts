import {
  Body,
  Controller,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JsonContentTypeGuard } from '../common/json-content-type.guard.js';
import { ActiveRoleDto } from './dto/active-role.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { AuthService } from './auth.service.js';
import { EmailVerificationService } from './email-verification.service.js';
import { PasswordResetService } from './password-reset.service.js';
import type { AuthenticatedRequest } from './session.guard.js';
import { SessionGuard } from './session.guard.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  @Post('register')
  @UseGuards(JsonContentTypeGuard)
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.register(body);
    this.setSessionCookie(response, result.sessionToken);
    return result.user;
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(JsonContentTypeGuard)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(body);
    this.setSessionCookie(response, result.sessionToken);
    return result.user;
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async logout(@Req() request: AuthenticatedRequest, @Res() response: Response) {
    await this.authService.logout(request.sessionToken);
    response
      .clearCookie('taskd_session', this.sessionCookieOptions())
      .status(204)
      .send();
  }

  @Post('password/forgot')
  @HttpCode(202)
  @UseGuards(JsonContentTypeGuard)
  async forgotPassword(@Body() body: ForgotPasswordDto): Promise<void> {
    await this.passwordResetService.forgot(body);
  }

  @Post('password/reset')
  @HttpCode(204)
  @UseGuards(JsonContentTypeGuard)
  async resetPassword(@Body() body: ResetPasswordDto): Promise<void> {
    await this.passwordResetService.reset(body);
  }

  @Post('email/verify')
  @HttpCode(204)
  @UseGuards(JsonContentTypeGuard)
  async verifyEmail(@Body() body: VerifyEmailDto): Promise<void> {
    await this.emailVerificationService.verify(body);
  }

  // Une seule route : les sept alias n'étaient pas dans le contrat et
  // multipliaient les façades d'accès à la même règle métier.
  @Patch('active-role')
  @UseGuards(SessionGuard, JsonContentTypeGuard)
  async setActiveRole(
    @Req() request: AuthenticatedRequest,
    @Body() body: ActiveRoleDto,
  ) {
    return this.authService.setActiveRole(request.userId, body.activeRole);
  }

  private setSessionCookie(response: Response, token: string): void {
    response.cookie('taskd_session', token, this.sessionCookieOptions());
  }

  private sessionCookieOptions() {
    return {
      httpOnly: true,
      // Secure en production seulement : en local, le navigateur refuserait d'envoyer le cookie en HTTP.
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    };
  }
}
