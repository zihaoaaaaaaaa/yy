import "dotenv/config";
import express from "express";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";
import { SYSTEM_PROMPT } from "./prompts/systemPrompt.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "256kb" }));

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const PORT = Number(process.env.PORT) || 3000;

if (!OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY. Set it in .env or your host environment.");
}

function normalizeReplies(rawReply) {
  if (typeof rawReply !== "string") return [];
  const text = rawReply.trim();
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim())
        .slice(0, 8);
    }
    if (Array.isArray(parsed?.replies)) {
      return parsed.replies
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim())
        .slice(0, 8);
    }
  } catch {
    // not JSON
  }

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 1) return lines.slice(0, 8);

  return [text];
}

function buildOpenAiMessages(body) {
  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const normalized = rawMessages
    .filter((msg) => msg && typeof msg.content === "string")
    .map((msg) => ({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content.trim(),
    }))
    .filter((msg) => msg.content)
    .slice(-20);

  if (normalized.length > 0) {
    return normalized;
  }

  const single =
    typeof body.message === "string" && body.message.trim()
      ? body.message.trim()
      : "";
  if (!single) return null;
  return [{ role: "user", content: single }];
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isFileOrigin = origin === "null";
  const isLocalhost =
    typeof origin === "string" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

  if (!origin || isFileOrigin || isLocalhost) {
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
  } else {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.post("/chat", async (req, res) => {
  try {
    if (!OPENAI_API_KEY) {
      return res.status(500).json({
        error: "Server misconfiguration",
        message: "OPENAI_API_KEY is not set",
      });
    }

    const openAiMessages = buildOpenAiMessages(req.body);
    if (!openAiMessages || openAiMessages.length === 0) {
      return res.status(400).json({
        error: "Bad request",
        message: "Send { message: string } or { messages: [...] }",
      });
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...openAiMessages],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", response.status, data);
      return res.status(500).json({ error: "OpenAI request failed", details: data });
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (!reply || typeof reply !== "string") {
      console.error("OpenAI invalid payload:", data);
      return res.status(500).json({ error: "Invalid OpenAI response" });
    }

    let replies = normalizeReplies(reply);
    if (replies.length === 0) {
      replies = [reply.trim()];
    }

    return res.json({ replies });
  } catch (error) {
    console.error("POST /chat error:", error);
    return res.status(500).json({
      error: "Server error",
      message: error?.message || String(error),
    });
  }
});

app.use(express.static(path.join(__dirname)));

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
