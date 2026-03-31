const chatWindow = document.getElementById("chat-window");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const quickButtons = document.querySelectorAll(".quick-btn");
const secretTrigger = document.getElementById("secret-trigger");
const secretMessage = document.getElementById("secret-message");

const CHAT_URL = "/chat";
const MAX_HISTORY = 20;

const history = [];

function renderMessage(role, text) {
  const row = document.createElement("div");
  row.className = `message-row ${role}`;

  const avatar = document.createElement("img");
  avatar.className = "avatar";
  avatar.alt = role === "user" ? "me avatar" : "bot avatar";
  avatar.src =
    role === "user" ? "assets/photos/img_me.jpg" : "assets/photos/img_bot.jpg";

  const bubble = document.createElement("div");
  bubble.className = `bubble ${role}`;
  bubble.textContent = text;

  if (role === "user") {
    row.appendChild(bubble);
    row.appendChild(avatar);
  } else {
    row.appendChild(avatar);
    row.appendChild(bubble);
  }

  chatWindow.appendChild(row);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function setInputDisabled(disabled) {
  chatInput.disabled = disabled;
  quickButtons.forEach((button) => {
    button.disabled = disabled;
  });
}

function pushHistory(role, content) {
  history.push({ role, content });
  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }
}

function sleep(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function fetchReplies() {
  const res = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages: history }),
  });

  if (!res.ok) {
    throw new Error("request failed");
  }

  const data = await res.json();
  const replies = data?.replies;

  if (Array.isArray(replies)) {
    return replies.map((s) => String(s).trim()).filter(Boolean);
  }

  if (typeof replies === "string" && replies.trim()) {
    return [replies.trim()];
  }

  return [];
}

async function renderRepliesSequentially(replies) {
  const lines = Array.isArray(replies) ? replies : [replies];
  const valid = lines.map((s) => String(s).trim()).filter(Boolean);

  for (let i = 0; i < valid.length; i += 1) {
    const line = valid[i];
    const delay =
      i === 0
        ? 300 + Math.floor(Math.random() * 501)
        : 500 + Math.floor(Math.random() * 1001);
    await sleep(delay);
    renderMessage("bot", line);
    pushHistory("assistant", line);
  }
}

async function sendMessage(text) {
  const content = text.trim();
  if (!content) return;

  renderMessage("user", content);
  pushHistory("user", content);
  setInputDisabled(true);

  try {
    const replies = await fetchReplies();
    await renderRepliesSequentially(replies);
  } catch {
    renderMessage("bot", "现在有点连不上，等我一下");
  } finally {
    setInputDisabled(false);
    chatInput.focus();
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = chatInput.value;
  if (!text.trim()) return;
  chatInput.value = "";
  sendMessage(text);
});

quickButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const text = button.dataset.quick || "";
    sendMessage(text);
  });
});

secretTrigger.addEventListener("click", () => {
  secretMessage.textContent = "其实我一直都很想你，也一直都站你这边";
  secretMessage.classList.add("show");
});
