import { config } from './config/env';
import { bootstrapServer } from './server';

async function bootstrap(): Promise<void> {
  const app = await bootstrapServer();
  await app.listen(config.port, config.host);
  console.log(`JAz Store API listening on ${config.host}:${config.port} (${config.nodeEnv})`);
}

bootstrap();
