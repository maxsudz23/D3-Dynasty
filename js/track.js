/* Track and field: the indoor and outdoor seasons that follow cross
   country each year. Distance events only (800 m up), the events a cross
   country team runs on the track.

   The year: cross country (phase 'season') -> recap -> indoor track
   (phase 'indoor') -> outdoor track (phase 'outdoor') -> 'trackrecap'
   after each -> graduation. Each track meet is preceded by a workout day,
   using the same training blocks as cross country (meet.gap weeks).

   - Every event has a rating: a blend of the seven ratings (the 800 leans
     on speed and kick, the 10,000 on endurance and durability). A runner's
     specialty is the event group they rate best in.
   - The coach assigns each runner up to two events per season
     (a.events[season]). Everyone healthy and not resting runs their events
     at every meet that offers them; the second race of a meet costs a
     little (doubling).
   - Times come from the event rating on a per-event scale calibrated to
     WashU's real TFRRS marks. Tactical races (slow early, fast finish)
     reward kick and race IQ.
   - Conference and NCAA meets score the top eight (10-8-6-5-4-3-2-1) as
     distance points. A season best under the NCAA cut (state.track.cuts,
     from the national list of rival runners) qualifies for nationals, where
     the top eight are All-Americans.
   - Workouts and races in track build a.trackWork; when outdoor ends it
     becomes a.carry, a head start on next fall (T.startSeason).
   Pure: no DOM. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const A = XC.athletes;
  const TR = {};

  TR.MAX_EVENTS = 2;
  TR.POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
  TR.CONF_LIMIT = 3; // entries per event per team at the conference meet
  TR.INVITE_LIMIT = 2; // rival entries per event at invitationals
  TR.CARRY_FULL = 12; // track work (stimulus) that earns a full carryover

  TR.SEASONS = {
    indoor: { label: 'Indoor track', short: 'Indoor', surface: '200 m banked oval', lap: 200 },
    outdoor: { label: 'Outdoor track', short: 'Outdoor', surface: '400 m oval', lap: 400 }
  };

  /* ---------- Events ---------- */

  // Rating blends per event group (each sums to 1).
  TR.GROUPS = {
    800: { spd: 0.4, kck: 0.3, end: 0.1, iq: 0.1, mnt: 0.1 },
    mile: { spd: 0.3, end: 0.25, kck: 0.2, iq: 0.1, mnt: 0.1, dur: 0.05 },
    '3k': { end: 0.35, spd: 0.22, kck: 0.13, iq: 0.1, mnt: 0.1, dur: 0.1 },
    '5k': { end: 0.45, spd: 0.1, kck: 0.1, iq: 0.1, mnt: 0.1, dur: 0.15 },
    '10k': { end: 0.5, dur: 0.2, mnt: 0.15, iq: 0.1, spd: 0.05 },
    steeple: { end: 0.35, hil: 0.2, spd: 0.15, dur: 0.15, iq: 0.1, mnt: 0.05 }
  };

  TR.SPECIALTIES = {
    800: { label: '800 runner', note: 'Raw speed and a big kick. Built for two laps.' },
    mile: { label: 'Miler', note: 'Speed with enough strength to hold it. The 1500 and the mile.' },
    '5k': { label: '5K runner', note: 'Aerobic strength with some pop. The 3000 and 5000.' },
    '10k': { label: '10K runner', note: 'A durable grinder who gets stronger every lap.' },
    steeple: { label: 'Steeplechaser', note: 'Strength over the barriers and the water jump.' }
  };

  // tactical: how tactical a race can get (slow early, fast finish).
  // slow: how much slower a fully tactical race is. fatigue: race cost as a
  // share of a cross country race.
  TR.EVENTS = {
    i800: { season: 'indoor', group: '800', meters: 800, label: '800 m', short: '800', noun: '800', tactical: 0.7, slow: 0.015, fatigue: 0.55 },
    imile: { season: 'indoor', group: 'mile', meters: 1609, label: 'Mile', short: 'Mile', noun: 'mile', tactical: 1, slow: 0.035, fatigue: 0.6 },
    i3000: { season: 'indoor', group: '3k', meters: 3000, label: '3000 m', short: '3000', noun: '3000', tactical: 0.8, slow: 0.03, fatigue: 0.75 },
    i5000: { season: 'indoor', group: '5k', meters: 5000, label: '5000 m', short: '5000', noun: '5000', tactical: 0.6, slow: 0.025, fatigue: 0.9 },
    o800: { season: 'outdoor', group: '800', meters: 800, label: '800 m', short: '800', noun: '800', tactical: 0.7, slow: 0.015, fatigue: 0.55 },
    o1500: { season: 'outdoor', group: 'mile', meters: 1500, label: '1500 m', short: '1500', noun: '1500', tactical: 1, slow: 0.035, fatigue: 0.6 },
    osc: { season: 'outdoor', group: 'steeple', meters: 3000, label: '3000 m steeplechase', short: 'Steeple', noun: 'steeple', tactical: 0.5, slow: 0.02, fatigue: 0.95, barriers: true },
    o5000: { season: 'outdoor', group: '5k', meters: 5000, label: '5000 m', short: '5000', noun: '5000', tactical: 0.6, slow: 0.025, fatigue: 0.9 },
    o10k: { season: 'outdoor', group: '10k', meters: 10000, label: '10,000 m', short: '10K', noun: '10,000', tactical: 0.4, slow: 0.02, fatigue: 1.2 }
  };
  // In running order at a meet.
  TR.SEASON_EVENTS = {
    indoor: ['i5000', 'imile', 'i800', 'i3000'],
    outdoor: ['o10k', 'osc', 'o1500', 'o800', 'o5000']
  };
  // The event that suits each specialty in each season.
  const MAIN_EVENT = {
    indoor: { 800: 'i800', mile: 'imile', '5k': 'i5000', '10k': 'i5000', steeple: 'i3000' },
    outdoor: { 800: 'o800', mile: 'o1500', '5k': 'o5000', '10k': 'o10k', steeple: 'osc' }
  };
  // NCAA championship field size per event.
  TR.NATIONAL_FIELD = { i800: 12, imile: 12, i3000: 14, i5000: 14, o800: 12, o1500: 12, osc: 14, o5000: 16, o10k: 18 };

  // Marks: seconds at an event rating of 90, and the share of that time
  // each rating point is worth. Calibrated to WashU's TFRRS bests (see
  // CLAUDE.md, Track and field). Indoor flat-track times run a touch slower.
  TR.ANCHOR = {
    M: { i800: 116, imile: 252.5, i3000: 504, i5000: 872, o800: 115.5, o1500: 233, osc: 550, o5000: 868, o10k: 1825 },
    W: { i800: 142, imile: 304.5, i3000: 595, i5000: 1025, o800: 141.5, o1500: 281, osc: 655, o5000: 1020, o10k: 2170 }
  };
  TR.PER_POINT = { M: 0.0038, W: 0.0038 };

  TR.mark = (ev, sq, eff) => TR.ANCHOR[sq][ev] * (1 + TR.PER_POINT[sq] * (90 - eff));

  // "4:08.32"; under a minute, "58.40".
  TR.fmt = function (secs) {
    if (secs === null || secs === undefined || !isFinite(secs)) return 'DNF';
    const hundredths = Math.round(secs * 100);
    const m = Math.floor(hundredths / 6000);
    const s = (hundredths - m * 6000) / 100;
    return m ? `${m}:${s.toFixed(2).padStart(5, '0')}` : s.toFixed(2);
  };

  const blend = (a, g) => Object.entries(TR.GROUPS[g]).reduce((sum, [k, w]) => sum + a.stats[k] * w, 0);

  // Specialty from the runner's profile: speed and kick against endurance
  // and durability, with strong climbers who aren't pure speed going to the
  // steeple. (Plain blends would always favor the 800 or the 10,000.)
  TR.speedIndex = (a) => (a.stats.spd + a.stats.kck) / 2 - (a.stats.end + a.stats.dur) / 2;
  TR.specialtyKey = function (a) {
    const s = a.stats;
    const idx = TR.speedIndex(a);
    if (s.hil >= Math.max(s.spd, s.end) + 5 && idx > -8 && idx < 4) return 'steeple';
    if (idx >= 7.5) return '800';
    if (idx >= 1.5) return 'mile';
    if (idx > -7) return '5k';
    return '10k';
  };
  TR.specialty = (a) => TR.SPECIALTIES[TR.specialtyKey(a)];

  // A specialist is better in their own events (and a bit in neighboring
  // ones): they've trained for them.
  TR.SPEC_BONUS = { same: 1.5, near: 0.6 };
  const SPEC_GROUPS = {
    800: { same: ['800'], near: ['mile'] },
    mile: { same: ['mile'], near: ['800', '3k'] },
    '5k': { same: ['3k', '5k'], near: ['mile', '10k', 'steeple'] },
    '10k': { same: ['10k'], near: ['5k'] },
    steeple: { same: ['steeple'], near: ['3k', '5k'] }
  };
  const specBonus = (a, g) => {
    const sp = SPEC_GROUPS[TR.specialtyKey(a)];
    return sp.same.includes(g) ? TR.SPEC_BONUS.same : sp.near.includes(g) ? TR.SPEC_BONUS.near : 0;
  };
  TR.groupRating = (a, g) => blend(a, g) + specBonus(a, g);
  TR.rating = (a, ev) => TR.groupRating(a, TR.EVENTS[ev].group);
  // Projected mark on a neutral day.
  TR.projected = (a, ev, sq) => TR.mark(ev, sq, TR.rating(a, ev));

  // Fit grade for an event, against the runner's own best event this
  // season: A is their event, D is far from it.
  TR.fit = function (a, ev) {
    const season = TR.EVENTS[ev].season;
    const best = Math.max(...TR.SEASON_EVENTS[season].map((e) => TR.rating(a, e)));
    const gap = best - TR.rating(a, ev);
    return gap <= 0.5 ? 'A' : gap <= 2.5 ? 'B' : gap <= 5 ? 'C' : 'D';
  };

  /* ---------- Event assignments ---------- */

  TR.seasonKey = (state) => (state.track && state.track.season) || 'indoor';
  TR.eventsOf = (a, key) => ((a.events && Array.isArray(a.events[key])) ? a.events[key].filter((ev) => TR.EVENTS[ev] && TR.EVENTS[ev].season === key) : []);

  // The default: the specialty's event, plus the next best if it's close.
  // Hard (no auto-assign) defaults to the specialty's event alone.
  TR.autoEvents = function (state, a, key) {
    const main = MAIN_EVENT[key][TR.specialtyKey(a)];
    if (!XC.difficulty.shows(state, 'autoEvents')) return [main];
    const ranked = TR.SEASON_EVENTS[key].toSorted((x, y) => TR.rating(a, y) - TR.rating(a, x));
    const first = ranked[0];
    const second = ranked[1];
    return TR.rating(a, first) - TR.rating(a, second) <= 3 ? [first, second] : [first];
  };

  TR.ensureEvents = function (state, a, key) {
    a.events = a.events || {};
    const valid = TR.eventsOf(a, key);
    a.events[key] = valid.length ? valid.slice(0, TR.MAX_EVENTS) : TR.autoEvents(state, a, key);
  };

  // Add or drop an event. Returns '' or why it can't change.
  TR.toggleEvent = function (state, a, ev) {
    const key = TR.EVENTS[ev].season;
    a.events = a.events || {};
    const list = TR.eventsOf(a, key);
    if (list.includes(ev)) {
      a.events[key] = list.filter((x) => x !== ev);
      return '';
    }
    if (list.length >= TR.MAX_EVENTS) return `${A.fullName(a)} already runs ${TR.MAX_EVENTS} events. Drop one first.`;
    a.events[key] = TR.SEASON_EVENTS[key].filter((x) => x === ev || list.includes(x));
    return '';
  };

  TR.autoAssignAll = function (state, sq, key) {
    state.squads[sq].roster.forEach((a) => {
      a.events = a.events || {};
      a.events[key] = TR.autoEvents(state, a, key);
    });
  };

  // Runs mostly the 800, 1500 or mile this season.
  TR.isMiddle = function (state, a) {
    const list = TR.eventsOf(a, TR.seasonKey(state));
    if (!list.length) return TR.specialtyKey(a) === '800' || TR.specialtyKey(a) === 'mile';
    return list.filter((ev) => ['800', 'mile'].includes(TR.EVENTS[ev].group)).length * 2 >= list.length;
  };

  // Sitting out the next meet (cleared after each meet).
  TR.isResting = (state, a) => !!(state.track && state.track.rest && state.track.rest[a.id]);
  TR.toggleRest = function (state, a) {
    state.track.rest = state.track.rest || {};
    if (state.track.rest[a.id]) delete state.track.rest[a.id];
    else state.track.rest[a.id] = true;
  };

  // Season best this track season.
  TR.sb = (state, a, ev) => (state.track && state.track.sb && state.track.sb[a.id] && state.track.sb[a.id][ev]) || null;
  TR.pr = (a, ev) => (a.tpr && a.tpr[ev]) || null;

  /* ---------- Rivals ---------- */

  // A rival school's distance crew for track: its cross country seven,
  // each racing their two best events of the season.
  const poolCache = new Map();
  TR.oppPool = function (state, school, sq, key) {
    const runners = XC.season.oppRunners(state, school, sq);
    const ck = `${school.id}|${sq}|${state.season}|${key}|${state.opp[sq][school.id]}`;
    if (poolCache.has(ck)) return poolCache.get(ck);
    const pool = runners.map((a) => {
      const ranked = TR.SEASON_EVENTS[key].toSorted((x, y) => TR.rating(a, y) - TR.rating(a, x));
      return { runner: a, events: ranked.slice(0, TR.MAX_EVENTS) };
    });
    if (poolCache.size > 800) poolCache.clear();
    poolCache.set(ck, pool);
    return pool;
  };

  const teamOf = (school) => ({ teamId: school.id, short: school.short });

  // Every rival entry in an event across the country, best first.
  TR.nationalList = function (state, sq, ev) {
    const key = TR.EVENTS[ev].season;
    const list = [];
    XC.schools.list.forEach((s) => {
      if (s.id === state.school.id || state.opp[sq][s.id] === undefined) return;
      TR.oppPool(state, s, sq, key).forEach((p) => {
        if (p.events.includes(ev)) list.push(Object.assign({ runner: p.runner, rating: TR.rating(p.runner, ev) + (p.runner.form || 0) }, teamOf(s)));
      });
    });
    return list.sort((x, y) => y.rating - x.rating);
  };

  // The NCAA cut: three quarters of the way down the championship field on
  // the national list of rival runners, so a qualifier has to beat most of
  // the field's expected marks.
  TR.CUT_DEPTH = 0.75;
  TR.cutsFor = function (state, sq, key) {
    const cuts = {};
    TR.SEASON_EVENTS[key].forEach((ev) => {
      const list = TR.nationalList(state, sq, ev);
      const i = Math.min(list.length - 1, Math.round(TR.NATIONAL_FIELD[ev] * TR.CUT_DEPTH) - 1);
      cuts[ev] = i >= 0 ? U.round(TR.mark(ev, sq, list[i].rating), 2) : null;
    });
    return cuts;
  };
  TR.cut = (state, sq, ev) => (state.track && state.track.cuts && state.track.cuts[sq] && state.track.cuts[sq][ev]) || null;

  /* ---------- Schedule ---------- */

  const NAMES = {
    indoor: ['Winter Classic', 'Snowflake Invitational', 'Frostbite Open', 'Midwinter Mile Night', 'Indoor Challenge', 'Polar Invitational'],
    outdoor: ['Spring Break Invitational', 'Twilight Invitational', 'Spring Classic', 'Distance Night', 'April Open']
  };
  const PLAN = {
    indoor: [
      { type: 'invite', date: 'Dec 6', month: 11, gap: 2, opener: true, events: ['imile', 'i800', 'i3000'] },
      { type: 'invite', date: 'Jan 24', month: 0, gap: 4 },
      { type: 'invite', date: 'Feb 7', month: 1, gap: 2 },
      { type: 'conference', date: 'Feb 28', month: 1, gap: 3 },
      { type: 'national', date: 'Mar 13', month: 2, gap: 2 }
    ],
    outdoor: [
      { type: 'invite', date: 'Mar 28', month: 2, gap: 2, events: ['osc', 'o1500', 'o800', 'o5000'] },
      { type: 'invite', date: 'Apr 11', month: 3, gap: 2, carnival: true },
      { type: 'invite', date: 'Apr 18', month: 3, gap: 1, events: ['o1500', 'o800', 'o5000'] },
      { type: 'conference', date: 'May 2', month: 4, gap: 2 },
      { type: 'lastchance', date: 'May 9', month: 4, gap: 1, events: ['osc', 'o1500', 'o800', 'o5000', 'o10k'] },
      { type: 'national', date: 'May 23', month: 4, gap: 2 }
    ]
  };
  TR.MEET_TYPES = {
    invite: 'Invitational',
    conference: 'Conference championship',
    lastchance: 'Last-chance qualifier',
    national: 'NCAA championship'
  };

  const hostOf = (school) => ({ id: school.id, short: school.short, name: school.name, lat: school.lat, lon: school.lon });

  TR.buildSchedule = function (state, key, rng = Math.random) {
    const home = state.school;
    const others = XC.schools.list.filter((s) => s.id !== home.id);
    const nearby = others
      .map((s) => ({ s, d: U.haversineKm(home.lat, home.lon, s.lat, s.lon) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 12)
      .map((x) => x.s);
    const names = U.shuffle(NAMES[key].slice(), rng);
    const confMates = others.filter((s) => s.conf === home.conf);
    const homeInvite = U.randInt(0, 2, rng);
    let invites = 0;
    const indoorWord = key === 'indoor' ? ' Indoor' : ' Outdoor';
    return PLAN[key].map((p, i) => {
      let host;
      let name;
      if (p.type === 'invite') {
        host = invites === homeInvite ? home : U.pick(nearby, rng);
        name = p.opener ? `${host.short} Holiday Opener` : p.carnival ? `${host.short} Distance Carnival` : `${host.short} ${names[invites]}`;
        invites += 1;
      } else if (p.type === 'conference') {
        host = confMates.length && rng() >= XC.facilities.confHostChance(state) ? U.pick(confMates, rng) : home;
        name = `${home.conf === 'Independent' ? 'Independent' : home.conf}${indoorWord} Championships`;
      } else if (p.type === 'lastchance') {
        host = U.pick(nearby.slice(0, 6), rng);
        name = `${host.short} Last Chance Qualifier`;
      } else {
        host = U.pick(others, rng);
        name = `NCAA Division III${indoorWord} Championships`;
      }
      return {
        id: `t${state.season}-${key}-m${i}`,
        index: i,
        sport: 'track',
        season: key,
        type: p.type,
        name,
        date: p.date,
        month: p.month,
        gap: p.gap,
        host: hostOf(host),
        events: TR.SEASON_EVENTS[key].filter((ev) => !p.events || p.events.includes(ev)),
        results: {},
        repDelta: null,
        done: false
      };
    });
  };

  /* ---------- Starting and ending a season ---------- */

  TR.start = function (state, key) {
    state.track = { season: key, schedule: TR.buildSchedule(state, key), cuts: {}, sb: {}, rest: {}, repStart: state.rep };
    state.programs.forEach((sq) => {
      state.track.cuts[sq] = TR.cutsFor(state, sq, key);
      state.squads[sq].roster.forEach((a) => {
        a.tpr = a.tpr || {};
        TR.ensureEvents(state, a, key);
      });
    });
    state.phase = key;
    state.meetIndex = 0;
    state.training = null;
    XC.training.openBlock(state, { heal: true });
    XC.season.addNews(state, key === 'indoor'
      ? `${state.school.short} moves inside: the ${XC.season.yearOf(state.season)}–${String(XC.season.yearOf(state.season) + 1).slice(2)} indoor track season opens at the ${state.track.schedule[0].name}.`
      : `Outdoor track opens for ${state.school.short} at the ${state.track.schedule[0].name}.`);
  };

  // A history entry for the current year (cross country closes it first).
  function yearEntry(state) {
    let entry = state.history.find((e) => e.season === state.season);
    if (!entry) {
      entry = { season: state.season, year: XC.season.yearOf(state.season), repStart: state.rep, repEnd: state.rep, squads: {} };
      state.history.push(entry);
    }
    return entry;
  }

  function finishSeason(state) {
    const key = state.track.season;
    const entry = yearEntry(state);
    entry.track = entry.track || {};
    const out = { repStart: state.track.repStart, repEnd: state.rep, squads: {} };
    state.programs.forEach((sq) => {
      const conf = state.track.schedule.find((m) => m.type === 'conference');
      const nat = state.track.schedule.find((m) => m.type === 'national');
      const cr = conf && conf.results[sq];
      const nr = nat && nat.results[sq];
      const bests = {};
      TR.SEASON_EVENTS[key].forEach((ev) => {
        let best = null;
        state.squads[sq].roster.forEach((a) => {
          const t = TR.sb(state, a, ev);
          if (t && (!best || t < best.time)) best = { name: A.fullName(a), time: t };
        });
        if (best) bests[ev] = best;
      });
      out.squads[sq] = {
        results: state.track.schedule.map((m) => {
          const r = m.results[sq];
          return { name: m.name, type: m.type, place: r ? r.userPlace : null, nTeams: r ? r.nTeams : null, pts: r ? r.userPts : null, wins: r ? r.wins : 0 };
        }),
        conf: cr ? cr.userPlace : null,
        confPts: cr ? cr.userPts : null,
        confTeams: cr ? cr.nTeams : null,
        nat: nr ? nr.userPlace : null,
        natPts: nr ? nr.userPts : null,
        aa: nr ? nr.aa.slice() : [],
        champs: nr ? nr.champs.slice() : [],
        quals: nr ? nr.entered : 0,
        bests
      };
    });
    entry.track[key] = out;
    entry.repEnd = state.rep;
    state.phase = 'trackrecap';
    state.meetIndex = state.track.schedule.length;
    state.training = null;
  }

  // From the recap: on to outdoor, or into the offseason.
  TR.continueFromRecap = function (state) {
    if (state.phase !== 'trackrecap') return;
    if (state.track.season === 'indoor') TR.start(state, 'outdoor');
    else XC.season.beginOffseason(state);
  };

  // Called as the offseason begins: the spring's work becomes a.carry.
  TR.settleCarry = function (state) {
    state.programs.forEach((sq) => state.squads[sq].roster.forEach((a) => {
      a.carry = U.round(U.clamp((a.trackWork || 0) / TR.CARRY_FULL, 0, 1.25), 2);
      delete a.trackWork;
    }));
  };

  /* ---------- Entries and fields ---------- */

  // Your entries: { [ev]: [athlete] }, plus who the conference limit left out.
  TR.userEntries = function (state, meet, sq) {
    const S = XC.season;
    const out = {};
    const left = [];
    meet.events.forEach((ev) => { out[ev] = []; });
    if (meet.type === 'national') return { entries: TR.nationalEntries(state, meet, sq), left };
    state.squads[sq].roster.forEach((a) => {
      if (!S.raceReady(state, a) || TR.isResting(state, a)) return;
      TR.eventsOf(a, meet.season).forEach((ev) => { if (out[ev]) out[ev].push(a); });
    });
    if (meet.type === 'conference') {
      meet.events.forEach((ev) => {
        const ranked = out[ev].toSorted((x, y) => (TR.sb(state, x, ev) || TR.projected(x, ev, sq) + 30) - (TR.sb(state, y, ev) || TR.projected(y, ev, sq) + 30));
        out[ev] = ranked.slice(0, TR.CONF_LIMIT);
        ranked.slice(TR.CONF_LIMIT).forEach((a) => left.push({ a, ev }));
      });
    }
    return { entries: out, left };
  };

  // Qualifiers: season bests under the cut, two events at most per runner
  // (the two furthest under).
  TR.qualifiers = function (state, sq) {
    const key = TR.seasonKey(state);
    const byRunner = [];
    state.squads[sq].roster.forEach((a) => {
      const evs = TR.SEASON_EVENTS[key]
        .filter((ev) => TR.sb(state, a, ev) && TR.cut(state, sq, ev) && TR.sb(state, a, ev) <= TR.cut(state, sq, ev))
        .sort((x, y) => TR.sb(state, a, x) / TR.cut(state, sq, x) - TR.sb(state, a, y) / TR.cut(state, sq, y))
        .slice(0, TR.MAX_EVENTS);
      if (evs.length) byRunner.push({ a, evs });
    });
    return byRunner;
  };

  TR.nationalEntries = function (state, meet, sq) {
    const out = {};
    meet.events.forEach((ev) => { out[ev] = []; });
    TR.qualifiers(state, sq).forEach(({ a, evs }) => {
      if (!XC.season.raceReady(state, a) || TR.isResting(state, a)) return;
      evs.forEach((ev) => { if (out[ev]) out[ev].push(a); });
    });
    return out;
  };

  // Rival schools at a meet.
  TR.fieldSchools = function (state, meet, sq) {
    const S = XC.season;
    if (meet.type === 'conference') return S.fieldSchools(state, meet, sq);
    const like = { id: meet.id, type: 'invite', host: meet.host };
    const rng = U.mulberry32(U.hash(`${meet.id}|${sq}|size`));
    const size = meet.type === 'lastchance' ? U.randInt(4, 6, rng) : U.randInt(6, 9, rng);
    return S.fieldSchools(state, like, sq).slice(0, size);
  };

  // Everyone in each event: { [ev]: [{ runner, teamId, short, isUser }] }.
  TR.field = function (state, meet, sq, user) {
    const field = {};
    meet.events.forEach((ev) => { field[ev] = (user[ev] || []).map((a) => ({ runner: a, teamId: 'user', short: state.school.short, isUser: true })); });
    if (meet.type === 'national') {
      meet.events.forEach((ev) => {
        const spots = Math.max(0, TR.NATIONAL_FIELD[ev] - field[ev].length);
        TR.nationalList(state, sq, ev).slice(0, spots).forEach((e) => field[ev].push({ runner: e.runner, teamId: e.teamId, short: e.short, isUser: false }));
      });
      return field;
    }
    const limit = meet.type === 'conference' ? TR.CONF_LIMIT : TR.INVITE_LIMIT;
    TR.fieldSchools(state, meet, sq).forEach((s) => {
      const pool = TR.oppPool(state, s, sq, meet.season);
      meet.events.forEach((ev) => {
        pool.filter((p) => p.events.includes(ev))
          .sort((x, y) => TR.rating(y.runner, ev) - TR.rating(x.runner, ev))
          .slice(0, limit)
          .forEach((p) => field[ev].push(Object.assign({ runner: p.runner, isUser: false }, teamOf(s))));
      });
    });
    return field;
  };

  /* ---------- Racing ---------- */

  // One race. entries: [{ runner, teamId, short, isUser, doubled }].
  // doubleCost: rating points a runner loses in their second race.
  TR.simulate = function ({ ev, sq, entries, doubleCost = 1.5, rng = Math.random }) {
    const E = TR.EVENTS[ev];
    const tac = E.tactical * rng() ** 1.4;
    const out = entries.map((en) => {
      const a = en.runner;
      const s = a.stats;
      const mnt = U.clamp(s.mnt + (a.morale || 0) * XC.race.MORALE.mnt, 1, 99);
      let eff = TR.rating(a, ev) + (a.form || 0) - XC.training.fatiguePenalty(a.fatigue || 0) + (a.morale || 0) * XC.race.MORALE.rating;
      if (en.doubled) eff -= doubleCost;
      // A sit-and-kick race rewards the kick and smart positioning.
      eff += tac * ((s.kck - 72) * 0.16 + (s.iq - 72) * 0.06);
      eff += U.gauss(0, 0.9 + ((100 - mnt) / 100) * 2.6, rng);
      if (rng() < 0.025 * (1.4 - mnt / 100)) eff -= U.randFloat(3, 8, rng);
      let fell = false;
      if (E.barriers && rng() < 0.03 * (1.3 - s.hil / 100)) {
        eff -= U.randFloat(3, 6, rng);
        fell = true;
      }
      const dnf = rng() < (E.meters >= 5000 ? 0.004 : 0.0015) + ((100 - s.dur) / 100) * 0.004;
      return Object.assign({}, en, { eff, raw: TR.mark(ev, sq, eff), dnf, fell });
    });
    const fin = out.filter((e) => !e.dnf);
    const fast = fin.length ? Math.min(...fin.map((e) => e.raw)) : 0;
    // A tactical race runs slower and bunches the field.
    fin.forEach((e) => { e.time = U.round(fast * (1 + E.slow * tac) + (e.raw - fast) * (1 - 0.45 * tac), 2); });
    fin.sort((x, y) => x.time - y.time);
    fin.forEach((e, i) => { e.place = i + 1; });
    const dnfs = out.filter((e) => e.dnf);
    dnfs.forEach((e) => { e.place = null; e.time = null; });
    return { ev, sq, tac: U.round(tac, 2), finishers: fin, dnfs, all: fin.concat(dnfs) };
  };

  function score(races, meet, state, sq) {
    const pts = {};
    const meta = {};
    races.forEach((r) => r.finishers.slice(0, 8).forEach((e, i) => {
      pts[e.teamId] = (pts[e.teamId] || 0) + TR.POINTS[i];
    }));
    races.forEach((r) => r.all.forEach((e) => { meta[e.teamId] = e.short; }));
    // Every conference team appears, scored or not.
    if (meet.type === 'conference') TR.fieldSchools(state, meet, sq).forEach((s) => { meta[s.id] = s.short; });
    meta.user = state.school.short;
    const ids = Object.keys(meta).filter((id) => meet.type === 'conference' || pts[id]);
    const standings = ids.map((id) => ({ id, short: meta[id], pts: pts[id] || 0, isUser: id === 'user' }))
      .sort((x, y) => y.pts - x.pts || (x.isUser ? -1 : 0));
    let place = 0;
    standings.forEach((s, i) => {
      if (i === 0 || s.pts !== standings[i - 1].pts) place = i + 1;
      s.place = s.pts > 0 || meet.type === 'conference' ? place : null;
    });
    return standings;
  }

  function repFor(meet, res) {
    switch (meet.type) {
      case 'invite':
      case 'lastchance':
        return Math.min(0.4, res.wins * 0.15);
      case 'conference': {
        const p = res.userPlace;
        if (!p) return 0;
        return p === 1 ? 1.2 : p === 2 ? 0.6 : p === 3 ? 0.2 : p > res.nTeams / 2 ? -0.3 : 0;
      }
      case 'national':
        return Math.min(2, res.aa.length * 0.25 + res.champs.length * 0.5);
      default: return 0;
    }
  }

  // Your racers: PRs, season bests, records, fatigue, injuries, carryover.
  function applyToRoster(state, meet, sq, races, res) {
    // Calendar year of the meet: December indoor meets fall in the fall's year.
    const year = XC.season.yearOf(state.season) + (meet.month >= 7 ? 0 : 1);
    const raced = new Map();
    races.forEach((r) => r.all.filter((e) => e.isUser).forEach((e) => {
      const a = e.runner;
      raced.set(a.id, (raced.get(a.id) || []).concat([{ ev: r.ev, e }]));
    }));
    raced.forEach((list, id) => {
      const a = list[0].e.runner;
      a.tpr = a.tpr || {};
      a.career.track = a.career.track || { races: 0, wins: 0, aa: 0, titles: 0 };
      list.forEach(({ ev, e }) => {
        a.career.track.races += 1;
        a.trackWork = U.round((a.trackWork || 0) + 0.15, 3);
        XC.training.afterRace(a, TR.EVENTS[ev].fatigue);
        if (e.dnf) return;
        const row = res.events[ev].rows.find((x) => x.athleteId === a.id);
        const sbs = state.track.sb[a.id] = state.track.sb[a.id] || {};
        const cut = TR.cut(state, sq, ev);
        if (!sbs[ev] || e.time < sbs[ev]) {
          if (cut && e.time <= cut && !(sbs[ev] && sbs[ev] <= cut) && meet.type !== 'national') res.quals.push(`${A.fullName(a)} (${TR.EVENTS[ev].short})`);
          sbs[ev] = e.time;
          if (row) row.sb = true;
        }
        if (!a.tpr[ev] || e.time < a.tpr[ev]) {
          if (a.tpr[ev] && row) row.pr = true;
          if (row && !row.pr && !a.tpr[ev]) row.first = true;
          a.tpr[ev] = e.time;
          res.prs += row && row.pr ? 1 : 0;
          const recs = state.trackRecords[sq] = state.trackRecords[sq] || {};
          if (!recs[ev] || e.time < recs[ev].time) {
            if (recs[ev]) res.records.push(`${A.fullName(a)}, ${TR.EVENTS[ev].label} ${TR.fmt(e.time)}`);
            recs[ev] = { name: A.fullName(a), time: e.time, year };
          }
        }
        if (e.place === 1) a.career.track.wins += 1;
        if (meet.type === 'national' && e.place <= 8) {
          a.career.track.aa += 1;
          if (e.place === 1) a.career.track.titles += 1;
        }
      });
    });
    // Injured runners who sat out count a missed meet; racers roll for new
    // injuries, a little less often than in cross country.
    state.squads[sq].roster.forEach((a) => {
      if (!raced.has(a.id) && a.injury > 0) a.career.missed = (a.career.missed || 0) + 1;
      if (!(a.injury > 0)) delete a.illness;
      if (!raced.has(a.id) || meet.type === 'national') return;
      const n = raced.get(a.id).length;
      const risk = XC.training.raceInjuryRisk(a) * 0.6 * n;
      if (Math.random() < risk) {
        const { what, weeks } = XC.training.rollInjury(Math.random);
        a.injury = weeks;
        a.injuryWhat = what;
        res.injuries.push({ name: A.fullName(a), out: weeks, what, weeks: true });
      }
    });
  }

  // Run the current track meet for every squad. Returns the races for the
  // race view: [{ ev, sq, sim }].
  TR.runMeet = function (state, rng = Math.random) {
    const T = XC.training;
    const meet = T.meetNow(state);
    if (!meet || meet.sport !== 'track' || meet.done) return [];
    XC.texts.expire(state);
    T.heal(state, 'meet');
    if (!state.training || state.training.meetIndex !== state.meetIndex || !state.training.done) {
      if (!state.training || state.training.meetIndex !== state.meetIndex) T.openBlock(state);
      T.restBlock(state);
    }
    const factor = state.programs.length === 2 ? 0.6 : 1;
    const doubleCost = XC.difficulty.doubleCost(state);
    const live = [];
    let repTotal = 0;
    state.programs.forEach((sq) => {
      const { entries } = TR.userEntries(state, meet, sq);
      const field = TR.field(state, meet, sq, entries);
      const count = new Map();
      const races = [];
      meet.events.forEach((ev) => {
        const list = field[ev];
        if (!list.length) return;
        list.forEach((en) => {
          const k = en.runner.id;
          en.doubled = (count.get(k) || 0) >= 1;
          count.set(k, (count.get(k) || 0) + 1);
        });
        races.push(TR.simulate({ ev, sq, entries: list, doubleCost, rng }));
      });
      const res = {
        squad: sq, events: {}, standings: null, userPlace: null, userPts: null, nTeams: 0,
        wins: 0, podiums: 0, aa: [], champs: [], quals: [], prs: 0, records: [], injuries: [], repDelta: 0,
        entered: Object.values(entries).reduce((n, l) => n + l.length, 0)
      };
      races.forEach((r) => {
        // Saved rows: the top of the field plus all of yours. Flags are only
        // stored when set, to keep the save small.
        const keep = meet.type === 'national' ? 24 : 12;
        res.events[r.ev] = {
          tac: r.tac,
          n: r.all.length,
          rows: r.all.filter((e, i) => i < keep || e.isUser).map((e) => {
            const row = { place: e.place, name: A.fullName(e.runner), teamId: e.teamId, short: e.short, time: e.time };
            if (e.isUser) Object.assign(row, { isUser: true, athleteId: e.runner.id });
            if (e.dnf) row.dnf = true;
            if (e.fell) row.fell = true;
            if (e.doubled) row.doubled = true;
            return row;
          })
        };
        r.finishers.filter((e) => e.isUser).forEach((e) => {
          if (e.place === 1) res.wins += 1;
          else if (e.place <= 3) res.podiums += 1;
          if (meet.type === 'national' && e.place <= 8) {
            res.aa.push(`${A.fullName(e.runner)} (${TR.EVENTS[r.ev].short}, ${U.ordinal(e.place)})`);
            if (e.place === 1) res.champs.push(`${A.fullName(e.runner)}, ${TR.EVENTS[r.ev].label}`);
          }
        });
        live.push({ ev: r.ev, sq, sim: r });
      });
      if (meet.type === 'conference' || meet.type === 'national') {
        res.standings = score(races, meet, state, sq);
        const me = res.standings.find((s) => s.isUser);
        res.userPts = me ? me.pts : 0;
        res.userPlace = me ? me.place : null;
        res.nTeams = res.standings.length;
      }
      applyToRoster(state, meet, sq, races, res);
      let delta = repFor(meet, res);
      delta += res.entered ? XC.facilities.homeRep(state, meet) : 0;
      if (delta > 0) delta *= XC.difficulty.of(state).rep;
      res.repDelta = U.round(delta * factor, 1);
      repTotal += delta * factor;
      meet.results[sq] = res;
      news(state, meet, sq, res, races);
    });
    meet.done = true;
    meet.repDelta = U.round(repTotal, 1);
    state.rep = U.round(U.clamp(state.rep + repTotal, 0, 100), 1);
    state.track.rest = {};
    if (meet.type === 'national') finishSeason(state);
    else {
      state.meetIndex += 1;
      T.openBlock(state, { heal: true });
    }
    return live;
  };

  function news(state, meet, sq, res, races) {
    const S = XC.season;
    const label = S.squadLabel(sq).toLowerCase();
    const school = state.school.short;
    races.forEach((r) => {
      const w = r.finishers[0];
      if (w && w.isUser) S.addNews(state, `${A.fullName(w.runner)} wins the ${label} ${TR.EVENTS[r.ev].label} at the ${meet.name} in ${TR.fmt(w.time)}.`);
    });
    if (res.standings && res.userPlace === 1) S.addNews(state, `${school} ${label} distance crew piles up ${res.userPts} points at the ${meet.name}.`);
    if (meet.type === 'national') {
      const champ = races.map((r) => r.finishers[0]).filter(Boolean)[0];
      if (champ && !champ.isUser) S.addNews(state, `${A.fullName(champ.runner)} (${champ.short}) takes the ${label} ${TR.EVENTS[races[0].ev].label} national title.`);
      if (res.aa.length) S.addNews(state, `${school} ${label} brings home ${res.aa.length} track All-American honor${res.aa.length > 1 ? 's' : ''}.`);
    }
    res.records.forEach((r) => S.addNews(state, `New ${school} ${label} school record: ${r}.`));
  }

  /* ---------- Skipping ahead ---------- */

  // Run every remaining workout day and meet this track season. Workouts
  // follow the plan on screen, or the auto plan (the staff's on hard, or
  // rest without staff).
  TR.simRest = function (state, rng = Math.random) {
    const T = XC.training;
    let guard = 0;
    while (T.isTrack(state) && guard++ < 20) {
      if (T.pending(state)) {
        const auto = XC.difficulty.shows(state, 'autoPlan');
        if (!state.training.plans && !auto && XC.staff.has(state)) {
          state.training.plans = {};
          state.programs.forEach((sq) => { state.training.plans[sq] = T.autoPlan(state, sq, rng, { staff: true }); });
        }
        if (state.training.plans || auto) T.runDay(state, rng);
      }
      TR.runMeet(state, rng);
    }
  };

  /* ---------- Saves ---------- */

  TR.migrate = function (state) {
    if (!state.trackRecords) state.trackRecords = {};
    if (state.track === undefined) state.track = null;
    // Saves from before the tutorial: tips only for what's new.
    if (!state.tutorial) state.tutorial = { on: true, seen: {}, newOnly: true };
    state.programs.forEach((sq) => state.squads[sq].roster.forEach((a) => {
      if (!a.tpr) a.tpr = {};
    }));
    // A track phase without its schedule can't continue; reopen indoor.
    if (['indoor', 'outdoor', 'trackrecap'].includes(state.phase) && !(state.track && state.track.schedule)) {
      TR.start(state, 'indoor');
    }
  };

  XC.track = TR;
})(window.XC = window.XC || {});
