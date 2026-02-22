// Loader to enable ES Modules in Content Scripts
(async () => {
    try {
        // Dynamic import of the actual content script module
        // We use chrome.runtime.getURL to get the absolute path within the extension
        const contentScriptSrc = chrome.runtime.getURL('src/content/index.js');
        await import(contentScriptSrc);
    } catch (e) {
        console.error("Bug Hunter: Failed to load content script module", e);
    }
})();
