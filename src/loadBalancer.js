const express = require("express");
const httpProxy = require("http-proxy");
const axios = require("axios");
const cookieParser = require("cookie-parser");

const app = express();
const proxy = httpProxy.createProxyServer({});
const PORT = 8000;

const servers = [
  { id: "server1", url: "http://localhost:3001", alive: true },
  { id: "server2", url: "http://localhost:3002", alive: true },
  { id: "server3", url: "http://localhost:3003", alive: true },
];

let current = 0;

app.use(cookieParser());

// Health check
async function checkHealth() {
  for (const server of servers) {
    try {
      await axios.get(`${server.url}/health`, { timeout: 1000 });
      server.alive = true;
    } catch (error) {
      server.alive = false;
    }
  }
}

// Run health check every 5 seconds
setInterval(checkHealth, 5000);
checkHealth();

// Get healthy servers
function getHealthyServers() {
  return servers.filter((server) => server.alive);
}

// Round robin among healthy servers
function getNextHealthyServer() {
  const healthyServers = getHealthyServers();

  if (healthyServers.length === 0) {
    return null;
  }

  const server = healthyServers[current % healthyServers.length];
  current++;
  return server;
}

// Find server by sticky cookie
function getServerFromCookie(serverId) {
  if (!serverId) return null;

  const server = servers.find((s) => s.id === serverId);
  if (!server || !server.alive) {
    return null;
  }

  return server;
}

// Main load balancer logic
app.use((req, res) => {
  let targetServer = null;

  // Try sticky session first
  const stickyServerId = req.cookies.BACKEND_SERVER;
  targetServer = getServerFromCookie(stickyServerId);

  // If no valid sticky target, assign a new healthy server
  if (!targetServer) {
    targetServer = getNextHealthyServer();

    if (!targetServer) {
      return res.status(502).send("No healthy backend servers available");
    }

    // Set sticky cookie
    res.cookie("BACKEND_SERVER", targetServer.id, {
      httpOnly: true,
      sameSite: "lax",
    });
  }

  console.log(
    `Forwarding ${req.method} ${req.url} -> ${targetServer.id} (${targetServer.url})`
  );

  proxy.web(req, res, { target: targetServer.url }, (err) => {
    console.error("Proxy error:", err.message);
    res.status(502).send("Bad Gateway");
  });
});

app.listen(PORT, () => {
  console.log(`Load Balancer running on http://localhost:${PORT}`);
});