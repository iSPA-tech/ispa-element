// The browser tests empty their database before each case. This keeps them away from yours, whatever `.env` or a cached configuration says.
export const env = {
  APP_ENV: 'local',
  APP_CONFIG_CACHE: 'bootstrap/cache/e2e-config.php',
  DB_CONNECTION: 'sqlite',
  DB_DATABASE: `${process.cwd()}/database/e2e.sqlite`,
  DB_URL: '',
}
