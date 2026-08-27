import { Module } from '@nestjs/common';
import { AppConfigModule } from './shared/config/app-config.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { HealthModule } from './health/health.module';

/**
 * Composition root. Wiring only — no business logic (spec §19/§24).
 * The Tasks feature module and the global error filter are added in
 * later commits.
 */
@Module({
  imports: [AppConfigModule, PrismaModule, HealthModule],
})
export class AppModule {}
