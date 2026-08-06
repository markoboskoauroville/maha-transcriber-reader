# Maha Transcriber and Reader

Two tools that live in one page. **Transcribe** turns what you say into text.
**Read** speaks text back to you and lights up each word as it is said. They
sit side by side and you can send text from one to the other.

**Open it:** https://markoboskoauroville.github.io/maha-transcriber-reader/

Nothing to install. Your keys stay on your own machine.

---

## First five minutes

1. Open the page.
2. Click the **gear** on the transcribe side.
3. **LOAD KEYS FROM FILE** and pick a plain text file from your disk that has
   your API keys in it. Any layout will do — see below.
4. Press **TEST ALL**. Keys that work say so.
5. Press **REC**, talk, press it again. The text appears and the page moves you
   to the transcribe tab.

For reading you need no keys at all. Paste text into the **paste** tab and it
starts speaking immediately.

---

## Cookies must be allowed, or the keys are forgotten

There is no server, so there is nowhere else to keep your keys. They are stored
in a **cookie on your own device**. If cookies are blocked for this site, the
app still works but you will have to load the key file again on every visit,
and an orange bar at the top will tell you so.

**Allowing cookies:**

* **Chrome / Edge** — click the icon at the left of the address bar →
  *Cookies and site data* → *Allow*
* **Safari** — Settings → Privacy → untick *Block all cookies*
* **Firefox** — the shield icon in the address bar → turn protection off for
  this site
* **Brave** — the lion icon → *Shields down* for this site

The cookie never leaves your browser. Keys are sent only to the provider they
belong to — AssemblyAI or Google — and never to this site, which is a folder of
static files with no back end at all.

Press **FORGET KEYS** in settings to erase them.

---

## The key file

Point the app at any text file. It reads the whole thing, picks out anything
that looks like a key, sorts it by provider and ignores everything else. Notes,
invoices, URLs and prose in the same file are all fine.

```
assemblyai
  3d6bffd8aa11bb22cc33dd44ee55ae3e
  c39afafa1122334455667788990033e5

gemini
  AQ.Ab8RN6JxKqWvT2mHy...
  AIzaSyA1b2C3d4E5f6G7h8...

groq
  gsk_kEsY...
```

Headings are optional when the keys carry a recognisable prefix.

**Two Gemini formats are both accepted.** Google is moving Gemini keys from the
old `AIza…` Standard format to the new `AQ.Ab…` Auth format. New keys from AI
Studio are already `AQ.`, unrestricted `AIza` keys began being refused in
June 2026, and `AIza` Standard keys are due to stop working entirely in
September 2026. Both shapes are recognised, and a key under a `gemini` heading
is accepted whatever it looks like — the shape is a hint, never a gate. The
provider decides, which is what **TEST ALL** asks it to do.

A bare 32-character string of hex is AssemblyAI's format. It is also what an
MD5, a git SHA and a UUID look like, so it is only taken when the file says so
with a heading or the word on the line — or when the file names no provider at
all and is therefore just a list of keys.

This is the same file the desktop version uses. `~/Documents/maha_api_keys.txt`
works in both.

---

## Using it

| | |
|---|---|
| **SPLIT / TABS** | both apps at once, or one at a time |
| **SWAP** | put the reader on the left |
| **REC** | the pill *is* the record button — press, talk, press |
| **X** | throw the recording away |
| **SEND TO READER →** | hand the text across to the other side |
| **paste** tab | read whatever is on the clipboard, straight away |
| **edit** | change the words, then it re-reads them |

Recording asks for microphone permission the first time.

---

## What this version cannot do

Being a page rather than a program costs three things. The desktop version has
them all.

**No MP3 export.** The browser will not hand over the audio it synthesises, so
there is nothing to save.

**No audio shrinking.** The desktop version runs ffmpeg to reduce recordings to
mono 16 kHz Opus, about 36× smaller, before uploading. A page has no ffmpeg.
Recordings go up as the browser made them — already Opus, so the difference is
smaller than it sounds, but uploads are slower on a weak connection. This is
why there is no audio setting: an option that cannot do anything is worse than
no option.

**No queue.** If the network drops mid-upload the job fails and you press the
button again. Nothing is lost, but nothing resumes by itself either.

**Voices come from your operating system.** macOS and Windows ship Croatian.
Some Linux and Android builds do not, and then only English appears.

---

## Files

```
index.html   the shell: two frames and the top bar
tx.html      transcribe
rd.html      read
keys.js      the key parser and the cookie store
app.js       shared helpers
app.css      the shared stylesheet
```

The two apps are **separate documents in separate frames** on purpose. They
share a stylesheet and nothing else — no ids, no scripts, no state. Two
documents cannot leak into one another the way two halves of one page can, and
that is the whole reason for the arrangement. They talk by `postMessage`, with
the origin checked on both ends.

See **HELP.md** for the longer walkthrough.
