/* Career mode: play one runner through four years at a D3 program. The
   game's own engine runs the team (race sims, workouts, track seasons);
   an AI head coach makes the coaching calls, and the player makes their
   runner's: effort in workouts, weekly miles, race plans, track events,
   replies to teammates' texts and what to tell the coach.

   state.mode = 'career' and state.career holds the runner's story (see
   CR.newCareer). The runner is the roster athlete with a.you = true. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const A = XC.athletes;
  const CR = {};

  CR.SAVE_VERSION = 1;

  /* ---------- Choices at signing ---------- */

  // Where you start on the team, how fast you grow, and how much the coach
  // trusts you on day one.
  CR.TYPES = {
    blue: {
      label: 'Blue chip', short: 'Blue chip',
      note: 'The top recruit in the class. You start in the top three on the team, the coach expects a lot, and everyone knows your name.',
      pot: 'B', trust: 62, followers: 420, bond: 38
    },
    recruit: {
      label: 'Recruit', short: 'Recruit',
      note: 'A solid recruit on the varsity bubble. Earn your spot in the top seven, then keep it.',
      pot: 'B', trust: 50, followers: 140, bond: 42
    },
    walkon: {
      label: 'Walk-on', short: 'Walk-on',
      note: 'Nobody recruited you. You start near the bottom of the roster, but you have the most room to grow, and a chip on your shoulder.',
      pot: 'A', trust: 34, followers: 35, bond: 45
    }
  };

  // Track focus: shapes your ratings at signing and your default events.
  CR.FOCUS = {
    800: { label: '800 meters', note: 'Two laps of speed and a big kick.', archetype: 'miler', events: { indoor: ['i800', 'imile'], outdoor: ['o800', 'o1500'] } },
    mile: { label: 'Mile and 1500', note: 'Speed with strength behind it.', archetype: 'miler', events: { indoor: ['imile', 'i3000'], outdoor: ['o1500', 'o800'] } },
    '5k': { label: '5000 meters', note: 'Aerobic strength with some pop.', archetype: 'balanced', events: { indoor: ['i5000', 'i3000'], outdoor: ['o5000', 'o1500'] } },
    '10k': { label: '10,000 meters', note: 'The grinder who gets stronger every lap.', archetype: 'grinder', events: { indoor: ['i5000'], outdoor: ['o10k', 'o5000'] } },
    steeple: { label: 'Steeplechase', note: 'Barriers, the water jump and strong legs.', archetype: 'climber', events: { indoor: ['i3000', 'i5000'], outdoor: ['osc', 'o5000'] } }
  };

  // hard: how tough exams are (0 to 1).
  CR.MAJORS = [
    { id: 'bio', label: 'Biology (pre-med)', hard: 0.9 },
    { id: 'eng', label: 'Engineering', hard: 0.95 },
    { id: 'cs', label: 'Computer science', hard: 0.8 },
    { id: 'econ', label: 'Economics', hard: 0.6 },
    { id: 'psych', label: 'Psychology', hard: 0.45 },
    { id: 'hist', label: 'History', hard: 0.4 },
    { id: 'eng-lit', label: 'English', hard: 0.4 },
    { id: 'kin', label: 'Kinesiology', hard: 0.35 },
    { id: 'poli', label: 'Political science', hard: 0.45 },
    { id: 'art', label: 'Studio art', hard: 0.3 },
    { id: 'math', label: 'Mathematics', hard: 0.85 },
    { id: 'env', label: 'Environmental studies', hard: 0.4 },
    { id: 'undecided', label: 'Undecided', hard: 0.5 }
  ];

  // Personality: a small nudge to ratings or relationships at signing.
  CR.PERSONALITIES = {
    grinder: { label: 'Grinder', note: 'Shows up every day. +3 mental toughness.', stats: { mnt: 3 } },
    student: { label: 'Student of the sport', note: 'Reads splits for fun. +3 race IQ.', stats: { iq: 3 } },
    competitor: { label: 'Competitor', note: 'Hates losing more than loves winning. +2 kick, +1 mental.', stats: { kck: 2, mnt: 1 } },
    social: { label: 'Team glue', note: 'Knows everyone’s birthday. Starts with a stronger team bond.', bond: 12 },
    scholar: { label: 'Scholar', note: 'Books first. Starts with a higher GPA.', gpa: 0.25 }
  };

  CR.RITUALS = [
    'Same breakfast every race day', 'Double-knot, then knot again', 'Lucky socks', 'Pump-up playlist, one song on repeat',
    'Pray before the gun', 'Visualize the last kilometer', 'Handshake with every teammate', 'Write a word on my wrist', 'No ritual. Just run'
  ];

  CR.ritualsFor = () => CR.RITUALS;

  /* ---------- Basics ---------- */

  CR.isCareer = (state) => !!(state && state.mode === 'career' && state.career);
  CR.you = function (state) {
    if (!CR.isCareer(state)) return null;
    const c = state.career;
    const squad = state.squads[c.sq];
    return (squad && squad.roster.find((a) => a.id === c.id)) || null;
  };
  CR.roster = (state) => state.squads[state.career.sq].roster;
  CR.teammate = (state, id) => CR.roster(state).find((a) => a.id === id) || null;
  CR.displayName = function (state) {
    const a = CR.you(state);
    if (!a) return '';
    const nick = state.career.profile.nickname;
    return nick ? `${a.first} “${nick}” ${a.last}` : A.fullName(a);
  };
  CR.coachName = (state) => `Coach ${state.career.coach.last}`;

  // Screens a coach uses. In career mode they send you to your own hub.
  CR.COACH_ONLY = ['hub', 'roster', 'wheel', 'recruit', 'training', 'meet', 'texts', 'staff', 'facilities', 'events', 'trackmeet', 'trackrecap', 'recap', 'graduation', 'progression', 'trophies'];
  CR.redirect = (name) => (CR.COACH_ONLY.includes(name) ? 'career' : name);

  const T = () => XC.training;
  const S = () => XC.season;
  const TR = () => XC.track;

  function addStat(a, k, d) {
    a.stats[k] = U.clamp(Math.round(a.stats[k] + d), 25, 99);
  }

  // Training XP on a stat, resolved into whole points like workouts do.
  function addXp(a, k, amount) {
    a.xp = a.xp || {};
    a.xp[k] = (a.xp[k] || 0) + amount;
    let gained = 0;
    while (a.xp[k] >= 1 && a.stats[k] < 99) {
      a.xp[k] -= 1;
      a.stats[k] += 1;
      gained += 1;
    }
    if (gained) A.refresh(a);
    return gained;
  }

  const clampMorale = (m) => U.round(U.clamp(m, -5, 5), 2);

  function log(state, kind, text) {
    const c = state.career;
    c.log.unshift({ season: state.season, year: S().yearOf(state.season), phase: state.phase, kind, text });
    c.log = c.log.slice(0, 120);
  }

  function award(state, text, kind = 'award') {
    const c = state.career;
    c.awards.push({ season: state.season, year: S().yearOf(state.season), classYear: (CR.you(state) || {}).year || 1, text, kind });
    log(state, 'award', text);
  }

  function coachSays(state, text) {
    const c = state.career;
    c.coachThread.push({ me: false, text, at: CR.blockKey(state) });
    c.coachThread = c.coachThread.slice(-40);
  }
  function youSay(state, text) {
    const c = state.career;
    c.coachThread.push({ me: true, text, at: CR.blockKey(state) });
    c.coachThread = c.coachThread.slice(-40);
  }

  // The coach's voice: old-school, a player's coach or a numbers person.
  CR.COACH_STYLES = {
    oldschool: { label: 'Old school', note: 'Miles make champions. Not big on excuses.' },
    players: { label: 'Player’s coach', note: 'Checks in on you. Wants you to love the sport.' },
    numbers: { label: 'Numbers coach', note: 'Lives in the spreadsheets. Trusts data over feelings.' }
  };
  function voice(state, lines) {
    return lines[state.career.coach.style] || lines.players || Object.values(lines)[0];
  }

  /* ---------- New career ---------- */

  // opts: { first, last, nickname, squad, school, type, focus, hometown,
  //   highSchool, major, number, personality, ritual, song, motto, goalText,
  //   tutorial }
  CR.newCareer = function (opts, rng = Math.random) {
    const sq = opts.squad === 'W' ? 'W' : 'M';
    const school = opts.school;
    const coachPerson = XC.api.localPerson(rng() < 0.5 ? 'M' : 'W', rng, school);
    const state = S().newGame({
      coachName: `${coachPerson.first} ${coachPerson.last}`,
      school,
      programs: [sq],
      people: {},
      difficulty: 'easy',
      recruitMode: 'wheel',
      tutorial: !!opts.tutorial
    });
    state.mode = 'career';
    const roster = state.squads[sq].roster;
    const pers = CR.PERSONALITIES[opts.personality] || null;

    // Playing as a real runner: they're already on the roster, with their
    // own ratings, class year and photo. Where they sit on the depth chart
    // decides how the coach sees them.
    const real = opts.realName ? roster.find((a) => a.real && A.fullName(a) === opts.realName) : null;
    let type;
    let focus;
    let you;
    if (real) {
      you = real;
      const rank = roster.indexOf(real);
      type = rank < 3 ? 'blue' : rank < 7 ? 'recruit' : 'walkon';
      focus = TR().specialtyKey(you);
    } else {
      type = CR.TYPES[opts.type] ? opts.type : 'recruit';
      const kind = CR.TYPES[type];
      // Starting OVR, from where this team's runners sit.
      const ovrs = roster.map((a) => a.ovr).sort((x, y) => y - x);
      const at = (i) => ovrs[U.clamp(i, 0, ovrs.length - 1)];
      let ovr;
      if (type === 'blue') ovr = Math.max(72, Math.round(U.avg([at(0), at(1), at(2)])) - 1);
      else if (type === 'recruit') ovr = Math.max(60, at(6) - 1);
      else ovr = U.clamp(at(ovrs.length - 3) - 3, 45, 70);

      focus = CR.FOCUS[opts.focus] ? opts.focus : '5k';
      const used = new Set(roster.map((a) => a.num));
      you = A.create({
        person: { first: opts.first, last: opts.last, hometown: opts.hometown || XC.places.hometown(rng, school), photo: null },
        year: 1, ovr, pot: kind.pot, rng, usedNumbers: used
      });
      // Shape the ratings until the track specialty they add up to matches the
      // focus you picked, so a 5000 runner doesn't read as an 800 runner.
      for (let tries = 0; tries < 60; tries++) {
        const shaped = A.shapeStats(ovr, rng, CR.FOCUS[focus].archetype);
        you.stats = shaped.stats;
        you.archetype = shaped.archetype;
        if (pers && pers.stats) Object.entries(pers.stats).forEach(([k, d]) => addStat(you, k, d));
        // A walk-on has something to prove.
        if (type === 'walkon') addStat(you, 'mnt', 3);
        if (TR().specialtyKey(you) === focus) break;
      }
      A.refresh(you);
    }
    const kind = CR.TYPES[type];
    // Your number: if a teammate wears it, they switch.
    const num = U.clamp(Math.round(Number(opts.number) || you.num), 0, 99);
    const holder = roster.find((a) => a.num === num);
    if (holder) holder.num = you.num;
    you.num = num;
    you.you = true;
    you.fatigue = 8;
    you.form = 0;
    you.morale = 1;
    you.tpr = {};
    you.events = { indoor: CR.FOCUS[focus].events.indoor.slice(), outdoor: CR.FOCUS[focus].events.outdoor.slice() };
    // Real runners keep their photo; everyone else gets a look.
    if (!you.real) you.look = opts.look || XC.looks.generate(you.id, sq);
    you.base = XC.training.baseOf(you);
    if (!real) roster.push(you);
    roster.sort((x, y) => y.ovr - x.ovr);
    // A returning runner already knows the coach and the team.
    const years = you.year - 1;
    // Keep room for a recruiting class.
    state.rosterCap = state.rosterCap || {};
    state.rosterCap[sq] = Math.max(S().rosterCap(state, sq), roster.length + 5);

    const major = CR.MAJORS.find((m) => m.id === opts.major) || CR.MAJORS[CR.MAJORS.length - 1];
    state.career = {
      v: CR.SAVE_VERSION,
      id: you.id,
      sq,
      type,
      real: !!real,
      startYear: you.year,
      profile: {
        nickname: (opts.nickname || '').trim(),
        highSchool: (opts.highSchool || '').trim() || 'Central High School',
        major: major.id,
        personality: pers ? opts.personality : 'grinder',
        ritual: opts.ritual || CR.RITUALS[0],
        song: (opts.song || '').trim(),
        motto: (opts.motto || '').trim(),
        focus,
        spikes: opts.spikes || 'Team colors',
        dream: (opts.dream || '').trim()
      },
      coach: { first: coachPerson.first, last: coachPerson.last, style: U.pick(Object.keys(CR.COACH_STYLES), rng) },
      // A real runner's trust follows their place on the depth chart.
      trust: U.clamp(Math.round((real ? U.clamp(64 - roster.indexOf(you) * 1.1, 34, 64) : kind.trust) + years * 5), 0, 100),
      gpa: U.round(U.clamp(3.25 + ((pers && pers.gpa) || 0) + U.gauss(0, 0.08, rng), 2.6, 3.9), 2),
      gpaHistory: [],
      study: 1,
      bond: U.clamp(kind.bond + years * 8 + ((pers && pers.bond) || 0), 0, 100),
      followers: kind.followers + years * 60,
      captain: false,
      rivalId: null,
      roommateId: null,
      partnerId: null,
      h2h: { w: 0, l: 0 },
      goal: null,
      goalHistory: [],
      flags: {},
      block: null,
      phone: [],
      coachThread: [],
      log: [],
      awards: [],
      summer: null,
      done: false
    };
    pickPeople(state, rng);
    const c = state.career;
    if (real) {
      log(state, 'start', `Started your career at ${school.name} as ${A.fullName(you)}, a ${A.yearLong(you.year).toLowerCase()}. Wearing #${you.num}.`);
      coachSays(state, voice(state, years ? {
        oldschool: `Welcome back, ${you.first}. Same rules as last year. Practice is at 7.`,
        players: `${you.first}! Good to have you back. Text me anytime this year.`,
        numbers: `Welcome back, ${you.first}. I have your numbers from last year. Let’s beat them.`
      } : {
        oldschool: `Welcome to ${school.short}, ${you.first}. Practice is at 7. Early is on time.`,
        players: `Welcome to the family, ${you.first}! Text me anytime. How you feel matters to me.`,
        numbers: `Welcome, ${you.first}. I’ll be tracking every split. Be honest with me about how you feel and the numbers will take care of themselves.`
      }));
      return state;
    }
    log(state, 'start', `Signed with ${school.name} as a ${kind.label.toLowerCase()}. Wearing #${you.num}.`);
    coachSays(state, voice(state, {
      oldschool: `Welcome to ${school.short}, ${you.first}. Practice is at 7. Early is on time.`,
      players: `Welcome to the family, ${you.first}! Text me anytime. How you feel matters to me.`,
      numbers: `Welcome, ${you.first}. I’ll be tracking every split. Be honest with me about how you feel and the numbers will take care of themselves.`
    }));
    S().addNews(state, `${school.short} lands ${A.fullName(you)}${type === 'blue' ? ', the top recruit in the class' : type === 'walkon' ? ' as a walk-on' : ''}.`);
    return state;
  };

  // Roommate (same class if possible), training partner (closest rating)
  // and rival (closest rating at the same kind of event, a little ahead).
  function pickPeople(state, rng = Math.random) {
    const c = state.career;
    const you = CR.you(state);
    const others = CR.roster(state).filter((a) => a.id !== you.id);
    if (!others.length) return;
    const has = (id) => others.some((a) => a.id === id);
    if (!has(c.rivalId)) {
      const spec = TR().specialtyKey(you);
      const scored = others.map((a) => ({ a, d: Math.abs(a.ovr - (you.ovr + 2)) + (TR().specialtyKey(a) === spec ? 0 : 3) + (a.year === 4 ? 2 : 0) }));
      scored.sort((x, y) => x.d - y.d);
      const prev = c.rivalId;
      c.rivalId = scored[0].a.id;
      c.h2h = { w: 0, l: 0 };
      if (prev) log(state, 'team', `New rival on the team: ${A.fullName(scored[0].a)}.`);
    }
    if (!has(c.roommateId)) {
      const same = others.filter((a) => a.year === you.year && a.id !== c.rivalId);
      c.roommateId = U.pick(same.length ? same : others.filter((a) => a.id !== c.rivalId), rng).id;
    }
    if (!has(c.partnerId) || c.partnerId === c.rivalId) {
      const pool = others.filter((a) => a.id !== c.rivalId && a.id !== c.roommateId);
      const list = (pool.length ? pool : others).toSorted((x, y) => Math.abs(x.ovr - you.ovr) - Math.abs(y.ovr - you.ovr));
      c.partnerId = list[0].id;
    }
  }

  /* ---------- Saves ---------- */

  CR.migrate = function (state) {
    if (!CR.isCareer(state)) return state;
    const c = state.career;
    ['phone', 'coachThread', 'log', 'awards', 'goalHistory', 'gpaHistory'].forEach((k) => { if (!Array.isArray(c[k])) c[k] = []; });
    if (!c.flags) c.flags = {};
    if (!c.h2h) c.h2h = { w: 0, l: 0 };
    if (typeof c.study !== 'number') c.study = 1;
    const you = CR.you(state);
    if (you) {
      you.you = true;
      if (!you.events) you.events = { indoor: [], outdoor: [] };
      if (!c.done) pickPeople(state);
    }
    return state;
  };

  /* ---------- The coach's depth chart ---------- */

  // How the coach ranks runners: rating, sharpness and freshness, plus how
  // much the coach trusts you.
  CR.coachScore = function (state, a) {
    const c = state.career;
    let s = a.ovr + (a.form || 0) * 0.6 - XC.training.fatiguePenalty(a.fatigue || 0);
    if (a.you) {
      s += (c.trust - 50) / 15;
      if (c.block && c.block.varsity) s += 6;
    }
    return s;
  };

  CR.setDepth = function (state) {
    const roster = CR.roster(state);
    const ready = (a) => S().raceReady(state, a);
    roster.sort((x, y) => (ready(y) - ready(x)) || (CR.coachScore(state, y) - CR.coachScore(state, x)));
    // A promised varsity spot holds even if the numbers slip after it.
    const c = state.career;
    const you = CR.you(state);
    if (c && c.block && c.block.varsity && you && ready(you)) {
      const healthy = roster.filter(ready);
      if (healthy.indexOf(you) > 6) {
        roster.splice(roster.indexOf(you), 1);
        roster.splice(roster.indexOf(healthy[6]), 0, you);
      }
    }
  };

  // Where you stand: { rank (1-based among those who can race), slot in
  // the lineup or null, ready, gapTo7 (coach-score points behind 7th) }.
  // The depth chart is re-sorted first: ratings, form, fatigue and the
  // coach's trust change during a block (workout day, texts, a promised
  // varsity spot), and race day uses the same order.
  CR.standing = function (state) {
    CR.setDepth(state);
    const you = CR.you(state);
    const roster = CR.roster(state);
    const ready = (a) => S().raceReady(state, a) && !a.benched;
    const healthy = roster.filter(ready);
    const lineup = healthy.slice(0, 7);
    const slot = lineup.indexOf(you);
    const rank = roster.indexOf(you) + 1;
    const seventh = lineup[6];
    const gap = seventh && slot === -1 ? U.round(CR.coachScore(state, seventh) - CR.coachScore(state, you), 1) : 0;
    return { rank, n: roster.length, slot: slot === -1 ? null : slot + 1, ready: ready(you), gapTo7: gap, lineup };
  };

  /* ---------- Blocks: each stretch between meets ---------- */

  CR.blockKey = (state) => `${state.season}|${state.phase}|${state.meetIndex}`;

  // A new block opens: morale drifts, unanswered texts lapse, the coach
  // sets the depth chart and plans, and new texts arrive.
  CR.ensureBlock = function (state, rng = Math.random) {
    if (!CR.isCareer(state) || state.career.done) return false;
    const c = state.career;
    const key = CR.blockKey(state);
    if (c.block && c.block.key === key) return false;
    const inSeason = XC.training.inSeason(state);
    // Last block's unanswered texts.
    c.phone.forEach((it) => {
      if (it.replied === null && !it.info && !it.expired) {
        it.expired = true;
        const tpl = CR.TEMPLATES[it.tpl];
        if (tpl && tpl.ignore) applyFx(state, it, tpl.ignore, rng);
      }
    });
    c.phone = c.phone.filter((it) => it.key === key || c.phone.indexOf(it) < 14).slice(0, 30);
    const you = CR.you(state);
    if (you) you.benched = false;
    c.block = { key, effort: null, asked: {}, niggle: null, rest: false, easy: false, push: false, varsity: false, stake: false, report: null, ineligible: false };
    if (!inSeason || !you) return true;

    CR.roster(state).forEach((a) => { a.morale = clampMorale((a.morale || 0) * 0.7); });
    // A close team keeps your spirits up; a captain lifts everyone.
    if (c.bond >= 70) you.morale = clampMorale(you.morale + 0.4);
    if (c.captain) CR.roster(state).forEach((a) => { if (!a.you) a.morale = clampMorale((a.morale || 0) + 0.2); });
    c.study = U.round(c.study * 0.6, 2);
    // Friendships and the coach's opinion settle back a little each block,
    // so they have to be kept up.
    c.bond = U.clamp(Math.round(c.bond + (50 - c.bond) * 0.05), 0, 100);
    c.trust = U.clamp(Math.round(c.trust + (50 - c.trust) * 0.03), 0, 100);

    // Grades: under 2.0 means academic ineligibility for this meet.
    if (c.gpa < 2.0) {
      c.block.ineligible = true;
      you.benched = true;
      coachSays(state, voice(state, {
        oldschool: `Compliance says your GPA is under 2.0. You’re ineligible this week. Hit the books.`,
        players: `I hate this, but your GPA dropped under 2.0, so you can’t race this week. Let’s get you to tutoring.`,
        numbers: `Your GPA is ${c.gpa.toFixed(2)}. The minimum is 2.00. You’re ineligible until it’s back up.`
      }));
      log(state, 'bad', 'Academic probation: ineligible for the next meet.');
    }

    if (!state.training || state.training.meetIndex !== state.meetIndex) XC.training.openBlock(state);
    XC.training.ensurePlans(state);
    CR.setDepth(state);
    rollTexts(state, rng);
    coachPreview(state);
    return true;
  };

  // The coach's note at the start of a block: your session and standing.
  function coachPreview(state) {
    const meet = XC.training.meetNow(state);
    if (!meet) return;
    const w = CR.plannedWorkout(state);
    const st = CR.standing(state);
    const parts = [];
    if (w) parts.push(`Workout this week: ${XC.training.describe(w)}.`);
    else if (CR.you(state).injury > 0) parts.push('Rehab and cross-training this week. Get healthy.');
    else parts.push('Easy running for you this week.');
    if (meet.sport !== 'track' && st.ready) {
      parts.push(st.slot ? `You’re in the top seven for the ${meet.name}.` : S().hasJV(meet) ? `You’ll run the JV race at the ${meet.name}.` : `You’re not in the top seven for the ${meet.name}.`);
    }
    coachSays(state, parts.join(' '));
  }

  /* ---------- Phone: texts from teammates, family and your body ---------- */

  // sender: who it's from. when(ctx) → weight (0 = can't happen now).
  // choices: { text, fx, note }. fx: see applyFx. ignore: fx if unanswered.
  CR.TEMPLATES = {
    party: {
      sender: 'mate',
      when: (x) => (x.gap >= 2 && x.meet && x.meet.type !== 'national' ? 1.2 : 0.2),
      texts: ['Party at the soccer house Friday 🎉 you in?', 'Big party on {street} this weekend. Whole team’s going (well, most of us) 👀'],
      choices: [
        { text: 'I’m in. All night 🕺', fx: { morale: 1.5, bond: 6, fatigue: 9, form: -0.8, gpa: -0.04, caught: { p: 0.3, trust: -7, note: 'Someone posted a video. Coach saw it.' } }, note: 'Great night. Rough morning.' },
        { text: 'I’ll stop by for an hour', fx: { morale: 0.7, bond: 3, fatigue: 2 }, note: 'Said hi to everyone, home by midnight.' },
        { text: 'Can’t, big week. Next time', fx: { bond: -1, fatigue: -2, study: 0.5 }, note: 'Quiet night. Got some reading done.' }
      ]
    },
    study: {
      sender: 'roommate',
      when: (x) => 1 + (x.c.gpa < 3 ? 1 : 0),
      texts: ['Library tonight? {exam} exam Thursday 📚', 'Study group for {exam} at 8. Bringing snacks.'],
      choices: [
        { text: 'Yes. Let’s lock in', fx: { study: 1.2, gpa: 0.02, bond: 2, fatigue: 1 }, note: 'Solid study session.' },
        { text: 'I’ll study solo', fx: { study: 1, gpa: 0.015 }, note: 'Headphones on, got it done.' },
        { text: 'Nah, I’m good', fx: { study: -0.5 }, note: 'Hope that exam is easy.' }
      ],
      ignore: { study: -0.3 }
    },
    gaming: {
      sender: 'mate',
      when: () => 0.8,
      texts: ['Smash tournament in the lounge at 11. Loser buys breakfast 🎮', 'Mario Kart night. We need a fourth.'],
      choices: [
        { text: 'Running it back till 3am', fx: { morale: 1, bond: 4, fatigue: 6, gpa: -0.02 }, note: 'Undefeated. Exhausted.' },
        { text: 'One round, then bed', fx: { bond: 2, fatigue: 1 }, note: 'Lost on the last lap. Asleep by midnight.' },
        { text: 'Sleeping. Long run tomorrow', fx: { fatigue: -2 }, note: 'Nine hours of sleep.' }
      ]
    },
    pickup: {
      sender: 'mate',
      when: (x) => (x.meet && x.meet.type === 'national' ? 0.2 : 0.7),
      texts: ['Pickup basketball at the rec, we need one more 🏀', 'Intramural flag football tonight, our QB is out. You have a decent arm right?'],
      choices: [
        { text: 'Lace up', fx: { morale: 1, bond: 3, injury: { p: 0.07, what: 'rolled ankle', weeks: [1, 2] } }, note: 'Hit a game winner.' },
        { text: 'I’ll just shoot around', fx: { morale: 0.4, bond: 1 }, note: 'Nothing but net. Ankles intact.' },
        { text: 'Pass. Ankles are precious', fx: {}, note: 'Smart, probably.' }
      ]
    },
    double: {
      sender: 'partner',
      when: (x) => (x.track ? 0.7 : 1) * (x.gap >= 2 ? 1 : 0.3),
      texts: ['Wanna add a 4 mile double tomorrow morning? 6:30 at the gate', 'Doing extra core and strides after practice. Join?'],
      choices: [
        { text: 'I’m in', fx: { xp: { end: 0.35, dur: 0.15 }, fatigue: 5, bond: 2 }, note: 'Extra work in the bank.' },
        { text: 'Strides only', fx: { xp: { spd: 0.2, kck: 0.1 }, fatigue: 1 }, note: 'Felt snappy.' },
        { text: 'Rest is training too', fx: { fatigue: -2 }, note: 'Feet up.' }
      ]
    },
    dinner: {
      sender: 'captain',
      when: () => 0.9,
      texts: ['Team pasta dinner at our place Thursday 🍝 BYO fork', 'Team breakfast after the long run Sunday. Pancakes on me.'],
      choices: [
        { text: 'Wouldn’t miss it', fx: { bond: 5, morale: 0.8, form: 0.2 }, note: 'Carbs and team chemistry.' },
        { text: 'I’ll bring a salad', fx: { bond: 3, morale: 0.3 }, note: 'Someone has to eat a vegetable.' },
        { text: 'Can’t make it', fx: { bond: -2 }, note: 'You missed some good stories.' }
      ],
      ignore: { bond: -1 }
    },
    icebath: {
      sender: 'mate',
      when: (x) => (x.you.fatigue > 25 ? 1 : 0.5),
      texts: ['Ice bath challenge. Longest in wins, loser buys cookies 🥶', 'Cold tub after practice? Trainer says 10 minutes.'],
      choices: [
        { text: 'Accept. I’m built different', fx: { fatigue: -5, morale: 0.5, bond: 2 }, note: 'Won at 11 minutes. Can’t feel your toes.' },
        { text: 'Ten minutes, like the trainer said', fx: { fatigue: -4 }, note: 'Legs feel fresher.' },
        { text: 'Absolutely not', fx: {}, note: 'Warm and dry.' }
      ]
    },
    home: {
      sender: 'family',
      when: (x) => (x.you.year === 1 && x.state.meetIndex <= 2 && !x.track ? 1.5 : 0.4),
      texts: ['Hi sweetie! How’s school? Call us this weekend? ❤️', 'Your grandma wants to know when your next race is on the livestream 😂'],
      choices: [
        { text: 'Calling tonight ❤️', fx: { morale: 1.2 }, note: 'Feels good to hear from home.' },
        { text: 'Quick text back', fx: { morale: 0.3 }, note: 'They’re proud of you.' },
        { text: 'Too busy this week', fx: { morale: -0.4 }, note: 'Felt a little homesick later.' }
      ],
      ignore: { morale: -0.3 }
    },
    rivalry: {
      sender: 'rival',
      when: (x) => (x.meet ? 0.9 : 0),
      texts: ['Bet I beat you at {meet} 😤', 'Loser of {meet} does the dishes for a week.'],
      choices: [
        { text: 'You’re on 😈', fx: { morale: 0.5, stake: true }, note: 'Stakes are set: beat them and get a boost, lose and it stings.' },
        { text: 'Same team. Let’s both PR', fx: { bond: 3 }, note: 'Good teammate energy.' },
        { text: '🙄', fx: {}, note: 'Left on read.' }
      ]
    },
    formal: {
      sender: 'mate',
      when: (x) => (x.track ? 0.9 : 0.5),
      texts: ['Spring formal Saturday. You going? 💃', 'Semi-formal is the night before {meet}... thoughts?'],
      choices: [
        { text: 'Dancing till 1', fx: { morale: 1.5, fatigue: 5, bond: 2 }, note: 'Best night of the semester.' },
        { text: 'Going for an hour', fx: { morale: 0.6, bond: 1 }, note: 'Pictures, a dance, bed.' },
        { text: 'Skipping it', fx: { fatigue: -1 }, note: 'Early night.' }
      ]
    },
    roommate: {
      sender: 'roommate',
      when: () => 0.7,
      texts: ['Heads up, having people over late tonight. Sorry in advance 😬', 'Our room smells like old spikes. Laundry day?'],
      choices: [
        { text: 'Join the party', fx: { bond: 2, fatigue: 4 }, note: 'Fun, loud, late.' },
        { text: 'Earplugs and bed', fx: { fatigue: 1 }, note: 'Slept okay.' },
        { text: 'Can you keep it down?', fx: { bond: -1, fatigue: -1 }, note: 'They kept it down. Mostly.' }
      ]
    },
    support: {
      sender: 'mate',
      when: () => 0.6,
      texts: ['Honestly struggling lately. Can we talk tonight?', 'Rough week. My race was bad and my exam was worse. Grab food?'],
      choices: [
        { text: 'Of course. Coming over', fx: { bond: 6, mate: 2, fatigue: 2, gpa: -0.01 }, note: 'You stayed up talking. It helped them a lot.' },
        { text: 'Sending you a long text ❤️', fx: { bond: 2, mate: 1 }, note: 'They appreciated it.' },
        { text: 'Busy tonight, sorry', fx: { bond: -3, mate: -0.5 }, note: 'They seemed down at practice.' }
      ],
      ignore: { bond: -2, mate: -0.5 }
    },
    press: {
      sender: 'press',
      when: (x) => (x.last && x.last.good ? 1.6 : 0.15),
      texts: ['Hi! I write for the campus paper. Could we do a quick interview about your season? 🎤', 'The local news wants a quick clip after practice about your last race.'],
      choices: [
        { text: 'Sure! Happy to', fx: { followers: 90, morale: 0.5, gpa: -0.01 }, note: 'The story went up. People are sharing it.' },
        { text: 'Only if it’s about the team', fx: { followers: 50, bond: 3 }, note: 'You gave the team the credit.' },
        { text: 'No thanks', fx: {}, note: 'Staying focused.' }
      ]
    },
    sponsor: {
      sender: 'press',
      when: (x) => (x.c.followers >= 600 ? 0.8 : 0),
      texts: ['Hey! I run the running store downtown. Want to be in our ad? We’ll throw in a pair of trainers 👟'],
      choices: [
        { text: 'Let’s do it (checked with compliance)', fx: { followers: 140, morale: 0.8 }, note: 'Fresh shoes, and your face on a poster.' },
        { text: 'Maybe after the season', fx: {}, note: 'They’ll ask again.' }
      ]
    },
    food: {
      sender: 'roommate',
      when: () => 0.7,
      texts: ['Fried chicken night at the dining hall. Coming? 🍗', 'Late night pizza run?'],
      choices: [
        { text: 'Obviously', fx: { morale: 0.6, form: -0.15 }, note: 'Worth it.' },
        { text: 'Salmon and the salad bar', fx: { form: 0.2 }, note: 'Fuel, not food.' },
        { text: 'Already ate', fx: {}, note: '' }
      ]
    },
    midterms: {
      sender: 'roommate',
      when: (x) => ((!x.track && (x.state.meetIndex === 2 || x.state.meetIndex === 3)) || (x.state.phase === 'outdoor' && x.state.meetIndex === 1) ? 4 : 0),
      once: true,
      texts: ['Midterms next week 😩 how ready are you?', 'Our {exam} midterm is Tuesday. I’m panicking.'],
      choices: [
        { text: 'Cramming every night', fx: { exam: 2, fatigue: 5 }, note: '' },
        { text: 'Normal study schedule', fx: { exam: 1 }, note: '' },
        { text: 'Winging it', fx: { exam: 0 }, note: '' }
      ],
      ignore: { exam: 0 }
    },
    finals: {
      sender: 'roommate',
      when: (x) => ((x.state.phase === 'indoor' && x.state.meetIndex === 0) || (x.state.phase === 'outdoor' && x.state.meetIndex === 4) ? 5 : 0),
      once: true,
      texts: ['FINALS WEEK 💀 library is open 24 hours', 'Finals start Monday. Group study in the basement?'],
      choices: [
        { text: 'All-nighters if I have to', fx: { exam: 2.4, fatigue: 8, morale: -0.4 }, note: '' },
        { text: 'Steady study, sleep 8 hours', fx: { exam: 1.4 }, note: '' },
        { text: 'It’ll be fine', fx: { exam: 0 }, note: '' }
      ],
      ignore: { exam: 0 }
    },
    niggle: {
      sender: 'body',
      when: () => 0,
      texts: ['Your {part} feels tight after the long run.', 'Something in your {part} twinges on the downhill.'],
      choices: [
        { text: 'Tell Coach and see the trainer', fx: { trust: 2, rest: true, clearNiggle: true }, note: 'The trainer says rest it this week. Smart call.' },
        { text: 'Ice it and keep training', fx: { niggle: 0.25 }, note: 'Hoping it settles down.' },
        { text: 'Ignore it', fx: { niggle: 0.45 }, note: 'Running through it.' }
      ],
      ignore: { niggle: 0.45 }
    },
    flu: {
      sender: 'mate',
      when: () => 0,
      texts: ['Half the dorm has the flu 🤒 stay away from the second floor', 'Coughing all through the bus ride. Pretty sure it’s the flu.'],
      choices: [
        { text: 'Wash hands, sleep 9 hours', fx: { fatigue: -2, flu: 0.12 }, note: '' },
        { text: 'Vitamin C and hope', fx: { flu: 0.25 }, note: '' },
        { text: 'I never get sick', fx: { flu: 0.38 }, note: '' }
      ],
      ignore: { flu: 0.38 }
    }
  };

  const EXAMS = { bio: 'Orgo', eng: 'Statics', cs: 'Algorithms', econ: 'Micro', psych: 'Stats', hist: 'History', 'eng-lit': 'Lit', kin: 'Anatomy', poli: 'Poli sci', art: 'Art history', math: 'Real analysis', env: 'Ecology', undecided: 'Calc' };
  const PARTS = ['left Achilles', 'right calf', 'IT band', 'left shin', 'right hip', 'left foot', 'hamstring'];
  const STREETS = ['Forsyth', 'Main', 'College Ave', 'Elm', 'Greek Row', 'Park Street'];

  function lastResult(state) {
    const c = state.career;
    return c.lastRace && c.lastRace.key === `${state.season}|${state.phase}|${state.meetIndex - 1}` ? c.lastRace : null;
  }

  function senderFor(state, kind, rng) {
    const c = state.career;
    const you = CR.you(state);
    const pickMate = (id) => {
      const a = CR.teammate(state, id);
      return a ? { kind: 'mate', id: a.id } : null;
    };
    if (kind === 'roommate') return pickMate(c.roommateId);
    if (kind === 'partner') return pickMate(c.partnerId);
    if (kind === 'rival') return pickMate(c.rivalId);
    if (kind === 'captain') {
      const seniors = CR.roster(state).filter((a) => !a.you && a.year === 4).sort((x, y) => y.ovr - x.ovr);
      return seniors.length ? { kind: 'mate', id: seniors[0].id } : pickMate(c.roommateId);
    }
    if (kind === 'mate') {
      const others = CR.roster(state).filter((a) => a.id !== you.id);
      return others.length ? { kind: 'mate', id: U.pick(others, rng).id } : null;
    }
    if (kind === 'family') return { kind: 'family', name: 'Mom' };
    if (kind === 'press') return { kind: 'press', name: 'Unknown number' };
    if (kind === 'body') return { kind: 'body', name: 'Your body' };
    return null;
  }

  function makeItem(state, tplId, rng, extra = {}) {
    const tpl = CR.TEMPLATES[tplId];
    const sender = senderFor(state, tpl.sender, rng);
    if (!sender) return null;
    const meet = XC.training.meetNow(state);
    const c = state.career;
    return Object.assign({
      id: U.uid(),
      key: CR.blockKey(state),
      tpl: tplId,
      sender,
      variant: Math.floor(rng() * tpl.texts.length),
      vars: {
        meet: meet ? meet.name : 'the next meet',
        exam: EXAMS[c.profile.major] || 'Calc',
        part: U.pick(PARTS, rng),
        street: U.pick(STREETS, rng)
      },
      replied: null,
      note: '',
      expired: false
    }, extra);
  }

  function rollTexts(state, rng) {
    const c = state.career;
    const you = CR.you(state);
    const meet = XC.training.meetNow(state);
    const ctx = {
      state, c, you, meet,
      track: XC.training.isTrack(state),
      gap: XC.training.blockWeeks(state),
      last: lastResult(state)
    };
    const items = [];
    const seasonOnce = c.flags.once || {};
    // Your body talks first: a niggle is likelier when you're worn down.
    if (you.injury <= 0 && rng() < 0.1 + Math.max(0, (you.fatigue || 0) - 15) / 160) items.push(makeItem(state, 'niggle', rng));
    if (you.injury <= 0 && rng() < 0.12) items.push(makeItem(state, 'flu', rng));
    const weights = {};
    Object.entries(CR.TEMPLATES).forEach(([id, tpl]) => {
      const onceKey = `${state.season}|${state.phase}|${id}`;
      if (tpl.once && seasonOnce[onceKey]) return;
      const w = tpl.when(ctx);
      if (w > 0) weights[id] = w;
    });
    const n = U.randInt(2, 3, rng);
    for (let i = 0; i < n && Object.keys(weights).length; i++) {
      const id = U.weightedKey(weights, rng);
      delete weights[id];
      const it = makeItem(state, id, rng);
      if (!it) continue;
      if (CR.TEMPLATES[id].once) {
        c.flags.once = c.flags.once || {};
        c.flags.once[`${state.season}|${state.phase}|${id}`] = true;
      }
      items.push(it);
    }
    c.phone = items.filter(Boolean).concat(c.phone);
  }

  CR.messageOf = function (it) {
    const tpl = CR.TEMPLATES[it.tpl];
    if (it.info) return it.text;
    const raw = tpl.texts[it.variant] || tpl.texts[0];
    return raw.replace(/\{(\w+)\}/g, (_, k) => (it.vars[k] !== undefined ? it.vars[k] : ''));
  };
  CR.choiceText = (it, i) => CR.TEMPLATES[it.tpl].choices[i].text;
  CR.senderName = function (state, it) {
    if (it.sender.kind === 'mate') {
      const a = CR.teammate(state, it.sender.id);
      return a ? A.fullName(a) : 'A former teammate';
    }
    return it.sender.name;
  };
  CR.relationOf = function (state, id) {
    const c = state.career;
    if (id === c.rivalId) return 'Rival';
    if (id === c.roommateId) return 'Roommate';
    if (id === c.partnerId) return 'Training partner';
    return 'Teammate';
  };
  CR.unread = (state) => (CR.isCareer(state) ? state.career.phone.filter((it) => it.replied === null && !it.expired && !it.info).length : 0);

  // Apply an effect bundle to you (and the sender). Returns notes.
  function applyFx(state, it, fx, rng) {
    const c = state.career;
    const you = CR.you(state);
    const notes = [];
    if (!fx || !you) return notes;
    if (fx.morale) you.morale = clampMorale((you.morale || 0) + fx.morale);
    if (fx.fatigue) you.fatigue = U.round(U.clamp((you.fatigue || 0) + fx.fatigue, 0, 100), 1);
    if (fx.form) you.form = U.round(U.clamp((you.form || 0) + fx.form, -3, 4.5), 2);
    if (fx.gpa) c.gpa = U.round(U.clamp(c.gpa + fx.gpa, 0, 4), 2);
    if (fx.study) c.study = U.round(Math.max(0, c.study + fx.study), 2);
    if (fx.bond) c.bond = U.clamp(Math.round(c.bond + fx.bond), 0, 100);
    if (fx.trust) c.trust = U.clamp(Math.round(c.trust + fx.trust), 0, 100);
    if (fx.followers) c.followers = Math.max(0, Math.round(c.followers + fx.followers));
    if (fx.xp) Object.entries(fx.xp).forEach(([k, v]) => { if (addXp(you, k, v)) notes.push(`+1 ${A.LABELS[k]}.`); });
    if (fx.mate && it && it.sender.kind === 'mate') {
      const m = CR.teammate(state, it.sender.id);
      if (m) m.morale = clampMorale((m.morale || 0) + fx.mate);
    }
    if (fx.rest && c.block) c.block.rest = true;
    if (fx.clearNiggle && c.block) c.block.niggle = null;
    if (fx.niggle && c.block) c.block.niggle = { p: fx.niggle, part: it ? it.vars.part : 'leg' };
    if (fx.stake && c.block) c.block.stake = true;
    if (fx.injury && you.injury <= 0 && rng() < fx.injury.p) {
      const weeks = U.randInt(fx.injury.weeks[0], fx.injury.weeks[1], rng);
      you.injury = weeks;
      you.injuryWhat = fx.injury.what;
      notes.push(`Ouch: ${fx.injury.what}. Out about ${weeks} week${weeks > 1 ? 's' : ''}.`);
      log(state, 'bad', `Hurt off the course: ${fx.injury.what}, ${weeks} week${weeks > 1 ? 's' : ''}.`);
    }
    if (typeof fx.flu === 'number' && you.injury <= 0) {
      if (rng() < fx.flu) {
        const weeks = U.randInt(1, 2, rng);
        you.injury = weeks;
        you.illness = 'flu';
        notes.push(`You caught it. Out ${weeks} week${weeks > 1 ? 's' : ''} with the flu.`);
        log(state, 'bad', 'Caught the flu.');
      } else notes.push('You dodged it.');
    }
    if (fx.caught && rng() < fx.caught.p) {
      c.trust = U.clamp(Math.round(c.trust + fx.caught.trust), 0, 100);
      notes.push(fx.caught.note);
      coachSays(state, voice(state, {
        oldschool: 'Saw the video. You want to be good or you want to be popular? Pick one.',
        players: 'Hey, I saw the posts from the weekend. Have fun, but please take care of yourself. We need you.',
        numbers: 'Your sleep data from the weekend was not great. Neither was that video. Let’s talk.'
      }));
    }
    if (typeof fx.exam === 'number') notes.push(takeExam(state, fx.exam, rng));
    return notes;
  }

  // An exam: going to class, study habits and this block's effort against
  // the major give a term grade, which folds into a cumulative GPA (the
  // high school GPA counts as two terms), so one bad week can't sink it.
  CR.LETTERS = [[3.7, 'A'], [3.45, 'A−'], [3.15, 'B+'], [2.85, 'B'], [2.6, 'B−'], [2.3, 'C+'], [2.0, 'C'], [1.0, 'D'], [0, 'F']];
  CR.termGrade = function (state, extra, noise = 0) {
    const c = state.career;
    const major = CR.MAJORS.find((m) => m.id === c.profile.major) || CR.MAJORS[0];
    const prep = 1 + c.study + extra;
    return U.round(U.clamp(2.95 + (prep - 1.6 - major.hard * 0.6) * 0.5 + noise, 0, 4), 2);
  };
  function takeExam(state, extra, rng) {
    const c = state.career;
    const before = c.gpa;
    const points = CR.termGrade(state, extra, U.gauss(0, 0.2, rng));
    const terms = c.gpaHistory.length + 2;
    c.gpa = U.round(U.clamp((c.gpa * terms + points) / (terms + 1), 0, 4), 2);
    c.gpaHistory.push({ season: state.season, phase: state.phase, gpa: c.gpa, term: points });
    const grade = CR.LETTERS.find(([min]) => points >= min)[1];
    log(state, points >= 2.85 ? 'good' : 'bad', `Exams: got ${'AF'.includes(grade[0]) ? 'an' : 'a'} ${grade}. GPA ${c.gpa.toFixed(2)}.`);
    return `Exam grade: ${grade}. GPA ${c.gpa >= before ? 'up' : 'down'} to ${c.gpa.toFixed(2)}.`;
  }

  CR.reply = function (state, itemId, i, rng = Math.random) {
    const c = state.career;
    const it = c.phone.find((x) => x.id === itemId);
    if (!it || it.replied !== null || it.expired || it.info) return null;
    const choice = CR.TEMPLATES[it.tpl].choices[i];
    if (!choice) return null;
    it.replied = i;
    const notes = applyFx(state, it, choice.fx, rng);
    it.note = [choice.note].concat(notes).filter(Boolean).join(' ');
    return it.note;
  };

  /* ---------- Texting the coach ---------- */

  // At most two texts to the coach a block, each topic once.
  CR.COACH_LIMIT = 2;
  CR.ASKS = {
    great: { text: 'Feeling great. Ready to work 💪' },
    tired: { text: 'My legs are dead this week.' },
    hurt: { text: 'Something’s bugging me. Can I see the trainer?' },
    harder: { text: 'Can I get a tougher workout?' },
    varsity: { text: 'What do I need to do to race varsity?' },
    school: { text: 'School is crushing me this week.' },
    advice: { text: 'Any advice for race day?' },
    thanks: { text: 'Thanks for everything, Coach 🙏' }
  };

  // Available asks with why one can't be sent now ('' if it can).
  CR.asks = function (state) {
    const c = state.career;
    const b = c.block;
    const you = CR.you(state);
    const inSeason = XC.training.inSeason(state);
    const used = b ? Object.keys(b.asked).length : 0;
    const workoutDone = !XC.training.pending(state);
    const meet = XC.training.meetNow(state);
    return Object.entries(CR.ASKS).map(([id, ask]) => {
      let why = '';
      if (!inSeason || !b || c.done) why = 'Coach texts open during the season.';
      else if (b.asked[id]) why = 'Already asked this week.';
      else if (used >= CR.COACH_LIMIT) why = 'Coach is busy. Two texts a week.';
      else if (['tired', 'hurt', 'harder', 'school'].includes(id) && workoutDone) why = 'This week’s workout is done.';
      else if (id === 'varsity' && (!meet || meet.sport === 'track')) why = 'Only for cross country.';
      else if (id === 'varsity' && CR.standing(state).slot) why = 'You’re already in the top seven.';
      else if (['harder', 'great'].includes(id) && you.injury > 0) why = 'You’re hurt.';
      return { id, text: ask.text, why };
    });
  };

  // Send a text to the coach. Returns the coach's reply.
  CR.askCoach = function (state, id, rng = Math.random) {
    const ask = CR.asks(state).find((x) => x.id === id);
    if (!ask || ask.why) return null;
    const c = state.career;
    const b = c.block;
    const you = CR.you(state);
    const day = XC.training.dayFatigue(state, you);
    b.asked[id] = true;
    youSay(state, ask.text);
    let reply;
    const bump = (d) => { c.trust = U.clamp(Math.round(c.trust + d), 0, 100); };
    switch (id) {
      case 'great':
        if (day < 32) {
          bump(1);
          reply = voice(state, { oldschool: 'Good. Prove it Thursday.', players: 'Love to hear it! Let’s have a great week.', numbers: 'Your numbers agree. Green light.' });
        } else {
          bump(-1);
          reply = voice(state, { oldschool: 'You looked flat on Tuesday. Don’t be a hero.', players: 'Glad you’re feeling good, but don’t overdo it. You’ve been working hard.', numbers: `Your load says otherwise (fatigue ${Math.round(day)}). Stick to the plan.` });
        }
        break;
      case 'tired':
        if (day >= 28) {
          bump(1);
          b.easy = true;
          reply = voice(state, { oldschool: 'Fine. Cut it back this week. Back to work next week.', players: 'Thanks for telling me. We’ll take it down a notch this week.', numbers: 'Agreed, your load is high. Lighter session this week.' });
        } else {
          bump(-2);
          reply = voice(state, { oldschool: 'Everyone’s tired. Do the workout.', players: 'Hmm, you looked good this week! Let’s try the workout and see how it goes.', numbers: `Your fatigue is ${Math.round(day)}. That’s fresh. Do the workout.` });
        }
        break;
      case 'hurt':
        if (b.niggle) {
          bump(2);
          b.niggle = null;
          b.rest = true;
          reply = voice(state, { oldschool: 'Good call. Trainer, then easy running only. No heroes.', players: 'Thank you for telling me. Trainer today, rest this week. Your health comes first.', numbers: 'Caught early, a niggle costs a week. Ignored, it costs a season. Rest this week.' });
        } else {
          b.rest = true;
          reply = voice(state, { oldschool: 'Trainer didn’t find anything. Easy running this week, back at it next.', players: 'Better safe than sorry. Easy week, and tell me if anything changes.', numbers: 'Nothing on the trainer’s report. Easy week as a precaution.' });
        }
        break;
      case 'harder':
        if (day < 35 && c.trust >= 40) {
          bump(1);
          b.push = true;
          reply = voice(state, { oldschool: 'Now we’re talking. Hang with the top group.', players: 'Okay! Extra reps this week, but tell me if it’s too much.', numbers: 'Your capacity supports it. Adding volume.' });
        } else {
          reply = c.trust < 40
            ? voice(state, { oldschool: 'Earn it. Do what’s on the sheet first.', players: 'Let’s nail the plan first, then we’ll talk.', numbers: 'Show me consistency first. Then we add.' })
            : voice(state, { oldschool: 'Not this week. You’re carrying too much.', players: 'I love the hunger, but you need recovery this week.', numbers: `Not at fatigue ${Math.round(day)}. Trust the plan.` });
        }
        break;
      case 'varsity': {
        const st = CR.standing(state);
        if (c.trust >= 58 && st.gapTo7 <= 2.5 && st.ready) {
          b.varsity = true;
          CR.setDepth(state);
          reply = voice(state, { oldschool: 'You’ve earned a shot. You’re in the top seven Saturday. Don’t waste it.', players: 'You’ve been working so hard. You’re in the top seven this weekend!', numbers: 'Your workouts are close enough to the seventh man. You’re in. Make the data look smart.' });
          log(state, 'good', 'Talked your way into the varsity lineup.');
        } else {
          bump(0.5);
          const gap = Math.max(1, Math.round(st.gapTo7));
          reply = voice(state, { oldschool: `You’re about ${gap} points off the seventh spot. Beat people in workouts.`, players: `You’re close, about ${gap} points back. Stay healthy and keep stacking good weeks.`, numbers: `You’re ${gap} rating points behind seventh. Raise your fitness or my trust in you.` });
        }
        break;
      }
      case 'school':
        b.easy = true;
        c.study = U.round(c.study + 0.6, 2);
        reply = voice(state, { oldschool: 'School comes first. Lighter session this week.', players: 'Academics first, always. Lighter session, and go see your professor.', numbers: 'Stress counts as training load. Cutting your volume this week.' });
        break;
      case 'advice':
        reply = CR.coachAdvice(state);
        break;
      default:
        bump(1);
        you.morale = clampMorale((you.morale || 0) + 0.3);
        reply = voice(state, { oldschool: 'Don’t thank me. Run fast.', players: 'You make this job fun. Proud of you.', numbers: 'Appreciated. Keep logging your sleep.' });
    }
    coachSays(state, reply);
    return reply;
  };

  // The coach's tip for race day: the plan that suits you on this course.
  CR.bestPlan = function (state) {
    const meet = XC.training.meetNow(state);
    const you = CR.you(state);
    if (!meet || meet.sport === 'track' || !you) return null;
    const layout = XC.course.layoutFor(meet.course);
    const ctx = { course: meet.course.type, climbPerKm: layout.climbPerKm, weather: meet.weather };
    let best = 'even';
    let edge = 0;
    ['hard', 'neg', 'kick', 'hills'].forEach((p) => {
      const e = XC.race.planEdge(you, p, ctx);
      if (e > edge + 0.15) { edge = e; best = p; }
    });
    return { plan: best, climb: layout.climbPerKm };
  };

  CR.coachAdvice = function (state) {
    const meet = XC.training.meetNow(state);
    if (!meet) return 'Rest up.';
    if (meet.sport === 'track') {
      return voice(state, { oldschool: 'Get out well, stay out of lane two, and close.', players: 'Trust your training and enjoy it. Stay relaxed until the bell.', numbers: 'Even splits. The fastest track races are almost always even.' });
    }
    const tip = CR.bestPlan(state);
    const label = XC.race.PLANS[tip.plan].label.toLowerCase();
    const course = `${U.round(tip.climb, 1)} m of climbing per km`;
    return voice(state, {
      oldschool: `${course}. For you: ${label}. Then hurt.`,
      players: `I think ${label} suits you on this course (${course}). Have fun out there!`,
      numbers: `Modeled it: ${course}. Your profile says ${label}.`
    });
  };

  /* ---------- Workout day ---------- */

  // The session the coach has you down for this block.
  CR.plannedWorkout = function (state) {
    const plans = state.training && state.training.plans;
    const you = CR.you(state);
    if (!plans || !you) return null;
    const res = XC.training.resolve(plans[state.career.sq], you);
    return res.workout || null;
  };

  // The options for workout day and what each would do.
  CR.EFFORTS = {
    plan: { label: 'Follow the plan', note: 'Do the session as written.' },
    push: { label: 'Push it', note: 'Hang with the top group and take extra reps. More fitness, more fatigue and risk.' },
    easy: { label: 'Run it controlled', note: 'Back off the pace and volume. Less fitness, fresher legs.' },
    skip: { label: 'Skip it, easy run', note: 'An easy day instead. The coach will notice.' }
  };

  CR.workoutFor = function (state, effort) {
    const you = CR.you(state);
    const sq = state.career.sq;
    const b = state.career.block || {};
    const base = CR.plannedWorkout(state);
    if (you.injury > 0) return { mode: 'injured', workout: null };
    if (effort === 'skip' || b.rest || !base) return { mode: 'rest', workout: null };
    let push = 1;
    if (b.easy) push *= 0.72;
    if (b.push) push *= 1.15;
    if (effort === 'push') push *= 1.22;
    if (effort === 'easy') push *= 0.7;
    if (Math.abs(push - 1) < 0.01) return { mode: 'custom', workout: Object.assign({}, base) };
    const w = XC.training.recommend(state, sq, [you], { type: base.type, push });
    return { mode: 'custom', workout: w };
  };

  CR.workoutPreview = (state, effort) => XC.training.preview(state, state.career.sq, CR.you(state), CR.workoutFor(state, effort));

  // Run workout day with your choice. Returns your row of the report.
  CR.runWorkout = function (state, effort, rng = Math.random) {
    if (!XC.training.pending(state)) return null;
    const c = state.career;
    const b = c.block;
    const you = CR.you(state);
    const sq = c.sq;
    XC.training.ensurePlans(state);
    const plan = state.training.plans[sq];
    const res = CR.workoutFor(state, effort);
    plan.assign[you.id] = res.workout ? { mode: 'custom', workout: res.workout } : { mode: 'rest' };
    b.effort = effort;
    // An ignored niggle can turn into the real thing.
    if (b.niggle && res.workout && rng() < b.niggle.p) {
      const weeks = U.randInt(2, 4, rng);
      you.injury = Math.max(you.injury, weeks);
      you.injuryWhat = `${b.niggle.part} strain`;
      b.niggle = null;
      log(state, 'bad', `The ${you.injuryWhat} flared up in the workout. Out ${weeks} weeks.`);
    }
    const report = XC.training.runDay(state, rng);
    const row = report.squads[sq].find((r) => r.id === you.id);
    // How the coach reads it.
    let dt = 0;
    const excused = b.rest || b.easy || you.injury > 0;
    if (effort === 'plan') dt = 0.5;
    if (effort === 'push') dt = row && row.dnf ? -1 : 1.5;
    if (effort === 'easy' && !excused) dt = -1;
    if (effort === 'skip' && !excused) { dt = -4; c.bond = U.clamp(c.bond - 1, 0, 100); }
    c.trust = U.clamp(Math.round(c.trust + dt), 0, 100);
    b.report = { row, dt };
    // The training partner notices too.
    if (effort === 'push' && row && !row.dnf) c.bond = U.clamp(c.bond + 1, 0, 100);
    if (row && row.injury) log(state, 'bad', `Hurt in a workout: ${row.injury.what}.`);
    if (row && row.dnf) log(state, 'bad', 'Couldn’t finish the workout.');
    else if (effort === 'push' && row && row.zone) log(state, 'good', `Pushed the workout: ${row.title || 'session'}.`);
    return b.report;
  };

  // Your own weekly miles (null = the coach's call).
  CR.setMiles = function (state, miles) {
    const you = CR.you(state);
    if (!you || !XC.training.pending(state)) return;
    if (miles === null) delete you.miles;
    else you.miles = U.clamp(Math.round(miles / XC.training.MILEAGE.step) * XC.training.MILEAGE.step, 0, XC.training.MILEAGE.max);
  };

  /* ---------- Race day ---------- */

  // Your plan for the next cross country race (null = the team plan).
  CR.setPlan = function (state, plan) {
    const c = state.career;
    const squad = state.squads[c.sq];
    squad.plans = squad.plans || {};
    if (!plan || plan === 'team' || !XC.race.PLANS[plan]) delete squad.plans[c.id];
    else squad.plans[c.id] = plan;
  };
  CR.planOf = (state) => (state.squads[state.career.sq].plans || {})[state.career.id] || 'team';

  // What you're doing at this cross country meet.
  CR.xcStatus = function (state) {
    const meet = XC.training.meetNow(state);
    const you = CR.you(state);
    if (!meet || !you) return { kind: 'none' };
    if (you.benched) return { kind: 'bench', text: 'Academically ineligible this week' };
    if (!S().raceReady(state, you)) return { kind: 'injured', text: you.illness ? 'Out sick' : 'Out injured' };
    const st = CR.standing(state);
    if (meet.type === 'national') {
      const q = state.squads[state.career.sq].natQual;
      if (!q) return { kind: 'out', text: 'Not entered' };
      if (q.team) return st.slot ? { kind: 'varsity', slot: st.slot, text: `Racing nationals, #${st.slot} on the team` } : { kind: 'out', text: 'The team qualified, but you’re not in the top seven' };
      return q.individuals.includes(you.id) ? { kind: 'varsity', text: 'Racing nationals as an individual qualifier' } : { kind: 'out', text: 'Didn’t qualify for nationals' };
    }
    if (st.slot) return { kind: 'varsity', slot: st.slot, text: `Varsity, #${st.slot} on the team` };
    if (S().hasJV(meet)) return { kind: 'jv', text: 'Running the JV race' };
    return { kind: 'out', text: 'Not in the top seven for this meet' };
  };

  // Before either race runs, the coach sets the lineup.
  function preRace(state) {
    CR.setDepth(state);
    const squad = state.squads[state.career.sq];
    // The coach's team plan: even, or packing up on muddy days.
    const meet = XC.training.meetNow(state);
    squad.strategy = meet && meet.course && meet.course.type === 'mud' ? 'neg' : 'even';
  }

  function findRow(summary, id) {
    return summary ? summary.individuals.find((r) => r.athleteId === id) || null : null;
  }

  // Run the cross country meet. Returns the race-view races.
  CR.runXC = function (state, rng = Math.random) {
    const meet = XC.training.meetNow(state);
    if (!meet || meet.done || meet.sport === 'track') return [];
    const c = state.career;
    const key = CR.blockKey(state);
    const you = CR.you(state);
    preRace(state);
    const status = CR.xcStatus(state);
    const races = S().runMeet(state);
    you.benched = false;
    afterXC(state, meet, status, key, rng);
    // Show your race first, then the other one.
    const mineIdx = races.findIndex((r) => r.sim.all.some((e) => e.runner && e.runner.id === c.id));
    if (mineIdx > 0) races.unshift(races.splice(mineIdx, 1)[0]);
    return races;
  };

  function afterXC(state, meet, status, key, rng) {
    const c = state.career;
    const sq = c.sq;
    const you = CR.you(state);
    const varsity = meet.results[sq];
    const jv = meet.jv && meet.jv[sq];
    let row = findRow(varsity, c.id);
    let isJV = false;
    if (!row && jv) {
      row = findRow(jv, c.id);
      isJV = !!row;
    }
    const summary = isJV ? jv : varsity;
    const label = `${isJV ? 'JV race at the ' : ''}${meet.name}`;
    const result = { key, meet: meet.name, type: meet.type, jv: isJV, good: false };
    if (meet.type === 'conference') c.flags.confVarsity = !!row && !isJV;
    if (!row) {
      const dnf = summary && summary.dnfs.includes(A.fullName(you));
      if (dnf) {
        log(state, 'bad', `DNF at the ${label}.`);
        you.morale = clampMorale((you.morale || 0) - 1);
        coachSays(state, voice(state, { oldschool: 'You don’t step off the course. Ever. We’ll talk Monday.', players: 'Are you okay? Get checked out. We’ll figure it out together.', numbers: 'DNF. Let’s look at what happened.' }));
      } else if (status.kind !== 'none') {
        log(state, 'note', `${status.text} at the ${meet.name}.`);
      }
      c.lastRace = result;
      return;
    }
    const teamRows = summary.individuals.filter((r) => r.isUser).sort((x, y) => x.place - y.place);
    const teamRank = teamRows.findIndex((r) => r.athleteId === c.id) + 1;
    Object.assign(result, { place: row.place, time: row.time, teamRank, pr: row.pr, n: summary.individuals.length });
    let line = `${U.ordinal(row.place)} at the ${label} in ${U.formatTime(row.time)}, ${U.ordinal(teamRank)} on the team.`;
    if (row.pr) line += ' PR!';
    log(state, row.place <= 10 || row.pr ? 'good' : 'race', line);

    // Expectation: your slot in the lineup (or 8th+ for JV).
    const expected = isJV ? 1 : (status.slot || 7);
    const beat = expected - teamRank;
    let trust = 0;
    let morale = 0;
    if (beat >= 2) { trust = 2; morale = 1; } else if (beat >= 0) { trust = 1; morale = 0.4; } else if (beat <= -3) { trust = -1; morale = -0.6; }
    if (row.pr) morale += 0.5;
    if (row.place === 1) morale += 1.5;
    c.trust = U.clamp(Math.round(c.trust + trust), 0, 100);
    you.morale = clampMorale((you.morale || 0) + morale);
    const gain = Math.round(Math.max(0, 60 - row.place) * (isJV ? 0.4 : 1.6) + (row.pr ? 25 : 0) + (row.place === 1 ? 120 : 0) * (meet.type === 'national' ? 3 : 1));
    c.followers += gain;
    result.good = beat >= 1 || row.place <= 10 || row.pr;

    // Your rival, if you raced each other.
    const rival = CR.teammate(state, c.rivalId);
    const rr = rival ? findRow(summary, rival.id) : null;
    if (rr) {
      const won = row.place < rr.place;
      if (won) c.h2h.w += 1; else c.h2h.l += 1;
      result.rival = { name: A.fullName(rival), won };
      if (c.block && c.block.stake) {
        you.morale = clampMorale(you.morale + (won ? 1 : -1));
        log(state, won ? 'good' : 'bad', won ? `Won the bet against ${rival.first}.` : `Lost the bet to ${rival.first}. Dishes all week.`);
      }
    }

    // Honors.
    if (!isJV) {
      if (row.place === 1) c.flags.xcWin = true;
      if (meet.type === 'conference') {
        c.flags.confPlace = row.place;
        if (row.place === 1) award(state, `Conference champion (${S().yearOf(state.season)})`, 'title');
        if (row.place <= 14) award(state, `All-Conference, cross country (${S().yearOf(state.season)})`);
      }
      if (meet.type === 'regional') {
        c.flags.regPlace = row.place;
        if (row.place === 1) award(state, `Regional champion (${S().yearOf(state.season)})`, 'title');
        if (row.place <= 35) award(state, `All-Region, cross country (${S().yearOf(state.season)})`);
      }
      if (meet.type === 'national') {
        c.flags.natPlace = row.place;
        if (row.place === 1) award(state, `NCAA Division III cross country champion (${S().yearOf(state.season)})`, 'title');
        if (row.place <= 40) award(state, `All-American, cross country (${S().yearOf(state.season)}, ${U.ordinal(row.place)})`, 'aa');
      }
    }

    coachSays(state, reactLine(state, result, beat));
    c.lastRace = result;
    if (meet.type === 'national') settleGoal(state);
    rng();
  }

  function reactLine(state, r, beat) {
    if (r.place === 1) return voice(state, { oldschool: 'That’s a win. Enjoy it tonight. Back to work tomorrow.', players: 'YOU WON!!! I’m so proud of you!! 🎉', numbers: `A win in ${U.formatTime(r.time)}. That’s the fitness showing.` });
    if (beat >= 2) return voice(state, { oldschool: 'Now that’s racing. More of that.', players: 'What a race! You beat a lot of people today. So proud.', numbers: `You were seeded ${U.ordinal(r.teamRank + beat)} on the team and finished ${U.ordinal(r.teamRank)}. That moves my model.` });
    if (beat >= 0) return voice(state, { oldschool: 'Solid. Did your job.', players: 'Nice job today! Right where we hoped.', numbers: 'Right on projection. Good, steady work.' });
    if (beat <= -3) return voice(state, { oldschool: 'Not your day. Shake it off and show me Tuesday.', players: 'Tough one. Everyone has those. Let’s talk about it this week if you want.', numbers: 'Below projection. Could be fatigue, could be the plan. We’ll dig in.' });
    return voice(state, { oldschool: 'You can run better than that. We both know it.', players: 'Good effort out there. Keep building.', numbers: 'A little under projection. Within the noise.' });
  }

  /* ---------- Track ---------- */

  CR.trackKey = (state) => XC.track.seasonKey(state);
  CR.eventsOf = (state, key = CR.trackKey(state)) => XC.track.eventsOf(CR.you(state), key);

  // Change your events (up to two per season). Returns '' or why not.
  CR.toggleEvent = function (state, ev) {
    const you = CR.you(state);
    const key = XC.track.EVENTS[ev].season;
    const list = XC.track.eventsOf(you, key);
    if (list.includes(ev) && list.length === 1) return 'You need at least one event.';
    return XC.track.toggleEvent(state, you, ev);
  };

  // Your track meet: which of your events run here and whether you're in.
  CR.trackStatus = function (state) {
    const meet = XC.training.meetNow(state);
    const you = CR.you(state);
    if (!meet || meet.sport !== 'track' || !you) return { entries: [], text: '' };
    if (you.benched) return { entries: [], text: 'Academically ineligible this week' };
    if (!S().raceReady(state, you)) return { entries: [], text: you.illness ? 'Out sick' : 'Out injured' };
    if (XC.track.isResting(state, you)) return { entries: [], text: 'Resting this meet' };
    const { entries, left } = XC.track.userEntries(state, meet, state.career.sq);
    const mine = Object.entries(entries).filter(([, list]) => list.includes(you)).map(([ev]) => ev);
    const out = left.filter((l) => l.a === you).map((l) => l.ev);
    let text = mine.length ? `Racing the ${mine.map((ev) => XC.track.EVENTS[ev].label).join(' and ')}` : 'Not entered';
    if (meet.type === 'national' && !mine.length) text = 'No NCAA qualifying mark';
    return { entries: mine, leftOut: out, text };
  };

  CR.toggleRest = function (state) {
    const you = CR.you(state);
    if (!state.track || !you) return;
    XC.track.toggleRest(state, you);
  };

  CR.runTrack = function (state, rng = Math.random) {
    const meet = XC.training.meetNow(state);
    if (!meet || meet.done || meet.sport !== 'track') return [];
    const key = CR.blockKey(state);
    const you = CR.you(state);
    const status = CR.trackStatus(state);
    const races = XC.track.runMeet(state, rng);
    you.benched = false;
    afterTrack(state, meet, key, status);
    return races;
  };

  function afterTrack(state, meet, key, status) {
    const c = state.career;
    const res = meet.results[c.sq];
    const TRK = XC.track;
    const rows = [];
    if (res) {
      Object.entries(res.events).forEach(([ev, r]) => {
        const row = r.rows.find((x) => x.athleteId === c.id);
        if (row) rows.push({ ev, row, n: r.n });
      });
    }
    const result = { key, meet: meet.name, type: meet.type, track: true, good: false, events: [] };
    const you = CR.you(state);
    const year = S().yearOf(state.season);
    const season = TRK.SEASONS[meet.season].short;
    rows.forEach(({ ev, row, n }) => {
      const E = TRK.EVENTS[ev];
      if (row.dnf) {
        log(state, 'bad', `DNF in the ${E.label} at the ${meet.name}.`);
        return;
      }
      let line = `${U.ordinal(row.place)} of ${n} in the ${E.label} at the ${meet.name}, ${TRK.fmt(row.time)}.`;
      if (row.pr) line += ' PR!';
      if (row.fell) line += ' Took a fall.';
      const cut = TRK.cut(state, c.sq, ev);
      if (meet.type !== 'national' && cut && row.time <= cut) {
        line += ' Under the NCAA cut.';
        c.flags.ncaaCut = true;
      }
      log(state, row.place <= 3 || row.pr ? 'good' : 'race', line);
      result.events.push({ ev, place: row.place, time: row.time, pr: row.pr });
      if (row.pr || row.first) {
        const main = CR.eventsOf(state, meet.season)[0];
        if (ev === main) c.flags.tpr = true;
      }
      if (row.place <= 3 || row.pr) result.good = true;
      c.followers += Math.round(Math.max(0, 12 - row.place) * 4 + (row.pr ? 15 : 0));
      you.morale = clampMorale((you.morale || 0) + (row.place === 1 ? 1 : row.pr ? 0.4 : 0));
      if (meet.type === 'conference') {
        c.flags.trackConf = Math.min(c.flags.trackConf || 99, row.place);
        if (row.place === 1) award(state, `Conference champion, ${season.toLowerCase()} ${E.label} (${year})`, 'title');
        else if (row.place <= 3) award(state, `All-Conference, ${season.toLowerCase()} ${E.label} (${year})`);
      }
      if (meet.type === 'national') {
        c.flags.trackNat = Math.min(c.flags.trackNat || 99, row.place);
        if (row.place === 1) award(state, `NCAA champion, ${season.toLowerCase()} ${E.label} (${year})`, 'title');
        if (row.place <= 8) award(state, `All-American, ${season.toLowerCase()} ${E.label} (${year}, ${U.ordinal(row.place)})`, 'aa');
      }
    });
    if (res) res.records.filter((r) => r.includes(A.fullName(you))).forEach((r) => award(state, `School record: ${r}`, 'record'));
    if (!rows.length) log(state, 'note', `${(status && status.text) || 'Didn’t race'} at the ${meet.name}.`);
    else coachSays(state, result.good
      ? voice(state, { oldschool: 'Good racing. Recover.', players: 'Great racing today! 🎉', numbers: 'Good marks. Logged.' })
      : voice(state, { oldschool: 'Next one.', players: 'Proud of the effort. On to the next!', numbers: 'Data point recorded. On to the next one.' }));
    c.lastRace = result;
    if (state.phase === 'trackrecap') settleGoal(state);
  }

  /* ---------- Goals ---------- */

  CR.XC_GOALS = [
    { id: 'varsity', label: 'Race varsity at the conference meet', test: (f) => !!f.confVarsity },
    { id: 'allconf', label: 'All-Conference: top 14 at the conference meet', test: (f) => f.confPlace && f.confPlace <= 14 },
    { id: 'allregion', label: 'All-Region: top 35 at regionals', test: (f) => f.regPlace && f.regPlace <= 35 },
    { id: 'aa', label: 'All-American: top 40 at nationals', test: (f) => f.natPlace && f.natPlace <= 40 },
    { id: 'top10', label: 'Top 10 at nationals', test: (f) => f.natPlace && f.natPlace <= 10 },
    { id: 'champ', label: 'Win the national title', test: (f) => f.natPlace === 1 }
  ];
  CR.TRACK_GOALS = [
    { id: 'tpr', label: 'Run a PR in your main event', test: (f) => !!f.tpr },
    { id: 'confscore', label: 'Score at the conference meet (top 8)', test: (f) => f.trackConf && f.trackConf <= 8 },
    { id: 'confpodium', label: 'Conference podium (top 3)', test: (f) => f.trackConf && f.trackConf <= 3 },
    { id: 'ncaacut', label: 'Hit an NCAA qualifying mark', test: (f) => !!f.ncaaCut },
    { id: 'trackaa', label: 'Track All-American (top 8 at NCAAs)', test: (f) => f.trackNat && f.trackNat <= 8 },
    { id: 'trackchamp', label: 'Win an NCAA title', test: (f) => f.trackNat === 1 }
  ];

  CR.goalPhase = (state) => (state.phase === 'preseason' || state.phase === 'season' ? 'xc' : ['indoor', 'outdoor'].includes(state.phase) ? state.phase : null);
  const goalKey = (state) => `${state.season}|${CR.goalPhase(state)}`;

  CR.goalOptions = function (state) {
    const gp = CR.goalPhase(state);
    const you = CR.you(state);
    if (!gp || !you) return [];
    if (gp === 'xc') {
      const st = CR.standing(state);
      const start = st.rank > 7 ? 0 : you.ovr < 77 ? 1 : you.ovr < 84 ? 2 : you.ovr < 89 ? 3 : 3;
      return CR.XC_GOALS.slice(start, start + 3).map((g, i) => ({ id: g.id, label: g.label, level: start + i }));
    }
    const evs = CR.eventsOf(state, gp);
    const ratios = evs.map((ev) => {
      const cut = XC.track.cut(state, state.career.sq, ev);
      return cut ? XC.track.projected(you, ev, state.career.sq) / cut : 1.1;
    });
    const r = ratios.length ? Math.min(...ratios) : 1.1;
    const start = r > 1.05 ? 0 : r > 1.025 ? 1 : r > 1.0 ? 2 : 3;
    return CR.TRACK_GOALS.slice(start, start + 3).map((g, i) => ({ id: g.id, label: g.label, level: start + i }));
  };

  CR.currentGoal = (state) => {
    const g = state.career.goal;
    return g && g.key === goalKey(state) ? g : null;
  };

  CR.setGoal = function (state, id) {
    const opt = CR.goalOptions(state).find((g) => g.id === id);
    if (!opt || CR.currentGoal(state)) return false;
    state.career.goal = { key: goalKey(state), phase: CR.goalPhase(state), season: state.season, id: opt.id, label: opt.label, level: opt.level, status: 'open' };
    log(state, 'note', `Season goal: ${opt.label}.`);
    return true;
  };

  // Season over: did you hit your goal?
  function settleGoal(state) {
    const c = state.career;
    const g = c.goal;
    if (!g || g.status !== 'open') return;
    const list = g.phase === 'xc' ? CR.XC_GOALS : CR.TRACK_GOALS;
    const def = list.find((x) => x.id === g.id);
    const ok = def && def.test(c.flags);
    const you = CR.you(state);
    g.status = ok ? 'done' : 'missed';
    c.goalHistory.push(Object.assign({}, g));
    if (ok) {
      c.trust = U.clamp(c.trust + 2 + g.level, 0, 100);
      c.followers += 50 * (g.level + 1);
      you.morale = clampMorale((you.morale || 0) + 1);
      log(state, 'good', `Goal reached: ${g.label}.`);
    } else {
      you.morale = clampMorale((you.morale || 0) - 0.5);
      log(state, 'bad', `Goal missed: ${g.label}.`);
    }
  }

  /* ---------- Season turns ---------- */

  // Preseason: the coach recruits a class, then the season opens.
  CR.startSeason = function (state, rng = Math.random) {
    if (state.phase !== 'preseason') return;
    const sq = state.career.sq;
    const rec = state.recruiting[sq];
    const signed = [];
    for (let i = 0; i < S().SPINS; i++) {
      const p = S().makeProspect(state, sq, U.randInt(0, S().WHEEL.length - 1, rng));
      const roster = state.squads[sq].roster;
      const tenth = roster.map((a) => a.ovr).sort((x, y) => y - x)[9] || 0;
      const want = roster.length + S().signedCount(state, sq) < 14 || p.ovr >= tenth - 4 || p.pot === 'A';
      p.status = S().openSpots(state, sq) > 0 && want ? 'signed' : 'passed';
      if (p.status === 'signed') signed.push(p);
    }
    S().finishRecruiting(state);
    if (rec) state.recruiting[sq] = state.recruiting[sq] || rec;
    if (signed.length) {
      const best = signed.toSorted((x, y) => y.ovr - x.ovr)[0];
      log(state, 'team', `${CR.coachName(state)} signed ${signed.length} recruit${signed.length > 1 ? 's' : ''}. The best: ${A.fullName(best)} (${best.ovr} OVR).`);
    }
    state.career.flags = { once: state.career.flags.once || {} };
    pickPeople(state, rng);
    CR.ensureBlock(state, rng);
  };

  // Cross country recap → indoor track.
  CR.startTrack = function (state, rng = Math.random) {
    if (state.phase !== 'recap') return;
    settleGoal(state);
    XC.track.start(state, 'indoor');
    state.career.flags = { once: state.career.flags.once || {} };
    CR.ensureBlock(state, rng);
  };

  // Indoor recap → outdoor track.
  CR.startOutdoor = function (state, rng = Math.random) {
    if (state.phase !== 'trackrecap' || !state.track || state.track.season !== 'indoor') return;
    settleGoal(state);
    XC.track.start(state, 'outdoor');
    state.career.flags = { once: state.career.flags.once || {} };
    CR.ensureBlock(state, rng);
  };

  CR.atSummer = (state) => state.phase === 'trackrecap' && state.track && state.track.season === 'outdoor';

  // Summer plans: what you do between outdoor track and the next fall.
  CR.SUMMER = {
    base: { label: 'Big mileage base', note: 'High miles all summer. Endurance and durability.', stats: { end: 2, dur: 1 } },
    speed: { label: 'Speed and strength', note: 'Track sessions and the weight room. Speed and kick.', stats: { spd: 2, kck: 2 } },
    trails: { label: 'Trails and hills', note: 'Mountains and long climbs. Hills, durability and toughness.', stats: { hil: 3, dur: 1, mnt: 1 } },
    altitude: { label: 'Altitude camp', note: 'Six weeks up high. Big gains across the board, but it’s easy to overcook.', stats: { end: 2, spd: 1, mnt: 1, iq: 1 }, risk: 0.2 },
    balanced: { label: 'Balanced summer', note: 'A bit of everything and plenty of sleep.', stats: { end: 1, spd: 1, iq: 1 } },
    internship: { label: 'Internship and easy running', note: 'Build your résumé and recharge. Your GPA and spirits rise; your fitness slips a little.', stats: { end: -1 }, gpa: 0.1, morale: 2 }
  };

  // The year ends. Seniors are done; everyone else grows. Returns a report.
  CR.summer = function (state, planId, rng = Math.random) {
    if (!CR.atSummer(state)) return null;
    const c = state.career;
    const you = CR.you(state);
    settleGoal(state);
    if (you.year >= 4) {
      c.done = true;
      c.final = CR.finale(state);
      log(state, 'award', `Graduated from ${state.school.short}.`);
      return { done: true };
    }
    const plan = CR.SUMMER[planId] || CR.SUMMER.balanced;
    const before = Object.assign({}, you.stats);
    const ovrBefore = you.ovr;
    S().beginOffseason(state);
    // The summer plan on top of the usual growth.
    Object.entries(plan.stats).forEach(([k, d]) => addStat(you, k, d));
    let hurt = null;
    if (plan.risk && rng() < plan.risk) {
      const weeks = U.randInt(2, 4, rng);
      hurt = { what: 'stress reaction from altitude camp', weeks };
    }
    if (plan.gpa) c.gpa = U.round(U.clamp(c.gpa + plan.gpa, 0, 4), 2);
    A.refresh(you);
    const after = Object.assign({}, you.stats);
    // The coach keeps the staff.
    (state.staff && state.staff.coaches || []).filter((x) => x.expiring).forEach((x) => { try { XC.staff.resign(state, x.id); } catch (e) { /* over budget: let them go */ } });
    S().startNewSeason(state);
    if (plan.morale) you.morale = clampMorale(plan.morale);
    if (hurt) {
      you.injury = hurt.weeks;
      you.injuryWhat = hurt.what;
      log(state, 'bad', `Overdid it at altitude camp: ${hurt.what}, ${hurt.weeks} weeks.`);
    }
    // Captains are picked by the coach and voted on by the team.
    const wasCaptain = c.captain;
    c.captain = you.year >= 3 && c.bond >= 60 && c.trust >= 55;
    if (c.captain) award(state, `Team captain (${S().yearOf(state.season)})`, 'captain');
    else if (wasCaptain) log(state, 'note', 'Not a captain this year.');
    pickPeople(state, rng);
    c.summer = { plan: planId, before, after, ovrBefore, ovrAfter: you.ovr, hurt, year: you.year };
    log(state, 'note', `Summer: ${plan.label.toLowerCase()}. OVR ${ovrBefore} → ${you.ovr}.`);
    return c.summer;
  };

  /* ---------- The end ---------- */

  CR.finale = function (state) {
    const c = state.career;
    const you = CR.you(state);
    const count = (kind) => c.awards.filter((x) => x.kind === kind).length;
    const allconf = c.awards.filter((x) => /All-Conference|All-Region/.test(x.text)).length;
    const legacy = Math.round(count('title') * 12 + count('aa') * 8 + count('record') * 6 + count('captain') * 5 + allconf * 3
      + (you ? you.career.wins * 2 + you.career.top10 : 0) + c.goalHistory.filter((g) => g.status === 'done').length * 2
      + (c.gpa >= 3.5 ? 3 : 0));
    const title = legacy >= 80 ? 'Program legend' : legacy >= 45 ? 'All-American career' : legacy >= 22 ? 'Varsity mainstay' : legacy >= 10 ? 'Solid teammate' : 'Ran for the love of it';
    const honors = c.gpa >= 3.9 ? 'summa cum laude' : c.gpa >= 3.7 ? 'magna cum laude' : c.gpa >= 3.5 ? 'cum laude' : null;
    return {
      legacy, title, honors,
      name: CR.displayName(state),
      first: you ? you.first : '',
      ovr: you ? you.ovr : null,
      pr: you ? you.pr : null,
      tpr: you ? Object.assign({}, you.tpr) : {},
      career: you ? Object.assign({}, you.career) : null,
      gpa: c.gpa,
      h2h: Object.assign({}, c.h2h),
      rival: (CR.teammate(state, c.rivalId) || {}).first || null
    };
  };

  XC.career = CR;
})(window.XC = window.XC || {});
