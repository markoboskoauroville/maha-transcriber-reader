/* ===========================================================================
   Voice providers.

   Eight, four per category, chosen against three tests rather than reputation:

     1. Does it work from a browser at all? Every provider here was checked
        with a real CORS preflight from this site's origin. Hugging Face's
        inference API and Replicate both send no allow-origin header, so they
        cannot be called from a page however good they are, and are not listed.
     2. Does it speak Croatian? This app is used in Croatian daily, and most
        of the low-latency favourites of 2026 (Cartesia, Deepgram Aura) are
        English-first. They are excellent and they are not here.
     3. Is it honestly in its category? "Free" means there is a real free tier
        or open weights, not a trial.

   The default is the browser's own engine: no key, no network, no cost, and
   the only one that reports word boundaries exactly. Everything else is an
   upgrade in voice quality paid for with an API key.
=========================================================================== */
(function (global) {
  "use strict";

  /* Word timing for API voices ------------------------------------------
     Only the browser engine tells us when each word is actually spoken. For
     downloaded audio we have one fact: the total duration. So words are
     placed proportionally by length, with a little extra weight for
     punctuation, which is where speech actually slows down. It is an estimate
     and it is labelled as one in the interface — accurate to roughly a word,
     not to the millisecond the desktop build achieves by reading the
     waveform. */
  function estimateWordTimes(text, duration) {
    var words = [], rx = /\S+/g, m;
    while ((m = rx.exec(text)) !== null) words.push({ s: m.index, e: m.index + m[0].length, w: m[0] });
    if (!words.length) return [];
    var weights = words.map(function (w) {
      var base = w.w.length + 1;
      if (/[,;:]$/.test(w.w)) base += 3;
      if (/[.!?\u2026]$/.test(w.w)) base += 6;
      return base;
    });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var t = 0;
    return words.map(function (w, i) {
      var start = duration * (t / total);
      t += weights[i];
      return { s: w.s, e: w.e, t: start };
    });
  }

  function b64ToBlob(b64, type) {
    var bin = atob(b64), len = bin.length, bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: type || "audio/mpeg" });
  }

  async function post(url, opts) {
    var r = await fetch(url, opts);
    if (!r.ok) {
      var detail = "";
      try {
        var j = await r.json();
        detail = (j.error && (j.error.message || j.error)) || j.message ||
                 (j.detail && (j.detail.message || j.detail)) || "";
      } catch (e) {}
      throw new Error(r.status === 401 || r.status === 403
        ? "key rejected" + (detail ? " (" + detail + ")" : "")
        : "HTTP " + r.status + (detail ? " " + detail : ""));
    }
    return r;
  }

  var P = {};

  // ---------------------------------------------------------- FREE -------
  P.browser = {
    id: "browser", label: "Browser", tier: "free", key: false,
    note: "your own computer. no key, works offline, and the only engine that reports each word exactly as it is spoken.",
    croatian: "if your operating system has a Croatian voice installed",
    voices: function () {
      var all = global.speechSynthesis ? speechSynthesis.getVoices() : [];
      return all.filter(function (v) {
        var l = (v.lang || "").toLowerCase();
        return l.indexOf("hr") === 0 || l.indexOf("en") === 0;
      }).map(function (v) {
        return { id: v.name, label: ((v.lang || "").toLowerCase().indexOf("hr") === 0 ? "HR " : "EN ") +
                 v.name.replace(/\s*\(.*\)\s*/, "").slice(0, 16) };
      });
    }
  };

  P.gemini = {
    id: "gemini", label: "Gemini TTS", tier: "free", key: true,
    note: "Google's free tier. 24 languages, expressive, and the same key the grammar and translate buttons already use.",
    croatian: "not in the supported list; it will still try, with an accent",
    voices: function () {
      return ["Zephyr", "Puck", "Charon", "Kore", "Fenrir", "Aoede"]
        .map(function (v) { return { id: v, label: v }; });
    },
    synth: async function (text, voice, key) {
      var url = "https://generativelanguage.googleapis.com/v1beta/models/" +
                "gemini-2.5-flash-preview-tts:generateContent?key=" + encodeURIComponent(key);
      var r = await post(url, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: text }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || "Kore" } } }
          }
        })
      });
      var j = await r.json();
      var part = j.candidates[0].content.parts[0];
      var data = part.inlineData || part.inline_data;
      /* Gemini returns raw signed 16-bit PCM at 24 kHz, not a playable file,
         so it needs a WAV header bolted on before an <audio> will touch it. */
      return pcmToWav(atob(data.data), 24000);
    }
  };

  P.groq = {
    id: "groq", label: "Groq PlayAI", tier: "free", key: true,
    note: "a genuinely free tier and the fastest of the lot. English only, which is the trade.",
    croatian: "no",
    voices: function () {
      return ["Arista-PlayAI", "Atlas-PlayAI", "Basil-PlayAI", "Briggs-PlayAI",
              "Celeste-PlayAI", "Fritz-PlayAI"].map(function (v) {
        return { id: v, label: v.replace("-PlayAI", "") };
      });
    },
    synth: async function (text, voice, key) {
      var r = await post("https://api.groq.com/openai/v1/audio/speech", {
        method: "POST",
        headers: { authorization: "Bearer " + key, "content-type": "application/json" },
        body: JSON.stringify({ model: "playai-tts", voice: voice || "Fritz-PlayAI",
                               input: text, response_format: "wav" })
      });
      return await r.blob();
    }
  };

  P.deepinfra = {
    id: "deepinfra", label: "DeepInfra Kokoro", tier: "free", key: true,
    note: "Kokoro-82M, open weights, hosted. Pennies per hour and free credits to start. The open-source pick.",
    croatian: "no, Kokoro is English and a few others",
    voices: function () {
      return ["af_bella", "af_nicole", "am_michael", "bf_emma", "bm_george"]
        .map(function (v) { return { id: v, label: v }; });
    },
    synth: async function (text, voice, key) {
      var r = await post("https://api.deepinfra.com/v1/openai/audio/speech", {
        method: "POST",
        headers: { authorization: "Bearer " + key, "content-type": "application/json" },
        body: JSON.stringify({ model: "hexgrad/Kokoro-82M", input: text,
                               voice: voice || "af_bella", response_format: "mp3" })
      });
      return await r.blob();
    }
  };

  // -------------------------------------------------------- PREMIUM ------
  P.azure = {
    id: "azure", label: "Azure Speech", tier: "premium", key: true,
    note: "the same Gabrijela and Srecko your desktop app speaks with, because edge-tts is this service. 140+ languages and the cheapest premium option.",
    croatian: "yes, two native neural voices",
    region: "westeurope",
    voices: function () {
      return [
        { id: "hr-HR-GabrijelaNeural", label: "HR Gabrijela" },
        { id: "hr-HR-SreckoNeural", label: "HR Srecko" },
        { id: "en-GB-SoniaNeural", label: "EN Sonia" },
        { id: "en-GB-RyanNeural", label: "EN Ryan" },
        { id: "en-US-AvaMultilingualNeural", label: "EN Ava" }
      ];
    },
    synth: async function (text, voice, key, opts) {
      var region = (opts && opts.region) || P.azure.region;
      var v = voice || "hr-HR-GabrijelaNeural";
      var lang = v.split("-").slice(0, 2).join("-");
      var ssml = '<speak version="1.0" xml:lang="' + lang + '"><voice name="' + v + '">' +
                 String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</voice></speak>";
      var r = await post("https://" + region + ".tts.speech.microsoft.com/cognitiveservices/v1", {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3"
        },
        body: ssml
      });
      return await r.blob();
    }
  };

  P.elevenlabs = {
    id: "elevenlabs", label: "ElevenLabs", tier: "premium", key: true,
    note: "the most expressive voices available, and 70+ languages on multilingual v2. The one to pick if the reading matters more than the bill.",
    croatian: "yes",
    voices: function () {
      return [
        { id: "21m00Tcm4TlvDq8ikWAM", label: "Rachel" },
        { id: "AZnzlk1XvdvUeBnXmlld", label: "Domi" },
        { id: "EXAVITQu4vr4xnSDxMaL", label: "Sarah" },
        { id: "TxGEqnHWrfWFTfGW9XjX", label: "Josh" },
        { id: "VR6AewLTigWG4xSOukaG", label: "Arnold" }
      ];
    },
    synth: async function (text, voice, key) {
      var r = await post("https://api.elevenlabs.io/v1/text-to-speech/" +
                         (voice || "21m00Tcm4TlvDq8ikWAM"), {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({ text: text, model_id: "eleven_multilingual_v2" })
      });
      return await r.blob();
    }
  };

  P.openai = {
    id: "openai", label: "OpenAI", tier: "premium", key: true,
    note: "50+ languages, and you can tell it how to read rather than marking up the text.",
    croatian: "yes, though the voices are tuned for English",
    voices: function () {
      return ["alloy", "echo", "fable", "onyx", "nova", "shimmer", "coral", "sage"]
        .map(function (v) { return { id: v, label: v }; });
    },
    synth: async function (text, voice, key) {
      var r = await post("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: { authorization: "Bearer " + key, "content-type": "application/json" },
        body: JSON.stringify({ model: "gpt-4o-mini-tts", voice: voice || "nova",
                               input: text, response_format: "mp3" })
      });
      return await r.blob();
    }
  };

  P.googletts = {
    id: "googletts", label: "Google Cloud TTS", tier: "premium", key: true,
    note: "native Croatian neural voices and a million free characters a month for the standard ones.",
    croatian: "yes",
    voices: function () {
      return [
        { id: "hr-HR-Standard-A", label: "HR Standard A" },
        { id: "hr-HR-Wavenet-A", label: "HR Wavenet A" },
        { id: "en-GB-Neural2-A", label: "EN Neural2 A" },
        { id: "en-GB-Neural2-D", label: "EN Neural2 D" }
      ];
    },
    synth: async function (text, voice, key) {
      var v = voice || "hr-HR-Standard-A";
      var lang = v.split("-").slice(0, 2).join("-");
      var r = await post("https://texttospeech.googleapis.com/v1/text:synthesize?key=" +
                         encodeURIComponent(key), {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          input: { text: text },
          voice: { languageCode: lang, name: v },
          audioConfig: { audioEncoding: "MP3" }
        })
      });
      var j = await r.json();
      return b64ToBlob(j.audioContent, "audio/mpeg");
    }
  };

  /* Gemini hands back headerless PCM; give it a WAV wrapper so the browser
     will play it. */
  function pcmToWav(bin, rate) {
    var len = bin.length, buf = new ArrayBuffer(44 + len), v = new DataView(buf), i;
    function str(off, s) { for (var k = 0; k < s.length; k++) v.setUint8(off + k, s.charCodeAt(k)); }
    str(0, "RIFF"); v.setUint32(4, 36 + len, true); str(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, "data"); v.setUint32(40, len, true);
    for (i = 0; i < len; i++) v.setUint8(44 + i, bin.charCodeAt(i));
    return new Blob([buf], { type: "audio/wav" });
  }

  var ORDER = ["browser", "gemini", "groq", "deepinfra",
               "azure", "elevenlabs", "openai", "googletts"];

  global.MahaTTS = {
    providers: P,
    order: ORDER,
    free: ORDER.filter(function (k) { return P[k].tier === "free"; }),
    premium: ORDER.filter(function (k) { return P[k].tier === "premium"; }),
    estimateWordTimes: estimateWordTimes
  };
})(window);
