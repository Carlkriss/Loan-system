module.exports = {
  testEnvironment: 'node',
  coveragePathIgnorePatterns: ['/node_modules/'],
  testMatch: ['**/*.test.js'],
  testPathIgnorePatterns: ['manual\\.test\\.js$'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/functions/**',
    '!src/tests/**'
  ]
};
