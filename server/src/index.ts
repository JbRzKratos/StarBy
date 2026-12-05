import './config/env';
import { appConfig } from './config/env';
import { app } from './app';

console.log(
  `🚀 Fregoro Studios API listening on http://localhost:${appConfig.port} (db: ${appConfig.databaseUrl ? 'supabase-postgres' : 'pglite'})`,
);

export default {
  port: appConfig.port,
  fetch: app.fetch,
};
