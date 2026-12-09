import {
  Body,
  Controller,
  Get,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JsonContentTypeGuard } from '../common/json-content-type.guard.js';
import type { AuthenticatedRequest } from './session.guard.js';
import { SessionGuard } from './session.guard.js';
import { CvService } from './cv.service.js';
import { SaveCvDto } from './dto/save-cv.dto.js';

@Controller('me')
export class CvController {
  constructor(private readonly cvs: CvService) {}

  @Get('cv')
  @UseGuards(SessionGuard)
  async get(@Req() request: AuthenticatedRequest) {
    return this.cvs.get(request.userId);
  }

  @Put('cv')
  @UseGuards(SessionGuard, JsonContentTypeGuard)
  async save(
    @Req() request: AuthenticatedRequest,
    @Body() body: SaveCvDto,
  ) {
    return this.cvs.save(request.userId, body);
  }
}
