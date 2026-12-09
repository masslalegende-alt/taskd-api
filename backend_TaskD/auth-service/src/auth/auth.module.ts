import { Module } from '@nestjs/common';
import { JsonContentTypeGuard } from '../common/json-content-type.guard.js';
import { DatabaseModule } from '../database/database.module.js';
import { CvController } from './cv.controller.js';
import { CvRepository } from './cv.repository.js';
import { CvService } from './cv.service.js';
import { EmailVerificationRepository } from './email-verification.repository.js';
import { EmailVerificationService } from './email-verification.service.js';
import { InMemoryEmailSender } from './email-sender.js';
import { InternalController } from './internal.controller.js';
import { InternalService } from './internal.service.js';
import { InternalServiceGuard } from './internal-service.guard.js';
import { JobProfileRepository } from './job-profile.repository.js';
import { JobProfileService } from './job-profile.service.js';
import { LoginAttemptsRepository } from './login-attempts.repository.js';
import { OfferContactClient } from './offer-contact.client.js';
import { OfferCounterClient } from './offer-counter.client.js';
import { OfferStatsClient } from './offer-stats.client.js';
import { PasswordResetRepository } from './password-reset.repository.js';
import { PasswordResetService } from './password-reset.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { MeController } from './me.controller.js';
import { ProfileController } from './profile.controller.js';
import { PublicProfileController } from './public-profile.controller.js';
import { PublicProfileRepository } from './public-profile.repository.js';
import { PublicProfileService } from './public-profile.service.js';
import { SessionGuard } from './session.guard.js';
import { SessionsService } from './sessions.service.js';
import { SkillController } from './skill.controller.js';
import { SkillRepository } from './skill.repository.js';
import { UsersRepository } from './users.repository.js';

@Module({
  imports: [DatabaseModule],
  controllers: [
    AuthController,
    CvController,
    InternalController,
    MeController,
    ProfileController,
    PublicProfileController,
    SkillController,
  ],
  providers: [
    AuthService,
    CvRepository,
    CvService,
    EmailVerificationRepository,
    EmailVerificationService,
    InMemoryEmailSender,
    InternalService,
    InternalServiceGuard,
    JobProfileRepository,
    JobProfileService,
    LoginAttemptsRepository,
    OfferContactClient,
    OfferCounterClient,
    OfferStatsClient,
    PasswordResetRepository,
    PasswordResetService,
    PublicProfileRepository,
    PublicProfileService,
    UsersRepository,
    SessionsService,
    SkillRepository,
    SessionGuard,
    JsonContentTypeGuard,
  ],
  exports: [SessionGuard, SessionsService],
})
export class AuthModule {}
