/**
 * Configuração do Jest para testes Node.js (alternativa ao node:test)
 * Para usar: npx jest --config tests/node/jest.config.js
 */
export default {
  testEnvironment: 'node',
  testMatch: ['**/tests/node/**/*.test.mjs'],
  transform: {},
  moduleFileExtensions: ['mjs', 'js', 'json'],
  collectCoverageFrom: [
    'apps/conformidade-sei/**/*.mjs',
    'scripts/*.mjs',
    '!**/node_modules/**'
  ],
  coverageDirectory: 'coverage/node',
  verbose: true,
  testTimeout: 30000
}