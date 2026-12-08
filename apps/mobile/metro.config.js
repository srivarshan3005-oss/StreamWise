// Metro config for the monorepo. The shared package is TypeScript source that uses NodeNext-style "./x.js" import specifiers,
// which Metro cannot resolve to "./x.ts" by default, so we retry relative ".js" imports without the extension.
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = upstream ?? context.resolveRequest;
  if (moduleName.startsWith(".") && moduleName.endsWith(".js")) {
    try { return resolve(context, moduleName.slice(0, -3), platform); } catch { /* fall through to the literal .js path */ }
  }
  return resolve(context, moduleName, platform);
};
module.exports = config;
