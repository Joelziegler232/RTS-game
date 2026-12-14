import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextVitals,
  {
    // Preparan el código para el compilador de React, que este proyecto no usa.
    // El mapa modifica objetos de three.js a propósito.
    rules: {
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  { ignores: ['.next/**', 'next-env.d.ts'] },
];

export default config;
