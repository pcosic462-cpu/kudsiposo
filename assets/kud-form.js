/* „Prva žurka u novim prostorijama“ – upload form (guests can only upload; they never see other photos). */
(function () {
  "use strict";
  var API = (window.KUD_API || "").trim();
  if (!API) return;                                   // feature off until the backend URL is set
  var MAX_EDGE = 1600, QUALITY = 0.82;

  var wrap = document.createElement("section");
  wrap.id = "kud-cta-wrap";
  wrap.innerHTML =
    '<button type="button" id="kud-cta"><span class="band1"><span class="line1"><svg class="cam" viewBox="0 0 64 48" aria-hidden="true" focusable="false"><path d="M22 4h20l4 7h12a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4h12z" fill="#f4eddd"/><circle cx="32" cy="29" r="13" fill="#e3241a"/><circle cx="32" cy="29" r="9" fill="#11100e"/><circle cx="28.5" cy="25.5" r="3" fill="#f4eddd"/><rect x="48" y="15" width="8" height="4" fill="#e3241a"/></svg><span class="big">PRVA ŽURKA</span></span></span>' +
        '<span class="band2">u novim prostorijama</span><span class="sub">ostavi uspomenu</span></button>';
  document.body.appendChild(wrap);

  var modal = document.createElement("div");
  modal.id = "kud-modal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
  modal.innerHTML =
    '<div class="kud-emb" aria-hidden="true"></div>' +
    '<div class="kud-body">' +
      '<div class="kud-top"><h2 class="kud-h"><span class="band1"><span class="line1"><svg class="cam" viewBox="0 0 64 48" aria-hidden="true" focusable="false"><path d="M22 4h20l4 7h12a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4h12z" fill="#f4eddd"/><circle cx="32" cy="29" r="13" fill="#e3241a"/><circle cx="32" cy="29" r="9" fill="#11100e"/><circle cx="28.5" cy="25.5" r="3" fill="#f4eddd"/><rect x="48" y="15" width="8" height="4" fill="#e3241a"/></svg><span class="big">PRVA ŽURKA</span></span></span>' +
        '<span class="band2">u novim prostorijama</span><span class="sub">ostavi uspomenu</span></h2>' +
      '<button type="button" class="kud-x" aria-label="Zatvori">✕</button></div>' +
      '<form class="kud-f" id="kud-form" novalidate autocomplete="off">' +
        '<div><label for="kud-name">Ime KUD-a <b>*</b></label>' +
          '<input type="text" id="kud-name" list="kud-names" maxlength="60" placeholder="npr. KUD Vidovdan" autocapitalize="words" enterkeyhint="next" required>' +
          '<datalist id="kud-names"></datalist></div>' +
        '<div class="kud-row2">' +
          '<div><label for="kud-grad">Grad</label><input type="text" id="kud-grad" maxlength="40" placeholder="npr. Beč" autocapitalize="words" enterkeyhint="next"></div>' +
          '<div><label for="kud-ljudi">Broj ljudi</label><input type="number" id="kud-ljudi" inputmode="numeric" min="1" max="500" placeholder="0"></div>' +
        '</div>' +
        '<div><label>Slika <b>*</b></label>' +
          '<div class="kud-photo-btns">' +
            '<label class="kud-pbtn main"><svg class="kud-cam-ic" viewBox="0 0 64 48" aria-hidden="true" focusable="false"><path d="M22 4h20l4 7h12a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4h12z" fill="#f4eddd"/><circle cx="32" cy="29" r="13" fill="#e3241a"/><circle cx="32" cy="29" r="9" fill="#11100e"/><circle cx="28.5" cy="25.5" r="3" fill="#f4eddd"/><rect x="48" y="15" width="8" height="4" fill="#e3241a"/></svg>SLIKAJ<input type="file" id="kud-cam" accept="image/*" capture="environment"></label>' +
          '</div>' +
          '<div id="kud-prev"><img alt="Pregled slike"><div class="meta"></div></div></div>' +
        '<div class="kud-err" id="kud-err"></div>' +
        '<button type="submit" class="kud-send" id="kud-send">POŠALJI</button>' +
      '</form>' +
      '<div class="kud-busy" id="kud-busy"><div class="big">ŠALJEM…</div><div class="kud-bar"><i></i></div></div>' +
      '<div class="kud-thanks" id="kud-thanks">' +
        '<img alt="" id="kud-thx-img"><div class="h1">HVALA!</div><div class="h2" id="kud-thx-name"></div>' +
        '<div class="p">Tvoj KUD je na zidu. Živeli!</div>' +
        '<div class="btns"><button type="button" class="kud-send" id="kud-again">JOŠ JEDNA SLIKA</button>' +
        '<button type="button" class="kud-pbtn" id="kud-back">NAZAD NA CENOVNIK</button></div>' +
      '</div>' +
    '</div>' +
    '<div class="kud-emb" aria-hidden="true"></div>';
  document.body.appendChild(modal);

  var $ = function (id) { return document.getElementById(id); };
  var form = $("kud-form"), err = $("kud-err"), send = $("kud-send");
  var busy = $("kud-busy"), thanks = $("kud-thanks"), prev = $("kud-prev");
  var photoB64 = null, photoURL = null, namesLoaded = false;

  // show the button once the intro is over (window.__introDone is set by the intro script)
  (function waitIntro() { if (window.__introDone) wrap.classList.add("on"); else setTimeout(waitIntro, 200); })();

  function openModal() {
    modal.classList.add("on"); document.documentElement.style.overflow = "hidden";
    showForm(); loadNames();
    try { history.pushState({ kud: 1 }, ""); } catch (e) {}
  }
  function closeModal(fromPop) {
    modal.classList.remove("on"); document.documentElement.style.overflow = "";
    if (!fromPop) { try { if (history.state && history.state.kud) history.back(); } catch (e) {} }
  }
  window.addEventListener("popstate", function () { if (modal.classList.contains("on")) closeModal(true); });
  $("kud-cta").addEventListener("click", openModal);
  modal.querySelector(".kud-x").addEventListener("click", function () { closeModal(false); });
  $("kud-back").addEventListener("click", function () { closeModal(false); });
  $("kud-again").addEventListener("click", function () { resetPhoto(); showForm(); });

  function showForm() { form.style.display = ""; busy.classList.remove("on"); thanks.classList.remove("on"); }
  function setErr(m) { err.textContent = m || ""; err.classList.toggle("on", !!m); }

  function loadNames() {
    if (namesLoaded) return;
    fetch(API + "?action=names", { method: "GET" }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.names) return;
      namesLoaded = true;
      var dl = $("kud-names"); dl.innerHTML = "";
      j.names.forEach(function (n) { var o = document.createElement("option"); o.value = n; dl.appendChild(o); });
    }).catch(function () {});
  }

  function resetPhoto() {
    photoB64 = null; if (photoURL) URL.revokeObjectURL(photoURL); photoURL = null;
    prev.classList.remove("on"); $("kud-cam").value = "";
  }

  // ---- client-side compression: long edge 1600 px, JPEG ~0.82 ----
  function loadImage(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return viaImg(file); });
    }
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error("img")); };
      im.src = u;
    });
  }
  function compress(file) {
    return loadImage(file).then(function (img) {
      var w = img.width, h = img.height, s = Math.min(1, MAX_EDGE / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
      var c = document.createElement("canvas"); c.width = cw; c.height = ch;
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cw, ch);
      g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, cw, ch);
      if (img.close) img.close();
      return new Promise(function (res) {
        if (c.toBlob) c.toBlob(function (b) { res({ blob: b, w: cw, h: ch, url: null, c: c }); }, "image/jpeg", QUALITY);
        else res({ blob: null, w: cw, h: ch, c: c });
      });
    }).then(function (o) {
      var dataUrl = o.c.toDataURL("image/jpeg", QUALITY);
      return { b64: dataUrl.slice(dataUrl.indexOf(",") + 1), url: o.blob ? URL.createObjectURL(o.blob) : dataUrl, w: o.w, h: o.h,
               kb: Math.round((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75 / 1024) };
    });
  }
  function onPick(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    setErr(""); send.disabled = true; send.textContent = "PRIPREMAM…";
    compress(f).then(function (r) {
      resetPhoto(); photoB64 = r.b64; photoURL = r.url;
      prev.querySelector("img").src = r.url;
      prev.querySelector(".meta").textContent = r.w + " × " + r.h + " px · " + r.kb + " KB";
      prev.classList.add("on");
    }).catch(function () { setErr("Ova slika ne može da se otvori. Probaj drugu."); })
      .then(function () { send.disabled = false; send.textContent = "POŠALJI"; });
  }
  $("kud-cam").addEventListener("change", onPick);

  function post(body, tries) {
    return fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .catch(function (e) { if (tries > 1) return new Promise(function (r) { setTimeout(r, 1500); }).then(function () { return post(body, tries - 1); }); throw e; });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var kud = $("kud-name").value.trim();
    if (!kud) { setErr("Upiši ime KUD-a."); $("kud-name").focus(); return; }
    if (!photoB64) { setErr("Dodaj sliku – pritisni SLIKAJ."); return; }
    setErr("");
    form.style.display = "none"; busy.classList.add("on");
    post({ action: "upload", kud: kud, grad: $("kud-grad").value.trim(), ljudi: $("kud-ljudi").value, photo: photoB64 }, 3)
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "fail");
        busy.classList.remove("on");
        $("kud-thx-name").textContent = kud.toUpperCase();
        $("kud-thx-img").src = photoURL || "";
        thanks.classList.add("on");
        namesLoaded = false;
      })
      .catch(function () {
        busy.classList.remove("on"); form.style.display = "";
        setErr("Slanje nije uspelo. Proveri internet i pritisni POŠALJI ponovo.");
      });
  });
})();
