// This script runs on the web page itself.
console.log("Focus Mode content script loaded.");

// Function to inject the overlay
function injectOverlay() {
    // Check if an overlay already exists to prevent duplicates
    if (document.getElementById('focus-mode-overlay-iframe')) {
        return;
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'focus-mode-overlay-iframe';
    iframe.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        border: none;
        /* Use a very high z-index to ensure it's on top of everything */
        z-index: 2147483647;
    `;

    // THIS IS THE FIX: Set the iframe's source directly.
    // The browser will now correctly load panic.html and its
    // linked panic.js file from your extension's secure environment.
    iframe.src = chrome.runtime.getURL('panic.html');
    
    document.body.appendChild(iframe);
    console.log("Focus Mode overlay injected.");
}

// Function to remove the overlay
function removeOverlay() {
    const iframe = document.getElementById('focus-mode-overlay-iframe');
    if (iframe) {
        iframe.remove();
        console.log("Focus Mode overlay removed.");
    }
}

// Listen for messages from the background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'showFocusOverlay') {
        injectOverlay();
        sendResponse({ status: 'overlay shown' });
    } else if (message.type === 'removeFocusOverlay') {
        removeOverlay();
        sendResponse({ status: 'overlay removed' });
    }
});


// Optionally, if you want the overlay to appear immediately when the content script is injected
// This is useful for testing, but typically the background script will trigger it.
// injectOverlay();