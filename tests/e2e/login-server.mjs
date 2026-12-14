// Loopback-only browser fixture. Neither mode contacts an identity provider.
import {createServer} from 'node:http';
import {serveLeadersLogin} from '../../apps/api/src/leaders-login.mjs';

const enabled = process.argv[2] === 'enabled';
const server = createServer((req, res) => {
  if (enabled && req.url === '/auth/login') {
    res.end('Test sign-in request received');
  } else if (!serveLeadersLogin(req, res, req.url, enabled)) {
    res.writeHead(404).end();
  }
});
server.listen(0, '127.0.0.1', () => process.send(server.address().port));
process.on('disconnect', () => {
  server.close();
  server.closeAllConnections();
});
