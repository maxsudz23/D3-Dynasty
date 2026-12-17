/* Career mode screens: signing (setup), your hub, the phone, workout day,
   race day, team and rival, profile and events, summer and the finale.
   The engine is js/career.js; races play in the shared race views. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const h = U.h;
  const ui = XC.ui;
  const A = XC.athletes;
  const CR = XC.career;
  const S = XC.season;
  const T = XC.training;
  const TR = XC.track;
  const R = XC.race;
  XC.screens = XC.screens || {};

  const pct = (x) => `${Math.round(x * 100)}%`;
  const btnNav = { 'data-nav': '' };

  // Every career screen needs a career save loaded.
  function need() {
    if (CR.isCareer(XC.state)) return XC.state;
    XC.go('title');
    return null;
  }

  function field(id, label, control, hint) {
    return h('div', { class: 'field' },
      h('label', { class: 'field__label', for: id }, label),
      control,
      hint ? h('p', { class: 'field__hint' }, hint) : null);
  }

  // A group of radio cards: options [{ value, title, note, extra }].
  function radioCards(name, legend, options, current, onPick, cls = '') {
    return h('fieldset', { class: `choice-cards ${cls}`.trim() },
      h('legend', { class: 'choice-cards__legend' }, legend),
      options.map((o) => {
        const input = h('input', { type: 'radio', class: 'choice-card__input', name, value: o.value, checked: current === o.value, disabled: !!o.disabled });
        input.addEventListener('change', () => onPick(o.value));
        return h('label', { class: `choice-card${o.art ? ' choice-card--art' : ''}${o.disabled ? ' is-disabled' : ''}` },
          input,
          o.art || null,
          h('span', { class: 'choice-card__body' },
            h('span', { class: 'choice-card__title' }, o.title),
            o.note ? h('span', { class: 'choice-card__note' }, o.note) : null,
            o.extra || null));
      }));
  }

  function statRows(a) {
    return h('ul', { class: 'cstats', 'aria-label': 'Ratings' }, A.STATS.map((k) => h('li', { class: 'cstat' },
      h('span', { class: 'cstat__label', title: A.NAMES[k] }, A.LABELS[k]),
      ui.meter(a.stats[k] / 99, `${A.NAMES[k]} ${a.stats[k]}`, 'meter--stat'),
      h('span', { class: 'cstat__value' }, String(a.stats[k])))));
  }

  // You: portrait, name, number, class, OVR, ratings, condition.
  function idCard(state, { compact = false } = {}) {
    const a = CR.you(state);
    const c = state.career;
    const badges = [
      h('span', { class: 'badge badge--hi' }, c.real ? `${state.school.short} roster` : CR.TYPES[c.type].short),
      c.captain ? h('span', { class: 'badge badge--good' }, 'Captain') : null,
      h('span', { class: `badge spec spec--${TR.specialtyKey(a)}` }, `Track: ${TR.specialty(a).label}`),
      a.benched ? h('span', { class: 'badge badge--warn' }, 'Ineligible') : null,
      a.injury > 0 ? h('span', { class: 'badge badge--warn' }, ui.injuryText(state, a)) : null
    ];
    return h('section', { class: 'career-id on-dark', 'aria-label': 'Your runner' },
      h('div', { class: 'career-id__top' },
        h('div', { class: 'career-id__art' }, ui.portrait(a, compact ? 'lg' : 'xl')),
        h('div', { class: 'career-id__who' },
          h('p', { class: 'career-id__num' }, `#${a.num}`),
          h('h2', { class: 'career-id__name' }, CR.displayName(state)),
          h('p', { class: 'career-id__meta' }, `${A.yearLong(a.year)} · ${state.school.short} ${state.school.mascot} · ${a.hometown}`),
          h('div', { class: 'career-id__badges' }, badges)),
        h('div', { class: 'career-id__ovr' },
          h('span', { class: 'career-id__ovr-num' }, String(a.ovr)),
          h('span', { class: 'career-id__ovr-label' }, 'OVR'),
          h('span', { class: 'career-id__pot' }, 'POT ', ui.pot(a.pot)))),
      compact ? null : statRows(a),
      compact ? null : h('dl', { class: 'career-id__cond' },
        h('dt', null, 'Fatigue'), h('dd', null, ui.fatigueMeter(a.fatigue || 0), h('span', null, `${Math.round(a.fatigue || 0)} · ${T.fatigueLabel(a.fatigue || 0)}`)),
        h('dt', null, 'Form'), h('dd', null, h('span', null, U.signed(a.form || 0, 1))),
        h('dt', null, 'Morale'), h('dd', null, h('span', null, `${XC.texts.moraleLabel(a.morale || 0)} (${U.signed(a.morale || 0, 1)})`)),
        h('dt', null, 'XC PR'), h('dd', null, h('span', null, a.pr ? U.formatTime(a.pr) : 'None yet'))));
  }

  function meterTile(label, valueText, fraction, note, cls = '') {
    return h('div', { class: `career-meter ${cls}`.trim() },
      h('p', { class: 'career-meter__label' }, label),
      h('p', { class: 'career-meter__value' }, valueText),
      ui.meter(fraction, `${label} ${valueText}`),
      note ? h('p', { class: 'career-meter__note' }, note) : null);
  }

  const trustWord = (t) => (t >= 80 ? 'Believes in you' : t >= 60 ? 'Trusts you' : t >= 40 ? 'Still deciding' : t >= 20 ? 'Skeptical' : 'Doghouse');
  const bondWord = (b) => (b >= 80 ? 'Family' : b >= 60 ? 'Close' : b >= 40 ? 'Friendly' : b >= 20 ? 'Distant' : 'Outsider');
  const gpaWord = (g) => (g >= 3.7 ? 'Dean’s list' : g >= 3.0 ? 'Good standing' : g >= 2.3 ? 'Slipping' : g >= 2.0 ? 'Warning' : 'Probation');

  function numbers(state) {
    const c = state.career;
    return h('div', { class: 'career-meters' },
      meterTile('Coach trust', String(c.trust), c.trust / 100, trustWord(c.trust)),
      meterTile('GPA', c.gpa.toFixed(2), c.gpa / 4, gpaWord(c.gpa), c.gpa < 2.3 ? 'career-meter--warn' : ''),
      meterTile('Team bond', String(c.bond), c.bond / 100, bondWord(c.bond)),
      meterTile('Followers', c.followers.toLocaleString('en-US'), Math.min(1, Math.log10(Math.max(10, c.followers)) / 4), c.followers >= 1000 ? 'Local celebrity' : c.followers >= 300 ? 'People know you' : 'Mostly family'));
  }

  function logList(entries) {
    if (!entries.length) return h('p', { class: 'muted' }, 'Your story starts here.');
    return h('ol', { class: 'story' }, entries.map((e) => h('li', { class: `story__item story__item--${e.kind}` },
      h('span', { class: 'story__when' }, `${e.year} · ${phaseShort(e.phase)}`),
      h('span', { class: 'story__text' }, e.text))));
  }

  function phaseShort(p) {
    return { preseason: 'Preseason', season: 'XC', recap: 'XC', indoor: 'Indoor', outdoor: 'Outdoor', trackrecap: 'Track' }[p] || 'Summer';
  }

  /* ======================= Signing (setup) ======================= */

  const cf = {
    first: '', last: '', nickname: '', squad: 'M', type: 'recruit', schoolId: null, query: '',
    focus: '5k', hometown: '', highSchool: '', major: 'undecided', number: '', personality: 'grinder',
    ritual: CR.RITUALS[0], song: '', motto: '', dream: '', tutorial: true,
    // Playing as a real runner on a real roster (WashU): their full name.
    realName: ''
  };

  XC.screens.careersetup = {
    title: 'New career',
    context: false,
    render(root) {
      this.root = root;
      if (!cf.hometown) cf.hometown = XC.places.hometown(Math.random, null);
      if (cf.number === '') cf.number = String(U.randInt(1, 99));
      this.draw();
    },

    // The school's real roster for the chosen team, when it has one.
    realRoster() {
      const school = cf.schoolId ? XC.schools.byId(cf.schoolId) : null;
      if (!school) return null;
      const key = `${school.id}|${cf.squad}`;
      if (this.realKey !== key) {
        this.realKey = key;
        this.realList = S.realRosterFor(school, cf.squad);
      }
      return this.realList;
    },

    realRunner() {
      const list = cf.realName ? this.realRoster() : null;
      return (list && list.find((a) => A.fullName(a) === cf.realName)) || null;
    },

    // Redraw the whole form (when panels come or go), keeping the scroll
    // position and the focused choice.
    redraw() {
      const active = document.activeElement;
      const focusKey = active && active.name ? `${active.name}|${active.value}` : null;
      const y = window.scrollY;
      U.clear(this.root);
      this.draw();
      window.scrollTo(0, y);
      if (focusKey) {
        const [name, value] = focusKey.split('|');
        const el = Array.from(this.root.querySelectorAll(`input[name="${name}"]`)).find((x) => x.value === value);
        if (el) el.focus({ preventScroll: true });
      }
    },

    draw() {
      const root = this.root;
      const school = cf.schoolId ? XC.schools.byId(cf.schoolId) : null;
      if (school) ui.setTheme(school.primary, school.accent, school);
      const realList = this.realRoster();
      if (!realList) cf.realName = '';
      const real = this.realRunner();
      if (!real) cf.realName = '';
      let n = 0;
      const num = (title) => `${++n}. ${title}`;

      const text = (key, id, attrs = {}) => {
        const input = h('input', Object.assign({ class: 'input', id, type: 'text', value: cf[key] }, attrs));
        input.addEventListener('input', () => { cf[key] = input.value; this.updatePreview(); });
        return input;
      };
      const select = (key, id, options) => {
        const el = h('select', { class: 'select', id }, options.map(([v, l]) => h('option', { value: v, selected: cf[key] === v }, l)));
        el.addEventListener('change', () => { cf[key] = el.value; XC.audio.nav(); this.updatePreview(); this.redrawNotes(); });
        return el;
      };

      // Where you run: team, then school.
      const squad = h('fieldset', { class: 'segmented' },
        h('legend', null, 'Team'),
        h('div', { class: 'segmented__options' }, [['M', 'Men’s'], ['W', 'Women’s']].map(([value, label]) => {
          const input = h('input', { type: 'radio', name: 'career-squad', value, checked: cf.squad === value });
          input.addEventListener('change', () => {
            cf.squad = value;
            const s = cf.schoolId && XC.schools.byId(cf.schoolId);
            if (s && !XC.schools.offers(s, value)) { cf.schoolId = null; ui.setTheme(); }
            cf.realName = '';
            XC.audio.nav();
            this.redraw();
          });
          return h('label', { class: 'segmented__option' }, input, h('span', null, label));
        })));
      const search = h('input', { class: 'input', type: 'search', placeholder: 'Search by school, mascot or conference', value: cf.query, 'aria-label': 'Search schools', 'data-autofocus': '' });
      search.addEventListener('input', () => { cf.query = search.value; this.renderList(); });
      this.list = h('ul', { class: 'school-list', 'aria-label': 'Division III programs' });
      const schoolPanel = ui.panel(num('Where you run'), h('div', { class: 'stack' }, squad, search, this.list), { aside: 'Every D3 program' });

      // Who you play: a new runner, or someone on the real roster.
      let realPanel = null;
      if (realList) {
        const options = [{ value: '', title: 'A new runner', note: 'Create your own blue chip, recruit or walk-on, starting as a freshman.' }]
          .concat(realList.map((a, i) => {
            const out = XC.rosters.injuryFor(school.id, cf.squad, a.first, a.last);
            return {
              value: A.fullName(a),
              title: A.fullName(a),
              note: `${A.yearLong(a.year)} · ${a.hometown}`,
              art: ui.portrait(a, 'sm'),
              extra: h('span', { class: 'choice-card__facts' }, `${a.ovr} OVR · #${i + 1} on the team · ${TR.specialty(a).label}${out > 0 ? ` · Injured, ${out >= 6 ? 'out for the first season' : `misses ${out} meet${out === 1 ? '' : 's'}`}` : ''}`)
            };
          }));
        const cards = radioCards('career-real', 'Who you play', options, cf.realName, (v) => { cf.realName = v; XC.audio.nav(); this.redraw(); }, 'choice-cards--roster choice-cards--quiet');
        realPanel = ui.panel(num('Who you play'), h('div', { class: 'stack' },
          h('p', { class: 'muted' }, `${school.short} has its real ${cf.squad === 'W' ? 'women’s' : 'men’s'} roster. Play as one of them, with their ratings, class year and photo, or make your own runner.`),
          cards), { aside: `${realList.length} runners` });
      }

      const number = h('input', { class: 'input input--short', id: 'cs-number', type: 'number', min: '0', max: '99', inputmode: 'numeric', value: cf.number });
      number.addEventListener('input', () => { cf.number = number.value; this.updatePreview(); });
      const major = field('cs-major', 'Major', select('major', 'cs-major', CR.MAJORS.map((m) => [m.id, m.label])), 'Harder majors have harder exams.');
      const who = real
        ? ui.panel(num('About you'), h('div', { class: 'stack' },
          h('p', { class: 'muted' }, `Your name, hometown, class year and ratings come from the ${school.short} roster. The rest is up to you.`),
          h('div', { class: 'career-form-grid' },
            field('cs-nick', 'Nickname (optional)', text('nickname', 'cs-nick', { maxlength: '16', placeholder: 'Flash' })),
            field('cs-number', 'Jersey number', number),
            field('cs-hs', 'High school', text('highSchool', 'cs-hs', { maxlength: '36', placeholder: 'Central High School' })),
            major)))
        : ui.panel(num('Who you are'), h('div', { class: 'career-form-grid' },
          field('cs-first', 'First name', text('first', 'cs-first', { maxlength: '18', autocomplete: 'given-name', required: true })),
          field('cs-last', 'Last name', text('last', 'cs-last', { maxlength: '20', autocomplete: 'family-name', required: true })),
          field('cs-nick', 'Nickname (optional)', text('nickname', 'cs-nick', { maxlength: '16', placeholder: 'Flash' })),
          field('cs-number', 'Jersey number', number),
          field('cs-home', 'Hometown', text('hometown', 'cs-home', { maxlength: '32', placeholder: 'City, ST' })),
          field('cs-hs', 'High school', text('highSchool', 'cs-hs', { maxlength: '36', placeholder: 'Central High School' })),
          major));

      const typePanel = real ? null : ui.panel(num('How you got here'), radioCards('career-type', 'How you got here', Object.entries(CR.TYPES).map(([value, t]) => ({
        value, title: t.label, note: t.note,
        extra: h('span', { class: 'choice-card__facts' }, `Potential ${t.pot} · Coach trust ${t.trust}`)
      })), cf.type, (v) => { cf.type = v; XC.audio.nav(); this.updatePreview(); }, 'choice-cards--three choice-cards--quiet'));

      const focusPanel = real ? null : ui.panel(num('Your track focus'), radioCards('career-focus', 'Your track focus', Object.entries(CR.FOCUS).map(([value, f]) => ({
        value, title: f.label, note: f.note,
        extra: h('span', { class: 'choice-card__facts' }, `Indoor: ${f.events.indoor.map((e) => TR.EVENTS[e].short).join(', ')} · Outdoor: ${f.events.outdoor.map((e) => TR.EVENTS[e].short).join(', ')}`)
      })), cf.focus, (v) => { cf.focus = v; XC.audio.nav(); this.updatePreview(); }, 'choice-cards--five choice-cards--quiet'), { aside: 'Shapes your ratings and default events' });

      this.persNote = h('p', { class: 'field__hint' });
      const persona = ui.panel(num('Race-day you'), h('div', { class: 'career-form-grid' },
        h('div', { class: 'field' },
          h('label', { class: 'field__label', for: 'cs-pers' }, 'Personality'),
          select('personality', 'cs-pers', Object.entries(CR.PERSONALITIES).map(([k, p]) => [k, p.label])),
          this.persNote),
        field('cs-ritual', 'Pre-race ritual', select('ritual', 'cs-ritual', CR.RITUALS.map((r) => [r, r]))),
        field('cs-song', 'Pump-up song', text('song', 'cs-song', { maxlength: '40', placeholder: 'Song and artist' })),
        field('cs-motto', 'Motto', text('motto', 'cs-motto', { maxlength: '48', placeholder: 'Run the mile you’re in' })),
        field('cs-dream', 'Dream goal', text('dream', 'cs-dream', { maxlength: '48', placeholder: 'Win a national title' })),
        h('fieldset', { class: 'segmented' },
          h('legend', null, 'Tutorial'),
          h('div', { class: 'segmented__options' }, [[true, 'Show me how'], [false, 'Skip it']].map(([value, label]) => {
            const input = h('input', { type: 'radio', name: 'career-tutorial', value: String(value), checked: cf.tutorial === value });
            input.addEventListener('change', () => { cf.tutorial = value; XC.audio.nav(); });
            return h('label', { class: 'segmented__option' }, input, h('span', null, label));
          })))));

      this.preview = h('aside', { class: 'preview-card', 'aria-label': 'Signing preview' });
      this.error = h('p', { class: 'form-error', role: 'alert' });

      root.appendChild(h('div', { class: 'setup career-setup' },
        h('form', { class: 'setup__form', novalidate: true, on: { submit: (e) => { e.preventDefault(); this.start(); } } },
          schoolPanel, realPanel, who, typePanel, focusPanel, persona),
        h('div', { class: 'stack' }, this.preview)));
      this.renderList();
      this.redrawNotes();
      this.updatePreview();
    },

    redrawNotes() {
      if (!this.persNote) return;
      const p = CR.PERSONALITIES[cf.personality];
      this.persNote.textContent = cf.realName && p.stats ? `${p.note} Real runners keep their ratings, so for you it’s just flavor.` : p.note;
    },

    renderList() {
      const q = cf.query.trim().toLowerCase();
      let rows = XC.schools.list.filter((s) => XC.schools.offers(s, cf.squad));
      if (q) rows = rows.filter((s) => [s.name, s.short, s.mascot, s.conf].some((v) => v.toLowerCase().includes(q)));
      rows = rows.toSorted((a, b) => a.short.localeCompare(b.short));
      U.clear(this.list);
      if (!rows.length) this.list.appendChild(h('li', { class: 'empty' }, 'No programs match.'));
      rows.forEach((s) => {
        const chip = h('span', { class: 'school-option__chip', 'aria-hidden': 'true' });
        chip.style.setProperty('--chip-a', s.primary);
        chip.style.setProperty('--chip-b', s.accent);
        const realRows = XC.rosters && XC.rosters.forSchool(s.id, cf.squad);
        this.list.appendChild(h('li', null, h('button', {
          type: 'button', class: 'school-option', 'aria-pressed': String(cf.schoolId === s.id), dataset: { id: s.id },
          on: { click: () => this.pick(s.id) }
        }, chip, h('span', null,
          h('span', { class: 'school-option__name' }, s.name),
          h('span', { class: 'school-option__meta' }, h('span', null, s.mascot), h('span', null, s.conf), h('span', null, s.region),
            realRows ? h('span', { class: 'school-option__real' }, 'Real roster') : null)),
        h('span'))));
      });
    },

    pick(id) {
      const hadReal = !!this.realRoster();
      cf.schoolId = id;
      cf.realName = '';
      const s = XC.schools.byId(id);
      ui.setTheme(s.primary, s.accent, s);
      XC.audio.select();
      if (hadReal || this.realRoster()) {
        this.redraw();
        const btn = this.root.querySelector(`.school-option[data-id="${id}"]`);
        if (btn) btn.focus({ preventScroll: true });
        return;
      }
      this.error.textContent = '';
      this.list.querySelectorAll('.school-option').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
      this.updatePreview();
    },

    updatePreview() {
      const p = this.preview;
      if (!p) return;
      U.clear(p);
      const school = cf.schoolId ? XC.schools.byId(cf.schoolId) : null;
      const shown = school || { name: 'Pick a school', short: 'XC', primary: '#2E4A6B', accent: '#E0A526' };
      const real = this.realRunner();
      const first = real ? real.first : cf.first.trim() || 'First';
      const last = real ? real.last : cf.last.trim() || 'Last';
      const name = `${first}${cf.nickname.trim() ? ` “${cf.nickname.trim()}”` : ''} ${last}`;
      p.appendChild(h('div', { class: 'preview-card__band' }, real ? ui.portrait(real, 'lg') : ui.crest(shown)));
      const majorLabel = (CR.MAJORS.find((m) => m.id === cf.major) || {}).label || '';
      const facts = real
        ? [['School', school.name], ['Team', cf.squad === 'W' ? 'Women’s' : 'Men’s'], ['Class', A.yearLong(real.year)], ['Rating', `${real.ovr} OVR`],
          ['Track', TR.specialty(real).label], ['Number', `#${cf.number || '?'}`], ['Major', majorLabel], ['From', real.hometown]]
        : [['School', school ? school.name : 'Not picked'], ['Team', cf.squad === 'W' ? 'Women’s' : 'Men’s'], ['Signed as', CR.TYPES[cf.type].label],
          ['Number', `#${cf.number || '?'}`], ['Track focus', CR.FOCUS[cf.focus].label], ['Major', majorLabel], ['From', cf.hometown || '—']];
      const yearsLeft = real ? 5 - real.year : 4;
      p.appendChild(h('div', { class: 'preview-card__body on-dark' },
        h('p', { class: 'preview-card__school' }, name),
        h('dl', { class: 'preview-card__facts' }, facts.flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)])),
        h('p', { class: 'muted' }, real
          ? `You’ll play ${yearsLeft === 1 ? 'one season' : `${yearsLeft} seasons`}, through senior year. Their photo stays; everything but ratings can be changed later.`
          : 'Next you’ll pick your look. Everything but your ratings can be changed later.'),
        this.error,
        h('div', { class: 'actions' }, ui.button(real ? `Play as ${real.first}` : school ? `Sign with ${school.short}` : 'Sign', () => this.start(), { variant: 'primary', size: 'big', key: 'Enter' }))));
    },

    async start() {
      const real = this.realRunner();
      const first = cf.first.trim();
      const last = cf.last.trim();
      const school = cf.schoolId ? XC.schools.byId(cf.schoolId) : null;
      if (!school) {
        this.error.textContent = 'Pick a school to run for.';
        XC.audio.error();
        return;
      }
      if (!real && (!first || !last)) {
        this.error.textContent = 'Enter your first and last name.';
        XC.audio.error();
        const el = document.getElementById(first ? 'cs-last' : 'cs-first');
        if (el) el.focus();
        return;
      }
      const old = XC.storage.loadCareer();
      if (old && !old.career.done) {
        const ok = await ui.confirm(`Start a new career? This replaces ${old.career && CR.you(old) ? A.fullName(CR.you(old)) : 'your runner'}’s career at ${old.school.short}.`, 'Start over');
        if (!ok) return;
      }
      const state = CR.newCareer({
        first, last, nickname: cf.nickname, squad: cf.squad, school, type: cf.type, focus: cf.focus,
        hometown: cf.hometown.trim(), highSchool: cf.highSchool, major: cf.major, number: cf.number === '' ? undefined : Number(cf.number),
        personality: cf.personality, ritual: cf.ritual, song: cf.song, motto: cf.motto, dream: cf.dream, tutorial: cf.tutorial,
        realName: real ? A.fullName(real) : ''
      });
      XC.state = state;
      XC.activeSquad = state.career.sq;
      XC.save();
      XC.audio.fanfare();
      // Real runners keep their photo, so there's no look to pick.
      if (state.career.real) XC.go('career');
      else XC.go('look', { id: state.career.id, backScreen: 'career' });
    },

    legend() {
      return [{ key: 'Esc', label: 'Title', action: () => XC.go('title') }];
    },
    back() {
      XC.go('title');
    }
  };

  /* ======================= Hub ======================= */

  // What to do next, by phase.
  function nextUp(state) {
    const c = state.career;
    const a = CR.you(state);
    const year = S.yearOf(state.season);
    if (c.done) return { kicker: 'Graduated', headline: 'Your career is complete', facts: [c.final ? c.final.title : ''], action: 'See your legacy', go: () => XC.go('finale') };
    switch (state.phase) {
      case 'preseason': {
        const st = CR.standing(state);
        return {
          kicker: `${year} preseason · ${A.yearLong(a.year)}`,
          headline: 'Report to preseason camp',
          facts: [`#${st.rank} of ${st.n} on the depth chart`, `${CR.coachName(state)} recruits this year’s class when camp opens`],
          action: 'Start the season',
          go: () => { CR.startSeason(state); XC.save(); XC.audio.fanfare(); ui.toast('The season is underway. Check your phone.'); XC.refresh(); }
        };
      }
      case 'season':
      case 'indoor':
      case 'outdoor': {
        const meet = T.meetNow(state);
        const weeks = T.blockWeeks(state);
        if (T.pending(state)) {
          const w = CR.plannedWorkout(state);
          return {
            kicker: `${weeks} week${weeks === 1 ? '' : 's'} to the ${meet.name}`,
            headline: 'Workout day',
            facts: [a.injury > 0 ? 'Rehab and cross-training' : c.block && c.block.rest ? 'Coach has you resting' : w ? T.title(w) : 'Easy running', CR.unread(state) ? `${CR.unread(state)} unread text${CR.unread(state) > 1 ? 's' : ''}` : 'Phone’s quiet'],
            action: 'Go to practice',
            go: () => XC.go('careerworkout')
          };
        }
        const status = meet.sport === 'track' ? CR.trackStatus(state) : CR.xcStatus(state);
        return {
          kicker: `${meet.date} · ${meet.sport === 'track' ? TR.SEASONS[meet.season].label : 'Cross country'}`,
          headline: meet.name,
          facts: [status.text || '', meet.course ? `${meet.course.name}` : `Host: ${meet.host.short}`],
          action: 'Race day',
          go: () => XC.go('careerrace')
        };
      }
      case 'recap':
        return { kicker: `${year} cross country`, headline: 'Cross country is over', facts: ['Indoor track is next'], action: 'Start indoor track', go: () => { CR.startTrack(state); XC.save(); XC.refresh(); } };
      case 'trackrecap':
        if (CR.atSummer(state)) {
          return { kicker: 'Outdoor track is over', headline: a.year >= 4 ? 'Senior send-off' : 'Summer break', facts: [a.year >= 4 ? 'Your last race is run' : 'Pick how you spend the summer'], action: a.year >= 4 ? 'Graduate' : 'Plan your summer', go: () => XC.go('summer') };
        }
        return { kicker: 'Indoor track is over', headline: 'Outdoor season', facts: ['Spring break, then outdoors'], action: 'Start outdoor track', go: () => { CR.startOutdoor(state); XC.save(); XC.refresh(); } };
      default:
        return { kicker: 'Offseason', headline: 'New year', facts: [], action: 'Continue', go: () => { S.startNewSeason(state); XC.save(); XC.refresh(); } };
    }
  }

  function goalPanel(state) {
    const gp = CR.goalPhase(state);
    const c = state.career;
    const cur = CR.currentGoal(state);
    if (cur) {
      return h('div', { class: 'career-goal' },
        h('p', { class: 'career-goal__kicker' }, 'Season goal'),
        h('p', { class: 'career-goal__text' }, cur.label),
        h('p', { class: 'career-goal__status' }, cur.status === 'open' ? 'In progress' : cur.status === 'done' ? 'Done ✓' : 'Missed'));
    }
    const opts = CR.goalOptions(state);
    if (!gp || !opts.length || c.done || (gp === 'xc' && state.phase === 'season' && state.meetIndex > 0) || (gp !== 'xc' && state.meetIndex > 1)) {
      const last = c.goalHistory[c.goalHistory.length - 1];
      return last ? h('div', { class: 'career-goal' },
        h('p', { class: 'career-goal__kicker' }, 'Last goal'),
        h('p', { class: 'career-goal__text' }, last.label),
        h('p', { class: 'career-goal__status' }, last.status === 'done' ? 'Done ✓' : 'Missed')) : null;
    }
    return h('div', { class: 'career-goal career-goal--pick' },
      h('p', { class: 'career-goal__kicker' }, `Pick a ${gp === 'xc' ? 'cross country' : gp} goal`),
      h('div', { class: 'career-goal__chips', role: 'group', 'aria-label': 'Season goals' }, opts.map((g, i) => h('button', {
        type: 'button', class: 'reply-chip', 'data-nav': '', id: `goal-${g.id}`,
        on: { click: () => { CR.setGoal(state, g.id); XC.save(); XC.audio.select(); XC.refresh(); } }
      }, `${['Reach', 'Stretch', 'Moonshot'][i] || ''}: ${g.label}`))));
  }

  XC.screens.career = {
    title: 'Your career',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      CR.ensureBlock(state);
      XC.save();
      const c = state.career;
      const a = CR.you(state);
      if (!a && !c.done) return XC.go('title');
      if (c.done && !a) return XC.go('finale');
      ui.renderTicker();
      const next = nextUp(state);
      this.next = next;
      const unread = CR.unread(state);

      const nextCard = h('section', { class: 'career-next on-dark', 'aria-label': 'Next up' },
        h('p', { class: 'hub-next__kicker' }, next.kicker),
        h('h2', { class: 'hub-next__headline' }, next.headline),
        h('ul', { class: 'hub-next__facts' }, next.facts.filter(Boolean).map((f) => h('li', null, f))),
        goalPanel(state),
        h('div', { class: 'actions' }, ui.button(next.action, () => { XC.audio.select(); next.go(); }, { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '', id: 'career-next' } })));

      const tile = (id, title, note, go, key, badge) => h('button', { type: 'button', class: `career-tile career-tile--${id}`, 'data-nav': '', on: { click: go } },
        h('span', { class: 'career-tile__title' }, title, badge ? h('span', { class: 'career-tile__badge' }, badge) : null),
        h('span', { class: 'career-tile__note' }, note),
        key ? h('span', { class: 'keycap', 'aria-hidden': 'true' }, key) : null);

      const st = CR.standing(state);
      const rival = CR.teammate(state, c.rivalId);
      const menu = h('nav', { class: 'career-menu', 'aria-label': 'Career menu' },
        tile('phone', 'Phone', unread ? `${unread} unread · text ${CR.coachName(state)}` : `Teammates and ${CR.coachName(state)}`, () => XC.go('phone'), 'P', unread ? String(unread) : null),
        tile('team', 'Team & rival', rival ? `Rival: ${A.fullName(rival)} (${c.h2h.w}–${c.h2h.l})` : `#${st.rank} of ${st.n} on the depth chart`, () => XC.go('careerteam'), 'T'),
        tile('profile', 'Profile & events', `${TR.eventsOf(a, 'indoor').concat(TR.eventsOf(a, 'outdoor')).map((e) => TR.EVENTS[e].short).filter((v, i, arr) => arr.indexOf(v) === i).join(', ') || 'Pick your events'}`, () => XC.go('careerprofile'), 'I'),
        // Real runners keep their roster photo, so there's no look to edit.
        a.real ? null : tile('look', 'Your look', 'Hair, face, kit', () => XC.go('look', { id: a.id, backScreen: 'career' }), 'L'),
        tile('schedule', 'Schedule', 'Cross country and track', () => XC.go('schedule'), 'S'),
        tile('settings', 'Settings', 'Sound, theme, tutorial', () => XC.go('settings'), null));

      root.appendChild(h('div', { class: 'career-hub' },
        h('div', { class: 'career-hub__id' }, idCard(state)),
        h('div', { class: 'career-hub__main stack' }, nextCard, numbers(state), menu),
        h('div', { class: 'career-hub__side stack' },
          ui.panel('Your story', logList(c.log.slice(0, 8)), { aside: S.yearOf(state.season) + ' season' }))));
    },

    legend() {
      return [
        { key: 'Enter', label: this.next ? this.next.action : 'Continue', action: () => this.next && this.next.go() },
        { key: 'P', label: 'Phone', action: () => XC.go('phone') },
        { key: 'T', label: 'Team', action: () => XC.go('careerteam') },
        { key: 'I', label: 'Profile', action: () => XC.go('careerprofile') },
        { key: 'Esc', label: 'Title', action: () => XC.go('title') }
      ];
    },

    onKey(e) {
      const k = e.key.toLowerCase();
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { if (this.next) this.next.go(); return true; }
      if (k === 'p') { XC.go('phone'); return true; }
      if (k === 't') { XC.go('careerteam'); return true; }
      if (k === 'i') { XC.go('careerprofile'); return true; }
      if (k === 's') { XC.go('schedule'); return true; }
      if (k === 'l' && CR.you(XC.state) && !CR.you(XC.state).real) { XC.go('look', { id: XC.state.career.id, backScreen: 'career' }); return true; }
      return false;
    },

    back() {
      XC.go('title');
    }
  };

  /* ======================= Phone ======================= */

  const SENDER_ICON = { family: '❤️', press: '🎤', body: '🦵' };

  XC.screens.phone = {
    title: 'Phone',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      CR.ensureBlock(state);
      this.root = root;
      this.draw();
    },

    draw(focusId) {
      const state = XC.state;
      const c = state.career;
      U.clear(this.root);
      const items = c.phone.slice(0, 14);
      const unread = CR.unread(state);
      const threads = items.length
        ? h('ol', { class: 'phone__threads' }, items.map((it) => this.thread(it)))
        : h('p', { class: 'phone__empty' }, T.inSeason(state) ? 'No texts this week.' : 'Your teammates text during the season.');
      const phone = h('section', { class: 'phone', 'aria-label': 'Your texts' },
        h('header', { class: 'phone__bar' },
          h('span', { class: 'phone__title' }, 'Messages'),
          h('span', { class: 'phone__count' }, unread ? `${unread} to answer` : 'All caught up')),
        threads);

      // Coach conversation.
      const convo = h('ol', { class: 'coach-convo', 'aria-label': `Messages with ${CR.coachName(state)}` },
        c.coachThread.slice(-10).map((m) => h('li', { class: `bubble ${m.me ? 'bubble--out' : 'bubble--in'}` }, m.text)));
      const asks = CR.asks(state);
      const reasons = new Set(asks.filter((x) => x.why && x.why !== 'Already asked this week.').map((x) => x.why));
      const chips = h('div', { class: 'thread__replies', role: 'group', 'aria-label': 'Text the coach' }, asks.map((x) => h('button', {
        type: 'button', class: 'reply-chip', id: `ask-${x.id}`, disabled: !!x.why, title: x.why || null, 'data-nav': '',
        on: { click: () => this.ask(x.id) }
      }, x.text)));
      const coachPanel = h('section', { class: 'phone phone--coach', 'aria-label': `Text ${CR.coachName(state)}` },
        h('header', { class: 'phone__bar' },
          h('span', { class: 'phone__title' }, CR.coachName(state)),
          h('span', { class: 'phone__count' }, CR.COACH_STYLES[c.coach.style].label)),
        h('div', { class: 'coach-convo__wrap' }, convo),
        h('div', { class: 'coach-convo__ask' },
          h('p', { class: 'thread__note' }, `Two texts a week. ${CR.COACH_STYLES[c.coach.style].note}`),
          chips,
          reasons.size ? h('p', { class: 'thread__note' }, Array.from(reasons)[0]) : null));

      this.root.appendChild(h('div', { class: 'texts career-phone' }, phone, h('div', { class: 'stack' }, coachPanel,
        h('div', { class: 'actions' },
          T.pending(state) ? ui.button('Go to practice', () => XC.go('careerworkout'), { variant: 'primary', attrs: btnNav }) : null,
          ui.button('Back', () => XC.go('career'), { variant: 'ghost', attrs: btnNav })))));
      const convoWrap = this.root.querySelector('.coach-convo__wrap');
      if (convoWrap) convoWrap.scrollTop = convoWrap.scrollHeight;
      const el = focusId && document.getElementById(focusId);
      if (el) el.focus({ preventScroll: true });
    },

    thread(it) {
      const state = XC.state;
      const mate = it.sender.kind === 'mate' ? CR.teammate(state, it.sender.id) : null;
      const avatar = mate ? ui.portrait(mate, 'sm') : h('span', { class: 'thread__emoji', 'aria-hidden': 'true' }, SENDER_ICON[it.sender.kind] || '💬');
      const meta = mate ? `${CR.relationOf(state, mate.id)} · ${A.yearShort(mate.year)} · ${mate.ovr} OVR` : it.sender.kind === 'body' ? 'How you feel' : it.sender.kind === 'family' ? 'Home' : '';
      const kids = [
        h('header', { class: 'thread__head' },
          h('span', { class: 'thread__avatar' }, avatar),
          h('span', { class: 'thread__who' },
            h('span', { class: 'thread__name' }, CR.senderName(state, it)),
            h('span', { class: 'thread__meta' }, meta))),
        h('p', { class: `bubble bubble--in${it.sender.kind === 'body' ? ' bubble--body' : ''}` }, CR.messageOf(it))
      ];
      if (it.replied !== null) {
        kids.push(h('p', { class: 'bubble bubble--out' }, CR.choiceText(it, it.replied)));
        if (it.note) kids.push(h('p', { class: 'thread__note' }, it.note));
      } else if (it.expired) {
        kids.push(h('p', { class: 'thread__note thread__note--bad' }, 'No reply.'));
      } else {
        kids.push(h('div', { class: 'thread__replies', role: 'group', 'aria-label': `Reply to ${CR.senderName(state, it)}` },
          CR.TEMPLATES[it.tpl].choices.map((ch, i) => h('button', {
            type: 'button', class: 'reply-chip', id: `reply-${it.id}-${i}`, 'data-nav': '', on: { click: () => this.reply(it.id, i) }
          }, ch.text))));
      }
      return h('li', { class: `thread${it.replied === null && !it.expired ? ' thread--unread' : ''}`, id: `thread-${it.id}` }, kids);
    },

    reply(id, i) {
      const state = XC.state;
      const note = CR.reply(state, id, i);
      if (note === null) return;
      XC.audio.select();
      XC.save();
      ui.renderStatus();
      const next = state.career.phone.find((x) => x.replied === null && !x.expired && !x.info);
      this.draw(next ? `reply-${next.id}-0` : null);
      ui.renderLegend(this.legend());
    },

    ask(id) {
      const reply = CR.askCoach(XC.state, id);
      if (reply === null) return;
      XC.audio.select();
      XC.save();
      ui.renderStatus();
      this.draw();
    },

    legend() {
      return [
        { key: 'Enter', label: 'Select focused', keyboardOnly: true, action: () => document.activeElement && document.activeElement.click() },
        { key: 'Esc', label: 'Back', action: () => XC.go('career') }
      ];
    },
    back() {
      XC.go('career');
    }
  };

  /* ======================= Workout day ======================= */

  XC.screens.careerworkout = {
    title: 'Workout day',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      CR.ensureBlock(state);
      this.root = root;
      const c = state.career;
      if (!T.pending(state) && !(c.block && c.block.report)) return XC.go('career');
      if (!this.effort || this.blockKey !== c.block.key) this.effort = c.block.rest ? 'skip' : 'plan';
      this.blockKey = c.block.key;
      this.draw();
    },

    draw(focusId) {
      const state = XC.state;
      const c = state.career;
      const a = CR.you(state);
      const b = c.block;
      U.clear(this.root);
      if (!T.pending(state)) {
        this.drawReport();
        return;
      }
      const meet = T.meetNow(state);
      const planned = CR.plannedWorkout(state);
      const flags = [];
      if (b.rest) flags.push('Coach has you resting this week. Easy runs only.');
      if (b.easy) flags.push('Coach lightened your session.');
      if (b.push) flags.push('Coach added reps for you.');
      if (b.niggle) flags.push(`Your ${b.niggle.part} still doesn’t feel right. Training on it is a gamble.`);

      const coachPlan = ui.panel(`${CR.coachName(state)}’s plan`, h('div', { class: 'stack' },
        a.injury > 0
          ? h('p', null, `You’re ${a.illness ? 'sick' : 'hurt'}: ${ui.injuryText(state, a)}. Rehab and cross-training today.`)
          : planned ? h('div', null, h('p', { class: 'career-workout__title' }, T.title(planned)), h('p', null, T.describe(planned)), h('p', { class: 'muted' }, T.TYPES[planned.type].note))
            : h('p', null, 'Easy recovery run for you.'),
        flags.length ? h('ul', { class: 'notes' }, flags.map((f) => h('li', { class: 'note--bad' }, f))) : null,
        h('p', { class: 'muted' }, T.blockAdvice(state))), { aside: `${T.blockWeeks(state)} wk to the ${meet.name}` });

      let options;
      if (a.injury > 0) {
        options = h('p', { class: 'muted' }, 'Nothing to choose today. Get healthy.');
      } else {
        const keys = b.rest || !planned ? ['skip'] : Object.keys(CR.EFFORTS);
        options = radioCards('effort', 'How you run it', keys.map((k) => {
          const p = CR.workoutPreview(state, k);
          const w = CR.workoutFor(state, k).workout;
          const facts = [
            w && k !== 'plan' ? T.describe(w) : null,
            p.zone ? `${p.zone.label}${p.dnf ? ', won’t finish' : ''} (dose ${pct(p.x)})` : 'Easy day',
            `Race-day fatigue ${Math.round(p.race)}`,
            `Injury risk ${pct(p.risk)}`
          ].filter(Boolean).join(' · ');
          return { value: k, title: b.rest && k === 'skip' ? 'Easy run (coach’s orders)' : CR.EFFORTS[k].label, note: CR.EFFORTS[k].note, extra: h('span', { class: `choice-card__facts${p.dnf ? ' is-bad' : ''}` }, facts) };
        }), this.effort, (v) => { this.effort = v; XC.audio.nav(); });
      }

      // Weekly miles.
      const auto = T.isAutoMileage(a);
      const M = T.MILEAGE;
      const miles = T.milesFor(state, a);
      const out = h('output', { class: 'career-miles__value', for: 'career-miles' }, `${miles} mi/week`);
      const range = h('input', { type: 'range', id: 'career-miles', class: 'career-miles__range', min: '0', max: String(M.max), step: String(M.step), value: String(miles), disabled: auto, 'aria-valuetext': `${miles} miles a week` });
      range.addEventListener('input', () => {
        out.textContent = `${range.value} mi/week`;
        range.setAttribute('aria-valuetext', `${range.value} miles a week`);
      });
      range.addEventListener('change', () => { CR.setMiles(state, Number(range.value)); XC.save(); this.draw('career-miles'); });
      const autoBox = h('input', { type: 'checkbox', id: 'career-miles-auto', checked: auto });
      autoBox.addEventListener('change', () => { CR.setMiles(state, autoBox.checked ? null : T.milesFor(state, a)); XC.save(); XC.audio.nav(); this.draw('career-miles-auto'); });
      const milesPanel = ui.panel('Weekly miles', h('div', { class: 'stack career-miles' },
        h('label', { class: 'career-miles__auto' }, autoBox, h('span', null, `Let ${CR.coachName(state)} set my miles`)),
        h('div', { class: 'career-miles__row' }, h('label', { for: 'career-miles', class: 'field__label' }, 'Miles a week'), range, out),
        h('p', { class: 'muted' }, `You’re used to about ${Math.round(T.baseOf(a))} miles a week, and can handle about ${Math.round(T.trainedCapacity(a))}. More miles build endurance but recover slower; a big jump risks overuse injuries.`)));

      this.root.appendChild(h('div', { class: 'career-workout' },
        h('div', { class: 'stack' }, coachPlan, milesPanel),
        h('div', { class: 'stack' }, ui.panel('Your call', options),
          h('div', { class: 'actions actions--end' },
            ui.button('Back', () => XC.go('career'), { variant: 'ghost', attrs: btnNav }),
            ui.button('Run workout day', () => this.run(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '', id: 'career-run' } })))));
      const el = focusId && document.getElementById(focusId);
      if (el) el.focus({ preventScroll: true });
    },

    run() {
      const state = XC.state;
      if (!T.pending(state)) return;
      CR.runWorkout(state, this.effort);
      XC.save();
      XC.audio.select();
      this.draw();
      ui.renderLegend(this.legend());
    },

    drawReport() {
      const state = XC.state;
      const rep = state.career.block.report;
      const row = rep && rep.row;
      const notes = [];
      if (row) {
        notes.push(['', row.desc || 'Easy run']);
        if (row.zone) notes.push(['', `Dose: ${T.zone(row.x).label} (${pct(row.x)}). ${row.note || ''}`]);
        else if (row.note) notes.push(['', row.note]);
        if (row.gains && row.gains.length) notes.push(['good', `Ratings up: ${row.gains.concat(row.baseGains || []).join(', ')}.`]);
        else if (row.baseGains && row.baseGains.length) notes.push(['good', `Mileage paid off: ${row.baseGains.join(', ')} up.`]);
        notes.push(['', `${row.miles} miles a week this block. Fatigue now ${Math.round(row.after)}; form ${U.signed(row.form, 1)}.`]);
        if (row.injury) notes.push(['bad', `Injury: ${row.injury.what}, about ${row.injury.out} weeks.`]);
      }
      if (rep && rep.dt) notes.push([rep.dt > 0 ? 'good' : 'bad', `Coach trust ${rep.dt > 0 ? '+' : ''}${rep.dt}.`]);
      const team = state.training.report && state.training.report.squads[state.career.sq];
      const mates = team ? team.filter((r) => r.id !== state.career.id && (r.injury || r.dnf || (r.gains && r.gains.length))).slice(0, 5) : [];
      this.root.appendChild(h('div', { class: 'career-workout' },
        ui.panel('How it went', h('ul', { class: 'notes' }, notes.map(([k, t]) => h('li', { class: k ? `note--${k}` : '' }, t)))),
        ui.panel('Around the team', mates.length
          ? h('ul', { class: 'notes' }, mates.map((r) => h('li', { class: r.injury || r.dnf ? 'note--bad' : 'note--good' },
            `${r.name}: ${r.injury ? `hurt (${r.injury.what})` : r.dnf ? 'couldn’t finish' : `${r.gains.join(', ')} up`}`)))
          : h('p', { class: 'muted' }, 'Quiet day at practice.')),
        h('div', { class: 'actions actions--end' },
          ui.button('Back to your hub', () => XC.go('career'), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } }))));
    },

    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) {
        if (T.pending(XC.state)) this.run(); else XC.go('career');
        return true;
      }
      return false;
    },
    legend() {
      return T.pending(XC.state)
        ? [{ key: 'Enter', label: 'Run workout day', action: () => this.run() }, { key: 'Esc', label: 'Back', action: () => XC.go('career') }]
        : [{ key: 'Enter', label: 'Continue', action: () => XC.go('career') }];
    },
    back() {
      XC.go('career');
    }
  };

  /* ======================= Race day ======================= */

  XC.screens.careerrace = {
    title: 'Race day',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      CR.ensureBlock(state);
      const meet = T.meetNow(state);
      if (!meet || meet.done) return XC.go('career');
      this.root = root;
      this.meet = meet;
      this.draw();
      if (meet.sport !== 'track' && !meet.weather) this.loadWeather(meet);
    },

    // Live race-day weather from Open-Meteo (simulated if it can't be reached).
    async loadWeather(meet) {
      const w = await XC.api.fetchWeather(meet.host.lat, meet.host.lon, meet.month, meet.id);
      if (!XC.state || meet.weather || meet.done) return;
      meet.weather = w;
      XC.save();
      if (XC.currentScreen() === 'careerrace' && this.meet === meet && this.weatherBody) ui.drawWeather(this.weatherBody, meet);
    },

    draw() {
      const state = XC.state;
      const meet = this.meet;
      U.clear(this.root);
      this.weatherBody = null;
      const pending = T.pending(state);
      const hero = h('section', { class: 'meet-hero on-dark' },
        h('p', { class: 'meet-hero__type' }, meet.sport === 'track' ? `${TR.SEASONS[meet.season].label} · ${TR.MEET_TYPES[meet.type] || ''}` : S.MEET_TYPES[meet.type]),
        h('h2', { class: 'meet-hero__name' }, meet.name),
        h('p', { class: 'meet-hero__facts' }, [meet.date, `Host: ${meet.host.short}`, meet.course ? meet.course.name : null].filter(Boolean).join(' · ')));
      const body = meet.sport === 'track' ? this.trackBody(state, meet) : this.xcBody(state, meet);
      this.root.appendChild(h('div', { class: 'career-race' }, hero, body,
        h('div', { class: 'actions actions--end' },
          ui.button('Back', () => XC.go('career'), { variant: 'ghost', attrs: btnNav }),
          pending
            ? ui.button('Workout day first', () => XC.go('careerworkout'), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } })
            : ui.button('Go to the start line', () => this.start(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '', id: 'career-go' } }))));
    },

    xcBody(state, meet) {
      const c = state.career;
      this.weatherBody = h('div', { class: 'stack', 'aria-live': 'polite' });
      ui.drawWeather(this.weatherBody, meet);
      const a = CR.you(state);
      const status = CR.xcStatus(state);
      const st = CR.standing(state);
      const layout = XC.course.layoutFor(meet.course);
      const plan = CR.planOf(state);
      const squad = state.squads[c.sq];
      const racing = status.kind === 'varsity' || status.kind === 'jv';
      const tip = c.block && c.block.asked.advice ? CR.bestPlan(state) : null;
      const plans = racing ? radioCards('career-plan', 'Your race plan', Object.entries(R.PLANS).filter(([k]) => k !== 'pack').map(([k, p]) => ({
        value: k,
        title: k === 'team' ? `Team plan (${R.PLANS[squad.strategy] ? R.PLANS[squad.strategy].label.toLowerCase() : 'even pace'})` : p.label,
        note: p.note,
        extra: tip && tip.plan === k ? h('span', { class: 'choice-card__facts' }, 'Coach’s pick for you') : null
      })), plan, (v) => { CR.setPlan(state, v); XC.save(); XC.audio.nav(); }) : h('p', { class: 'muted' }, 'You’re not racing this one. You’ll be cheering at the 2K mark.');

      const lineup = st.lineup.slice(0, 7);
      const team = h('ol', { class: 'career-lineup' }, lineup.map((x) => h('li', { class: x.you ? 'is-you' : '' },
        h('span', null, A.fullName(x)), h('span', { class: 'muted' }, `${x.ovr} OVR`))));
      const rival = CR.teammate(state, c.rivalId);
      return h('div', { class: 'career-race__grid' },
        h('div', { class: 'stack' },
          ui.panel('Your race', h('div', { class: 'stack' },
            h('p', { class: `career-status career-status--${status.kind}` }, status.text),
            a.injury > 0 && status.kind === 'injured' ? h('p', { class: 'muted' }, ui.injuryText(state, a)) : null,
            h('p', { class: 'muted' }, `Fatigue ${Math.round(a.fatigue || 0)} · Form ${U.signed(a.form || 0, 1)} · Ritual: ${c.profile.ritual.toLowerCase()}`),
            rival && racing ? h('p', { class: 'muted' }, `${A.fullName(rival)} (rival, ${rival.ovr} OVR) ${st.lineup.includes(rival) === (status.kind === 'varsity') ? 'is in your race' : 'is in the other race'}. Head to head: ${c.h2h.w}–${c.h2h.l}.`) : null)),
          ui.panel('Course', h('div', { class: 'stack' }, ui.courseMap(meet.course, [c.sq]),
            h('p', { class: 'muted' }, `${R.COURSES[meet.course.type].label}. ${R.DIST[c.sq].label}, ${U.round(layout.climbPerKm, 1)} m of climbing per km. ${R.COURSES[meet.course.type].note}`))),
          ui.panel('Weather', this.weatherBody, { aside: meet.host.short })),
        h('div', { class: 'stack' },
          ui.panel('Plan', plans, { aside: tip ? `Coach: ${R.PLANS[tip.plan].label}` : 'Ask the coach on your phone' }),
          ui.panel('Top seven', team, { aside: S.hasJV(meet) ? 'Everyone else runs JV' : 'Championship lineup' })));
    },

    trackBody(state, meet) {
      const a = CR.you(state);
      const status = CR.trackStatus(state);
      const resting = TR.isResting(state, a);
      const evRows = meet.events.map((ev) => {
        const mine = status.entries.includes(ev);
        const cut = TR.cut(state, state.career.sq, ev);
        return h('tr', { class: mine ? 'is-you' : '' },
          h('td', { class: 'cell-left' }, TR.EVENTS[ev].label),
          h('td', null, mine ? 'You' : (status.leftOut || []).includes(ev) ? 'Left out (3 per team)' : ''),
          h('td', null, TR.pr(a, ev) ? TR.fmt(TR.pr(a, ev)) : '—'),
          h('td', null, cut ? TR.fmt(cut) : '—'));
      });
      return h('div', { class: 'career-race__grid' },
        ui.panel('Your meet', h('div', { class: 'stack' },
          h('p', { class: `career-status${status.entries.length ? ' career-status--varsity' : ''}` }, status.text),
          h('p', { class: 'muted' }, `Your ${TR.SEASONS[meet.season].short.toLowerCase()} events: ${TR.eventsOf(a, meet.season).map((e) => TR.EVENTS[e].label).join(' and ') || 'none'}. Two races in one meet costs a little in the second.`),
          h('div', { class: 'actions' },
            meet.type !== 'national' && a.injury <= 0 ? ui.button(resting ? 'Race after all' : 'Ask to rest this meet', () => { CR.toggleRest(state); XC.save(); XC.audio.nav(); this.draw(); }, { variant: 'ghost', size: 'small', attrs: btnNav }) : null,
            ui.button('Change events', () => XC.go('careerprofile'), { variant: 'ghost', size: 'small', attrs: btnNav })))),
        ui.panel('Events', h('div', { class: 'table-wrap' }, h('table', { class: 'grid' },
          h('thead', null, h('tr', null, ['Event', 'Entry', 'Your PR', 'NCAA cut'].map((x, i) => h('th', { scope: 'col', class: i === 0 ? 'cell-left' : '' }, x)))),
          h('tbody', null, evRows)))));
    },

    start() {
      const state = XC.state;
      const meet = this.meet;
      if (!meet || meet.done || T.pending(state)) return;
      const index = meet.index;
      if (meet.sport === 'track') {
        const races = CR.runTrack(state);
        XC.save();
        const youIn = (r) => r.sim.all.some((e) => e.runner && e.runner.you);
        const mine = races.filter(youIn);
        const shown = mine.length ? mine : races.filter((r) => r.sim.all.some((e) => e.isUser)).slice(0, 2);
        XC.live.track = { meetIndex: index, season: meet.season, races: shown.length ? shown : races.slice(0, 1), meetName: meet.name };
        XC.go('trackrace', { i: 0 });
        return;
      }
      const races = CR.runXC(state);
      XC.save();
      XC.live.races = races;
      XC.live.meetIndex = index;
      XC.go('race', { i: 0 });
    },

    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) {
        if (T.pending(XC.state)) XC.go('careerworkout'); else this.start();
        return true;
      }
      return false;
    },
    legend() {
      return [{ key: 'Enter', label: 'Race', action: () => this.start() }, { key: 'Esc', label: 'Back', action: () => XC.go('career') }];
    },
    back() {
      XC.go('career');
    }
  };

  /* ======================= Team & rival ======================= */

  XC.screens.careerteam = {
    title: 'Team & rival',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      const c = state.career;
      const roster = CR.roster(state);
      const lineupIds = new Set(CR.standing(state).lineup.slice(0, 7).map((a) => a.id));
      const rows = roster.map((a, i) => h('tr', { class: a.you ? 'is-you' : '' },
        h('td', null, String(i + 1)),
        h('td', { class: 'cell-name' }, h('span', { class: 'career-name-cell' }, ui.portrait(a, 'sm'), h('span', null, A.fullName(a)))),
        h('td', null, A.yearShort(a.year)),
        h('td', null, String(a.ovr)),
        h('td', { class: 'cell-left' }, TR.specialty(a).label),
        h('td', { class: 'cell-left cell-notes' }, [
          a.you ? 'You' : null, a.id === c.rivalId ? 'Rival' : null, a.id === c.roommateId ? 'Roommate' : null, a.id === c.partnerId ? 'Training partner' : null,
          a.injury > 0 ? A.outWord(a) : a.benched ? 'Ineligible' : lineupIds.has(a.id) ? 'Top seven' : null].filter(Boolean).join(' · '))));
      const table = h('div', { class: 'table-wrap' }, h('table', { class: 'grid grid--dense' },
        h('caption', { class: 'visually-hidden' }, 'Depth chart'),
        h('thead', null, h('tr', null, ['#', 'Runner', 'Yr', 'OVR', 'Track', 'Notes'].map((x, i) => h('th', { scope: 'col', class: i === 1 ? 'cell-name' : i >= 4 ? 'cell-left' : '' }, x)))),
        h('tbody', null, rows)));

      const rival = CR.teammate(state, c.rivalId);
      const you = CR.you(state);
      const rivalCard = rival ? h('div', { class: 'career-rival' },
        h('div', { class: 'career-rival__side' }, ui.portrait(you, 'lg'), h('p', null, 'You'), h('p', { class: 'career-rival__ovr' }, String(you.ovr))),
        h('div', { class: 'career-rival__score' }, h('p', { class: 'career-rival__num' }, `${c.h2h.w}–${c.h2h.l}`), h('p', { class: 'muted' }, 'Head to head')),
        h('div', { class: 'career-rival__side' }, ui.portrait(rival, 'lg'), h('p', null, A.fullName(rival)), h('p', { class: 'career-rival__ovr' }, String(rival.ovr)))) : h('p', { class: 'muted' }, 'No rival yet.');

      const k = you.career;
      const trackStats = k.track || {};
      const stats = h('dl', { class: 'info-list' },
        h('dt', null, 'XC races'), h('dd', null, String(k.races)),
        h('dt', null, 'XC wins / top 10'), h('dd', null, `${k.wins} / ${k.top10}`),
        h('dt', null, 'XC All-American'), h('dd', null, String(k.aa)),
        h('dt', null, 'Best XC finish'), h('dd', null, k.best ? U.ordinal(k.best) : '—'),
        h('dt', null, 'Track races'), h('dd', null, String(trackStats.races || 0)),
        h('dt', null, 'Track wins'), h('dd', null, String(trackStats.wins || 0)),
        ...Object.keys(TR.EVENTS).filter((ev) => you.tpr && you.tpr[ev]).flatMap((ev) => [
          h('dt', null, `${TR.SEASONS[TR.EVENTS[ev].season].short} ${TR.EVENTS[ev].label}`), h('dd', null, TR.fmt(you.tpr[ev]))]));

      root.appendChild(h('div', { class: 'career-team' },
        h('div', { class: 'stack' },
          ui.panel('Rivalry', rivalCard, { aside: 'Races where you both ran' }),
          ui.panel('Your numbers', stats),
          ui.panel('Honors', c.awards.length ? h('ul', { class: 'notes' }, c.awards.map((x) => h('li', { class: 'note--good' }, x.text))) : h('p', { class: 'muted' }, 'None yet. Go get some.'))),
        h('div', { class: 'stack' },
          ui.panel(`${state.school.short} ${S.squadLabel(c.sq).toLowerCase()} depth chart`, table, { aside: `${CR.coachName(state)} sets it` }),
          ui.panel('Your story', logList(c.log.slice(0, 40))))));
    },
    legend() {
      return [{ key: 'Esc', label: 'Back', action: () => XC.go('career') }];
    },
    back() {
      XC.go('career');
    }
  };

  /* ======================= Profile & events ======================= */

  XC.screens.careerprofile = {
    title: 'Profile & events',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      this.root = root;
      this.draw();
    },

    draw(focusId) {
      const state = XC.state;
      const c = state.career;
      const a = CR.you(state);
      const p = c.profile;
      U.clear(this.root);
      const save = () => { XC.save(); };
      const text = (id, value, onSet, attrs = {}) => {
        const el = h('input', Object.assign({ class: 'input', id, type: 'text', value: value || '' }, attrs));
        el.addEventListener('change', () => { onSet(el.value.trim()); save(); ui.toast('Saved.'); });
        return el;
      };
      const select = (id, value, options, onSet) => {
        const el = h('select', { class: 'select', id }, options.map(([v, l]) => h('option', { value: v, selected: v === value }, l)));
        el.addEventListener('change', () => { onSet(el.value); save(); XC.audio.nav(); });
        return el;
      };
      const number = h('input', { class: 'input input--short', id: 'cp-number', type: 'number', min: '0', max: '99', value: String(a.num) });
      number.addEventListener('change', () => {
        const n = U.clamp(Math.round(Number(number.value)), 0, 99);
        if (!Number.isFinite(n)) return;
        const holder = CR.roster(state).find((x) => x.num === n && x !== a);
        if (holder) holder.num = a.num;
        a.num = n;
        save();
        ui.toast(holder ? `#${n} is yours. ${holder.first} switched to #${holder.num}.` : `Now wearing #${n}.`);
      });

      const profile = ui.panel('About you', h('div', { class: 'career-form-grid' },
        // A real runner's name and hometown come from the roster.
        a.real ? null : field('cp-first', 'First name', text('cp-first', a.first, (v) => { if (v) a.first = v; }, { maxlength: '18' })),
        a.real ? null : field('cp-last', 'Last name', text('cp-last', a.last, (v) => { if (v) a.last = v; }, { maxlength: '20' })),
        field('cp-nick', 'Nickname', text('cp-nick', p.nickname, (v) => { p.nickname = v; }, { maxlength: '16' })),
        field('cp-number', 'Jersey number', number),
        a.real ? null : field('cp-home', 'Hometown', text('cp-home', a.hometown, (v) => { if (v) a.hometown = v; }, { maxlength: '32' })),
        field('cp-hs', 'High school', text('cp-hs', p.highSchool, (v) => { p.highSchool = v; }, { maxlength: '36' })),
        field('cp-major', 'Major', select('cp-major', p.major, CR.MAJORS.map((m) => [m.id, m.label]), (v) => { p.major = v; }), 'Changing majors changes how hard your exams are.'),
        field('cp-ritual', 'Pre-race ritual', select('cp-ritual', p.ritual, CR.RITUALS.map((r) => [r, r]), (v) => { p.ritual = v; })),
        field('cp-song', 'Pump-up song', text('cp-song', p.song, (v) => { p.song = v; }, { maxlength: '40' })),
        field('cp-motto', 'Motto', text('cp-motto', p.motto, (v) => { p.motto = v; }, { maxlength: '48' })),
        field('cp-dream', 'Dream goal', text('cp-dream', p.dream, (v) => { p.dream = v; }, { maxlength: '48' })),
        field('cp-spikes', 'Spikes', select('cp-spikes', p.spikes, ['Team colors', 'All black', 'Neon volt', 'Pink', 'White and gold', 'Retro orange'].map((x) => [x, x]), (v) => { p.spikes = v; }))));

      // Track events by season.
      const fitMode = 'grades';
      const evPanel = (key) => {
        const mine = TR.eventsOf(a, key);
        return h('div', { class: 'career-events' },
          h('p', { class: 'career-events__label' }, TR.SEASONS[key].label),
          h('div', { class: 'career-events__chips', role: 'group', 'aria-label': `${TR.SEASONS[key].label} events` }, TR.SEASON_EVENTS[key].map((ev) => h('button', {
            type: 'button', class: 'event-chip', id: `ev-${ev}`, 'aria-pressed': String(mine.includes(ev)), 'data-nav': '',
            on: { click: () => this.toggle(ev) }
          }, h('span', { class: 'event-chip__name' }, TR.EVENTS[ev].label),
          h('span', { class: 'event-chip__meta' }, `Fit ${TR.fit(a, ev)} · ~${TR.fmt(TR.projected(a, ev, c.sq))}${fitMode ? '' : ''}`)))));
      };
      const events = ui.panel('Track events', h('div', { class: 'stack' },
        h('p', { class: 'muted' }, `Up to ${TR.MAX_EVENTS} per season. Your specialty right now: ${TR.specialty(a).label}. ${TR.specialty(a).note} Fit A is your best event; times are projections on a neutral day.`),
        evPanel('indoor'), evPanel('outdoor')), { aside: 'Changes apply from the next meet' });

      this.root.appendChild(h('div', { class: 'career-profile' },
        h('div', { class: 'stack' }, idCard(state, { compact: true }),
          a.real ? null : h('div', { class: 'actions' }, ui.button('Change your look', () => XC.go('look', { id: a.id, backScreen: 'careerprofile' }), { variant: 'ghost', key: 'L', attrs: btnNav })),
          events),
        profile));
      const el = focusId && document.getElementById(focusId);
      if (el) el.focus({ preventScroll: true });
    },

    toggle(ev) {
      const why = CR.toggleEvent(XC.state, ev);
      if (why) {
        ui.toast(why, 'warn');
        XC.audio.error();
        return;
      }
      XC.save();
      XC.audio.nav();
      this.draw(`ev-${ev}`);
    },

    onKey(e) {
      if (e.key.toLowerCase() === 'l' && !CR.you(XC.state).real) {
        XC.go('look', { id: XC.state.career.id, backScreen: 'careerprofile' });
        return true;
      }
      return false;
    },
    legend() {
      const look = { key: 'L', label: 'Look', action: () => XC.go('look', { id: XC.state.career.id, backScreen: 'careerprofile' }) };
      const you = XC.state && CR.isCareer(XC.state) && CR.you(XC.state);
      return (you && !you.real ? [look] : []).concat([{ key: 'Esc', label: 'Back', action: () => XC.go('career') }]);
    },
    back() {
      XC.go('career');
    }
  };

  /* ======================= Summer ======================= */

  XC.screens.summer = {
    title: 'Summer',
    squadTabs: false,
    render(root, params = {}) {
      const state = need();
      if (!state) return;
      this.root = root;
      if (!CR.atSummer(state) && !params.result) return XC.go(state.career.done ? 'finale' : 'career');
      this.plan = this.plan || 'balanced';
      this.params = params;
      this.draw();
    },

    draw() {
      const state = XC.state;
      const c = state.career;
      const a = CR.you(state);
      U.clear(this.root);
      if (this.params.result && c.summer) {
        const sm = c.summer;
        const rows = A.STATS.map((k) => h('tr', null,
          h('td', { class: 'cell-left' }, A.NAMES[k]),
          h('td', null, String(sm.before[k])),
          h('td', null, String(sm.after[k])),
          h('td', null, ui.delta(sm.after[k] - sm.before[k], 0))));
        this.root.appendChild(h('div', { class: 'career-summer' },
          h('section', { class: 'results-hero on-dark' },
            h('p', { class: 'results-hero__place' }, String(sm.ovrAfter)),
            h('div', null,
              h('p', { class: 'results-hero__line' }, `OVR ${sm.ovrBefore} → ${sm.ovrAfter}. You’re a ${A.yearLong(a.year).toLowerCase()} now.`),
              h('p', { class: 'results-hero__sub' }, `${CR.SUMMER[sm.plan].label}. ${c.captain ? 'The team voted you a captain. ' : ''}${sm.hurt ? `But you overdid it: ${sm.hurt.what}, ${sm.hurt.weeks} weeks.` : ''}`)),
            h('div', { class: 'results-hero__rep' }, h('strong', null, ui.delta(sm.ovrAfter - sm.ovrBefore, 0)), h('span', null, 'OVR'))),
          ui.panel('Summer gains', h('div', { class: 'table-wrap' }, h('table', { class: 'grid' },
            h('thead', null, h('tr', null, ['Rating', 'Before', 'After', ''].map((x, i) => h('th', { scope: 'col', class: i === 0 ? 'cell-left' : '' }, x)))),
            h('tbody', null, rows)))),
          h('div', { class: 'actions actions--end' }, ui.button('Report to preseason camp', () => XC.go('career'), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } }))));
        return;
      }
      if (a.year >= 4) {
        this.root.appendChild(h('div', { class: 'career-summer' },
          h('section', { class: 'results-hero on-dark' },
            h('p', { class: 'results-hero__place' }, '🎓'),
            h('div', null,
              h('p', { class: 'results-hero__line' }, 'That’s the last race of your college career.'),
              h('p', { class: 'results-hero__sub' }, `Four years at ${state.school.name}. Time to walk across the stage.`))),
          h('div', { class: 'actions actions--end' }, ui.button('Graduate', () => this.go(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } }))));
        return;
      }
      const cards = radioCards('summer-plan', 'How you spend the summer', Object.entries(CR.SUMMER).map(([k, s]) => ({
        value: k, title: s.label, note: s.note,
        extra: h('span', { class: 'choice-card__facts' }, Object.entries(s.stats).map(([st, d]) => `${A.LABELS[st]} ${d > 0 ? '+' : ''}${d}`).concat(s.gpa ? [`GPA +${s.gpa}`] : [], s.risk ? [`${pct(s.risk)} injury risk`] : []).join(' · '))
      })), this.plan, (v) => { this.plan = v; XC.audio.nav(); }, 'choice-cards--three');
      this.root.appendChild(h('div', { class: 'career-summer stack' },
        ui.panel('Summer break', h('div', { class: 'stack' },
          h('p', null, `Everyone grows over the summer by their potential (yours is ${a.pot}). Your plan adds to it.`),
          cards)),
        h('div', { class: 'actions actions--end' },
          ui.button('Back', () => XC.go('career'), { variant: 'ghost', attrs: btnNav }),
          ui.button('Start the summer', () => this.go(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } }))));
    },

    go() {
      const state = XC.state;
      if (!CR.atSummer(state)) return;
      const r = CR.summer(state, this.plan);
      XC.save();
      XC.audio.fanfare();
      if (r && r.done) XC.go('finale');
      else XC.go('summer', { result: true });
    },

    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLInputElement)) {
        if (this.params.result) XC.go('career'); else this.go();
        return true;
      }
      return false;
    },
    legend() {
      return [{ key: 'Esc', label: 'Back', action: () => XC.go('career') }];
    },
    back() {
      XC.go('career');
    }
  };

  /* ======================= Finale ======================= */

  XC.screens.finale = {
    title: 'Career complete',
    squadTabs: false,
    render(root) {
      const state = need();
      if (!state) return;
      const c = state.career;
      if (!c.done) return XC.go('career');
      const f = c.final || CR.finale(state);
      const a = CR.you(state);
      const k = f.career || { races: 0, wins: 0, top10: 0, aa: 0, best: null };
      const prs = Object.entries(f.tpr || {}).map(([ev, t]) => h('li', null, `${TR.SEASONS[TR.EVENTS[ev].season].short} ${TR.EVENTS[ev].label}: ${TR.fmt(t)}`));
      root.appendChild(h('div', { class: 'career-finale' },
        h('section', { class: 'career-finale__hero on-dark' },
          a ? ui.portrait(a, 'xl') : null,
          h('div', null,
            h('p', { class: 'hub-next__kicker' }, `${state.school.name} · Class of ${S.yearOf(state.season) + 1}`),
            h('h2', { class: 'career-finale__name' }, f.name),
            h('p', { class: 'career-finale__title' }, f.title),
            h('p', { class: 'results-hero__sub' }, `Legacy score ${f.legacy}. GPA ${f.gpa.toFixed(2)}${f.honors ? `, graduated ${f.honors}` : ''}.${f.rival ? ` Rivalry with ${f.rival}: ${f.h2h.w}–${f.h2h.l}.` : ''}`))),
        h('div', { class: 'career-team' },
          h('div', { class: 'stack' },
            ui.panel('Career', h('dl', { class: 'info-list' },
              h('dt', null, 'XC races'), h('dd', null, String(k.races)),
              h('dt', null, 'Wins / top 10'), h('dd', null, `${k.wins} / ${k.top10}`),
              h('dt', null, 'XC All-American'), h('dd', null, String(k.aa)),
              h('dt', null, 'Best XC finish'), h('dd', null, k.best ? U.ordinal(k.best) : '—'),
              h('dt', null, 'XC PR'), h('dd', null, f.pr ? U.formatTime(f.pr) : '—'),
              h('dt', null, 'Final OVR'), h('dd', null, String(f.ovr || '—')))),
            ui.panel('Track PRs', prs.length ? h('ul', { class: 'notes' }, prs) : h('p', { class: 'muted' }, 'No track marks.'))),
          h('div', { class: 'stack' },
            ui.panel('Honors', c.awards.length ? h('ul', { class: 'notes' }, c.awards.map((x) => h('li', { class: 'note--good' }, x.text))) : h('p', { class: 'muted' }, 'You ran for the love of it. That counts.')),
            ui.panel('Goals', c.goalHistory.length ? h('ul', { class: 'notes' }, c.goalHistory.map((g) => h('li', { class: g.status === 'done' ? 'note--good' : 'note--bad' }, `${g.label}: ${g.status === 'done' ? 'done' : 'missed'}`))) : h('p', { class: 'muted' }, 'No goals set.')))),
        h('div', { class: 'actions actions--end' },
          ui.button('Back to title', () => XC.go('title'), { variant: 'ghost', attrs: btnNav }),
          ui.button(`Coach at ${state.school.short}`, () => this.coach(), { variant: 'ghost', attrs: btnNav }),
          ui.button('New career', () => XC.go('careersetup'), { variant: 'primary', size: 'big', attrs: Object.assign({ 'data-autofocus': '' }, btnNav) }))));
    },

    // Come back as the head coach: a new dynasty at your school.
    async coach() {
      const state = XC.state;
      const a = CR.you(state);
      const name = a ? A.fullName(a) : 'Coach';
      const saved = XC.storage.loadGame();
      if (saved) {
        const ok = await ui.confirm(`Start a dynasty as Coach ${a ? a.last : ''} at ${state.school.short}? This replaces Coach ${saved.coach.name}'s dynasty at ${saved.school.short}.`, 'Start dynasty');
        if (!ok) return;
      }
      const dyn = S.newGame({ coachName: name, school: state.school, programs: [state.career.sq], people: {}, tutorial: false });
      S.addNews(dyn, `${state.school.short} alum ${name} returns to lead the program.`);
      XC.state = dyn;
      XC.activeSquad = state.career.sq;
      XC.save();
      XC.audio.fanfare();
      XC.go('hub');
    },

    legend() {
      return [{ key: 'Esc', label: 'Title', action: () => XC.go('title') }];
    },
    back() {
      XC.go('title');
    }
  };
})(window.XC = window.XC || {});
