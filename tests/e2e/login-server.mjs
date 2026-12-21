// Loopback-only browser fixture. No mode contacts an identity provider.
import {createServer} from 'node:http';
import {serveLeadersLogin} from '../../apps/api/src/leaders-login.mjs';

import {createCommandCentreWorkspace} from '../../apps/api/src/command-centre-workspace.mjs';
import {createProgrammeWorkspace} from '../../apps/api/src/programme-workspace.mjs';
import {createOperationsWorkspace} from '../../apps/api/src/operations-workspace.mjs';
import {createEnquiryWorkspace} from '../../apps/api/src/enquiry-workspace.mjs';

const enabled = process.argv[2] === 'enabled';
const fixture = {
  resolvePrincipal: async () => ({subject: 'fixture', roles: ['membership', 'editor', 'enquiry_officer']}),
  store: {list: async () => []},
  assets: {}
};
const workspaces = process.argv[2] === 'signed-in'
  ? [createCommandCentreWorkspace({resolvePrincipal: fixture.resolvePrincipal}),
     createProgrammeWorkspace(fixture), createOperationsWorkspace(fixture), createEnquiryWorkspace(fixture)]
  : [];
const server = createServer(async (req, res) => {
  if (workspaces.length) {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const url = new URL(req.url, origin);
    if (url.pathname === '/auth/logout') {
      const ok = req.method === 'POST' && req.headers.origin === origin;
      res.writeHead(ok ? 200 : 403).end(ok ? 'Signed out' : 'Origin rejected');
      return;
    }
    for (const handler of workspaces) {
      if (await handler(req, res, url, status => res.writeHead(status).end())) return;
    }
  }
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
