import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { sniffImage } from '../../middlewares/upload.js';
import { AppError } from '../../utils/AppError.js';
import { stripJpegMetadata } from '../../utils/imageMeta.js';
import { workoutsRepository } from '../workouts/workouts.repository.js';
import { photosRepository as repo } from './photos.repository.js';

export const UPLOAD_ROOT = path.resolve(env.UPLOAD_DIR);

/** invariant: stored names are server-generated UUIDs, and the resolved path must stay inside UPLOAD_ROOT. */
function filePath(storedName) {
  const full = path.resolve(UPLOAD_ROOT, storedName);
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) throw AppError.forbidden();
  return full;
}

async function assertOwnWorkout(userId, workoutId) {
  if (workoutId && !(await workoutsRepository.findById(userId, workoutId))) {
    throw AppError.badRequest('Treino não encontrado para vincular a foto.');
  }
}

export const photosService = {
  async list(userId, filters) {
    return (await repo.list(userId, filters)).map(repo.toDto);
  },

  async upload(userId, file, meta) {
    if (!file) throw AppError.badRequest('Selecione uma imagem.');
    const kind = sniffImage(file.buffer);
    if (!kind) throw AppError.badRequest('O arquivo não é uma imagem JPG, PNG ou WEBP válida.');
    await assertOwnWorkout(userId, meta.workoutId);
    const data = kind.mime === 'image/jpeg' ? stripJpegMetadata(file.buffer) : file.buffer;
    const storedName = `${crypto.randomUUID()}.${kind.ext}`;
    await fs.mkdir(UPLOAD_ROOT, { recursive: true });
    await fs.writeFile(filePath(storedName), data, { mode: 0o600, flag: 'wx' });
    try {
      const row = await repo.insert(userId, {
        workoutId: meta.workoutId, storedName, mimeType: kind.mime, sizeBytes: data.length,
        caption: meta.caption, takenOn: meta.takenOn ?? new Date().toISOString().slice(0, 10),
      });
      return repo.toDto(row);
    } catch (err) {
      await fs.unlink(filePath(storedName)).catch(() => {});
      throw err;
    }
  },

  async fileFor(userId, id) {
    const photo = await repo.findById(userId, id);
    if (!photo) throw AppError.notFound('Foto não encontrada.');
    return { path: filePath(photo.stored_name), mime: photo.mime_type };
  },

  async update(userId, id, meta) {
    await assertOwnWorkout(userId, meta.workoutId);
    const current = await repo.findById(userId, id);
    if (!current) throw AppError.notFound('Foto não encontrada.');
    const row = await repo.update(userId, id, { ...meta, takenOn: meta.takenOn ?? current.taken_on });
    return repo.toDto(row);
  },

  async remove(userId, id) {
    const stored = await repo.remove(userId, id);
    if (!stored) throw AppError.notFound('Foto não encontrada.');
    await this.unlinkFiles([stored]);
  },

  storedNamesOf: (userId) => repo.storedNamesOf(userId),
  async unlinkFiles(names) {
    await Promise.all(names.map((n) => fs.unlink(filePath(n)).catch(() => {})));
  },
};
