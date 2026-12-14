/* ===== Kişisel ayarlar — buradan değiştir ===== */
const MESAJ = "YIL DÖNÜMÜMÜZ KUTLU OLSUN BİTANEMMMM";
const ALT_YAZI = "ve saymaya devam ediyorum";
const BASLANGIC_TARIHI = "2022-12-22T00:00:00";
/* ============================================== */

(function () {
  const $ = (id) => document.getElementById(id);
  const wall = $("wall");
  const root = document.documentElement;
  const files = (typeof PHOTO_FILES !== "undefined" ? PHOTO_FILES : []);
  const songFile = (typeof SONG_FILE !== "undefined" ? SONG_FILE : "");

  $("message").textContent = MESAJ;
  $("subtext").textContent = ALT_YAZI;

  /* ---------- Fotoğraf listesi ---------- */
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const pad4 = (n) => String(n).padStart(4, "0");
  let sources = shuffle(files.map((name, i) => ({
    thumb: "thumbs/" + pad4(i) + ".jpg",
    full: encodeURI(name),
    key: name
  })));
  let PLACEHOLDERS = 0;
  if (!sources.length) PLACEHOLDERS = 160; // henüz fotoğraf yoksa boş kareler

  function total() { return sources.length || PLACEHOLDERS; }

  function updateCount() {
    const n = sources.length;
    $("photoCount").textContent = n + " / " + n + " fotoğraf";
  }

  /* ---------- Izgara hesabı ---------- */
  function computeGrid() {
    const W = window.innerWidth, H = window.innerHeight, n = total();
    let best = null, bestTotal = Infinity;
    for (let cols = 4; cols <= 120; cols++) {
      const rows = Math.max(1, Math.round(H / (W / cols)));
      const cells = cols * rows;
      if (cells >= n && cells < bestTotal) { bestTotal = cells; best = cols; }
    }
    if (best === null) best = 120;
    const rowsNeeded = Math.ceil(n / best);
    root.style.setProperty("--cols", best);
    root.style.setProperty("--row", (H / rowsNeeded) + "px");
  }

  /* ---------- Parçalı çizim ---------- */
  let token = 0;
  function render() {
    const my = ++token;
    wall.textContent = "";
    computeGrid();
    const list = sources.length ? sources : new Array(PLACEHOLDERS).fill("");
    let i = 0;
    (function chunk() {
      if (my !== token) return;
      const frag = document.createDocumentFragment();
      const end = Math.min(i + 60, list.length);
      for (; i < end; i++) {
        const img = document.createElement("img");
        img.className = "tile";
        img.decoding = "async";
        img.alt = "";
        if (list[i]) { img.src = list[i].thumb; img.dataset.i = i; }
        else img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
        frag.appendChild(img);
      }
      wall.appendChild(frag);
      if (i < list.length) requestAnimationFrame(chunk);
    })();
  }

  /* Kenardaki kareler ekran dışına taşmasın diye büyütme noktası */
  wall.addEventListener("mouseover", (e) => {
    const t = e.target;
    if (!t.classList || !t.classList.contains("tile")) return;
    const r = t.getBoundingClientRect();
    const cx = (r.left + r.width / 2) / window.innerWidth;
    const cy = (r.top + r.height / 2) / window.innerHeight;
    t.style.transformOrigin = (cx * 100).toFixed(1) + "% " + (cy * 100).toFixed(1) + "%";
  });

  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 150); });

  /* ---------- Sayaç ---------- */
  const start = new Date(BASLANGIC_TARIHI).getTime();
  const two = (n) => String(n).padStart(2, "0");
  function tick() {
    let s = Math.max(0, Math.floor((Date.now() - start) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    $("cDays").textContent = d;
    $("cHours").textContent = two(h);
    $("cMins").textContent = two(m);
    $("cSecs").textContent = two(s);
  }
  tick(); setInterval(tick, 1000);

  /* ---------- Müzik ---------- */
  const audio = new Audio();
  audio.loop = true;
  audio.preload = "auto";
  const btn = $("musicBtn"), label = $("musicLabel");
  let hasSong = false;

  function setSong(src) {
    audio.src = src; hasSong = true; refreshBtn();
  }
  function refreshBtn() {
    if (!hasSong) label.textContent = "şarkı yok";
    else label.textContent = audio.paused ? "müziği çal" : "müziği durdur";
  }
  function play() {
    if (!hasSong) return;
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  }
  audio.addEventListener("play", refreshBtn);
  audio.addEventListener("pause", refreshBtn);

  if (songFile) setSong(encodeURI(songFile)); else refreshBtn();

  btn.addEventListener("click", () => {
    if (!hasSong) { $("songInput").click(); return; }
    if (audio.paused) play(); else audio.pause();
  });

  // İlk dokunuşta/tuşta müziği başlat (düğmeler kendi işini yapar)
  let autoStarted = false;
  function firstGesture(e) {
    if (autoStarted) return;
    if (e.target.closest && e.target.closest(".pill")) { autoStarted = true; cleanup(); return; }
    autoStarted = true; cleanup(); play();
  }
  function cleanup() {
    document.removeEventListener("pointerdown", firstGesture, true);
    document.removeEventListener("keydown", firstGesture, true);
  }
  document.addEventListener("pointerdown", firstGesture, true);
  document.addEventListener("keydown", firstGesture, true);

  $("songInput").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    autoStarted = true; cleanup();
    setSong(URL.createObjectURL(f));
    play();
    e.target.value = "";
  });

  /* ---------- Fotoğraf ekle (yerel, yüklenmez) ---------- */
  $("photoInput").addEventListener("change", (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const added = picked.map((f) => {
      const u = URL.createObjectURL(f);
      return { thumb: u, full: u, key: "yerel:" + f.name + ":" + f.size };
    });
    sources = shuffle(sources.concat(added));
    updateCount();
    render();
    e.target.value = "";
  });

  /* ---------- Büyütme + notlar ---------- */
  const lb = $("lb"), lbImg = $("lbImg"), lbList = $("lbList"), lbText = $("lbText");
  const NOT_ONEKI = "kb-not:";
  let cur = -1, lastFocus = null;

  function loadNotes(key) {
    try { return JSON.parse(localStorage.getItem(NOT_ONEKI + key)) || []; } catch (e) { return []; }
  }
  function saveNotes(key, arr) {
    try {
      if (arr.length) localStorage.setItem(NOT_ONEKI + key, JSON.stringify(arr));
      else localStorage.removeItem(NOT_ONEKI + key);
    } catch (e) { alert("Not kaydedilemedi (tarayıcı depolaması kapalı olabilir)."); }
  }
  function renderNotes() {
    const key = sources[cur].key;
    const notes = loadNotes(key);
    lbList.textContent = "";
    notes.forEach((n, idx) => {
      const li = document.createElement("li");
      const t = document.createElement("div"); t.className = "t"; t.textContent = n.t;
      const d = document.createElement("span"); d.className = "d";
      d.textContent = new Date(n.d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
      const x = document.createElement("button");
      x.type = "button"; x.className = "x"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Notu sil");
      x.addEventListener("click", () => {
        const a = loadNotes(key); a.splice(idx, 1); saveNotes(key, a); renderNotes();
      });
      li.append(t, d, x);
      lbList.appendChild(li);
    });
    lbList.scrollTop = lbList.scrollHeight;
  }
  function show(i) {
    const n = sources.length;
    cur = ((i % n) + n) % n;
    const s = sources[cur];
    lbImg.onerror = () => { lbImg.onerror = null; lbImg.src = s.thumb; };
    lbImg.src = s.thumb;           // önce küçük kopya hemen görünsün
    const big = new Image();
    big.onload = () => { if (sources[cur] === s) lbImg.src = s.full; };
    big.src = s.full;              // sonra orijinal gelsin
    lbText.value = "";
    renderNotes();
  }
  function openLb(i) {
    if (!sources.length) return;
    lastFocus = document.activeElement;
    lb.hidden = false;
    show(i);
    requestAnimationFrame(() => lb.classList.add("on"));
    $("lbClose").focus();
  }
  function closeLb() {
    lb.classList.remove("on");
    cur = -1;
    setTimeout(() => { if (cur === -1) { lb.hidden = true; lbImg.removeAttribute("src"); } }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function addNote() {
    const v = lbText.value.trim();
    if (!v || cur < 0) return;
    const key = sources[cur].key;
    const a = loadNotes(key);
    a.push({ t: v, d: Date.now() });
    saveNotes(key, a);
    lbText.value = "";
    renderNotes();
  }

  wall.addEventListener("click", (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains("tile") && t.dataset.i !== undefined) openLb(+t.dataset.i);
  });
  $("lbClose").addEventListener("click", closeLb);
  $("lbPrev").addEventListener("click", () => show(cur - 1));
  $("lbNext").addEventListener("click", () => show(cur + 1));
  $("lbAdd").addEventListener("click", addNote);
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  lbText.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addNote(); }
  });
  document.addEventListener("keydown", (e) => {
    if (cur < 0) return;
    if (e.key === "Escape") closeLb();
    else if (e.target !== lbText && e.key === "ArrowLeft") show(cur - 1);
    else if (e.target !== lbText && e.key === "ArrowRight") show(cur + 1);
  });

  updateCount();
  render();
})();
