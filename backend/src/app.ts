import express from 'express';
import { corsMiddleware } from './middleware/cors.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import apiRouter from './routes/index.js';

export const app = express();

// Confia no primeiro proxy reverso (Render, Vercel, etc.) para preservar IP real em req.ip
app.set('trust proxy', 1);

// Middlewares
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
