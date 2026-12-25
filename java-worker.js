// One fresh worker per run. The only output sent back is bounded, plain text.
self.onmessage = async ({ data }) => {
  const diagnostics = [];
  let output = '';
  let state = 'unavailable';
  const write = code => {
    if (output.length >= 4096) {
      state = 'limit';
      throw new Error('Output limit');
    }
    output += String.fromCharCode(code);
  };
  try {
    const url = URL.createObjectURL(data.runtime);
    const { load } = await import(url);
    URL.revokeObjectURL(url);
    const library = await load(await data.compiler.arrayBuffer(), { noAutoImports: true });
    const compiler = library.exports.createCompiler();
    compiler.setSdk(new Int8Array(await data.sdk.arrayBuffer()));
    compiler.setTeaVMClasslib(new Int8Array(await data.classlib.arrayBuffer()));
    compiler.onDiagnostic(d => {
      if (diagnostics.length < 5) diagnostics.push({
        file: d.fileName, line: d.lineNumber, message: d.message.slice(0, 512),
      });
    });

    state = 'compileError';
    for (const [file, text] of Object.entries(data.sources)) compiler.addSourceFile(file, text);
    if (compiler.compile() && await compiler.generateWebAssembly({
      mainClass: data.mainClass, outputName: 'app', asyncEnabled: false,
    })) {
      state = 'runtimeError';
      const program = await load(compiler.getWebAssemblyOutputFile('app.wasm'), {
        noAutoImports: true,
        installImports(imports) {
          imports.teavmConsole = { putcharStdout: write, putcharStderr: write };
        },
      });
      postMessage({ state: 'running' });
      await program.exports.main([]);
      state = 'done';
    }
  } catch (error) {
    if (state !== 'limit' && state !== 'unavailable') {
      diagnostics.push({ message: String(error).slice(0, 512) });
    }
  }
  postMessage({ state, diagnostics, output });
};
