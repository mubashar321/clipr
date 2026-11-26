const SCRIPTS = [
  { files: ["content/capture.js"], world: "ISOLATED" },
  { files: ["content/page-hook.js"], world: "MAIN" },
];

export async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  await Promise.all(
    tabs.map((tab) =>
      Promise.all(
        SCRIPTS.map((script) =>
          chrome.scripting
            .executeScript({ target: { tabId: tab.id, allFrames: true }, files: script.files, world: script.world })
            .catch(() => undefined),
        ),
      ),
    ),
  );
}
