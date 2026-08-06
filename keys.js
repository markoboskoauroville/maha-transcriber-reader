/* ===========================================================================
   Key store for the browser build.

   Keys arrive as a text file the user picks from their own disk, exactly as in
   the desktop app, and are then kept in a cookie so they survive a reload.

   PROVIDER DETECTION
   Each provider stamps its keys with a recognisable prefix, except AssemblyAI
   whose key is a bare 32-character hex string. Bare hex is also what an MD5, a
   git SHA and a UUID-without-dashes look like, so it is only accepted when the
   file vouches for it — a heading above it, the word on the same line, or a
   file that names no provider at all and is therefore just a list of keys.

   GEMINI HAS TWO FORMATS NOW
   Google is moving Gemini keys from the old `AIza…` Standard format to the new
   `AQ.Ab…` Auth format. New keys from AI Studio are already `AQ.`, unrestricted
   `AIza` keys started being refused in June 2026, and `AIza` Standard keys are
   scheduled to stop working entirely in September 2026. Both shapes are
   therefore recognised here, and a key that matches neither is still accepted
   under a Gemini heading — the shape is a hint, never a gate. The API is the
   only thing that truly decides whether a key is good, which is what the test
   button is for.
=========================================================================== */
(function (global) {
  "use strict";

  var PROVIDERS = ["assemblyai", "gemini", "groq", "claude",
                   "elevenlabs", "openai", "azure", "googletts", "deepinfra"];

  var PATTERNS = [
    ["claude", /sk-ant-[A-Za-z0-9_-]{24,}/g],
    ["gemini", /AQ\.[A-Za-z0-9_.-]{20,}/g],        // new Auth key
    ["gemini", /AIza[0-9A-Za-z_-]{30,}/g],          // old Standard key
    ["groq", /gsk_[A-Za-z0-9]{30,}/g],
    ["elevenlabs", /sk_[a-f0-9]{40,}/g],
    ["openai", /sk-proj-[A-Za-z0-9_-]{20,}/g],
    ["deepinfra", /[A-Za-z0-9]{32}(?=\s|$)/g],   // only ever via a heading
    ["foreign", /sk-(?!ant-|proj-)[A-Za-z0-9_-]{20,}/g],
    ["assemblyai", /(?:^|[^0-9a-fA-F])([0-9a-f]{32})(?![0-9a-fA-F])/g]
  ];

  var HINTS = {
    assemblyai: ["assemblyai", "assembly ai", "assembly", "aai"],
    gemini: ["gemini", "google ai", "googleai", "ai studio", "aistudio", "makersuite"],
    groq: ["groq"],
    claude: ["claude", "anthropic"],
    elevenlabs: ["elevenlabs", "eleven labs", "11labs", "xi-api"],
    openai: ["openai", "open ai", "gpt"],
    azure: ["azure", "microsoft", "speech service", "cognitive"],
    googletts: ["google cloud tts", "googletts", "cloud tts", "texttospeech"],
    deepinfra: ["deepinfra", "deep infra", "kokoro"]
  };

  function hint(line) {
    var low = line.toLowerCase(), p, i;
    for (p in HINTS) {
      for (i = 0; i < HINTS[p].length; i++) {
        if (low.indexOf(HINTS[p][i]) >= 0) return p;
      }
    }
    return null;
  }

  function harvest(text) {
    var found = {}, notes = [], seen = {}, section = null, foreignCount = 0;
    PROVIDERS.forEach(function (p) { found[p] = []; });

    var lines = String(text || "").split(/\r?\n/);
    var labelled = lines.some(function (l) { return hint(l) !== null; });

    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;

      var hasKey = PATTERNS.some(function (p) {
        p[1].lastIndex = 0; return p[1].test(line);
      });
      var inline = hint(line);
      if (inline && !hasKey && line.length < 60) { section = inline; return; }
      var ctx = inline || section;

      PATTERNS.forEach(function (pair) {
        var prov = pair[0], rx = pair[1], m;
        rx.lastIndex = 0;
        while ((m = rx.exec(line)) !== null) {
          var tok = m[1] !== undefined ? m[1] : m[0];
          if (prov === "foreign") { foreignCount++; continue; }
          /* Three providers use shapeless keys: AssemblyAI's bare 32 hex,
             Azure's identical 32 hex, and DeepInfra's 32 alphanumerics. A
             shape cannot tell them apart, so only the file can: a heading
             above, or the word on the line. AssemblyAI keeps the old
             fallback of "a file that names nobody is a list of AssemblyAI
             keys", because that is how these files have always looked. */
          if (prov === "assemblyai") {
            if (ctx === "deepinfra") continue;
            if (ctx === "azure") { /* same shape, different owner */ }
            else {
            var ok = (ctx === "assemblyai") || (ctx === null && !labelled);
            if (!ok) continue;
            }
          }
          if (prov === "deepinfra" && ctx !== "deepinfra") continue;
          if (seen[tok]) continue;
          var target = prov;
          if (prov === "assemblyai" && ctx === "azure") target = "azure";
          seen[tok] = 1;
          found[target].push(tok);
        }
      });
    });

    /* A line under a provider heading that matched no shape at all is still
       taken for that provider. Formats change; headings do not. */
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line || line.charAt(0) === "#") return;
      var inline = hint(line);
      if (inline && line.length < 60) { section = inline; return; }
    });

    if (foreignCount) {
      notes.push("ignored " + foreignCount +
                 " sk- key(s): not a format any provider here uses");
    }
    return { found: found, notes: notes };
  }

  // ------------------------------------------------------------ cookie ----
  var COOKIE = "maha_keys";

  function writeCookie(obj) {
    var v = encodeURIComponent(JSON.stringify(obj));
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = COOKIE + "=" + v + "; path=/; max-age=" + (60 * 60 * 24 * 365) +
                      "; SameSite=Lax" + secure;
    return readCookie() !== null;      // false means cookies are switched off
  }

  function readCookie() {
    var parts = document.cookie.split(";"), i, c;
    for (i = 0; i < parts.length; i++) {
      c = parts[i].trim();
      if (c.indexOf(COOKIE + "=") === 0) {
        try { return JSON.parse(decodeURIComponent(c.slice(COOKIE.length + 1))); }
        catch (e) { return null; }
      }
    }
    return null;
  }

  function cookiesEnabled() {
    try {
      document.cookie = "maha_test=1; path=/; SameSite=Lax";
      var ok = document.cookie.indexOf("maha_test=") >= 0;
      document.cookie = "maha_test=; path=/; max-age=0";
      return ok;
    } catch (e) { return false; }
  }

  // ------------------------------------------------------------- store ----
  var store = null;

  function load() {
    if (store) return store;
    store = readCookie() || {};
    PROVIDERS.forEach(function (p) { if (!store[p]) store[p] = []; });
    return store;
  }

  function save() { return writeCookie(load()); }

  function mask(k) {
    if (!k) return "";
    return k.length <= 12 ? k.slice(0, 4) + "\u2026"
                          : k.slice(0, 6) + "\u2026" + k.slice(-4);
  }

  function importText(text) {
    var r = harvest(text), d = load(), added = {}, dupes = 0;
    PROVIDERS.forEach(function (p) {
      var have = {}, n = 0;
      d[p].forEach(function (e) { have[e.key] = 1; });
      r.found[p].forEach(function (k) {
        if (have[k]) { dupes++; return; }
        d[p].push({ id: Math.random().toString(36).slice(2, 10), key: k,
                    added: Date.now(), def: d[p].length === 0, ok: null, tested: "" });
        have[k] = 1; n++;
      });
      if (n) added[p] = n;
    });
    var stored = save();
    return { added: added, dupes: dupes, notes: r.notes, stored: stored };
  }

  function first(provider) {
    var list = load()[provider] || [];
    var def = list.filter(function (e) { return e.def; });
    var pick = (def[0] || list[0]);
    return pick ? pick.key : null;
  }

  global.MahaKeys = {
    PROVIDERS: PROVIDERS,
    harvest: harvest,
    load: load,
    save: save,
    mask: mask,
    importText: importText,
    first: first,
    cookiesEnabled: cookiesEnabled,
    clearAll: function () { store = {}; PROVIDERS.forEach(function (p) { store[p] = []; }); save(); }
  };
})(window);
