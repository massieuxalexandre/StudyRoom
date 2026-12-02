module.exports = {
  root: true,
  env: { node: true, es2022: true },
  extends: ['standard'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  ignorePatterns: ['coverage/', 'node_modules/', 'src/js-practice.js', 'src/hospitalData.js', 'src/main.js']
}
