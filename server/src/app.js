/**
 * app.js — Express Server Entrypoint
 * Serves public catalog API (/api/*) and static frontend files from client/ on a single origin.
 */

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { runMigrations } = require('./db/schema');
const { seedDatabase } = require('./db/seed');
const catalogRoutes = require('./routes/catalogRoutes');
const { notFoundApiHandler, errorHandler } = require('./middleware/errorHandler');

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_DIR = path.resolve(__dirname, '../../client');

const ROUTE_ALIASES = {
  '/shop': '/shop.html',
  '/product': '/product.html',
  '/cart': '/cart.html',
  '/checkout': '/checkout.html',
  '/order/success': '/order-success.html',
  '/about': '/pages/about.html',
  '/contact': '/pages/contact.html',
  '/shipping': '/pages/shipping.html',
  '/size-guide': '/pages/size-guide.html',
  '/journal': '/pages/journal.html',
  '/privacy': '/pages/privacy.html',
  '/terms': '/pages/terms.html'
};

async function startServer() {
  runMigrations();
  await seedDatabase({ onlyIfEmpty: true });

  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false
    })
  );

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
      credentials: true
    })
  );

  app.use(morgan('dev'));
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'ok' });
  });

  // Public API routes
  app.use('/api', catalogRoutes);

  // Unknown API endpoints return uniform JSON 404
  app.use('/api', notFoundApiHandler);

  // Extensionless clean page aliases
  Object.entries(ROUTE_ALIASES).forEach(([alias, target]) => {
    app.get(alias, (_req, res) => {
      res.sendFile(path.join(CLIENT_DIR, target));
    });
  });

  // Static frontend files
  app.use(
    express.static(CLIENT_DIR, {
      setHeaders: (res) => {
        if (process.env.NODE_ENV !== 'production') {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      }
    })
  );

  // 404 fallback for unknown HTML routes
  app.use((req, res) => {
    const ext = path.extname(req.path).toLowerCase();
    if (!ext || ext === '.html') {
      const notFoundPage = path.join(CLIENT_DIR, 'pages', '404.html');
      if (fs.existsSync(notFoundPage)) {
        return res.status(404).sendFile(notFoundPage);
      }
    }
    return res.status(404).type('text/plain').send('404 Not Found');
  });

  // Central error handler
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`VALENZO server running at http://localhost:${PORT}/`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
