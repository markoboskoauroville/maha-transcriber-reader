# Help

## Nothing happens when I press REC

Three things to check, in order.

**No key.** The message under the clock says so. Gear → LOAD KEYS FROM FILE.

**Microphone refused.** The browser asks once. If you said no, the address bar
has a small camera or microphone icon — click it and allow, then reload.

**Not on https.** Browsers only give microphone access to secure pages. The
published address is https, so this only bites if you opened the files locally
by double-clicking them. Use the published link.

## My keys disappear every time I come back

Cookies are blocked for this site. There is no server to keep them on, so a
cookie is the only place they can live. See the cookie section in the README
for how to allow them in each browser. The orange bar at the top of the page
appears whenever cookies are off.

## TEST ALL says my Gemini key is rejected

Most likely the key is an old `AIza…` one. Google began refusing unrestricted
`AIza` keys in June 2026 and is retiring the format entirely in September 2026.
Make a new key in Google AI Studio — it will start with `AQ.` — and load it.
Both formats are accepted by this app; it is Google that stopped accepting the
old one.

## The transcript came back in the wrong language

Set **HR** or **EN** instead of **AUTO** before recording.

Worth knowing: AssemblyAI's newest model, Universal-3.5 Pro, covers 18
languages and **Croatian is not one of them**. Croatian goes to Universal-2,
which does support it. On AUTO the app works this out for you and sends both
models as a priority list, which is how their API is designed to be used.
Forcing 3.5 Pro on Croatian audio is rejected outright rather than quietly
downgraded, which is why the AUTO setting is the recommended one.

## The reader has no Croatian voice

Voices come from your operating system, not from this page. macOS and Windows
both ship Croatian. If you only see English, install a Croatian voice in your
system settings and reload:

* **macOS** — System Settings → Accessibility → Spoken Content → System Voice →
  Manage Voices
* **Windows** — Settings → Time & Language → Speech → Manage voices

## The reading stopped in the middle

Some browsers stop speech when a tab goes to the background for a long time.
Press PLAY again; it resumes from the sentence it was on.

## Can I edit the text after it starts reading?

Yes. Press **edit** under the document. The reading view becomes a normal text
box. Change what you like and press **done** — it re-reads only if the text
actually changed, so opening and closing edit by accident costs you nothing.

## Where did my recordings go?

Nowhere. This version does not keep an archive; the transcript appears in the
box and that is all. The desktop version keeps every recording and its audio in
a database. If you record for hours a day, use that one.

## I want the MP3 files

The browser will not give a page the audio it synthesises, so this version
cannot export. The desktop version writes one MP3 per sentence into a folder
named after the text, with a playlist file.

## Is my text sent anywhere?

Recordings go to AssemblyAI, because that is what transcribes them. Text you
send to GRAMMAR, RE-SHAPE or TRANSLATE goes to Google Gemini. Nothing goes to
this site — it is a folder of static files with no back end. Reading is done
entirely by your own computer and never leaves it.
