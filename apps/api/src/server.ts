import 'dotenv/config';
import { connectToMongo } from './db/mongo.js';
import { createApiApp } from './app.js';

const port = Number(process.env.PORT ?? 4000);

async function bootstrap(): Promise<void> {
  const dbStatus = await connectToMongo();
  console.log(`[Persistence] ${dbStatus.status}`);

  const app = createApiApp();
  app.listen(port, () => {
    console.log(`[Jyotisham Express API] Listening on http://localhost:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Jyotisham Express API] Fatal startup error:', err);
  process.exit(1);
});
