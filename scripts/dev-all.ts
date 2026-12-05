const api = Bun.spawn(['bun', '--watch', 'src/index.ts'], {
  cwd: 'server',
  stdio: ['inherit', 'inherit', 'inherit'],
});

const web = Bun.spawn(['bun', 'x', 'astro', 'dev'], {
  stdio: ['inherit', 'inherit', 'inherit'],
});

const shutdown = () => {
  try { api.kill(); } catch {}
  try { web.kill(); } catch {}
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await Promise.race([api.exited, web.exited]);
shutdown();
