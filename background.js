// --- Configuration ---
// List of websites to track
const DISTRACTING_SITES = [
  "www.youtube.com",
  "www.instagram.com",
  "www.facebook.com",
  "www.twitter.com",
  "www.reddit.com"
];

// Time limit in minutes before sending an alert
const TIME_LIMIT_MINUTES = 1;
const TIME_LIMIT_MS = TIME_LIMIT_MINUTES * 60 * 1000; // Convert minutes to milliseconds

// --- Logic ---

// This function runs whenever a tab is updated (e.g., new URL, refresh)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // We only care when the URL is fully loaded
  if (changeInfo.status !== 'complete' || !tab.url) {
    return;
  }

  // Get the hostname from the URL (e.g., "www.youtube.com")
  const url = new URL(tab.url);
  const hostname = url.hostname;

  // Check if the current website is in our list
  if (DISTRACTING_SITES.includes(hostname)) {
    // If it is, let's start a timer
    console.log(`${hostname} is a distracting site. Starting timer.`);

    // Check if a timer is already running. If not, save the start time.
    chrome.storage.local.get(['startTime'], (result) => {
      if (!result.startTime) {
        chrome.storage.local.set({ startTime: Date.now() });
        // Create an alarm that will fire every minute to check the time
        chrome.alarms.create('focusAlarm', { delayInMinutes: 1, periodInMinutes: 1 });
      }
    });

  } else {
    // If it's not a distracting site, clear any existing timer
    console.log(`${hostname} is not a distracting site. Clearing timer.`);
    chrome.storage.local.remove('startTime');
    chrome.alarms.clear('focusAlarm');
  }
});

// This function runs every time our 'focusAlarm' goes off (every minute)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'focusAlarm') {
    // Get the time we started browsing
    chrome.storage.local.get(['startTime'], (result) => {
      if (result.startTime) {
        const elapsedTime = Date.now() - result.startTime;

        // Check if the elapsed time has exceeded our limit
        if (elapsedTime >= TIME_LIMIT_MS) {
          // ... inside the if (elapsedTime >= TIME_LIMIT_MS) block ...

          // Get the current active tab to send a message to its content script
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0] && tabs[0].id) {
              chrome.scripting.executeScript({
                target: { tabId: tabs[0].id },
                files: ['content.js']
              }, () => {
                if (chrome.runtime.lastError) {
                  console.error("Failed to inject content script:", chrome.runtime.lastError.message);
                  // Fallback to notification if content script injection fails
                  chrome.notifications.create({
                    type: 'basic',
                    iconUrl: 'icon.png',
                    title: 'Focus Mode',
                    message: `You've spent over ${TIME_LIMIT_MINUTES} minutes on a distracting site. Time to lock back in!`,
                    priority: 2
                  });
                  return;
                }
                // Now send a message to the content script to show the overlay
                chrome.tabs.sendMessage(tabs[0].id, { type: 'showFocusOverlay' });
              });
            }
          });

          // We no longer send a browser notification here since we're showing the overlay.
          // However, we still want to clear the timer so it doesn't keep triggering.
          chrome.storage.local.remove('startTime');
          chrome.alarms.clear('focusAlarm');

          // ... rest of background.js ...


          // Clear the timer so we don't get spammed with notifications
          chrome.storage.local.remove('startTime');
          chrome.alarms.clear('focusAlarm');
        }
      }
    });
  }
});