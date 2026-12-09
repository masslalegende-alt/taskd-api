import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import {
  PublicProfileParamsDto,
  PublicProfileQueryDto,
} from './dto/public-profile.dto.js';
import { PublicProfileService } from './public-profile.service.js';
import type { AuthenticatedRequest } from './session.guard.js';
import { SessionGuard } from './session.guard.js';

@Controller('collaborators')
export class PublicProfileController {
  constructor(private readonly publicProfiles: PublicProfileService) {}

  @Get(':user_id/profile')
  @UseGuards(SessionGuard)
  async get(
    @Req() request: AuthenticatedRequest,
    @Param() params: PublicProfileParamsDto,
    @Query() query: PublicProfileQueryDto,
  ) {
    return this.publicProfiles.get(request.userId, params.user_id, {
      taskId: query.task_id,
    });
  }
}
