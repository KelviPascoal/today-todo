import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppConfigService } from './shared/config/app-config.service';
import { CLIENT_ID_HEADER } from './shared/client-id/client-id.constants';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    // Nest's own logger; format is enough to see request/error/startup (spec §45).
    logger: ['error', 'warn', 'log'],
  });

  const config = app.get(AppConfigService);
  const logger = new Logger('Bootstrap');

  // Scoped CORS — the frontend origin(s) from config, never "*" (spec §43).
  app.enableCors({
    origin: config.corsOrigins,
    allowedHeaders: ['Content-Type', CLIENT_ID_HEADER],
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // Payload validation is done entirely with per-route Zod pipes (spec §28),
  // so no global class-validator ValidationPipe is registered.

  app.enableShutdownHooks();

  // Swagger — used to exercise the API before frontend integration (spec §41).
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Today Todo API')
    .setDescription(
      'REST API for the Today Todo daily kanban. All task endpoints require ' +
        `the "${CLIENT_ID_HEADER}" header.`,
    )
    .setVersion('0.1.0')
    .addGlobalParameters({
      name: CLIENT_ID_HEADER,
      in: 'header',
      required: true,
      schema: { type: 'string' },
      description: 'Client identifier generated and stored by the frontend',
    })
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(config.port);
  logger.log(`API listening on http://localhost:${config.port} (${config.nodeEnv})`);
  logger.log(`Swagger UI at http://localhost:${config.port}/docs`);
}

void bootstrap();
