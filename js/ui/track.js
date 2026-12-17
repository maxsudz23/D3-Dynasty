/* Track and field screens: event assignments, the meet preview, the race
   view (an oval with every runner as a dot), results and the season recap. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const h = U.h;
  const ui = XC.ui;
  const S = XC.season;
  const A = XC.athletes;
  const T = XC.training;
  const TR = XC.track;
  XC.screens = XC.screens || {};

  const squadKeys = (state) => (state.programs.length > 1
    ? [{ key: 'Q E', label: 'Squad', keyboardOnly: true, action: () => XC.setSquad(XC.activeSquad === 'M' ? 'W' : 'M') }]
    : []);

  // Team colors for a results row: your school, or a rival by id.
  // Career mode: is this results row the player's runner?
  const isYou = (r) => !!(XC.career && XC.career.isCareer(XC.state) && r.athleteId === XC.state.career.id);

  function teamFor(state, id) {
    if (id === 'user') return { id: 'user', primary: state.school.primary, accent: state.school.accent };
    const s = XC.schools.byId(id);
    return s ? { id: s.id, primary: s.primary, accent: s.accent } : { id, primary: '#888888', accent: '#CCCCCC' };
  }

  const typeLabel = (meet) => {
    if (meet.type !== 'invite') return TR.MEET_TYPES[meet.type];
    const invites = TR.seasonKey(XC.state) === meet.season ? XC.state.track.schedule.filter((m) => m.type === 'invite') : [];
    const n = invites.indexOf(meet) + 1;
    return n ? `Invitational ${n} of ${invites.length}` : 'Invitational';
  };

  const seasonOf = (state) => (state.track && state.track.season) || 'indoor';

  // What the difficulty lets the coach see about a runner in an event.
  function fitText(state, a, ev, sq) {
    const mode = XC.difficulty.eventFit(state);
    if (mode === 'marks') return `${TR.fit(a, ev)} · ${TR.fmt(TR.projected(a, ev, sq))}`;
    if (mode === 'grades') return `Fit ${TR.fit(a, ev)}`;
    return '';
  }

  const specBadge = (a) => h('span', { class: `badge spec spec--${TR.specialtyKey(a)}` }, TR.specialty(a).label);

  /* ======================= Event assignments ======================= */

  XC.screens.events = {
    title: 'Track events',
    render(root, params) {
      const state = XC.state;
      if (!state) return XC.go('title');
      this.root = root;
      this.params = params || {};
      this.season = this.params.season || (S.isTrack(state) || state.phase === 'trackrecap' ? seasonOf(state) : 'indoor');
      this.draw();
    },

    draw() {
      const state = XC.state;
      const sq = XC.activeSquad;
      const key = this.season;
      const roster = state.squads[sq].roster;
      const focusId = document.activeElement && document.activeElement.id;
      U.clear(this.root);
      roster.forEach((a) => TR.ensureEvents(state, a, key));
      const events = TR.SEASON_EVENTS[key];
      const live = S.isTrack(state) && seasonOf(state) === key;
      const mode = XC.difficulty.eventFit(state);

      const tab = (k) => h('button', {
        type: 'button', class: 'race-toggle__btn', 'aria-pressed': String(k === key), 'data-nav': '',
        on: { click: () => { this.season = k; XC.audio.nav(); this.draw(); } }
      }, TR.SEASONS[k].label);

      const help = mode === 'marks'
        ? 'Each cell shows how well the event suits a runner (A is their best) and their projected time today.'
        : mode === 'grades'
          ? 'Each cell grades how well the event suits a runner: A is their best event, D their worst.'
          : 'You only get each runner’s specialty and their ratings. Their marks will tell you the rest.';

      const head = h('tr', null,
        h('th', { scope: 'col', class: 'cell-left' }, 'Runner'),
        h('th', { scope: 'col', class: 'cell-left' }, 'Specialty'),
        events.map((ev) => h('th', { scope: 'col' },
          h('span', { class: 'ev-head' }, TR.EVENTS[ev].short),
          live && TR.cut(state, sq, ev) ? h('span', { class: 'ev-head__cut' }, `NCAA ${TR.fmt(TR.cut(state, sq, ev))}`) : null)));

      const rows = roster.map((a) => {
        const mine = TR.eventsOf(a, key);
        const out = a.injury > 0 ? h('span', { class: 'ev-out' }, ui.injuryText(state, a)) : null;
        return h('tr', { class: a.injury > 0 ? 'is-reserve' : '' },
          h('td', { class: 'cell-left' },
            h('span', { class: 'ev-name' }, A.fullName(a)),
            h('span', { class: 'ev-meta' }, `${A.yearShort(a.year)} · ${a.ovr} OVR · SPD ${a.stats.spd} END ${a.stats.end} KCK ${a.stats.kck}`),
            out),
          h('td', { class: 'cell-left' }, specBadge(a)),
          events.map((ev) => {
            const on = mine.includes(ev);
            const pr = TR.pr(a, ev);
            const sb = live ? TR.sb(state, a, ev) : null;
            const id = `ev-${sq}-${a.id}-${ev}`;
            return h('td', null, h('button', {
              type: 'button', id, class: `ev-cell${on ? ' is-on' : ''}`, 'aria-pressed': String(on), 'data-nav': '',
              'aria-label': `${A.fullName(a)}, ${TR.EVENTS[ev].label}${on ? ', entered' : ''}`,
              on: { click: () => this.toggle(a, ev) }
            },
            h('span', { class: 'ev-cell__fit' }, fitText(state, a, ev, sq) || (on ? 'Entered' : '—')),
            pr ? h('span', { class: 'ev-cell__pr' }, `PR ${TR.fmt(pr)}`) : null,
            sb && sb !== pr ? h('span', { class: 'ev-cell__pr' }, `SB ${TR.fmt(sb)}`) : null));
          }));
      });

      const counts = events.map((ev) => `${TR.EVENTS[ev].short} ${roster.filter((a) => TR.eventsOf(a, key).includes(ev)).length}`).join(' · ');
      this.root.appendChild(h('div', { class: 'stack' },
        h('div', { class: 'race-toggle', role: 'group', 'aria-label': 'Track season' }, tab('indoor'), tab('outdoor')),
        h('section', { class: 'notice' },
          h('p', null, `Pick up to ${TR.MAX_EVENTS} events per runner for ${TR.SEASONS[key].label.toLowerCase()}. Everyone healthy runs their events at every meet that has them; a second race at the same meet costs a little.`),
          h('p', { class: 'muted' }, help),
          h('div', { class: 'actions' },
            XC.difficulty.shows(state, 'autoEvents') ? ui.button('Auto-assign everyone', () => this.auto(), { variant: 'ghost', size: 'small', key: 'A', attrs: { 'data-nav': '' } }) : null,
            this.params.back ? ui.button('Back to meet', () => this.back(), { variant: 'primary', size: 'small', attrs: { 'data-nav': '' } }) : null)),
        ui.panel(`${S.squadLabel(sq)} ${TR.SEASONS[key].label.toLowerCase()}`,
          h('div', { class: 'table-wrap' }, h('table', { class: 'grid grid--dense ev-table' },
            h('caption', { class: 'visually-hidden' }, 'Event assignments'),
            h('thead', null, head),
            h('tbody', null, rows))),
          { aside: counts }),
        h('dl', { class: 'info-list ev-specs' }, Object.values(TR.SPECIALTIES).flatMap((sp) => [h('dt', null, sp.label), h('dd', null, sp.note)]))));
      if (focusId) {
        const el = document.getElementById(focusId);
        if (el) el.focus({ preventScroll: true });
      }
    },

    toggle(a, ev) {
      const why = TR.toggleEvent(XC.state, a, ev);
      if (why) {
        XC.audio.error();
        ui.toast(why, 'warn');
        return;
      }
      XC.audio.nav();
      XC.save();
      this.draw();
    },

    auto() {
      if (!XC.difficulty.shows(XC.state, 'autoEvents')) return;
      TR.autoAssignAll(XC.state, XC.activeSquad, this.season);
      XC.audio.select();
      XC.save();
      this.draw();
    },

    onSquadChange() {
      this.draw();
    },

    legend() {
      const items = [];
      if (XC.state && XC.difficulty.shows(XC.state, 'autoEvents')) items.push({ key: 'A', label: 'Auto-assign', action: () => this.auto() });
      items.push(...squadKeys(XC.state));
      items.push({ key: 'Esc', label: 'Back', action: () => this.back() });
      return items;
    },

    onKey(e) {
      if (e.key.toLowerCase() === 'a' && XC.difficulty.shows(XC.state, 'autoEvents')) {
        this.auto();
        return true;
      }
      return false;
    },

    back() {
      XC.go(this.params && this.params.back ? this.params.back : 'hub');
    }
  };

  /* ======================= Meet preview ======================= */

  XC.screens.trackmeet = {
    title: 'Track meet preview',
    render(root) {
      const state = XC.state;
      if (!state) return XC.go('title');
      if (state.phase === 'trackrecap') return XC.go('trackrecap');
      const meet = S.isTrack(state) ? T.meetNow(state) : null;
      if (!meet) return XC.go('hub');
      this.root = root;
      this.meet = meet;
      this.draw();
    },

    draw() {
      const state = XC.state;
      const meet = this.meet;
      const sq = XC.activeSquad;
      const season = TR.SEASONS[meet.season];
      U.clear(this.root);
      const { entries, left } = TR.userEntries(state, meet, sq);
      const field = TR.field(state, meet, sq, entries);
      const nat = meet.type === 'national';

      const hero = h('section', { class: 'meet-hero' },
        h('p', { class: 'meet-hero__type' }, `${season.label} · ${typeLabel(meet)}`),
        h('h2', { class: 'meet-hero__name' }, meet.name),
        h('p', { class: 'meet-hero__facts' },
          h('span', null, meet.date),
          h('span', null, `Hosted by ${meet.host.short}`),
          h('span', null, season.surface),
          h('span', null, meet.events.map((ev) => TR.EVENTS[ev].short).join(', '))));

      // Doubling: who runs two events here.
      const count = new Map();
      Object.values(entries).forEach((list) => list.forEach((a) => count.set(a.id, (count.get(a.id) || 0) + 1)));
      const eventRows = meet.events.map((ev) => {
        const mine = entries[ev] || [];
        const rivals = field[ev].filter((f) => !f.isUser).sort((x, y) => TR.rating(y.runner, ev) - TR.rating(x.runner, ev));
        const fav = rivals[0];
        return h('tr', null,
          h('td', { class: 'cell-left' }, TR.EVENTS[ev].label),
          h('td', { class: 'cell-left cell-chips' }, mine.length
            ? mine.map((a) => h('span', { class: 'chip' }, A.shortName(a), (count.get(a.id) || 0) > 1 ? h('span', { class: 'chip__tag' }, 'double') : null))
            : h('span', { class: 'muted' }, nat ? 'No qualifier' : 'Nobody entered')),
          h('td', null, String(field[ev].length)),
          h('td', { class: 'cell-left' }, fav ? `${A.shortName(fav.runner)} (${fav.short})` : '—'),
          h('td', null, TR.cut(state, sq, ev) ? TR.fmt(TR.cut(state, sq, ev)) : '—'));
      });
      const eventsPanel = ui.panel('Events', h('div', { class: 'stack' },
        h('div', { class: 'table-wrap' }, h('table', { class: 'grid' },
          h('thead', null, h('tr', null, ['Event', `${state.school.short} entries`, 'Field', 'Favorite', 'NCAA cut'].map((c, i) => h('th', { scope: 'col', class: i === 0 || i === 1 || i === 3 ? 'cell-left' : '' }, c)))),
          h('tbody', null, eventRows))),
        meet.type === 'conference' ? h('p', { class: 'muted' }, `Up to ${TR.CONF_LIMIT} per event per team. The top eight score 10-8-6-5-4-3-2-1.`) : null,
        left.length ? h('p', { class: 'notice notice--warn' }, `Left off the conference entries: ${left.map(({ a, ev }) => `${A.shortName(a)} (${TR.EVENTS[ev].short})`).join(', ')}.`) : null,
        nat ? h('p', { class: 'muted' }, 'Season bests under the NCAA cut earn a spot. The top eight in each final are All-Americans.') : null),
      { aside: `${TR.fieldSchools(state, meet, sq).length + 1} teams` });

      // Your runners and their events here, with a rest toggle.
      const roster = state.squads[sq].roster;
      const condition = XC.difficulty.shows(state, 'condition');
      const quals = nat ? new Map(TR.qualifiers(state, sq).map((q) => [q.a.id, q.evs])) : null;
      const runnerRows = roster.map((a) => {
        const evs = nat ? (quals.get(a.id) || []) : TR.eventsOf(a, meet.season).filter((ev) => meet.events.includes(ev));
        const ready = S.raceReady(state, a);
        const resting = TR.isResting(state, a);
        const status = !ready ? h('span', { class: 'status-out' }, ui.injuryText(state, a))
          : !evs.length ? h('span', { class: 'muted' }, nat ? 'Not qualified' : 'No events here')
            : ui.button(resting ? 'Resting' : 'Racing', () => this.rest(a), {
              variant: resting ? 'ghost' : 'primary', size: 'small',
              attrs: { id: `rest-${a.id}`, 'aria-pressed': String(!resting), 'data-nav': '', 'aria-label': `${A.fullName(a)}: ${resting ? 'resting' : 'racing'}` }
            });
        return h('tr', { class: !ready || resting || !evs.length ? 'is-reserve' : '' },
          h('td', { class: 'cell-left' }, A.fullName(a)),
          h('td', { class: 'cell-left' }, specBadge(a)),
          h('td', { class: 'cell-left' }, evs.map((ev) => TR.EVENTS[ev].short).join(', ') || '—'),
          condition ? h('td', { class: (a.fatigue || 0) >= 40 ? 'cell-warn' : '' }, String(Math.round(a.fatigue || 0))) : null,
          h('td', null, status));
      });
      const pending = T.pending(state);
      const runners = ui.panel(`${S.squadLabel(sq)} runners`, h('div', { class: 'stack' },
        pending ? h('div', { class: 'notice' },
          h('p', null, 'Workout day hasn’t happened yet. Racing now means the team just rests through this block.'),
          h('div', { class: 'actions' }, ui.button('Plan workouts', () => XC.go('training'), { variant: 'ghost', size: 'small' }))) : null,
        h('div', { class: 'table-wrap' }, h('table', { class: 'grid' },
          h('thead', null, h('tr', null, ['Runner', 'Specialty', 'Events here', condition ? 'Fatigue' : null, ''].map((c, i) => (c !== null ? h('th', { scope: 'col', class: i <= 2 ? 'cell-left' : '' }, c) : null)))),
          h('tbody', null, runnerRows))),
        h('p', { class: 'muted' }, `Doubling costs about ${XC.difficulty.doubleCost(state)} rating points in the second race.`)),
      { aside: 'Rest anyone who needs it' });

      this.root.appendChild(h('div', { class: 'stack' },
        hero,
        eventsPanel,
        runners,
        h('div', { class: 'actions actions--end' },
          ui.button('Edit events', () => XC.go('events', { back: 'trackmeet' }), { variant: 'ghost', attrs: { 'data-nav': '' } }),
          ui.button('Sim rest of season', () => this.simRest(), { variant: 'ghost', attrs: { 'data-nav': '' } }),
          ui.button(state.programs.some((p) => Object.values(TR.userEntries(state, meet, p).entries).some((l) => l.length)) ? 'Start meet' : 'Watch the finals',
            () => this.start(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-nav': '', 'data-autofocus': '' } }))));
    },

    rest(a) {
      TR.toggleRest(XC.state, a);
      XC.audio.nav();
      XC.save();
      const id = `rest-${a.id}`;
      this.draw();
      const el = document.getElementById(id);
      if (el) el.focus({ preventScroll: true });
    },

    start() {
      const state = XC.state;
      const meet = this.meet;
      if (!meet || meet.done) return;
      const index = meet.index;
      const races = TR.runMeet(state);
      XC.save();
      const mine = races.filter((r) => r.sim.all.some((e) => e.isUser));
      // Nobody of yours raced (nationals without a qualifier): the finals.
      const shown = mine.length ? mine : races.slice(0, 3);
      XC.live.track = { meetIndex: index, season: meet.season, races: shown, meetName: meet.name };
      XC.go('trackrace', { i: 0 });
    },

    async simRest() {
      const state = XC.state;
      const hard = !XC.difficulty.shows(state, 'autoPlan');
      const how = hard
        ? (XC.staff.has(state) ? 'Your staff plans the workouts.' : 'With no assistant to plan them, the team skips its workouts.')
        : 'Workouts follow the auto plan.';
      const ok = await ui.confirm(`Sim the rest of the ${TR.SEASONS[this.meet.season].label.toLowerCase()} season? Every meet runs with your current events. ${how}`, 'Sim season');
      if (!ok || !S.isTrack(XC.state)) return;
      TR.simRest(XC.state);
      XC.save();
      XC.audio.select();
      XC.go('trackrecap');
    },

    onSquadChange() {
      this.draw();
    },

    legend() {
      return [
        { key: 'Enter', label: 'Start meet', action: () => this.start() },
        { key: 'V', label: 'Events', action: () => XC.go('events', { back: 'trackmeet' }) },
        ...squadKeys(XC.state),
        { key: 'Esc', label: 'Hub', action: () => XC.go('hub') }
      ];
    },

    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        this.start();
        return true;
      }
      if (e.key.toLowerCase() === 'v') {
        XC.go('events', { back: 'trackmeet' });
        return true;
      }
      return false;
    },

    back() {
      XC.go('hub');
    }
  };

  /* ======================= Race view ======================= */

  // Seconds of screen time for the winner, by distance.
  const playSeconds = (meters) => 9 + 3.2 * Math.log2(meters / 800);
  const SURFACE = {
    indoor: { band: '#3E5C8A', infield: '#9CA7B4', around: '#565F6B' },
    outdoor: { band: '#B5513B', infield: '#6F9A55', around: '#5C8549' }
  };

  XC.screens.trackrace = {
    title: 'Race day',
    squadTabs: false,
    render(root, params) {
      const state = XC.state;
      if (!state) return XC.go('title');
      const live = XC.live.track;
      if (!live || !live.races[params.i]) return live ? XC.go('trackresults', { meetIndex: live.meetIndex, fresh: true }) : XC.go('hub');
      this.params = params;
      this.live = live;
      this.race = live.races[params.i];
      this.isLast = params.i >= live.races.length - 1;
      XC.activeSquad = this.race.sq;
      this.setup(root);
    },

    setup(root) {
      const race = this.race;
      const E = TR.EVENTS[race.ev];
      const season = TR.SEASONS[this.live.season];
      const state = XC.state;
      this.lap = season.lap;
      this.straight = this.lap === 200 ? 35 : 84.39;
      this.radius = (this.lap - 2 * this.straight) / (2 * Math.PI);
      this.meters = E.meters;
      this.colors = SURFACE[this.live.season];
      const fin = race.sim.finishers;
      const win = fin.length ? fin[0].time : 120;
      const packTime = win * 1.015;
      const k = 1.5 + 5 * (race.sim.tac || 0);
      // How far (in meters) a runner's race shape can put them ahead of or
      // behind their even-paced position. Tactical races stay tighter.
      const swing = (6 + 3.4 * Math.sqrt(this.meters / 100)) * (1 - 0.4 * (race.sim.tac || 0));
      this.entries = race.sim.all.map((e) => {
        const t = e.time || (fin.length ? fin[fin.length - 1].time : win) * 1.05;
        // Race shape, seeded per runner and race: grinders go to the front
        // and fade, kickers sit back and close, and everyone surges or
        // drifts mid-race. It's zero at the gun and at the line, so places
        // and times are exactly the simulated ones; only the order on the
        // way changes.
        const st = e.runner.stats;
        const rng = U.mulberry32(U.hash(`shape|${e.runner.id}|${race.ev}|${race.sq}|${t}`));
        const front = U.clamp(((st.end + st.dur) / 2 - (st.spd + st.kck) / 2) / 12 + U.gauss(0, 0.6, rng), -1.2, 1.2);
        return {
          e, T: t, Tm: Math.max(packTime, t / 1.12), k, team: teamFor(state, e.teamId), dnfAt: e.dnf ? 0.45 + 0.4 * ((st.dur % 7) / 7) : null,
          amp: swing / this.meters, front, surge: U.gauss(0, 0.45, rng), phi: rng() * Math.PI * 2
        };
      });
      this.endTime = fin.length ? fin[fin.length - 1].time + 2 : win;
      this.scale = win / playSeconds(this.meters);
      this.t = 0;
      this.speed = 1;
      this.phase = 'marks';

      this.clock = h('p', { class: 'race__clock', 'aria-label': 'Race clock' }, '0:00');
      this.canvas = h('canvas', { class: 'race__canvas', role: 'img', 'aria-label': `${S.squadLabel(race.sq)} ${E.label} on a ${season.surface}` });
      this.wrap = h('div', { class: 'race__canvas-wrap race__canvas-wrap--track' }, this.canvas);
      this.leaders = h('ol', { class: 'live-list', 'aria-label': 'Leaders' });
      this.userList = h('ol', { class: 'live-list', 'aria-label': 'Your runners' });
      this.call = h('p', { class: 'race__call', 'aria-live': 'polite' }, 'Runners, set…');
      this.speedBtns = [1, 2, 4].map((n) => h('button', { type: 'button', 'aria-pressed': String(n === 1), on: { click: () => this.setSpeed(n) } }, `${n}x`));
      this.skipBtn = ui.button('Skip to finish', () => this.skip(), { variant: 'ghost', key: 'Space' });
      const nextRace = this.live.races[this.params.i + 1];
      this.nextBtn = ui.button(this.isLast ? 'View results' : `Next: ${S.squadNoun(nextRace.sq)}’s ${TR.EVENTS[nextRace.ev].label}`, () => this.next(), { variant: 'primary', size: 'big', key: 'Enter' });
      this.nextBtn.hidden = true;
      this.allBtn = this.isLast ? null : ui.button('Skip all races', () => this.toResults(), { variant: 'ghost', size: 'small' });

      root.appendChild(h('div', { class: 'race' },
        h('div', { class: 'race__head' },
          h('div', { class: 'race__heading' },
            h('h2', { class: 'race__title' }, `${S.squadLabel(race.sq)} ${E.label}`),
            h('p', { class: 'race__sub' }, `${this.live.meetName}. ${season.surface}, ${this.laps()} ${race.sim.tac > 0.45 ? 'Looks tactical.' : ''}`)),
          h('div', { class: 'actions race__controls' },
            h('div', { class: 'speed', role: 'group', 'aria-label': 'Playback speed' }, this.speedBtns),
            this.skipBtn, this.allBtn, this.nextBtn),
          this.clock),
        this.call,
        h('div', { class: 'race__stage' },
          this.wrap,
          h('aside', { class: 'race__side' },
            h('h3', { class: 'race__side-title' }, 'Leaders'),
            this.leaders,
            h('h3', { class: 'race__side-title' }, `${state.school.short} runners`),
            this.userList))));

      this.resizeObs = new ResizeObserver(() => this.resize());
      this.resizeObs.observe(this.wrap);
      this.resize();
      this.updateSide();
      this.startTimer = setTimeout(() => {
        this.phase = 'running';
        XC.audio.gun();
        this.say('And they’re off!');
        this.lastFrame = performance.now();
        this.raf = requestAnimationFrame((ts) => this.frame(ts));
      }, U.prefersReducedMotion() ? 150 : 900);
    },

    laps() {
      const n = this.meters / this.lap;
      return Number.isInteger(n) ? `${n} laps.` : `${U.round(n, 2)} laps.`;
    },

    say(text) {
      this.call.textContent = text;
      XC.audio.say(text);
    },

    setSpeed(n) {
      this.speed = n;
      this.speedBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === `${n}x`)));
      XC.audio.nav();
    },

    skip() {
      if (this.phase === 'done') return;
      clearTimeout(this.startTimer);
      XC.audio.hush();
      if (this.phase === 'marks') XC.audio.gun();
      this.t = this.endTime;
      this.phase = 'running';
      if (!this.raf) {
        this.lastFrame = performance.now();
        this.raf = requestAnimationFrame((ts) => this.frame(ts));
      }
    },

    // Share of the race run at time t: the pack holds near the leader's
    // pace, then the field strings out toward each runner's finish. In a
    // tactical race (high k) the pack stays together until late.
    // Each runner's race shape (front-running, kicking, surges) rides on
    // top and is zero at the start and the finish.
    progress(en, t) {
      if (t >= en.T) return 1;
      const w = (t / en.T) ** en.k;
      const u = t / en.T;
      const bump = Math.sin(Math.PI * u);
      const shape = en.amp * bump * (en.front + en.surge * Math.sin(2 * Math.PI * u + en.phi));
      const p = U.clamp((1 - w) * (t / en.Tm) + w * (t / en.T) + shape, 0, 1);
      return en.dnfAt !== null ? Math.min(p, en.dnfAt) : p;
    },

    resize() {
      const rect = this.wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      this.W = rect.width;
      this.H = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      // Meters to pixels: the oval plus six lanes fits with a margin.
      const laneW = 1.22;
      this.laneW = laneW;
      const halfW = this.straight / 2 + this.radius + laneW * 6 + 4;
      const halfH = this.radius + laneW * 6 + 4;
      this.px = Math.min(this.W / (2 * halfW), this.H / (2 * halfH));
      this.draw();
    },

    // Point on lane 1 at distance s past the finish line, plus the outward
    // normal. Runners go counterclockwise on screen: along the bottom
    // straight to the right, up the right bend, back along the top.
    point(s) {
      const L = this.lap;
      const st = this.straight;
      const r = this.radius;
      const arc = Math.PI * r;
      let d = ((s % L) + L) % L;
      if (d < arc) {
        const th = Math.PI / 2 - d / r;
        return { x: st / 2 + r * Math.cos(th), y: r * Math.sin(th), nx: Math.cos(th), ny: Math.sin(th) };
      }
      d -= arc;
      if (d < st) return { x: st / 2 - d, y: -r, nx: 0, ny: -1 };
      d -= st;
      if (d < arc) {
        const th = -Math.PI / 2 - d / r;
        return { x: -st / 2 + r * Math.cos(th), y: r * Math.sin(th), nx: Math.cos(th), ny: Math.sin(th) };
      }
      d -= arc;
      return { x: -st / 2 + d, y: r, nx: 0, ny: 1 };
    },

    toCanvas(x, y) {
      return [this.W / 2 + x * this.px, this.H / 2 + y * this.px];
    },

    drawTrack(ctx) {
      const lanes = 6;
      const lw = this.laneW;
      const st = this.straight;
      const ring = (off) => {
        ctx.beginPath();
        const steps = 120;
        for (let i = 0; i <= steps; i++) {
          const p = this.point((i / steps) * this.lap);
          const [x, y] = this.toCanvas(p.x + p.nx * off, p.y + p.ny * off);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };
      ctx.fillStyle = this.colors.band;
      ring(lanes * lw + 0.6);
      ctx.fill();
      ctx.fillStyle = this.colors.infield;
      ring(-0.6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= lanes; i++) {
        ring(i * lw - 0.3);
        ctx.stroke();
      }
      // Finish line across the lanes at the end of the home straight.
      const [fx, fy0] = this.toCanvas(st / 2, this.radius - 0.3);
      const [, fy1] = this.toCanvas(st / 2, this.radius + lanes * lw);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy0);
      ctx.lineTo(fx, fy1);
      ctx.stroke();
      // Steeple barriers: five per lap, and the water jump inside the far bend.
      if (TR.EVENTS[this.race.ev].barriers) {
        ctx.strokeStyle = '#F2F2F2';
        ctx.lineWidth = 3;
        [0.1, 0.3, 0.5, 0.7, 0.9].forEach((f) => {
          const p = this.point(f * this.lap);
          const [x0, y0] = this.toCanvas(p.x, p.y);
          const [x1, y1] = this.toCanvas(p.x + p.nx * lanes * lw * 0.6, p.y + p.ny * lanes * lw * 0.6);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        });
        const p = this.point(this.lap * 0.62);
        const [wx, wy] = this.toCanvas(p.x - p.nx * 3, p.y - p.ny * 3);
        ctx.fillStyle = '#4FA3D9';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 3.6 * this.px, 1.8 * this.px, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    draw() {
      if (!this.px) return;
      const ctx = this.canvas.getContext('2d');
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = this.colors.around;
      ctx.fillRect(0, 0, this.W, this.H);
      this.drawTrack(ctx);
      const start = -this.meters;
      const t = this.t;
      // Lay runners side by side where they bunch up.
      const now = this.entries.map((en) => ({ en, d: this.progress(en, this.phase === 'marks' ? 0 : t) * this.meters }))
        .sort((x, y) => y.d - x.d);
      let lane = 0;
      now.forEach((o, i) => {
        lane = i > 0 && now[i - 1].d - o.d < 1.3 ? Math.min(lane + 1, 4) : 0;
        o.lane = lane;
      });
      const r = Math.max(2.6, Math.min(5.5, this.px * 0.62));
      const user = [];
      now.toReversed().forEach((o) => {
        const p = this.point(start + o.d);
        const off = 0.5 + o.lane * this.laneW;
        const [x, y] = this.toCanvas(p.x + p.nx * off, p.y + p.ny * off);
        const done = o.d >= this.meters - 1e-6;
        if (o.en.e.isUser) {
          user.push({ o, x, y, done });
          return;
        }
        ctx.globalAlpha = done || (o.en.dnfAt !== null && o.d >= o.en.dnfAt * this.meters - 1e-6) ? 0.4 : 0.92;
        ctx.fillStyle = o.en.team.primary;
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      const school = XC.state.school;
      user.forEach(({ o, x, y, done }) => {
        ctx.globalAlpha = done ? 0.7 : 1;
        ctx.fillStyle = school.primary;
        ctx.strokeStyle = school.accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `600 ${Math.round(11 + r * 0.6)}px system-ui, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.lineWidth = 3;
        const label = o.en.e.runner.you ? 'You' : o.en.e.runner.last;
        if (o.en.e.runner.you) {
          ctx.strokeStyle = '#F5C542';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, r * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,0.7)';
          ctx.lineWidth = 3;
        }
        ctx.strokeText(label, x + r * 1.8, y - r * 1.2);
        ctx.fillText(label, x + r * 1.8, y - r * 1.2);
      });
      ctx.globalAlpha = 1;
      this.now = now;
    },

    updateSide() {
      const now = this.now || this.entries.map((en) => ({ en, d: 0 }));
      const t = this.t;
      U.clear(this.leaders);
      U.clear(this.userList);
      const done = (o) => o.d >= this.meters - 1e-6;
      now.slice(0, 5).forEach((o, i) => this.leaders.appendChild(h('li', { class: o.en.e.isUser ? 'is-user' : '' },
        h('span', { class: 'pos' }, String(i + 1)),
        h('span', null, `${A.shortName(o.en.e.runner)} (${o.en.e.short})`),
        h('span', null, done(o) ? TR.fmt(o.en.e.time) : ''))));
      now.forEach((o, i) => {
        if (!o.en.e.isUser) return;
        const dnf = o.en.dnfAt !== null && o.d >= o.en.dnfAt * this.meters - 1e-6;
        const lapsLeft = Math.ceil((this.meters - o.d) / this.lap - 1e-9);
        const status = dnf ? 'DNF' : done(o) ? TR.fmt(o.en.e.time) : this.phase === 'marks' ? '' : `${lapsLeft} to go`;
        this.userList.appendChild(h('li', { class: o.en.e.runner.you ? 'is-user is-you' : 'is-user' },
          h('span', { class: 'pos' }, dnf ? '—' : String(i + 1)),
          h('span', null, A.shortName(o.en.e.runner), o.en.e.doubled ? h('span', { class: 'race__plan' }, 'Double') : null),
          h('span', null, status)));
      });
      this.clock.textContent = U.formatClock(Math.min(t, this.endTime));
    },

    frame(ts) {
      const dt = Math.min(0.1, (ts - this.lastFrame) / 1000);
      this.lastFrame = ts;
      const before = this.t;
      this.t = Math.min(this.endTime, this.t + dt * this.scale * this.speed);
      // Bell lap call for the leader.
      const lead = this.entries.reduce((b, en) => (en.T < b.T ? en : b), this.entries[0]);
      const bell = Math.max(0, this.meters - this.lap);
      const dAt = (time) => this.progress(lead, time) * this.meters;
      if (dAt(before) < bell && dAt(this.t) >= bell && this.t < this.endTime) this.say('Bell lap!');
      this.draw();
      this.updateSide();
      if (this.t >= this.endTime) {
        this.raf = null;
        this.finish();
        return;
      }
      this.raf = requestAnimationFrame((n) => this.frame(n));
    },

    finish() {
      this.phase = 'done';
      const w = this.race.sim.finishers[0];
      const mine = this.race.sim.finishers.find((e) => e.isUser);
      const race = this.race;
      if (w) {
        const line = w.isUser
          ? `${A.fullName(w.runner)} wins it for ${XC.state.school.short} in ${TR.fmt(w.time)}!`
          : `${A.fullName(w.runner)} of ${w.short} wins in ${TR.fmt(w.time)}.${mine ? ` ${A.shortName(mine.runner)} is ${U.ordinal(mine.place)}.` : ''}`;
        setTimeout(() => { if (this.race === race) this.say(line); }, 400);
      }
      if (w && w.isUser) XC.audio.fanfare();
      else XC.audio.finish();
      this.skipBtn.hidden = true;
      this.nextBtn.hidden = false;
      this.nextBtn.focus();
    },

    next() {
      XC.audio.select();
      if (this.isLast) this.toResults();
      else XC.go('trackrace', { i: this.params.i + 1 });
    },

    toResults() {
      XC.activeSquad = XC.state.programs[0];
      XC.go('trackresults', { meetIndex: this.live.meetIndex, fresh: true });
    },

    legend() {
      return [
        { key: 'Space', label: 'Skip', action: () => this.skip() },
        { key: '1 2 4', label: 'Speed', action: () => this.setSpeed(this.speed === 4 ? 1 : this.speed * 2) },
        { key: 'Enter', label: 'Continue', action: () => this.phase === 'done' && this.next() },
        { key: 'R', label: 'All results', action: () => this.toResults() }
      ];
    },

    onKey(e) {
      if (e.key === ' ') {
        this.skip();
        return true;
      }
      if (['1', '2', '4'].includes(e.key)) {
        this.setSpeed(Number(e.key));
        return true;
      }
      if (e.key.toLowerCase() === 'r') {
        this.toResults();
        return true;
      }
      if (e.key === 'Enter' && this.phase === 'done' && document.activeElement !== this.nextBtn) {
        this.next();
        return true;
      }
      if (e.key === 'q' || e.key === 'e' || e.key === 'Escape') return true;
      return false;
    },

    cleanup() {
      clearTimeout(this.startTimer);
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
      if (this.resizeObs) this.resizeObs.disconnect();
      XC.audio.hush();
    }
  };

  /* ======================= Results ======================= */

  XC.screens.trackresults = {
    title: 'Track results',
    render(root, params) {
      const state = XC.state;
      if (!state) return XC.go('title');
      this.root = root;
      this.params = params || {};
      this.meet = state.track && state.track.schedule[this.params.meetIndex];
      if (!this.meet || !this.meet.done) return XC.go('hub');
      this.ev = null;
      this.draw();
      if (this.params.fresh) {
        const res = this.meet.results[XC.activeSquad];
        if (res && (res.userPlace === 1 || res.wins)) XC.audio.fanfare();
      }
    },

    draw() {
      const state = XC.state;
      const meet = this.meet;
      const sq = XC.activeSquad;
      const res = meet.results[sq];
      U.clear(this.root);
      if (!res) {
        this.root.appendChild(h('p', { class: 'empty' }, 'No results for this squad.'));
        return;
      }
      const evs = meet.events.filter((ev) => res.events[ev]);
      if (!this.ev || !res.events[this.ev]) this.ev = evs.find((ev) => res.events[ev].rows.some((r) => r.isUser)) || evs[0];

      let big;
      let line;
      if (res.standings) {
        big = res.userPlace ? U.ordinal(res.userPlace) : '—';
        line = `${S.squadLabel(sq)} distance crew: ${res.userPts} point${res.userPts === 1 ? '' : 's'}${res.userPlace ? `, ${U.ordinal(res.userPlace)} of ${res.nTeams}` : ''}.`;
      } else {
        big = String(res.wins);
        const count = (n, one, many) => (n ? `${n} ${n === 1 ? one : many}` : `no ${many}`);
        const said = `${count(res.wins, 'event win', 'event wins')} and ${count(res.prs, 'PR', 'PRs')} for the ${S.squadLabel(sq).toLowerCase()} team.`;
        line = said.charAt(0).toUpperCase() + said.slice(1);
      }
      this.root.appendChild(h('section', { class: 'results-hero on-dark' },
        h('p', { class: 'results-hero__place' }, big),
        h('div', null,
          h('p', { class: 'results-hero__line' }, line),
          h('p', { class: 'results-hero__sub' }, `${meet.name}, ${meet.date}. ${TR.SEASONS[meet.season].surface}.`)),
        h('div', { class: 'results-hero__rep' }, h('strong', null, ui.delta(res.repDelta)), h('span', null, 'Rep'))));

      const tabs = h('div', { class: 'race-toggle race-toggle--wrap', role: 'group', 'aria-label': 'Event' }, evs.map((ev) => h('button', {
        type: 'button', class: 'race-toggle__btn', 'aria-pressed': String(ev === this.ev), 'data-nav': '',
        on: { click: () => { this.ev = ev; XC.audio.nav(); this.draw(); } }
      }, TR.EVENTS[ev].short, res.events[ev].rows.some((r) => r.isUser) ? h('span', { class: 'race-toggle__dot', 'aria-label': 'your runners' }) : null)));

      const race = res.events[this.ev];
      const cut = TR.cut(state, sq, this.ev);
      const tag = (cls, text) => h('span', { class: `badge ${cls}` }, text);
      const table = h('div', { class: 'table-wrap' }, h('table', { class: 'grid' },
        h('caption', { class: 'visually-hidden' }, `${TR.EVENTS[this.ev].label} results`),
        h('thead', null, h('tr', null, ['Pl', 'Runner', 'Team', 'Time', ''].map((c, i) => h('th', { scope: 'col', class: i === 1 ? 'cell-name' : i === 2 ? 'cell-left' : '' }, c)))),
        h('tbody', null, race.rows.map((r) => h('tr', { class: r.isUser ? `is-user${isYou(r) ? ' is-you' : ''}` : '' },
          h('td', null, r.place ? String(r.place) : '—'),
          h('td', { class: 'cell-name' }, r.name),
          h('td', { class: 'cell-left cell-team' }, ui.teamMark(teamFor(state, r.teamId)), r.short),
          h('td', null, r.dnf ? 'DNF' : TR.fmt(r.time)),
          h('td', null,
            r.pr ? tag('badge--good', 'PR') : r.sb ? tag('badge--line', 'SB') : null,
            meet.type === 'national' && r.place && r.place <= 8 ? tag('badge--good', 'AA') : null,
            meet.type !== 'national' && r.isUser && cut && r.time && r.time <= cut ? tag('badge--good', 'NCAA') : null,
            r.doubled && r.isUser ? tag('badge--line', 'Double') : null,
            r.fell ? tag('badge--line', 'Fell') : null))))));

      const notes = [];
      res.champs.forEach((c) => notes.push(['good', `National champion: ${c}.`]));
      res.aa.forEach((n) => notes.push(['good', `All-American: ${n}.`]));
      res.quals.forEach((q) => notes.push(['good', `${q} is under the NCAA cut.`]));
      res.records.forEach((r) => notes.push(['good', `School record: ${r}.`]));
      Object.values(res.events).forEach((r) => r.rows.filter((x) => x.isUser && x.pr).forEach((x) => notes.push(['', `${x.name} ran a PR.`])));
      res.injuries.forEach((inj) => notes.push(['bad', `${inj.name} picked up ${inj.what ? `a ${inj.what}` : 'an injury'} and will be out about ${ui.weeksText(inj.out).replace(' wk', ' weeks').replace(/^1 weeks/, '1 week')}.`]));
      Object.values(res.events).forEach((r) => r.rows.filter((x) => x.isUser && x.dnf).forEach((x) => notes.push(['bad', `${x.name} did not finish.`])));
      if (!notes.length) notes.push(['', 'No injuries, no surprises. On to the next one.']);

      const standings = res.standings ? ui.panel(meet.type === 'national' ? 'Distance points (nationals)' : 'Distance points', h('div', { class: 'table-wrap' }, h('table', { class: 'grid grid--dense' },
        h('thead', null, h('tr', null, ['Pl', 'Team', 'Points'].map((c, i) => h('th', { scope: 'col', class: i === 1 ? 'cell-left' : '' }, c)))),
        h('tbody', null, res.standings.slice(0, 12).concat(res.standings.slice(12).filter((s) => s.isUser)).map((s) => h('tr', { class: s.isUser ? 'is-selected' : '' },
          h('td', null, s.place ? String(s.place) : '—'),
          h('td', { class: 'cell-left cell-team-name' }, h('span', { class: 'team-label' }, ui.teamMark(teamFor(state, s.id)), h('span', null, s.short))),
          h('td', null, String(s.pts))))))), { aside: `${res.nTeams} teams` }) : null;

      const fromSchedule = this.params.from === 'schedule';
      const final = meet.type === 'national' && state.phase === 'trackrecap';
      this.root.appendChild(h('div', { class: 'stack' },
        tabs,
        h('div', { class: 'results-grid' },
          h('div', { class: 'stack' },
            standings,
            ui.panel('Meet notes', h('ul', { class: 'notes' }, notes.map(([k, t]) => h('li', { class: k ? `note--${k}` : '' }, t))))),
          ui.panel(TR.EVENTS[this.ev].label, table, { aside: `${race.n} runners${race.tac > 0.45 ? ', tactical' : ''}${cut && meet.type !== 'national' ? `. NCAA cut ${TR.fmt(cut)}` : ''}` })),
        h('div', { class: 'actions actions--end' },
          fromSchedule
            ? ui.button('Back to schedule', () => XC.go('schedule'), { variant: 'primary', key: 'Enter', attrs: { 'data-autofocus': '' } })
            : ui.button(final ? 'Season recap' : 'Back to hub', () => this.continue(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } }))));
    },

    continue() {
      XC.audio.select();
      if (XC.state.phase === 'trackrecap') XC.go('trackrecap');
      else XC.go('hub');
    },

    onSquadChange() {
      this.draw();
    },

    legend(params) {
      return [
        { key: 'Enter', label: 'Continue', action: () => (params && params.from === 'schedule' ? XC.go('schedule') : this.continue()) },
        ...squadKeys(XC.state)
      ];
    },

    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        if (this.params.from === 'schedule') XC.go('schedule');
        else this.continue();
        return true;
      }
      return false;
    },

    back(params) {
      if (params && params.from === 'schedule') XC.go('schedule');
      else this.continue();
    }
  };

  /* ======================= Season recap ======================= */

  XC.screens.trackrecap = {
    title: 'Track season recap',
    render(root) {
      const state = XC.state;
      if (!state) return XC.go('title');
      if (state.phase !== 'trackrecap') return XC.go('hub');
      this.root = root;
      this.draw();
    },

    draw() {
      const state = XC.state;
      const sq = XC.activeSquad;
      const key = state.track.season;
      const entry = state.history.find((e) => e.season === state.season);
      const rec = entry && entry.track && entry.track[key];
      U.clear(this.root);
      if (!rec || !rec.squads[sq]) {
        this.root.appendChild(h('p', { class: 'empty' }, 'No track results this season.'));
        return;
      }
      const q = rec.squads[sq];
      const headline = q.champs.length ? `${q.champs.length} national champion${q.champs.length > 1 ? 's' : ''}`
        : q.aa.length ? `${q.aa.length} All-American${q.aa.length > 1 ? 's' : ''}`
          : q.conf === 1 ? 'Conference distance champions'
            : q.conf ? `${U.ordinal(q.conf)} in the conference distance races` : 'Season complete';

      const hero = h('section', { class: 'results-hero on-dark' },
        h('p', { class: 'results-hero__place' }, TR.SEASONS[key].short),
        h('div', null,
          h('p', { class: 'results-hero__line' }, `${S.squadLabel(sq)} track: ${headline}`),
          h('p', { class: 'results-hero__sub' }, `${q.quals} NCAA entr${q.quals === 1 ? 'y' : 'ies'}${q.nat ? `, ${U.ordinal(q.nat)} in distance points at nationals` : ''}.`)),
        h('div', { class: 'results-hero__rep' }, h('strong', null, ui.delta(rec.repEnd - rec.repStart)), h('span', null, 'Rep')));

      const meets = h('table', { class: 'grid' },
        h('thead', null, h('tr', null, ['Meet', 'Result'].map((c, i) => h('th', { scope: 'col', class: i === 0 ? 'cell-left' : '' }, c)))),
        h('tbody', null, q.results.map((r) => h('tr', null,
          h('td', { class: 'cell-left' }, r.name),
          h('td', null, r.place ? `${U.ordinal(r.place)} of ${r.nTeams}, ${r.pts} pts` : r.type === 'national' ? (r.pts ? `${r.pts} pts` : 'No points') : `${r.wins} win${r.wins === 1 ? '' : 's'}`)))));

      const bests = h('table', { class: 'grid' },
        h('thead', null, h('tr', null, ['Event', 'Team best', 'Time', 'School record'].map((c, i) => h('th', { scope: 'col', class: i <= 1 ? 'cell-left' : '' }, c)))),
        h('tbody', null, TR.SEASON_EVENTS[key].map((ev) => {
          const b = q.bests[ev];
          const record = state.trackRecords[sq] && state.trackRecords[sq][ev];
          return h('tr', null,
            h('td', { class: 'cell-left' }, TR.EVENTS[ev].label),
            h('td', { class: 'cell-left' }, b ? b.name : '—'),
            h('td', null, b ? TR.fmt(b.time) : '—'),
            h('td', { title: record ? `${record.name}, ${record.year}` : null }, record ? TR.fmt(record.time) : '—',
              record && b && record.time === b.time ? h('span', { class: 'chip__tag chip__tag--good' }, 'new') : null));
        })));

      const highlights = [];
      q.champs.forEach((c) => highlights.push(['good', `National champion: ${c}.`]));
      if (q.aa.length) highlights.push(['good', `All-Americans: ${q.aa.join(', ')}.`]);
      if (q.conf === 1) highlights.push(['good', `Conference distance title with ${q.confPts} points.`]);
      if (key === 'outdoor') {
        const roster = state.squads[sq].roster;
        const work = roster.map((a) => U.clamp((a.trackWork || 0) / TR.CARRY_FULL, 0, 1.25));
        const avg = work.length ? U.avg(work) : 0;
        highlights.push(['', `Carryover into next fall: the team averages ${Math.round(avg * 100)}% of a full spring of training, worth up to +${U.round(T.CARRY.form * avg, 1)} race form at the cross country opener and more of their mileage base. Ratings built this spring stay.`]);
      } else {
        highlights.push(['', 'Outdoor track is next: the 1500, steeplechase and 10,000 join the program. Check everyone’s outdoor events.']);
      }

      this.root.appendChild(h('div', { class: 'stack' },
        hero,
        h('div', { class: 'results-grid' },
          ui.panel('Meet by meet', h('div', { class: 'table-wrap' }, meets)),
          ui.panel('Highlights', h('ul', { class: 'notes' }, highlights.map(([k, t]) => h('li', { class: k ? `note--${k}` : '' }, t))))),
        ui.panel('Best marks', h('div', { class: 'table-wrap' }, bests)),
        h('div', { class: 'actions actions--end' },
          ui.button(key === 'indoor' ? 'Start outdoor season' : 'Continue to graduation', () => this.next(), { variant: 'primary', size: 'big', key: 'Enter', attrs: { 'data-autofocus': '' } }))));
    },

    next() {
      const state = XC.state;
      if (state.phase !== 'trackrecap') return;
      const indoor = state.track.season === 'indoor';
      TR.continueFromRecap(state);
      XC.save();
      XC.audio.select();
      XC.go(indoor ? 'hub' : 'graduation');
    },

    onSquadChange() {
      this.draw();
    },

    legend() {
      return [{ key: 'Enter', label: 'Continue', action: () => this.next() }, ...squadKeys(XC.state), { key: 'Esc', label: 'Hub', action: () => XC.go('hub') }];
    },

    onKey(e) {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        this.next();
        return true;
      }
      return false;
    },

    back() {
      XC.go('hub');
    }
  };
})(window.XC = window.XC || {});
