import {readFileSync} from 'node:fs';

const website = 'https://ebbykay.github.io/gracehillassembly/';
export const loginCss = readFileSync(new URL('./leaders-login.css', import.meta.url), 'utf8');
const landscape = readFileSync(new URL('./gracehill-dusk.svg', import.meta.url));

const icons = {
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  refresh: '<path d="M20 4v6h-6m6 0a8.5 8.5 0 1 0 0 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>'
};

function icon(name) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

export function renderLeadersLogin({enabled = false} = {}) {
  const action = enabled ? `
    <form method="post" action="/auth/login">
      <button class="primary" type="submit">${icon('lock')} Sign in securely ${icon('next')}</button>
    </form>` : `
    <p class="status" role="status">${icon('info')} Staff sign-in is not activated yet.</p>
    <a class="primary" href="/admin/login">${icon('refresh')} Check again</a>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Admin Portal | Gracehill Assembly</title>
  <link rel="stylesheet" href="/admin/login.css">
  <link rel="icon" href="/admin/gracehill_logo.jpg">
</head>
<body>
  <main>
    <header class="identity">
      <p class="name">Gracehill Assembly</p>
      <p class="values">Fellowship <span>Discipleship</span> Transformation</p>
    </header>
    <div class="panel">
      <a class="back" href="${website}">${icon('back')} Back to church website</a>
      <section aria-labelledby="title">
        <img class="mark" src="/admin/gracehill_logo.jpg" alt="Gracehill Assembly" width="98" height="98">
        <p class="label">Staff access</p>
        <h1 id="title">Admin Portal</h1>
        <p class="intro">${enabled
          ? 'Use your staff account to sign in to the Gracehill Command Centre.'
          : 'The Gracehill Command Centre is reserved for authorised staff.'}</p>
        ${action}
        <p class="help">Need help? <a href="${website}contact.html">Contact the church office ${icon('external')}</a></p>
      </section>
    </div>
  </main>
</body>
</html>`;
}

const loginPaths = new Set(['/admin/login', '/admin/login.css', '/admin/gracehill_logo.jpg', '/admin/gracehill-dusk.svg']);

export function serveLeadersLogin(req, res, path, enabled = false, providerOrigin = '') {
  if (!loginPaths.has(path)) return false;
  const signInPage = enabled && path === '/admin/login';
  // A same-origin POST needs its Origin header. Chromium also checks the 303 destination.
  const provider = signInPage && providerOrigin ? ' ' + providerOrigin : '';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', signInPage ? 'same-origin' : 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', `default-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'${provider}; frame-ancestors 'none'; base-uri 'none'`);
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end();
    return true;
  }

  res.statusCode = 200;
  if (path === '/admin/gracehill_logo.jpg') {
    const bytes = readFileSync(new URL('../../../assets/branding/gracehill_logo.jpg', import.meta.url));
    const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    res.setHeader('Content-Type', png ? 'image/png' : 'image/jpeg');
    res.end(bytes);
  } else if (path === '/admin/gracehill-dusk.svg') {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.end(landscape);
  } else if (path === '/admin/login.css') {
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    res.end(loginCss);
  } else {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(renderLeadersLogin({enabled}));
  }
  return true;
}
