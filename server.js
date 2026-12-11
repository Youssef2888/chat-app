import http from 'http';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = 3001;

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  const file = urlPath === '/' ? './public/index.html' : './public' + urlPath;

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = file.split('.').pop();
    const type = ext === 'html' ? 'text/html'
      : ext === 'js' ? 'text/javascript'
      : ext === 'css' ? 'text/css'
      : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

function broadcast(payload) {
  const msg = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(msg);
  }
}

wss.on('connection', (socket, req) => {
  const username = new URL(req.url, 'http://localhost').searchParams.get('username');

  broadcast({ type: 'system', text: username + ' joined' });

  socket.on('message', (data) => {
    let parsed;
    try {
      parsed = JSON.parse(data.toString());
    } catch {
      return;
    }
    broadcast({ type: 'chat', username: parsed.username, text: parsed.text });
  });

  socket.on('close', () => {
    broadcast({ type: 'system', text: username + ' left' });
  });
});

server.listen(PORT, () => {
  console.log('Chat server running at http://localhost:3001');
});
