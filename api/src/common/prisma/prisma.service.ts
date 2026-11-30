import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const log = new Logger('PrismaQuery');

export function attachQueryLog(prisma: PrismaClient): void {
  if (process.env.PRISMA_QUERY_LOG !== '1') return;
  (prisma as any).$use(async (params: any, next: any) => {
    const t0 = Date.now();
    try {
      return await next(params);
    } finally {
      const ms = Date.now() - t0;
      const slow = ms > 50;
      if (slow || process.env.PRISMA_QUERY_LOG_ALL === '1') {
        log.warn(
          `${params.model}.${params.action} ${ms}ms${slow ? ' SLOW' : ''} ${JSON.stringify(params.args ?? {}).slice(0, 200)}`,
        );
      }
    }
  });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super(
      process.env.NODE_ENV === 'test'
        ? { datasources: { db: { url: process.env.TEST_DATABASE_URL } } }
        : undefined,
    );
    attachQueryLog(this);
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
