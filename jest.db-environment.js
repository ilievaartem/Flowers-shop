/** The Expo test environment replaces fetch with a stub. Database tests need the real one. */
const NativeEnvironment = require('jest-expo/src/preset/nativeEnvironment');
const Base = NativeEnvironment.default ?? NativeEnvironment.TestEnvironment ?? NativeEnvironment;

const nodeFetch = globalThis.fetch;

module.exports = class DatabaseEnvironment extends Base {
  async setup() {
    await super.setup();
    this.global.nodeFetch = (input, init = {}) =>
      nodeFetch(String(input), {
        method: init.method,
        body: init.body,
        // Plain entries, because the two realms have different Headers classes.
        headers: init.headers?.entries ? [...init.headers.entries()] : init.headers,
      });
  }
};
