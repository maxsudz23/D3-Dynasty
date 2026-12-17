/* Title screen and coach setup (name, program, school, custom school). */
(function (XC) {
  'use strict';

  const U = XC.util;
  const h = U.h;
  const ui = XC.ui;
  XC.screens = XC.screens || {};

  /* ======================= Title ======================= */

  // Release notes for the title screen, newest first. The first entry is
  // shown in a corner; the next five sit under "Past updates". Add a new
  // entry at the top with every user-facing release (one or two plain
  // sentences) and keep the list to six.
  const CHANGELOG = [
    {
      date: 'Dec 17, 2026',
      text: 'Fixes from play testers: in career mode, race day now shows the lineup you’ll actually run in, so making the top seven says varsity. Track races have real passing too: front-runners go out hard and fade, and kickers close late.'
    },
    {
      date: 'Dec 16, 2026',
      text: 'Career mode at WashU can now start as a real runner: pick anyone on the men’s or women’s roster and play out the rest of their career with their real ratings, class year and photo.'
    },
    {
      date: 'Dec 16, 2026',
      text: 'New: career mode. Sign as a blue chip, recruit or walk-on, design your runner and pick your track events, then live four years at a real D3 program: choose how hard to run each workout, text your coach, answer teammates about parties and study nights, keep your GPA up, chase season goals and a rival, and see your legacy at graduation.'
    },
    {
      date: 'Dec 9, 2026',
      text: 'Track and field is here. After cross country, coach an indoor and an outdoor season from the 800 to the 10,000 and steeplechase: give each runner two events, add new speed workouts for your middle-distance runners, chase NCAA cuts, and carry the spring’s fitness into the fall. New dynasties can also turn on a tutorial.'
    },
    {
      date: 'Dec 7, 2026',
      text: 'The LaVern Gibson Championship Course in Terre Haute is now traced from its official maps, hills included. DePauw races there, and so does nationals when it comes to Terre Haute.'
    },
    {
      date: 'Dec 7, 2026',
      text: 'Real home courses now cover every conference. 106 schools race on the course they really host on, and 59 of those are traced from the official map: Carleton, St. Olaf, Kenyon, Calvin, Rowan, Berry and dozens more.'
    }
  ];

  // The latest change, with the five before it in a toggle.
  function newsNote() {
    const [latest, ...past] = CHANGELOG;
    const entry = (c) => h('li', { class: 'title-news__item' },
      h('p', { class: 'title-news__date' }, c.date),
      h('p', { class: 'title-news__text' }, c.text));
    return h('aside', { class: 'title-news', 'aria-label': 'What\u2019s new' },
      h('p', { class: 'title-news__label' }, `What\u2019s new \u00b7 ${latest.date}`),
      h('p', { class: 'title-news__text' }, latest.text),
      past.length ? h('details', { class: 'title-news__past' },
        h('summary', null, 'Past updates'),
        h('ol', { class: 'title-news__list' }, past.slice(0, 5).map(entry))) : null);
  }

  function continueGame(saved) {
    XC.audio.select();
    XC.state = XC.season.migrate(saved);
    XC.activeSquad = saved.programs[0];
    ui.setTheme(saved.school.primary, saved.school.accent, saved.school);
    XC.go('hub');
  }

  function continueCareer(saved) {
    XC.audio.select();
    XC.state = XC.season.migrate(saved);
    XC.activeSquad = saved.career.sq;
    ui.setTheme(saved.school.primary, saved.school.accent, saved.school);
    XC.go(saved.career.done ? 'finale' : 'career');
  }

  // A line about a saved career: "Sam Lee, sophomore at WashU".
  function careerLine(saved) {
    const you = XC.career.you(saved);
    if (!you) return `A career at ${saved.school.short}`;
    if (saved.career.done) return `${XC.athletes.fullName(you)}, graduated from ${saved.school.short}`;
    return `${XC.athletes.fullName(you)}, ${XC.athletes.yearLong(you.year).toLowerCase()} at ${saved.school.short}, ${XC.season.yearOf(saved.season)}`;
  }

  async function newGame(saved) {
    if (saved) {
      const ok = await ui.confirm(`Start over? This replaces Coach ${saved.coach.name}'s dynasty at ${saved.school.short}.`, 'Start over');
      if (!ok) return;
    }
    XC.audio.select();
    XC.go('setup');
  }

  XC.screens.title = {
    title: 'D3 Dynasty',
    context: false,
    render(root) {
      const saved = XC.storage.loadGame();
      const career = XC.storage.loadCareer();
      this.saved = saved;
      this.career = career;
      const menu = h('div', { class: 'title-menu' });
      if (saved) {
        menu.appendChild(ui.button('Continue dynasty', () => continueGame(saved), { variant: 'primary', size: 'big', attrs: { 'data-nav': '', 'data-autofocus': '' } }));
        menu.appendChild(h('p', { class: 'title-save' },
          `Coach ${saved.coach.name} at ${saved.school.short}, ${XC.season.yearOf(saved.season)} season`));
        menu.appendChild(ui.button('New dynasty', () => newGame(saved), { variant: 'ghost', attrs: { 'data-nav': '' } }));
      } else {
        menu.appendChild(ui.button('New dynasty', () => newGame(null), { variant: career ? 'ghost' : 'primary', size: career ? '' : 'big', attrs: Object.assign({ 'data-nav': '' }, career ? {} : { 'data-autofocus': '' }) }));
      }
      // Career mode: one runner, four years.
      const careerMenu = h('div', { class: 'title-career' },
        h('p', { class: 'title-career__label' }, 'Career mode'),
        career
          ? ui.button(career.career.done ? 'View your career' : 'Continue career', () => continueCareer(career), { variant: saved ? 'ghost' : 'primary', size: saved ? '' : 'big', attrs: Object.assign({ 'data-nav': '' }, saved ? {} : { 'data-autofocus': '' }) })
          : null,
        career ? h('p', { class: 'title-save' }, careerLine(career)) : h('p', { class: 'title-save' }, 'Be the runner: pick a school, train, race and text your coach for four years.'),
        ui.button('New career', () => { XC.audio.select(); XC.go('careersetup'); }, { variant: 'ghost', attrs: { 'data-nav': '' } }));
      menu.appendChild(careerMenu);
      if (!XC.storage.available) {
        menu.appendChild(h('p', { class: 'title-save' }, 'Saving is off in this browser, so a dynasty lasts until you close the tab.'));
      }

      root.appendChild(h('section', { class: 'title-screen' },
        h('div', { class: 'title-screen__inner' },
          h('h2', { class: 'logo', 'aria-label': 'D3 Dynasty' },
            h('span', { class: 'logo__word', 'aria-hidden': 'true' }, 'D3'),
            h('span', { class: 'logo__script', 'aria-hidden': 'true' }, 'Dynasty')),
          h('div', { class: 'logo__bar', 'aria-hidden': 'true' }),
          h('p', { class: 'title-sub' }, 'Division III cross country coaching'),
          menu,
          h('p', { class: 'press-start', 'aria-hidden': 'true' }, 'Press Enter'),
          h('p', { class: 'title-credit' },
            'Recruit names from randomuser.me. Race-day weather from Open-Meteo. Programs are real; generated athletes are fictional.')),
        newsNote()));
    },
    legend() {
      return [{ key: 'Enter', label: 'Start', keyboardOnly: true, action: () => document.activeElement && document.activeElement.click() }];
    },
    onKey(e) {
      // Enter on the "Past updates" toggle opens it rather than starting.
      if (e.key === 'Enter' && e.target instanceof Element && e.target.closest('summary')) return false;
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        if (this.saved) continueGame(this.saved);
        else if (this.career) continueCareer(this.career);
        else newGame(null);
        return true;
      }
      return false;
    }
  };

  /* ======================= Setup ======================= */

  const form = {
    coachName: '',
    program: 'M',
    schoolId: null,
    custom: null,
    geo: null,
    query: '',
    region: '',
    difficulty: 'easy',
    recruitMode: 'wheel',
    tutorial: true
  };

  function regionCenter(region) {
    const members = XC.schools.list.filter((s) => s.region === region);
    return {
      lat: U.avg(members.map((s) => s.lat)),
      lon: U.avg(members.map((s) => s.lon))
    };
  }

  function selectedSchool() {
    if (form.schoolId === 'custom') return form.custom;
    return form.schoolId ? XC.schools.byId(form.schoolId) : null;
  }

  function programList() {
    return form.program === 'MW' ? ['M', 'W'] : [form.program];
  }

  function offersProgram(school) {
    return programList().every((sq) => school.programs.includes(sq));
  }

  XC.screens.setup = {
    title: 'New coach',
    context: false,
    render(root) {
      this.root = root;
      const school = selectedSchool();
      if (school) ui.setTheme(school.primary, school.accent, school);

      const nameInput = h('input', {
        class: 'input', id: 'coach-name', type: 'text', maxlength: '24', autocomplete: 'name',
        value: form.coachName, placeholder: 'Your name', 'data-autofocus': '', required: true
      });
      nameInput.addEventListener('input', () => {
        form.coachName = nameInput.value;
        this.updatePreview();
      });
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          this.start();
        }
      });

      const program = h('fieldset', { class: 'segmented' },
        h('legend', null, 'Program'),
        h('div', { class: 'segmented__options' },
          [['M', 'Men'], ['W', 'Women'], ['MW', 'Both']].map(([value, label]) => {
            const input = h('input', { type: 'radio', name: 'program', value, checked: form.program === value });
            input.addEventListener('change', () => {
              form.program = value;
              const current = selectedSchool();
              if (current && !offersProgram(current)) {
                form.schoolId = null;
                ui.setTheme();
              }
              XC.audio.nav();
              this.renderList();
              this.updatePreview();
            });
            return h('label', { class: 'segmented__option' }, input, h('span', null, label));
          })));

      const difficulty = this.difficultyPicker();

      // New players can take the tutorial or skip it.
      const tutorial = h('fieldset', { class: 'segmented' },
        h('legend', null, 'Tutorial'),
        h('div', { class: 'segmented__options' },
          [[true, 'Show me how'], [false, 'Skip it']].map(([value, label]) => {
            const input = h('input', { type: 'radio', name: 'tutorial', value: String(value), checked: form.tutorial === value });
            input.addEventListener('change', () => { form.tutorial = value; XC.audio.nav(); this.updatePreview(); });
            return h('label', { class: 'segmented__option' }, input, h('span', null, label));
          })));
      const tutorialHint = h('p', { class: 'field__hint' }, 'Tips pop up the first time you open each screen. You can turn them off any time in Settings.');

      const search = h('input', {
        class: 'input', type: 'search', placeholder: 'Search by school, mascot or conference',
        value: form.query, 'aria-label': 'Search schools'
      });
      search.addEventListener('input', () => {
        form.query = search.value;
        this.renderList();
      });

      const region = h('select', { class: 'select', 'aria-label': 'Filter by region' },
        h('option', { value: '' }, 'All regions'),
        XC.schools.REGIONS.map((r) => h('option', { value: r, selected: form.region === r }, r)));
      region.addEventListener('change', () => {
        form.region = region.value;
        this.renderList();
      });

      this.geoStatus = h('p', { class: 'geo-status', role: 'status' },
        form.geo ? 'Sorted by distance from you. Your location stays in this browser.' : '');
      const nearMe = ui.button('Near me', () => this.locate(), { variant: 'ghost', size: 'small' });

      this.list = h('ul', { class: 'school-list', 'aria-label': 'Division III programs' });
      this.count = h('p', { class: 'field__hint' });

      const custom = this.customForm();

      this.preview = h('aside', { class: 'preview-card', 'aria-label': 'Program preview' });
      this.error = h('p', { class: 'form-error', role: 'alert' });

      root.appendChild(h('div', { class: 'setup' },
        h('form', { class: 'setup__form', novalidate: true, on: { submit: (e) => { e.preventDefault(); this.start(); } } },
          ui.panel('Coach profile', h('div', { class: 'stack' },
            h('div', { class: 'field' },
              h('label', { class: 'field__label', for: 'coach-name' }, 'Coach name'),
              nameInput),
            program,
            difficulty,
            tutorial,
            tutorialHint)),
          ui.panel('Choose your program', h('div', { class: 'stack' },
            h('div', { class: 'finder-tools' }, search, region, nearMe),
            this.geoStatus,
            this.list,
            this.count,
            custom), { aside: 'Every NCAA Division III conference is represented' })),
        h('div', { class: 'stack' }, this.preview)));

      this.renderList();
      this.updatePreview();
    },

    // Difficulty, and (on medium) how recruiting works. Rebuilt in place
    // when the choice changes.
    difficultyPicker() {
      const D = XC.difficulty;
      const wrap = h('div', { class: 'stack difficulty-picker' });
      const draw = () => {
        U.clear(wrap);
        const level = D.LEVELS[form.difficulty];
        const modes = level.modes;
        if (!modes.includes(form.recruitMode)) form.recruitMode = modes[0];
        const seg = (name, legend, options, current, onPick) => h('fieldset', { class: 'segmented' },
          h('legend', null, legend),
          h('div', { class: 'segmented__options' }, options.map(([value, label]) => {
            const input = h('input', { type: 'radio', name, value, checked: current === value });
            input.addEventListener('change', () => { onPick(value); XC.audio.nav(); draw(); this.updatePreview(); });
            return h('label', { class: 'segmented__option' }, input, h('span', null, label));
          })));
        wrap.appendChild(seg('difficulty', 'Difficulty', D.KEYS.map((k) => [k, D.LEVELS[k].label]), form.difficulty, (v) => { form.difficulty = v; }));
        wrap.appendChild(h('p', { class: 'field__hint' }, level.blurb));
        if (modes.length > 1) {
          wrap.appendChild(seg('recruit-mode', 'Recruiting', [['wheel', 'Wheel'], ['scout', 'Scouting']], form.recruitMode, (v) => { form.recruitMode = v; }));
          wrap.appendChild(h('p', { class: 'field__hint' }, form.recruitMode === 'scout'
            ? 'Recruits email you their PRs. Your assistant coaches scout them, and you host official visits. A visit doesn\u2019t guarantee a commitment.'
            : 'Spin the recruiting wheel for each squad, then sign or pass on who lands.'));
        } else {
          wrap.appendChild(h('p', { class: 'field__hint' }, modes[0] === 'scout'
            ? 'Recruiting is by scouting: emails, PRs, scouting reports and official visits.'
            : 'Recruiting is by the wheel.'));
        }
      };
      draw();
      return wrap;
    },

    customForm() {
      const c = form.custom || {
        id: 'custom', name: '', short: '', mascot: '', conf: 'Independent', region: 'Central',
        primary: '#1F5F8B', accent: '#F2B134', programs: 'MW', tier: 3, lat: 0, lon: 0
      };
      form.custom = c;
      const name = h('input', { class: 'input', type: 'text', maxlength: '40', value: c.name, id: 'custom-name' });
      const mascot = h('input', { class: 'input', type: 'text', maxlength: '24', value: c.mascot, id: 'custom-mascot' });
      const conf = h('select', { class: 'select', id: 'custom-conf' },
        h('option', { value: 'Independent' }, 'Independent'),
        XC.schools.CONFERENCES.map((cf) => h('option', { value: cf, selected: c.conf === cf }, cf)));
      const region = h('select', { class: 'select', id: 'custom-region' },
        XC.schools.REGIONS.map((r) => h('option', { value: r, selected: c.region === r }, r)));
      const primary = h('input', { class: 'input', type: 'color', value: c.primary, id: 'custom-primary' });
      const accent = h('input', { class: 'input', type: 'color', value: c.accent, id: 'custom-accent' });

      const sync = () => {
        c.name = name.value.trim();
        c.short = c.name.length > 22 ? U.initials(c.name) : c.name;
        c.mascot = mascot.value.trim() || 'Harriers';
        c.conf = conf.value;
        c.region = region.value;
        c.primary = primary.value.toUpperCase();
        c.accent = accent.value.toUpperCase();
        const center = c.conf === 'Independent' ? regionCenter(c.region) : XC.schools.confCenter(c.conf);
        c.lat = center.lat;
        c.lon = center.lon;
        if (form.schoolId === 'custom') {
          ui.setTheme(c.primary, c.accent);
          this.updatePreview();
        }
      };
      [name, mascot, conf, region, primary, accent].forEach((el) => el.addEventListener('input', sync));
      sync();

      const use = ui.button('Coach this school', () => {
        sync();
        if (!c.name) {
          this.error.textContent = 'Give your custom school a name first.';
          name.focus();
          return;
        }
        this.error.textContent = '';
        form.schoolId = 'custom';
        ui.setTheme(c.primary, c.accent);
        XC.audio.select();
        this.renderList();
        this.updatePreview();
      }, { variant: 'ghost', size: 'small' });

      return h('details', { class: 'custom-school', open: form.schoolId === 'custom' },
        h('summary', null, 'Not listed? Create a custom program'),
        h('div', { class: 'custom-school__grid' },
          h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'custom-name' }, 'School name'), name),
          h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'custom-mascot' }, 'Mascot'), mascot),
          h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'custom-conf' }, 'Conference'), conf),
          h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'custom-region' }, 'NCAA region'), region),
          h('div', { class: 'custom-school__colors' },
            h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'custom-primary' }, 'Primary'), primary),
            h('div', { class: 'field' }, h('label', { class: 'field__label', for: 'custom-accent' }, 'Accent'), accent)),
          h('div', { class: 'actions' }, use)));
    },

    renderList() {
      const q = form.query.trim().toLowerCase();
      let rows = XC.schools.list.filter((s) => offersProgram(s));
      if (form.region) rows = rows.filter((s) => s.region === form.region);
      if (q) {
        rows = rows.filter((s) => [s.name, s.short, s.mascot, s.conf].some((v) => v.toLowerCase().includes(q)));
      }
      if (form.geo) {
        rows = rows
          .map((s) => Object.assign({}, s, { dist: U.haversineKm(form.geo.lat, form.geo.lon, s.lat, s.lon) }))
          .sort((a, b) => a.dist - b.dist);
      } else {
        rows = rows.toSorted((a, b) => a.short.localeCompare(b.short));
      }

      U.clear(this.list);
      if (!rows.length) {
        this.list.appendChild(h('li', { class: 'empty' }, 'No programs match. Clear the search or pick another region, or create a custom program below.'));
      }
      rows.forEach((s) => {
        const chip = h('span', { class: 'school-option__chip', 'aria-hidden': 'true' });
        chip.style.setProperty('--chip-a', s.primary);
        chip.style.setProperty('--chip-b', s.accent);
        const btn = h('button', {
          type: 'button', class: 'school-option', 'aria-pressed': String(form.schoolId === s.id),
          dataset: { id: s.id }, on: { click: () => this.pick(s.id) }
        },
        chip,
        h('span', null,
          h('span', { class: 'school-option__name' }, s.name),
          h('span', { class: 'school-option__meta' },
            h('span', null, s.mascot), h('span', null, s.conf), h('span', null, s.region),
            s.programs.length === 1 ? h('span', null, s.programs === 'M' ? "Men's only" : "Women's only") : null)),
        s.dist !== undefined ? h('span', { class: 'school-option__dist' }, `${Math.round(s.dist * 0.621)} mi`) : h('span'));
        this.list.appendChild(h('li', null, btn));
      });
      this.count.textContent = `${rows.length} program${rows.length === 1 ? '' : 's'} shown`;
    },

    pick(id) {
      form.schoolId = id;
      const s = XC.schools.byId(id);
      ui.setTheme(s.primary, s.accent, s);
      XC.audio.select();
      this.error.textContent = '';
      Array.from(this.list.querySelectorAll('.school-option')).forEach((b) => b.setAttribute('aria-pressed', 'false'));
      const active = this.list.querySelector(`[data-id="${id}"]`);
      if (active) active.setAttribute('aria-pressed', 'true');
      this.updatePreview();
    },

    locate() {
      const status = this.geoStatus;
      status.classList.remove('geo-status--error');
      if (!('geolocation' in navigator)) {
        status.classList.add('geo-status--error');
        status.textContent = 'This browser can’t share your location. Search by name or filter by region instead.';
        return;
      }
      status.textContent = 'Finding programs near you…';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          form.geo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
          status.textContent = 'Sorted by distance from you. Your location stays in this browser.';
          XC.audio.select();
          this.renderList();
        },
        (err) => {
          status.classList.add('geo-status--error');
          const messages = {
            1: 'Location permission was denied. Search by name or filter by region instead.',
            2: 'Your location isn’t available right now. Search by name or filter by region instead.',
            3: 'Finding your location took too long. Try again, or search by name.'
          };
          status.textContent = messages[err.code] || messages[2];
          XC.audio.error();
        },
        { timeout: 10000, maximumAge: 600000 }
      );
    },

    updatePreview() {
      const school = selectedSchool();
      const preview = this.preview;
      if (!preview) return;
      U.clear(preview);
      const shown = school && school.name ? school : { name: 'Pick a program', short: 'XC', mascot: '', conf: '', region: '', primary: '#2E4A6B', accent: '#E0A526' };
      const label = form.program === 'MW' ? 'Men and women' : form.program === 'W' ? "Women's team" : "Men's team";
      preview.appendChild(h('div', { class: 'preview-card__band' }, ui.crest(shown)));
      preview.appendChild(h('div', { class: 'preview-card__body on-dark' },
        h('p', { class: 'preview-card__school' }, shown.name),
        school ? h('dl', { class: 'preview-card__facts' },
          h('dt', null, 'Coach'), h('dd', null, form.coachName.trim() || 'Name needed'),
          h('dt', null, 'Mascot'), h('dd', null, shown.mascot),
          h('dt', null, 'Conference'), h('dd', null, shown.conf),
          h('dt', null, 'Region'), h('dd', null, shown.region),
          h('dt', null, 'Coaching'), h('dd', null, label),
          h('dt', null, 'Difficulty'), h('dd', null, `${XC.difficulty.LEVELS[form.difficulty].label}${XC.difficulty.LEVELS[form.difficulty].modes.includes('scout') && (form.recruitMode === 'scout' || form.difficulty === 'hard') ? ', scouting' : ', wheel'}`),
          h('dt', null, 'Tutorial'), h('dd', null, form.tutorial ? 'On' : 'Off'),
          h('dt', null, 'Roster'), h('dd', null, '12 returning runners')) : h('p', { class: 'muted' }, 'Choose a school from the list or build your own. The whole game takes on its colors.'),
        this.error,
        h('div', { class: 'actions' }, ui.button('Start dynasty', () => this.start(), { variant: 'primary', size: 'big', key: 'Enter' }))));
    },

    async start() {
      const name = form.coachName.trim();
      const school = selectedSchool();
      if (!name) {
        this.error.textContent = 'Enter your coach name to continue.';
        XC.audio.error();
        document.getElementById('coach-name').focus();
        return;
      }
      if (!school || !school.name) {
        this.error.textContent = 'Pick a school from the list, or create a custom program.';
        XC.audio.error();
        return;
      }
      XC.audio.select();
      const programs = programList();
      ui.loading(this.root, 'Scouting your returning roster…');
      // A school with a real roster (js/data/rosters.js) needs no generated people.
      const results = await Promise.all(programs.map((sq) => (XC.rosters.forSchool(school.id, sq)
        ? { people: [], live: true }
        : XC.api.fetchPeople(12, sq, school))));
      const people = {};
      programs.forEach((sq, i) => { people[sq] = results[i].people; });
      XC.state = XC.season.newGame({
        coachName: name, school: Object.assign({}, school), programs, people,
        difficulty: form.difficulty, recruitMode: XC.difficulty.LEVELS[form.difficulty].modes.includes(form.recruitMode) ? form.recruitMode : XC.difficulty.LEVELS[form.difficulty].modes[0],
        tutorial: form.tutorial
      });
      XC.activeSquad = programs[0];
      XC.save();
      if (results.some((r) => !r.live)) {
        ui.toast('Recruit names are unavailable right now, so your roster uses local names.', 'warn');
      }
      XC.go('hub');
    },

    legend() {
      return [
        { key: 'Enter', label: 'Start dynasty', action: () => this.start() },
        { key: 'Esc', label: 'Back', action: () => XC.go('title') }
      ];
    },
    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) {
        this.start();
        return true;
      }
      return false;
    },
    back() {
      XC.go('title');
    }
  };
})(window.XC = window.XC || {});
