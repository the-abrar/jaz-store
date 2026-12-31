import type { IncomingMessage, ServerResponse } from 'http';
import { bootstrapServer } from '../src/server';

type VercelRequest = IncomingMessage & { body?: unknown; query?: unknown; cookies?: unknown };
type VercelResponse = ServerResponse & {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => VercelResponse;
};

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const app = await bootstrapServer();
  const instance = app.getHttpAdapter().getInstance();
  return instance(req, res);
}
