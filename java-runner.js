// Download only fixed, integrity-checked files. No learner input goes into a URL or request.
const cdn = 'https://cdn.jsdelivr.net/npm/@browserrun/java@0.1.0/';
const assets = {
  'compiler.wasm-runtime.js': 'GifSHDlaYbneqQ+RpljTVN5d7FvulVv2iHhapgIKuqbJQgoUdLwBp3nPtT+uAoA6',
  'compiler.wasm': 'H4Nagyjs3jLCsHGI/1VmeHWyPFIcl+2Jq01sMENEIcjn1zlaCHmbESN/Kif2SbDN',
  'compile-classlib-teavm.bin': 'm6iOlIKi73OPe8sHoKRMVwQHxNwodehHziJ52ukGRxgj8Hx2YwpgSfRqwBjB/EwT',
  'runtime-classlib-teavm.bin': '7PJkQoaKdcG+xoCCQ6cYLaAyYgdsUEwwTDHb5R4cClUzZ3inJO5B93o45KkFsPZN',
};

async function download(signal) {
  async function get(url, integrity) {
    const response = await fetch(url, { signal, integrity, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error(String(response.status));
    return response.blob();
  }
  const [script, runtime, compiler, sdk, classlib] = await Promise.all([
    get(new URL('./java-worker.js', import.meta.url)),
    ...Object.entries(assets).map(([name, hash]) => get(cdn + name, 'sha384-' + hash)),
  ]);
  return { script, runtime, compiler, sdk, classlib };
}

// A blob worker inherits the opaque origin and network restrictions of its creator.
// Only this fixed bootstrap runs in the frame. TeaVM needs dynamic functions in the worker.
function sandbox() {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.sandbox = 'allow-scripts';
  frame.srcdoc = `<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
    <script>
      let worker, url;
      onmessage = ({ source, data, ports }) => {
        if (source !== parent) return;
        worker?.terminate();
        if (url) URL.revokeObjectURL(url);
        if (!data) return;
        const port = ports[0];
        const failed = () => port.postMessage({ state: 'unavailable' });
        try {
          url = URL.createObjectURL(data.script);
          worker = new Worker(url);
          worker.onmessage = event => port.postMessage(event.data);
          worker.onerror = failed;
          worker.postMessage(data);
        } catch { failed(); }
      };
    </script>`;
  return new Promise(resolve => {
    frame.onload = () => resolve(frame.contentWindow);
    document.body.append(frame);
  });
}

export class JavaRunner {
  constructor(report) {
    this.report = report;
    this.frame = sandbox();
  }

  async run(sources, mainClass) {
    this.stop();
    const job = new AbortController();
    this.job = job;
    this.report({ state: 'loading' });
    this.timer = setTimeout(() => this.finish({ state: 'unavailable' }), 30000);
    try {
      const [frame, files] = await Promise.all([this.frame, this.files || download(job.signal)]);
      if (job.signal.aborted) return;
      this.files = files;
      const { port1, port2 } = new MessageChannel();
      this.port = port1;
      port1.onmessage = ({ data }) => {
        if (job.signal.aborted) return;
        if (data.state === 'running') this.stage('running', 3000);
        else this.finish(data);
      };
      this.stage('compiling', 15000);
      frame.postMessage({ ...files, sources, mainClass }, '*', [port2]);
    } catch {
      if (!job.signal.aborted) this.finish({ state: 'unavailable' });
    }
  }

  stage(state, ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.finish({ state: 'timeout' }), ms);
    this.report({ state });
  }

  finish(result) {
    clearTimeout(this.timer);
    this.job?.abort();
    this.job = null;
    this.port?.close();
    this.frame.then(frame => frame.postMessage(null, '*'));
    if (result.state === 'unavailable') this.files = null;
    this.report(result);
  }

  stop() {
    if (this.job) this.finish({ state: 'stopped' });
  }

  reset() {
    this.finish({ state: 'idle' });
  }
}
