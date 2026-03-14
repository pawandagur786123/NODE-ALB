const express = require("express");

const app = express();
const PORT = 3003;

app.get("/", (req, res) => {
  res.send("Response from Server 3");
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "UP", server: "Server 3" });
});

app.listen(PORT, () => {
  console.log(`Server 3 running on http://localhost:${PORT}`);
});