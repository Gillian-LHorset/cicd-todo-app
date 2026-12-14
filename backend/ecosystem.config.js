const envFile = process.env.ENV_FILE || '/etc/todo/staging.env';

module.exports = {
  apps: [
    {
      name: process.env.PM2_APP_NAME || 'todo-staging',
      script: './app.js',
      cwd: __dirname,
      node_args: `--env-file=${envFile}`,
      exec_mode: 'fork',
      instances: 1,
      env: {
        NODE_ENV: 'production',
        ENV_FILE: envFile
      }
    }
  ]
};
