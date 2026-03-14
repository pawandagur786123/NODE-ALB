const express = require("express");

const app = express();
const PORT = 3001;

app.get("/", (req, res) => {
  res.send("Response from Server 1");
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "UP", server: "Server 1" });
});

app.listen(PORT, () => {
  console.log(`Server 1 running on http://localhost:${PORT}`);
});