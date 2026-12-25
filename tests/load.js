// Charge les scripts de l'appli dans un bac à sable pour tester la logique sans navigateur.
// Usage : const App = require('./load.js')(['js/storage.js', 'js/ui.js']);
const vm = require('vm'), fs = require('fs'), path = require('path');
module.exports = function load(files) {
  const ctx = { console, Math, Date, JSON, setTimeout, TextEncoder, TextDecoder, Blob, btoa, atob, crypto: require('crypto').webcrypto };
  ctx.window = ctx; ctx.self = ctx;
  ctx.localStorage = { _d: {}, getItem(k) { return k in this._d ? this._d[k] : null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
  vm.createContext(ctx);
  const base = path.join(__dirname, '..', 'app');
  files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(base, f), 'utf8'), ctx, { filename: f }));
  Object.defineProperty(ctx.App, '_bac', { value: ctx }); // accès au localStorage simulé dans les tests
  return ctx.App;
};
