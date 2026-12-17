/* Tutorial tips: the first time a screen opens, a box walks through how it
   works, one step at a time. New dynasties choose it on the setup screen;
   Settings turns it on or off and can start it over. Saves from before the
   tutorial get only the steps for what's new (track and field).

   state.tutorial = { on, seen: { [key]: true }, newOnly? }. The box sits
   outside #screen, so screen redraws leave it alone; main.js calls
   XC.tutorial.onScreen after each screen draws. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const h = U.h;

  // Steps per screen. target: a selector inside #screen to highlight.
  // track: part of the track update (shown to older saves too).
  const STEPS = {
    hub: [
      { title: 'Welcome, Coach', text: 'This is your program’s home. The big Next up block always shows what to do next: recruit, plan a workout, preview a meet. Press its button (or Enter) to move the year along.', target: '.hub-tile--next' },
      { title: 'Your program at a glance', text: 'Team OVR is the average of your top seven runners. Reputation, 0 to 100, decides how good your recruits can be. Winning raises it; it dips a little every offseason.', target: '.hub-tile--snap' },
      { title: 'The menu', text: 'The blocks scroll sideways: depth chart, schedule, texts from your runners, facilities, track & field events, the trophy case, staff and settings. Scroll, swipe or use the arrow keys.', target: '.hub-tile--roster' },
      { title: 'How a year goes', text: 'Fall is cross country: six meets from the opener to nationals. Then indoor track (December to March) and outdoor track (March to May). Seniors graduate after outdoor, everyone else grows over the summer, and you recruit a new class.' }
    ],
    'hub-track': {
      track: true,
      steps: [
        { title: 'Track season', text: 'Your team is on the track now. Every runner races up to two events. Pick them on the Track & field block, or press V.', target: '.hub-tile--events' },
        { title: 'Track counts in the fall', text: 'Workouts and races this spring carry over: runners who train through track open next cross country season sharper and keep more of their base.' }
      ]
    },
    wheel: [
      { title: 'Recruiting wheel', text: 'Each spin lands a recruit: a prospect, walk-on, transfer, hidden gem or blue chip. Sign the ones you want or pass. Signing needs an open roster spot.' },
      { title: 'Spins', text: 'Each squad gets seven spins. Better reputation lifts the recruits on every segment. Press Space to spin, or A to spin them all.' }
    ],
    recruit: [
      { title: 'Recruiting inbox', text: 'Recruits email you their PRs. Read them, ask your staff for scouting reports, then spend your official visits on the ones you want.' },
      { title: 'Visits', text: 'A visit is a pitch, not a promise. The recruit’s interest, your reputation and your staff decide whether they commit. A no tells you which school they picked.' }
    ],
    roster: [
      { title: 'Depth chart', text: 'Your top seven race in cross country, and the top five score. Reorder runners to set the lineup; injured runners are skipped automatically.' },
      { title: 'Ratings', text: 'OVR blends seven ratings, and endurance counts most. Potential (A to D) sets how much a runner grows each summer.' },
      { title: 'Track specialty', text: 'Each runner’s card shows their track specialty, worked out from their ratings: 800 runners lean on speed and kick, 10K runners on endurance and durability.', target: '.player-card', track: true }
    ],
    training: [
      { title: 'Workout day', text: 'Before every meet you plan one key session. Put runners in groups that share a workout, give anyone their own, or rest them.' },
      { title: 'Dose', text: 'Dose is a workout’s load against what each runner handles well. On target is the sweet spot. Too much piles on fatigue and injury risk, and a runner can drop out partway.' },
      { title: 'Mileage', text: 'Weekly miles build each runner’s base. More miles mean more fitness but slower recovery, and a big jump past what they’re used to risks overuse injuries.' },
      { title: 'Speed work', text: 'Speed / race pace sessions (1500, 800 and 400 pace) sharpen speed and kick. They’re the workouts your 800 and 1500 runners need on the track.', track: true },
      { title: 'Run it', text: 'Press Run workout day when you’re set. If you go straight to the meet instead, the team just rests through the block.' }
    ],
    meet: [
      { title: 'Meet preview', text: 'The course map shows the layout and the climbing. Hilly courses reward the hills rating; flat ones reward speed.' },
      { title: 'Scoring', text: 'Cross country adds up the places of your top five finishers. Lowest score wins. Your sixth and seventh runners can still push other teams’ scores back.' },
      { title: 'Race plans', text: 'Pick a team plan, and give any of your seven their own: go out hard, sit and kick, pack up, attack the hills. Working out who suits what is up to you.' }
    ],
    race: [
      { title: 'Race day', text: 'Every dot is a runner, and yours are ringed in your colors. Change the speed or skip to the finish. Team scores update as runners come through.' }
    ],
    results: [
      { title: 'Results', text: 'Team scores and every finisher. PRs, injuries and reputation changes are in the meet notes.' }
    ],
    texts: [
      { title: 'Texts', text: 'Runners text you between meets. Your reply can lift or sink their morale, rest them, or give them the workout they asked for. Unanswered texts expire when the next meet runs.' }
    ],
    staff: [
      { title: 'Assistant coaches', text: 'Assistants make sessions in their specialty count for more, cut workout injuries and can plan workouts for you. Hire between graduation and the start of the season.' }
    ],
    facilities: [
      { title: 'Facilities', text: 'The athletic department pays into this fund after every year, more for titles and All-Americans. Spend it on a training room, a better track, spectator areas or a championship-grade course.' }
    ],
    recap: [
      { title: 'Season recap', text: 'Cross country is done. Indoor track is next, then outdoor. Your reputation now shapes next year’s recruits.' }
    ],
    events: {
      track: true,
      steps: [
        { title: 'Track events', text: 'Give each runner up to two events for the season. Tap a cell to add or drop that event.', target: '.ev-table' },
        { title: 'Specialties', text: 'A runner’s specialty comes from their ratings and gives them a small edge in their own events. Easy shows projected times, Medium grades each event A to D, and Hard leaves it to you.' },
        { title: 'NCAA cuts', text: 'Each event’s NCAA cut is at the top of its column. A season best under it qualifies a runner for nationals, in two events at most.' }
      ]
    },
    trackmeet: {
      track: true,
      steps: [
        { title: 'Track meet', text: 'Everyone healthy races their events here. The Events table shows your entries, the field size and the favorite.' },
        { title: 'Resting and doubling', text: 'Press Racing to rest a runner for this meet. Running two events at one meet costs a little in the second race.' },
        { title: 'Short on time?', text: 'Sim rest of season runs every remaining workout day and meet with your current events.' }
      ]
    },
    trackrace: {
      track: true,
      steps: [
        { title: 'On the track', text: 'Your runners are ringed and labeled. Tactical races go out slow and come down to the kick. Press R to jump to all the results.' }
      ]
    },
    trackresults: {
      track: true,
      steps: [
        { title: 'Track results', text: 'Switch events with the tabs. PR is a lifetime best, SB a season best, and NCAA means a time under the cut. Conference and NCAA meets score the top eight 10-8-6-5-4-3-2-1.' }
      ]
    },
    trackrecap: {
      track: true,
      steps: [
        { title: 'Track recap', text: 'Your season’s best marks and school records. After outdoor, the spring’s training becomes a head start for cross country.' }
      ]
    },
    graduation: [
      { title: 'Graduation', text: 'Seniors move on after outdoor track. Their best marks stay in your records.' }
    ],
    progression: [
      { title: 'Summer growth', text: 'Runners grow by their potential grade. A season lost to injury slows it down.' }
    ],

    // Career mode: you're one runner, and an AI head coach runs the team.
    'career:look': [
      { title: 'Your look', text: 'Make your runner look like you, or nothing like you. Step through each part with the arrows, or press R for a random look. Changes save as you go, and you can come back any time from your hub.' }
    ],
    'career:career': [
      { title: 'Welcome to the team', text: 'This is your hub. You’re one runner on the roster now: the head coach sets the lineup and the workouts, and you decide how you train, race and live.', target: '.career-id' },
      { title: 'Next up', text: 'The big block always shows what’s next: preseason camp, workout day, race day, summer. Press its button or Enter to move the year along.', target: '.career-next' },
      { title: 'Season goals', text: 'Pick a goal each season: a reach, a stretch or a moonshot. Hitting it earns the coach’s trust and followers; missing stings a little.', target: '.career-goal' },
      { title: 'Your numbers', text: 'Coach trust decides close lineup calls and whether the coach says yes to you. GPA under 2.0 makes you ineligible. Team bond keeps your spirits up and can make you captain. Followers grow when you race well.', target: '.career-meters' },
      { title: 'Your phone', text: 'Teammates text you about parties, study nights, extra miles and more. Your replies change your fatigue, form, morale, grades and friendships. You can text the coach too.', target: '.career-tile--phone' },
      { title: 'How a year goes', text: 'Cross country in the fall, then indoor and outdoor track. Over the summer you pick a training plan and grow. After senior year you graduate and see your legacy.' }
    ],
    'career:phone': [
      { title: 'Texts', text: 'Each week brings a few texts. Unanswered ones lapse when the week ends, and some people notice. Party choices can feel great and cost you on race day; studying protects your GPA before exams.' },
      { title: 'Text the coach', text: 'Two texts a week. Be honest: say your legs are dead when they are and the coach eases your session; say it when you’re fresh and trust drops. Flag a niggle early and it costs a week instead of a season.', target: '.phone--coach' }
    ],
    'career:careerworkout': [
      { title: 'Workout day', text: 'The coach writes your session. You decide how to run it: as written, pushing for extra reps, controlled, or skipping it. Each choice shows the dose, race-day fatigue and injury risk.' },
      { title: 'Weekly miles', text: 'Let the coach set your miles, or set them yourself. More miles build endurance but slow recovery, and a big jump over what you’re used to risks overuse injuries.', target: '.career-miles' }
    ],
    'career:careerrace': [
      { title: 'Race day', text: 'In cross country the coach’s top seven race varsity. At invitationals everyone else runs JV; at championships they watch. Earn the coach’s trust and fitness to move up.' },
      { title: 'Your plan', text: 'Pick your own race plan, or run the team’s. Ask the coach for advice by text and their pick shows up here.' }
    ],
    'career:race': [
      { title: 'Find yourself', text: 'You’re the dot with the gold ring, labeled You. Your teammates are ringed in team colors. Change the speed or skip to the finish.' }
    ],
    'career:results': [
      { title: 'Results', text: 'Your row is marked in gold. How you finished against your spot on the team moves the coach’s trust, and PRs and big finishes grow your followers.' }
    ],
    'career:trackrace': [
      { title: 'On the track', text: 'You’re the runner with the gold ring. Tactical races go out slow and come down to the kick.' }
    ],
    'career:trackresults': [
      { title: 'Track results', text: 'Your rows are marked in gold. A mark under the NCAA cut gets you to nationals, in two events at most.' }
    ],
    'career:careerprofile': [
      { title: 'Profile and events', text: 'Everything except your ratings is yours to change: name, nickname, number, hometown, major, ritual and more. Pick up to two track events a season; the fit grade shows how well each suits you right now.' }
    ],
    'career:careerteam': [
      { title: 'Team and rival', text: 'The coach’s depth chart, your roommate, training partner and rival. Every race you both run counts in the head-to-head.' }
    ],
    'career:summer': [
      { title: 'Summer', text: 'Everyone grows over the summer by their potential. Your plan adds to it: mileage, speed, trails, altitude camp (big gains, some risk) or an internship.' }
    ]
  };

  // { steps, track } for a key, from either form above.
  function entryOf(key) {
    const e = STEPS[key];
    if (!e) return null;
    return Array.isArray(e) ? { steps: e, track: false } : e;
  }

  const tut = () => (XC.state && XC.state.tutorial) || null;
  let box = null;
  let lit = null;
  // What's on screen: { key, steps, i }, so a redraw of the same screen
  // keeps the box on its step.
  let open = null;

  function unlight() {
    if (lit) lit.classList.remove('tut-target');
    lit = null;
  }

  function close() {
    unlight();
    if (box) box.remove();
    box = null;
    open = null;
  }

  // Highlight a step's target in the current DOM.
  function light(step) {
    unlight();
    const target = step.target ? document.querySelector(`#screen ${step.target}`) : null;
    if (target) {
      target.classList.add('tut-target');
      lit = target;
    }
  }

  // Which key a screen shows now (the hub has a track version).
  function keyFor(name) {
    const t = tut();
    // Career mode has its own tips, keyed 'career:<screen>'.
    if (XC.state && XC.state.mode === 'career') return `career:${name}`;
    if (name === 'hub' && XC.state && ['indoor', 'outdoor'].includes(XC.state.phase) && !t.seen['hub-track']) return 'hub-track';
    return name;
  }

  // The steps still to show for a key: older saves see only track steps.
  function stepsFor(key) {
    const t = tut();
    const e = entryOf(key);
    if (!e || !t || t.seen[key]) return [];
    if (!t.newOnly) return e.steps;
    return e.track ? e.steps : e.steps.filter((s) => s.track);
  }

  function show(key, steps, i) {
    close();
    const step = steps[i];
    const last = i === steps.length - 1;
    const done = () => {
      tut().seen[key] = true;
      XC.save();
      close();
    };
    light(step);
    open = { key, steps, i };
    const btn = (label, fn, variant) => XC.ui.button(label, () => { XC.audio.nav(); fn(); }, { variant, size: 'small' });
    box = h('aside', { class: 'tut', role: 'dialog', 'aria-label': 'Tutorial', 'aria-live': 'polite' },
      h('p', { class: 'tut__count' }, steps.length > 1 ? `Tutorial · ${i + 1} of ${steps.length}` : 'Tutorial'),
      h('h2', { class: 'tut__title' }, step.title),
      h('p', { class: 'tut__text' }, step.text),
      h('div', { class: 'tut__actions' },
        btn('Skip tutorial', () => {
          tut().on = false;
          XC.save();
          close();
          XC.ui.toast('Tutorial off. Turn it back on in Settings.');
        }, 'ghost'),
        i > 0 ? btn('Back', () => show(key, steps, i - 1), 'ghost') : null,
        btn(last ? 'Got it' : 'Next', () => (last ? done() : show(key, steps, i + 1)), 'primary')));
    document.body.appendChild(box);
  }

  XC.tutorial = {
    STEPS,
    isOn: () => !!(tut() && tut().on),
    setOn(on) {
      const t = tut();
      if (!t) return;
      t.on = !!on;
      XC.save();
      if (!on) close();
    },
    // Every screen's tips again, from the start.
    restart() {
      if (!XC.state) return;
      XC.state.tutorial = { on: true, seen: {} };
      XC.save();
    },
    onScreen(name) {
      const t = tut();
      if (!t || !t.on) {
        close();
        return;
      }
      const key = keyFor(name);
      if (open && open.key === key && box) {
        light(open.steps[open.i]);
        return;
      }
      close();
      const steps = stepsFor(key);
      if (steps.length) show(key, steps, 0);
    },
    close
  };
})(window.XC = window.XC || {});
