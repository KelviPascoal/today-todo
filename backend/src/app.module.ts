import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AppConfigModule } from './shared/config/app-config.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter';
import { HealthModule } from './health/health.module';
import { TasksModule } from './modules/tasks/tasks.module';

/**
 * Composition root. Wiring only — no business logic (spec §19/§24).
 *
 *   Presentation (controllers)
 *        -> Application (use cases)
 *        -> Domain (entities, services, repository interface)
 *        <- Infrastructure (Prisma repository) provides the implementation
 */
@Module({
  imports: [AppConfigModule, PrismaModule, HealthModule, TasksModule],
  providers: [
    // One global filter normalizes every error into the standard envelope.
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
