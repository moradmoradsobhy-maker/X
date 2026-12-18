(() => {
  "use strict";

  const PLAYERS = [
    "ARN","ELKARF⚽","ANDREW","JINO⚽","OMAR ALY⚽","HAMZA ESLAM⚽","SHAR","ALOA",
    "KARIM M","TREE","AMIGO (MOHAMED A)⚽","MANUEL","JUSTIN R","JUSTIN G","MOHAMED NABIL",
    "SHNODAAA","MORADEEEE","KARAS SAMI","MALEK MOHAMED 🥅","KEVIN BASSEM🥅","KARLOS",
    "YOUNISKO⚽","YASSIN","SAIF R⚽","SAIF H","OMAR F","GOAD A","OMAR R","BELAL","ROVI",
    "KROZ","BECHOY","MATHIO⚽","TINO⚽","RAPHY⚽","NOUR M⚽","MAGED M⚽","NOUR A🥅","MAZEN","MARK M"
  ];

  const LEVELS = [
    { k: "facile", l: "1. Facile" },
    { k: "difficile", l: "2. Difficile" },
    { k: "nabil", l: "3. Mohamed nabil (Machallah)" }
  ];

  const BASE = [
    ["CHOISIS","Médiane d'une série : quelle est la première étape ?",["Ordre croissant","Moyenne","Maximum"],"Ordre croissant","Ranger du plus petit au plus grand.","Toujours ordonner d'abord.","On trie les données avant de chercher la médiane."],
    ["COMPLETE","La valeur centrale après classement s'appelle la ________.",null,"médiane","Au milieu de la série.","Écris médiane.","La médiane partage la série en deux moitiés."],
    ["CHOISIS","Diagramme en boîte : combien de points clés ?",["5","3","2"],"5","Min, Q1, médiane, Q3, Max.","5 repères essentiels.","Il résume la série en 5 points clés."],
    ["COMPLETE","Série 5 ; 8 ; 7 ; 15 ; 12 ; 18 ; 21 : quel est le minimum ?",null,"5","Plus petite valeur.","Min = 5.","Le minimum est 5."],
    ["CHOISIS","Série 5 ; 8 ; 7 ; 15 ; 12 ; 18 ; 21 : quel est le maximum ?",["21","18","15"],"21","Plus grande valeur.","Max = 21.","Le maximum est 21."]
  ];

  const makeBank = tag => Array.from({ length: 40 }, (_, i) => {
    const [type, q, opts, ans, h, m, exp] = BASE[i % BASE.length];
    return { type, question: `[${tag} #${i + 1}] ${q}`, options: opts || [], answer: ans, supportHint: h, mmarkAdvice: m, explanation: exp };
  });

  const BANKS = {
    facile: makeBank("Facile"),
    difficile: makeBank("Difficile"),
    nabil: makeBank("Mohamed nabil")
  };

  let diff = "facile", pendingDiff = "facile", player = PLAYERS[0], idx = 0, score = 0, tLeft = 120, timer = null;
  let drawing = false, eraser = false, color = "#1e293b";

  const $ = id => document.getElementById(id);
  const gameC = $("game-container"), quizS = $("quiz-screen"), endS = $("end-screen"), fbOv = $("feedback-overlay");
  const fbCnt = document.querySelector(".feedback-content"), nextB = $("next-btn"), restB = $("restart-btn");
  const canvas = $("scratchpad-canvas"), ctx = canvas ? canvas.getContext("2d") : null;
  const padM = $("scratchpad-modal");

  const norm = s => s.trim().toLowerCase().replace(/^(le|la|les|l')\s*/i, "");

  function updateHUD() {
    if ($("question-counter")) $("question-counter").textContent = `Question ${idx + 1} / ${BANKS[diff].length}`;
    if ($("score-display")) $("score-display").textContent = `Score : ${score}`;
    let b = $("active-level-banner");
    if (!b && $("q-type")?.parentNode) {
      b = document.createElement("div");
      b.id = "active-level-banner";
      b.className = "level-banner-tag";
      $("q-type").parentNode.insertBefore(b, $("q-type"));
    }
    if (b) b.textContent = `Joueur : ${player || "Invité"} — ${LEVELS.find(x => x.k === diff)?.l || diff}`;
    document.querySelectorAll(".player-prev").forEach(el => (el.textContent = player || "Aucun nom"));
    document.querySelectorAll(".player-inp").forEach(el => { if (el.value !== player) el.value = player; });
    document.querySelectorAll(".p-btn").forEach(el => {
      const on = el.dataset.p === player;
      el.style.outline = on ? "2px solid #fde047" : "none";
      el.style.background = on ? "#1d4ed8" : "#0f172a";
    });
    document.querySelectorAll(".d-btn").forEach(el => {
      el.style.outline = el.dataset.d === pendingDiff ? "3px solid #fde047" : "none";
    });
  }

  function buildPickerUI(headingText, submitLabel, onConfirm, onSkip) {
    const box = document.createElement("div");
    box.style.cssText = "display:flex;flex-direction:column;gap:10px;color:#fff;";

    const heading = document.createElement("h3");
    heading.textContent = headingText;
    heading.style.cssText = "margin:0;font-size:1rem;color:#fde047;";
    box.appendChild(heading);

    const dRow = document.createElement("div");
    dRow.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;";
    LEVELS.forEach(lv => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "diff-btn d-btn";
      btn.dataset.d = lv.k;
      btn.textContent = lv.l;
      btn.onclick = () => { pendingDiff = lv.k; updateHUD(); };
      dRow.appendChild(btn);
    });

    const hdr = document.createElement("div");
    hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;";
    hdr.innerHTML = `<strong>Joueur</strong><span class="player-prev" style="background:#1e293b;padding:3px 10px;border-radius:999px;"></span>`;

    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;";
    const inp = document.createElement("input");
    inp.className = "player-inp";
    inp.placeholder = "Nom du joueur...";
    inp.style.cssText = "flex:1;padding:9px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;";
    inp.oninput = () => { player = inp.value.trim(); updateHUD(); };

    const clr = document.createElement("button");
    clr.type = "button";
    clr.textContent = "Effacer";
    clr.style.cssText = "padding:9px 12px;border-radius:8px;border:none;background:#334155;color:#fff;cursor:pointer;";
    clr.onclick = () => { player = ""; updateHUD(); };
    row.append(inp, clr);

    const grid = document.createElement("div");
    grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:6px;max-height:170px;overflow-y:auto;";
    PLAYERS.forEach(name => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "p-btn";
      btn.dataset.p = name;
      btn.textContent = name;
      btn.style.cssText = "padding:7px;border-radius:8px;border:1px solid #334155;color:#fff;font-size:0.78rem;cursor:pointer;";
      btn.onclick = () => { player = name; updateHUD(); };
      grid.appendChild(btn);
    });

    const acts = document.createElement("div");
    acts.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
    const ok = document.createElement("button");
    ok.type = "button";
    ok.textContent = submitLabel;
    ok.style.cssText = "flex:1;padding:11px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-weight:900;cursor:pointer;";
    ok.onclick = onConfirm;
    acts.appendChild(ok);

    if (onSkip) {
      const sk = document.createElement("button");
      sk.type = "button";
      sk.textContent = "Continuer ainsi";
      sk.style.cssText = "padding:11px 14px;border-radius:10px;border:none;background:#334155;color:#fff;cursor:pointer;";
      sk.onclick = onSkip;
      acts.appendChild(sk);
    }

    box.append(dRow, hdr, row, grid, acts);
    return box;
  }

  function ensureModals() {
    if (gameC && !$("difficulty-screen")) {
      const sc = document.createElement("div");
      sc.id = "difficulty-screen";
      sc.className = "card difficulty-screen";
      sc.appendChild(buildPickerUI(
        "Choisis le niveau et le joueur",
        "Commencer le quiz",
        () => {
          diff = pendingDiff;
          idx = 0;
          score = 0;
          sc.classList.add("hidden");
          endS?.classList.add("hidden");
          quizS?.classList.remove("hidden");
          loadQ();
        }
      ));
      gameC.insertBefore(sc, quizS);
    }

    if (!$("between-question-picker")) {
      const m = document.createElement("div");
      m.id = "between-question-picker";
      m.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.92);display:none;align-items:center;justify-content:center;padding:10px;";
      const card = document.createElement("div");
      card.style.cssText = "width:100%;max-width:540px;max-height:88vh;overflow-y:auto;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:14px;";
      const goNext = apply => {
        m.style.setProperty("display", "none", "important");
        if (apply) diff = pendingDiff;
        idx = (idx + 1) % BANKS[diff].length;
        loadQ();
      };
      card.appendChild(buildPickerUI(
        "Choisir le joueur et la difficulté pour la question suivante",
        "Appliquer et continuer",
        () => goNext(true),
        () => goNext(false)
      ));
      m.appendChild(card);
      document.body.appendChild(m);
    }
  }

  function clearExtras() {
    ["magdy-penalty-box", "poet-opinion-label", "poem-french-box"].forEach(id => $(id)?.remove());
  }

  function showFeedback(ok, q, note) {
    clearInterval(timer);
    padM?.classList.add("hidden");
    clearExtras();
    fbOv?.classList.remove("hidden");
    const badge = $("team-badge"), title = $("feedback-title"), exp = $("feedback-explanation");
    if (ok) {
      score++;
      if (badge) { badge.className = "team-badge man-utd"; badge.innerHTML = "<strong>MAN UTD</strong>"; }
      if (fbCnt && title) {
        const pen = document.createElement("div");
        pen.id = "magdy-penalty-box";
        pen.className = "penalty-box";
        pen.textContent = "PENALTY 1990 — But de Magdy Abdelghani en Coupe du monde";
        fbCnt.insertBefore(pen, title);
      }
      if (title) { title.textContent = "RÉPONSE CORRECTE"; title.className = "title-correct"; }
      if (exp) exp.textContent = `${player ? player + " — " : ""}${q.explanation}`;
    } else {
      if (badge) { badge.className = "team-badge man-city"; badge.innerHTML = "<strong>MAN CITY</strong>"; }
      if (title) { title.textContent = "RÉPONSE INCORRECTE"; title.className = "title-incorrect"; }
      if (exp) exp.innerHTML = `${player ? "<strong>" + player + "</strong> — " : ""}${note ? note + "<br>" : ""}Réponse attendue : <strong>${q.answer}</strong><br>${q.explanation}`;
      if (fbCnt && nextB) {
        const p = document.createElement("div");
        p.id = "poem-french-box";
        p.className = "poem-french-box";
        p.textContent = "Selon l'avis du poète : Tout le monde s'éloigne, aux croisées des chemins, plus rien ne reste, Dieu reste.";
        fbCnt.insertBefore(p, nextB);
      }
    }
    updateHUD();
  }

  function startTimer() {
    clearInterval(timer);
    tLeft = 120;
    timer = setInterval(() => {
      tLeft--;
      if ($("timer-display")) {
        $("timer-display").textContent = `${String(Math.floor(tLeft / 60)).padStart(2, "0")}:${String(tLeft % 60).padStart(2, "0")}`;
      }
      if (tLeft <= 0) showFeedback(false, BANKS[diff][idx], "Temps écoulé !");
    }, 1000);
  }

  function loadQ() {
    const q = BANKS[diff][idx];
    pendingDiff = diff;
    fbOv?.classList.add("hidden");
    $("help-box")?.classList.add("hidden");
    clearExtras();
    if ($("q-type")) $("q-type").textContent = q.type;
    if ($("question-text")) $("question-text").textContent = q.question;
    const opts = $("options-container"), inpBox = $("input-container"), inp = $("complete-input");
    if (q.type === "CHOISIS") {
      opts?.classList.remove("hidden");
      inpBox?.classList.add("hidden");
      if (opts) {
        opts.innerHTML = "";
        q.options.forEach(o => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "option-btn";
          b.textContent = o;
          b.onclick = () => showFeedback(norm(o) === norm(q.answer), q);
          opts.appendChild(b);
        });
      }
    } else {
      opts?.classList.add("hidden");
      inpBox?.classList.remove("hidden");
      if (inp) { inp.value = ""; inp.focus(); }
    }
    updateHUD();
    startTimer();
  }

  $("submit-complete-btn")?.addEventListener("click", () => {
    const v = $("complete-input")?.value.trim();
    if (v) showFeedback(norm(v) === norm(BANKS[diff][idx].answer), BANKS[diff][idx]);
  });

  $("support-btn")?.addEventListener("click", () => {
    const h = $("help-box");
    if (h) { h.textContent = "SUPPORT : " + BANKS[diff][idx].supportHint; h.classList.remove("hidden"); }
  });

  $("mmark-btn")?.addEventListener("click", () => {
    const h = $("help-box");
    if (h) { h.textContent = "CONSEIL M.MARK : " + BANKS[diff][idx].mmarkAdvice; h.classList.remove("hidden"); }
  });

  nextB?.addEventListener("click", () => {
    if (idx + 1 >= BANKS[diff].length) {
      fbOv?.classList.add("hidden");
      quizS?.classList.add("hidden");
      endS?.classList.remove("hidden");
      if ($("final-score-text")) $("final-score-text").textContent = `Score final : ${score} / ${BANKS[diff].length}`;
      return;
    }
    ensureModals();
    const m = $("between-question-picker");
    if (m) {
      fbOv?.classList.add("hidden");
      pendingDiff = diff;
      updateHUD();
      m.style.setProperty("display", "flex", "important");
    }
  });

  restB?.addEventListener("click", () => {
    idx = 0;
    score = 0;
    endS?.classList.add("hidden");
    quizS?.classList.add("hidden");
    $("difficulty-screen")?.classList.remove("hidden");
    updateHUD();
  });

  const resizePad = () => {
    if (!canvas || !ctx) return;
    canvas.width = canvas.offsetWidth || 300;
    canvas.height = canvas.offsetHeight || 260;
  };

  $("open-scratchpad-btn")?.addEventListener("click", () => { padM?.classList.remove("hidden"); resizePad(); });
  $("close-pad-btn")?.addEventListener("click", () => padM?.classList.add("hidden"));
  $("clear-pad-btn")?.addEventListener("click", () => ctx && canvas && ctx.clearRect(0, 0, canvas.width, canvas.height));
  $("eraser-btn")?.addEventListener("click", () => { eraser = true; });
  document.querySelectorAll(".pen-color").forEach(b => b.addEventListener("click", () => { eraser = false; color = b.dataset.color || "#1e293b"; }));

  if (canvas && ctx) {
    const pos = e => {
      const r = canvas.getBoundingClientRect(), t = e.touches?.[0];
      return { x: (t ? t.clientX : e.clientX) - r.left, y: (t ? t.clientY : e.clientY) - r.top };
    };
    const dn = e => { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const mv = e => {
      if (!drawing) return;
      e.preventDefault();
      const p = pos(e);
      ctx.globalCompositeOperation = eraser ? "destination-out" : "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth = eraser ? 22 : 3;
      ctx.lineCap = "round";
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    const up = () => { drawing = false; ctx.closePath(); };
    canvas.addEventListener("touchstart", dn, { passive: false });
    canvas.addEventListener("touchmove", mv, { passive: false });
    canvas.addEventListener("touchend", up);
  }

  ensureModals();
  quizS?.classList.add("hidden");
  updateHUD();
})();
