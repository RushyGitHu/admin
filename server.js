require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();

/* ---------- CORS ENABLE ---------- */
app.use(cors({
  origin: "*",           // frontend domain ထည့်လို့ရ
  credentials: true
}));

app.use(express.json());

/* ---------- GITHUB KEYS MANAGEMENT ---------- */
async function getFile({ owner, repo, path, token }) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
    },
  });
  if (res.status === 404) {
    return { sha: null, content: "" };
  }
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub GET failed: ${res.status} ${err}`);
  }
  const data = await res.json();
  const decoded = Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
  return { sha: data.sha, content: decoded };
}

async function putFile({ owner, repo, path, branch, token, content, sha, message }) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
  const payload = {
    message,
    content: Buffer.from(content, "utf8").toString("base64"),
    branch,
  };
  if (sha) payload.sha = sha;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub PUT failed: ${res.status} ${err}`);
  }
  return await res.json();
}

app.post("/keys/add", async (req, res) => {
  try {
    const key = String(req.body.key || "").trim();
    if (!key) return res.status(400).json({ error: "Missing key" });

    const token = process.env.GITHUB_TOKEN;
    const owner = process.env.GITHUB_OWNER || "RushyGitHu";
    const repo = process.env.GITHUB_REPO || "keysys";
    const path = process.env.GITHUB_PATH || "keys.txt";
    const branch = process.env.GITHUB_BRANCH || "main";

    if (!token) {
      return res.status(500).json({ error: "Server not configured: GITHUB_TOKEN missing" });
    }

    // Ensure repo exists
    const repoUrl = `https://api.github.com/repos/${owner}/${repo}`;
    const repoRes = await fetch(repoUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.v3+json" },
    });
    if (repoRes.status === 404) return res.status(404).json({ error: "Repository not found" });
    if (!repoRes.ok) return res.status(500).json({ error: "Cannot access repository" });

    const { sha, content } = await getFile({ owner, repo, path, token });
    const lines = content ? content.split("\n").map((s) => s.trim()).filter(Boolean) : [];
    if (lines.includes(key)) {
      return res.status(200).json({ ok: true, message: "Key already exists" });
    }
    lines.push(key);
    const newContent = lines.join("\n");
    await putFile({
      owner,
      repo,
      path,
      branch,
      token,
      content: newContent,
      sha,
      message: `Add key ${key}`,
    });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.toString() });
  }
});

/* ---------- LOGIN ---------- */
app.post("/login", async (req, res) => {
  try {
    const r = await fetch("https://ckygjf6r.com/api/webapi/Login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });

    const data = await r.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.toString() });
  }
});

/* ---------- GAME BETTING ---------- */
app.post("/bet", async (req, res) => {
  try {
    const r = await fetch("https://ckygjf6r.com/api/webapi/GameBetting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });

    const data = await r.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.toString() });
  }
});

app.listen(3000, () =>
  console.log("✅ CORS Proxy running on http://localhost:3000")
);
