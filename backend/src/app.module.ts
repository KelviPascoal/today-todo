import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppConfigModule } from './shared/config/app-config.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter';
import { HealthModule } from './health/health.module';

/**
 * Composition root. Wiring only — no business logic (spec §19/§24).
 * The Tasks feature module is added in the next commit.
 */
@Module({
  imports: [AppConfigModule, PrismaModule, HealthModule],
  providers: [
    // One global filter normalizes every error into the standard envelope.
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
