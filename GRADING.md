# D3 Dynasty: Grader's Guide

> **A note on how this was made:** I've been vibe coding this with Claude since I submitted Website #2 on 11/11/2026. All the ideas are my own.

**Live site:** https://maxsudz23.github.io/D3-Dynasty/

D3 Dynasty is a coaching and career game for NCAA Division III cross country and distance track. You coach one of 143 real D3 programs (or one you design) through recruiting, workouts, races, nationals and the offseason, or you play one runner from signing day to graduation. Everything runs in the browser from plain HTML, CSS and JavaScript, with no build step and no login.

## A 10-minute tour

1. **New dynasty:** pick a school (try "Near me", or search for one). The whole interface takes on its colors and logo.
2. **The hub:** a wall of blocks that scrolls sideways. Hover or tab through them; each one animates (a tear-off calendar, a buzzing phone, a weight room whose fan spins, meshing gears).
3. **Recruiting:** spin the prize wheel (Space), or turn on scouting on Medium/Hard and read recruits' emails, then pick who to visit.
4. **Workout day:** build a session (type, reps, pace, rest) and watch each runner's dose, fatigue and injury risk update. A session that's too hard makes a runner drop out.
5. **Meet preview → race:** live weather from Open-Meteo, a map of the course (many are traced from real course maps), race plans per runner, then an animated race on a canvas (1×/2×/4×, Space skips).
6. **Career mode** (title screen → New career): sign as a blue chip, recruit or walk-on, or pick WashU and play as a real runner on its roster. Text your coach, answer teammates about parties and study nights, choose how hard to run each workout, and see your legacy at graduation.
7. **After cross country:** indoor and outdoor track, with an animated oval for every event.

Settings has a dark mode (or use the header chip). Everything works with a mouse, a keyboard (the bottom bar lists the keys for each screen) or touch.

## External APIs

| API | What it does in the game | Where to look | When it fails |
|---|---|---|---|
| **Open-Meteo** | Live weather at the host school's campus on race day. Heat, wind, rain and soft footing change race times. | `js/api.js:102` (`fetchWeather`), called from the coach's meet preview (`js/ui/meet.js:80`) and career race day (`js/ui/career.js:851`) | Weather is simulated for the date, and the panel says so (`js/api.js:118`, `js/ui/meet.js:43`). |
| **randomuser.me** | Names for generated starting rosters and every recruiting class on the wheel | `js/api.js:38` (`fetchPeople`), called from `js/ui/title.js:512` and `js/ui/wheel.js:87` | Local name lists take over (`js/api.js:53`), and the wheel shows a toast (`js/ui/wheel.js:93`). |

Every request times out after a few seconds with `AbortSignal.timeout` (`js/api.js:15`). Quick test: block `open-meteo.com` and `randomuser.me` in DevTools, start a dynasty and open a meet preview. The game keeps working and tells you the data is simulated.

**Browser APIs:** Geolocation ("Near me" on the school picker, with messages for denied, unavailable and timed-out location: `js/ui/title.js:439`), Web Audio (synthesized starting gun, wheel ticks and menu sounds, no audio files: `js/audio.js`), Speech Synthesis (optional race announcer), Web Storage (autosave; the game warns once if storage is blocked: `js/main.js:16`), View Transitions (screen cross-fades: `js/main.js:46`), Canvas (wheel, race and track animations), Drag and Drop (depth chart: `js/ui/roster.js:94`), IntersectionObserver and scroll-driven animations (hub edge fades), and `<dialog>` with `closedby` (confirm dialog).

## Interactivity

- **Recruiting wheel:** a canvas wheel with physics-style easing, Spin and Spin all, and a reveal card for each recruit (`js/ui/wheel.js`).
- **Animated races:** runners move along the actual course map, with splits, a live leaderboard and speed controls (`js/ui/race-view.js`). Track races run on an animated oval (`js/ui/track.js`).
- **Workout builder:** every control instantly updates each runner's projected dose, fatigue, strain and injury risk (`js/ui/training.js`).
- **Depth chart:** drag runners to reorder the lineup, or use the keyboard (`js/ui/roster.js`).
- **Phone:** text conversations with reply choices that change morale, fatigue and grades (`js/ui/texts.js`, and the career phone in `js/ui/career.js:575`).
- **Animated hub blocks:** each menu block has its own hover and focus animation (`js/ui/hub-art.js`).
- **Look editor:** build a runner's cartoon face from parts with steppers and color swatches (`js/ui/look.js`, drawn in `js/ui/avatar.js`).
- **Course editor, facilities, staff hiring, track event picker, career signing form, tutorial tips, confirm dialogs, collapsible "Past updates" on the title screen, and dark mode.**

## Visual design

- The look is a homage to old Madden franchise menus: dark header bars, a sideways-scrolling wall of blocks, keycap prompts, a news ticker and big italic headlines.
- The whole interface takes on the chosen school's colors, and its logo sits faintly behind the page (`ui.setTheme`, `js/ui/common.js:60`).
- All art is drawn in code as SVG or canvas: the course maps, runner avatars, facility cartoons, the weight room, the trophy case and the track oval. Only the school logos and WashU headshots are image files.
- Full dark mode that follows the device or a manual toggle, responsive layouts down to 375px wide (including phones held sideways), and `prefers-reduced-motion` support.

## Originality

- It's built around Division III cross country specifically: 143 real programs with their conferences and regions, real XC scoring, regionals and nationals qualifying, JV races at invitationals, and a track season after cross country.
- 97 real home courses were researched; 53 are traced from official course maps, hills and all.
- WashU's real 2026 men's and women's rosters are in the game with the team's permission: names, hometowns, headshots, and ratings computed from each runner's actual race times.
- The training model treats a workout the way a coach would: dose against each runner's capacity, time to exhaustion at each pace, weekly mileage and conditioning, and runners who drop out of sessions that are too hard.

## Basics

- `index.html` has a title, meta description, viewport, `color-scheme` and a favicon, and passes `html-validate`.
- Semantic landmarks, a skip link, an `aria-live` region for toasts, labeled form controls and keyboard navigation everywhere.
- No inline styles, no `onclick` attributes and no `innerHTML`: the DOM is built with a small helper (`js/util.js`), and events use `addEventListener`.
- The console stays clean on the hosted site, including when the APIs are blocked.
- No login, no email collection. Progress saves in the browser.

## File map

```
index.html             Page shell
css/styles.css         All styling (design tokens at the top, then one section per screen)
js/util.js             Random numbers, formatting, color math, the DOM helper
js/api.js              Open-Meteo and randomuser.me, with fallbacks
js/audio.js            Web Audio effects and the Speech Synthesis announcer
js/storage.js          Saving and loading
js/data/               Schools, logos, courses, hometowns, names, WashU rosters
js/athletes.js         Ratings, overall, growth          js/looks.js       Avatar options
js/race.js             Race simulation and scoring       js/course.js      Course generation and traced courses
js/training.js         Workouts, dose, mileage, injuries js/track.js       Track and field seasons
js/season.js           Schedule, meets, qualifying, reputation, offseason
js/staff.js, facilities.js, texts.js, difficulty.js, scouting.js, career.js   Systems behind each screen
js/ui/*.js             One file per group of screens
js/main.js             Router, keyboard controls, startup
img/                   School logos (Wikimedia Commons, sources in img/logos/SOURCES.md) and WashU headshots
```

Development history is in the repository's commits.
