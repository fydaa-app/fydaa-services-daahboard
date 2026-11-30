# Fydaa Dashboard

## Local Setup (Without Docker)

1. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   # or
   yarn install
   ```
   > Some included packages cause peer-deps issue with React 19 while installing.
   > With npm the `--legacy-peer-deps` flag is a workaround for that.

2. Start the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

---

## Docker Setup

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### 1. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your API URLs:
```bash
cp .env.example .env
```

### 2. Development Mode (with Live Reloading)
To run the container in development mode with volume mounting for hot reload:
```bash
docker compose -f docker-compose.dev.yml up --build
```
The app will be accessible at: `http://localhost:3000`

### 3. Production Mode (Standalone Optimized Build)
To build and run the optimized multi-stage production container:
```bash
docker compose up --build -d
```
Or directly with Docker CLI:
```bash
# Build image
docker build -t fydaa-dashboard:latest .

# Run container
docker run -d -p 3000:3000 --env-file .env --name fydaa-dashboard fydaa-dashboard:latest
```

### 4. Useful Docker Commands
- **Stop containers**: `docker compose down`
- **View logs**: `docker compose logs -f`
- **Rebuild from scratch**: `docker compose build --no-cache`

