import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import type { AuthenticatedRequest } from './session.guard.js';
import { SessionGuard } from './session.guard.js';

// Le contrat place /me à la racine de l'API, pas sous /auth : ce contrôleur n'a que cette route.
@Controller()
export class MeController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @UseGuards(SessionGuard)
  async me(@Req() request: AuthenticatedRequest) {
    return this.authService.me(request.userId);
  }
}
