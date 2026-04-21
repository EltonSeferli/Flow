module.exports = {
  apps: [
    {
      name: "financex-backend",
      cwd: "./backend",
      script: "server.js",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "500M",
      env: {
        NODE_ENV: "production",
        PORT: process.env.PORT || 5050,
      },
    },
    {
      name: "financex-frontend",
      script: "serve",
      env: {
        PM2_SERVE_PATH: "./frontend/dist",
        PM2_SERVE_PORT: process.env.FRONTEND_PORT || 4173,
        PM2_SERVE_SPA: "true",
      },
    },
  ],
};
