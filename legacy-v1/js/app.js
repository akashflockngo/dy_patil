/* D Y Patil University Pune — UI, scroll story & content */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const IMG = 'https://dypatiluniversitypune.edu.in/images/';
  const SITE = 'https://dypatiluniversitypune.edu.in/';
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* ================= DATA ================= */
  const SCHOOLS = ['Architecture', 'Design', 'Engineering & Technology', 'Hospitality & Tourism', 'Law', 'Management', 'Pharmacy'];
  const PROGRAMS = [
    { n: 'B.Arch', s: 'Architecture', l: 'UG', i: 40, d: 'Five-year professional degree in architecture, approved by the Council of Architecture (COA), built around design studios, construction and live projects.' },
    { n: 'M.Arch', s: 'Architecture', l: 'PG', i: 20, d: 'Advanced study in architectural design and research for practising architects and graduates.' },
    { n: 'Ph.D in Architecture', s: 'Architecture', l: 'Doctoral', d: 'Doctoral research in architecture and the built environment.' },
    { n: 'B.Des', s: 'Design', l: 'UG', i: 40, d: 'Undergraduate design programme that builds creative, technical and studio skills for the design industry.' },
    { n: 'M.Des', s: 'Design', l: 'PG', i: 20, d: 'Postgraduate design programme focusing on specialised practice, research and innovation.' },
    { n: 'B.Tech Computer Science & Engineering', s: 'Engineering & Technology', l: 'UG', d: 'Core computer science: programming, algorithms, systems, networks and software engineering.' },
    { n: 'B.Tech CSE (Cyber Security)', s: 'Engineering & Technology', l: 'UG', d: 'Computer science with a specialisation in securing systems, networks and data.' },
    { n: 'B.Tech Artificial Intelligence & Machine Learning', s: 'Engineering & Technology', l: 'UG', d: 'Engineering degree centred on AI, machine learning, deep learning and intelligent systems.' },
    { n: 'B.Tech Artificial Intelligence & Data Science', s: 'Engineering & Technology', l: 'UG', d: 'Combines AI with data engineering, analytics and statistics for data-driven careers.' },
    { n: 'B.Tech Computer Aided Design & Manufacture', s: 'Engineering & Technology', l: 'UG', d: 'Mechanical design meets digital manufacturing: CAD, CAM, simulation and automation.' },
    { n: 'B.Tech — Direct Second Year', s: 'Engineering & Technology', l: 'Lateral', d: 'Lateral entry into the second year of B.Tech for eligible diploma holders.' },
    { n: 'M.Tech Mechanical — Design Engineering', s: 'Engineering & Technology', l: 'PG', i: 12, d: 'Postgraduate specialisation in mechanical design engineering.' },
    { n: 'Ph.D in Engineering — Mechanical', s: 'Engineering & Technology', l: 'Doctoral', d: 'Doctoral research in mechanical engineering.' },
    { n: 'BBA Hospitality Studies', s: 'Hospitality & Tourism', l: 'UG', i: 60, d: 'Business administration for the hospitality and tourism industry, with industry training.' },
    { n: 'BBA Culinary Management', s: 'Hospitality & Tourism', l: 'UG', i: 60, d: 'Culinary arts combined with kitchen and food-business management.' },
    { n: 'BBA-LLB', s: 'Law', l: 'UG', i: 60, d: 'Integrated five-year programme combining business administration and law, approved by BCI.' },
    { n: 'LLB (Bachelor of Legislative Law)', s: 'Law', l: 'UG', i: 60, d: 'Three-year professional law degree for graduates, approved by BCI.' },
    { n: 'BBA', s: 'Management', l: 'UG', i: 120, d: 'Bachelor of Business Administration: management, marketing, finance and entrepreneurship.' },
    { n: 'BCA', s: 'Management', l: 'UG', i: 120, d: 'Bachelor of Computer Applications: programming, databases, web and application development.' },
    { n: 'MBA', s: 'Management', l: 'PG', i: 120, d: 'Master of Business Administration, AICTE approved, with industry projects and placement support.' },
    { n: 'MCA', s: 'Management', l: 'PG', i: 120, d: 'Master of Computer Applications for advanced software and IT careers.' },
    { n: 'Ph.D in Management', s: 'Management', l: 'Doctoral', d: 'Doctoral research in management studies.' },
    { n: 'B.Pharm', s: 'Pharmacy', l: 'UG', i: 60, d: 'Bachelor of Pharmacy, approved by PCI: pharmaceutics, pharmacology and pharmaceutical chemistry.' },
    { n: 'B.Pharm — Direct Second Year', s: 'Pharmacy', l: 'Lateral', d: 'Lateral entry into the second year of B.Pharm for eligible D.Pharm holders.' },
    { n: 'Diploma in Pharmacy (D.Pharm)', s: 'Pharmacy', l: 'Diploma', i: 60, d: 'Diploma in Pharmacy, approved by PCI and equivalenced by MSBTE, Mumbai.' }
  ];
  const LEVELS = ['All levels', 'UG', 'PG', 'Diploma', 'Lateral', 'Doctoral'];
  const LIFE = [
    ['Group Projects & Workshops', 'projects.jpg', 'Hands-on projects, studios and workshops that turn classroom concepts into real work.'],
    ['Library', 'library.png', 'Automated issue and return, smart e-terminals, journals, AV and e-resources.'],
    ['Cafeteria & Mess', 'cafeteria.png', 'A spacious dining hall serving wholesome meals, plus the one-of-a-kind Sports Café.'],
    ['Housing & Accommodation', 'hostel.png', 'Residential campus with spacious rooms and an enviable hill view.'],
    ['Transport Facilities', 'transport.jpg', 'Campus transport connecting students to Talegaon Dabhade and the Pune region.'],
    ['Recreational Facilities', 'recreational.png', 'Amphitheatres, clubs and events like Antarang that keep campus life vibrant.'],
    ['Sports Complex', 'sports.png', 'An exclusive multi-sports stadium. Sport is part of every student\'s daily routine.'],
    ['Mentoring', 'Mentoring.jpg', 'Faculty mentors and career counsellors guiding each student from day one.']
  ];
  const NEWS = [
    ['Award', 'student-life/award.jpg', 'Award for Innovative Teaching & Learning Practices — 2025', 'Received on 31st January 2025 at the conference "Reimagining Education in Digital Bharat: Advancing Skills and Digital Pathways".', ''],
    ['Spotlight', 'student-life/inti1.jpg', 'Convocation Day', 'Cheers to the new graduates of D Y Patil University.', 'convocation.php'],
    ['Global', 'student-life/Crossing-Borders.jpg', 'Crossing Borders', 'Global achievements of our students from Management, Hospitality Studies, Culinary Management and Engineering.', ''],
    ['Event', 'news/fdp/main.jpg', 'Faculty Development Program', 'Strengthening teaching excellence through faculty development.', 'faculty-development-program.php'],
    ['Culture', 'news/antarang/3.jpg', 'Antarang', 'Our cultural festival: music, dance, art and celebration on campus.', 'antarang.php'],
    ['Initiative', 'news/honhar/1.png', 'Honhar Bharat', 'Recognising and nurturing young talent.', 'honhar-bharat.php']
  ];
  const ALUMNI = [
    ['Pankaj Jha', 'School of Management', 'testimonial/pankaj.jpg'],
    ['Rashmi Gaikwad', 'School of Engineering & Technology', 'testimonial/rashmi.png'],
    ['Rutuja Gange', 'School of Pharmacy', 'testimonial/rutuja-dpharm.jpg'],
    ['Vidhan Goel', 'School of Architecture', 'testimonial/VidhanGoel.jpeg']
  ];

  /* ================= TOAST ================= */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3800);
  }

  /* ================= STORY / SCROLL ================= */
  const track = $('.story-track');
  const cards = $$('#storyCards .card');
  const dots = $$('#chapterDots button');
  const N = 7;
  let film = window.CampusFilm, filmReady = false;

  function storyRange() { return Math.max(1, track.offsetHeight - innerHeight); }
  function progress() { return clamp(scrollY / storyRange()); }
  function jumpTo(ch) {
    const y = ch === 0 ? 0 : ((ch + 0.5) / N) * storyRange();
    scrollTo({ top: y, behavior: 'smooth' });
  }

  function onScroll() {
    const p = progress();
    const f = p * N, ch = Math.min(N - 1, Math.floor(f)), t = clamp(f - ch);
    if (filmReady) film.setProgress(p);
    $('#storyBar').style.width = (p * 100).toFixed(2) + '%';
    cards.forEach((c, i) => {
      let o = 0;
      if (i === ch) {
        const inn = i === 0 ? 1 : i === N - 1 ? smooth(0.5, 0.66, t) : smooth(0.05, 0.2, t);
        const out = i === N - 1 ? 1 : 1 - smooth(0.78, 0.93, t);
        o = Math.min(inn, out);
      }
      c.style.opacity = o.toFixed(3);
      c.style.transform = `translateY(${(1 - o) * 30}px)`;
      c.classList.toggle('on', o > 0.02);
    });
    dots.forEach((d, i) => d.classList.toggle('active', i === ch));
    $('#scrollHint').style.opacity = scrollY > 60 ? 0 : 1;
    const past = scrollY > track.offsetHeight - 2;
    if (past !== document.body.classList.contains('past-story')) {
      document.body.classList.toggle('past-story', past);
      if (filmReady) film.setActive(!past);
    }
    $('#nav').classList.toggle('solid', scrollY > track.offsetHeight - innerHeight * 0.5 || scrollY > 40 && past);
    // active nav link
    const secs = ['about', 'schools', 'life', 'placements', 'news', 'contact'];
    let cur = past ? '' : 'top';
    secs.forEach((id) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * 0.4) cur = id; });
    $$('#navLinks a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  dots.forEach((d) => d.addEventListener('click', () => jumpTo(+d.dataset.ch)));
  $$('[data-jump]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); closeMenu(); jumpTo(+el.dataset.jump); }));
  $('#skipBtn').addEventListener('click', () => $('#about').scrollIntoView({ behavior: 'smooth' }));
  addEventListener('keydown', (e) => {
    if (document.body.classList.contains('past-story') || e.target.closest('input,select,textarea')) return;
    const ch = Math.min(N - 1, Math.floor(progress() * N));
    if (e.key === 'ArrowRight') { e.preventDefault(); jumpTo(Math.min(N - 1, ch + 1)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); jumpTo(Math.max(0, ch - 1)); }
  });

  // in-page links with smooth scroll
  $$('a[href^="#"]:not([data-jump])').forEach((a) => a.addEventListener('click', (e) => {
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return; e.preventDefault(); closeMenu(); el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ================= MOBILE MENU ================= */
  const burger = $('#burger'), links = $('#navLinks');
  function closeMenu() { burger.classList.remove('open'); links.classList.remove('open'); }
  burger.addEventListener('click', () => { burger.classList.toggle('open'); links.classList.toggle('open'); });

  /* ================= LOADER + FILM ================= */
  const bar = $('#loaderBar'), status = $('#loaderStatus'), enter = $('#enterBtn');
  function unlock() {
    $('#loader').classList.add('hide');
    document.body.classList.remove('is-loading');
    scrollTo(0, 0); onScroll();
  }
  enter.addEventListener('click', () => { unlock(); if (sound.wanted) sound.start(); });

  function webglOK() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
  }
  async function boot() {
    const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
    await fonts;
    if (!film || !webglOK()) return fallback('3D is not available on this device — showing the classic site.');
    try {
      await film.init({
        canvas: $('#webgl'), fadeEl: $('#fade'), labelsEl: $('#labels'),
        onProgress: (p, msg) => { bar.style.width = (p * 100) + '%'; status.textContent = msg; },
        onLabel: (L) => {
          if (L.go != null) jumpTo(L.go);
          else if (L.href) document.querySelector(L.href).scrollIntoView({ behavior: 'smooth' });
        }
      });
      filmReady = true; film.setProgress(progress());
      status.textContent = 'The campus is ready.';
      enter.disabled = false; enter.focus();
      // ?p=0.42 — jump straight to a point in the film (handy for reviews / deep links)
      const q = new URLSearchParams(location.search).get('p');
      if (q !== null && !isNaN(+q)) { unlock(); scrollTo(0, clamp(+q) * storyRange()); onScroll(); }
    } catch (err) {
      console.error(err);
      fallback('Could not start the 3D experience — showing the classic site.');
    }
  }
  function fallback(msg) {
    document.body.classList.add('no-webgl', 'past-story');
    track.style.display = 'none';
    status.textContent = msg; bar.style.width = '100%';
    enter.disabled = false; enter.textContent = 'Continue';
  }
  boot();

  /* ================= SOUND (generative ambient pad) ================= */
  const sound = {
    ctx: null, master: null, on: false, wanted: false,
    start() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const ctx = this.ctx = new AC();
        const master = this.master = ctx.createGain(); master.gain.value = 0;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.6;
        const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.07; lfoG.gain.value = 400; lfo.connect(lfoG).connect(lp.frequency); lfo.start();
        const delay = ctx.createDelay(); delay.delayTime.value = 0.45; const fb = ctx.createGain(); fb.gain.value = 0.35;
        delay.connect(fb).connect(delay);
        lp.connect(master); lp.connect(delay); delay.connect(master); master.connect(ctx.destination);
        [130.81, 196.0, 246.94, 293.66, 392.0].forEach((f, i) => {
          [-4, 4].forEach((det) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det;
            g.gain.value = 0.05 / (i + 1);
            const tr = ctx.createOscillator(), trG = ctx.createGain(); tr.frequency.value = 0.05 + i * 0.03; trG.gain.value = 0.02 / (i + 1);
            tr.connect(trG).connect(g.gain); tr.start();
            o.connect(g).connect(lp); o.start();
          });
        });
      }
      this.ctx.resume();
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.55, this.ctx.currentTime + 2.5);
      this.on = true; $('#soundBtn').classList.add('on');
    },
    stop() {
      if (!this.ctx) return;
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.8);
      this.on = false; $('#soundBtn').classList.remove('on');
    }
  };
  $('#soundBtn').addEventListener('click', () => { sound.wanted = !sound.on; sound.on ? sound.stop() : sound.start(); });

  /* ================= PROGRAMMES ================= */
  let fSchool = 'All', fLevel = 'All levels', fText = '';
  const tabs = $('#schoolTabs'), lv = $('#levelTabs'), grid = $('#progGrid');
  ['All', ...SCHOOLS].forEach((s) => {
    const b = document.createElement('button'); b.className = 'tab' + (s === 'All' ? ' active' : ''); b.textContent = s === 'All' ? 'All Schools' : s;
    b.setAttribute('role', 'tab');
    b.onclick = () => { fSchool = s; $$('.tab', tabs).forEach((x) => x.classList.toggle('active', x === b)); renderPrograms(); };
    tabs.appendChild(b);
  });
  LEVELS.forEach((l) => {
    const b = document.createElement('button'); b.className = 'tab' + (l === 'All levels' ? ' active' : ''); b.textContent = l;
    b.onclick = () => { fLevel = l; $$('.tab', lv).forEach((x) => x.classList.toggle('active', x === b)); renderPrograms(); };
    lv.appendChild(b);
  });
  $('#progSearch').addEventListener('input', (e) => { fText = e.target.value.trim().toLowerCase(); renderPrograms(); });
  function renderPrograms() {
    const list = PROGRAMS.filter((p) => (fSchool === 'All' || p.s === fSchool) && (fLevel === 'All levels' || p.l === fLevel) && (!fText || (p.n + ' ' + p.s).toLowerCase().includes(fText)));
    grid.innerHTML = '';
    list.forEach((p, i) => {
      const b = document.createElement('button'); b.className = 'prog'; b.style.animationDelay = (i * 0.03) + 's';
      b.innerHTML = `<span class="p-school">School of ${p.s}</span><h3>${p.n}</h3><div class="p-meta"><span class="badge">${p.l}</span>${p.i ? `<span class="badge gold">Intake ${p.i}</span>` : ''}</div>`;
      b.onclick = () => openProgram(p);
      grid.appendChild(b);
    });
    $('#progEmpty').hidden = list.length > 0;
  }
  renderPrograms();

  /* modal */
  const modal = $('#progModal'); let modalProg = null;
  function openProgram(p) {
    modalProg = p;
    $('#mSchool').textContent = 'School of ' + p.s; $('#mTitle').textContent = p.n; $('#mDesc').textContent = p.d;
    $('#mMeta').innerHTML = `<span class="badge">${p.l}</span>${p.i ? `<span class="badge gold">Intake ${p.i}</span>` : ''}<span class="badge">Admissions 2026-27</span>`;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); $('#mClose').focus();
  }
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
  $('#mClose').onclick = closeModal;
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeMenu(); } });
  $('#mEnquire').onclick = () => {
    closeModal();
    fSchoolSel.value = modalProg.s; fillPrograms(); fProgSel.value = modalProg.n;
    $('#admissions').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => $('#fName').focus({ preventScroll: true }), 900);
  };

  /* ================= LIFE / RECRUITERS / ALUMNI / NEWS ================= */
  $('#lifeGrid').innerHTML = LIFE.map(([t, img, d]) => `
    <article class="life-card reveal" tabindex="0">
      <div class="bg" style="background-image:url('${IMG}student-life/${img}'), linear-gradient(135deg,#16295a,#284a8f)"></div>
      <div class="txt"><h3>${t}</h3><p>${d}</p></div>
    </article>`).join('');
  const rec = Array.from({ length: 10 }, (_, i) => `<figure><img src="${IMG}recruiter/logo${i + 1}.png" alt="Recruiter ${i + 1}" loading="lazy" onerror="this.parentElement.remove()"></figure>`).join('');
  $('#recruiters').innerHTML = rec + rec;
  $('#alumniRow').innerHTML = ALUMNI.map(([n, s, img]) => `
    <article class="alum reveal">
      <div class="ph" style="background-image:url('${IMG}${img}')">${''}</div>
      <h3>${n}</h3><p>Alumni · ${s}</p>
    </article>`).join('');
  $('#newsGrid').innerHTML = NEWS.map(([tag, img, t, d, link]) => `
    <article class="news-card reveal">
      <div class="img" style="background-image:url('${IMG}${img}'), linear-gradient(135deg,#16295a,#284a8f)"><span class="tag">${tag}</span></div>
      <div class="body"><h3>${t}</h3><p>${d}</p>${link ? `<a href="${SITE}${link}" target="_blank" rel="noopener">Read more →</a>` : ''}</div>
    </article>`).join('');

  /* ================= ENQUIRY FORM ================= */
  const fSchoolSel = $('#fSchool'), fProgSel = $('#fProgram');
  fSchoolSel.innerHTML = '<option value="">Select school</option>' + SCHOOLS.map((s) => `<option>${s}</option>`).join('');
  function fillPrograms() {
    const s = fSchoolSel.value;
    fProgSel.innerHTML = '<option value="">' + (s ? 'Select programme' : 'Choose a school first') + '</option>' +
      PROGRAMS.filter((p) => p.s === s).map((p) => `<option>${p.n}</option>`).join('');
  }
  fSchoolSel.addEventListener('change', fillPrograms); fillPrograms();
  $('#fPhone').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); });

  const form = $('#enquiryForm');
  const rules = {
    fName: (v) => v.trim().length >= 2 || 'Please enter your full name',
    fEmail: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email',
    fPhone: (v) => /^[6-9]\d{9}$/.test(v) || 'Enter a valid 10-digit mobile number',
    fSchool: (v) => !!v || 'Please choose a school',
    fProgram: (v) => !!v || 'Please choose a programme'
  };
  function check(id) {
    const el = $('#' + id), r = rules[id](el.value), f = el.closest('.field');
    f.classList.toggle('err', r !== true); f.querySelector('small').textContent = r === true ? '' : r;
    return r === true;
  }
  Object.keys(rules).forEach((id) => $('#' + id).addEventListener('blur', () => check(id)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    const consent = $('#fConsent').checked; $('.consent').classList.toggle('err', !consent);
    if (!ok || !consent) { toast('Please complete the highlighted fields.'); return; }
    const data = Object.fromEntries(new FormData(form)); data.at = new Date().toISOString();
    try { const all = JSON.parse(localStorage.getItem('dypu_enquiries') || '[]'); all.push(data); localStorage.setItem('dypu_enquiries', JSON.stringify(all)); } catch (err) { /* storage unavailable */ }
    toast(`Thank you, ${data.name.split(' ')[0]}! Our admissions team will contact you about ${data.program}.`);
    form.reset(); fillPrograms();
  });

  /* ================= REVEAL + COUNTERS ================= */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in'); io.unobserve(en.target);
    $$('[data-count]', en.target).forEach(countUp);
  }), { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));
  function countUp(el) {
    if (el.closest('.card')) return;
    const end = +el.dataset.count, plain = el.hasAttribute('data-plain'), start = plain ? Math.max(0, end - 60) : 0, t0 = performance.now(), dur = 1800;
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), v = Math.round(start + (end - start) * (1 - Math.pow(1 - k, 3)));
      el.textContent = plain ? v : v.toLocaleString('en-IN');
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  onScroll();
})();
