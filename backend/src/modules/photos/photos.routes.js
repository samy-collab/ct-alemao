import { Router } from 'express';
import { uploadLimiter } from '../../middlewares/rateLimit.js';
import { photoUpload } from '../../middlewares/upload.js';
import { validate } from '../../middlewares/validate.js';
import { idParam } from '../../utils/schemas.js';
import { photosController as c } from './photos.controller.js';
import { photoListSchema, photoMetaSchema } from './photos.schemas.js';

export const photosRoutes = Router()
  .get('/', validate(photoListSchema, 'query'), c.list)
  .post('/', uploadLimiter, photoUpload, c.upload)
  .get('/:id/file', validate(idParam, 'params'), c.file)
  .put('/:id', validate(idParam, 'params'), validate(photoMetaSchema), c.update)
  .delete('/:id', validate(idParam, 'params'), c.remove);
