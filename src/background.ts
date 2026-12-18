import { listScripts, getSetting, addLog } from "./storage";
import { api } from "./browser";
import type { ScriptLog } from "./types";

function runnableCode(script: any) {
  const bridge = `(() => {
    const scriptId = ${JSON.stringify(script.id)};
    const stringify = value => {
      try { return typeof value === "string" ? value : JSON.stringify(value); }
      catch { return String(value); }
    };
    const send = (level, args) => {
      try {
        const runtime = (typeof browser !== "undefined" && browser.runtime) || (typeof chrome !== "undefined" && chrome.runtime);
        runtime?.sendMessage({ __scriptixLog: true, scriptId, level, message: Array.from(args).map(stringify).join(" ") });
      } catch {}
    };
    for (const level of ["log", "info", "warn", "error", "debug"]) {
      const original = console[level]?.bind(console);
      if (original) console[level] = (...args) => { original(...args); send(level === "debug" ? "log" : level, args); };
    }
    addEventListener("error", event => send("error", [event.message || "Uncaught script error"]));
    addEventListener("unhandledrejection", event => send("error", ["Unhandled promise rejection", event.reason]));
  })();`;
  return bridge + "\n;\n" + script.source;
}

async function configureMessaging() {
  if (!api.userScripts?.configureWorld) throw new Error("This browser does not provide userScripts.configureWorld(). Update your browser.");
  await api.userScripts.configureWorld({ messaging: true });
}

async function unregisterAll() {
  if (!api.userScripts?.unregister) return;
  await api.userScripts.unregister();
}

async function syncAll() {
  if (!api.userScripts?.register) {\n    const saved = await listScripts();\n    if (saved.some(script => script.enabled && script.autoRun) && await getSetting("autoRun", true)) {\n      throw new Error("The userScripts API is unavailable. Grant the permission or update your browser.");\n    }\n    return;\n  }
  await unregisterAll();
  const globalAutoRun = await getSetting("autoRun", true);
  if (!globalAutoRun) return;
  const scripts = await listScripts();
  const runnable = scripts.filter(script => script.enabled && script.autoRun && script.matches?.length);
  if (!runnable.length) return;
  await configureMessaging();
  const failures: string[] = [];
  for (const script of runnable) {
    try {
      await api.userScripts.register([{
        id: script.id,
        matches: script.matches,
        js: [{ code: runnableCode(script) }],
        runAt: script.runAt ?? "document_idle",
        allFrames: false,
        world: "USER_SCRIPT"
      }]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      failures.push(`${script.name}: ${detail}`);
      console.error("[SCRIPTIX] Could not register", script.name, error);
    }
  }
  if (failures.length) throw new Error(`Could not register ${failures.length} script(s): ${failures.join("; ")}`);
}

async function updateOne(script: any) {
  // Rebuild the complete registration set so stale scripts are removed even after
  // the MV3 service worker has been suspended and restarted.
  await syncAll();
  return { ok: true };
}

api.runtime.onInstalled?.addListener(() => { void syncAll().catch(error => console.error("[SCRIPTIX] Startup sync failed", error)); });
api.runtime.onStartup?.addListener(() => { void syncAll().catch(error => console.error("[SCRIPTIX] Startup sync failed", error)); });

api.runtime.onUserScriptMessage?.addListener((message: any, sender: any) => {
  if (!message?.__scriptixLog || sender.id !== api.runtime.id || !sender.tab?.id) return;
  const level = message.level === "error" ? "error" : message.level === "warn" ? "warn" : message.level === "info" ? "info" : "log";
  const log: ScriptLog = {
    id: crypto.randomUUID(),
    scriptId: String(message.scriptId ?? ""),
    level,
    message: String(message.message ?? ""),
    time: Date.now()
  };
  void addLog(log)
    .then(() => api.runtime.sendMessage({ type: "SCRIPTIX_LOG", log }))
    .catch(error => console.warn("[SCRIPTIX] Log bridge failed:", error));
});

api.runtime.onMessage.addListener((message: any, _sender: any, reply: (value: any) => void) => {
  (async () => {
    if (message?.type === "SCRIPTIX_SYNC") { await syncAll(); return { ok: true }; }
    if (message?.type === "SCRIPTIX_UPDATE") return await updateOne(message.script);
    if (message?.type === "SCRIPTIX_RUN_ACTIVE") {
      const tab = await api.tabs.get(message.tabId);
      if (!tab.url || !(tab.url.startsWith("http://") || tab.url.startsWith("https://"))) {
        throw new Error("Scripts can only run on regular HTTP or HTTPS pages.");
      }
      if (!api.userScripts?.execute) {
        throw new Error("Instant execution is unavailable in this browser version. Update Firefox to 153+ or use a compatible Chromium-based Opera release.");
      }
      await configureMessaging();
      const result = await api.userScripts.execute({
        target: { tabId: message.tabId },
        js: [{ code: runnableCode(message.script) }],
        world: "USER_SCRIPT",
        injectImmediately: true
      });
      const failure = result?.find((item: any) => item.error);
      if (failure) throw new Error(failure.error);
      return { ok: true, message: "Script executed in the active tab." };
    }
    if (message?.type === "SCRIPTIX_DISABLE_ALL") {
      await unregisterAll();
      return { ok: true };
    }
    return { ok: false, error: "Unknown command" };
  })().then(reply).catch(error => reply({ ok: false, error: error instanceof Error ? error.message : String(error) }));
  return true;
});
