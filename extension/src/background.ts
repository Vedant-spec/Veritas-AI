import type { Pending } from "./shared";

const MENU = "veritas-check";

chrome.runtime.onInstalled.addListener(({ reason }) => {
  chrome.contextMenus.create({ id: MENU, title: "Check with VERITAS AI", contexts: ["image"] });
  void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  if (reason === "install") void chrome.windows.create({ url: "popup.html", type: "popup", width: 400, height: 660 });
});

// Runs only when the user picks the menu item. Nothing is uploaded here: the popup asks first.
chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU || !info.srcUrl) return;
  const pending: Pending = { url: info.srcUrl, page: info.pageUrl ? new URL(info.pageUrl).hostname : "" };
  await chrome.storage.session.set({ pending });
  await chrome.windows.create({ url: "popup.html#scan", type: "popup", width: 400, height: 660 });
});
