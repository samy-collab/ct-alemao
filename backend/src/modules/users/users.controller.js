import { clearAuthCookies } from '../../utils/tokens.js';
import { photosService } from '../photos/photos.service.js';
import { usersService } from './users.service.js';

export const usersController = {
  async update(req, res) {
    res.json({ user: await usersService.updateProfile(req.userId, req.body) });
  },
  async changePassword(req, res) {
    await usersService.changePassword(req.userId, req.body);
    clearAuthCookies(res);
    res.status(204).end();
  },
  async remove(req, res) {
    const files = await photosService.storedNamesOf(req.userId);
    await usersService.deleteAccount(req.userId, req.body.password);
    await photosService.unlinkFiles(files);
    clearAuthCookies(res);
    res.status(204).end();
  },
};
