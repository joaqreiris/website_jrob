/* =========================================================
   ANIMACIONES (dic. 2026)
   1 · Video del hero con rótulo sincronizado        (index)
   2 · Fotos que se revelan + parallax + contadores   (index, sobre-mi)
   3 · Recorrido sobre el mapa, fijo con el scroll    (index)
   4 · Barras del microciclo que crecen               (metodologia)
   5 · Escudos en tira continua                       (index)
   6 · Transición entre páginas                       (animaciones.css)
   Para quitarlo todo: borrar este archivo, animaciones.css y sus
   <script>/<link> en las páginas.
   Este script va DESPUÉS de main.js y ANTES del script del popup de
   escudos: la tira se arma al cargar el script (para que los clones
   también tengan el popup) y el resto en DOMContentLoaded, cuando
   main.js ya dibujó el mapa y aplicó el idioma.
   ========================================================= */
(function () {
    "use strict";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lang = () => {
        const l = document.documentElement.lang;
        return l === "en" || l === "pt" ? l : "es";
    };
    if (!reduce) document.documentElement.classList.add("anim-ready");

    /* ---------- 5 · Escudos: tira continua ---------- */
    const strip = document.querySelector(".exp-logos");
    if (strip && !reduce) {
        const items = Array.from(strip.children);
        const track = document.createElement("div");
        track.className = "exp-track";
        items.forEach(el => track.appendChild(el));
        items.forEach(el => {
            const c = el.cloneNode(true);
            c.setAttribute("aria-hidden", "true");
            c.setAttribute("tabindex", "-1");
            track.appendChild(c);
        });
        strip.appendChild(track);
        strip.classList.add("is-marquee");
    }

    document.addEventListener("DOMContentLoaded", () => {
        heroVideo();
        revealAndCount();
        microcycle();
        route();
    });

    /* ---------- 1 · Hero: el rótulo sigue a la tarea del video ---------- */
    function heroVideo() {
        const video = document.querySelector(".hero-video");
        if (!video) return;
        if (reduce) { video.remove(); return; }
        const rec = document.querySelector(".hero-rec");
        video.addEventListener("timeupdate", () => {
            if (rec) rec.classList.toggle("is-second", video.currentTime >= 7.8);
        });
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
    }

    /* ---------- 2 · Revelado de fotos, parallax y contadores ---------- */
    function revealAndCount() {
        if (reduce || !("IntersectionObserver" in window)) return;

        // El recorte va en la foto; se observa el contenedor (un elemento
        // recortado del todo no cuenta como visible para el observer).
        const photos = document.querySelectorAll(".about-image, .bio-act-media");
        const byParent = new Map();
        photos.forEach(el => {
            el.classList.add("reveal-clip");
            byParent.set(el.parentElement, el);
        });
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            const el = byParent.get(e.target);
            if (el) el.classList.add("in");
            io.unobserve(e.target);
        }), { threshold: 0.25 });
        byParent.forEach((_, parent) => io.observe(parent));

        // Parallax suave dentro del marco
        const imgs = Array.from(photos).map(el => el.querySelector("img")).filter(Boolean);
        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                imgs.forEach(img => {
                    const r = img.parentElement.getBoundingClientRect();
                    if (r.bottom < 0 || r.top > innerHeight) return;
                    const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
                    img.style.transform = `translateY(${(k * -6).toFixed(2)}%) scale(1.12)`;
                });
                ticking = false;
            });
        };
        addEventListener("scroll", onScroll, { passive: true });
        onScroll();

        // Contadores: leen el número ya traducido y cuentan desde cero
        const nums = document.querySelectorAll(".stat-item h3");
        const io2 = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            const el = e.target;
            const m = el.textContent.trim().match(/^(\D*)(\d+)(\D*)$/);
            io2.unobserve(el);
            if (!m) return;
            const to = parseInt(m[2], 10), t0 = performance.now(), dur = 1400;
            const step = t => {
                const k = Math.min(1, (t - t0) / dur);
                el.textContent = m[1] + Math.round(to * (1 - Math.pow(1 - k, 3))) + m[3];
                if (k < 1) requestAnimationFrame(step);
            };
            el.textContent = m[1] + "0" + m[3];
            requestAnimationFrame(step);
        }), { threshold: 0.6 });
        nums.forEach(n => io2.observe(n));
    }

    /* ---------- 4 · Microciclo: las barras crecen día por día ---------- */
    function microcycle() {
        const grid = document.querySelector(".cycle-grid");
        if (!grid || reduce || !("IntersectionObserver" in window)) return;
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            grid.classList.add("bars-in");
            io.disconnect();
        }), { threshold: 0.35 });
        io.observe(grid);
    }

    /* ---------- 3 · Recorrido sobre el mapa ---------- */
    function route() {
        const sec = document.getElementById("experience");
        const svg = document.querySelector("#world-map svg");
        if (!sec || !svg) return;
        const NS = "http://www.w3.org/2000/svg";

        // Paradas en orden cronológico. clubs = data-club de los escudos.
        const stops = [
            { code: "UY", year: "2016", years: "2016—19", clubs: ["Canadian Soccer Club", "Mutual Uruguaya de Futbolistas Profesionales", "Carrasco Polo Club"], name: "Canadian SC · MUFP · Carrasco Polo" },
            { code: "ES", year: "2020", clubs: ["San Bartolomé CF"], dx: -6, dy: -6 },
            { code: "IT", year: "2022", clubs: ["Udinese Calcio"], dx: -4, dy: -10 },
            { code: "ES", year: "2023", clubs: ["Vélez Club de Fútbol"], dx: 2, dy: 8 },
            { code: "AE", year: "2024", clubs: ["United Football Club"] },
            { code: "KH", year: "2025", clubs: ["MOI Kompong Dewa FC"] },
        ];

        // Centro de cada país (bbox de su path en el mapa real)
        const pts = [];
        for (const s of stops) {
            const p = svg.querySelector(`path[id="${s.code}"]`);
            if (!p) return;
            const b = p.getBBox();
            pts.push([b.x + b.width / 2 + (s.dx || 0), b.y + b.height / 2 + (s.dy || 0)]);
        }

        // Trazado: arcos entre paradas
        const arc = (a, b) => {
            const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.max(30, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.28);
            return ` Q${mx.toFixed(1)},${my.toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
        };
        let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
        const cum = [0];
        const probe = document.createElementNS(NS, "path");
        svg.appendChild(probe);
        for (let i = 1; i < pts.length; i++) {
            d += arc(pts[i - 1], pts[i]);
            probe.setAttribute("d", d);
            cum.push(probe.getTotalLength());
        }
        probe.remove();

        const layer = document.createElementNS(NS, "g");
        layer.setAttribute("class", "route-layer");
        layer.setAttribute("aria-hidden", "true");
        layer.innerHTML = `<path class="route-ghost" d="${d}"/><path class="route-line" d="${d}"/>` +
            pts.map(([x, y]) => `<g class="route-stop"><circle class="route-pulse" cx="${x}" cy="${y}" r="5"/><circle class="route-dot" cx="${x}" cy="${y}" r="5"/></g>`).join("");
        svg.appendChild(layer);
        const line = layer.querySelector(".route-line");
        const stopEls = Array.from(layer.querySelectorAll(".route-stop"));
        const L = line.getTotalLength();
        line.style.strokeDasharray = L;

        const countries = {};
        stops.forEach(s => { countries[s.code] = svg.querySelector(`path[id="${s.code}"]`); });

        const year = sec.querySelector(".route-year");
        const card = sec.querySelector(".route-card");
        const bar = sec.querySelector(".route-progress i");
        const track = sec.querySelector(".route-track");
        const logo = club => document.querySelector(`.exp-logo[data-club="${club}"]`);

        let shown = -1, shownLang = "";
        function fillCard(i) {
            if (!card) return;
            const s = stops[i], el = logo(s.clubs[0]);
            if (!el) return;
            const img = el.querySelector("img");
            const ci = card.querySelector("img");
            ci.src = img.getAttribute("src");
            ci.className = img.className;
            card.querySelector(".rc-club").textContent = s.name || el.getAttribute("data-club");
            card.querySelector(".rc-role").textContent = el.getAttribute("data-role-" + lang()) || el.getAttribute("data-role-es");
            const c = el.querySelector(".exp-logo-c"), y = el.querySelector(".exp-logo-y");
            card.querySelector(".rc-meta").textContent = (c ? c.textContent : "") + " · " + (s.years || (y ? y.textContent : ""));
            card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
        }

        const enabled = () => !reduce && innerWidth >= 768 && innerHeight >= 560;
        function update() {
            const on = sec.classList.contains("route-on");
            let k = 1;
            if (on) {
                const r = track.getBoundingClientRect();
                const total = track.offsetHeight - innerHeight;
                k = Math.min(1, Math.max(0, -r.top / total));
            }
            const len = k * L;
            line.style.strokeDashoffset = L - len;
            if (bar) bar.style.width = (k * 100) + "%";
            let idx = 0;
            cum.forEach((c, i) => { if (len >= c - 0.5) idx = i; });
            stopEls.forEach((el, i) => {
                el.classList.toggle("on", i <= idx);
                el.classList.toggle("now", i === idx);
            });
            Object.keys(countries).forEach(code => {
                const reached = stops.some((s, i) => s.code === code && i <= idx);
                if (countries[code]) countries[code].classList.toggle("lit", reached);
            });
            if (idx !== shown || lang() !== shownLang) {
                shown = idx; shownLang = lang();
                if (year) year.textContent = stops[idx].year;
                fillCard(idx);
            }
        }
        function layout() {
            sec.classList.toggle("route-on", enabled());
            update();
        }
        addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
        addEventListener("resize", layout);
        document.querySelectorAll(".lang-btn").forEach(b => b.addEventListener("click", () => setTimeout(update, 0)));
        layout();
    }
})();
