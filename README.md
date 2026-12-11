# 🌿 38_viikkoruoka

A full-stack mobile-first meal planning and grocery management application.

Viikkoruoka allows users to manage:

- Pantry inventory
- Recipes
- Shopping lists
- Family-shared grocery planning

The application consists of:

- React + Vite frontend
- Node.js + Express backend
- PostgreSQL database
- Dockerized deployment
- Hetzner VM hosting

---

# Architecture

Current production architecture:

```text
Hetzner VM
│
├── Docker
│   ├── viikkoruoka-backend
│   └── viikkoruoka-postgres
│
└── Environment Repository
    └── /codebase/env-repo/38_viikkoruoka.env
```

Database and backend run inside Docker containers.

The backend loads application configuration from:

```text
/codebase/env-repo/38_viikkoruoka.env
```

---

# Technology Stack

| Layer | Technology |
|---------|------------|
| Frontend | React 18 + Vite |
| Backend | Node.js + Express |
| Database | PostgreSQL 17 |
| Containerization | Docker + Docker Compose |
| Hosting | Hetzner Cloud VM |
| Remote Access | SSH |
| Secure Access | Tailscale Funnel |
| Source Control | GitHub |

---

# Local Development

## Prerequisites

- Node.js 18+
- Docker Desktop
- Docker Compose

Before deploying to VM it's useful to test image locally. Dependencies installations are handled by Docker image

## Install Docker

```Verify installation:

docker -v
docker compose version
git --version
```

## Start Development Environment

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:3001
```

---

# Database Migration to Hetzner VM

## Export Database from Local Docker

```bash
docker ps
```

```bash
docker exec -t viikkoruoka-postgres \
pg_dump -U postgres -d viikkoruoka \
> viikkoruoka.sql
```

Verify:

```bash
ls -lh viikkoruoka.sql
```

## Transfer SQL Dump to VM

```powershell
scp viikkoruoka.sql tero@VM_IP:/home/tero/
```

---

# Hetzner VM Deployment

## Connect to VM

```bash
ssh tero@VM_IP
```

## Clone Repository

```bash
git clone git@github.com:YOUR_USERNAME/38_viikkoruoka.git
```

## Select Branch

```bash
git checkout test
git pull
```

---

# Environment Configuration

## Application Environment Repository

```bash
sudo mkdir -p /etc/env-repo
sudo cp viikkoruoka.env /etc/env-repo/
```

Verify:

```bash
ls /etc/env-repo
```

Expected:

```text
38_viikkoruoka.env
```

## Docker Compose Environment

Create `.env`:

```bash
nano .env
```

Example:

```env
DB_PASS=supersecretpassword
ENV_REPO_HOST=/etc/env-repo
```

---

# Docker Permissions

```bash
sudo usermod -aG docker $USER
```

Logout and reconnect:

```bash
exit
ssh tero@VM_IP
```

Verify:

```bash
docker ps
```

---

# Database Restore on VM

## Start PostgreSQL

```bash
docker compose up -d postgres
```

Verify:

```bash
docker ps
```

## Restore SQL Dump

```bash
docker exec -i viikkoruoka-postgres \
psql -U postgres -d viikkoruoka \
< ~/viikkoruoka.sql
```

List tables:

```bash
docker exec -it viikkoruoka-postgres \
psql -U postgres -d viikkoruoka
```

```sql
\dt
```

---

# Running the Application

```bash
docker compose up -d --build
```

Check logs:

```bash
docker logs -f viikkoruoka-backend
```

Expected:

```text
✅ Database connected
🌿 Viikkoruoka server running
ENV: production
```

---

# Daily Deployment Workflow

When updating the code in production user has to first update git repo first. The latest tested code will be pulled from there into Hetzner VM. 

Then on VM docker compose has to be called to build latest image.

```bash
git pull origin test
docker compose up -d --build
```



Verify:

```bash
docker ps
docker logs -f viikkoruoka-backend
```

---

# Tailscale Funnel

Install:

```bash
curl -fsSL https://tailscale.com/install.sh | sh
```

Login:

```bash
sudo tailscale up
```

Set hostname:

```bash
sudo tailscale set --hostname=viikkoruoka
```

Publish app:

```bash
sudo tailscale funnel --bg 3001
```

Check:

```bash
tailscale funnel status
```

Benefits:

- HTTPS automatically
- No domain purchase required
- Secure public access
- Encrypted traffic

---

# Useful Docker Commands

```bash
docker ps
docker logs -f viikkoruoka-backend
docker compose restart
docker compose down
docker compose up -d --build
```

Database shell:

```bash
docker exec -it viikkoruoka-postgres \
psql -U postgres -d viikkoruoka
```

---


