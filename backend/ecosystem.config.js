module.exports = {
  apps: [
    {
      name: process.env.PM2_APP_NAME || 'todo-staging',
      script: './app.js',
      exec_mode: 'fork',
      instances: 1,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
