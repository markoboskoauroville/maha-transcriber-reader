/* Shared helpers for both pages. Kept deliberately small: the two apps are
   separate documents and share only this file and the stylesheet, which is
   what stops them interfering with one another. */
"use strict";
var $ = function (id) { return document.getElementById(id); };
var $$ = function (s, r) {
  return Array.prototype.slice.call((r || document).querySelectorAll(s));
};
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
var BR = "\u280B\u2819\u2839\u2838\u283C\u2834\u2836\u2837\u2807\u280F", si = 0;
function spin() { return '<span class="braille">' + BR[(si++) % BR.length] + "</span>"; }
function fB(n) {
  n = +n || 0;
  return n >= 1048576 ? (n / 1048576).toFixed(2) + " MB"
       : n >= 1024 ? (n / 1024).toFixed(0) + " KB" : n + " B";
}
function fT(s) {
  s = Math.max(0, Math.round(+s || 0));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" +
         String(s % 60).padStart(2, "0");
}
function msg(id, html, kind) {
  var e = $(id); if (!e) return;
  e.innerHTML = html || ""; e.className = "msg" + (kind ? " " + kind : "");
}
function mark(sel, key, val) {
  $$(sel).forEach(function (b) { b.classList.toggle("on", b.dataset[key] === val); });
}
function pills(id, items, active, action) {
  var c = $(id); if (!c) return;
  c.innerHTML = items.map(function (i) {
    return '<button class="pill' + (i.v === active ? " on" : "") +
           '" data-act="' + action + '" data-id="' + esc(i.v) + '">' + esc(i.l) + "</button>";
  }).join("");
}
async function copy(id, mid) {
  var b = $(id); if (!b) return;
  try { await navigator.clipboard.writeText(b.value); }
  catch (e) { b.select(); try { document.execCommand("copy"); } catch (e2) {} }
  msg(mid, "copied", "ok");
}
async function pasteInto(id) {
  var b = $(id); if (!b) return;
  try { b.value = await navigator.clipboard.readText(); } catch (e) { b.focus(); }
}
function showPane(n) {
  window.S.pane = n;
  $$(".pane").forEach(function (p) { p.classList.toggle("active", p.id === "pane-" + n); });
  $$(".tabs .pill").forEach(function (b) {
    var mine = b.dataset.pane || (b.id === "pasteTab" ? "rdread" : "");
    b.classList.toggle("on", mine === n);
  });
  var rp = $("recPill");
  if (rp && window.rec && !window.rec.on) rp.classList.toggle("on", n === "rec");
  var g = $("gearBtn"); if (g) g.classList.toggle("on", n === "settings");
  if (n === "settings" && window.renderSettings) window.renderSettings();
  if (n === "rdlib" && window.rdLibrary) window.rdLibrary();
}
/* One delegated listener per document, so a missing element can never unbind
   anything else. */
function wireCommon(S, ACT, act) {
  window.S = S;
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("button,label,[data-pane]");
    if (!t) return;
    if (t.id === "recPill") { ev.preventDefault(); return ACT.recBtn && ACT.recBtn(); }
    if (t.dataset.pane) { ev.preventDefault(); return showPane(t.dataset.pane); }
    if (t.dataset.lang) { S.lang = t.dataset.lang; return mark("[data-lang]", "lang", S.lang); }
    if (t.dataset.to) { S.to = t.dataset.to; return mark("[data-to]", "to", S.to); }
    if (t.dataset.mode) { S.mode = t.dataset.mode; return mark("[data-mode]", "mode", S.mode); }
    if (t.dataset.clear) { var b = $(t.dataset.clear); if (b) b.value = ""; return; }
    if (t.dataset.paste) return pasteInto(t.dataset.paste);
    if (t.dataset.act) return act(t);
    if (t.id === "gearBtn") {
      ev.preventDefault();
      return showPane(S.pane === "settings" ? (S.home || "rec") : "settings");
    }
    var f = ACT[t.id]; if (f) { ev.preventDefault(); f(t); }
  });
}
function scope(rec) {
  window.rec = rec;
  (function draw() {
    requestAnimationFrame(draw);
    var c = $("scope"); if (!c || !c.getContext) return;
    var g = c.getContext("2d"); if (!g) return;
    var w = c.width, h = c.height;
    g.fillStyle = "#0e131a"; g.fillRect(0, 0, w, h);
    if (rec.ana) {
      var b = new Uint8Array(rec.ana.frequencyBinCount);
      rec.ana.getByteTimeDomainData(b);
      g.strokeStyle = "#ef4444"; g.lineWidth = 2; g.beginPath();
      for (var i = 0; i < b.length; i++) {
        var x = i / b.length * w, y = (b[i] / 128) * h / 2;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    } else {
      g.strokeStyle = "#243140"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    }
  })();
}
