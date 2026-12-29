const express = require("express");
const cors = require("cors");
const path = require("path");
const { startMay } = require("./pairManager");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/pairing.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "pairing.html"));
});

app.get("/health", (req, res) => {
  res.json({ status: "May is running" });
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (username === "Crypty" && password === "may123") {
    return res.json({ success: true });
  }

  return res.status(401).json({ error: "Invalid username or password" });
});

app.post("/pair", async (req, res) => {
  try {
    let number = req.body.number;

    if (!number) {
      return res.status(400).json({ error: "Number required" });
    }

    number = number
      .replace(/\D/g, "")
      .replace(/^0/, "");

    console.log("Pairing number:", number);

    const code = await startMay(number);

    return res.json({ code });

  } catch (err) {
    console.error("Pair error:", err);
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`May server running on port ${PORT}`);
});
