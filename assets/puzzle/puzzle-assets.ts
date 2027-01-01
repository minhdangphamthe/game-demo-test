// @ts-nocheck
import { resources } from 'cc';
// Converted from a Creator 2.x CommonJS script by tools/cocos-2x-migrate.
const module: { exports: any } = { exports: {} };
const exports = module.exports;

class PuzzleAssets {
  constructor() {
    this.requests = new Map();
  }

  get(path, type) {
    return resources.get(path, type);
  }

  has(path, type) {
    return Boolean(resources.getInfoWithPath(path, type));
  }

  paths(directory, type) {
    return resources.getDirWithPath(directory, type).map(({ path }) => path);
  }

  load(path, type) {
    const cached = this.get(path, type);
    if (cached) {
      return Promise.resolve(cached);
    }
    if (!this.requests.has(type)) {
      this.requests.set(type, new Map());
    }
    const requests = this.requests.get(type);
    if (!requests.has(path)) {
      const request = new Promise((resolve, reject) => {
        resources.load(path, type, (error, asset) => {
          if (error || !asset) {
            reject(error || new Error('Missing asset: ' + path));
          } else {
            resolve(asset);
          }
        });
      }).finally(() => requests.delete(path));
      requests.set(path, request);
    }
    return requests.get(path);
  }
}

module.exports = new PuzzleAssets();

export default module.exports;
