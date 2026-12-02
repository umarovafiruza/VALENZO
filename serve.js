const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const CLIENT_DIR = path.join(__dirname, 'client');

console.log(`Starting server for directory: ${CLIENT_DIR}`);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

// Optional extensionless route aliases matching ProjectContex.md Section 5
const ROUTE_ALIASES = {
  '/': '/index.html',
  '/shop': '/shop.html',
  '/product': '/product.html',
  '/cart': '/cart.html',
  '/wishlist': '/wishlist.html',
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

const NO_CACHE_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0'
};

const server = http.createServer((req, res) => {
  let reqPath = decodeURI(req.url.split('?')[0]);
  if (ROUTE_ALIASES[reqPath]) {
    reqPath = ROUTE_ALIASES[reqPath];
  }

  const filePath = path.join(CLIENT_DIR, reqPath);

  // Security: prevent path traversal outside CLIENT_DIR
  if (!filePath.startsWith(CLIENT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('403 Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      const ext = path.extname(reqPath).toLowerCase();
      // Serve custom 404.html for HTML/page requests
      if (!ext || ext === '.html') {
        const notFoundPage = path.join(CLIENT_DIR, 'pages', '404.html');
        return fs.stat(notFoundPage, (nfErr, nfStats) => {
          if (!nfErr && nfStats.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...NO_CACHE_HEADERS });
            return fs.createReadStream(notFoundPage).pipe(res);
          }
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          return res.end('404 Not Found');
        });
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      ...NO_CACHE_HEADERS
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});
