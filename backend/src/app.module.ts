import { Module } from '@nestjs/common';
import { AppConfigModule } from './shared/config/app-config.module';
import { HealthModule } from './health/health.module';

/**
 * Composition root. Wiring only — no business logic (spec §19/§24).
 * Feature modules (Prisma, Tasks, error filter) are added in later commits.
 */
@Module({
  imports: [AppConfigModule, HealthModule],
})
export class AppModule {}
