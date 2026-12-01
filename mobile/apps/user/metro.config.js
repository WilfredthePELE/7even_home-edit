const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, '..', '..', 'packages', 'shared');

const config = getDefaultConfig(projectRoot);

// Make Metro aware of the shared package source so it can bundle it.
config.watchFolders = [sharedRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(sharedRoot, 'node_modules'),
];

// Resolve package imports from shared source against this app's compatible Expo stack.
// Keep nested dependency lookup enabled for React Native's own dependencies.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromShared = context.originModulePath.startsWith(path.join(sharedRoot, 'src'));
  const packageImport = !moduleName.startsWith('.') && !path.isAbsolute(moduleName);
  const singleton = moduleName === 'react' || moduleName.startsWith('react/') || moduleName === 'react-native' || moduleName.startsWith('react-native/');
  const scoped = singleton || (fromShared && packageImport)
    ? { ...context, originModulePath: path.join(projectRoot, 'index.js') }
    : context;
  return context.resolveRequest(scoped, moduleName, platform);
};
module.exports = config;
