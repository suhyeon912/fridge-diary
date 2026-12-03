// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'tools/*', 'scripts/*', 'design/*'],
  },
  {
    // three.js JSX (React Three Fiber) 속성 · 3D/제스처의 ref 직접 사용 ('use no memo' 파일)
    files: ['src/fridge/**', 'src/app/(tabs)/index.tsx'],
    rules: {
      'react/no-unknown-property': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
    },
  },
]);
