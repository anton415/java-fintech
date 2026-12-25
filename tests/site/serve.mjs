import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

const types = new Map([
  ['index.html', 'text/html'],
  ['bank.html', 'text/html'],
  ['styles.css', 'text/css'],
  ['cases.js', 'text/javascript'],
  ['lessons.js', 'text/javascript'],
  ['course.js', 'text/javascript'],
  ['java-runner.js', 'text/javascript'],
  ['java-worker.js', 'text/javascript'],
]);

export async function serve(port, root = resolve(import.meta.dirname, '../..')) {
  const server = createServer(async (request, response) => {
    const route = /^\/java-fintech\/([^?]*)/.exec(request.url);
    const file = route && (route[1] || 'index.html');
    if (!types.has(file)) return response.writeHead(404).end();

    try {
      const body = await readFile(resolve(root, file));
      response.writeHead(200, { 'Content-Type': types.get(file) + '; charset=utf-8' }).end(body);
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
  console.log('Preview at http://127.0.0.1:8000/java-fintech/');
}
