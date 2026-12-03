// Metro 설정: three.js 를 한 벌(ESM)로만 쓰게 해요.
// React Three Fiber(앱용)가 require('three') 로 three.cjs 를 부르면, 그 파일이 Node 전용 process.emitWarning 을 써서
// 폰(Expo Go)에서 "undefined is not a function" 이 나요. 또 두 벌이 섞이면 3D 객체가 서로 안 맞아요.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const THREE_ESM = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const resolve = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: THREE_ESM };
  return (resolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
