// Detect Chinese characters
const CHINESE_REGEX = /[\u4e00-\u9fff]/g;

function hasChinese(text) {
    return CHINESE_REGEX.test(text);
}

function createExplainButton(tweetText) {
    const btn = document.createElement("button");
    btn.className = "grok-explain-btn";
    btn.textContent = "解释 · Explain with Grok";
    btn.title = "Explain Chinese characters with pinyin + English using Grok";

    btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (btn.disabled) return;
        btn.disabled = true;
        btn.textContent = "Grok is thinking…";

        // Find or create the result container
        let resultBox = btn.parentElement.querySelector(".grok-explanation");
        if (!resultBox) {
            resultBox = document.createElement("div");
            resultBox.className = "grok-explanation";
            btn.parentElement.appendChild(resultBox);
        }
        resultBox.innerHTML = "<em>Loading explanation…</em>";

        chrome.runtime.sendMessage(
            { action: "explainChinese", text: tweetText },
            (response) => {
                btn.disabled = false;
                btn.textContent = "解释 · Explain with Grok";

                if (chrome.runtime.lastError) {
                    resultBox.innerHTML = `<span class="error">Error: ${chrome.runtime.lastError.message}</span>`;
                    return;
                }

                if (response?.success) {
                    // Convert simple markdown-ish text to HTML
                    resultBox.innerHTML = formatExplanation(response.explanation);
                } else {
                    resultBox.innerHTML = `<span class="error">Error: ${response?.error || "Unknown error"}</span>`;
                }
            }
        );
    });

    return btn;
}

function formatExplanation(text) {
    // Basic formatting: convert newlines and simple **bold**
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br>");
}

function processTweet(article) {
    if (article.dataset.grokProcessed) return;
    article.dataset.grokProcessed = "true";

    // Find the main tweet text
    const textEl = article.querySelector('[data-testid="tweetText"]');
    if (!textEl) return;

    const tweetText = textEl.innerText || textEl.textContent;
    if (!hasChinese(tweetText)) return;

    // Find a good place to insert the button (usually after the action bar)
    const actionBar = article.querySelector('[role="group"]');
    const insertTarget = actionBar?.parentElement || textEl.parentElement;

    if (!insertTarget) return;

    // Avoid duplicates
    if (insertTarget.querySelector(".grok-explain-btn")) return;

    const container = document.createElement("div");
    container.className = "grok-container";
    container.appendChild(createExplainButton(tweetText));

    insertTarget.appendChild(container);
}

// Observe the timeline for new posts
const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
                // Process the node itself if it is an article
                if (node.matches?.('article[data-testid="tweet"]')) {
                    processTweet(node);
                }
                // Also process any articles inside
                node.querySelectorAll?.('article[data-testid="tweet"]').forEach(processTweet);
            }
        }
    }
});

// Start observing
observer.observe(document.body, {
    childList: true,
    subtree: true
});

// Process already loaded tweets
document.querySelectorAll('article[data-testid="tweet"]').forEach(processTweet);

console.log("Grok Chinese Explainer loaded");