const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const source = path.resolve(__dirname, '../src')
const core = path.resolve(__dirname, '../../core/src')

const config = getDefaultConfig(__dirname)
config.watchFolders = [source, core]
// The package and its core come from their sources, so that a change shows at once. What they import comes from this app: there may be one
// react and one react-native only. An app that installs the package needs nothing of this.
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === '@ispa-tech/element-react-native') return { type: 'sourceFile', filePath: path.join(source, 'index.ts') }
  if (name.startsWith('@ispa-tech/element-core/')) return { type: 'sourceFile', filePath: path.join(core, `${name.slice('@ispa-tech/element-core/'.length)}.ts`) }
  const outside = [source, core].some((folder) => context.originModulePath.startsWith(folder))
  return context.resolveRequest(outside && !name.startsWith('.') ? { ...context, originModulePath: path.join(__dirname, 'index.ts') } : context, name, platform)
}
module.exports = config
