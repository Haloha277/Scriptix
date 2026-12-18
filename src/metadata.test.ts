import { describe, expect, it } from "vitest";
import { parseMetadata, toUserScript } from "./metadata";

describe("userscript metadata", () => {
  it("parses common metadata and repeated @match patterns", () => {
    const parsed = parseMetadata(`// ==UserScript==
// @name Example helper
// @namespace scriptix.test
// @version 2.4.1
// @description Adds a small helper
// @author Tuan
// @match https://example.com/*
// @match https://*.example.org/*
// @run-at document-start
// ==/UserScript==
console.log("ok");
`);
    expect(parsed.name).toBe("Example helper");
    expect(parsed.version).toBe("2.4.1");
    expect(parsed.matches).toEqual(["https://example.com/*", "https://*.example.org/*"]);
    expect(parsed.runAt).toBe("document_start");
  });

  it("uses safe defaults when metadata is absent", () => {
    expect(parseMetadata("console.log('plain JS')")).toMatchObject({
      name: "Untitled Script",
      version: "1.0.0",
      matches: [],
      runAt: "document_idle"
    });
  });

  it("preserves identity and enabled state when editing an existing script", () => {
    const original = toUserScript("// ==UserScript==\n// @name Original\n// @match https://example.com/*\n// ==/UserScript==");
    const edited = toUserScript("// ==UserScript==\n// @name Updated\n// @match https://example.com/*\n// ==/UserScript==", {
      ...original,
      enabled: true,
      autoRun: false
    });
    expect(edited.id).toBe(original.id);
    expect(edited.enabled).toBe(true);
    expect(edited.autoRun).toBe(false);
    expect(edited.name).toBe("Updated");
  });
});
