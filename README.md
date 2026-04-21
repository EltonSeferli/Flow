# FinanceX //

## CI/CD for Linux Server Deployment

This repository now includes a GitHub Actions workflow at [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) that:

1. Runs CI on pull requests and pushes to `main`:
   - installs backend and frontend dependencies
   - lints frontend
   - builds frontend
   - validates backend entrypoint syntax
2. Deploys automatically on push to `main` to your Linux server over SSH.

### What Was Added

- CI/CD workflow: [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml)
- Deploy script: [deploy/deploy.sh](deploy/deploy.sh)
- PM2 process config: [deploy/ecosystem.config.cjs](deploy/ecosystem.config.cjs)

### Server Prerequisites (one-time)

Run on your Linux server:

```bash
sudo apt update
sudo apt install -y rsync

# Install Node.js 22.x (if not installed)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 globally
sudo npm i -g pm2

# MySQL client (for one-time DB bootstrap script)
sudo apt install -y mysql-client
```

Create your deploy directory (must match `DEPLOY_PATH` secret):

```bash
mkdir -p /var/www/financex
```

### One-Time Database Creation/Seed on Server

After your first deploy (or whenever you need to bootstrap DB):

```bash
cd /var/www/financex
chmod +x deploy/seed-db.sh
./deploy/seed-db.sh
```

The script will prompt you to type the DB password manually and will then:

1. Create the database if it does not exist
2. Sync Sequelize models
3. Run all app migrations (including standard category seed migration)

### Required GitHub Secrets

Set these in your repository secrets:

- `SSH_HOST`: server IP or hostname
- `SSH_USER`: SSH user
- `SSH_PRIVATE_KEY`: private key content used by GitHub Actions
- `DEPLOY_PATH`: remote app path (example: `/var/www/financex`)
- `BACKEND_ENV_FILE`: full content of `backend/.env` as multiline secret
- `VITE_API_BASE_URL`: frontend API URL for production (example: `https://api.your-domain.com/api`)
- `BACKEND_PORT`: backend port (example: `5050`)
- `FRONTEND_PORT`: frontend static server port (example: `4173`)

### Deployment Behavior

On deploy, the workflow will:

1. Sync repository files to your server using `rsync`
2. Write `backend/.env` from `BACKEND_ENV_FILE`
3. Write `frontend/.env.production` from `VITE_API_BASE_URL`
4. Run [deploy/deploy.sh](deploy/deploy.sh), which:
   - installs backend production dependencies
   - installs frontend dependencies
   - builds frontend assets
   - reloads PM2 apps defined in [deploy/ecosystem.config.cjs](deploy/ecosystem.config.cjs)

### PM2 Processes

- `financex-backend`: runs `backend/server.js`
- `financex-frontend`: serves `frontend/dist` on `FRONTEND_PORT` using PM2 static serving

Useful commands on server:

```bash
pm2 list
pm2 logs financex-backend --lines 200
pm2 logs financex-frontend --lines 200
```
