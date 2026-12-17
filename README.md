# D3 Dynasty

A coaching and career game for NCAA Division III cross country and distance track. Coach one of 143 real D3 programs, or build your own, and try to turn it into a national power. Or play a single runner for four years.

**Play it:** https://d3dynasty.com (course submission: https://maxsudz23.github.io/D3-Dynasty/)

## Two ways to play

**Dynasty (coach).** Pick a program and coach its men, women or both.
- **Recruit:** spin the recruiting wheel, or read recruits' emails and choose who to visit (Medium and Hard).
- **Train:** before each meet, plan a workout for every group, set weekly mileage and watch fatigue and injury risk.
- **Race:** set your top seven and race plans, check the live weather, and watch the race play out on the real course.
- **Run the program:** answer your runners' texts, hire assistant coaches, spend the athletic fund on facilities, then race indoor and outdoor track after cross country.
- **Offseason:** seniors graduate, everyone else develops, and reputation decays, so a dynasty has to keep earning it.

**Career (runner).** Sign as a blue chip, recruit or walk-on, design your runner and pick your track events, then:
- decide how hard to run each workout,
- text your coach and answer teammates about parties and study nights,
- keep your GPA up, chase season goals and beat your rival,
- and see your legacy at graduation.

At WashU you can play as a real runner on its 2026 roster.

## Running it

There's no build step. Open `index.html` in a browser, either straight from the file or from any static host. Progress saves in the browser's local storage. There are no accounts.

## Controls

| Key | Action |
| --- | --- |
| Arrow keys | Move between options |
| Enter | Select |
| Q / E | Switch squads (when coaching both) |
| Esc | Go back |
| M | Mute |

The bottom bar shows each screen's shortcuts. The mouse and touch work everywhere.

## Built with

Plain HTML, CSS and JavaScript, with no frameworks. Race-day weather comes from [Open-Meteo](https://open-meteo.com), and generated runners' names come from the [Random User API](https://randomuser.me). The game falls back to built-in data if either one is unavailable.

- **Schools:** colors are approximate.
- **Logos:** 71 programs use their athletics logo from Wikimedia Commons (sources in `img/logos/SOURCES.md`); the rest get generated monograms.
- **Courses:** real home courses are researched from public course maps.
- **WashU rosters:** names, hometowns and headshots come from washubears.com, used with the team's permission.

See `GRADING.md` for a guided tour and where each feature lives in the code.
