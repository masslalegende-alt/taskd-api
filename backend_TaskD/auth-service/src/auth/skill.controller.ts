import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from './session.guard.js';
import { SkillRepository } from './skill.repository.js';

@Controller('skills')
export class SkillController {
  constructor(private readonly skills: SkillRepository) {}

  @Get()
  @UseGuards(SessionGuard)
  async search(@Query('q') query?: string) {
    return this.skills.search(query);
  }
}
