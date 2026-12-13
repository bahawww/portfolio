(function () {
  var root = document.documentElement;
  root.classList.add("js");

  /* ----- live media queries & shared helpers ----- */
  function reduceMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function subscribeMQ(mq, fn) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener("change", fn);
    else if (mq.addListener) mq.addListener(fn);
  }
  function isModifiedClick(e) {
    return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
  }

  var mqHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)");
  if (mqHover) {
    root.classList.toggle("hv", mqHover.matches);
    subscribeMQ(mqHover, function (m) { root.classList.toggle("hv", m.matches); });
  }

  var cmdDlg = document.getElementById("cmd");
  var lbDlg = document.getElementById("lightbox");
  function anyModalOpen() {
    return Boolean((cmdDlg && cmdDlg.open) || (lbDlg && (lbDlg.open || lbDlg.classList.contains("open"))));
  }

  var srAnnounce = document.getElementById("sr-announce"), announceRaf = 0;
  function announce(msg) {
    if (!srAnnounce || !msg) return;
    cancelAnimationFrame(announceRaf);
    srAnnounce.textContent = "";
    announceRaf = requestAnimationFrame(function () {
      announceRaf = 0;
      srAnnounce.textContent = msg;
    });
  }

  var toast = document.getElementById("toast"), toastT = 0, toastClearT = 0, toastRaf = 0;
  function say(msg) {
    if (!toast || !msg) return;
    clearTimeout(toastT);
    clearTimeout(toastClearT);
    cancelAnimationFrame(toastRaf);
    toast.textContent = "";
    toastRaf = requestAnimationFrame(function () {
      toastRaf = 0;
      toast.textContent = msg;
      toast.classList.add("show");
      toastT = setTimeout(function () {
        toast.classList.remove("show");
        toastClearT = setTimeout(function () { toast.textContent = ""; }, 240);
      }, 1800);
    });
  }

  function copyText(str) {
    function fallback() {
      return new Promise(function (resolve, reject) {
        try {
          var ta = document.createElement("textarea");
          ta.value = str;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          ta.style.pointerEvents = "none";
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          if (ok) resolve(); else reject(new Error("copy failed"));
        } catch (err) { reject(err); }
      });
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(str).then(undefined, fallback);
    }
    return fallback();
  }

  var themeBtn = document.getElementById("theme-toggle");
  function syncFigThemeBtns() {
    var dark = root.getAttribute("data-theme") === "dark";
    document.querySelectorAll(".fig-theme-btn").forEach(function (btn) {
      var fig = btn.closest(".fig");
      var flipped = Boolean(fig && fig.classList.contains("flip-theme"));
      btn.setAttribute("aria-pressed", flipped ? "true" : "false");
      btn.textContent = flipped ? "Reset theme" : (dark ? "Compare light" : "Compare dark");
    });
  }
  function syncThemeMeta(t) {
    var col = t === "dark" ? "#111110" : "#fdfdfc";
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute("content", col);
    });
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }
    syncFigThemeBtns();
  }
  syncThemeMeta(root.getAttribute("data-theme") || "light");

  var mqDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  subscribeMQ(mqDark, function (m) {
    var saved = null;
    try { saved = localStorage.getItem("theme"); } catch (e) {}
    if (saved === "light" || saved === "dark") return;
    var next = m.matches ? "dark" : "light";
    root.setAttribute("data-theme", next);
    syncThemeMeta(next);
  });

  /* shared cleanup hooks wired by modules below */
  var dockHover = { off: function () {} };
  var hidePeek = function () {};
  var closeLightbox = function () {};
  var closeSites = function () {};
  var closeClockTip = function () {};
  var stopEgg = function () {};
  var resetGraph = function () {};
  var vtSeq = 0;

  /* ----- photo tile: navigate Home on /about; on Home touch toggle .big, desktop no-op ----- */
  var tile = document.querySelector(".tile");
  if (tile) {
    tile.addEventListener("click", function (e) {
      if (isModifiedClick(e)) return;
      var v = root.getAttribute("data-view") || "home";
      if (v === "home") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (window.matchMedia && window.matchMedia("(hover: none)").matches) {
          tile.classList.toggle("big");
        }
      }
    }, true);
    document.addEventListener("click", function (e) {
      if (!tile.contains(e.target)) tile.classList.remove("big");
    });
  }

  /* ----- dock: active tab grows its label, the pill slides under it ----- */
  var dock = document.getElementById("dock");
  var pill = document.getElementById("dock-pill");
  var tabs = dock ? Array.prototype.slice.call(dock.querySelectorAll(".tab[data-goto]")) : [];
  var noAnimT = 0, resizeRaf = 0;

  function setTab(name) {
    if (!dock || !pill || !tabs.length) return;
    dockHover.off();
    var lbls = tabs.map(function (t) { return t.querySelector(".lbl"); });
    var now = lbls.map(function (l) { return (l ? l.offsetWidth : 0) + "px"; });
    var goal = tabs.map(function (t, i) {
      var l = lbls[i];
      return t.getAttribute("data-goto") === name && l && l.firstElementChild ? l.firstElementChild.scrollWidth + "px" : "0px";
    });
    dock.classList.add("measure");
    lbls.forEach(function (l, i) { if (l) l.style.width = goal[i]; });
    var t = tabs.filter(function (x) { return x.getAttribute("data-goto") === name; })[0];
    var x = t ? t.offsetLeft : 0, w = t ? t.offsetWidth : 0;
    lbls.forEach(function (l, i) { if (l) l.style.width = now[i]; });
    void dock.offsetWidth;
    dock.classList.remove("measure");
    tabs.forEach(function (tb, i) {
      var on = tb === t;
      tb.classList.toggle("active", on);
      if (on) tb.setAttribute("aria-current", "page"); else tb.removeAttribute("aria-current");
      if (lbls[i]) lbls[i].style.width = goal[i];
    });
    pill.style.width = w + "px";
    pill.style.transform = "translateX(" + x + "px)";
  }
  function snapDock() {
    if (!dock) return;
    var a = dock.querySelector(".tab.active");
    if (!a) return;
    clearTimeout(noAnimT);
    dock.classList.add("no-anim");
    setTab(a.getAttribute("data-goto"));
    noAnimT = setTimeout(function () { dock.classList.remove("no-anim"); }, 50);
  }
  if (dock) {
    dock.classList.add("no-anim");
    noAnimT = setTimeout(function () { dock.classList.remove("no-anim"); }, 50);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(snapDock);
    }
    window.addEventListener("resize", function () {
      if (!resizeRaf) resizeRaf = requestAnimationFrame(function () { resizeRaf = 0; snapDock(); });
    });
  }

  /* ----- name wave: letters near the cursor lift (gaussian falloff) and take a colour ----- */
  (function () {
    var name = document.querySelector(".wave-name");
    if (!name) return;
    var txt = name.textContent;
    name.textContent = "";
    var sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = txt;
    name.appendChild(sr);
    var n = txt.length, chars = [];
    txt.split("").forEach(function (c, i) {
      var ch = document.createElement("span"); ch.className = "ch"; ch.setAttribute("aria-hidden", "true");
      var a = document.createElement("span"); a.textContent = c;
      var g = document.createElement("i"); g.textContent = c;
      g.style.backgroundPosition = (n > 1 ? (i / (n - 1)) * 100 : 0) + "% 0";
      ch.appendChild(a); ch.appendChild(g); name.appendChild(ch);
      chars.push([a, g, ch]);
    });
    var SIG = 0.65, LIFT = 8;
    var rects = null, moveRaf = 0, lastX = 0, touchRaf = 0;

    function applyWave(pos) {
      chars.forEach(function (c, i) {
        var k = pos == null ? 0 : Math.exp(-Math.pow(i - pos, 2) / (2 * SIG * SIG));
        var t = k < 0.01 ? "" : "translateY(" + (-LIFT * k).toFixed(2) + "px)";
        c[0].style.transform = t;
        c[1].style.transform = t;
        c[1].style.opacity = k < 0.01 ? 0 : Math.sqrt(k).toFixed(2);
      });
    }
    function cacheRects() {
      rects = chars.map(function (c) { return c[2].getBoundingClientRect(); });
    }
    function posFromX(x) {
      if (!rects || rects.length !== chars.length) cacheRects();
      for (var i = 0; i < rects.length; i++) {
        var r = rects[i];
        if (x < r.right) {
          var w = r.width || 1;
          return i + Math.max(-0.5, Math.min(0.5, (x - (r.left + w / 2)) / w));
        }
      }
      return chars.length - 1;
    }

    name.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || reduceMotion()) return;
      cacheRects();
    });
    name.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || reduceMotion()) return;
      lastX = e.clientX;
      if (!moveRaf) {
        moveRaf = requestAnimationFrame(function () {
          moveRaf = 0;
          if (!reduceMotion()) applyWave(posFromX(lastX));
        });
      }
    });
    name.addEventListener("pointerleave", function () {
      cancelAnimationFrame(moveRaf); moveRaf = 0;
      rects = null;
      applyWave(null);
    });
    name.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" || reduceMotion()) return;
      cancelAnimationFrame(touchRaf);
      var t0 = 0;
      function step(ts) {
        if (reduceMotion()) { touchRaf = 0; applyWave(null); return; }
        if (!t0) t0 = ts;
        var p = -1 + ((ts - t0) / 30) * 0.25;
        if (p > n) { touchRaf = 0; applyWave(null); return; }
        applyWave(p);
        touchRaf = requestAnimationFrame(step);
      }
      touchRaf = requestAnimationFrame(step);
    });
    window.addEventListener("resize", function () { rects = null; });
    var mqRM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    subscribeMQ(mqRM, function (m) {
      if (m.matches) {
        cancelAnimationFrame(moveRaf); moveRaf = 0;
        cancelAnimationFrame(touchRaf); touchRaf = 0;
        applyWave(null);
      }
    });
  })();

  /* ----- 17 sites map popover ----- */
  (function () {
    var btn = document.querySelector(".sites");
    if (!btn) return;
    var pop = document.getElementById("sites-map") || btn.querySelector(".map-pop");
    var wrap = btn.closest(".sites-wrap") || btn;
    if (!pop) return;
    var drawT = 0, fitRaf = 0;

    function fit() {
      var tr = btn.getBoundingClientRect();
      var popW = pop.offsetWidth || 320;
      var popH = pop.offsetHeight || 160;
      var cx = tr.left + tr.width / 2;
      var left = cx - popW / 2, right = cx + popW / 2;
      var dx = 0, m = 12;
      if (right > innerWidth - m) dx = innerWidth - m - right;
      if (left + dx < m) dx = m - left;
      pop.style.setProperty("--dx", dx.toFixed(1) + "px");
      var below = tr.top < popH + 24;
      pop.classList.toggle("below", below);
      if (wrap !== pop) wrap.classList.toggle("below", below);
    }
    function isActive() {
      if (wrap.classList.contains("dismissed")) return false;
      if (wrap.classList.contains("open") || btn.classList.contains("open")) return true;
      if (document.activeElement === btn) return true;
      if (root.classList.contains("hv") && wrap.matches(":hover")) return true;
      return false;
    }
    function markDrawn() {
      clearTimeout(drawT);
      wrap.classList.add("is-drawn");
    }
    function scheduleClearDrawn() {
      clearTimeout(drawT);
      if (isActive()) return;
      drawT = setTimeout(function () {
        if (!isActive()) wrap.classList.remove("is-drawn");
      }, 300);
    }
    pop.addEventListener("transitionend", function (e) {
      if (e.target !== pop) return;
      if (!isActive()) { clearTimeout(drawT); wrap.classList.remove("is-drawn"); }
    });

    function setDismissed(on) {
      wrap.classList.toggle("dismissed", on);
      if (on) {
        pop.style.opacity = "0";
        pop.style.visibility = "hidden";
        pop.style.pointerEvents = "none";
      } else {
        pop.style.opacity = "";
        pop.style.visibility = "";
        pop.style.pointerEvents = "";
      }
    }
    function setOpen(on) {
      wrap.classList.toggle("open", on);
      if (wrap !== btn) btn.classList.toggle("open", on);
      btn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) {
        setDismissed(false);
        fit();
        markDrawn();
      } else {
        scheduleClearDrawn();
      }
    }
    closeSites = function (dismiss) {
      if (dismiss) setDismissed(true);
      setOpen(false);
    };

    wrap.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      fit();
      if (!wrap.classList.contains("dismissed")) markDrawn();
    });
    wrap.addEventListener("pointerleave", function () {
      setDismissed(false);
      scheduleClearDrawn();
    });
    btn.addEventListener("focus", function () {
      fit();
      if (!wrap.classList.contains("dismissed")) markDrawn();
    });
    btn.addEventListener("blur", function () {
      setDismissed(false);
      scheduleClearDrawn();
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var on = !wrap.classList.contains("open");
      setOpen(on);
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (btn.tagName !== "BUTTON") {
          e.preventDefault();
          setOpen(!wrap.classList.contains("open"));
        } else {
          fit();
        }
      }
    });
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target) && !pop.contains(e.target)) setOpen(false);
    });
    window.addEventListener("resize", function () {
      if (!fitRaf) fitRaf = requestAnimationFrame(function () { fitRaf = 0; if (isActive()) fit(); });
    });
  })();

  /* ----- clock (Jakarta WIB) + clock popover + WCAG 2.1.4 shortcuts toggle ----- */
  var shortcutsEnabled = true;
  try { shortcutsEnabled = localStorage.getItem("shortcuts") !== "off"; } catch (e) {}
  var keysBtn = document.getElementById("keys-toggle");
  function syncShortcutsUI() {
    if (!keysBtn) return;
    keysBtn.setAttribute("aria-pressed", shortcutsEnabled ? "true" : "false");
    keysBtn.textContent = "Single-key shortcuts: " + (shortcutsEnabled ? "on" : "off");
  }
  function toggleShortcuts(silent) {
    shortcutsEnabled = !shortcutsEnabled;
    try { localStorage.setItem("shortcuts", shortcutsEnabled ? "on" : "off"); } catch (e) {}
    syncShortcutsUI();
    if (!silent) {
      var msg = "Single-key shortcuts " + (shortcutsEnabled ? "on" : "off");
      say(msg);
      announce(msg);
    }
  }
  syncShortcutsUI();
  if (keysBtn) {
    keysBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleShortcuts();
    });
  }

  (function () {
    var ch = document.getElementById("clock-h"), cm = document.getElementById("clock-m");
    var wibFmt = null;
    try {
      wibFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    } catch (e) {}
    function clock() {
      if (!ch || !cm) return;
      var h = "00", m = "00";
      if (wibFmt) {
        try {
          var p = wibFmt.formatToParts(new Date());
          p.forEach(function (x) { if (x.type === "hour") h = x.value; if (x.type === "minute") m = x.value; });
        } catch (e) { wibFmt = null; }
      }
      if (!wibFmt) {
        var d = new Date(Date.now() + 7 * 3600000);
        h = String(d.getUTCHours()).padStart(2, "0");
        m = String(d.getUTCMinutes()).padStart(2, "0");
      }
      ch.textContent = h;
      cm.textContent = m;
    }
    var diffEl = document.getElementById("clock-diff");
    if (diffEl) {
      var diffMin = 7 * 60 + new Date().getTimezoneOffset();
      if (diffMin === 0) {
        diffEl.textContent = "Same time as you";
      } else {
        var abs = Math.abs(diffMin), hrs = Math.floor(abs / 60), mins = abs % 60;
        var txt = mins === 0 ? hrs + (hrs === 1 ? " hour" : " hours") : (hrs === 0 ? mins + "m" : hrs + "h " + mins + "m");
        diffEl.textContent = txt + (diffMin > 0 ? " ahead of you" : " behind you");
      }
    }
    clock();
    setInterval(clock, 10000);

    var clockEl = document.getElementById("clock");
    var clockTip = document.getElementById("clock-tip");
    if (clockEl) {
      var clockWrap = clockEl.closest(".clock-wrap") || clockEl;
      function setClockDismissed(on) {
        clockWrap.classList.toggle("dismissed", on);
        if (!clockTip) return;
        if (on) {
          clockTip.style.opacity = "0";
          clockTip.style.visibility = "hidden";
          clockTip.style.pointerEvents = "none";
        } else {
          clockTip.style.opacity = "";
          clockTip.style.visibility = "";
          clockTip.style.pointerEvents = "";
        }
      }
      function setClockOpen(on) {
        clockWrap.classList.toggle("open", on);
        if (clockWrap !== clockEl) clockEl.classList.toggle("open", on);
        clockEl.setAttribute("aria-expanded", on ? "true" : "false");
        if (on) setClockDismissed(false);
      }
      closeClockTip = function (dismiss) {
        if (dismiss) setClockDismissed(true);
        setClockOpen(false);
      };
      clockEl.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest("#keys-toggle")) return;
        e.stopPropagation();
        setClockOpen(!clockWrap.classList.contains("open"));
      });
      clockEl.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && clockEl.tagName !== "BUTTON") {
          if (e.target && e.target.closest && e.target.closest("#keys-toggle")) return;
          e.preventDefault();
          setClockOpen(!clockWrap.classList.contains("open"));
        }
      });
      clockWrap.addEventListener("pointerleave", function () {
        setClockDismissed(false);
      });
      clockWrap.addEventListener("focusout", function (e) {
        if (!clockWrap.contains(e.relatedTarget)) {
          setClockDismissed(false);
          if (clockWrap.classList.contains("open")) setClockOpen(false);
        }
      });
      document.addEventListener("click", function (e) {
        if (!clockWrap.contains(e.target) && !(clockTip && clockTip.contains(e.target))) {
          setClockOpen(false);
        }
      });
    }
  })();

  /* ----- origin-anchored theme toggle + fallback atomic swap ----- */
  function toggleTheme(targetTheme) {
    var cur = root.getAttribute("data-theme") || "light";
    var next = targetTheme || (cur === "dark" ? "light" : "dark");
    if (next === cur) return;
    try { localStorage.setItem("theme", next); } catch (e) {}
    var x = innerWidth / 2, y = innerHeight;
    if (themeBtn) {
      var rect = themeBtn.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
    var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--tx", x.toFixed(1) + "px");
    root.style.setProperty("--ty", y.toFixed(1) + "px");
    root.style.setProperty("--tr", Math.ceil(r) + "px");

    function swap() {
      root.setAttribute("data-theme", next);
      syncThemeMeta(next);
    }
    if (document.startViewTransition && !reduceMotion()) {
      var seq = ++vtSeq;
      root.setAttribute("data-vt", "theme");
      root.removeAttribute("data-vt-keep");
      var vt = document.startViewTransition(swap);
      var finish = function () { if (seq === vtSeq) root.removeAttribute("data-vt"); };
      vt.finished.then(finish, finish);
    } else {
      root.classList.add("no-theme-anim");
      swap();
      void root.offsetWidth;
      requestAnimationFrame(function () { root.classList.remove("no-theme-anim"); });
    }
    announce("Switched to " + next + " theme");
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () { toggleTheme(); });
  }

  /* ----- keyboard: 1, 2, 3 switch tabs; T switches the theme ----- */
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.isComposing || !shortcutsEnabled || anyModalOpen()) return;
    var tg = e.target;
    if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
    var k = e.key.toLowerCase(), map = { "1": "home", "2": "blog", "3": "about" };
    if (map[k]) { go(map[k]); }
    else if (k === "t") { toggleTheme(); }
  });

  /* ----- gliding hover highlight (dock tabs, interactive rows, blog post list) ----- */
  function glide(hl, place) {
    var shown = false;
    return {
      to: function (el) {
        if (!shown) { hl.classList.add("jump"); place(el); void hl.offsetWidth; hl.classList.remove("jump"); }
        else place(el);
        hl.classList.add("on");
        shown = true;
      },
      off: function () { hl.classList.remove("on"); shown = false; }
    };
  }
  (function () {
    var dh = document.getElementById("dock-hover");
    if (dock && dh) {
      var g = glide(dh, function (t) {
        dh.style.width = t.offsetWidth + "px";
        dh.style.transform = "translateX(" + t.offsetLeft + "px)";
      });
      dockHover = g;
      dock.querySelectorAll(".tab").forEach(function (t) {
        t.addEventListener("pointerenter", function (e) {
          if (!root.classList.contains("hv") || e.pointerType !== "mouse") return;
          if (t.classList.contains("active")) g.off(); else g.to(t);
        });
      });
      dock.addEventListener("pointerleave", g.off);
      dock.addEventListener("click", g.off);
    }

    function bindRowGlide(list, itemSel) {
      var items = Array.prototype.slice.call(list.querySelectorAll(itemSel));
      if (!items.length) return;
      var hl = document.createElement("span");
      hl.className = "row-hl";
      hl.setAttribute("aria-hidden", "true");
      list.insertBefore(hl, list.firstChild);
      var gr = glide(hl, function (r) {
        var a = r.getBoundingClientRect(), b = list.getBoundingClientRect();
        hl.style.height = a.height + "px";
        hl.style.transform = "translateY(" + (a.top - b.top) + "px)";
      });
      var hovered = null;
      items.forEach(function (r) {
        r.addEventListener("pointerenter", function (e) {
          if (!root.classList.contains("hv") || e.pointerType !== "mouse") return;
          hovered = r;
          gr.to(r);
        });
      });
      list.addEventListener("pointerleave", function () {
        hovered = null;
        gr.off();
      });
      list.querySelectorAll(".hop-detail").forEach(function (det) {
        det.addEventListener("transitionend", function (e) {
          if (e.target !== det || !hovered) return;
          if (list.matches(":hover")) gr.to(hovered);
          else { hovered = null; gr.off(); }
        });
      });
      list.querySelectorAll(".hop > button.r").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (!hovered) return;
          requestAnimationFrame(function () {
            if (hovered && list.matches(":hover")) gr.to(hovered);
          });
        });
      });
    }

    document.querySelectorAll(".rows").forEach(function (list) {
      bindRowGlide(list, "a.r:not(.r-static), button.r:not(.r-static)");
    });
    var postList = document.querySelector("#view-blog .post-list");
    if (postList) {
      bindRowGlide(postList, ".post-item");
    }
  })();

  /* ----- traceroute hops (.hop): click to expand/collapse + inert sync ----- */
  document.querySelectorAll(".hop").forEach(function (hop) {
    var btn = hop.querySelector(":scope > button.r");
    var detail = hop.querySelector(":scope > .hop-detail");
    var isOpen = hop.classList.contains("open");
    if (detail) detail.inert = !isOpen;
    if (!btn) return;
    btn.setAttribute("aria-expanded", String(isOpen));
    btn.addEventListener("click", function () {
      var open = hop.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
      if (detail) detail.inert = !open;
    });
  });

  /* ----- easter egg: Final project ----- */
  (function () {
    var egg = document.querySelector(".hop.egg");
    if (!egg) return;
    var term = egg.querySelector(".egg-term");
    var detail = egg.querySelector(".hop-detail");
    if (!term) return;
    var timer = 0, clearT = 0;
    var LINES = [
      ["cmd", "ping final-project"],
      ["d", "PING digital-twin.thesis (10.23.3.5): 56 data bytes"],
      ["", "64 bytes from digital-twin: seq=1 ttl=64 time=inf ms  <span class=\"d\">building twin</span>"],
      ["", "64 bytes from digital-twin: seq=2 ttl=64 time=inf ms  <span class=\"d\">LLM + routers</span>"],
      ["w", "Request timeout for seq=3  (still in progress)"],
      ["d", "--- final-project ping statistics ---"],
      ["", "3 packets sent, 2 received, ETA: thesis defense"]
    ];
    function line(L) {
      return L[0] === "cmd" ? "<span class=\"p\">$</span> " + L[1] : (L[0] ? "<span class=\"" + L[0] + "\">" + L[1] + "</span>" : L[1]);
    }
    function cancelTyping() {
      clearTimeout(timer); timer = 0;
      clearTimeout(clearT); clearT = 0;
    }
    function clearTerm() {
      cancelTyping();
      term.innerHTML = "";
    }
    stopEgg = cancelTyping;

    function start() {
      clearTerm();
      if (reduceMotion()) { term.innerHTML = LINES.map(line).join("\n"); return; }
      var i = 0, out = [];
      (function next() {
        if (!egg.classList.contains("open")) { timer = 0; return; }
        if (i >= LINES.length) {
          term.innerHTML = out.join("\n") + "\n<span class=\"p\">$</span> <span class=\"cur\"></span>";
          timer = 0;
          return;
        }
        var L = LINES[i];
        if (L[0] === "cmd") {
          var k = 0;
          (function type() {
            if (!egg.classList.contains("open")) { timer = 0; return; }
            term.innerHTML = out.concat(["<span class=\"p\">$</span> " + L[1].slice(0, k) + "<span class=\"cur\"></span>"]).join("\n");
            if (k++ < L[1].length) timer = setTimeout(type, 45);
            else { out.push(line(L)); i++; timer = setTimeout(next, 350); }
          })();
        } else {
          out.push(line(L)); i++;
          term.innerHTML = out.join("\n");
          timer = setTimeout(next, i === LINES.length - 1 ? 500 : 650);
        }
      })();
    }

    if (detail) {
      detail.addEventListener("transitionend", function (e) {
        if (e.target !== detail) return;
        if (!egg.classList.contains("open")) clearTerm();
      });
    }
    new MutationObserver(function () {
      if (egg.classList.contains("open")) {
        start();
      } else {
        cancelTyping();
        clearT = setTimeout(function () {
          if (!egg.classList.contains("open")) term.innerHTML = "";
        }, 340);
      }
    }).observe(egg, { attributes: true, attributeFilter: ["class"] });
  })();

  /* ----- view switching, history, focus & deep links ----- */
  var views = { home: "view-home", blog: "view-blog", article: "view-article", about: "view-about" };
  var skipLink = document.getElementById("skip-link");
  var blogScroll = 0, cameFromBlog = false, booted = false, leaveT = 0, currentSlug = null, activeVt = null;
  var revealT = 0, flashT = 0, hashT = 0, flashEl = null;

  function findPost(slug) {
    if (!slug) return null;
    var posts = document.querySelectorAll("#view-article .post");
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].getAttribute("data-slug") === slug) return posts[i];
    }
    return null;
  }
  function showPost(slug) {
    var found = false;
    document.querySelectorAll("#view-article .post").forEach(function (a) {
      var on = a.getAttribute("data-slug") === slug;
      a.hidden = !on;
      if (on) found = true;
    });
    currentSlug = found ? slug : null;
    return found;
  }
  function current() {
    return Object.keys(views).filter(function (k) {
      var el = document.getElementById(views[k]);
      return el && el.classList.contains("active");
    })[0] || "home";
  }

  function focusEl(el) {
    if (!el) return;
    if (!el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      el.setAttribute("tabindex", "-1");
    }
    el.focus({ preventScroll: true });
  }

  function cleanupOnLeave() {
    closeLightbox();
    hidePeek();
    clearTimeout(revealT); revealT = 0;
    clearTimeout(flashT); flashT = 0;
    if (flashEl) { flashEl.classList.remove("flash"); flashEl = null; }
    clearTimeout(hashT); hashT = 0;
    resetGraph();
    stopEgg();
    closeToc();
    closeSites();
    closeClockTip();
    if (tile) tile.classList.remove("big");
  }

  var ENTER = {
    home: "#view-home .letter > p, #view-home .sec, #view-home hr",
    about: "#view-about .letter > p, #view-about .sec, #view-about hr",
    blog: "#view-blog .back-btn, #view-blog .blog-head, #view-blog .post-item",
    article: "#view-article .back-btn, #view-article .post:not([hidden]) .article-head, #view-article .post:not([hidden]) .article-body > *"
  };
  function enter(name, first) {
    if (reduceMotion()) return;
    var els = Array.prototype.slice.call(document.querySelectorAll(ENTER[name] || ""));
    if (first && name !== "blog" && name !== "article") {
      var topEl = document.querySelector(".top");
      if (topEl) els.unshift(topEl);
    }
    if (!els.length) return;
    if (!first) {
      els.forEach(function (el) { el.classList.remove("ent"); });
      void document.body.offsetWidth;
    }
    var limit = Math.min(els.length, 8);
    for (var i = 0; i < limit; i++) {
      (function (el, idx) {
        el.style.setProperty("--k", idx);
        el.classList.add("ent");
        el.addEventListener("animationend", function () {
          el.classList.remove("ent");
        }, { once: true });
      })(els[i], i);
    }
  }

  var wTab = dock ? dock.querySelector('.tab[data-goto="blog"]') : null;
  function syncWritingTabAria(isArticle) {
    if (!wTab) return;
    wTab.classList.toggle("has-toc", isArticle);
    if (isArticle) {
      wTab.setAttribute("aria-controls", "toc");
      wTab.setAttribute("aria-haspopup", "menu");
      wTab.setAttribute("aria-expanded", "false");
    } else {
      wTab.removeAttribute("aria-controls");
      wTab.removeAttribute("aria-haspopup");
      wTab.removeAttribute("aria-expanded");
    }
  }

  function scrollToHashInView(name, hash, instant) {
    if (!hash) return false;
    if (name === "article") {
      if (jumpTo(hash, instant)) return true;
    }
    var activeMain = document.getElementById(views[name]);
    var target = document.getElementById(hash);
    if (target && activeMain && activeMain.contains(target)) {
      target.scrollIntoView({ behavior: instant || reduceMotion() ? "instant" : "smooth", block: "start" });
      focusEl(target);
      return true;
    }
    return false;
  }

  function go(name, slug, fromHistory, opts) {
    opts = opts || {};
    cameFromBlog = Boolean(opts.fromBlog && name === "article");

    var path = name === "home" ? "/" : name === "article" ? "/writing/" + slug : name === "blog" ? "/writing" : "/" + name;
    var curPath = location.pathname.replace(/\/$/, "") || "/";
    if (!fromHistory && (curPath !== path || location.hash)) {
      history.pushState({ view: name, slug: slug || null }, "", path);
    }

    if (name === "article") {
      var pEl = findPost(slug);
      var h1 = pEl && pEl.querySelector("h1");
      document.title = (h1 ? h1.textContent.trim() + " | " : "") + "Bahar Rizqi Patria";
    } else if (name === "blog") {
      document.title = "Writing | Bahar Rizqi Patria";
    } else if (name === "about") {
      document.title = "About & Contact | Bahar Rizqi Patria";
    } else {
      document.title = "Bahar Rizqi Patria";
    }

    var cur = current();
    if (cur === "blog" && name !== "blog") blogScroll = window.scrollY;
    var targetY = (name === "blog" && cur === "article") ? blogScroll : 0;

    /* ALWAYS clear pending fallback leave state before any early return */
    clearTimeout(leaveT); leaveT = 0;
    Object.keys(views).forEach(function (k) {
      var v = document.getElementById(views[k]);
      if (v) v.classList.remove("leave");
    });

    if (!activeVt && booted && cur === name && (name !== "article" || currentSlug === slug)) {
      syncWritingTabAria(name === "article");
      setTab(name === "article" ? "blog" : name);
      if (!fromHistory) window.scrollTo({ top: 0, behavior: reduceMotion() ? "instant" : "smooth" });
      return;
    }
    if (activeVt) {
      try { activeVt.skipTransition(); } catch (e) {}
      activeVt = null;
    }

    cleanupOnLeave();
    syncWritingTabAria(name === "article");
    setTab(name === "article" ? "blog" : name);

    var wasBooted = booted;
    function apply() {
      if (name === "article") {
        initArticleOnce();
        showPost(slug);
      } else {
        currentSlug = null;
      }
      Object.keys(views).forEach(function (k) {
        var v = document.getElementById(views[k]);
        if (!v) return;
        var on = k === name;
        v.classList.remove("leave");
        v.classList.toggle("active", on);
        v.hidden = !on;
      });
      root.setAttribute("data-view", name);
      if (skipLink) skipLink.setAttribute("href", "#" + views[name]);
      if (tile) {
        if (name === "home") tile.setAttribute("aria-current", "page");
        else tile.removeAttribute("aria-current");
      }

      window.scrollTo({ top: targetY, behavior: "instant" });
      enter(name, !wasBooted);
      booted = true;
      readProg();
      closeToc();

      var hash = location.hash ? location.hash.slice(1) : "";
      var focusedHash = hash ? scrollToHashInView(name, hash, true) : false;
      if (wasBooted) {
        if (!focusedHash) {
          var activeMain = document.getElementById(views[name]);
          focusEl(activeMain);
        }
        announce(document.title);
      }
    }

    if (!wasBooted || reduceMotion()) { apply(); return; }
    if (document.startViewTransition) {
      var seq = ++vtSeq;
      root.setAttribute("data-vt", "page");
      var hasTop = function (v) { return v === "home" || v === "about"; };
      if (hasTop(cur) && hasTop(name) && window.scrollY < 2 && targetY < 2) root.setAttribute("data-vt-keep", "");
      else root.removeAttribute("data-vt-keep");
      var vt = document.startViewTransition(apply);
      activeVt = vt;
      var clearVT = function () {
        if (seq === vtSeq) {
          activeVt = null;
          root.removeAttribute("data-vt");
          root.removeAttribute("data-vt-keep");
        }
      };
      vt.finished.then(clearVT, clearVT);
      return;
    }
    var curEl = document.getElementById(views[cur]);
    if (curEl) curEl.classList.add("leave");
    leaveT = setTimeout(apply, 160);
  }

  document.querySelectorAll("[data-goto]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (isModifiedClick(e)) return;
      e.preventDefault();
      if (el.classList.contains("back-btn") && history.state && history.state.view === "article" && cameFromBlog) {
        history.back();
        return;
      }
      go(el.getAttribute("data-goto"));
    });
  });

  document.querySelectorAll("[data-post]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (isModifiedClick(e)) return;
      var sl = el.getAttribute("data-post");
      if (findPost(sl)) {
        e.preventDefault();
        go("article", sl, false, { fromBlog: current() === "blog" && Boolean(el.closest("#view-blog")) });
      }
    });
  });

  function route() {
    var h = location.hash.replace(/^#/, "");
    if (/^(blog|writing)(\/|$)/.test(h)) {
      history.replaceState(null, "", "/" + h.replace(/^blog/, "writing"));
      h = "";
    }
    var path = location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "").replace(/^\//, "");
    if (path.indexOf("writing/") === 0) {
      var sl = path.slice(8);
      if (!findPost(sl)) {
        history.replaceState(null, "", "/writing");
        go("blog", null, true);
        return;
      }
      if (booted && current() === "article" && currentSlug === sl) {
        if (h) jumpTo(h, false);
        else window.scrollTo({ top: 0, behavior: reduceMotion() ? "instant" : "smooth" });
        return;
      }
      go("article", sl, true);
      return;
    }
    if (path === "writing") {
      go("blog", null, true);
      return;
    }
    if (path === "about") {
      if (booted && current() === "about") {
        if (h) scrollToHashInView("about", h, false);
        return;
      }
      go("about", null, true);
      return;
    }
    if (booted && current() === "home") {
      if (h) scrollToHashInView("home", h, false);
      return;
    }
    go("home", null, true);
  }
  window.addEventListener("popstate", route);

  /* Escape only closes open layers; never hijacks browser history */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.isComposing) return;
    if (cmdDlg && cmdDlg.open) return;
    if (lbDlg && (lbDlg.open || lbDlg.classList.contains("open"))) {
      if (!lbDlg.showModal) { e.preventDefault(); closeLightbox(); }
      return;
    }
    if (toc && toc.classList.contains("open")) {
      e.preventDefault();
      closeToc(true);
      return;
    }
    var sWrap = document.querySelector(".sites-wrap") || document.querySelector(".sites");
    if (sWrap && (sWrap.classList.contains("open") || sWrap.matches(":hover") || (e.target && sWrap.contains(e.target)))) {
      closeSites(true);
    }
    var cEl = document.getElementById("clock");
    var cWrap = cEl ? (cEl.closest(".clock-wrap") || cEl) : null;
    if (cWrap && (cWrap.classList.contains("open") || cWrap.matches(":hover") || (e.target && cWrap.contains(e.target)))) {
      closeClockTip(true);
    }
    if (tile) tile.classList.remove("big");
    hidePeek();
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (isModifiedClick(e)) return;
      var id = a.getAttribute("href").slice(1);
      var t = id && document.getElementById(id);
      if (!t) return;
      e.preventDefault();
      clearTimeout(hashT);
      t.scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth", block: "start" });
      focusEl(t);
      var openSel = a.getAttribute("data-open");
      var hop = openSel && document.querySelector(openSel);
      if (hop && !hop.classList.contains("open")) {
        hashT = setTimeout(function () {
          hashT = 0;
          var btn = hop.querySelector("button.r");
          if (btn && !hop.classList.contains("open")) btn.click();
        }, reduceMotion() ? 0 : 380);
      }
    });
  });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  /* ----- copy email with toast + in-place .cp morph ----- */
  document.querySelectorAll(".copy-email").forEach(function (a) {
    var cpT = 0;
    a.addEventListener("click", function (e) {
      if (isModifiedClick(e)) return;
      var mail = a.getAttribute("href").replace(/^mailto:/, "");
      e.preventDefault();
      copyText(mail).then(function () {
        say("Copied: " + mail);
        var cp = a.querySelector(".cp");
        if (cp) {
          clearTimeout(cpT);
          cp.textContent = "copied";
          cp.classList.add("copied");
          cpT = setTimeout(function () {
            cp.textContent = "copy";
            cp.classList.remove("copied");
          }, 1800);
        }
      }, function () {
        location.href = "mailto:" + mail;
      });
    });
  });

  /* ----- reading progress: fill the Writing pill while an article is read ----- */
  var progRaf = 0, lastProg = "";
  function readProg() {
    if (!pill) return;
    if (root.getAttribute("data-view") !== "article") {
      if (lastProg !== "0.000") { lastProg = "0.000"; pill.style.setProperty("--p", "0.000"); }
      return;
    }
    var p = 0;
    var post = document.querySelector("#view-article .post:not([hidden])");
    if (post) {
      var r = post.getBoundingClientRect(), total = r.height - innerHeight;
      p = total <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / total));
    }
    var val = p.toFixed(3);
    if (val !== lastProg) { lastProg = val; pill.style.setProperty("--p", val); }
  }
  window.addEventListener("scroll", function () {
    if (root.getAttribute("data-view") !== "article") return;
    if (!progRaf) progRaf = requestAnimationFrame(function () { progRaf = 0; readProg(); });
  }, { passive: true });

  /* ----- go to a row on any page, open it if it is a hop, and flash it ----- */
  function reveal(view, sel) {
    clearTimeout(revealT); revealT = 0;
    clearTimeout(flashT); flashT = 0;
    if (flashEl) { flashEl.classList.remove("flash"); flashEl = null; }
    var same = current() === view;
    if (!same) go(view);
    revealT = setTimeout(function () {
      revealT = 0;
      var el = document.querySelector(sel);
      if (!el) return;
      var row = el.classList.contains("hop") ? el.querySelector("button.r") : el;
      if (el.classList.contains("hop") && !el.classList.contains("open") && row) row.click();
      el.scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth", block: "center" });
      if (row) {
        row.classList.remove("flash");
        void row.offsetWidth;
        row.classList.add("flash");
        flashEl = row;
        focusEl(row);
        flashT = setTimeout(function () {
          flashT = 0;
          if (flashEl) { flashEl.classList.remove("flash"); flashEl = null; }
        }, 1900);
      }
    }, same ? 0 : (reduceMotion() ? 0 : 450));
  }
  document.querySelectorAll("[data-proof]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (isModifiedClick(e)) return;
      e.preventDefault();
      var v = a.getAttribute("data-proof"), i = v.indexOf("|");
      if (i > 0) reveal(v.slice(0, i), v.slice(i + 1));
    });
  });

  /* ----- project preview: screenshot follows cursor with dt-lerp & decode gate ----- */
  (function () {
    var rows = document.querySelectorAll("#projects a.r[data-peek]");
    if (!rows.length) return;
    var pk = document.createElement("div");
    pk.className = "peek";
    pk.setAttribute("aria-hidden", "true");
    var im = document.createElement("img");
    im.alt = "";
    im.decoding = "async";
    im.hidden = true;
    pk.appendChild(im);
    document.body.appendChild(pk);

    var W = 280, H = 175;
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0, lastT = 0, on = false, loadSeq = 0;
    function src(a) {
      var d = root.getAttribute("data-theme") === "dark" && a.getAttribute("data-peek-dark");
      return d || a.getAttribute("data-peek");
    }
    function spot() {
      var nx = tx + 20, ny = ty - H - 16;
      if (nx + W > innerWidth - 12) nx = tx - W - 20;
      if (ny < 12) ny = ty + 24;
      return [nx, ny];
    }
    function put() { pk.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px"; }
    function tick(now) {
      var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
      lastT = now;
      var p = spot();
      if (reduceMotion()) {
        x = p[0]; y = p[1];
      } else {
        var f = 1 - Math.exp(-14 * dt);
        x += (p[0] - x) * f;
        y += (p[1] - y) * f;
      }
      put();
      if (on && (Math.abs(p[0] - x) > 0.3 || Math.abs(p[1] - y) > 0.3)) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        lastT = 0;
      }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    function hide() {
      on = false;
      loadSeq++;
      cancelAnimationFrame(raf);
      raf = 0;
      lastT = 0;
      pk.classList.remove("on");
    }
    hidePeek = hide;

    rows.forEach(function (a) {
      a.addEventListener("pointerenter", function (e) {
        if (!root.classList.contains("hv") || e.pointerType !== "mouse") return;
        var s = src(a);
        tx = e.clientX; ty = e.clientY;
        if (!on) { var p = spot(); x = p[0]; y = p[1]; put(); }
        on = true;
        kick();
        if (!im.hidden && im.getAttribute("src") === s) {
          pk.classList.add("on");
          return;
        }
        var seq = ++loadSeq;
        var pre = new Image();
        pre.decoding = "async";
        pre.src = s;
        var revealImg = function () {
          if (seq !== loadSeq || !on) return;
          im.hidden = false;
          im.src = s;
          pk.classList.add("on");
        };
        if (pre.decode) pre.decode().then(revealImg, revealImg);
        else { pre.onload = revealImg; pre.onerror = revealImg; }
      });
      a.addEventListener("pointermove", function (e) {
        if (!on || e.pointerType !== "mouse") return;
        tx = e.clientX; ty = e.clientY;
        kick();
      });
      a.addEventListener("pointerleave", hide);
      a.addEventListener("click", hide);
    });
    window.addEventListener("scroll", hide, { passive: true });
  })();

  /* ----- command line: / or Ctrl+K, router-style commands with prefix matching ----- */
  (function () {
    var dlg = cmdDlg;
    if (!dlg || !dlg.showModal) return;
    var input = document.getElementById("cmd-input");
    var list = document.getElementById("cmd-list");
    var out = document.getElementById("cmd-out");
    var trigger = document.getElementById("cmd-trigger");
    var closeBtn = document.getElementById("cmd-close");
    if (!input || !list || !out) return;

    var mail = "careerbahar@gmail.com";
    function ext(u) { return function () { window.open(u, "_blank", "noopener,noreferrer"); }; }
    function themeCmd(t) { return function () { toggleTheme(t); }; }
    var C = [
      ["show experience", "Weave and Telkom Indonesia", function () { reveal("home", "#experience"); }],
      ["show projects", "Louvre, Langit Jakarta, Sport Louvre", function () { reveal("home", "#projects"); }],
      ["show contact", "Email and CV", function () { reveal("home", "#reach"); }],
      ["show education", "Politeknik Negeri Semarang, SMK N 1 Bukateja", function () { reveal("about", "#education"); }],
      ["show toolkit", "MPLS, monitoring, software", function () { reveal("about", "#toolkit"); }],
      ["show certifications", "CCNA and BNSP", function () { reveal("about", "#certs"); }],
      ["goto work", "Work page", function () { go("home"); }],
      ["goto writing", "All posts", function () { go("blog"); }],
      ["goto about", "About & Contact page", function () { go("about"); }]
    ];
    document.querySelectorAll("#view-article .post[data-slug]").forEach(function (a) {
      var sl = a.getAttribute("data-slug"), h = a.querySelector("h1");
      C.push(["read " + sl, h ? h.textContent : sl, function () { if (findPost(sl)) go("article", sl); }]);
    });
    C.push(
      ["open louvre", "louvre.my.id", ext("https://louvre.my.id/")],
      ["open langit-jakarta", "udara.louvre.my.id", ext("https://udara.louvre.my.id/")],
      ["open sport-louvre", "sport.louvre.my.id", ext("https://sport.louvre.my.id/")],
      ["open cv", "One page, PDF", ext("/cv/CV_Bahar_Rizqi_Patria.pdf?v=20261211")],
      ["open github", "github.com/bahawww", ext("https://github.com/bahawww")],
      ["open linkedin", "linkedin.com/in/careerbahar", ext("https://www.linkedin.com/in/careerbahar")],
      ["copy email", mail, function () {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(mail).then(
            function () { say("Copied: " + mail); },
            function () { location.href = "mailto:" + mail; }
          );
        } else {
          location.href = "mailto:" + mail;
        }
      }],
      ["theme dark", "Dark theme", themeCmd("dark")],
      ["theme light", "Light theme", themeCmd("light")],
      ["shortcuts", "Toggle single-key shortcuts", function () { toggleShortcuts(); }],
      ["help", "List every command", null]
    );

    var shown = [], sel = 0, lastMx = -1, lastMy = -1;
    function score(c, q) {
      if (!q) return 1;
      var qw = q.split(/\s+/), cw = c[0].split(" ");
      if (qw.length <= cw.length && qw.every(function (w, i) { return cw[i].indexOf(w) === 0; })) return 3;
      if (c[0].indexOf(q) >= 0) return 2;
      return (c[0] + " " + c[1]).toLowerCase().indexOf(q) >= 0 ? 1 : 0;
    }
    function cmdSay(t, err) { out.textContent = t; out.classList.toggle("err", !!err); }
    function mark() {
      Array.prototype.forEach.call(list.children, function (li, i) {
        li.setAttribute("aria-selected", i === sel ? "true" : "false");
      });
      var cur = list.children[sel];
      if (cur) {
        input.setAttribute("aria-activedescendant", cur.id);
        cur.scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }
    function render() {
      var q = input.value.trim().toLowerCase().replace(/\s+/g, " ");
      if (q === "?") q = "";
      shown = C.map(function (c, i) { return [score(c, q), i, c]; })
        .filter(function (x) { return x[0] > 0; })
        .sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; })
        .map(function (x) { return x[2]; });
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      input.setAttribute("aria-expanded", shown.length > 0 ? "true" : "false");
      list.innerHTML = "";
      shown.forEach(function (c, i) {
        var li = document.createElement("li");
        li.className = "cmd-o";
        li.id = "cmd-o-" + i;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", i === sel ? "true" : "false");
        var a = document.createElement("span"); a.className = "cmd-c"; a.textContent = c[0];
        var b = document.createElement("span"); b.className = "cmd-d"; b.textContent = c[1];
        li.appendChild(a); li.appendChild(b);
        li.addEventListener("mousemove", function (e) {
          if (lastMx === -1 && lastMy === -1) { lastMx = e.clientX; lastMy = e.clientY; return; }
          if (e.clientX === lastMx && e.clientY === lastMy) return;
          lastMx = e.clientX; lastMy = e.clientY;
          if (sel !== i) { sel = i; mark(); }
        });
        li.addEventListener("click", function () { sel = i; run(); });
        list.appendChild(li);
      });
      mark();
    }
    function run() {
      var raw = input.value.trim();
      var c = raw === "?" ? C[C.length - 1] : shown[sel];
      if (!c) {
        var low = raw.toLowerCase(), words = low ? low.split(/\s+/) : [], at = 0, pos = 0;
        for (var i = 0; i < words.length; i++) {
          pos = low.indexOf(words[i], pos);
          var ok = C.some(function (x) {
            var cw = x[0].split(" ");
            return words.slice(0, i + 1).every(function (w, j) { return cw[j] && cw[j].indexOf(w) === 0; });
          });
          if (!ok) { at = pos; break; }
          pos += words[i].length;
          at = pos;
        }
        cmdSay("bahar# " + raw + "\n" + " ".repeat(7 + Math.min(at, raw.length)) + "^\n% Invalid input detected at '^' marker. Type ? for help.", true);
        return;
      }
      if (!c[2]) {
        input.value = "";
        cmdSay("All commands. Short forms work too, like \u201csh pro\u201d.");
        sel = 0;
        render();
        return;
      }
      dlg.close();
      c[2]();
    }
    function open() {
      if (dlg.open) return;
      closeLightbox();
      closeToc();
      input.value = "";
      cmdSay("");
      sel = 0;
      lastMx = -1; lastMy = -1;
      render();
      dlg.showModal();
      input.focus();
    }
    if (trigger) trigger.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", function () { dlg.close(); });
    input.addEventListener("input", function () { sel = 0; cmdSay(""); render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (shown.length) { sel = (sel + 1) % shown.length; mark(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (shown.length) { sel = (sel - 1 + shown.length) % shown.length; mark(); } }
      else if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); if (shown[sel]) { input.value = shown[sel][0]; sel = 0; render(); } }
      else if (e.key === "Enter") { e.preventDefault(); run(); }
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    document.addEventListener("keydown", function (e) {
      if (e.isComposing) return;
      var tg = e.target, typing = tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dlg.open) dlg.close(); else open();
      } else if (e.key === "/" && shortcutsEnabled && !anyModalOpen() && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        open();
      }
    });
  })();

  /* ----- article TOC, headings & lazy article initialization ----- */
  function slugify(t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function heads() {
    var p = document.querySelector("#view-article .post:not([hidden])");
    return p ? Array.prototype.slice.call(p.querySelectorAll(".article-body h2")) : [];
  }
  function jumpTo(id, instant) {
    var h = heads().filter(function (x) { return x.id === id || x.getAttribute("data-anchor") === id; })[0];
    if (!h) return false;
    h.scrollIntoView({ behavior: instant || reduceMotion() ? "instant" : "smooth", block: "start" });
    focusEl(h);
    return true;
  }

  var toc = document.getElementById("toc");
  function closeToc(back) {
    if (!toc || !toc.classList.contains("open")) return;
    toc.classList.remove("open");
    if (wTab && current() === "article") wTab.setAttribute("aria-expanded", "false");
    if (back && wTab) wTab.focus();
  }
  function openToc() {
    if (!toc) return;
    var hs = heads();
    toc.innerHTML = "";
    var all = document.createElement("button");
    all.type = "button";
    all.className = "toc-all";
    all.setAttribute("role", "menuitem");
    all.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8H3"/><path d="M7 12 3 8l4-4"/></svg><span>All posts</span>';
    all.addEventListener("click", function () { closeToc(); go("blog"); });
    toc.appendChild(all);
    var cur = 0;
    hs.forEach(function (h, i) { if (h.getBoundingClientRect().top < 120) cur = i; });
    hs.forEach(function (h, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "menuitem");
      b.textContent = h.textContent.trim();
      if (i === cur && window.scrollY > 40) b.setAttribute("aria-current", "true");
      b.addEventListener("click", function () {
        closeToc();
        var id = h.id || h.getAttribute("data-anchor");
        if (id) {
          history.replaceState(history.state, "", location.pathname + "#" + id);
          jumpTo(id);
        }
      });
      toc.appendChild(b);
    });
    toc.classList.add("open");
    if (wTab) wTab.setAttribute("aria-expanded", "true");
    var first = toc.querySelector('[aria-current="true"]') || toc.children[1] || toc.children[0];
    if (first) first.focus({ preventScroll: true });
  }
  if (wTab && toc) {
    wTab.addEventListener("click", function (e) {
      if (current() !== "article") return;
      if (isModifiedClick(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (toc.classList.contains("open")) closeToc(); else openToc();
    }, true);
    toc.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(toc.querySelectorAll("button"));
      if (!items.length) return;
      var i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        var n = items.length;
        items[(i + (e.key === "ArrowDown" ? 1 : n - 1) + n) % n].focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeToc(true);
      } else if (e.key === "Tab") {
        closeToc();
      }
    });
    document.addEventListener("click", function (e) {
      if (!toc.contains(e.target) && !wTab.contains(e.target)) closeToc();
    });
  }

  /* ----- j / k: move between rows (or between headings in an article) ----- */
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || !shortcutsEnabled || anyModalOpen()) return;
    var k = e.key.toLowerCase();
    if (k !== "j" && k !== "k") return;
    var tg = e.target;
    if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
    if (toc && toc.classList.contains("open")) return;
    e.preventDefault();
    var v = current(), dir = k === "j" ? 1 : -1;
    if (v === "article") {
      var hs = heads(), y = 70, i;
      if (dir > 0) { for (i = 0; i < hs.length; i++) if (hs[i].getBoundingClientRect().top > y + 2) break; }
      else { for (i = hs.length - 1; i >= 0; i--) if (hs[i].getBoundingClientRect().top < y - 2) break; }
      if (hs[i]) {
        hs[i].scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth", block: "start" });
        focusEl(hs[i]);
      } else if (dir < 0) {
        window.scrollTo({ top: 0, behavior: reduceMotion() ? "instant" : "smooth" });
      }
      return;
    }
    var items = Array.prototype.slice.call(
      document.querySelectorAll("#" + views[v] + " a.r:not(.r-static), #" + views[v] + " button.r:not(.r-static), #" + views[v] + " .post-item")
    ).filter(function (el) { return el.offsetParent !== null; });
    if (!items.length) return;
    var at = items.indexOf(document.activeElement), next;
    if (at >= 0) {
      next = items[Math.min(items.length - 1, Math.max(0, at + dir))];
    } else {
      var vis = items.filter(function (el) { var r = el.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight - 140; });
      next = dir > 0 ? (vis[0] || items[0]) : (vis[vis.length - 1] || items[items.length - 1]);
    }
    next.focus({ preventScroll: true });
    next.scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth", block: "nearest" });
  });

  /* ----- lazy article enhancements (initialized once on first article entry) ----- */
  var articleInited = false;
  function initArticleOnce() {
    if (articleInited) return;
    articleInited = true;

    /* 1. Relative post dates (guard future dates) */
    document.querySelectorAll(".article-head .post-date[data-date]").forEach(function (el) {
      var d = new Date(el.getAttribute("data-date") + "T00:00:00");
      if (isNaN(d.getTime())) return;
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var days = Math.floor((today - d) / 864e5);
      var base = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      if (days < 0) { el.textContent = base; return; }
      var rel = days === 0 ? "today" : days < 7 ? days + "d ago" : days < 30 ? Math.floor(days / 7) + "w ago" : days < 365 ? Math.floor(days / 30) + "mo ago" : Math.floor(days / 365) + "y ago";
      el.textContent = base + " (" + rel + ")";
    });

    /* 2. Syntax highlight + terminal frames + .codebox-copy */
    (function () {
      function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
      var RULES = {
        sh: [
          [/#.*$/, "com"], [/^\$ /, "prompt"], [/'[^']*'|"[^"]*"/, "str"],
          [/(^|\|\s*|\$ )[A-Za-z0-9_.\/-]+/, "fn"], [/\s--?[A-Za-z][\w-]*/, "flag"],
          [/\b\d+(:\d+)?\b/, "num"], [/\$[A-Z_]+/, "var"]
        ],
        text: [
          [/\b\d[\d,.]*%?/, "num"], [/^[A-Z][A-Za-z ]+?(?=\s{2,}[A-Z])/, "type"],
          [/\b(Accuracy|Median error)\b/, "type"], [/\(.*?\)/, "com"]
        ]
      };
      function hl(line, rules) {
        var out = "", rest = line, guard = 0;
        while (rest.length && guard++ < 500) {
          var best = null;
          rules.forEach(function (r) {
            var re = new RegExp(r[0].source, "m"), m = re.exec(rest);
            if (m && m[0].length && (!best || m.index < best.i)) best = { i: m.index, t: m[0], c: r[1] };
          });
          if (!best) { out += esc(rest); break; }
          out += esc(rest.slice(0, best.i));
          var tok = best.t, lead = "";
          if (best.c === "fn" && /^(\|\s*|\$ )/.test(tok)) {
            lead = tok.match(/^(\|\s*|\$ )/)[0];
            tok = tok.slice(lead.length);
            out += lead === "$ " ? '<span class="tk-prompt">$ </span>' : esc(lead);
          }
          out += '<span class="tk-' + best.c + '">' + esc(tok) + "</span>";
          rest = rest.slice(best.i + best.t.length);
          rules = rules.map(function (r) { return r[1] === "prompt" ? [/(?!)/, "prompt"] : r; });
        }
        return out;
      }
      document.querySelectorAll("#view-article pre.code").forEach(function (pre) {
        var lang = pre.getAttribute("data-lang") || "text", rules = RULES[lang] || RULES.text;
        var src = pre.textContent.replace(/\n$/, "");
        pre.innerHTML = src.split("\n").map(function (l) {
          var r = rules;
          if (lang === "sh" && !/^\$ /.test(l)) r = rules.filter(function (x) { return x[1] !== "fn"; });
          return '<span class="line">' + hl(l, r) + "</span>";
        }).join("");
        var box = document.createElement("div");
        box.className = "codebox";
        var label = lang === "sh" ? "bash" : "output";
        box.innerHTML = '<div class="codebox-bar"><span class="codebox-lang" aria-hidden="true">' + label + '</span><button class="codebox-copy" type="button" aria-label="Copy ' + label + '">Copy</button></div>';
        pre.parentNode.insertBefore(box, pre);
        box.appendChild(pre);
        pre.setAttribute("data-scroll-label", (lang === "sh" ? "Terminal commands" : "Output") + ", scrollable");

        var copyBtn = box.querySelector(".codebox-copy"), copyT = 0;
        if (copyBtn) {
          copyBtn.addEventListener("click", function () {
            copyText(pre.textContent).then(function () {
              clearTimeout(copyT);
              copyBtn.textContent = "Copied";
              copyBtn.classList.add("copied");
              say("Code copied");
              copyT = setTimeout(function () {
                copyBtn.textContent = "Copy";
                copyBtn.classList.remove("copied");
              }, 1800);
            }, function () {});
          });
        }
      });
    })();

    /* 3. Heading anchors: h2#id inside .h-wrap with sibling a.h-anchor */
    document.querySelectorAll("#view-article .post").forEach(function (post) {
      var slug = post.getAttribute("data-slug"), used = {};
      post.querySelectorAll(".article-body h2").forEach(function (h) {
        var titleText = h.textContent.trim();
        var base = slugify(titleText) || "section", id = base, n = 2;
        while (used[id] || document.getElementById(id)) id = base + "-" + n++;
        used[id] = 1;
        h.id = id;
        h.setAttribute("data-anchor", id);

        var wrap = document.createElement("div");
        wrap.className = "h-wrap";
        h.parentNode.insertBefore(wrap, h);
        wrap.appendChild(h);

        var a = document.createElement("a");
        a.className = "h-anchor";
        a.href = "/writing/" + slug + "#" + id;
        a.textContent = "#";
        a.setAttribute("aria-label", "Copy link to \u201c" + titleText + "\u201d");
        a.addEventListener("click", function (e) {
          if (isModifiedClick(e)) return;
          e.preventDefault();
          history.replaceState(history.state, "", "/writing/" + slug + "#" + id);
          jumpTo(id);
          var url = location.origin + "/writing/" + slug + "#" + id;
          copyText(url).then(function () { say("Link copied"); }, function () {});
        });
        wrap.appendChild(a);
      });
    });

    /* 4. Native <dialog id="lightbox"> + theme-peek figure toggle */
    (function () {
      var lbImg = document.getElementById("lb-img") || (lbDlg && lbDlg.querySelector("img"));
      var lbCap = document.getElementById("lb-cap") || (lbDlg && lbDlg.querySelector("figcaption"));
      var lbClose = document.getElementById("lb-close");

      closeLightbox = function () {
        if (!lbDlg) return;
        if (lbDlg.showModal) { if (lbDlg.open) lbDlg.close(); }
        else { lbDlg.classList.remove("open"); lbDlg.setAttribute("aria-hidden", "true"); }
      };

      function pickFigureImg(container, fig) {
        var imgs = container.querySelectorAll("img");
        if (!imgs.length) return null;
        if (imgs.length === 1) return imgs[0];
        var isDark = (root.getAttribute("data-theme") === "dark") !== Boolean(fig && fig.classList.contains("flip-theme"));
        var target = container.querySelector(isDark ? "img.only-dark" : "img.only-light");
        if (target) return target;
        for (var i = 0; i < imgs.length; i++) {
          if (window.getComputedStyle(imgs[i]).display !== "none") return imgs[i];
        }
        return imgs[0];
      }

      function openLightbox(img, fig) {
        if (!lbDlg || !lbImg || !img) return;
        var fullSrc = img.getAttribute("src") || img.currentSrc;
        lbImg.src = fullSrc;
        lbImg.alt = img.alt || "";
        if (lbCap) {
          var capEl = fig && fig.querySelector("figcaption");
          var capText = "";
          if (capEl) {
            var clone = capEl.cloneNode(true);
            clone.querySelectorAll(".fig-theme-btn, button").forEach(function (b) { b.remove(); });
            capText = clone.textContent.trim();
          }
          lbCap.textContent = capText;
          lbCap.hidden = !capText;
        }
        if (lbDlg.showModal) {
          if (!lbDlg.open) lbDlg.showModal();
        } else {
          lbDlg.classList.add("open");
          lbDlg.setAttribute("aria-hidden", "false");
        }
        if (lbClose) lbClose.focus();
      }

      if (lbDlg) {
        lbDlg.addEventListener("click", function (e) {
          if (e.target === lbDlg || !lbDlg.showModal) closeLightbox();
        });
        if (lbClose) lbClose.addEventListener("click", closeLightbox);
      }

      document.querySelectorAll("#view-article .fig-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var fig = btn.closest(".fig");
          openLightbox(pickFigureImg(btn, fig), fig);
        });
      });
      /* fallback for any unwrapped figure images */
      document.querySelectorAll("#view-article .article-body .fig img").forEach(function (img) {
        if (img.closest(".fig-btn")) return;
        img.addEventListener("click", function () {
          openLightbox(img, img.closest(".fig"));
        });
      });

      document.querySelectorAll("#view-article .fig-theme-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var fig = btn.closest(".fig");
          if (!fig) return;
          fig.classList.toggle("flip-theme");
          syncFigThemeBtns();
        });
      });
      syncFigThemeBtns();
    })();

    /* 5. Graph demo with signal pulses & fail shake */
    (function () {
      var fig = document.getElementById("graph-demo");
      if (!fig) return;
      var btn = fig.querySelector(".dg-run"), status = fig.querySelector(".dg-status");
      var svgEl = fig.querySelector("svg");
      if (!btn || !status) return;

      var N = {}, DEPS = { schema: [], api: ["schema"], migration: ["schema"], ui: ["api"], contract: ["api"], release: ["ui", "contract", "migration"] };
      var NAME = { schema: "Schema", api: "API", migration: "Migration", ui: "UI", contract: "Contract", release: "Release" };
      var edges = Array.prototype.slice.call(fig.querySelectorAll(".d-line[data-from]"));
      var running = false, timers = [], pktRafs = [];

      function armed() { return Object.keys(N).filter(function (k) { return N[k].g.classList.contains("armed"); }); }
      function dgSay(t) { status.textContent = t; }
      function setNode(id, state, text) {
        var n = N[id];
        ["wait", "run", "fail", "pass"].forEach(function (c) { n.g.classList.toggle(c, c === state); });
        if (state !== "fail") n.g.classList.remove("shake");
        n.sub.textContent = text || n.text;
      }
      function setNodesDisabled(on) {
        Object.keys(N).forEach(function (k) {
          if (on) N[k].g.setAttribute("aria-disabled", "true");
          else N[k].g.removeAttribute("aria-disabled");
        });
      }
      function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
      function clearPackets() {
        pktRafs.forEach(cancelAnimationFrame);
        pktRafs = [];
        if (svgEl) svgEl.querySelectorAll(".dg-pkt").forEach(function (c) { c.remove(); });
      }
      function pulseEdge(path) {
        if (reduceMotion() || !svgEl || !path.getTotalLength) return;
        var pkt = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        pkt.setAttribute("class", "dg-pkt");
        pkt.setAttribute("r", "2.5");
        svgEl.appendChild(pkt);
        var len = path.getTotalLength(), t0 = 0, dur = 280;
        function step(ts) {
          if (!running) { pkt.remove(); return; }
          if (!t0) t0 = ts;
          var prog = Math.min(1, (ts - t0) / dur);
          var pt = path.getPointAtLength(len * prog);
          pkt.setAttribute("cx", pt.x.toFixed(1));
          pkt.setAttribute("cy", pt.y.toFixed(1));
          if (prog < 1) {
            pktRafs.push(requestAnimationFrame(step));
          } else {
            pkt.remove();
          }
        }
        pktRafs.push(requestAnimationFrame(step));
      }

      function reset() {
        timers.forEach(clearTimeout);
        timers = [];
        clearPackets();
        running = false;
        btn.disabled = false;
        setNodesDisabled(false);
        Object.keys(N).forEach(function (k) { setNode(k, null); N[k].g.classList.remove("shake"); });
        edges.forEach(function (e) { e.classList.remove("live"); });
        fig.classList.remove("running");
      }
      resetGraph = reset;

      fig.querySelectorAll(".gn").forEach(function (g) {
        var id = g.getAttribute("data-node"), sub = g.querySelector(".d-s");
        N[id] = { g: g, sub: sub, text: sub ? sub.textContent : "" };
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-pressed", "false");
        g.setAttribute("aria-label", NAME[id] + ": make its check fail once");
        function toggle() {
          if (running) return;
          var on = !g.classList.contains("armed");
          g.classList.toggle("armed", on);
          g.setAttribute("aria-pressed", on ? "true" : "false");
          var a = armed();
          dgSay(a.length ? a.map(function (k) { return NAME[k]; }).join(" and ") + " will fail once. Press Run graph." : "Tap a node to make its check fail once.");
        }
        g.addEventListener("mousedown", function (e) { e.preventDefault(); });
        g.addEventListener("click", toggle);
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });

      btn.addEventListener("click", function () {
        var fast = reduceMotion();
        var T = fast ? 260 : 700, F = fast ? 160 : 450, P = fast ? 120 : 300;
        reset();
        running = true;
        btn.disabled = true;
        setNodesDisabled(true);
        fig.classList.add("running");
        var fails = armed(), failed = {}, done = {}, started = {};
        Object.keys(N).forEach(function (k) {
          setNode(k, "wait");
          N[k].g.classList.remove("armed");
          N[k].g.setAttribute("aria-pressed", "false");
        });
        dgSay("Running. Each node starts as soon as the nodes it waits for pass.");
        function tick() {
          Object.keys(DEPS).forEach(function (id) {
            if (started[id] || !DEPS[id].every(function (d) { return done[d]; })) return;
            started[id] = true;
            run(id);
          });
        }
        function run(id) {
          setNode(id, "run", "running\u2026");
          if (fails.indexOf(id) >= 0 && !failed[id]) {
            later(function () {
              failed[id] = true;
              setNode(id, "fail", "check failed");
              if (!reduceMotion()) {
                N[id].g.classList.remove("shake");
                N[id].g.getBoundingClientRect();
                N[id].g.classList.add("shake");
              }
              dgSay(NAME[id] + " failed. Only " + NAME[id] + " is retried; the other branches keep going.");
              later(function () {
                N[id].g.classList.remove("shake");
                run(id);
              }, P);
            }, F);
            return;
          }
          later(function () {
            done[id] = true;
            setNode(id, "pass", failed[id] ? "passed on retry" : "passed");
            edges.forEach(function (e) {
              if (e.getAttribute("data-from") === id) {
                e.classList.add("live");
                pulseEdge(e);
              }
            });
            if (id === "release") {
              running = false;
              btn.disabled = false;
              btn.textContent = "Run again";
              setNodesDisabled(false);
              var f = Object.keys(failed);
              dgSay(f.length
                ? "Release passed. " + f.map(function (k) { return NAME[k]; }).join(" and ") + " failed once and " + (f.length > 1 ? "were" : "was") + " retried without restarting the rest."
                : "Release passed. Six checks, no retries. Tap a node to make it fail.");
              return;
            }
            tick();
          }, T);
        }
        tick();
      });
    })();

    /* 6. Shared ResizeObserver + rAF-throttled scroll handler for .fig-scroll & pre.code */
    (function () {
      var scrollEls = Array.prototype.slice.call(document.querySelectorAll("#view-article .fig-scroll, #view-article pre.code"));
      if (!scrollEls.length) return;

      function checkEdge(el) {
        var over = el.scrollWidth > el.clientWidth + 1;
        el.classList.toggle("at-end", !over || el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
        el.classList.toggle("has-overflow", over);
        if (el.classList.contains("fig-scroll")) {
          var svg = el.querySelector("svg"), name = svg && svg.getAttribute("aria-label");
          if (over) {
            el.setAttribute("tabindex", "0");
            el.setAttribute("role", "region");
            el.setAttribute("aria-label", "Diagram, scroll sideways" + (name ? ": " + name.split(":")[0] : ""));
          } else {
            el.removeAttribute("tabindex");
            el.removeAttribute("role");
            el.removeAttribute("aria-label");
          }
        } else {
          if (over) {
            el.setAttribute("tabindex", "0");
            el.setAttribute("aria-label", el.getAttribute("data-scroll-label") || "Code, scrollable");
          } else {
            el.removeAttribute("tabindex");
            el.removeAttribute("aria-label");
          }
        }
      }

      var ro = window.ResizeObserver ? new ResizeObserver(function (entries) {
        entries.forEach(function (en) { checkEdge(en.target); });
      }) : null;

      scrollEls.forEach(function (el) {
        var sRaf = 0;
        el.addEventListener("scroll", function () {
          if (!sRaf) sRaf = requestAnimationFrame(function () { sRaf = 0; checkEdge(el); });
        }, { passive: true });
        if (ro) ro.observe(el);
        checkEdge(el);
      });
    })();

    /* 7. Pause offscreen SVG animations via IntersectionObserver */
    if (window.IntersectionObserver) {
      var svgObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          en.target.classList.toggle("offscreen", !en.isIntersecting);
        });
      });
      document.querySelectorAll(".diagram").forEach(function (svg) { svgObs.observe(svg); });
    }
  }

  route();
})();

/* loading skeleton: mark each image when it has loaded (or failed), so the pulse stops */
(function () {
  function done(img) { img.classList.add("is-loaded"); }
  document.querySelectorAll(".tile img, .article-body .fig img").forEach(function (img) {
    if (img.complete) done(img);
    else {
      img.addEventListener("load", function () { done(img); }, { once: true });
      img.addEventListener("error", function () { done(img); }, { once: true });
    }
  });
})();
