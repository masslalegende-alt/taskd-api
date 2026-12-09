import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { InternalServiceGuard } from './internal-service.guard.js';
import { InternalService } from './internal.service.js';
import type { AuthenticatedRequest } from './session.guard.js';
import { SessionGuard } from './session.guard.js';

@Controller('internal')
export class InternalController {
  constructor(private readonly internal: InternalService) {}

  // Route réservée aux autres services : elle n'est pas dans le contrat frontend.
  @Get('session')
  @UseGuards(InternalServiceGuard, SessionGuard)
  async getSession(@Req() request: AuthenticatedRequest) {
    return this.internal.getSession(request.userId);
  }
}
