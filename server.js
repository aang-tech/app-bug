const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const STATE_FILE = path.join(__dirname, 'state.txt');

// Failure modes
const FAILURE_MODES = {
  ERROR_500: 'error_500',
  TIMEOUT: 'timeout'
};

// Initialize state file if it doesn't exist
function initStateFile() {
  if (!fs.existsSync(STATE_FILE)) {
    fs.writeFileSync(STATE_FILE, JSON.stringify({
      healthy: true,
      failureMode: FAILURE_MODES.ERROR_500
    }));
  }
}

// Read current state from file
function getState() {
  try {
    const data = fs.readFileSync(STATE_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { healthy: true, failureMode: FAILURE_MODES.ERROR_500 };
  }
}

// Write state to file
function setState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

// Initialize on startup
initStateFile();

// Middleware to log requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health endpoint
app.get('/health', async (req, res) => {
  const state = getState();

  if (state.healthy) {
    return res.status(200).json({ status: 'healthy' });
  }

  // Handle broken state based on failure mode
  if (state.failureMode === FAILURE_MODES.TIMEOUT) {
    console.log('Simulating 10-second timeout...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    return res.status(200).json({ status: 'healthy', note: 'delayed response' });
  }

  // Default: return 500 error
  console.log('Returning 500 Internal Server Error');
  return res.status(500).json({ status: 'unhealthy', error: 'Internal Server Error' });
});

// Toggle endpoint - switches between healthy and broken states
app.get('/toggle', (req, res) => {
  const state = getState();
  state.healthy = !state.healthy;
  setState(state);

  console.log(`State toggled to: ${state.healthy ? 'HEALTHY' : 'BROKEN'}`);

  res.status(200).json({
    message: `Server state toggled`,
    currentState: state.healthy ? 'healthy' : 'broken',
    failureMode: state.failureMode
  });
});

// Set failure mode endpoint
app.get('/failure-mode/:mode', (req, res) => {
  const { mode } = req.params;

  if (!Object.values(FAILURE_MODES).includes(mode)) {
    return res.status(400).json({
      error: 'Invalid failure mode',
      validModes: Object.values(FAILURE_MODES)
    });
  }

  const state = getState();
  state.failureMode = mode;
  setState(state);

  console.log(`Failure mode set to: ${mode}`);

  res.status(200).json({
    message: `Failure mode updated`,
    failureMode: mode,
    currentState: state.healthy ? 'healthy' : 'broken'
  });
});

// Status endpoint - shows current configuration without changing anything
app.get('/status', (req, res) => {
  const state = getState();

  res.status(200).json({
    healthy: state.healthy,
    failureMode: state.failureMode,
    availableFailureModes: Object.values(FAILURE_MODES)
  });
});

// Reset endpoint - resets to healthy state
app.get('/reset', (req, res) => {
  const state = {
    healthy: true,
    failureMode: FAILURE_MODES.ERROR_500
  };
  setState(state);

  console.log('State reset to healthy');

  res.status(200).json({
    message: 'Server reset to healthy state',
    currentState: 'healthy',
    failureMode: state.failureMode
  });
});

// Root endpoint with API documentation
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'Flaky Web Server',
    version: '1.0.0',
    endpoints: {
      '/health': 'Health check endpoint - returns 200 when healthy, simulates failure when broken',
      '/toggle': 'Toggle between healthy and broken states',
      '/status': 'View current server state and configuration',
      '/failure-mode/:mode': `Set failure mode (${Object.values(FAILURE_MODES).join(', ')})`,
      '/reset': 'Reset server to healthy state'
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Flaky Web Server running on port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   Toggle state: http://localhost:${PORT}/toggle`);
  console.log(`   View status:  http://localhost:${PORT}/status`);
});
