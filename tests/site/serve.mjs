import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

const types = new Map([
  ['practice.html', 'text/html'],
  ['book/mark.svg', 'image/svg+xml'],
  ['book/cover.webp', 'image/webp'],
  ['book/navigation.css', 'text/css'],
  ['bank.html', 'text/html'],
  ['book/reading.css', 'text/css'],
  ['book/appearance.js', 'text/javascript'],
  ['book/hello-money/en.html', 'text/html'],
  ['book/hello-money/ru.html', 'text/html'],
  ['book/hello-money/de.html', 'text/html'],
  ['book/hello-money/sandwich.webp', 'image/webp'],
  ['book/hello-money/coffee.webp', 'image/webp'],
  ['book/hello-money/terminal.webp', 'image/webp'],
  ['styles.css', 'text/css'],
  ['cases.js', 'text/javascript'],
  ['lessons.js', 'text/javascript'],
  ['course.js', 'text/javascript'],
  ['java-runner.js', 'text/javascript'],
  ['java-worker.js', 'text/javascript'],
]);

for (const language of ['', 'de/', 'ru/']) {
  for (const section of ['', 'java-backend/', 'java-backend/zero/']) {
    types.set(language + section + 'index.html', 'text/html');
  }
}

export async function serve(port, root = resolve(import.meta.dirname, '../..')) {
  const server = createServer(async (request, response) => {
    const route = /^\/fintech-from-zero\/([^?]*)/.exec(request.url);
    const file = route && (route[1] === '' || route[1].endsWith('/') ? route[1] + 'index.html' : route[1]);
    if (!types.has(file)) return response.writeHead(404).end();

    try {
      const body = await readFile(resolve(root, file));
      const type = types.get(file);
      response.writeHead(200, { 'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type }).end(body);
    } catch (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

if (import.meta.main) {
  await serve(8000);
  console.log('Preview at http://127.0.0.1:8000/fintech-from-zero/');
}
