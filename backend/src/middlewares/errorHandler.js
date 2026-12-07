import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(AppError.notFound('Rota não encontrada.'));
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `Arquivo maior que ${env.MAX_UPLOAD_MB} MB.` : 'Upload inválido.';
    return res.status(400).json({ error: msg });
  }
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Requisição muito grande.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
  if (err?.code === '23505') return res.status(409).json({ error: 'Registro já existe.' });
  if (err?.code === '23514' || err?.code === '22P02') return res.status(400).json({ error: 'Dados inválidos.' });

  // hazard: internal messages and stack traces can reveal schema or paths; log them, never return them.
  console.error(`[erro] ${req.method} ${req.originalUrl}`, err);
  return res.status(500).json({ error: 'Erro interno. Tente novamente.' });
}
