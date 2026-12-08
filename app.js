/* ================================================================
   Letterlab — memory ('Wat hoort bij elkaar?')

   De cursist draait telkens twee kaartjes om en zoekt de paren.
   Een paar bestaat uit kaart A en kaart B, bijvoorbeeld:
       afbeelding kat  ↔  opname 'de kat'
       letter ei       ↔  klank ei
       2× dezelfde afbeelding (kaart B leeg = identiek paar)

   Een kaartje kan tekst, een afbeelding en/of geluid hebben, zoals in
   de koppel- en sorteertool. In de link staan de delen met ~ ertussen:
       kat            alleen tekst
       b:kat          alleen een afbeelding (afbeeldingen/kat.webp ...)
       g:k            alleen geluid (een groot luidsprekertje)
       kat~b:kat      afbeelding met het woord eronder
       b:kat~g:kat    afbeelding; bij het omdraaien hoor je kat
   Kaartjes staan na elkaar met | ertussen. Zie README.md.
   ================================================================ */

(function () {
    "use strict";

    /* ------------------------------------------------------------
       Instellingen die je zelf kunt aanpassen
       ------------------------------------------------------------ */

    // Alles staat centraal in de repository 'assets'.
    const CENTRAL = "../assets/";
    // Afbeeldingen uit de methode staan in een privé repository en worden
    // via Cloudflare online gezet; die komen als tweede plek aan bod.
    const METHODE_IMAGES = "https://letterlab-beelden.alfacbelimino1.workers.dev/afbeeldingen/";
    const IMAGE_FOLDERS = [`${CENTRAL}afbeeldingen/`, METHODE_IMAGES, "assets/afbeeldingen/"];
    const AUDIO = `${CENTRAL}audio/`;
    const INSTRUCTION_FOLDERS = [`${AUDIO}instructies/`, "assets/audio/instructies/"];
    const IMAGE_EXTENSIONS = [".webp", ".jpg", ".png", ".jpeg"];
    const AUDIO_EXTENSIONS = [".mp3", ".m4a", ".wav"];

    // Hoeveel paren (6 tot 20 kaartjes).
    const MIN_PAIRS = 3;
    const MAX_PAIRS = 10;
    // Hoe lang het omdraaien duurt (zie ook styles.css).
    const FLIP_MS = 350;
    // Fout paar, vanzelf terugdraaien: zo lang blijven de kaartjes nog
    // open nadat het geluid gedaan is.
    const WRONG_PAUSE_MS = 900;
    // Grootste en kleinste maat van een kaartje (zie --u in styles.css).
    const MAX_UNIT = 170;
    const MIN_UNIT = 14;

    // Namen die Windows niet toelaat als bestandsnaam ('nul' → 'nul_').
    const RESERVED_NAMES = ["con", "prn", "aux", "nul"];

    /* ------------------------------------------------------------
       Link lezen
       ------------------------------------------------------------ */

    const params = new URLSearchParams(window.location.search);
    const app = document.getElementById("app");

    function param(name) {
        return (params.get(name) || "").trim();
    }

    function isYes(value) {
        return ["ja", "j", "yes", "1", "true", "waar"].includes(value.toLowerCase());
    }

    function textSizeFactor(value) {
        const number = Number.parseFloat(String(value).replace(",", "."));
        if (!Number.isFinite(number) || number <= 0) {
            return 1;
        }
        return Math.min(2, Math.max(0.5, number / 100));
    }

    function wholeNumber(value, low, high) {
        const number = Number.parseInt(value, 10);
        if (!Number.isFinite(number)) {
            return 0;
        }
        return Math.min(high, Math.max(low, number));
    }

    const settings = {
        // Kaartjes per rij. 0 = automatisch (de grootste kaartjes).
        perRow: wholeNumber(param("per"), 2, 10),
        // Fout paar: 'vanzelf' terugdraaien of pas bij de volgende 'tik'.
        back: ["tik", "klik"].includes(param("terug").toLowerCase()) ? "tik" : "vanzelf",
        // Aantal seconden dat alle kaartjes bij de start open liggen.
        preview: wholeNumber(param("tonen"), 0, 30),
        // Tekst zonder eigen geluid laat de opname van het woord (of de
        // klank) horen.
        listen: isYes(param("luister")),
        compact: param("weergave").toLowerCase() !== "volledig",
        instruction: param("instructie"),
        textSize: textSizeFactor(param("grootte")),
    };

    // Eén kaartje: "kat~b:kat~g:kat" → { text, image, sound }
    function parseItem(raw) {
        const item = { text: "", image: "", sound: "" };
        String(raw || "").split("~").forEach((piece) => {
            const part = piece.trim();
            if (!part) {
                return;
            }
            const match = part.match(/^([bg]):(.*)$/i);
            if (match && match[1].toLowerCase() === "b") {
                item.image = match[2].trim();
            } else if (match && match[1].toLowerCase() === "g") {
                item.sound = match[2].trim();
            } else {
                item.text = item.text ? `${item.text} ${part}` : part;
            }
        });
        return item.text || item.image || item.sound ? item : null;
    }

    // Lege plaatsen tellen mee: in b=|kat|| is het tweede paar
    // kat ↔ kat en zijn de andere paren identiek.
    function splitRaw(value) {
        return value ? value.split("|") : [];
    }

    function shuffle(list) {
        for (let i = list.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
        }
        return list;
    }

    // cards: alle kaartjes, elk met het nummer van zijn paar.
    const exercise = { pairs: 0, cards: [] };

    function readExercise() {
        const first = splitRaw(param("a"));
        const second = splitRaw(param("b"));
        first.forEach((raw, index) => {
            const a = parseItem(raw);
            if (!a || exercise.pairs >= MAX_PAIRS) {
                return;
            }
            const b = parseItem(second[index]) || a;
            const pair = exercise.pairs;
            exercise.cards.push({ item: a, pair }, { item: b, pair });
            exercise.pairs += 1;
        });
        return exercise.pairs >= 2;
    }

    /* ------------------------------------------------------------
       Kleine hulpfuncties
       ------------------------------------------------------------ */

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined) {
            node.textContent = text;
        }
        return node;
    }

    function icon(name, filled) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("class", filled ? "icon filled" : "icon");
        svg.setAttribute("aria-hidden", "true");
        const use = document.createElementNS(ns, "use");
        use.setAttribute("href", `#i-${name}`);
        svg.appendChild(use);
        return svg;
    }

    function encodePath(path) {
        return path.split("/").map((segment) => encodeURIComponent(segment)).join("/");
    }

    function isLink(value) {
        return /^(https?:)?\/\//i.test(value) || /^\.{0,2}\//.test(value);
    }

    // Een naam uit de link → een lijst adressen om na elkaar te proberen.
    function mediaCandidates(value, folders, extensions) {
        if (!value) {
            return [];
        }
        if (isLink(value)) {
            return [value];
        }
        if (/\.[a-z0-9]{2,4}$/i.test(value)) {
            return folders.map((folder) => folder + encodePath(value));
        }
        return folders.flatMap((folder) => extensions.map((ext) => folder + encodePath(value + ext)));
    }

    // Waar kan de opname van een klank, woord, getal of zin staan?
    // (Dezelfde zoekvolgorde als in de koppel- en sorteertool.)
    function soundCandidates(value) {
        if (!value) {
            return [];
        }
        if (isLink(value) || /\.(mp3|m4a|wav)$/i.test(value)) {
            return mediaCandidates(value, [AUDIO], AUDIO_EXTENSIONS);
        }
        const name = value.trim().toLowerCase();
        if (!/[\p{L}\p{N}]/u.test(name)) {
            return [];
        }
        if (/^\d+$/.test(name)) {
            return [`${AUDIO}getallen/${Number(name)}.mp3`];
        }
        const list = [];
        const sound = name === "ij" || name === "ei" ? "ij-ei" : name;
        const short = name.length <= 3;
        const soundFile = `${AUDIO}klanken/${encodeURIComponent(sound)}.mp3`;
        if (/\s/.test(name)) {
            // Een zin of een woord met lidwoord ('de kat'): de createpagina
            // bewaart 'De kat!' als 'de-kat'.
            const plain = name.replace(/[.?!,;:]+$/, "").replace(/[^a-z0-9à-ÿ\s-]/g, "").trim();
            list.push(`${AUDIO}zinnen/${encodeURIComponent(plain.replace(/\s+/g, "-"))}.mp3`);
            return list;
        }
        const file = encodeURIComponent(RESERVED_NAMES.includes(name) ? `${name}_` : name);
        const first = encodeURIComponent(name.charAt(0));
        if (short) {
            list.push(soundFile);
        }
        list.push(`${AUDIO}woorden/${first}/${file}.mp3`, `${AUDIO}woorden/nonsens/${file}.mp3`);
        if (!short) {
            list.push(soundFile);
        }
        return list;
    }

    // Zoekt het eerste adres dat echt een geluid is (of null).
    const audioCache = new Map();
    function findAudio(candidates) {
        const key = candidates.join("|");
        if (audioCache.has(key)) {
            return audioCache.get(key);
        }
        const promise = new Promise((resolve) => {
            let index = 0;
            const tryNext = () => {
                if (index >= candidates.length) {
                    resolve(null);
                    return;
                }
                const source = candidates[index];
                index += 1;
                const probe = new Audio();
                probe.preload = "metadata";
                const done = (ok) => {
                    probe.removeAttribute("src");
                    if (ok) {
                        resolve(source);
                    } else {
                        tryNext();
                    }
                };
                probe.addEventListener("loadedmetadata", () => done(true), { once: true });
                probe.addEventListener("error", () => done(false), { once: true });
                probe.src = source;
            };
            tryNext();
        });
        audioCache.set(key, promise);
        return promise;
    }

    /* ------------------------------------------------------------
       Geluid afspelen (één geluid tegelijk)
       ------------------------------------------------------------ */

    const player = {
        audio: null,
        node: null,
        waiting: [],
        stop() {
            if (this.audio) {
                this.audio.pause();
            }
            if (this.node) {
                this.node.classList.remove("is-playing");
                if (this.node.classList.contains("play-btn")) {
                    this.node.replaceChildren(icon("play", true));
                }
            }
            this.audio = null;
            this.node = null;
            const waiting = this.waiting;
            this.waiting = [];
            waiting.forEach((callback) => callback());
        },
        play(node, source, toggle) {
            const same = this.node === node;
            this.stop();
            if ((toggle && same) || !source) {
                return;
            }
            const audio = new Audio(source);
            this.audio = audio;
            this.node = node;
            node.classList.add("is-playing");
            if (node.classList.contains("play-btn")) {
                node.replaceChildren(icon("pause"));
            }
            const end = () => {
                if (this.audio === audio) {
                    this.stop();
                }
            };
            audio.addEventListener("ended", end);
            audio.addEventListener("error", end);
            audio.play().catch(end);
        },
        // Voert 'callback' uit als er niets (meer) speelt.
        whenQuiet(callback) {
            if (this.audio) {
                this.waiting.push(callback);
            } else {
                callback();
            }
        },
    };

    /* ------------------------------------------------------------
       Kaartjes opbouwen
       ------------------------------------------------------------ */

    // Maakt de voorkant van een kaartje. Het geluid wordt opgezocht; pas
    // als het bestaat, verschijnt het (kleine) luidsprekertje.
    function fillItem(node, item) {
        node.classList.add("item");
        const hasImage = Boolean(item.image);
        const hasText = Boolean(item.text);
        if (hasImage) {
            node.classList.add("has-image");
            const img = el("img", "item-img");
            img.alt = item.text || "";
            img.draggable = false;
            const candidates = mediaCandidates(item.image, IMAGE_FOLDERS, IMAGE_EXTENSIONS);
            let index = 0;
            img.addEventListener("error", () => {
                index += 1;
                if (index < candidates.length) {
                    img.src = candidates[index];
                } else if (hasText) {
                    // Afbeelding niet gevonden: dan alleen het woord.
                    img.remove();
                    node.classList.remove("has-image");
                    node.classList.add("text-only");
                    scheduleFit();
                } else {
                    // Geen woord om op terug te vallen: een neutraal vlak.
                    const blank = el("span", "item-img missing");
                    img.replaceWith(blank);
                    scheduleFit();
                }
            });
            img.addEventListener("load", () => scheduleFit());
            img.src = candidates[0];
            node.appendChild(img);
        }
        if (hasText) {
            node.appendChild(el("span", "item-text", item.text));
        }
        node.classList.toggle("text-only", hasText && !hasImage);

        const soundName = item.sound || (settings.listen && hasText ? item.text : "");
        const soundOnly = !hasText && !hasImage;
        if (soundOnly) {
            // Alleen geluid: een groot, licht luidsprekertje.
            node.classList.add("sound-only");
            node.appendChild(icon("speaker"));
        }
        node.dataset.sound = "";
        if (soundName) {
            findAudio(soundCandidates(soundName)).then((found) => {
                if (!found) {
                    return;
                }
                node.dataset.sound = found;
                if (!soundOnly) {
                    const mark = el("span", "sound-mark");
                    mark.appendChild(icon("speaker"));
                    node.appendChild(mark);
                }
            });
        }
        return node;
    }

    /* ------------------------------------------------------------
       Uitlegpagina als er geen (geldige) oefening in de link staat
       ------------------------------------------------------------ */

    function showHelp() {
        const base = window.location.pathname;
        const examples = [
            ["Twee keer dezelfde afbeelding, met het woord bij het omdraaien",
                "?a=b:kat~g:kat|b:vis~g:vis|b:maan~g:maan|b:boom~g:boom|b:roos~g:roos"],
            ["Afbeelding bij opname", "?a=b:kat|b:vis|b:maan|b:boom|b:roos|b:mus&b=g:kat|g:vis|g:maan|g:boom|g:roos|g:mus"],
            ["Letter bij klank", "?a=ei|oe|ui|ou|ee&b=g:ei|g:oe|g:ui|g:ou|g:ee"],
            ["Kleine letter bij hoofdletter, 6 per rij, terugdraaien bij een tik",
                "?a=a|e|i|o|u|m&b=A|E|I|O|U|M&per=6&terug=tik"],
            ["Woord bij afbeelding, eerst 5 seconden open", "?a=kat|vis|maan|boom&b=b:kat|b:vis|b:maan|b:boom&tonen=5"],
        ];
        const help = el("section", "help");
        help.innerHTML = `<h1>Letterlab — memory</h1>
            <p>Deze pagina verschijnt omdat de link nog geen oefening bevat.
            Maak een oefening het eenvoudigst met de createpagina.</p>
            <table>
              <tr><th>In de link</th><th>Betekenis</th></tr>
              <tr><td><code>a=kat|vis|maan</code></td><td>Kaart A van elk paar (3 tot 10 paren).</td></tr>
              <tr><td><code>b=b:kat|b:vis|b:maan</code></td><td>Kaart B, in dezelfde volgorde. Laat je kaart B weg (of leeg), dan ligt kaart A er twee keer.</td></tr>
              <tr><td>Een kaartje</td><td>Tekst, afbeelding en/of geluid met <code>~</code> ertussen:
                  <code>kat</code>, <code>b:kat</code> (afbeelding), <code>g:k</code> (alleen geluid),
                  <code>b:kat~g:kat</code> (afbeelding, bij het omdraaien hoor je kat).</td></tr>
              <tr><td><code>per=4</code></td><td>Kaartjes per rij (2 tot 10). Zonder deze toevoeging: automatisch.</td></tr>
              <tr><td><code>terug=tik</code></td><td>Een fout paar draait pas terug bij de volgende tik. Zonder deze toevoeging: vanzelf.</td></tr>
              <tr><td><code>tonen=5</code></td><td>Bij de start liggen alle kaartjes 5 seconden open.</td></tr>
              <tr><td><code>luister=ja</code></td><td>Een woord of letter zonder eigen geluid laat de opname horen (als ze bestaat).</td></tr>
              <tr><td><code>weergave=volledig</code></td><td>Volledige versie met instructie-audio. Zonder deze toevoeging: doorzichtig, voor Genially.</td></tr>
              <tr><td><code>instructie=</code></td><td>Instructie-audio uit de map <code>audio/instructies/</code>.</td></tr>
              <tr><td><code>grootte=80</code></td><td>Kaartjes kleiner (50 tot 100).</td></tr>
            </table>`;
        help.insertAdjacentHTML("beforeend", "<p><b>Voorbeelden</b></p>");
        const list = el("ul");
        examples.forEach(([label, query]) => {
            const item = el("li");
            const link = el("a", "", label);
            link.href = base + query;
            item.appendChild(link);
            list.appendChild(item);
        });
        help.appendChild(list);
        app.replaceChildren(help);
        app.classList.add("help-page");
    }

    /* ------------------------------------------------------------
       De pagina opbouwen
       ------------------------------------------------------------ */

    const cardNodes = [];   // per kaartje: het kaartje zelf
    const frontNodes = [];  // per kaartje: de voorkant (met het geluid)
    let boardNode;
    let feedbackNode;
    let stageNode;

    const state = {
        found: [],        // per kaartje: paar gevonden?
        open: [],         // omgedraaide kaartjes van de huidige beurt
        wrong: null,      // fout paar dat nog open ligt
        wrongTimer: 0,
        previewing: false,
        previewTimer: 0,
        judging: false,   // de twee kaartjes draaien nog om

        turns: 0,
        result: "",
    };

    function build() {
        const children = [];
        if (!settings.compact) {
            const instruction = mediaCandidates(settings.instruction, INSTRUCTION_FOLDERS, AUDIO_EXTENSIONS);
            if (instruction.length > 0) {
                const bar = el("div", "instruction-bar");
                const button = el("button", "play-btn is-hidden");
                button.type = "button";
                button.setAttribute("aria-label", "Luister naar de opdracht");
                button.appendChild(icon("play", true));
                bar.appendChild(button);
                children.push(bar);
                findAudio(instruction).then((found) => {
                    if (found) {
                        button.classList.remove("is-hidden");
                        button.addEventListener("click", () => player.play(button, found, true));
                    } else {
                        bar.remove();
                        scheduleFit();
                    }
                });
            }
        }

        stageNode = el("section", "stage");
        boardNode = el("div", "board");
        exercise.cards.forEach((card, index) => {
            const node = el("div", "card");
            node.tabIndex = 0;
            node.setAttribute("role", "button");
            node.setAttribute("aria-label", `Kaartje ${index + 1}`);
            const inner = el("div", "inner");
            const front = fillItem(el("div", "face front"), card.item);
            const back = el("div", "face back");
            inner.append(front, back);
            node.appendChild(inner);
            cardNodes.push(node);
            frontNodes.push(front);
            state.found.push(false);
        });
        stageNode.appendChild(boardNode);
        feedbackNode = el("div", "feedback");
        stageNode.appendChild(feedbackNode);
        layCards();

        children.push(stageNode);
        app.replaceChildren(...children);
        if (settings.compact) {
            document.documentElement.classList.add("compact");
            app.classList.add("compact");
        }
    }

    // De kaartjes in een nieuwe willekeurige volgorde op het bord.
    function layCards() {
        const order = shuffle(cardNodes.map((_, index) => index));
        boardNode.replaceChildren(...order.map((index) => cardNodes[index]));
    }

    /* ------------------------------------------------------------
       Automatische maat: alles past op het scherm, zonder scrollen
       ------------------------------------------------------------ */

    // Alle kaartjes zijn even groot (het grootste bepaalt de maat), zodat
    // de vorm van een kaartje niets verklapt.
    function sizeItems() {
        app.style.removeProperty("--cw");
        app.style.removeProperty("--ch");
        let cw = 0;
        let ch = 0;
        frontNodes.forEach((node) => {
            cw = Math.max(cw, node.offsetWidth);
            ch = Math.max(ch, node.offsetHeight);
        });
        // Vierkante kaartjes, zoals in de e-learning (tenzij een afbeelding
        // of woord breder is).
        const side = Math.ceil(Math.max(cw, ch));
        app.style.setProperty("--cw", `${Math.max(side, Math.ceil(cw))}px`);
        app.style.setProperty("--ch", `${side}px`);
    }

    // Welke aantallen per rij proberen? De voorkeur (rijen van 4, zoals in
    // de e-learning) eerst; een ander aantal wint alleen als de kaartjes
    // daarmee merkbaar groter worden.
    function columnOptions() {
        const total = exercise.cards.length;
        if (settings.perRow) {
            return [Math.min(settings.perRow, total)];
        }
        const preferred = total === 6 ? 3 : total === 18 ? 6 : total === 20 ? 5 : 4;
        const options = [preferred];
        for (let cols = 2; cols <= Math.min(10, total); cols += 1) {
            const rows = Math.ceil(total / cols);
            // Alleen verdelingen zonder overbodige lege rij of kolom.
            if (cols !== preferred && Math.ceil(total / rows) === cols) {
                options.push(cols);
            }
        }
        return options;
    }

    function overflowing() {
        const tooHigh = app.scrollHeight > app.clientHeight + 1;
        const tooWide = app.scrollWidth > app.clientWidth + 1;
        const box = app.getBoundingClientRect();
        const measured = settings.compact ? [boardNode] : [boardNode, feedbackNode];
        const outside = measured.some((node) => {
            const r = node.getBoundingClientRect();
            return r.top < box.top - 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1 || r.right > box.right + 1;
        });
        return tooHigh || tooWide || outside || boardNode.scrollWidth > boardNode.clientWidth + 1;
    }

    let fitTimer = 0;
    function scheduleFit() {
        window.clearTimeout(fitTimer);
        fitTimer = window.setTimeout(fit, 60);
    }

    function apply(unit, cols) {
        app.style.setProperty("--u", `${unit.toFixed(1)}px`);
        app.style.setProperty("--cols", String(cols));
        sizeItems();
    }

    function fit() {
        if (!boardNode) {
            return;
        }
        const largest = (cols) => {
            let low = MIN_UNIT;
            let high = MAX_UNIT * Math.max(1, settings.textSize);
            apply(high, cols);
            if (!overflowing()) {
                return high;
            }
            for (let step = 0; step < 11; step += 1) {
                const middle = (low + high) / 2;
                apply(middle, cols);
                if (overflowing()) {
                    high = middle;
                } else {
                    low = middle;
                }
            }
            return low;
        };
        let best = { unit: 0, cols: 4 };
        columnOptions().forEach((cols) => {
            const unit = largest(cols);
            if (unit > best.unit * 1.08) {
                best = { unit, cols };
            }
        });
        apply(Math.max(MIN_UNIT, best.unit * Math.min(1, settings.textSize)), best.cols);
        app.dataset.cols = String(best.cols);
    }

    /* ------------------------------------------------------------
       Het spel
       ------------------------------------------------------------ */

    function isOpen(index) {
        return cardNodes[index].classList.contains("open");
    }

    function playCard(index) {
        const front = frontNodes[index];
        if (front.dataset.sound) {
            player.play(front, front.dataset.sound, false);
        }
    }

    function openCard(index) {
        cardNodes[index].classList.add("open");
        cardNodes[index].setAttribute("aria-label", `Kaartje ${index + 1}, open`);
    }

    function closeCard(index) {
        cardNodes[index].classList.remove("open", "wrong");
        cardNodes[index].setAttribute("aria-label", `Kaartje ${index + 1}`);
    }

    // Het foute paar terug omdraaien.
    function closeWrong() {
        window.clearTimeout(state.wrongTimer);
        state.wrongTimer = 0;
        if (!state.wrong) {
            return;
        }
        state.wrong.forEach(closeCard);
        state.wrong = null;
    }

    function tapCard(index) {
        if (state.previewing || state.result || state.judging) {
            if (state.result && isOpen(index)) {
                playCard(index);
            }
            return;
        }
        // Een kaartje dat al open ligt: nog eens luisteren.
        if (state.found[index] || state.open.includes(index)) {
            playCard(index);
            return;
        }
        if (state.wrong) {
            const own = state.wrong.includes(index);
            closeWrong();
            if (own) {
                return;
            }
        }
        if (state.open.length >= 2) {
            return;
        }
        openCard(index);
        playCard(index);
        state.open.push(index);
        if (state.open.length === 2) {
            judge(...state.open);
        }
    }

    function judge(first, second) {
        state.turns += 1;
        state.open = [];
        state.judging = true;
        const right = exercise.cards[first].pair === exercise.cards[second].pair;
        window.setTimeout(() => {
            state.judging = false;
            if (right) {
                [first, second].forEach((index) => {
                    state.found[index] = true;
                    cardNodes[index].classList.add("good");
                });
                if (state.found.every(Boolean)) {
                    window.setTimeout(finish, 450);
                }
                return;
            }
            // Fout: rood kader, daarna terug omdraaien (vanzelf of bij de
            // volgende tik).
            [first, second].forEach((index) => cardNodes[index].classList.add("wrong"));
            state.wrong = [first, second];
            if (settings.back === "vanzelf") {
                const pair = state.wrong;
                player.whenQuiet(() => {
                    if (state.wrong !== pair) {
                        return;
                    }
                    state.wrongTimer = window.setTimeout(() => {
                        if (state.wrong === pair) {
                            closeWrong();
                        }
                    }, WRONG_PAUSE_MS);
                });
            }
        }, FLIP_MS);
    }

    function finish() {
        state.result = "good";
        app.classList.add("done");
        feedbackNode.replaceChildren();
        feedbackNode.className = "feedback good";
        feedbackNode.appendChild(icon("check"));
        feedbackNode.appendChild(el("span", "feedback-text", "Klaar!"));
        const retry = el("button", "retry-btn");
        retry.type = "button";
        retry.setAttribute("aria-label", "Opnieuw");
        retry.appendChild(icon("retry"));
        retry.addEventListener("click", restart);
        feedbackNode.appendChild(retry);
        try {
            window.parent.postMessage({ bron: "letterlab-memory", resultaat: "good", beurten: state.turns }, "*");
        } catch (error) {
            /* geen omringende pagina */
        }
    }

    // Opnieuw: alles dicht, nieuwe volgorde.
    function restart() {
        player.stop();
        closeWrong();
        window.clearTimeout(state.previewTimer);
        state.result = "";
        state.open = [];
        state.turns = 0;
        state.found = state.found.map(() => false);
        app.classList.remove("done");
        feedbackNode.className = "feedback";
        feedbackNode.replaceChildren();
        // Eerst zonder animatie dicht, dan schudden: zo zie je de nieuwe
        // plaatsen niet tijdens het omdraaien.
        app.classList.add("no-anim");
        cardNodes.forEach((node, index) => {
            node.classList.remove("good", "wrong");
            closeCard(index);
        });
        layCards();
        // Even wachten tot de browser de gesloten kaartjes getekend heeft.
        void boardNode.offsetWidth;
        window.requestAnimationFrame(() => {
            app.classList.remove("no-anim");
            startPreview();
        });
    }

    // Bij de start even alle kaartjes tonen (tonen= in de link).
    function startPreview() {
        if (!settings.preview) {
            return;
        }
        state.previewing = true;
        app.classList.add("previewing");
        cardNodes.forEach((_, index) => openCard(index));
        state.previewTimer = window.setTimeout(() => {
            cardNodes.forEach((_, index) => closeCard(index));
            state.previewing = false;
            app.classList.remove("previewing");
        }, settings.preview * 1000);
    }

    function wireEvents() {
        cardNodes.forEach((node, index) => {
            node.addEventListener("click", (event) => {
                event.stopPropagation();
                tapCard(index);
            });
            node.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    tapCard(index);
                }
            });
        });
        // Fout paar, terugdraaien bij de volgende tik: ook een tik naast
        // de kaartjes telt.
        app.addEventListener("click", () => {
            if (state.wrong && settings.back === "tik") {
                closeWrong();
            }
        });
        window.addEventListener("resize", scheduleFit);
    }

    /* ------------------------------------------------------------
       Start
       ------------------------------------------------------------ */

    if (!readExercise()) {
        showHelp();
        return;
    }
    build();
    wireEvents();
    fit();
    if (document.fonts && document.fonts.ready) {
        document.fonts.load("400 40px Andika", "abc").catch(() => null)
            .then(() => document.fonts.ready)
            .then(fit);
    }
    startPreview();

    // Voor de tests: de toestand van buitenaf kunnen bekijken.
    window.__oefening = { state, exercise, cardNodes, settings };
})();
