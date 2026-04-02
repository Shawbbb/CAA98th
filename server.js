const http = require('http');
const fs = require('fs/promises');
const path = require('path');

const rootDir = __dirname;
const dataDir = path.join(rootDir, 'data');
const dataFile = path.join(dataDir, 'invitees.json');
const host = '0.0.0.0';
const port = process.env.PORT || 3000;
let writeQueue = Promise.resolve();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

async function ensureDataFile() {
  await fs.mkdir(dataDir, { recursive: true });

  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, '[]\n', 'utf8');
  }
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });

    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8'
  });
  res.end(JSON.stringify(payload));
}

function sanitizeName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim();
}

async function appendInvitee(name) {
  const entry = {
    name,
    createdAt: new Date().toISOString()
  };

  writeQueue = writeQueue.then(async () => {
    const fileContent = await fs.readFile(dataFile, 'utf8');
    const invitees = JSON.parse(fileContent);

    invitees.push(entry);
    await fs.writeFile(dataFile, `${JSON.stringify(invitees, null, 2)}\n`, 'utf8');
  });

  await writeQueue;

  return entry;
}

async function serveStaticFile(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const relativePath = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const safePath = path.normalize(relativePath);

  if (safePath.startsWith('..')) {
    sendJson(res, 403, { message: 'Forbidden' });
    return;
  }

  const filePath = path.join(rootDir, safePath);

  try {
    const fileBuffer = await fs.readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mimeTypes[extension] || 'application/octet-stream'
    });
    res.end(fileBuffer);
  } catch {
    sendJson(res, 404, { message: 'Not found' });
  }
}

async function handleRequest(req, res) {
  if (req.method === 'POST' && req.url === '/api/invitations') {
    try {
      const body = await readJsonBody(req);
      const name = sanitizeName(body.name);

      if (!name) {
        sendJson(res, 400, { message: '姓名不能为空' });
        return;
      }

      if (name.length > 40) {
        sendJson(res, 400, { message: '姓名长度不能超过40个字符' });
        return;
      }

      const entry = await appendInvitee(name);
      sendJson(res, 201, {
        message: '保存成功',
        entry
      });
    } catch (error) {
      const statusCode = error.message === 'Invalid JSON' ? 400 : 500;
      const message = statusCode === 400 ? '请求格式不正确' : '服务器保存失败';
      sendJson(res, statusCode, { message });
    }
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    await serveStaticFile(req, res);
    return;
  }

  sendJson(res, 405, { message: 'Method not allowed' });
}

async function startServer() {
  await ensureDataFile();

  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch(() => {
      sendJson(res, 500, { message: '服务器异常' });
    });
  });

  server.listen(port, host, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});