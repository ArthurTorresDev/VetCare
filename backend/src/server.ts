import { app } from './app.js';
import { env } from './config/env.js';
import { db } from './database/db.js';
import { outboxWorker } from './services/outbox.worker.js';

if (!env.isTest) {
  const startServer = async () => {
    await db.connect();
    outboxWorker.start();
    app.listen(env.port, () => {
      console.log(`\n[VetCare API] Servidor rodando na porta ${env.port} (${env.nodeEnv})`);
      console.log('[Feriados Nacionais] Integração centralizada com a Brasil API e cache persistente pronta.');
    });
  };

  startServer().catch((error: unknown) => {
    console.error('[Server] API não iniciada. Verifique a conexão PostgreSQL configurada em DATABASE_URL.', error);
    process.exitCode = 1;
  });
}

export default app;
