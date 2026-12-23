import express from 'express';
import zlib from 'node:zlib';
import { corsMiddleware } from './middleware/cors.middleware.js';
import { securityHeadersMiddleware } from './middleware/security-headers.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import apiRouter from './routes/index.js';

export const app = express();

app.disable('x-powered-by');
app.set('etag', 'strong');

// Confia no primeiro proxy reverso (Render, Vercel, etc.) para preservar IP real em req.ip
app.set('trust proxy', 1);

// Compressão Gzip assíncrona nativa para respostas JSON >= 1 KB (evita bloquear o event loop)
app.use((req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) return next();

  res.json = ((body: unknown) => {
    const serialized = JSON.stringify(body);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (serialized.length < 1024) {
      return res.send(serialized);
    }
    zlib.gzip(serialized, (err, compressed) => {
      if (res.headersSent) return;
      if (err) {
        res.send(serialized);
        return;
      }
      res.setHeader('Content-Encoding', 'gzip');
      res.append('Vary', 'Accept-Encoding');
      res.send(compressed);
    });
    return res;
  }) as typeof res.json;
  next();
});

// Middlewares de segurança e CORS
app.use(securityHeadersMiddleware);
app.use(corsMiddleware);

// Limite ampliado apenas na rota de upload de foto de perfil (base64 pode chegar a ~3 MB para uma imagem de 2 MB)
app.use('/api/users/me/foto', express.json({ limit: '10mb' }));

// Demais rotas mantêm limite conservador de 500 KB
app.use(express.json({ limit: '500kb' }));

// API Routes
app.use('/api', apiRouter);

// Global Error Handler
app.use(errorHandler);

export default app;
