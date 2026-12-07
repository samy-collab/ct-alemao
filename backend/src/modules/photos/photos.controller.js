import { photoMetaSchema } from './photos.schemas.js';
import { photosService as s } from './photos.service.js';
import { AppError } from '../../utils/AppError.js';

export const photosController = {
  list: async (req, res) => res.json({ items: await s.list(req.userId, req.query) }),
  async upload(req, res) {
    // why: multipart fields only exist after multer runs, so they are validated here, not in a route middleware.
    const meta = photoMetaSchema.safeParse(req.body ?? {});
    if (!meta.success) throw AppError.badRequest(meta.error.issues[0].message);
    res.status(201).json(await s.upload(req.userId, req.file, meta.data));
  },
  async file(req, res) {
    const f = await s.fileFor(req.userId, req.params.id);
    res.set({
      'Content-Type': f.mime,
      'Cache-Control': 'private, max-age=3600',
      'Content-Disposition': 'inline',
      'Content-Security-Policy': "default-src 'none'",
    });
    res.sendFile(f.path, { dotfiles: 'deny', headers: { 'Content-Type': f.mime } });
  },
  update: async (req, res) => res.json(await s.update(req.userId, req.params.id, req.body)),
  remove: async (req, res) => { await s.remove(req.userId, req.params.id); res.status(204).end(); },
};
