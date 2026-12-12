# 🌿 38_viikkoruoka

A full-stack mobile-first meal planning and grocery management application. The idea is to put together weekly grocery shopping list so that users can update pantry inventory, and decide what recipes require ingredients from the store.

This project allows users to manage:

- Pantry inventory
- Recipes
- Shopping lists
- Family-shared grocery planning

Missing ingredients are brought to the shopping list and user will update it as he goes through the store. Checked items will be dropped to bottom of that page.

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

The drawing below shows the setup as it runs today: Funnel, the VM, and the Docker containers.
![38_viikkoruoka setup](docs/image.png)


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

# Local Development for developing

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


# Database Restore on VM

## Start PostgreSQL

```bash
docker compose up -d postgres
```

Verify:

```bash
docker ps
```

# Take data dump from running container

```bash
docker ps # And find database name
docker exec -it 38_viikkoruoka-postgres psql -U postgres -l 

# Define database from where to take dump
docker exec 38_viikkoruoka-postgres \
pg_dump -U postgres -d viikkoruoka > viikkoruoka-dump.sql

# Verify that you have it 
ls -lh 38_viikkoruoka-dump.sql

```
Then if you have to move data dump from VM to local. This will copy .sql from the VM to the folder where you were operating from.

'''bash
scp tero@<VM_IP>:~/viikkoruoka-dump.sql .


Now you should have dump on your local machine

## Restore SQL Dump

# Remove old data if you had some
Make sure that first you drop old one if you were using some test data.

```bash
docker exec -it 38_viikkoruoka-postgres \
psql -U postgres
```

Then run SQL

```sql
DROP DATABASE IF EXISTS "38_viikkoruoka";
CREATE DATABASE "38_viikkoruoka";
\q

```

Restore dump into new database
```bash
docker exec -i 38_viikkoruoka-postgres \
psql -U postgres -d 38_viikkoruoka < ~/viikkoruoka-dump.sql # if you use full path this can run from project folder
```

Verify restoring:

```bash
docker exec -it 38_viikkoruoka-postgres \
psql -U postgres -d 38_viikkoruoka
```

```sql
\dt

SELECT table_name
FROM information_schema.tables
WHERE table_schema='public';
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


# Running the Application

```bash
docker compose up -d --build
```

Check logs:

```bash
docker logs -f 38_viikkoruoka-backend
```

Expected:

```text
✅ Database connected
🌿 Viikkoruoka server running
ENV: production
```

---

# Deployment Workflow to Virtual Machine

When updating the code in production user has to first update git repo first. The latest tested code will be pulled from there into Hetzner VM. Environment variables are injected using env repository. It has to be also updated. 

Then on VM docker compose has to be called to build latest image.

Once you are ready with latest updates and before pushing code to git. In docker.yml file change env_file paths

env_file:
    - /home/tero/codebase/env-repo/38_viikkoruoka.env # local path to env-repo on Linux host
    #- /mnt/c/codebase/env-repo/38_viikkoruoka.env # local path to env-repo on Windows host

```bash
git commit -m "whatever updates" # You have to do this both project and env-repo
git push
```

Now move to your VM. If you don't already have repositories cloned you need to start from there.

```bash
tero@ubuntu-4gb-hel1-1:~/codebase$ git clone git@github.com:TeroMeht/env-repo.git
tero@ubuntu-4gb-hel1-1:~/codebase/prod$ git clone git@github.com:TeroMeht/38_viikkoruoka.git
```

Or if you have repositories already then you can just pull latest codes
```bash
git pull 
docker compose up -d --build # from project folder
```

Verify:

```bash
docker ps
docker logs -f 38_viikkoruoka-backend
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
docker exec -it 38_viikkoruoka-postgres psql -U postgres -l # Databases that container has
docker exec -it 38_viikkoruoka-backend npm run db:migrate # Migrate database
docker exec -it 38_viikkoruoka-backend npm run db:seed # Seed database
```


---


# WSL setup for docker compose with env-repo symlink

Goal: the same `docker-compose.yml` works on the Windows/WSL machine and on the Linux server, with no switching of env file paths.

## 1. Enable Docker's WSL integration

1. Open Docker Desktop → **Settings → Resources → WSL integration**.
2. Turn on **Enable integration with my default WSL distro** and toggle your distro on.
3. Click **Apply & restart**.
4. Open a **new** WSL terminal and check that a Linux Docker is used:

```bash
type -a docker
```

`/usr/bin/docker` should be listed. If only `/mnt/c/Program Files/Docker/...` appears, the integration is not active yet.

## 2. Create the symlink to env-repo

The server uses `/home/tero/codebase/env-repo`. Make the same path exist in WSL and point it to the Windows folder:

```bash
sudo mkdir -p /home/tero/codebase
sudo ln -s /mnt/c/codebase/env-repo /home/tero/codebase/env-repo
```

Order of `ln -s`: `<real target> <new link path>`.

## 3. Verify the symlink

```bash
ls -l /home/tero/codebase/
ls /home/tero/codebase/env-repo/
```

Expected output:

```text
lrwxrwxrwx 1 root root 24 ... env-repo -> /mnt/c/codebase/env-repo
```

The second command should list the env files, including `38_viikkoruoka.env`.

## 4. Use only the server path in docker-compose.yml

```yaml
services:
  postgres:
    env_file:
      - /home/tero/codebase/env-repo/38_viikkoruoka.env

  backend:
    env_file:
      - /home/tero/codebase/env-repo/38_viikkoruoka.env
    environment:
      ENV_REPO: /codebase/env-repo
    volumes:
      - /home/tero/codebase/env-repo:/codebase/env-repo:ro
```

## 5. Start the stack

```bash
cd /mnt/c/codebase/prod/38_viikkoruoka
docker compose up -d --build
```

Check that the mount works inside the container:

```bash
docker exec 38_viikkoruoka-backend ls /codebase/env-repo
```

## Troubleshooting

- **Path becomes `C:\...\mnt\c\...` in the error:** the Windows `docker.exe` is running. Redo step 1, or call the Linux binary directly with `/usr/bin/docker compose up -d --build`.
- **`ls -l` shows `drwxr-xr-x` instead of `lrwxrwxrwx`:** a real directory already exists at the link path (Docker creates one when a bind-mount source is missing). Fix it:

```bash
sudo rm /home/tero/codebase/env-repo/env-repo   # only if a misplaced link is inside
sudo rmdir /home/tero/codebase/env-repo         # works only on an empty directory
sudo ln -s /mnt/c/codebase/env-repo /home/tero/codebase/env-repo
```

- **Remove the symlink (leaves the real files untouched):**

```bash
sudo rm /home/tero/codebase/env-repo
```

Do not add `-r` or a trailing slash.