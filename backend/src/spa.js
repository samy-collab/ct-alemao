import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';

/** Serves the built React app (production) with a CSP tailored to the SPA. */
export function mountSpa(app, distDir) {
  const index = path.join(distDir, 'index.html');
  if (!fs.existsSync(index)) return false;
  const spaHeaders = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"],
        imgSrc: ["'self'", 'blob:', 'data:'], connectSrc: ["'self'"], objectSrc: ["'none'"],
        baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"],
      },
    },
  });
  app.use(spaHeaders, express.static(distDir, { index: false, maxAge: '7d', immutable: true }));
  // why: client-side routes (/treinos/123) must resolve to index.html on a hard refresh.
  app.get(/^(?!\/api\/).*/, spaHeaders, (_req, res) => res.set('Cache-Control', 'no-cache').sendFile(index));
  return true;
}
