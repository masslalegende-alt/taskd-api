import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JsonContentTypeGuard } from '../common/json-content-type.guard.js';
import type { AuthenticatedRequest } from './session.guard.js';
import { SessionGuard } from './session.guard.js';
import { CreateJobProfileDto } from './dto/create-job-profile.dto.js';
import { JobProfileIdDto } from './dto/job-profile-id.dto.js';
import { UpdateJobProfileDto } from './dto/update-job-profile.dto.js';
import { JobProfileService } from './job-profile.service.js';

@Controller('me')
export class ProfileController {
  constructor(private readonly jobProfiles: JobProfileService) {}

  @Get('job-profiles')
  @UseGuards(SessionGuard)
  async list(@Req() request: AuthenticatedRequest) {
    return this.jobProfiles.list(request.userId);
  }

  @Post('job-profiles')
  @HttpCode(201)
  @UseGuards(SessionGuard, JsonContentTypeGuard)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateJobProfileDto,
  ) {
    return this.jobProfiles.create(request.userId, body.title);
  }

  @Patch('job-profiles/:job_profile_id')
  @UseGuards(SessionGuard, JsonContentTypeGuard)
  async update(
    @Req() request: AuthenticatedRequest,
    @Param() params: JobProfileIdDto,
    @Body() body: UpdateJobProfileDto,
  ) {
    return this.jobProfiles.update(
      request.userId,
      params.job_profile_id,
      body.title,
    );
  }

  @Delete('job-profiles/:job_profile_id')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async remove(
    @Req() request: AuthenticatedRequest,
    @Param() params: JobProfileIdDto,
  ): Promise<void> {
    await this.jobProfiles.remove(request.userId, params.job_profile_id);
  }
}
