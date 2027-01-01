'use strict';

const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const ts = require('typescript');

const assets = path.join(__dirname, '..', 'assets') + path.sep;
const tests = __dirname + path.sep;
const load = Module._load;
const fallbackEngine = {
  __esModule: true,
  Component: class {},
  _decorator: {
    ccclass: () => (Component) => Component,
    property: (...args) => args.length < 2 ? () => {} : undefined,
  },
};
const engine = new Proxy(fallbackEngine, {
  get: (target, property) => global.cc?.[property] ?? target[property],
});
const audioEngine = new Proxy({}, {
  get: (_, property) => global.cc?.audioEngine?.[property],
});

Module._load = function (request, parent, isMain) {
  const parentFile = parent?.filename || '';
  if (parentFile.startsWith(assets)) {
    if (request === 'cc') return engine;
    if (request.endsWith('/legacy-node-compat')) return {};
    if (request.endsWith('/legacy-audio-engine')) return { legacyAudioEngine: audioEngine };
  }
  const loaded = load(request, parent, isMain);
  if (!parentFile.startsWith(tests) || !request.startsWith('../assets/')) return loaded;
  if (!request.endsWith('/puzzle-loading')) return loaded.default ?? loaded;
  const methods = Object.getOwnPropertyDescriptors(loaded.default.prototype);
  delete methods.constructor;
  return Object.fromEntries(Object.entries(methods).map(([name, descriptor]) => [name, descriptor.value]));
};

Module._extensions['.ts'] = (module, filename) => {
  // Creator uses SystemJS. Reserve Node's CommonJS bindings while testing the same code.
  const source = fs.readFileSync(filename, 'utf8')
    .replace(/\bmodule\.exports\b/g, '__legacyModule.exports')
    .replace(/\bconst module:/g, 'const __legacyModule:')
    .replace(/\bconst exports =/g, 'const __legacyExports =');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      experimentalDecorators: true,
    },
    fileName: filename,
  });
  module._compile(outputText, filename);
};
