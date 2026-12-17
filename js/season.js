/* Dynasty rules: new game, schedule, fields, meet results, reputation,
   nationals qualification, offseason and recruiting. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const A = XC.athletes;
  const R = XC.race;
  const S = {};

  S.ROSTER_CAP = 20;
  // Extra roster spots a real team (js/data/rosters.js) gets on top of its
  // actual roster, so year one still has a recruiting class.
  S.REAL_ROSTER_ROOM = 5;
  S.START_REP = 30;
  S.START_YEAR = 2027;
  S.SPINS = 7;

  S.yearOf = (season) => S.START_YEAR + season - 1;
  S.squadLabel = (sq) => (sq === 'M' ? "Men's" : "Women's");
  S.squadNoun = (sq) => (sq === 'M' ? 'Men' : 'Women');

  S.repWindow = function (rep) {
    const max = U.clamp(Math.round(62 + 0.37 * rep), 62, 99);
    return { min: max - 20, max };
  };
  S.stars = (rep) => (rep < 20 ? 1 : rep < 40 ? 2 : rep < 60 ? 3 : rep < 80 ? 4 : 5);

  S.MEET_TYPES = {
    invite: 'Invitational',
    conference: 'Conference championship',
    regional: 'NCAA regional',
    national: 'NCAA championship'
  };

  const DATES = [
    { label: 'Sep 6', month: 8 },
    { label: 'Sep 20', month: 8 },
    { label: 'Oct 4', month: 9 },
    { label: 'Nov 1', month: 10 },
    { label: 'Nov 15', month: 10 },
    { label: 'Nov 22', month: 10 }
  ];

  S.WHEEL = [
    { key: 'prospect', label: 'Prospect' },
    { key: 'walkon', label: 'Walk-on' },
    { key: 'transfer', label: 'Transfer' },
    { key: 'prospect', label: 'Prospect' },
    { key: 'gem', label: 'Hidden gem' },
    { key: 'walkon', label: 'Walk-on' },
    { key: 'prospect', label: 'Prospect' },
    { key: 'blue', label: 'Blue chip' },
    { key: 'transfer', label: 'Transfer' },
    { key: 'prospect', label: 'Prospect' }
  ];
  S.TIER_NOTE = {
    walkon: 'Raw freshman. Low rating, room to grow.',
    prospect: 'Solid freshman recruit.',
    gem: 'Unpolished freshman with elite potential.',
    blue: 'Top freshman in your reach.',
    transfer: 'Experienced runner joining as a sophomore or junior.'
  };

  /* ---------- New game ---------- */

  function startingRoster(squad, people, school) {
    const years = U.shuffle([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
    const used = new Set();
    const roster = years.map((year, i) => {
      const ovr = Math.round(50 + 40 * ((Math.random() + Math.random()) / 2));
      const pot = year <= 2
        ? A.randomPot({ A: 15, B: 35, C: 35, D: 15 })
        : A.randomPot({ A: 5, B: 25, C: 45, D: 25 });
      const a = A.create({ person: people[i] || XC.api.localPerson(squad, Math.random, school), year, ovr: U.clamp(ovr, 50, 90), pot, usedNumbers: used });
      return XC.looks.ensure(a, squad);
    });
    return roster.sort((a, b) => b.ovr - a.ovr);
  }

  // OVR from a real season-best time. Uses the race model's seconds per
  // rating point (R.baseTime), anchored so a national-class mark (men 8K
  // 24:20, women 6K 21:25) is a 90.
  S.REAL_MARK = { M: { anchor: 1460, perPoint: 6.73 }, W: { anchor: 1285, perPoint: 5.2 } };
  S.ovrFromMark = function (squad, mark) {
    const [min, sec] = mark.split(':').map(Number);
    const t = min * 60 + sec;
    const k = S.REAL_MARK[squad];
    return U.clamp(Math.round(90 + (k.anchor - t) / k.perPoint), 40, 95);
  };

  // Hand-set ratings from js/data/rosters.js. Each set is applied once
  // (remembered in a.setRatings), so later training gains aren't undone.
  function applyRatings(a, schoolId, squad) {
    const set = XC.rosters && XC.rosters.ratingsFor(schoolId, squad, a.first, a.last);
    if (!set) return;
    const key = JSON.stringify(set);
    if (a.setRatings === key) return;
    Object.entries(set).forEach(([k, v]) => { if (k in a.stats) a.stats[k] = v; });
    a.setRatings = key;
    A.refresh(a);
  }

  // TFRRS-based ratings for real runners past their first year.
  const toSec = (mark) => mark.split(':').reduce((t, part) => t * 60 + Number(part), 0);
  // Track race to an XC race equivalent: Riegel's formula plus 3% for
  // grass and hills.
  const xcFromTrack = (t, from, to) => t * (to / from) ** 1.06 * 1.03;
  S.REAL_TRACK = {
    // 1500 equivalent (s) that rates a 90 in speed, and seconds per point.
    M: { spd: [234, 0.8], kck: [116, 1.5], xc: 8000 },
    W: { spd: [292, 1.15], kck: [138, 1.3], xc: 6000 }
  };

  // OVR target: 50% season best, 30% career XC PR, 20% best track
  // 5000/10,000 as an XC equivalent; missing parts are left out.
  S.realOvr = function (squad, mark, tf) {
    const k = S.REAL_TRACK[squad];
    const parts = [];
    if (mark) parts.push([toSec(mark), 0.5]);
    if (tf.xc) parts.push([toSec(tf.xc), 0.3]);
    const track = [['m5000', 5000], ['m10000', 10000]].filter(([key]) => tf[key]).map(([key, d]) => xcFromTrack(toSec(tf[key]), d, k.xc));
    if (track.length) parts.push([Math.min(...track), 0.2]);
    if (!parts.length) return null;
    const t = parts.reduce((sum, [v, w]) => sum + v * w, 0) / parts.reduce((sum, [, w]) => sum + w, 0);
    const m = Math.floor(t / 60);
    return S.ovrFromMark(squad, `${m}:${(t - m * 60).toFixed(1)}`);
  };

  // Speed from the 800/1500/mile (as 1500 equivalents), kick from the 800,
  // then endurance (and if needed the other ratings) set so OVR lands on
  // the target.
  S.shapeFromTrack = function (a, squad, tf, target) {
    const k = S.REAL_TRACK[squad];
    const eqs = [];
    if (tf.m1500) eqs.push(toSec(tf.m1500));
    if (tf.mile) eqs.push(toSec(tf.mile) * 0.928);
    if (tf.m800) eqs.push(toSec(tf.m800) * 2.05);
    const fixed = new Set();
    if (eqs.length) {
      a.stats.spd = U.clamp(Math.round(90 - (U.avg(eqs) - k.spd[0]) / k.spd[1]), 45, 97);
      fixed.add('spd');
    }
    if (tf.m800) {
      a.stats.kck = U.clamp(Math.round(88 - (toSec(tf.m800) - k.kck[0]) * k.kck[1]), 45, 97);
      fixed.add('kck');
    }
    const free = ['end', 'hil', 'dur', 'mnt', 'iq'].filter((key) => !fixed.has(key));
    // Endurance moves first; once it's pinned at 40 or 99, the others take
    // turns.
    for (let i = 0; i < 400 && A.calcOvr(a.stats) !== target; i++) {
      const up = A.calcOvr(a.stats) < target;
      const movable = free.filter((x) => (up ? a.stats[x] < 99 : a.stats[x] > 40));
      if (!movable.length) break;
      const key = movable.includes('end') ? 'end' : movable[i % movable.length];
      a.stats[key] += up ? 1 : -1;
    }
    A.refresh(a);
  };

  // A real team's roster (js/data/rosters.js). OVR comes from each
  // runner's best mark; the ratings around it and potential are seeded by
  // name, so every save gets the same team. No mark: a seeded rating a
  // little below the class average.
  const REAL_MEAN = { 1: 58, 2: 62, 3: 66, 4: 69 };
  function realRoster(squad, rows, school) {
    const used = new Set();
    const roster = rows.map(([first, last, year, hometown, mark]) => {
      const rng = U.mulberry32(U.hash(`real|${school.id}|${squad}|${first} ${last}`));
      const seeded = U.clamp(Math.round(REAL_MEAN[year] + U.gauss(0, 4, rng)), 50, 80);
      // Past their first year, TFRRS college bests sharpen the rating.
      const tf = year >= 2 ? XC.rosters.tfrrsFor(school.id, squad, first, last) : null;
      const fromTf = tf ? S.realOvr(squad, mark, tf) : null;
      const bonus = XC.rosters.bonusFor(school.id, squad, first, last);
      const ovr = Math.min(95, (fromTf || (mark ? S.ovrFromMark(squad, mark) : seeded)) + bonus);
      const pot = year <= 2
        ? A.randomPot({ A: 15, B: 35, C: 35, D: 15 }, rng)
        : A.randomPot({ A: 5, B: 25, C: 45, D: 25 }, rng);
      const photo = XC.rosters.photoFor(school.id, squad, first, last);
      const a = A.create({ person: { first, last, hometown, photo }, year, ovr, pot, rng, usedNumbers: used });
      a.real = true;
      if (tf) S.shapeFromTrack(a, squad, tf, ovr);
      applyRatings(a, school.id, squad);
      // Starting injuries are listed in meets missed; turn them into weeks.
      a.injury = S.weeksForMeets(XC.rosters.injuryFor(school.id, squad, first, last), 0, XC.training.GAP_WEEKS[0]);
      return a;
    });
    return roster.sort((a, b) => b.ovr - a.ovr);
  }

  // A school's real starting roster for a squad, exactly as a new save
  // builds it (career mode lists it to play as a real runner), or null.
  S.realRosterFor = function (school, squad) {
    const rows = school && XC.rosters && XC.rosters.forSchool(school.id, squad);
    return rows ? realRoster(squad, rows, school) : null;
  };

  /* ---------- Injury time (weeks) ---------- */

  // Can this runner race the current meet? Injuries are in weeks, so a
  // runner hurt now may still be healed by race day.
  // Career mode can bench a runner for a meet (academic ineligibility).
  S.raceReady = (state, a) => !a.benched && (!(a.injury > 0) || a.injury <= XC.training.weeksUntilMeet(state) + 1e-9);

  // How many meets in a row, starting with the current one, a runner will
  // miss at the injury's current length.
  S.meetsOut = function (state, a) {
    if (!(a.injury > 0)) return 0;
    const T = XC.training;
    const G = T.inSeason(state) ? T.blockList(state) : T.GAP_WEEKS;
    let t = T.weeksUntilMeet(state);
    const from = T.inSeason(state) ? state.meetIndex : 0;
    let n = 0;
    for (let m = from; m < G.length; m++) {
      if (m > from) t += G[m];
      if (a.injury > t + 1e-9) n++;
      else break;
    }
    return n;
  };

  // Weeks of injury that miss exactly k meets, counting from meet `from`
  // with `until` weeks to go before it. Used for starting injuries and
  // for saves from before injuries were in weeks.
  S.weeksForMeets = function (k, from = 0, until = XC.training.GAP_WEEKS[0]) {
    if (!(k > 0)) return 0;
    const G = XC.training.GAP_WEEKS;
    let t = until;
    for (let m = from + 1; m < from + k && m < G.length; m++) t += G[m];
    return U.round(t + 0.5, 2);
  };

  // Roster limit for a squad. A real team keeps room for its whole roster
  // plus a recruiting class; everyone else gets the standard limit.
  S.rosterCap = (state, sq) => Math.max(S.ROSTER_CAP, (state.rosterCap && state.rosterCap[sq]) || 0);

  S.newGame = function ({ coachName, school, programs, people, difficulty = 'easy', recruitMode = 'wheel', tutorial = false }) {
    const state = {
      version: 1,
      coach: { name: coachName },
      school,
      programs,
      season: 1,
      rep: S.START_REP,
      repStart: S.START_REP,
      phase: 'preseason',
      meetIndex: 0,
      schedule: [],
      squads: {},
      opp: {},
      history: [],
      news: [],
      recruiting: null,
      offseason: null,
      training: null,
      inbox: [],
      injuryUnits: 'weeks',
      difficulty: XC.difficulty.LEVELS[difficulty] ? difficulty : 'easy',
      recruitMode,
      homeCourse: S.newHomeCourse(Math.random, school),
      // Tutorial tips (ui/tutorial.js): on, and which screens' tips are done.
      tutorial: { on: !!tutorial, seen: {} },
      track: null,
      trackRecords: {}
    };
    programs.forEach((sq) => {
      const real = XC.rosters && XC.rosters.forSchool(school.id, sq);
      if (real) {
        // Room for the whole real roster plus a first recruiting class.
        state.rosterCap = state.rosterCap || {};
        state.rosterCap[sq] = real.length + S.REAL_ROSTER_ROOM;
      }
      state.squads[sq] = {
        roster: real ? realRoster(sq, real, school) : startingRoster(sq, people[sq] || [], school),
        strategy: 'even',
        plans: {},
        inviteWins: 0,
        natQual: null
      };
    });
    initOpp(state);
    state.staff = XC.staff.fresh(state);
    XC.facilities.ensure(state);
    state.schedule = S.buildSchedule(state);
    S.resetRecruiting(state);
    S.addNews(state, `${school.short} hires Coach ${coachName} to lead the ${school.mascot}.`);
    preseasonNews(state);
    return state;
  };

  /* ---------- Opponents ---------- */

  const TIER_RANGE = { 1: [78, 86], 2: [70, 78], 3: [61, 71] };
  const TIER_MEAN = { 1: 82, 2: 74, 3: 66 };

  function initOpp(state) {
    state.opp = {};
    state.programs.forEach((sq) => {
      state.opp[sq] = {};
      XC.schools.list.forEach((s) => {
        if (s.id === state.school.id || !XC.schools.offers(s, sq)) return;
        const [lo, hi] = TIER_RANGE[s.tier];
        state.opp[sq][s.id] = U.randInt(lo, hi);
      });
    });
  }

  function driftOpp(state) {
    state.programs.forEach((sq) => {
      Object.keys(state.opp[sq]).forEach((id) => {
        const school = XC.schools.byId(id);
        const v = state.opp[sq][id];
        const next = v + U.gauss(0, 2.5) + (TIER_MEAN[school.tier] - v) * 0.15;
        state.opp[sq][id] = U.round(U.clamp(next, 55, 92), 1);
      });
    });
  }

  S.poll = function (state, sq) {
    return Object.entries(state.opp[sq])
      .map(([id, str]) => ({ school: XC.schools.byId(id), str }))
      .sort((a, b) => b.str - a.str);
  };

  const oppCache = new Map();
  S.oppRunners = function (state, school, sq) {
    const key = `${school.id}|${sq}|${state.season}|${state.opp[sq][school.id]}`;
    if (oppCache.has(key)) return oppCache.get(key);
    const str = state.opp[sq][school.id];
    const rng = U.mulberry32(U.hash(`${school.id}|${sq}|${state.season}`));
    const used = new Set();
    const offsets = [7, 4, 2, 0, -2, -4, -7];
    const runners = offsets.map((off, i) => A.create({
      person: XC.api.localPerson(sq, rng, school),
      ovr: U.clamp(Math.round(str + off + U.gauss(0, 2.5, rng)), 40, 97),
      year: U.randInt(1, 4, rng),
      rng,
      usedNumbers: used,
      id: `${school.id}-${state.season}-${i}`
    }));
    // Rival programs train too. A coach who skips workouts falls behind.
    runners.forEach((a) => { a.form = 1; });
    if (oppCache.size > 600) oppCache.clear();
    oppCache.set(key, runners);
    return runners;
  };

  /* ---------- Venues ---------- */

  function courseName(rng) {
    return `${U.pick(XC.names.coursePrefix, rng)} ${U.pick(XC.names.courseSuffix, rng)}`;
  }

  // A school's real course as a venue, or null if none is verified.
  function realVenue(schoolId) {
    const real = XC.courses && XC.courses.forSchool(schoolId);
    return real ? { name: real.name, type: real.type, seed: U.hash(`course|${real.id}`), courseId: real.id } : null;
  }

  // Your own course: the school's real one when we know it, otherwise a
  // random one. Kept in the save; the Facilities screen can rebuild it
  // (setting custom, so S.migrate leaves it alone).
  S.newHomeCourse = function (rng = Math.random, school = null) {
    const real = school && realVenue(school.id);
    if (real) return real;
    return {
      name: courseName(rng),
      type: U.weightedKey(XC.course.TERRAIN_WEIGHTS, rng),
      seed: U.randInt(1, 2 ** 31 - 1, rng)
    };
  };

  // Every school has one home course: same name, terrain and layout each
  // time you visit.
  S.venueFor = function (state, school) {
    if (school.id === state.school.id) return Object.assign({}, state.homeCourse);
    const real = realVenue(school.id);
    if (real) return real;
    const rng = U.mulberry32(U.hash(`venue|${school.id}`));
    return {
      name: courseName(rng),
      type: U.weightedKey(XC.course.TERRAIN_WEIGHTS, rng),
      seed: U.hash(`course|${school.id}`)
    };
  };

  // Nationals venues that are real courses in XC.courses.
  const NATIONAL_COURSES = { 'LaVern Gibson Championship Course': 'lavern-gibson' };

  function nationalVenue(rng) {
    const name = U.pick(XC.names.nationalVenues, rng);
    const id = NATIONAL_COURSES[name];
    const real = id && XC.courses && XC.courses.byId(id);
    if (real) return { name: real.name, type: real.type, seed: U.hash(`course|${id}`), courseId: id };
    const vrng = U.mulberry32(U.hash(`venue|${name}`));
    return { name, type: U.weightedKey({ flat: 3, rolling: 4, hilly: 1, mud: 2 }, vrng), seed: U.hash(`course|${name}`) };
  }

  /* ---------- Schedule ---------- */

  function hostOf(school) {
    return { id: school.id, short: school.short, name: school.name, lat: school.lat, lon: school.lon };
  }

  S.buildSchedule = function (state) {
    const rng = Math.random;
    const home = state.school;
    const others = XC.schools.list.filter((s) => s.id !== home.id);
    const nearby = others
      .map((s) => ({ s, d: U.haversineKm(home.lat, home.lon, s.lat, s.lon) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 14)
      .map((x) => x.s);
    const prefixes = U.shuffle(XC.names.invitePrefix, rng);
    const homeInvite = U.randInt(0, 2, rng);

    const meets = [];
    for (let i = 0; i < 3; i++) {
      const host = i === homeInvite ? home : U.pick(nearby, rng);
      meets.push({
        type: 'invite',
        name: `${prefixes[i]} ${U.pick(XC.names.inviteSuffix, rng)}`,
        host: hostOf(host),
        course: S.venueFor(state, host)
      });
    }

    const confMates = others.filter((s) => s.conf === home.conf);
    // A championship-grade home course makes you the likeliest host.
    const confHost = confMates.length && rng() >= XC.facilities.confHostChance(state) ? U.pick(confMates, rng) : home;
    meets.push({
      type: 'conference',
      name: `${home.conf === 'Independent' ? 'Independent' : home.conf} Championship`,
      host: hostOf(confHost),
      course: S.venueFor(state, confHost)
    });

    const regionMates = others.filter((s) => s.region === home.region);
    const regHost = regionMates.length ? U.pick(regionMates, rng) : home;
    meets.push({
      type: 'regional',
      name: `NCAA ${home.region} Regional`,
      host: hostOf(regHost),
      course: S.venueFor(state, regHost)
    });

    const natHost = U.pick(others, rng);
    meets.push({
      type: 'national',
      name: 'NCAA Division III Championships',
      host: hostOf(natHost),
      course: nationalVenue(rng)
    });

    return meets.map((m, i) => Object.assign(m, {
      id: `s${state.season}-m${i}`,
      index: i,
      date: DATES[i].label,
      month: DATES[i].month,
      weather: null,
      results: {},
      repDelta: null,
      done: false
    }));
  };

  S.currentMeet = (state) => (state.phase === 'season' ? state.schedule[state.meetIndex] : null);
  // The meet up next in any season: cross country or track.
  S.nextMeet = (state) => XC.training.meetNow(state);
  S.inSeason = (state) => XC.training.inSeason(state);
  S.isTrack = (state) => XC.training.isTrack(state);

  /* ---------- JV races ---------- */

  // Invitationals add a JV race for runners outside the top seven.
  S.hasJV = (meet) => !!meet && meet.type === 'invite';

  // Race names from the host school's colors: "Red Race" for varsity and
  // "Green Race" for JV. Without two distinct color names, "Varsity Race"
  // and "JV Race".
  S.raceNames = function (state, meet) {
    if (!S.hasJV(meet)) return null;
    const host = meet.host && meet.host.id === state.school.id ? state.school : XC.schools.byId(meet.host && meet.host.id);
    const primary = host && host.primary ? U.colorName(host.primary) : null;
    const accent = host && host.accent ? U.colorName(host.accent) : null;
    if (primary && accent && primary !== accent) return { varsity: `${primary} Race`, jv: `${accent} Race` };
    return { varsity: 'Varsity Race', jv: 'JV Race' };
  };

  // Your JV: healthy runners outside the racing seven.
  S.jvRunners = function (state, sq) {
    const roster = state.squads[sq].roster;
    const ready = (a) => S.raceReady(state, a);
    const lineup = A.lineup(roster, 7, ready);
    return roster.filter((a) => ready(a) && !lineup.includes(a));
  };

  // A rival's JV: seven runners about nine points under its varsity,
  // seeded per school, season and squad.
  S.oppJV = function (state, school, sq) {
    const str = state.opp[sq][school.id] - 9;
    const rng = U.mulberry32(U.hash(`${school.id}|${sq}|${state.season}|jv`));
    const used = new Set();
    const offsets = [5, 3, 1, 0, -2, -4, -6];
    return offsets.map((off, i) => {
      const a = A.create({
        person: XC.api.localPerson(sq, rng, school),
        ovr: U.clamp(Math.round(str + off + U.gauss(0, 2.5, rng)), 40, 95),
        year: U.randInt(1, 4, rng),
        rng,
        usedNumbers: used,
        id: `${school.id}-${state.season}-jv${i}`
      });
      a.form = 1;
      return a;
    });
  };

  S.buildJVTeams = function (state, meet, sq) {
    const runners = S.jvRunners(state, sq);
    if (!S.hasJV(meet) || !runners.length) return null;
    const squad = state.squads[sq];
    const school = state.school;
    const teams = S.fieldSchools(state, meet, sq).map((s) => ({
      id: s.id, name: s.name, short: s.short, primary: s.primary, accent: s.accent,
      isUser: false, scored: true, strategy: null, runners: S.oppJV(state, s, sq)
    }));
    teams.push({
      id: 'user', name: school.name, short: school.short, primary: school.primary, accent: school.accent,
      isUser: true, scored: true, strategy: squad.strategy, plans: squad.plans || {}, runners
    });
    return teams;
  };

  /* ---------- Fields ---------- */

  S.fieldSchools = function (state, meet, sq) {
    const home = state.school;
    const pool = XC.schools.list.filter((s) => s.id !== home.id && XC.schools.offers(s, sq) && state.opp[sq][s.id] !== undefined);
    const rng = U.mulberry32(U.hash(`${meet.id}|field`));
    const byDistance = (lat, lon) => pool
      .map((s) => ({ s, d: U.haversineKm(lat, lon, s.lat, s.lon) }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.s);

    if (meet.type === 'invite') {
      const near = byDistance(meet.host.lat, meet.host.lon).slice(0, 22);
      const size = U.randInt(9, 15, rng);
      const hostSchool = pool.find((s) => s.id === meet.host.id);
      const picked = U.shuffle(near, rng).slice(0, size);
      if (hostSchool && !picked.includes(hostSchool)) picked[0] = hostSchool;
      return picked;
    }

    if (meet.type === 'conference') {
      const mates = pool.filter((s) => s.conf === home.conf);
      if (mates.length >= 5) return mates;
      const fill = byDistance(home.lat, home.lon).filter((s) => !mates.includes(s));
      return mates.concat(fill.slice(0, 7 - mates.length));
    }

    if (meet.type === 'regional') {
      const mates = pool.filter((s) => s.region === home.region);
      if (mates.length >= 10) return mates;
      const fill = byDistance(home.lat, home.lon).filter((s) => !mates.includes(s));
      return mates.concat(fill.slice(0, 16 - mates.length));
    }

    // Nationals: regional qualifiers plus the strongest programs in the country.
    const qual = state.squads[sq].natQual || { team: false, regionTeams: [] };
    const slots = qual.team ? 31 : 32;
    const chosen = (qual.regionTeams || []).map((id) => pool.find((s) => s.id === id)).filter(Boolean);
    const ranked = S.poll(state, sq).map((p) => p.school).filter((s) => pool.includes(s) && !chosen.includes(s));
    return chosen.concat(ranked).slice(0, slots);
  };

  S.userEntry = function (state, meet, sq) {
    const squad = state.squads[sq];
    const school = state.school;
    const base = { id: 'user', name: school.name, short: school.short, primary: school.primary, accent: school.accent, isUser: true, strategy: squad.strategy, plans: squad.plans || {} };
    if (meet.type === 'national') {
      const qual = squad.natQual;
      if (!qual || !qual.team) {
        const indiv = qual ? squad.roster.filter((a) => qual.individuals.includes(a.id) && S.raceReady(state, a)) : [];
        if (!indiv.length) return null;
        return Object.assign(base, { scored: false, runners: indiv });
      }
    }
    return Object.assign(base, { scored: true, runners: A.lineup(squad.roster, 7, (a) => S.raceReady(state, a)) });
  };

  S.buildTeams = function (state, meet, sq) {
    const teams = S.fieldSchools(state, meet, sq).map((s) => ({
      id: s.id,
      name: s.name,
      short: s.short,
      primary: s.primary,
      accent: s.accent,
      isUser: false,
      scored: true,
      strategy: null,
      str: state.opp[sq][s.id],
      runners: S.oppRunners(state, s, sq)
    }));
    const user = S.userEntry(state, meet, sq);
    if (user) teams.push(user);
    return teams;
  };

  /* ---------- Running a meet ---------- */

  function repForPlace(type, place, nTeams) {
    if (!place) return -1;
    switch (type) {
      case 'invite': return place === 1 ? 3 : place <= 3 ? 1.5 : place <= nTeams / 2 ? 0.5 : -0.5;
      case 'conference': return place === 1 ? 6 : place === 2 ? 3 : place === 3 ? 1.5 : place <= nTeams / 2 ? 0 : -1;
      case 'regional': return place === 1 ? 7 : place === 2 ? 5 : place <= 4 ? 3 : place <= 8 ? 1 : -1;
      case 'national': return place === 1 ? 16 : place <= 4 ? 11 : place <= 10 ? 7 : place <= 20 ? 4 : 2;
      default: return 0;
    }
  }

  function summarize(sim, teams, meet, sq) {
    const shortById = {};
    teams.forEach((t) => { shortById[t.id] = t.short; });
    const user = sim.standings.find((s) => s.isUser) || null;
    const individuals = sim.finishers
      .filter((f, i) => i < 50 || f.teamId === 'user')
      .map((f) => ({
        place: f.place,
        teamPlace: f.teamPlace,
        name: A.fullName(f.runner),
        teamId: f.teamId,
        short: shortById[f.teamId],
        time: U.round(f.time, 1),
        isUser: f.teamId === 'user',
        athleteId: f.teamId === 'user' ? f.runner.id : null,
        year: f.teamId === 'user' ? f.runner.year : null,
        pr: false
      }));
    const winner = sim.standings[0] || null;
    const top = sim.finishers[0];
    return {
      squad: sq,
      standings: sim.standings.map((s) => ({
        id: s.id, name: s.name, short: s.short, primary: s.primary, accent: s.accent, isUser: s.isUser,
        score: s.score, place: s.place, places: s.places.slice(0, 7), complete: s.complete,
        spread: s.spread === null ? null : U.round(s.spread, 1)
      })),
      individuals,
      dnfs: sim.dnfs.filter((d) => d.teamId === 'user').map((d) => A.fullName(d.runner)),
      userPlace: user ? user.place : null,
      userScore: user ? user.score : null,
      userEntered: teams.some((t) => t.id === 'user'),
      individualsOnly: teams.some((t) => t.id === 'user' && t.scored === false),
      nTeams: sim.standings.length,
      winner: winner ? { id: winner.id, short: winner.short, name: winner.name, score: winner.score } : null,
      champion: top ? { name: A.fullName(top.runner), short: shortById[top.teamId], time: U.round(top.time, 1), isUser: top.teamId === 'user' } : null,
      injuries: [],
      aa: [],
      repDelta: 0
    };
  }

  // races: [{ sim, summary, jv }]. Varsity and JV racers both race (and
  // tire, and risk injury); only varsity places count toward career bests.
  function applyToRoster(state, meet, sq, races) {
    const squad = state.squads[sq];
    const raced = new Set();
    const planOf = {};
    const summaryOf = {};
    races.forEach(({ sim, summary, jv }) => sim.all.filter((e) => e.teamId === 'user').forEach((e) => {
      const a = e.runner;
      raced.add(a.id);
      planOf[a.id] = e.strategy;
      summaryOf[a.id] = summary;
      a.career.races += 1;
      if (e.dnf) return;
      const row = summary.individuals.find((r) => r.athleteId === a.id);
      if (a.pr === null || e.time < a.pr) {
        if (a.pr !== null && row) row.pr = true;
        a.pr = U.round(e.time, 1);
      }
      if (jv) return;
      if (a.career.best === null || e.place < a.career.best) a.career.best = e.place;
      if (e.place === 1) a.career.wins += 1;
      if (e.place <= 10) a.career.top10 += 1;
      if (meet.type === 'national' && e.place <= 40) {
        a.career.aa += 1;
        summary.aa.push(A.fullName(a));
      }
    }));

    // Injured runners who sat out count a missed meet (healing happens with
    // the calendar, in XC.training.heal); racers roll for new injuries.
    squad.roster.forEach((a) => {
      if (!raced.has(a.id) && a.injury > 0) a.career.missed = (a.career.missed || 0) + 1;
      if (!(a.injury > 0)) delete a.illness;
    });
    squad.roster.forEach((a) => {
      if (!raced.has(a.id)) return;
      // Individual plans change what the race costs: holding back spares
      // the legs, attacking hills doesn't.
      const cost = R.PLAN_COST[planOf[a.id]] || { fatigue: 1, injury: 1 };
      const risk = XC.training.raceInjuryRisk(a) * cost.injury;
      XC.training.afterRace(a, cost.fatigue);
      if (meet.type !== 'national' && Math.random() < risk) {
        const { what, weeks } = XC.training.rollInjury(Math.random);
        a.injury = weeks;
        a.injuryWhat = what;
        summaryOf[a.id].injuries.push({ name: A.fullName(a), out: weeks, what, weeks: true });
      }
    });
  }

  S.runMeet = function (state) {
    const meet = state.schedule[state.meetIndex];
    if (!meet.weather) meet.weather = XC.api.simulatedWeather(meet.month, meet.id);
    // Texts nobody answered expire now, and the calendar reaches race day.
    XC.texts.expire(state);
    XC.training.heal(state, 'meet');
    // Skipped the workout day: the team rested through the block.
    if (!state.training || state.training.meetIndex !== state.meetIndex || !state.training.done) {
      if (!state.training || state.training.meetIndex !== state.meetIndex) XC.training.openBlock(state);
      XC.training.restBlock(state);
    }
    const layout = XC.course.layoutFor(meet.course);
    const factor = state.programs.length === 2 ? 0.6 : 1;
    const races = [];
    const jvRaces = [];
    let repTotal = 0;

    state.programs.forEach((sq) => {
      // Both fields are set before either race, so a varsity injury
      // doesn't reshuffle who runs JV.
      const teams = S.buildTeams(state, meet, sq);
      const jvTeams = S.buildJVTeams(state, meet, sq);
      const simulate = (t) => R.simulate({ squad: sq, course: meet.course.type, climbPerKm: layout.climbPerKm, weather: meet.weather, teams: t });
      const sim = simulate(teams);
      const summary = summarize(sim, teams, meet, sq);
      const ran = [{ sim, summary, jv: false }];
      if (jvTeams) {
        const jvSim = simulate(jvTeams);
        const jvSummary = summarize(jvSim, jvTeams, meet, sq);
        jvSummary.jv = true;
        meet.jv = meet.jv || {};
        meet.jv[sq] = jvSummary;
        ran.push({ sim: jvSim, summary: jvSummary, jv: true });
        jvRaces.push({ squad: sq, sim: jvSim, teams: jvTeams, jv: true });
        if (jvSummary.userPlace === 1) S.addNews(state, `${state.school.short} ${S.squadLabel(sq).toLowerCase()} JV wins the ${S.raceNames(state, meet).jv} at the ${meet.name}.`);
      }
      applyToRoster(state, meet, sq, ran);

      let delta = 0;
      if (meet.type === 'national') {
        if (summary.userPlace) delta = repForPlace('national', summary.userPlace, summary.nTeams);
        else delta = -2;
        delta += Math.min(summary.aa.length, 3);
      } else if (summary.userEntered) {
        delta = repForPlace(meet.type, summary.userPlace, summary.nTeams);
      }
      // Spectator areas: a home crowd adds a little rep.
      if (summary.userEntered) delta += XC.facilities.homeRep(state, meet);
      // Hard difficulty: reputation is slower to earn (losses aren't softened).
      if (delta > 0) delta *= XC.difficulty.of(state).rep;
      summary.repDelta = U.round(delta * factor, 1);
      repTotal += delta * factor;

      if (meet.type === 'invite' && summary.userPlace === 1) state.squads[sq].inviteWins += 1;
      meet.results[sq] = summary;
      races.push({ squad: sq, sim, teams });
      raceNews(state, meet, sq, summary);
    });

    // JV races run after the varsity races.
    races.push(...jvRaces);
    meet.done = true;
    meet.repDelta = U.round(repTotal, 1);
    state.rep = U.round(U.clamp(state.rep + repTotal, 0, 100), 1);

    if (meet.type === 'regional') qualify(state, meet);
    if (meet.type === 'national') closeSeason(state);
    else {
      state.meetIndex += 1;
      XC.training.openBlock(state, { heal: true });
    }

    return races;
  };

  function raceNews(state, meet, sq, summary) {
    const label = S.squadLabel(sq).toLowerCase();
    const school = state.school.short;
    if (summary.winner && summary.winner.id !== 'user') {
      S.addNews(state, `${summary.winner.short} wins the ${label} title at the ${meet.name} with ${summary.winner.score} points.`);
    }
    if (summary.userPlace === 1) {
      S.addNews(state, `${school} ${label} team takes the ${meet.name} crown with ${summary.userScore} points.`);
    } else if (summary.userPlace) {
      S.addNews(state, `${school} ${label} squad finishes ${U.ordinal(summary.userPlace)} of ${summary.nTeams} at the ${meet.name}.`);
    }
    if (summary.champion) {
      S.addNews(state, `${summary.champion.name} (${summary.champion.short}) wins the ${label} individual race in ${U.formatTime(summary.champion.time)}.`);
    }
  }

  function qualify(state, meet) {
    state.programs.forEach((sq) => {
      const squad = state.squads[sq];
      const res = meet.results[sq];
      const p = res.userPlace;
      const regionTeams = res.standings.filter((s) => !s.isUser && s.complete).slice(0, 3).map((s) => s.id);
      let team = false;
      let reason = '';
      if (p && p <= 2) {
        team = true;
        reason = `Automatic bid for finishing ${U.ordinal(p)} at regionals.`;
      } else if (p === 3) {
        team = true;
        reason = 'At-large bid for finishing third at regionals.';
      } else if (p === 4 && squad.inviteWins > 0) {
        team = true;
        reason = 'At-large bid: fourth at regionals plus an invitational win.';
      }
      let individuals = [];
      if (!team) {
        individuals = res.individuals.filter((i) => i.isUser && i.place <= 10).map((i) => i.athleteId);
        reason = individuals.length
          ? `The team missed the cut, but ${individuals.length} runner${individuals.length > 1 ? 's' : ''} qualified individually with a top-10 finish.`
          : 'No bid this year. Top 3 at regionals earns a team bid; a top-10 finish sends a runner individually.';
      }
      squad.natQual = { team, individuals, reason, regionTeams };
      S.addNews(state, `${state.school.short} ${S.squadLabel(sq).toLowerCase()} team ${team ? 'punches its ticket to nationals' : 'misses the nationals field'}.`);
    });
  }

  function closeSeason(state) {
    const entry = {
      season: state.season,
      year: S.yearOf(state.season),
      repStart: state.repStart,
      repEnd: state.rep,
      squads: {}
    };
    state.programs.forEach((sq) => {
      const results = state.schedule.map((m) => {
        const r = m.results[sq];
        return { name: m.name, type: m.type, place: r ? r.userPlace : null, nTeams: r ? r.nTeams : null, score: r ? r.userScore : null };
      });
      const byType = (t) => results.find((r) => r.type === t) || {};
      const nat = state.schedule[5].results[sq];
      const roster = state.squads[sq].roster;
      const mvp = roster.toSorted((a, b) => (a.pr || 9999) - (b.pr || 9999))[0];
      entry.squads[sq] = {
        results,
        conf: byType('conference').place,
        regional: byType('regional').place,
        national: byType('national').place,
        natNote: state.squads[sq].natQual ? state.squads[sq].natQual.reason : '',
        aa: nat ? nat.aa.slice() : [],
        teamOvr: A.teamOvr(roster),
        mvp: mvp ? { name: A.fullName(mvp), pr: mvp.pr } : null
      };
    });
    state.history.push(entry);
    state.phase = 'recap';
    state.meetIndex = state.schedule.length;
  }

  /* ---------- Offseason ---------- */

  S.beginOffseason = function (state) {
    // The spring's track work becomes next fall's head start.
    if (XC.track) XC.track.settleCarry(state);
    const report = { year: S.yearOf(state.season), graduates: {}, progression: {} };
    state.programs.forEach((sq) => {
      const squad = state.squads[sq];
      const grads = squad.roster.filter((a) => a.year >= 4);
      squad.roster = squad.roster.filter((a) => a.year < 4);
      report.graduates[sq] = grads.map((a) => ({
        id: a.id, name: A.fullName(a), first: a.first, last: a.last, num: a.num, ovr: a.ovr, pot: a.pot,
        hometown: a.hometown, photo: a.photo, look: a.look, real: a.real, pr: a.pr, career: a.career, transfer: a.transfer,
        tpr: a.tpr || null
      }));
      report.progression[sq] = squad.roster
        .map((a) => {
          const yearBefore = a.year;
          const row = A.progress(a, Math.random, XC.difficulty.of(state).progress);
          a.year += 1;
          a.injury = 0;
          delete a.illness;
          a.fatigue = 0;
          a.form = 0;
          a.morale = 0;
          return Object.assign(row, { yearBefore, yearAfter: a.year });
        })
        .sort((x, y) => y.delta - x.delta);
      squad.roster.sort((x, y) => y.ovr - x.ovr);
      if (grads.length) S.addNews(state, `${state.school.short} says goodbye to ${grads.length} ${S.squadLabel(sq).toLowerCase()} senior${grads.length > 1 ? 's' : ''}.`);
    });
    state.offseason = report;
    XC.staff.endSeason(state);
    XC.facilities.collect(state);
    state.phase = 'graduation';
  };

  S.startNewSeason = function (state) {
    state.season += 1;
    if (state.rep > 80) state.rep = U.round(state.rep - 5, 1);
    else if (state.rep > 20) state.rep = U.round(state.rep - 3, 1);
    state.repStart = state.rep;
    driftOpp(state);
    state.schedule = S.buildSchedule(state);
    state.meetIndex = 0;
    state.phase = 'preseason';
    state.offseason = null;
    state.training = null;
    state.inbox = [];
    state.programs.forEach((sq) => {
      state.squads[sq].inviteWins = 0;
      state.squads[sq].natQual = null;
    });
    S.resetRecruiting(state);
    preseasonNews(state);
  };

  /* ---------- Recruiting ---------- */

  S.resetRecruiting = function (state) {
    state.recruiting = {};
    state.programs.forEach((sq) => {
      state.recruiting[sq] = { people: null, live: null, prospects: [], spins: 0 };
    });
  };

  S.makeProspect = function (state, sq, segIndex) {
    const rec = state.recruiting[sq];
    const seg = S.WHEEL[segIndex];
    const win = S.repWindow(state.rep);
    const person = (rec.people && rec.people[rec.spins]) || XC.api.localPerson(sq, Math.random, state.school);
    const used = new Set(state.squads[sq].roster.map((a) => a.num).concat(rec.prospects.map((p) => p.num)));
    let ovr;
    let pot;
    let year = 1;
    let transfer = false;
    switch (seg.key) {
      case 'walkon':
        ovr = U.randInt(win.min, win.min + 7);
        pot = A.randomPot({ A: 5, B: 20, C: 45, D: 30 });
        break;
      case 'gem':
        ovr = U.randInt(win.min, win.min + 8);
        pot = 'A';
        break;
      case 'blue':
        ovr = U.randInt(win.max - 6, win.max);
        pot = A.randomPot({ A: 35, B: 45, C: 20 });
        break;
      case 'transfer':
        ovr = U.randInt(win.min + 8, win.max);
        pot = A.randomPot({ B: 20, C: 50, D: 30 });
        year = U.randInt(2, 3);
        transfer = true;
        break;
      default:
        ovr = U.randInt(win.min + 5, win.max - 5);
        pot = A.randomPot({ A: 15, B: 40, C: 35, D: 10 });
    }
    // Medium and hard: reputation widens the pool rather than lifting it.
    if (XC.difficulty.key(state) !== 'easy') ovr = XC.difficulty.wheelOvr(state, seg.key);
    const athlete = A.create({ person, year, transfer, ovr: Math.min(ovr, 99), pot, usedNumbers: used });
    athlete.tier = seg.key;
    athlete.status = 'pending';
    XC.looks.ensure(athlete, sq);
    rec.prospects.push(athlete);
    rec.spins += 1;
    return athlete;
  };

  S.signedCount = (state, sq) => state.recruiting[sq].prospects.filter((p) => p.status === 'signed').length;
  S.openSpots = (state, sq) => S.rosterCap(state, sq) - state.squads[sq].roster.length - S.signedCount(state, sq);

  S.finishRecruiting = function (state) {
    state.programs.forEach((sq) => {
      const rec = state.recruiting[sq];
      const signed = rec.prospects.filter((p) => p.status === 'signed');
      signed.forEach((p) => {
        delete p.status;
        delete p.scout;
        state.squads[sq].roster.push(p);
      });
      if (signed.length) {
        const best = signed.toSorted((a, b) => b.ovr - a.ovr)[0];
        S.addNews(state, `${A.fullName(best)} (${best.ovr} OVR) headlines the ${state.school.short} ${S.squadLabel(sq).toLowerCase()} recruiting class.`);
      }
    });
    S.resetRecruiting(state);
    XC.staff.startSeason(state);
    state.phase = 'season';
    state.meetIndex = 0;
    XC.training.startSeason(state);
  };

  /* ---------- Save upgrades ---------- */

  // Fill in fields that older saves don't have. Safe to run on every load.
  S.migrate = function (state) {
    if (!state.homeCourse) state.homeCourse = S.newHomeCourse(Math.random, state.school);
    // Saves from before real courses got a random home course. Nothing can
    // customize it yet, so move them onto the school's real one. Meets
    // already on the schedule keep their stored course.
    const real = realVenue(state.school.id);
    if (real && state.homeCourse.courseId !== real.courseId && !state.homeCourse.custom) state.homeCourse = real;
    // A real course's terrain can be corrected after research (LaVern Gibson
    // went from flat to rolling once traced); keep the save's copy current.
    else if (real && state.homeCourse.courseId === real.courseId && !state.homeCourse.custom) state.homeCourse.type = real.type;
    state.programs.forEach((sq) => {
      const squad = state.squads[sq];
      // Real runners taken out of the game leave saves that started with them.
      if (XC.rosters && XC.rosters.isRemoved) {
        squad.roster = squad.roster.filter((a) => !(a.real && XC.rosters.isRemoved(state.school.id, sq, a.first, a.last)));
      }
      // Individual race plans, keyed by athlete. Drop runners who left.
      const ids = new Set(squad.roster.map((a) => a.id));
      squad.plans = Object.fromEntries(Object.entries(squad.plans || {}).filter(([id, plan]) => ids.has(id) && R.PLANS[plan]));
      squad.roster.forEach((a) => {
        if (typeof a.fatigue !== 'number') a.fatigue = 10;
        if (typeof a.form !== 'number') a.form = 0;
        if (typeof a.morale !== 'number') a.morale = 0;
        // Mileage conditioning (saved since the conditioning update).
        if (typeof a.base !== 'number') a.base = XC.training.baseOf(a);
      });
    });
    // Older saves took hometowns from randomuser.me, which pairs real city
    // names with random states. Swap any that aren't real for a seeded pick.
    // They also carried randomuser.me photos; generated runners now get the
    // silhouette, so drop those (real roster headshots are local files).
    const fixPerson = (p) => {
      if (p && /randomuser\.me/.test(p.photo || '')) p.photo = null;
      // Real roster athletes keep their hometowns as listed.
      if (!p || p.real || XC.places.isReal(p.hometown)) return;
      const seed = `${p.id || ''}|${p.first || ''}|${p.last || ''}|${p.hometown || ''}`;
      p.hometown = XC.places.hometown(U.mulberry32(U.hash(seed)), state.school);
    };
    state.programs.forEach((sq) => {
      state.squads[sq].roster.forEach(fixPerson);
      // Real athletes pick up roster headshots added after their save began.
      state.squads[sq].roster.forEach((a) => {
        if (a.real && !a.photo && XC.rosters) a.photo = XC.rosters.photoFor(state.school.id, sq, a.first, a.last);
        if (a.real) applyRatings(a, state.school.id, sq);
      });
      const rec = state.recruiting && state.recruiting[sq];
      if (rec) {
        (rec.people || []).forEach(fixPerson);
        (rec.prospects || []).forEach(fixPerson);
      }
      const grads = state.offseason && state.offseason.graduates && state.offseason.graduates[sq];
      (grads || []).forEach(fixPerson);
      // Generated runners get a seeded look (saved since the looks update).
      state.squads[sq].roster.forEach((a) => XC.looks.ensure(a, sq));
      if (rec) (rec.prospects || []).forEach((p) => XC.looks.ensure(p, sq));
      (grads || []).forEach((g) => XC.looks.ensure(g, sq));
    });
    // Assistant coaches (saved since the staff update). Older saves get the
    // same one-assistant staff a new game starts with.
    XC.staff.ensure(state);
    // Facilities and the facilities fund (saved since the facilities update).
    XC.facilities.ensure(state);
    // Difficulty (saved since the difficulty update). Older saves played
    // like Easy, with the wheel.
    if (!XC.difficulty.LEVELS[state.difficulty]) state.difficulty = 'easy';
    if (!state.recruitMode) state.recruitMode = XC.difficulty.recruitMode(state);
    // Runner texts (saved since the texts update).
    if (!Array.isArray(state.inbox)) state.inbox = [];
    // Injuries were counted in meets before; convert each to the weeks that
    // miss the same meets, and place the save on the block's calendar.
    if (state.injuryUnits !== 'weeks') {
      if (state.training && !state.training.healedTo) state.training.healedTo = state.training.done ? 'meet' : 'workout';
      const until = XC.training.weeksUntilMeet(state);
      const from = state.phase === 'season' ? state.meetIndex : 0;
      state.programs.forEach((sq) => state.squads[sq].roster.forEach((a) => {
        if (a.injury > 0) a.injury = S.weeksForMeets(a.injury, from, until);
      }));
      state.injuryUnits = 'weeks';
    }
    // Track and field (saved since the track update).
    if (XC.track) XC.track.migrate(state);
    if (S.inSeason(state) && (!state.training || state.training.meetIndex !== state.meetIndex)) XC.training.openBlock(state);
    if (!S.inSeason(state) && state.training === undefined) state.training = null;
    if (XC.career) XC.career.migrate(state);
    return state;
  };

  /* ---------- News ---------- */

  S.addNews = function (state, text) {
    state.news.unshift(text);
    state.news = state.news.slice(0, 16);
  };

  function preseasonNews(state) {
    state.programs.forEach((sq) => {
      const top = S.poll(state, sq).slice(0, 2);
      if (top.length) {
        S.addNews(state, `Preseason poll: ${top[0].school.short} opens No. 1 in the ${S.squadLabel(sq).toLowerCase()} rankings, ${top[1].school.short} close behind.`);
      }
    });
  }

  XC.season = S;
})(window.XC = window.XC || {});
