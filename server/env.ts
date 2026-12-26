// Loads .env for local development. On a host such as Render there is no .env
// file and the variables come from the dashboard, so a missing file is fine.
// This must stay the first import in server/index.ts.
try {
  process.loadEnvFile();
} catch {
  // no .env file
}
