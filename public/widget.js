(function () {
  const script = document.currentScript;
  const token = script?.getAttribute("data-token");

  if (!token) {
    console.error("AI Support Widget: Missing data-token attribute");
    return;
  }

  const API_URL = script?.src?.replace("/widget.js", "") || "";
  let config = null;
  let conversationId = null;
  let isOpen = false;

  // Create widget container
  const widgetContainer = document.createElement("div");
  widgetContainer.id = "ai-support-widget";

  // Styles
  const styles = document.createElement("style");
  styles.textContent = `
    #ai-support-widget {
      position: fixed;
      z-index: 9999;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #ai-support-button {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s;
    }
    #ai-support-button:hover {
      transform: scale(1.05);
    }
    #ai-support-window {
      position: absolute;
      bottom: 72px;
      width: 360px;
      height: 480px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      opacity: 0;
      visibility: hidden;
      transform: translateY(10px);
      transition: opacity 0.2s, visibility 0.2s, transform 0.2s;
    }
    #ai-support-window.open {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }
    #ai-support-header {
      padding: 16px;
      color: white;
    }
    #ai-support-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      background: #f9fafb;
    }
    .ai-support-message {
      display: flex;
      margin-bottom: 12px;
      align-items: flex-start;
    }
    .ai-support-message.user {
      justify-content: flex-end;
    }
    .ai-support-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: bold;
      flex-shrink: 0;
    }
    .ai-support-bubble {
      max-width: 70%;
      padding: 10px 14px;
      border-radius: 16px;
      margin: 0 8px;
      font-size: 14px;
      line-height: 1.4;
    }
    .ai-support-bubble.user {
      background: #2563eb;
      color: white;
      border-bottom-right-radius: 4px;
    }
    .ai-support-bubble.assistant {
      background: white;
      border: 1px solid #e5e7eb;
      border-bottom-left-radius: 4px;
    }
    #ai-support-input-area {
      padding: 12px;
      border-top: 1px solid #e5e7eb;
      background: white;
      display: flex;
      gap: 8px;
    }
    #ai-support-input {
      flex: 1;
      padding: 10px 14px;
      border: 1px solid #e5e7eb;
      border-radius: 20px;
      font-size: 14px;
      outline: none;
    }
    #ai-support-input:focus {
      border-color: #2563eb;
    }
    #ai-support-send {
      width: 40px;
      height: 40px;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #ai-support-send:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    #ai-support-typing {
      display: none;
      padding: 8px 16px;
      font-size: 12px;
      color: #6b7280;
    }
    #ai-support-typing.visible {
      display: block;
    }
  `;
  document.head.appendChild(styles);

  // Initialize widget
  async function init() {
    try {
      const res = await fetch(`${API_URL}/api/widget/init?token=${token}`);
      if (!res.ok) throw new Error("Failed to initialize");
      config = await res.json();
      render();
    } catch (err) {
      console.error("AI Support Widget:", err);
    }
  }

  function render() {
    const position = config.config.position === "bottom-left" ? "left: 20px;" : "right: 20px;";
    widgetContainer.style.cssText = `bottom: 20px; ${position}`;

    // Button
    const button = document.createElement("button");
    button.id = "ai-support-button";
    button.style.backgroundColor = config.config.primaryColor;
    button.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
      </svg>
    `;
    button.onclick = toggleWindow;

    // Window
    const window_ = document.createElement("div");
    window_.id = "ai-support-window";

    const header = document.createElement("div");
    header.id = "ai-support-header";
    header.style.backgroundColor = config.config.primaryColor;
    header.innerHTML = `
      <div style="font-weight: 600;">${config.config.agentName}</div>
      <div style="font-size: 12px; opacity: 0.9;">We typically reply in a few minutes</div>
    `;

    const messagesContainer = document.createElement("div");
    messagesContainer.id = "ai-support-messages";

    const typing = document.createElement("div");
    typing.id = "ai-support-typing";
    typing.textContent = `${config.config.agentName} is typing...`;

    const inputArea = document.createElement("div");
    inputArea.id = "ai-support-input-area";
    inputArea.innerHTML = `
      <input type="text" id="ai-support-input" placeholder="Type your message..." />
      <button id="ai-support-send" style="background-color: ${config.config.primaryColor}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
        </svg>
      </button>
    `;

    window_.appendChild(header);
    window_.appendChild(messagesContainer);
    window_.appendChild(typing);
    window_.appendChild(inputArea);

    widgetContainer.appendChild(window_);
    widgetContainer.appendChild(button);
    document.body.appendChild(widgetContainer);

    // Event listeners
    const input = inputArea.querySelector("#ai-support-input");
    const sendBtn = inputArea.querySelector("#ai-support-send");

    input?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") sendMessage();
    });
    sendBtn?.addEventListener("click", sendMessage);

    // Start conversation
    startConversation();
  }

  async function startConversation() {
    try {
      const res = await fetch(`${API_URL}/api/widget/conversation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      conversationId = data.conversationId;
      addMessage(config.config.greeting, "assistant");
    } catch (err) {
      console.error("Failed to start conversation:", err);
    }
  }

  function toggleWindow() {
    isOpen = !isOpen;
    const window_ = document.getElementById("ai-support-window");
    if (window_) {
      window_.classList.toggle("open", isOpen);
    }
  }

  function addMessage(text, role) {
    const container = document.getElementById("ai-support-messages");
    if (!container) return;

    const messageDiv = document.createElement("div");
    messageDiv.className = `ai-support-message ${role}`;

    if (role === "assistant") {
      messageDiv.innerHTML = `
        <div class="ai-support-avatar" style="background-color: ${config.config.primaryColor}; color: white;">
          AI
        </div>
        <div class="ai-support-bubble assistant">${escapeHtml(text)}</div>
      `;
    } else {
      messageDiv.innerHTML = `
        <div class="ai-support-bubble user">${escapeHtml(text)}</div>
      `;
    }

    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
  }

  async function sendMessage() {
    const input = document.getElementById("ai-support-input");
    const sendBtn = document.getElementById("ai-support-send");
    const typing = document.getElementById("ai-support-typing");

    const text = input?.value?.trim();
    if (!text || !conversationId) return;

    input.value = "";
    input.disabled = true;
    sendBtn.disabled = true;
    typing.classList.add("visible");

    addMessage(text, "user");

    try {
      const res = await fetch(`${API_URL}/api/widget/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          conversationId,
          message: text,
        }),
      });

      const data = await res.json();
      if (data.message) {
        addMessage(data.message.content, "assistant");
      }
    } catch (err) {
      console.error("Failed to send message:", err);
      addMessage("Sorry, I couldn't send your message. Please try again.", "assistant");
    } finally {
      input.disabled = false;
      sendBtn.disabled = false;
      typing.classList.remove("visible");
      input.focus();
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // Initialize when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();