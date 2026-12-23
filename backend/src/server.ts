import { app } from './app.js';
import { env } from './config/env.js';
import { db } from './database/db.js';
import { outboxWorker } from './services/outbox.worker.js';

if (!env.isTest) {
  const startServer = async () => {
    await db.connect();
    outboxWorker.start();
    const server = app.listen(env.port, () => {
      console.log(`\n[VetCare API] Servidor rodando na porta ${env.port} (${env.nodeEnv})`);
      console.log('[Feriados Nacionais] Integração centralizada com a Brasil API e cache persistente pronta.');
    });

    let shuttingDown = false;
    const shutdown = (signal: NodeJS.Signals) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.info(`[VetCare API] Sinal ${signal} recebido. Encerrando graciosamente...`);

      outboxWorker.stop();

      const forceExitTimer = setTimeout(() => {
        console.error('[VetCare API] Tempo limite de encerramento atingido. Finalizando processo.');
        process.exit(1);
      }, 10_000);
      forceExitTimer.unref();

      server.close((err) => {
        clearTimeout(forceExitTimer);
        if (err) {
          console.error('[VetCare API] Erro ao encerrar servidor HTTP:', err);
          process.exit(1);
        }
        console.info('[VetCare API] Servidor HTTP encerrado com sucesso.');
        process.exit(0);
      });
    };

    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));
  };

  startServer().catch((error: unknown) => {
    console.error('[Server] API não iniciada. Verifique a conexão PostgreSQL configurada em DATABASE_URL.', error);
    process.exitCode = 1;
  });
}

export default app;
