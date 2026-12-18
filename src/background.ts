import { listScripts, getSetting } from "./storage";
import { api } from "./browser";

const registered = new Set<string>();

async function unregister(id: string) {
  try {
    await api.userScripts?.unregister({ ids: [id] });
  } catch (error) {
    console.warn("[SCRIPTIX] Unregister failed:", id, error);
  }
  registered.delete(id);
}

async function register(script: any) {
  await unregister(script.id);
  const globalAutoRun = await getSetting("autoRun", true);
  if (!globalAutoRun || !script.enabled || !script.autoRun || !script.matches?.length) return;
  if (!api.userScripts?.register) {
    throw new Error("userScripts API unavailable. On Chromium, enable Allow User Scripts in extension details; on Firefox, grant the optional permission.");
  }
  await api.userScripts.register([{
    id: script.id,
    matches: script.matches,
    js: [{ code: script.source }],
    runAt: script.runAt ?? "document_idle",
    allFrames: false,
    world: "USER_SCRIPT"
  }]);
  registered.add(script.id);
}

async function syncAll() {
  for (const script of await listScripts()) {
    try { await register(script); }
    catch (error) { console.warn("[SCRIPTIX] Registration failed:", script.name, error); }
  }
}

api.runtime.onInstalled?.addListener(() => { void syncAll(); });
api.runtime.onStartup?.addListener(() => { void syncAll(); });

api.runtime.onMessage.addListener((message: any, _sender: any, reply: (value: any) => void) => {
  (async () => {
    if (message?.type === "SCRIPTIX_SYNC") {
      await syncAll();
      return { ok: true };
    }
    if (message?.type === "SCRIPTIX_UPDATE") {
      if (message.script.enabled && message.script.autoRun) await register(message.script);
      else await unregister(message.script.id);
      return { ok: true };
    }
    if (message?.type === "SCRIPTIX_RUN_ACTIVE") {
      const tab = await api.tabs.get(message.tabId);
      if (!tab.url || !(tab.url.startsWith("http://") || tab.url.startsWith("https://"))) {
        throw new Error("Only HTTP/HTTPS pages are supported.");
      }
      if (!api.userScripts?.execute) {
        throw new Error("Instant execution requires userScripts.execute. Update Firefox or use Chromium 135+ and enable Allow User Scripts.");
      }
      const result = await api.userScripts.execute({
        target: { tabId: message.tabId },
        js: [{ code: message.script.source }],
        world: "USER_SCRIPT",
        injectImmediately: true
      });
      const failure = result?.find((item: any) => item.error);
      if (failure) throw new Error(failure.error);
      return { ok: true, message: "Script executed in the active tab." };
    }
    if (message?.type === "SCRIPTIX_DISABLE_ALL") {
      for (const id of [...registered]) await unregister(id);
      return { ok: true };
    }
    return { ok: false, error: "Unknown command" };
  })().then(reply).catch(error => {
    reply({ ok: false, error: error instanceof Error ? error.message : String(error) });
  });
  return true;
});
