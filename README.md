# Flaky Web Server

> **⚠️ Support Project Only**
> All files in this repository are for support training purposes only. This project is designed to test and develop support skills, including troubleshooting, debugging, and implementing self-healing systems.

A deliberately unstable web server designed for testing self-healing watchdog systems. Built with Node.js and Express.

## Features

- **Health endpoint** with configurable failure modes
- **Toggle switch** to manually control server state
- **Two failure modes**: HTTP 500 errors or 10-second timeouts
- **File-based persistence** for state tracking
- **Docker-ready** with built-in health checks

## Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Returns `200 OK` when healthy, simulates failure when broken |
| `/toggle` | GET | Switches between healthy and broken states |
| `/status` | GET | Shows current server state and configuration |
| `/failure-mode/:mode` | GET | Sets failure mode (`error_500` or `timeout`) |
| `/reset` | GET | Resets server to healthy state |

## Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or with auto-reload (Node.js 18+)
npm run dev
```

The server runs on `http://localhost:3000` by default.

### Docker

```bash
# Build the image
docker build -t flaky-server .

# Run the container
docker run -d -p 3000:3000 --name flaky-server flaky-server

# View logs
docker logs -f flaky-server

# Restart (useful for watchdog testing)
docker restart flaky-server

# Stop and remove
docker stop flaky-server && docker rm flaky-server
```

## Usage Examples

```bash
# Check health status
curl http://localhost:3000/health
# Response: {"status":"healthy"}

# Toggle to broken state
curl http://localhost:3000/toggle
# Response: {"message":"Server state toggled","currentState":"broken","failureMode":"error_500"}

# Now health check returns 500
curl http://localhost:3000/health
# Response: {"status":"unhealthy","error":"Internal Server Error"}

# Switch to timeout mode (10-second delay)
curl http://localhost:3000/failure-mode/timeout

# Reset to healthy
curl http://localhost:3000/reset
```

## Failure Modes

| Mode | Behavior |
|------|----------|
| `error_500` | Returns HTTP 500 Internal Server Error immediately |
| `timeout` | Delays response by 10 seconds (for testing connection timeouts) |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Port the server listens on |

## Watchdog Integration

This server is designed to be a target for self-healing watchdog scripts. A typical watchdog workflow:

1. Poll `/health` endpoint at regular intervals
2. If health check fails (500 error or timeout), trigger recovery
3. Recovery action: `docker restart flaky-server`
4. Verify health is restored
