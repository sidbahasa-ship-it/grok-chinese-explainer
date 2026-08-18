chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "explainChinese") {
        explainWithGrok(request.text)
            .then(result => sendResponse({ success: true, explanation: result }))
            .catch(err => sendResponse({ success: false, error: err.message }));
        return true; // keep the message channel open for async response
    }
});

async function explainWithGrok(text) {
    const { apiKey } = await chrome.storage.sync.get("apiKey");
    if (!apiKey) {
        throw new Error("Please set your xAI API key in the extension popup.");
    }

    const response = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: "grok-4.6",          // or "grok-3", "grok-4-fast", etc.
            messages: [
                {
                    role: "system",
                    content: `You are a helpful Chinese language tutor. 
When given Chinese text, explain every character and meaningful phrase.
For each item provide:
1. The original Chinese
2. Pinyin (with tone marks)
3. Clear English meaning / translation
4. Brief usage note if useful

Format the answer cleanly with markdown-style structure so it is easy to read.
Keep explanations concise but accurate.`
                },
                {
                    role: "user",
                    content: `Please explain this Chinese text with pinyin and English:\n\n${text}`
                }
            ],
            temperature: 0.3,
            max_tokens: 1500
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}