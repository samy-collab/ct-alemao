import { clearAuthCookies, COOKIE, randomToken, setAuthCookies, setCsrfCookie } from '../../utils/tokens.js';
import { usersService } from '../users/users.service.js';
import { authService } from './auth.service.js';

async function startSession(res, session, status = 200) {
  setAuthCookies(res, session.accessToken, session.refreshToken);
  setCsrfCookie(res, randomToken(32));
  res.status(status).json({ user: await usersService.getProfile(session.userId) });
}

export const authController = {
  csrf(_req, res) {
    setCsrfCookie(res, randomToken(32));
    res.status(204).end();
  },
  async register(req, res) {
    await startSession(res, await authService.register(req.body, req.get('user-agent')), 201);
  },
  async login(req, res) {
    await startSession(res, await authService.login(req.body, req.get('user-agent')));
  },
  async refresh(req, res) {
    try {
      await startSession(res, await authService.refresh(req.cookies?.[COOKIE.refresh], req.get('user-agent')));
    } catch (err) {
      clearAuthCookies(res);
      throw err;
    }
  },
  async logout(req, res) {
    await authService.logout(req.cookies?.[COOKIE.refresh]);
    clearAuthCookies(res);
    res.status(204).end();
  },
  async me(req, res) {
    res.json({ user: await usersService.getProfile(req.userId) });
  },
};
