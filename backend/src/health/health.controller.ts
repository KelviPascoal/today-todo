import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PrismaService } from 'src/shared/prisma/prisma.service';

/**
 * Liveness / readiness probe (spec §42). Also pings the database so a
 * green /health means "API up AND can reach Postgres".
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOkResponse({
    schema: {
      example: {
        status: 'ok',
        database: 'up',
        timestamp: '2026-08-27T12:00:00.000Z',
      },
    },
  })
  async check(): Promise<{
    status: 'ok' | 'degraded';
    database: 'up' | 'down';
    timestamp: string;
  }> {
    let database: 'up' | 'down' = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }

    return {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
