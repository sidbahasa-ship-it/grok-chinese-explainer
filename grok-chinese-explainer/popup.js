document.addEventListener("DOMContentLoaded", async () => {
  const { apiKey } = await chrome.storage.sync.get("apiKey");
  if (apiKey) {
    document.getElementById("apiKey").value = apiKey;
    document.getElementById("status").textContent = "API key is set ✓";
  }

  document.getElementById("save").addEventListener("click", async () => {
    const key = document.getElementById("apiKey").value.trim();
    if (!key.startsWith("xai-")) {
      document.getElementById("status").textContent = "Key should start with xai-";
      return;
    }
    await chrome.storage.sync.set({ apiKey: key });
    document.getElementById("status").textContent = "Saved successfully ✓";
  });
});