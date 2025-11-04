// Default list. You can change this via the Options page.
const DEFAULT_BLOCKLIST = ["youtube.com", "m.youtube.com", "www.youtube.com"];

function normalizeHost(host) {
  // Handles subdomains gracefully: block if the host *ends with* a blocked entry
  return host?.toLowerCase() || "";
}

async function getBlocklist() {
  return new Promise(resolve => {
    chrome.storage.sync.get({ blocklist: DEFAULT_BLOCKLIST }, ({ blocklist }) => resolve(blocklist));
  });
}

async function shouldClose(url) {
  try {
    const u = new URL(url);
    const host = normalizeHost(u.hostname);
    const blocklist = await getBlocklist();
    return blocklist.some(entry => host === entry || host.endsWith("." + entry));
  } catch {
    return false;
  }
}

// Fires on top-level navigations (no iframes)
chrome.webNavigation.onCommitted.addListener(async details => {
  if (details.frameId !== 0) return;                // only top frame
  if (details.url.startsWith("chrome://")) return;  // ignore internal pages

  if (await shouldClose(details.url)) {
    // Close the tab; (optional) open a neutral page so you’re not left with nothing
    chrome.tabs.remove(details.tabId, () => {
      if (chrome.runtime.lastError) {
        // Tab might already be closing; ignore
      }
      // Optionally, open a focus page:
      // chrome.tabs.create({ url: "chrome://newtab" });
    });
  }
});
