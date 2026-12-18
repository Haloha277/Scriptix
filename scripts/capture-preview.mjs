import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:4173", { waitUntil: "networkidle" });
await page.evaluate(async () => {
  const request = indexedDB.open("scriptix-db", 1);
  const db = await new Promise((resolve, reject) => {
    request.onupgradeneeded = () => {
      const d = request.result;
      if (!d.objectStoreNames.contains("scripts")) d.createObjectStore("scripts", { keyPath: "id" });
      if (!d.objectStoreNames.contains("logs")) d.createObjectStore("logs", { keyPath: "id" });
      if (!d.objectStoreNames.contains("settings")) d.createObjectStore("settings", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const tx = db.transaction(["scripts", "settings", "logs"], "readwrite");
  tx.objectStore("scripts").put({
    id: "preview-demo-script",
    name: "YouTube Enhancer",
    description: "A sample userscript for the SCRIPTIX preview.",
    version: "1.2.0",
    author: "SCRIPTIX",
    matches: ["https://www.youtube.com/*"],
    source: "// ==UserScript==\n// @name YouTube Enhancer\n// @version 1.2.0\n// @match https://www.youtube.com/*\n// ==/UserScript==\n\nconsole.log('SCRIPTIX preview is ready');",
    enabled: true,
    autoRun: true,
    runAt: "document_idle",
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now()
  });
  tx.objectStore("settings").put({ key: "theme", value: "dark" });
  await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
  db.close();
});
await page.reload({ waitUntil: "networkidle" });
await page.locator(".script-card").filter({ hasText: "YouTube Enhancer" }).first().waitFor({ state: "visible" });
await page.screenshot({ path: "artifacts/scriptix-dashboard-preview.png", fullPage: true });
const editButton = page.locator('button[title="Edit"]').first();
await editButton.click();
await page.waitForTimeout(900);
await page.screenshot({ path: "artifacts/scriptix-editor-preview.png", fullPage: true });
await browser.close();
console.log("Captured dashboard and editor screenshots from the built application.");
