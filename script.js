

{ // These curly braces wrap the whole file so variable names can't clash with anything else.



  // Has the visitor asked their computer to "reduce motion"? If so, we skip GSAP animations.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // "typeof gsap" is "undefined" if the GSAP file failed to load.
  const hasGsap = typeof gsap !== "undefined" && !reduceMotion;

  // Plugins must be registered with GSAP before use.
  if (hasGsap && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
  }


  /* =========================================================
     SECTION 1: LIGHTS OUT (and the page-load intro)
     ========================================================= */

  // HTML in variables
  const root = document.documentElement;              
  const lights = document.querySelector(".lights");
  const pods = document.querySelectorAll(".pod");     
  const reaction = document.querySelector("#reaction");

  const STEP = 800;      
  const IDLE = 4000;     
  let timers = [];       
  let idleTimer = null;
  let lightsAreOut = false;
  window.introStarted = true;
  // Show a message under the lights. Only our own fixed text goes in here.
  function setMessage(html) {
    reaction.innerHTML = html;
  }

  // Start the sequence from scratch. 
  function runLights(onOut) {
    
    timers.forEach(id => clearTimeout(id));
    timers = [];
    clearTimeout(idleTimer);
    lightsAreOut = false;
    pods.forEach(pod => pod.classList.remove("on"));
    setMessage("Get set...");

    
    pods.forEach((pod, i) => {
      timers.push(setTimeout(() => {
        pod.classList.add("on");
        setMessage(`<strong class="count">${5 - i}</strong>`);
      }, STEP * (i + 1)));
    });

    
    timers.push(setTimeout(() => {
      setMessage("<strong>Lights out!</strong> Go go go!");
      lightsAreOut = true;
      if (onOut) onOut();
      waitForScroll();
    }, STEP * 5 + 700));
  }

  
  function waitForScroll() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (lightsAreOut && window.scrollY < 10) {
        setMessage("<strong>Still on the grid?</strong> Scroll down to start the race.");
      }
    }, IDLE);
  }
 
  window.addEventListener("scroll", () => { if (lightsAreOut) waitForScroll(); }, { passive: true });


  
  history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  if (hasGsap) {
    
    const box = lights.getBoundingClientRect();
    const dx = window.innerWidth / 2 - (box.left + box.width / 2);
    const dy = window.innerHeight / 2 - (box.top + box.height / 2);
    const scale = Math.min(1.5, (window.innerWidth * 0.9) / box.width);
    gsap.set(lights, { x: dx, y: dy, scale: scale });
    gsap.from(lights, { opacity: 0, duration: 0.5 });

    
    runLights(() => {
      root.classList.remove("is-intro"); 
      gsap.timeline()
        .to(lights,           { x: 0, y: 0, scale: 1, duration: 0.8, ease: "power3.inOut" })
        .from(".topbar",      { y: -20, opacity: 0, duration: 0.5, ease: "power2.out" }, "-=0.3")
        .from(".title-big",   { y: 30, opacity: 0, duration: 0.8, ease: "power4.out" }, "-=0.3")
        .from(".title-small", { y: 20, opacity: 0, duration: 0.5 }, "-=0.5")
        .from(".intro p",     { y: 16, opacity: 0, duration: 0.5, stagger: 0.1 }, "-=0.3");
    });
  } else {
    
    root.classList.remove("is-intro");
    runLights();
  }


  /* =========================================================
     SECTION 2: FORMATION LAP
     ---------------------------------------------------------
  */

  const quiz = document.querySelector("#quiz");
  const slider = document.querySelector("#guess");
  const guessOut = document.querySelector("#guessOut");
  const reveal = document.querySelector("#reveal");
  const raceGrid = document.querySelector("#raceGrid");
  const realWinsEl = document.querySelector("#realWins");
  const verdictTitle = document.querySelector("#verdictTitle");
  const verdictText = document.querySelector("#verdictText");
  const kicker = document.querySelector("#kicker");
  const lockBtn = document.querySelector("#lockIn");
  const dataError = document.querySelector("#dataError");
  const radioQuote = document.querySelector("#radioQuote");
  const radioWho = document.querySelector("#radioWho");

  // The radio panel says one thing before the answer and another after it.
  const RADIO_BEFORE = { quote: '"P1 again? Copy. We\'ll let the trophy engraver know."', who: "Race engineer, most Sundays in 2023" };
  const RADIO_AFTER  = { quote: '"Copy. Just bring it home."', who: "Race engineer, 19 times out of 22" };

  function setRadio(message) {
    radioQuote.textContent = message.quote;
    radioWho.textContent = message.who;
  }

  let season = null; //null until the JSON file has loaded

  async function loadSeason() {
    try {
      const response = await fetch("data/season-2023.json"); 
      if (!response.ok) throw new Error("HTTP " + response.status);
      season = await response.json();                        
    } catch (err) {
      
      console.error("Could not load season data:", err);
      dataError.hidden = false;
    }
  }
  loadSeason();

  //update the user's guess and the red part of the slider whenever the slider moves.
  function updateDial() {
    guessOut.textContent = slider.value;
    slider.style.setProperty("--fill", (slider.value / slider.max) * 100 + "%");
  }
  slider.addEventListener("input", updateDial); // "input" fires continuously while dragging
  updateDial();

  
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  
  function guessVerdict(guess, actual) {
    const diff = guess - actual;
    if (diff === 0) return ["Spot on.", "Have you been reading the timing sheets for fun?"];
    if (Math.abs(diff) <= 2) return ["Close. Within DRS range.", `You said ${guess}. Not bad at all.`];
    if (diff < 0) return ["Too generous to everyone else.", `You said ${guess}. Reality was much less exciting.`];
    return ["Bold. Even bolder than reality.", `You said ${guess}. The real number is lower, but not by much.`];
  }

  /* RING HELPERS (used by the Long Run ring in Section 4)
     ---------------------------------------------------------
  */
  const CX = 320, CY = 320;                      

  function polar(r, deg) {
    const rad = deg * Math.PI / 180;
    return [CX + r * Math.sin(rad), CY - r * Math.cos(rad)];
  }

  function sector(r0, r1, a0, a1) {
    const big = a1 - a0 > 180 ? 1 : 0;
    const [x1, y1] = polar(r1, a0), [x2, y2] = polar(r1, a1);
    const [x3, y3] = polar(r0, a1), [x4, y4] = polar(r0, a0);
    return `M${x1} ${y1} A${r1} ${r1} 0 ${big} 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 ${big} 0 ${x4} ${y4}Z`;
  }

  //eras along an arc, flipped on the bottom half so it never reads upside down.
  function spokeText(r, deg, cls, text) {
    const [x, y] = polar(r, deg);
    const turn = deg > 90 && deg < 270 ? deg + 180 : deg;
    return `<text class="${cls}" x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y})">${escapeHtml(text)}</text>`;
  }

  // The four corner numbers, worked out from the data rather than typed in.
  function fillCornerStats(season, championWins, total) {
    document.querySelector("#statChamp").textContent = championWins;
    document.querySelector("#statChampLabel").textContent = `Wins for ${season.champion}`;
    document.querySelector("#statOthers").textContent = total - championWins;
    document.querySelector("#statPct").textContent = Math.round(championWins / total * 100) + "%";
    document.querySelector("#statRaces").textContent = total;
  }

  /* Driver photos. (working still)
     So adding a photo later needs no code changes: just put the file in that folder. */
  function showPhotos(drivers) {
    Object.keys(drivers).forEach(code => {
      const path = drivers[code].photo;
      if (!path) return;
      const img = new Image();
      img.onload = () => {
        document.querySelectorAll(`.face[data-driver="${CSS.escape(code)}"]`).forEach(face => {
          face.style.backgroundImage = `url("${encodeURI(path)}")`;
          face.classList.add("has-photo");
        });
      };
      img.src = path;
    });
  }

  // runs when the form is submitted.
  quiz.addEventListener("submit", event => {
    event.preventDefault(); // forms normally reload the page; we don't want that
    if (!season) { dataError.hidden = false; return; }

    const guess = Number(slider.value); // slider values are text; Number() makes them numbers

    // filter() keeps only the races the champion won; .length counts them.
    const championWins = season.races.filter(race => race.winnerCode === season.championCode).length;
    const total = season.races.length;
    const others = total - championWins;

    const drivers = season.drivers;

    
    raceGrid.innerHTML = season.races.map(race => {
      const d = drivers[race.winnerCode] || {};   // "|| {}" = an empty object if a driver is missing
      return `<li class="race" style="--c:${escapeHtml(d.colour || "")};--ink-c:${escapeHtml(d.ink || "")}"
                  title="${escapeHtml(race.name)}: ${escapeHtml(race.winner)}">
                <span class="face" data-driver="${escapeHtml(race.winnerCode)}">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#person"/></svg>
                </span>
                <span class="code">${escapeHtml(race.code)}</span>
                <b>${escapeHtml(race.winnerCode)}</b>
              </li>`;
    }).join("");
    fillCornerStats(season, championWins, total);
    showPhotos(drivers);

    // Fill in the text
    const [title, text] = guessVerdict(guess, championWins);
    verdictTitle.textContent = title;
    verdictText.textContent = `${text} ${season.champion} won ${championWins} of ${total} races (${Math.round(championWins / total * 100)}%).`;
    kicker.textContent = `Everyone else on the grid shared the other ${others} wins. Riveting stuff.`;

    
    quiz.classList.add("locked");
    slider.disabled = true;
    lockBtn.disabled = true;
    lockBtn.textContent = "Locked in";
    reveal.hidden = false;
    setRadio(RADIO_AFTER);

    if (hasGsap) {
      
      const counter = { value: 0 };
      gsap.to(counter, {
        value: championWins, duration: 1.4, ease: "power2.out",
        onUpdate: () => { realWinsEl.textContent = Math.round(counter.value); }
      });
      
      gsap.from(".race", { rotateX: -90, opacity: 0, duration: 0.45, stagger: 0.04, ease: "back.out(1.6)", transformOrigin: "top",
                           scrollTrigger: { trigger: "#raceGrid", start: "top 85%" } });
      
      gsap.from(".reveal", { y: 30, opacity: 0, duration: 0.5, ease: "power3.out" });
      gsap.from(".kicker", { y: 12, opacity: 0, duration: 0.5, delay: 0.3 });
      gsap.from("#radioQuote", { opacity: 0, x: 20, duration: 0.5 });
    } else {
      realWinsEl.textContent = championWins;
    }

    reveal.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });


  /* BRIEFING TYRES PIN: sticky "top" for the tyre block.
     */
  const tyrePin = document.querySelector("#tyrePin");
  function setTyrePinTop() {
    const nav = document.querySelector(".topbar").offsetHeight;
    tyrePin.style.top = Math.min(nav, window.innerHeight - tyrePin.offsetHeight) + "px";
  }
  setTyrePinTop();
  window.addEventListener("resize", setTyrePinTop);

  /* =========================================================
     RACE TRACK: drive the car between nav stops as you scroll
     ========================================================= */
  const car = document.querySelector("#car");
  const stopSections = [...document.querySelectorAll("[data-stop]")]; // [...] turns the list into an array
  const navLinks = document.querySelectorAll(".nav a");

  function moveCar() {
    // A line just under the sticky header, in page coordinates. At the very top of the page
    // it sits on the hero's top edge, so the car starts exactly on "Start".
    const line = window.scrollY + document.querySelector(".topbar").offsetHeight;
    let position = 0; // which stop the car is at (can be in-between, like 0.5)

    stopSections.forEach((section, i) => {
      const top = section.offsetTop;                       // where this section starts on the page
      const next = stopSections[i + 1];
      const nextTop = next ? next.offsetTop : Infinity;    // where the next one starts (none = never)
      if (line >= top) {
        // How far from this section's start toward the next one, clamped between 0 and 1
        const fraction = next ? Math.min(1, (line - top) / (nextTop - top)) : 0;
        position = Number(section.dataset.stop) + fraction;
      }
    });

    car.style.setProperty("--car-x", 10 + 20 * position + "%");

  
    const reached = stopSections[Math.floor(position)];
    navLinks.forEach(link => {
      const here = link.getAttribute("href") === "#" + reached.id;
      link.classList.toggle("is-active", here);
      if (here) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  // requestAnimationFrame waits for the browser's next paint, so we update

  let carQueued = false;
  window.addEventListener("scroll", () => {
    if (carQueued) return;
    carQueued = true;
    requestAnimationFrame(() => { moveCar(); carQueued = false; });
  }, { passive: true });
  window.addEventListener("resize", moveCar);
  moveCar();

  // GSAP ScrollTrigger: fade the section heading and quiz up when the section
  // is 75% of the way up the screen.
  if (hasGsap && typeof ScrollTrigger !== "undefined") {
    gsap.from(".formation .section-head, .quiz", {
      y: 40, opacity: 0, duration: 0.7, stagger: 0.15, ease: "power3.out",
      scrollTrigger: { trigger: ".formation", start: "top 75%" }
    });
  }

  /* =========================================================
     SECTION 3: TYRE IMAGE 
     ---------------------------------------------------------
     ========================================================= */
  const TYRE_IMAGE = "images/tyres/tyre.svg";
  const tyreTest = new Image();
  tyreTest.onload = () => {
    document.querySelectorAll(".tyre").forEach(fig => {
      fig.querySelector(".tyre-img").setAttribute("href", TYRE_IMAGE);
      fig.classList.add("has-img");
    });
    // The licence (CC BY-SA 4.0) asks for credit, so show the footer credit only when the image is used
    document.querySelector("#tyreCredit").hidden = false;
  };
  tyreTest.src = TYRE_IMAGE;


  /* =========================================================
     SECTION 3: DRIVER'S BRIEFING
     ---------------------------------------------------------
     ========================================================= */
  if (hasGsap && typeof ScrollTrigger !== "undefined") {
    
    gsap.from(".ring-fill", {
      attr: { "stroke-dasharray": "0 100" },
      duration: 1.4, stagger: 0.3, ease: "power2.out",
      scrollTrigger: { trigger: ".tyres", start: "top 80%" }
    });

    // The tyres roll in place the first time you see them.
    ScrollTrigger.create({
      trigger: ".tyres", start: "top 80%", once: true,
      onEnter: () => document.querySelectorAll(".tyre").forEach(t => t.classList.add("rolling"))
    });

    gsap.from(".briefing .section-head, .brief-block", {
      y: 40, opacity: 0, duration: 0.7, stagger: 0.15, ease: "power3.out",
      scrollTrigger: { trigger: ".briefing", start: "top 75%" }
    });
  }


  /* =========================================================
     SECTION 4: THE LONG RUN (radial chart)
     ---------------------------------------------------------
     ========================================================= */

  // Ring sizes 
  const SR = { inner: 92, perPercent: 1.32, tileIn: 236, tileOut: 262, pct: 282, era: 300, eraTop: 309, eraBottom: 320 };
  const barReach = score => SR.inner + score * SR.perPercent;   // 100% reaches 224

  // An arc path from angle a0 to a1 at radius r. reverse = draw it backwards,
  function arcPath(r, a0, a1, reverse) {
    const [x0, y0] = polar(r, reverse ? a1 : a0), [x1, y1] = polar(r, reverse ? a0 : a1);
    const big = a1 - a0 > 180 ? 1 : 0;
    return `M${x0} ${y0} A${r} ${r} 0 ${big} ${reverse ? 0 : 1} ${x1} ${y1}`;
  }

  async function loadLongRun() {
    try {
      const response = await fetch("data/champions-1990-2025.json");
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();          // { source, eras, seasons }
    } catch (err) {
      console.error("Could not load the long run data:", err);
      document.querySelector("#lrError").hidden = false;
      return null;
    }
  }

  function drawSeasonRing(seasons, eras) {
    const ring = document.querySelector("#seasonRing");
    const n = seasons.length;          
    const step = 360 / n;              
    const gap = 1;                     

    // Each season's score and its era
    const scores = seasons.map(s => Math.round(s.wins / s.races * 1000) / 10);
    const eraOf = s => eras.find(e => s.season >= e.from && s.season <= e.to);
    const average = Math.round(scores.reduce((sum, v) => sum + v, 0) / n * 10) / 10;

    /* DOT RING, in the style of a radial bubble chart. */
    const SLOTS = n + eras.length;
    const slot = 360 / SLOTS;                                  
    const eraIndex = s => eras.indexOf(eraOf(s));
    const angleOf = i => (i + eraIndex(seasons[i]) + 0.5) * slot;  
    const DOT_R = 262, MAX_DOT = 11, top = Math.max(...scores);
    const dotSize = v => MAX_DOT * Math.sqrt(v / top);         

    // Text running out along a spoke. 
    function radialText(r, deg, cls, text) {
      const [x, y] = polar(r, deg);
      const left = deg > 180;
      return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${left ? "end" : "start"}"
                transform="rotate(${left ? deg + 90 : deg - 90} ${x} ${y})">${escapeHtml(text)}</text>`;
    }

    
    const segments = seasons.map((s, i) => {
      const deg = angleOf(i), score = scores[i], size = dotSize(score);
      const rings = (score >= 50 ? 1 : 0) + (score >= 65 ? 1 : 0);
      const [cx, cy] = polar(DOT_R, deg);
      const [x0, y0] = polar(212, deg), [x1, y1] = polar(DOT_R - size - rings * 4 - 4, deg);
      const [tx, ty] = polar(172, deg);
      let ringMarks = "";
      for (let k = 1; k <= rings; k++) ringMarks += `<circle class="dot-ring" cx="${cx}" cy="${cy}" r="${size + k * 4}"/>`;
      return `<g class="ss-seg" data-i="${i}" data-era="${eraIndex(s)}" tabindex="0" role="button"
                 aria-label="${s.season}: ${escapeHtml(s.champion)}, ${score} percent">
          <title>${s.season}: ${escapeHtml(s.champion)}, ${Math.round(score)}%</title>
          <circle class="dot-tick" cx="${tx}" cy="${ty}" r="2.2"/>
          ${radialText(182, deg, "dot-year", "’" + String(s.season).slice(2))}
          <line class="dot-spoke" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>
          ${ringMarks}
          <circle class="dot" cx="${cx}" cy="${cy}" r="${size}"/>
        </g>`;
    }).join("");

    // 2. Each era
    const eraMarks = eras.map((e, k) => {
      const first = seasons.findIndex(s => s.season === e.from);
      const last = seasons.findIndex(s => s.season === e.to);
      const a0 = angleOf(first) - slot / 2 + 0.8, a1 = angleOf(last) + slot / 2 - 0.8, mid = (a0 + a1) / 2;
      const bottom = mid > 90 && mid < 270;
      const years = `${String(e.from).slice(2)}–${String(e.to).slice(2)}`;
      return `<g class="era-group" data-era="${k}">
          <g class="era-btn" data-era="${k}" tabindex="0" role="button" aria-label="Era ${k + 1}: ${escapeHtml(e.name)}, ${e.from} to ${e.to}">
            <path class="era-hit" d="${arcPath(SR.era + 6, a0, a1, false)}"/>
            <path class="era-arc" d="${arcPath(SR.era, a0, a1, false)}"/>
            <path id="eraPath${k}" d="${arcPath(bottom ? SR.eraBottom : SR.eraTop, a0, a1, bottom)}" fill="none"/>
            <text class="era-label"><textPath href="#eraPath${k}" startOffset="50%" text-anchor="middle">${escapeHtml(e.name)} ’${years}</textPath></text>
          </g>
        </g>`;
    }).join("");

    // 3. The centre
    ring.innerHTML = eraMarks + segments +
      `<text class="ring-big" id="ringBig" x="${CX}" y="${CY + 8}">${Math.round(average)}%</text>
       <text class="ring-small" id="ringSmall" x="${CX}" y="${CY + 28}">36-season average</text>`;

    // 4. The detail card
    const card = {
      year: document.querySelector("#ycYear"), driver: document.querySelector("#ycDriver"),
      team: document.querySelector("#ycTeam"), wins: document.querySelector("#ycWins"),
      era: document.querySelector("#ycEra"), score: document.querySelector("#ycScore"),
      meter: document.querySelector("#ycMeter"), hint: document.querySelector("#ycHint"),
      face: document.querySelector("#ycFace"),
      // the labels that change between the two views
      topLabel: document.querySelector("#ycTopLabel"), scoreLabel: document.querySelector("#ycScoreLabel"),
      labels: ["#ycL1", "#ycL2", "#ycL3", "#ycL4"].map(id => document.querySelector(id))
    };
    let mode = "year";                 
    let wantedCode = "";               
    const segEls = [...ring.querySelectorAll(".ss-seg")];
    let selected = 0;                  

    // Driver photo for the card:
    
    const photoCache = {};
    function showPhoto(code) {
      const face = card.face;
      face.classList.remove("has-photo");
      face.style.backgroundImage = "";
      const path = `images/drivers/${code}.png`;
      wantedCode = code;
      const apply = () => {
        if (wantedCode !== code) return;     // the user already picked something else
        face.style.backgroundImage = `url("${encodeURI(path)}")`;
        face.classList.add("has-photo");
      };
      if (photoCache[code] === true) return apply();
      if (photoCache[code] === false) return;
      const img = new Image();
      img.onload = () => { photoCache[code] = true; apply(); };
      img.onerror = () => { photoCache[code] = false; };
      img.src = path;
    }

    // Write the four labels in the card's list, and the two other labels
    function setLabels(top, list, score) {
      card.topLabel.textContent = top;
      list.forEach((text, k) => { card.labels[k].textContent = text; });
      card.scoreLabel.textContent = score;
    }

    // Highlight some seasons: only those whose index passes the test isOn(k).
    
    function highlight(isOn) {
      // aria-pressed="true" 
      segEls.forEach((g, k) => {
        g.classList.toggle("active", isOn(k));
        g.setAttribute("aria-pressed", isOn(k) ? "true" : "false");
      });
      yearBtns.forEach((b, k) => {
        b.classList.toggle("active", isOn(k));
        b.setAttribute("aria-pressed", isOn(k) ? "true" : "false");
      });
      const pickedEra = String(eraIndex(seasons[selected]));
      eraBtns.forEach(b => b.classList.toggle("picked", mode === "era" && b.dataset.era === pickedEra));
    }

    // BY YEAR
    function showSeason(i) {
      const s = seasons[i], e = eraOf(s);
      setLabels("Season", ["Champion", "Constructor", "Races won", "Era"], "Predictability score");
      card.year.classList.remove("is-era");
      card.hint.textContent = "Click any year on the ring to see that season.";
      card.year.textContent = s.season;
      card.driver.textContent = s.champion;
      card.team.textContent = s.constructor;
      card.wins.textContent = `${s.wins} of ${s.races}`;
      card.era.textContent = e ? `${e.name} (${e.from} to ${e.to})` : "";
      card.score.textContent = Math.round(scores[i]) + "%";
      card.meter.style.width = scores[i] + "%";
      showPhoto(s.code);
      highlight(k => k === i);     
    }

    // BY ERA
    function showEra(i) {
      const e = eraOf(seasons[i]);
      // The indexes of every season in this era for 1990 to 1994
      const inEra = seasons.map((s, k) => k).filter(k => eraOf(seasons[k]) === e);
      const eraAvg = inEra.reduce((sum, k) => sum + scores[k], 0) / inEra.length;
      // The era's most predictable season: whichever index has the higher score
      const best = inEra.reduce((a, b) => (scores[b] > scores[a] ? b : a));
      // Champions in this era, each name once, in order
      const names = [...new Set(inEra.map(k => seasons[k].champion))];
      // The champion with the most titles in this era gets the photo slot
      const titles = code => inEra.filter(k => seasons[k].code === code).length;
      const topCode = inEra.map(k => seasons[k].code).reduce((a, b) => (titles(b) > titles(a) ? b : a));

      setLabels("Era", ["Rules", "Seasons", "Champions", "Most predictable"], "Average score");
      card.year.classList.add("is-era");
      card.year.textContent = `${e.from}–${String(e.to).slice(2)}`;
      card.driver.textContent = e.name;
      card.team.textContent = `${inEra.length} (${e.from} to ${e.to})`;
      card.wins.textContent = names.join(", ");
      card.era.textContent = `${seasons[best].season}, ${seasons[best].champion} (${Math.round(scores[best])}%)`;
      card.score.textContent = Math.round(eraAvg) + "%";
      card.meter.style.width = eraAvg + "%";
      card.hint.textContent = "Click a dot or a year to see a single season.";
      showPhoto(topCode);
      highlight(k => inEra.includes(k));   // every season in the era turns green
    }

    // Show whatever is selected
    function render() {
      if (mode === "year") showSeason(selected); else showEra(selected);
    }

    // Pick season 
    function select(i) {
      selected = (i + seasons.length) % seasons.length;
      render();
    }

    // Step forward or back 
    function stepBy(dir) {
      if (mode === "year") return select(selected + dir);
      const k = eras.indexOf(eraOf(seasons[selected]));
      const next = eras[(k + dir + eras.length) % eras.length];
      select(seasons.findIndex(s => s.season === next.from));   // jump to the era's first season
    }

    // ERA NAMES
    const eraBtns = [...ring.querySelectorAll(".era-btn")];
    function pickEra(k) {
      stopAutoPlay(true);
      mode = "era";
      select(seasons.findIndex(s => s.season === eras[k].from));
      // Scroll back up to that era's step card. Its top lands just above the trigger line,
      // so the era steps switch on and the ring highlights that era again.
      const card = document.querySelector(`.lr-step[data-era="${k}"]`);
      const target = card.getBoundingClientRect().top + window.scrollY - window.innerHeight * lineAt + 40;
      window.scrollTo({ top: target, behavior: reduceMotion ? "auto" : "smooth" });
    }
    eraBtns.forEach(b => {
      b.addEventListener("click", () => pickEra(Number(b.dataset.era)));
      b.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pickEra(Number(b.dataset.era)); }
      });
    });

    // PHONE ERA BUTTONS (css shows on phone onlyy)
    const eraPicker = document.querySelector("#eraPicker");
    eraPicker.innerHTML = eras.map((e, k) =>
      `<button type="button" data-era="${k}" aria-label="Era ${k + 1}: ${escapeHtml(e.name)}">Era ${k + 1}</button>`).join("");
    eraPicker.querySelectorAll("button").forEach(b => b.addEventListener("click", () => pickEra(Number(b.dataset.era))));

    // YEAR PICKER
    const picker = document.querySelector("#yearPicker");
    picker.innerHTML = seasons.map((s, i) =>
      `<button type="button" data-i="${i}" aria-pressed="false">${s.season}</button>`).join("");
    const yearBtns = [...picker.querySelectorAll("button")];
    yearBtns.forEach((b, i) => b.addEventListener("click", () => { stopAutoPlay(true); mode = "year"; select(i); }));

    // Click a season 
    segEls.forEach((g, i) => {
      g.addEventListener("click", () => { stopAutoPlay(true); mode = "year"; select(i); });
      g.addEventListener("keydown", ev => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); stopAutoPlay(true); mode = "year"; select(i); }
      });
    });

    /* PHONE AUTO-PLAY
        */
    const phone = window.matchMedia("(max-width: 860px)");
    const yearCardEl = document.querySelector("#yearCard");
    const playBtn = document.querySelector("#ringPlay");
    let playTimer = null;
    let userStopped = false;  

    function startAutoPlay() {
      if (playTimer || userStopped || reduceMotion || !phone.matches) return;
      playTimer = setInterval(() => stepBy(1), 2500);
      playBtn.textContent = "Pause";
      
      yearCardEl.setAttribute("aria-live", "off");
    }
    function stopAutoPlay(byUser) {
      clearInterval(playTimer);
      playTimer = null;
      if (byUser) userStopped = true;
      playBtn.textContent = "Play";
      yearCardEl.setAttribute("aria-live", "polite");
    }

    playBtn.addEventListener("click", () => {
      if (playTimer) { stopAutoPlay(true); }
      else { userStopped = false; startAutoPlay(); stepBy(1); }
    });
    document.querySelector("#ringPrev").addEventListener("click", () => { stopAutoPlay(true); stepBy(-1); });
    document.querySelector("#ringNext").addEventListener("click", () => { stopAutoPlay(true); stepBy(1); });

    
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) startAutoPlay(); else stopAutoPlay(false);
    }, { threshold: 0.4 }).observe(document.querySelector("#lrExplore"));

    if (reduceMotion) playBtn.textContent = "Play"; // no auto-play for people who turn motion off

    /* ERA STEPS (sticky scroll)
        */
    const steps = [...document.querySelectorAll(".lr-step")];
    const ringBig = document.querySelector("#ringBig"), ringSmall = document.querySelector("#ringSmall");
    let currentEra = null;

    function setEraStep(era) {
      if (era === currentEra) return;
      currentEra = era;
      steps.forEach(step => step.classList.toggle("is-active", step.dataset.era === era));
      ring.classList.toggle("stepping", era !== "-1" && era !== "all");   // fade the other eras
      ring.classList.toggle("exploring", era === "all");                  // show the selected season
      ring.querySelectorAll(".ss-seg, .era-group").forEach(el => el.classList.toggle("on", el.dataset.era === era));
      if (era === "all" || era === "-1") {
        ringBig.textContent = Math.round(average) + "%";
        ringSmall.textContent = "36-season average";
      } else {
        const k = Number(era);
        const inEra = seasons.map((s, i) => i).filter(i => eraIndex(seasons[i]) === k);
        ringBig.textContent = Math.round(inEra.reduce((sum, i) => sum + scores[i], 0) / inEra.length) + "%";
        ringSmall.textContent = `Era ${k + 1} average`;
      }
    }

    const lineAt = window.matchMedia("(max-width: 860px)").matches ? 0.75 : 0.5;
    function checkEraStep() {
      const line = window.innerHeight * lineAt;
      let era = "-1";                    // before the first card: every dot plain
      steps.forEach(step => { if (step.getBoundingClientRect().top < line) era = step.dataset.era; });
      setEraStep(era);
    }
    let eraQueued = false;
    window.addEventListener("scroll", () => {
      if (eraQueued) return;
      eraQueued = true;
      requestAnimationFrame(() => { checkEraStep(); eraQueued = false; });
    }, { passive: true });
    checkEraStep();
    showSeason(selected);

    // The four numbers under the chart
    let maxI = 0, minI = 0;
    scores.forEach((v, i) => { if (v > scores[maxI]) maxI = i; if (v < scores[minI]) minI = i; });
    document.querySelector("#lrMax").textContent = Math.round(scores[maxI]) + "%";
    document.querySelector("#lrMaxLabel").textContent = `Most predictable: ${seasons[maxI].season}, ${seasons[maxI].champion}`;
    document.querySelector("#lrMin").textContent = Math.round(scores[minI]) + "%";
    document.querySelector("#lrMinLabel").textContent = `Least predictable: ${seasons[minI].season}, ${seasons[minI].champion}`;
    document.querySelector("#lrAvg").textContent = Math.round(average) + "%";
    document.querySelector("#lrHalf").textContent = scores.filter(v => v >= 50).length;

    // GSAP
    if (hasGsap) {
      gsap.from("#seasonRing .ss-seg", { scale: 0.5, opacity: 0, duration: 0.45, stagger: 0.035, ease: "power2.out", svgOrigin: `${CX} ${CY}`, clearProps: "transform,opacity" });
    }
  }

  // Start loading now
  // 
  const longRunData = loadLongRun();
  let longRunDrawn = false;
  const longRunWatcher = new IntersectionObserver(async entries => {
    if (!entries[0].isIntersecting || longRunDrawn) return;
    longRunDrawn = true;
    const data = await longRunData;
    if (data) drawSeasonRing(data.seasons, data.eras);
  }, { rootMargin: "0px 0px -20% 0px" });
  longRunWatcher.observe(document.querySelector("#seasonRing"));


  /* =========================================================
     SECTION 5: LAST LAP (Chart.js + scrollytelling)
     ---------------------------------------------------------
     
     ========================================================= */
  const DECADES = [
    { label: "1990s", from: 1990, to: 1999 },
    { label: "2000s", from: 2000, to: 2009 },
    { label: "2010s", from: 2010, to: 2019 },
    { label: "2020s", from: 2020, to: 2025 }
  ];

  const average = list => list.reduce((sum, v) => sum + v, 0) / list.length;
  const scoreOf = s => s.wins / s.races * 100;

  // Bar colours
  const INK = "#15151e", HI = "#ffffff", DIM = "rgba(21, 21, 30, 0.3)";

  // Chart.js plugin
  const decadeLabelsPlugin = {
    id: "decadeLabels",
    afterDatasetsDraw(chart, args, opts) {
      const { ctx, chartArea, scales } = chart;
      ctx.save();
      //  average line across the chart
      const y = scales.y.getPixelForValue(opts.overall);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(chartArea.left, y); ctx.lineTo(chartArea.right, y); ctx.stroke();
      ctx.setLineDash([]);
      const small = chart.width < 500;     // phone-sized chart
      ctx.fillStyle = "#fff";            // value labels in white, on the red background
      ctx.textAlign = "center";
      chart.getDatasetMeta(0).data.forEach((bar, i) => {
        const value = chart.data.datasets[0].data[i];
        ctx.font = `700 ${small ? 12 : 16}px 'JetBrains Mono', monospace`;
        ctx.fillText(Math.round(value) + "%", bar.x, bar.y - 10);
      });
      ctx.restore();
    }
  };

  let decadeChart = null;   
  let views = [];           
  let currentStep = 0;      

  // Work out every view's numbers from the data 
  function buildViews(seasons) {
    const inDecade = d => seasons.filter(s => s.season >= d.from && s.season <= d.to);
    const decadeValues = DECADES.map(d => average(inDecade(d).map(scoreOf)));
    const without2023 = average(inDecade(DECADES[3]).filter(s => s.season !== 2023).map(scoreOf));
    const recent = seasons.filter(s => s.season >= 2020);   // 2020 to 2025, one bar each

    const decadeLabels = DECADES.map(d => d.label);
    
    const decadeView = (title, values, colour) => ({ title, labels: decadeLabels, values, colours: values.map((v, i) => colour(i)) });

    const seasonTitle = "Predictability score, season by season: 2020 to 2025";
    const seasonLabels = recent.map(s => String(s.season));
    const seasonValues = recent.map(scoreOf);
    const highlightLate = s => (s.season >= 2024 ? HI : DIM);    // 2024 and 2025 highlighted

    views = [
      decadeView("Average predictability score, by decade", decadeValues, () => INK),
      decadeView("Average predictability score, by decade", decadeValues, i => (i <= 1 ? HI : DIM)),
      decadeView("Average predictability score, by decade", decadeValues, i => (i === 2 ? HI : DIM)),
      decadeView("Average predictability score, by decade", decadeValues, i => (i === 3 ? HI : DIM)),
      decadeView("By decade, with 2023 taken out of the 2020s",
                 [...decadeValues.slice(0, 3), without2023], i => (i === 3 ? HI : DIM)),
      { title: seasonTitle, labels: seasonLabels, values: seasonValues, colours: recent.map(highlightLate) }
    ];
  }

  
  function setStep(n) {
    currentStep = n;
    document.querySelectorAll(".step").forEach(step => {
      step.classList.toggle("is-active", Number(step.dataset.step) === n);
    });
    if (!decadeChart) return;               
    const view = views[n];
    decadeChart.data.labels = view.labels;
    decadeChart.data.datasets[0].data = view.values;
    decadeChart.data.datasets[0].backgroundColor = view.colours;
    decadeChart.update();                   
    document.querySelector("#decadeTitle").textContent = view.title;
  }

  function drawDecades(seasons) {
    if (typeof Chart === "undefined") return;    
    buildViews(seasons);
    const overall = average(seasons.map(scoreOf));

    Chart.defaults.font.family = "'Titillium Web', system-ui, sans-serif";
    Chart.defaults.color = "#fff";        

    decadeChart = new Chart(document.querySelector("#decadeChart"), {
      type: "bar",
      data: {
        labels: views[0].labels,
        datasets: [{
          label: "Predictability score",
          data: views[0].values,
          backgroundColor: views[0].colours,
          borderRadius: 0,                
          maxBarThickness: 120
        }]
      },
      options: {
        maintainAspectRatio: false,
        animation: reduceMotion ? false : { duration: 800, easing: "easeOutQuart" },
        layout: { padding: { top: 28, left: 0 } },   
        plugins: {
          legend: { display: false },
          decadeLabels: { overall },        
          tooltip: {
            backgroundColor: INK,
            bodyFont: { family: "'JetBrains Mono', monospace" },
            callbacks: { label: item => ` ${item.raw.toFixed(1)}%` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 14, weight: "700" }, color: "#fff" },
               border: { color: "rgba(255, 255, 255, 0.6)" } },
          y: { min: 0, max: 100, ticks: { stepSize: 25, callback: v => v + "%", crossAlign: "far" } ,
               grid: { color: "rgba(255, 255, 255, 0.2)" }, border: { display: false } }
        }
      },
      plugins: [decadeLabelsPlugin]
    });
    if (currentStep !== 0) setStep(currentStep);   
  }

  // Draw the chart when it first scrolls into view 
  let decadesDrawn = false;
  const decadeWatcher = new IntersectionObserver(async entries => {
    if (!entries[0].isIntersecting || decadesDrawn) return;
    decadesDrawn = true;
    const data = await longRunData;
    if (data) drawDecades(data.seasons);
  }, { rootMargin: "0px 0px -20% 0px" });
  decadeWatcher.observe(document.querySelector("#decadeChart"));

  // The step tracker
  const steps = [...document.querySelectorAll(".step")];
  const lineAt = window.matchMedia("(max-width: 860px)").matches ? 0.75 : 0.5;
  function checkStep() {
    const line = window.innerHeight * lineAt;
    let current = 0;
    steps.forEach((step, i) => { if (step.getBoundingClientRect().top < line) current = i; });
    if (current !== currentStep) setStep(current);
  }
  let stepQueued = false;
  window.addEventListener("scroll", () => {
    if (stepQueued) return;            // at most one check per frame (same trick as the car)
    stepQueued = true;
    requestAnimationFrame(() => { checkStep(); stepQueued = false; });
  }, { passive: true });
  setStep(0);
  checkStep();

  // GSAP: the big answer line slides in when the section arrives
  if (hasGsap && typeof ScrollTrigger !== "undefined") {
    gsap.from(".answer", { y: 40, opacity: 0, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: ".verdict-section", start: "top 70%" } });
  }
}
