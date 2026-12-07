# D3 Dynasty roadmap

Planned features that build on the workout system. The hooks they need are already in the code, noted below.

## Text messages from runners

Shipped 2026-11-16 (`js/texts.js`, `js/ui/texts.js`). CLAUDE.md, "Runner texts", has the rules. Possible follow-ups:

- More templates: a runner asking to race JV or move up, roommate trouble, a recruit visiting.
- Texts that carry over a block when the reply was "let's talk at practice".
- Morale feeding offseason growth or transfer risk.

## Assistant coaches

Shipped 2026-11-16 (`js/staff.js`, `js/ui/staff.js`). CLAUDE.md, "Assistant coaches", has the rules. Possible follow-ups:

- One budget for staff and facilities (see Facilities and budget).
- Coaches who outgrow the program leaving for bigger jobs (poaching).
- Separate staffs per squad.

## Facilities and budget

Shipped 2026-11-16 (`js/facilities.js`, `js/ui/facilities.js`). CLAUDE.md, "Facilities and the fund", has the rules. Possible follow-ups:

- One budget for staff and facilities, so salaries and upgrades compete for the same money.
- More course upgrades (lights for a night meet, a permanent finish structure) and hosting a regional.
- Facilities as a recruiting draw.

## Real home courses

### Where we are (2026-12-07)

**State of the repo:** the 14-conference course work shipped on 2026-12-07 (committed, pushed and deployed to https://d3dynasty.com).

**Numbers:** 97 courses (53 traced, 44 venue only); 106 of 143 schools on a real course, 60 of them traced; 37 schools not found. LaVern Gibson (DePauw) was traced on 2026-12-07 from official maps the user supplied (see "LaVern Gibson (2026-12-07)" below). Details are in "The other 14 conferences (2026-11-24)" below.

**Checks passed before shipping:**
- The data check (every `homeOf` points to a real school and course, sources, confidence, legs, M/W length) found no problems.
- The contact sheet of all 52 traced courses rendered cleanly.
- Every traced course was put on a real meet and run through the meet preview and race view at 1440×900, 390×844 and 844×390, with no console errors and no overflow.
- `courses.js` is now 325 KB (83 KB gzipped).

**Decisions (2026-12-07, the user chose to keep all three as is):**
1. Willamette's Bush's Pasture Park stays traced: the women's route is the real 5K stretched to 6K, so its M/W check reads +20.9% by design.
2. Claremont-Mudd-Scripps stays on a generated course (it races on Pomona-Pitzer's course but never hosts there). One `homeOf` line would map it to `pomona-college-campus` if that changes.
3. `schools.js` is unchanged: Skidmore and William Paterson appear to have no cross country program, Allegheny (PAC), Brockport and Geneseo (Empire 8), New Paltz (NJAC from 2026) and Hendrix (SCAC) have changed conference, and the SAA no longer lists Sewanee. The game keeps its current list.

**Other loose ends from the same sessions:**
- The facilities art (commit `ae1026d`) is live. Its GroupMe announcement was never sent, and on 2026-12-07 the user decided not to announce it. The real home courses announcement was posted that day.
- Background music was dropped: the five tracks the user found are Infraction's, sold through InAudio, whose written license only covers videos.

**Next steps:**
- Trace venue-only courses as maps turn up. The quickest wins are the maps behind Cloudflare checks (Wooster, Kalamazoo, Trine, Oswego, Williams), which a real browser can open.
- Real regional and nationals venues. LaVern Gibson is now one of the six nationals venues on its traced course (`NATIONAL_COURSES` in `season.js`); Lake Breeze Golf Club is also real but not in `courses.js`, and the other four names are made up. Several regional sites are now traced ( Whitetail, Max course, Green Hill Park, Panorama Farms, Fredonia, Milo McIver, Big Spring, DREAM Park, Stockton).
- Traced hills where maps have elevation profiles (Hoffmann's climb, one Fortin Park hill, and LaVern Gibson's fitted profile so far).

**How to run another batch:** recreate the toolkit in the appendix at the end of this file in a scratchpad folder (set `$K` in the brief and the paths in the scripts), then give each agent its conference and the brief. Merge each checked fragment with `merge.js`, use `strip-trace.js` for a trace that fails the length check because its maps contradict themselves, and finish with `sheet.js` and `racecheck.js` at the three sizes.

### LaVern Gibson (2026-12-07)

- **Maps:** the official 8,000 m and 6,000 m course maps with elevation profiles, supplied by the user (the venue site, terrehaute.com, answers automated requests with 403). Both share one base drawing, so one set of legs serves both races.
- **Routes:** the men run two different laps: lap 1 takes the inner trail and the serpentine, lap 2 a short cut from the 2K junction and the 7K loop inside the east side. The women run the lower and inner trails, the west hairpin and top trail, the inner and lower trails again, then the serpentine. M/W length vs 8:6 is +0.4%, and every kilometer mark falls where the maps print it.
- **Hills:** six bumps fitted by least squares to the 8K profile (correlation 0.95); they match the 6K profile too (0.95), which wasn't used in the fit. The profiles sum to about 59 m of climb over 8K and 43 m over 6K, so the course is now `rolling` at 7 m/km (it was a guessed `flat`). `S.migrate` updates a non-custom real home course's stored terrain to match.
- **Hosts:** DePauw (2024 NCAC). Rose-Hulman also hosts here but isn't one of the game's schools.
- **Nationals:** the nationals venue name "LaVern Gibson Championship Course" now builds the real course (`NATIONAL_COURSES` in `season.js`); meets already scheduled keep their stored course.

### Progress report (2026-11-12)

**Shipped:** the engine plus the UAA pilot. It went to `main` in commit `64be998` and is live on d3dynasty.com. Browser checks against the live site passed for all eight UAA schools at 1440×900, 390×844 and 844×390, with no console errors and no overflow.

**Built:**
- **Data:** `js/data/courses.js` holds courses keyed by course id, with `homeOf[schoolId]`. Each course has sources, a confidence level and notes.
- **Engine:** `C.fromTrace` builds a course from hand-traced legs, and each race strings its own path through them. Generated courses use the same shape and are unchanged: 300 seeds gave the same routes, hills and climb before and after.
- **Wiring:** `S.venueFor`, new games and `S.migrate` use a school's real course. An old save moves onto it from the next season's schedule, unless `homeCourse.custom` is set.
- **UI:** the meet preview map and the race canvas draw every leg, separate starts and finishes, and arrows in running direction. The preview gives each race's route its own row.

**Courses traced:** Wheaton (IL) and North Central also host on St. James Farm (Wheaton's Gil Dodds Invitational; North Central's CCIW Championships), so they share Chicago's course.

| School | Course | Confidence | Source map | M/W length vs 8K/6K |
|---|---|---|---|---|
| WashU | SIUE Cross Country Course, Edwardsville IL | high | WashU's 2025 UAA 8K/6K maps (same as SIUE's) | −0.3% |
| Rochester | Genesee Valley Park, Rochester NY | high | UR's 2021 UAA map | 0.0% |
| Case | Squire Valleevue Farm, Hunting Valley OH | high | CWRU's 2023 UAA 8K/6K maps | 0.0% |
| CMU | Youthtowne Fields, Clinton PA | medium | 2026 Horizon League 8K/6K maps | +2.0% |
| Brandeis | Highland Park, Attleboro MA | medium | Brandeis's 2024 UAA lap-by-lap maps | −0.1% |
| Chicago | St. James Farm, Warrenville IL | medium | 2012 CCIW men's map (same loop as the 2026 UAA map) | −0.7% |

- **Why medium:**
  - CMU moved its invitational to Robert Morris's course in 2025, and CMU's own layout there isn't published.
  - Brandeis and Chicago each hosted only a UAA Championships, 30–35 miles from campus.
  - Chicago's running direction and lap count are read from mile markers.
- **Climb:** only Youthtowne publishes one (about 9 m/km, from its elevation profile). The others use their terrain's range.
- **Hills:** none are traced yet. They're generated around the route, except at Genesee Valley Park, a floodplain with none.
- **Left generated:**
  - **NYU:** no home meet in 2022–2026. It ran an invitational at Van Cortlandt Park until about 2008, but there's no college 8K/6K map.
  - **Emory:** no regular home meet. It hosted the 2022 UAA Championships at Nash Farm Battlefield in Hampton, GA, but that map is gone (Emory's old site is in maintenance mode, and the web archive has only error pages).
  - Revisit both if a map turns up.

**NESCAC (2026-11-12):**
- **Traced:** Middlebury (golf course, high), Bowdoin (Pickard Field, high), Bates (Wainwright, medium), Wesleyan (Long Lane Farm, high) and Trinity (Wickham Park, high). M/W lengths are within 2.5% of 8K/6K, except Wickham (−4.3%, a hand-drawn sketch) and Wesleyan (−9.5%, a schematic not drawn to scale).
- **Venue only, generated layout:** Williams (Mt. Greylock, no map), Colby (Quarry Road, no race map), Hamilton (2014 map predates a rebuild) and Conn College (Harkness, map conflicts with the written description).
- **Not found:** Amherst and Tufts. CLAUDE.md has the reasons, in "Courses we couldn't find or make".
- **Judgment calls:**
  - Bates has no fixed home course, so it uses Wainwright, its 2026 venue. Pineland Farms, its traditional hilly course, has no map.
  - Trinity's home meet is a 5K, so its trace follows the 2021 NESCAC 8K/6K maps.
- **Engine fix:** smoothed loops now start at the traced first point. Before, a race ending at a loop's start could finish a few meters off.

**CCIW (2026-11-16):**
- **Traced:** Augustana (Saukie Golf Course, high, from Augustana's 2021 8K/6K maps, which match the 2026 Midwest Regional manual), Illinois Wesleyan (Maxwell Park, medium) and Elmhurst (Eldridge Park, medium). M/W lengths are within 1.7% of 8K/6K. Saukie and Maxwell Park are turned 90° to fill the frame.
- **Shared:** Wheaton (IL) and North Central stay on St. James Farm.
- **Venue only:** North Park (Schiller Woods, no map).
- **Left generated:** Carthage (no home meet; UW-Parkside's Dannehl course is the obvious substitute if wanted) and Millikin (two alternating venues, no maps).
- **Judgment calls:**
  - IWU's own meet is a 3 mi / 2 mi opener, so its trace follows the 2016 CCIW Championships maps, as Trinity's does.
  - Elmhurst's Earlybird ran 6K/4K (three and two laps of a 2K loop, last held 2022). The game runs four and three laps from the same 2009 map.
  - Elmhurst and North Park also each hosted a CCIW Championships at St. James Farm (2022, 2024), but their own venues were used instead.
- **Cost:** two research agents in parallel, about 10 minutes and 350K tokens together.

**The other 14 conferences (2026-11-24):**
- **How:** one general-purpose agent per conference did both the research and the tracing, about five at a time, from a shared brief. Each wrote a fragment and checked it with three tools (a data and length check against the real engine, its trace drawn over the source map, and the game's own map render). The lead re-ran the checks, viewed overlays for the medium-confidence traces, and merged. The brief, tools and per-conference fragments lived in the session scratchpad.
- **Cost:** about 3.3M agent tokens for 14 conferences (140–310K each), roughly 1.5 hours of wall clock.
- **Result:** 37 new traced courses and 34 new venue-only courses. Together with the first pass: 52 traced, 45 venue only, 106 of 143 schools on a real course.
- **Lead's corrections:** Highland 9 (Hamline) and Luther became venue only because their maps contradict themselves (+18.6% and −13.1%). Nehoiden, Wisconsin River Golf Club and Central's course were turned 90° to fill the frame.

**Traced, by conference** (confidence; medium reasons in each course's `notes`):
- **MIAC:** Carleton (Bill Huyck, high), St. Olaf (2026–27 maps, high).
- **NCAC:** Kenyon (high), Denison (Infirmary Mound Park; order from mile marks, medium), Oberlin (North Fields, high).
- **Liberty League:** St. Lawrence (Hoffmann course, high; 14 m/km from its elevation profile). Clarkson shares it (hosted the 2025 Liberty League meet there). RIT uses Genesee Valley Park (hosted the 2025 Niagara Regional).
- **NEWMAC:** Wellesley (Nehoiden, medium), Smith (high). Wheaton (MA) and Babson use Highland Park, Attleboro.
- **WIAC:** all eight. La Crosse (Maple Grove), Eau Claire and Stout (Whitetail), Oshkosh (XC Ranch, new in 2025), Stevens Point (Wisconsin River GC, conference site only, medium), Whitewater (campus), Parkside (Cole Acres, medium), River Falls (Prescott High School).
- **Centennial:** Dickinson (Big Spring High School, the 2023 nationals course), Gettysburg (campus, order from distance marks, medium).
- **NWC:** PLU (Meadows), Lewis & Clark (Milo McIver), Willamette (Bush's Pasture Park, medium; the women's route is the real 5K, so its M/W check reads +20.9% by design).
- **American Rivers:** Wartburg (Max course), Central (campus).
- **SCIAC:** Pomona-Pitzer (campus, men's and women's loops split at one triangle).
- **MIAA:** Calvin (high), Hope (Three Fires, 2023 MIAA host site, medium), Olivet (Broadway Acres, high).
- **SUNYAC:** Plattsburgh (Rugar Woods), Geneseo (Letchworth Highbanks, new 2026 venue), Oneonta (Fortin Park, one traced hill), Fredonia (campus, direction inferred, medium), New Paltz (Hudson Valley Sportsdome, 2019 maps, medium).
- **ODAC:** Roanoke (Green Hill Park), Lynchburg (UVA's Panorama Farms, where it hosted in 2026, medium), Christopher Newport (Lee Hall Mansion).
- **SAA:** Berry (campus), Centre (Tom Sawyer Park, its 2023 SAA host site, medium).
- **NJAC:** Rowan (DREAM Park), Stockton (sketch maps, start from mile marks, medium).

**Venue only** (real venue, generated layout), with why there's no trace:

| School | Venue | Why no trace |
|---|---|---|
| Williams | Mt. Greylock XC Loops | 2008 map images return 404; team site behind a Cloudflare check |
| Colby | Quarry Road Trails | No race map or lap structure; no home meet since a 2022 dual |
| Hamilton | Hamilton College XC Course | The 2014 maps predate the rebuild for new ballfields |
| Conn College | Harkness Memorial State Park | Map has no arrows and its km labels conflict with Conn's description |
| North Park | Schiller Woods | 5K opener with no map; flat inferred |
| Mount Holyoke | Upper Lake | No home meet since 2014; a 2006 5K sketch only |
| Hamline | Highland 9 Golf Course | 2025 MIAC maps contradict themselves (+18.6%); 2022 map shows an older layout |
| Saint Benedict | River Oaks GC, Cold Spring | Only a 5K map |
| Saint John's | Saint John's campus trails | No map |
| Gustavus | Linnaeus Arboretum | 5K alumni meet; 2021 5K map only |
| Ohio Wesleyan | Liberty Park, Powell | 2023 sketch unreadable; 2012 maps are 8K/5K |
| Wooster | L.C. Boles Golf Course | 2022 NCAC maps behind a Cloudflare check |
| Allegheny | Robertson Athletic Complex | Only the women's 6K map |
| Vassar | Vassar Farm and Ecological Preserve | No map online |
| Hobart and William Smith | Seneca Lake State Park | No map |
| RPI | Saratoga Spa State Park | No race map; RPI moved its 2026 meet to the Washington County Fairgrounds |
| Union | Saratoga Spa State Park | Co-hosted the 2021 Liberty League meet only |
| Haverford | Haverford course (Fran Rizzo) | Map page offline, no archive |
| McDaniel | McDaniel Golf Club | No map; hosted the 2023 Centennial meet |
| Johns Hopkins | Maryland Agricultural Center | Last hosted in 2021; no map |
| F&M | Baker Campus | 2-mile and 5K meets only |
| Linfield, George Fox | Oak Knoll Golf Course | No map; George Fox hosts the 2026 NWC meet there |
| Puget Sound | Fort Steilacoom Park | 5K invite, no map |
| Whitman | Veterans Memorial Golf Course | No map |
| Whitworth | Plantes Ferry Park | 2022 West Regional and 2023 NWC host; no map |
| Pacific | Killarney West | 2022 NWC host; no map |
| Luther | Luther College course | Only 5K and 4-mile maps, and the 5K map measures about 5.5 km |
| Loras | Dubuque Soccer Complex | No map |
| Simpson | Pickard Park | No map |
| Buena Vista | Lake Creek | New 2026 venue; no map |
| Redlands | Redlands campus | No map of the 2021 redesign |
| Albion | Marshall Country Club | 2026 MIAA site only; no map |
| Kalamazoo | Eastern Hills | 2018 MIAA site; maps behind a Cloudflare check |
| Trine | Zollner Golf Course | 2019 MIAA site; site behind a Cloudflare check |
| Adrian | Heritage Park | No map |
| Alma | Shepherd High School | 2022 MIAA site; no map |
| Oswego | Fallbrook | Maps behind a Cloudflare check |
| Brockport | Sweden Town Park | 5K opener only |
| Bridgewater | Bridgewater campus | Maps not posted |
| Eastern Mennonite | EMU campus | 5K, no map |
| Virginia Wesleyan | VWU campus | No map; no home meet 2024–26 |
| Rhodes | Shelby Farms | 2010 maps predate a 2024 route change |
| Sewanee | Sewanee Domain course | New 2024 course, no map (name is descriptive) |
| Trinity (TX) | Olmos Basin Park | No map; no home meet 2024–26 |
| TCNJ | Green Lane Fields | No map |

**Not found** (generated venue): NYU and Emory (see UAA above). Amherst (short on-campus course, rarely used; hosted the 2023 NESCACs at UMass). Tufts (no home meet 2022–2026; old Grafton course has no map). Carthage (no home meet; UW-Parkside's Dannehl course is the obvious substitute if wanted). Millikin (two alternating Decatur venues, no maps). MIT, WPI, Coast Guard, Springfield (no home meets). Macalester, Bethel, Concordia (MN). Ithaca (alumni 5K only). Wabash (Hokum Karem at Fuller Arboretum, no map), Wittenberg (venue moves around). Swarthmore, Ursinus, Muhlenberg. Coe, Dubuque. Claremont-Mudd-Scripps (races on Pomona-Pitzer's course but never hosts), Occidental, Cal Lutheran, Whittier, La Verne, Caltech. Cortland. Washington and Lee, Randolph-Macon. Hendrix, Oglethorpe. Ramapo, Montclair State, Kean. Skidmore and William Paterson (no cross country program found).

**Possibly wrong in `schools.js`** (found during research, not changed):
- Skidmore and William Paterson appear to have no cross country program.
- Conference moves: Allegheny (now PAC), Brockport and Geneseo (Empire 8), New Paltz (NJAC from 2026), Hendrix (SCAC), and the SAA no longer lists Sewanee.

**What the pilot taught:**
- Most D3 "home" courses are off campus, and several schools only ever hosted a conference meet. Record the honest situation in `notes` and use medium confidence.
- Conference championship pages, especially "UAA Championships" host pages, are the best source of official 8K/6K maps.
- Read the route order from arrows, lap colors and mile or km markers, and check it against the marker spacing before tracing. Zoom in on junctions, since crops at double resolution settled every ambiguous one.
- The men's/women's length check catches misread lap counts: a wrong lap count shows up as 15% or more off.
- CMU's women race 5K at their own invitational, and WashU's home opener is a 5K. The game races 8K/6K everywhere, so traces follow the championship maps.
- **Cost:** one research agent covered four schools in about 20 minutes and 230K tokens. Tracing took a few map crops per course.

**What's left:**
- Trace the venue-only courses as maps turn up (several only need a real browser past a Cloudflare check).
- Real regional and nationals venues to replace `XC.names.nationalVenues`.
- Traced hill positions where maps have elevation profiles.
- The home course editor (Facilities) sets `homeCourse.custom`, so customized courses stay put.

Replace the invented venue names with the real courses each school races on, so a meet at a school's home course carries that course's real name, terrain and character.

- **Research first (most of the work):** For each of the 143 programs, find the course it actually hosts on. Do the most thorough search possible when this starts, and record a source for every entry.
  - Where to look: each school's athletics site (cross country page, home meet and invitational pages, facilities pages), meet listings and results on TFRRS and DirectAthletics (which name the venue), conference and NCAA championship host announcements, and local news.
  - What to record per course: official name, location (park, golf course, campus farm, etc.), approximate terrain (flat, rolling, hilly, mud-prone), loop vs point-to-point if known, notable features ("the big hill at 6K"), and the source URLs.
  - Several schools may share one venue (a public park or a conference's usual course), so key the data by course, not by school.
  - Mark confidence. A course that can't be verified isn't entered, and that school keeps a generated venue. Never invent a "real" course.
- **Read the course maps (for an accurate layout):** Most hosts publish a course map, as an image or PDF on the meet page, in the meet information packet, or on the athletics facilities page. Find the map for each course, and for each race distance if they differ (men's 8K, women's 6K). View it and trace the layout.
  - Trace the route as an ordered list of points in our own coordinates, normalized to the course frame, following the map's shape: turns, straights, loops and out-and-backs.
  - Record where each race starts and finishes, how many laps it runs and which parts each race repeats, and where shared sections or the two races' routes differ.
  - Record the km or mile markers shown on the map, so the split markers land where the real ones are.
  - Record hills and elevation from the map's elevation profile, contour shading or notes ("the big hill at 6K"). Where the map has none, use satellite terrain or the course description, and note which source was used.
  - Check the trace against the official distance: the scaled route length should match 8K and 6K (or the listed distances).
  - Keep the map's URL as a source. Ship only our traced points, never the map image itself.
  - If no usable map exists, record that and fall back to a layout generated from the course's described terrain and kind.
- **Data:** a new `js/data/courses.js`.
  - `courses: { [courseId]: { name, city, type, kind?, climbPerKm?, route?, races?, hills?, notes, sources, mapSource? } }`
  - `route`: the traced points. `races`: start, finish, laps and km marks per squad. `hills`: positions and sizes along the route.
  - `homeOf: { [schoolId]: courseId }`
  - Store names, facts and our own traced routes only. Don't ship map images.
- **Game wiring:**
  - `S.venueFor` checks `homeOf` first and falls back to today's generated venue.
  - Courses with a traced `route` get a hand-authored layout. `course.js` needs a path that takes the traced points instead of `C.generate`. Then it runs the same smoothing, fit to the 16:9 frame and `C.isClear` crossing check (a real route that crosses itself, such as a figure-eight, needs a way to allow that crossing), builds elevation from `hills`, and maps each race's start, finish and laps from `races`.
  - Courses without a traced route stay generated, seeded by the course id, with `type`, `kind` (loop or point-to-point) and the climb range steered by the research.
  - When the player picks a real school, `S.newGame` starts `state.homeCourse` from that school's real course instead of a random one. The planned home course editor (see Facilities) can still rename or reroll it.
  - Championships: conference meets would use real host courses (the host's home course), and regionals and nationals could use real championship venues where the research finds them, replacing `XC.names.nationalVenues`.
- **Saves:** meets already scheduled keep the course stored in `state.schedule`, so changes apply from the next season's schedule. Decide then whether `S.migrate` should swap an existing save's random `homeCourse` for the school's real one (probably only if the player never customized it).
- **Testing:**
  - Check that every `homeOf` entry points to an existing course and every course has at least one source.
  - For traced courses, render each one beside its source map for a side-by-side check of shape, start and finish, and laps, and check that the route length matches the race distance.
  - Check that the course stress test still passes for the generated ones.

## 3D race view

An optional 3D view of the race animation, beside the current 2D canvas. A working prototype is in `proto/`. `PROTOTYPE_3D.md` has its full context: files, how it works, data sources and known bugs.

- **Idea:** the race is already decided before the animation plays (`S.runMeet`), so 3D is only a second renderer of the same replay. Results, saves and course seeds don't change.
- **Runners:** made in code from primitives with a coded run cycle (no model files to license or load), in each school's colors. Your runners get a marker, and the camera follows your top runner.
- **Courses:**
  - **Real courses:** USGS 3DEP lidar heights, a USGS/NAIP aerial photo draped over them, trees planted where the photo shows canopy, and the traced route placed on the ground by matching three landmarks between the course map and the photo. All the data is public domain. No Google imagery or tiles: their terms forbid storing them and require a paid key.
  - **Generated venues:** keep their procedural hills (`C.generate`), drawn as 3D terrain.
  - SIUE is done in the prototype.
- **Cameras:** chase, broadcast, aerial, close-up and course overview.
- **Library:** Three.js r149 saved in the repo, which is the newest release that still ships a classic script build. That fits the no-build, no-modules, `file://` rules.
- **To fix before merging:**
  - Runners spin in circles at some sharp turns. Ease their heading instead of snapping it to the route segment, and keep lane offsets inside the turn radius.
  - Trails overlap where legs share ground. Wherever a stretch is run more than once, merge it into one trail, so ribbons and flags are drawn once and every lap follows the same centerline.
- **Merging steps:**
  1. Fix the two bugs above.
  2. Drive runner positions from the real race results instead of the prototype's own pack sim.
  3. Add a 2D/3D toggle on the race screen, keeping 2D as the default on phones and the fallback without WebGL.
  4. Release the WebGL context in `cleanup()`.
  5. Build terrain data for the other traced courses.
  6. Measure frame rate on real hardware with a full JV invitational field, and merge meshes or add level of detail if needed.

## Appendix: course research toolkit

Saved from the 2026-11-24 session so the workflow can be rerun. These were scratchpad files, not part of the game (the repo keeps no test files). They need `puppeteer-core` installed one folder up (`npm i puppeteer-core@23`) and Chrome at `/Applications/Google Chrome.app`. PDFs render with `qlmanage -t -s 2000 -o <dir> <file.pdf>` (page 1 only); crops with `sips -c <h> <w> --cropOffset <y> <x>`. Fix the scratchpad paths before use.

### `BRIEF.md`

The brief each agent read.

````md
# Real home courses: brief for a conference research + tracing agent

You are adding real cross country home courses for one conference to D3 Dynasty, a Division III XC coaching game (plain JS, repo at `/Users/maxsudrzynski/Web Dev/Website2`). Every school currently races on an invented, generated course. Your job: find the course each school in your conference really hosts on, trace its published course map into points, check your trace, and write it all into ONE fragment file. Do not edit any file in the repo. Other agents are doing other conferences at the same time.

Working dir (call it `$K`): `/private/tmp/claude-501/-Users-maxsudrzynski-Web-Dev-Website2/48ffc3a3-5f9a-4ba0-a573-a11b81866778/scratchpad/courses`
- Your schools (id = name): `$K/schools.txt`, your conference's section. Use those exact ids.
- Your output: `$K/<conf-slug>/fragment.js` (create the folder; put your downloads and renders in `$K/<conf-slug>/dl/`).

## Read first (quickly)
- `js/data/courses.js` in the repo: the header comment documents every field, and the existing entries are worked examples. Look at `eldridge-park` (simple loop + finish leg), `saukie` (rotated, two legs, different M/W routes), and one `venue only` entry like `schiller-woods` (no trace).
- Don't read the rest of the codebase; you don't need it.

## Research (per school)
- Find the course the school actually hosts on now: its home invitational / opener venue, from its athletics site (XC schedule pages for 2023–2026, meet previews and recaps, "home meet info" pages), TFRRS/DirectAthletics meet listings, conference championship host pages, and local news.
- Most D3 "home" courses are off campus (parks, golf courses, farms). Some schools have no home meet at all, or only ever hosted a conference meet somewhere. Record the honest situation in `notes`.
- Find a course map: meet info pages, meet packets/PDFs, facilities pages. Conference championship host pages (especially 8K/6K championship maps) are the best source. The game always races men 8K and women 6K, so when a home meet is a 5K, trace from an 8K/6K championship map of the same venue if one exists, and say so in notes.
- Several schools may share a venue: key data by course, not school. If a school's venue is already in `js/data/courses.js` (e.g. `st-james-farm`), just map the school to that id.
- Budget: this is a token-conscious job. Spend a reasonable search per school (roughly 5–10 searches/fetches), then move on. A school with no verifiable venue keeps its generated course: record it in your report, never invent anything.
- Confidence: `high` when it's the school's own regular home course with an official map; `medium` with the reason in `notes` otherwise (only a conference meet, old map, sketch, inferred running order...).

## Three outcomes per school
1. **Traced**: venue verified + a usable map → full entry with `trace`.
2. **Venue only**: venue verified but no usable map → entry without `trace` (name, city, state, type, kind, features, confidence, notes, sources). Give `kind` ('loop' or 'point') only when a source supports it; otherwise use 'loop' and say it's assumed in notes.
3. **Not found**: no verifiable home venue → no entry; explain in your report.

## Tracing a map
- Download maps with curl into `$K/<conf-slug>/dl/`. Never execute downloaded files. Render a PDF's first page to PNG: `sh $K/pdf2png.sh <file.pdf> <outdir>` (macOS qlmanage, ~2000 px). For other pages use `sips -s format png`. Crop to zoom into a junction: `sips -c <h> <w> --cropOffset <y> <x> in.png --out crop.png` (crop it at the start, then if you need resolution, render the PDF larger with `qlmanage -t -s 4000`).
- View the PNG with the Read tool. Trace in that image's pixel coordinates, y down, points in running direction, ~1 point per noticeable bend (typically 30–80 points per leg). Record which render size you traced on in a comment (e.g. "Pixel coordinates on the map's 2000×1545 render").
- Read the route order from arrows, lap colors and km/mile markers, and check it against marker spacing. Zoom on junctions.
- Structure: loops are `closed: true` legs; races string leg segments `{ leg, from?, to?, laps?, reverse? }` (from/to = fractions or [x, y] points on the leg; on a closed leg, `laps` adds whole laps, and a segment with no from/to and no laps is one full lap). Separate legs for start and finish stretches. Traced routes may cross themselves.
- If the course is much taller than wide, set `rotate: 90` or `-90` so it fills the 16:9 frame.
- `hills: [{ x, y, r, h }]` only where the map shows climbs; otherwise omit (the game generates them). `climbPerKm` only if a source gives it.
- Write `layoutLabel` (short, e.g. '2 km loop over two creek crossings') and `describe` (one sentence), and race `label`s (e.g. 'Two laps of the 4K loop').

## Check every traced course (required)
- `node $K/check.js $K/<conf-slug>/fragment.js --render` → data problems, each course's men/women length ratio vs 8:6, and `map-<id>.png` (the game's own rendering) in your folder. A wrong lap count shows up as 15%+ off. Aim for within ~3%; >12% means something is wrong: fix it, and if the maps themselves contradict each other, make the course venue-only (drop the trace, keep `kind`, explain in notes) rather than ship it.
- `node $K/overlay.js $K/<conf-slug>/fragment.js <courseId> <mapRender.png>` → `ov-<id>.png` with your legs drawn over the source map (colored, arrows, indexes, 100 px grid). View it and fix anything off the trail. View the `map-<id>.png` too: start, finish, laps, arrow direction should match the source.

## Fragment file format
Plain JS, run with `COURSES` and `HOME_OF` in scope. Write it in the same style as `js/data/courses.js` (2-space indent inside, single quotes, a short comment above each course naming its source map), because it will be pasted into that file:

```js
  // Traced from <school>'s <year> 8K/6K maps.
  COURSES['course-id'] = {
    name: '...', city: '...', state: 'MN', type: 'rolling', kind: 'loop',
    features: ['...'], confidence: 'high', notes: '...',
    sources: ['https://...'],
    trace: { mapSource: 'https://...', legs: {...}, races: { M: {...}, W: {...} }, layoutLabel: '...', describe: '...' }
  };

  HOME_OF.carleton = 'course-id';
```
Both `M` and `W` races are required on every trace, even at a men-only or women-only school (the user's team races both squads at every meet). Course ids: kebab-case venue names (`bluff-park`), not school names unless the venue is named for the school.

## Rules
- Never invent a course, a venue or a route. Every fact needs a source URL in `sources`.
- Ship only names, facts and our own traced points. Never copy map images into the repo.
- Don't edit the repo. Don't commit. Only write inside your folder in `$K`.

## Your final report (keep it short; the lead reads many of these)
1. Fragment path, and `node check.js` output (paste it).
2. A table: school id | outcome (traced / venue only / not found) | course id | confidence | M/W % | one-line reason for anything not traced.
3. Judgment calls worth a human's attention (one line each).
4. Anything you saw in another conference's venue that a different agent may also trace (shared venues).
````

### `check.js`

Data and length check against the real engine; `--render` draws the game's map.

```js
// Check a conference fragment against the real game engine.
//   node check.js <fragment.js> [--render]
// Fragment format: plain JS that assigns COURSES['id'] = {...}; and HOME_OF.schoolId = 'id';
// Prints problems and the M/W length ratio for each traced course; --render writes
// map-<courseId>.png (the game's own course map) next to the fragment.
const fs = require('fs');
const path = require('path');
const ROOT = '/Users/maxsudrzynski/Web Dev/Website2/';
global.window = global;
['js/util.js', 'js/data/schools.js', 'js/data/courses.js', 'js/race.js', 'js/course.js'].forEach((f) => require(ROOT + f));
const frag = process.argv[2];
const code = fs.readFileSync(frag, 'utf8');
const before = new Set(Object.keys(XC.courses.list));
new Function('COURSES', 'HOME_OF', 'XC', code)(XC.courses.list, XC.courses.homeOf, XC);
const ids = Object.keys(XC.courses.list).filter((id) => !before.has(id));
const problems = [];
const homeIds = Object.entries(XC.courses.homeOf);
homeIds.forEach(([sid, cid]) => {
  if (!XC.schools.byId(sid)) problems.push(`homeOf: unknown school "${sid}"`);
  if (!XC.courses.list[cid]) problems.push(`homeOf ${sid}: unknown course "${cid}"`);
});
ids.forEach((id) => {
  const c = XC.courses.list[id];
  ['name', 'city', 'state', 'type', 'kind', 'confidence', 'notes'].forEach((k) => { if (!c[k]) problems.push(`${id}: missing ${k}`); });
  if (!['flat', 'rolling', 'hilly', 'mud'].includes(c.type)) problems.push(`${id}: bad type ${c.type}`);
  if (!['loop', 'point'].includes(c.kind)) problems.push(`${id}: bad kind ${c.kind}`);
  if (!['high', 'medium'].includes(c.confidence)) problems.push(`${id}: bad confidence`);
  if (!Array.isArray(c.sources) || !c.sources.length) problems.push(`${id}: no sources`);
  if (!homeIds.some(([, cid]) => cid === id)) problems.push(`${id}: no school uses it`);
  if (!c.trace) { console.log(`${id}: venue only (generated layout), ${c.type}/${c.kind}`); return; }
  const t = c.trace;
  if (!t.mapSource) problems.push(`${id}: trace without mapSource`);
  ['M', 'W'].forEach((sq) => {
    const r = t.races && t.races[sq];
    if (!r) return problems.push(`${id}: no ${sq} race`);
    r.path.forEach((seg) => { if (!t.legs[seg.leg]) problems.push(`${id} ${sq}: unknown leg ${seg.leg}`); });
  });
  try {
    const lay = XC.course.fromTrace(c, 1);
    const ratio = lay.pathUnits.M / lay.pathUnits.W / (8 / 6);
    const pct = ((ratio - 1) * 100).toFixed(1);
    const flag = Math.abs(ratio - 1) > 0.12 ? '  <-- MORE THAN 12% OFF: check lap counts / start points' : '';
    const out = lay.legs.some((l) => l.pts.some(([x, y]) => x < -0.01 || x > 1.01 || y < -0.01 || y > 1.01));
    console.log(`${id}: traced, M/W length vs 8:6 ${pct > 0 ? '+' : ''}${pct}%${flag}${out ? '  <-- leg leaves frame' : ''}`);
  } catch (e) { problems.push(`${id}: fromTrace failed: ${e.message}`); }
});
console.log(problems.length ? 'PROBLEMS:\n  ' + problems.join('\n  ') : 'No data problems.');
if (process.argv.includes('--render')) {
  const puppeteer = require(path.join(__dirname, '..', 'node_modules', 'puppeteer-core'));
  (async () => {
    const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--allow-file-access-from-files'] });
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.setViewport({ width: 900, height: 560 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto('file://' + ROOT.replace(/ /g, '%20') + 'index.html');
    await new Promise((r) => setTimeout(r, 500));
    for (const id of ids.filter((i) => XC.courses.list[i].trace)) {
      await page.evaluate((code, id) => {
        new Function('COURSES', 'HOME_OF', 'XC', code)(XC.courses.list, XC.courses.homeOf, XC);
        const c = XC.courses.byId(id);
        const box = document.createElement('div');
        box.id = 'cm';
        box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;padding:10px';
        const title = document.createElement('p');
        title.textContent = `${c.name} — ${XC.course.describe(XC.course.layoutFor({ name: c.name, type: c.type, seed: 1, courseId: id }))}`;
        box.append(title, XC.ui.courseMap({ name: c.name, type: c.type, seed: 1, courseId: id }, ['M', 'W']));
        document.getElementById('cm')?.remove();
        document.body.appendChild(box);
      }, code, id);
      await new Promise((r) => setTimeout(r, 150));
      await page.screenshot({ path: path.join(path.dirname(frag), `map-${id}.png`) });
      console.log('rendered', `map-${id}.png`);
    }
    if (errs.length) console.log('PAGE ERRORS', errs);
    await browser.close();
  })();
}
```

### `overlay.js`

Draws a fragment's traced legs over the source map image.

```js
// Draw a course's traced legs over the map image it was traced from.
//   node overlay.js <fragment.js> <courseId> <mapImage.png> [out.png]
// Legs are drawn in the tracer's raw coordinates (before rotate), each in its own
// color with arrows in running direction, its point indices every 5 points, and a
// small grid every 100 px so you can read coordinates. Start = green dot, end = red.
const fs = require('fs');
const path = require('path');
const puppeteer = require(path.join(__dirname, '..', 'node_modules', 'puppeteer-core'));
const [frag, id, img, outArg] = process.argv.slice(2);
const COURSES = {};
new Function('COURSES', 'HOME_OF', 'XC', fs.readFileSync(frag, 'utf8'))(COURSES, {}, {});
const c = COURSES[id];
if (!c || !c.trace) { console.log('no trace for', id); process.exit(1); }
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  const html = `<body style="margin:0"><img id="m" src="file://${path.resolve(img)}"></body>`;
  const tmp = path.join(__dirname, `.ov-${process.pid}.html`);
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp);
  const { w, h } = await page.evaluate(async () => { const m = document.getElementById('m'); await m.decode(); return { w: m.naturalWidth, h: m.naturalHeight }; });
  await page.setViewport({ width: w, height: h });
  await page.evaluate((legs, w, h) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.style.cssText = 'position:absolute;left:0;top:0';
    const add = (tag, a, text) => { const e = document.createElementNS(ns, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (text) e.textContent = text; svg.appendChild(e); return e; };
    for (let x = 0; x < w; x += 100) { add('line', { x1: x, y1: 0, x2: x, y2: h, stroke: 'rgba(0,160,255,.35)', 'stroke-width': 1 }); add('text', { x: x + 2, y: 12, 'font-size': 11, fill: '#08f' }, x); }
    for (let y = 0; y < h; y += 100) { add('line', { x1: 0, y1: y, x2: w, y2: y, stroke: 'rgba(0,160,255,.35)', 'stroke-width': 1 }); add('text', { x: 2, y: y - 2, 'font-size': 11, fill: '#08f' }, y); }
    const colors = ['#e6007e', '#ff7a00', '#7b2cff', '#00a86b', '#d40000', '#0057d9'];
    const sw = Math.max(3, Math.round(Math.max(w, h) / 500));
    Object.entries(legs).forEach(([lid, leg], i) => {
      const col = colors[i % colors.length];
      const pts = leg.closed ? [...leg.pts, leg.pts[0]] : leg.pts;
      add('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': sw, opacity: 0.8 });
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, y0] = pts[k]; const [x1, y1] = pts[k + 1];
        const mx = (x0 + x1) / 2; const my = (y0 + y1) / 2; const a = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
        add('polygon', { points: `${-sw * 2.5},${-sw * 1.8} ${sw * 2.5},0 ${-sw * 2.5},${sw * 1.8}`, fill: col, transform: `translate(${mx} ${my}) rotate(${a})` });
      }
      leg.pts.forEach((p, k) => { if (k % 5 === 0) add('text', { x: p[0] + 4, y: p[1] - 4, 'font-size': sw * 4, fill: col, stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke', 'font-weight': 700 }, `${lid}${k}`); });
      add('circle', { cx: leg.pts[0][0], cy: leg.pts[0][1], r: sw * 2.2, fill: '#0c0', stroke: '#000' });
      add('circle', { cx: leg.pts[leg.pts.length - 1][0], cy: leg.pts[leg.pts.length - 1][1], r: sw * 2.2, fill: '#e00', stroke: '#000' });
    });
    document.body.appendChild(svg);
  }, c.trace.legs, w, h);
  const out = outArg || path.join(path.dirname(frag), `ov-${id}.png`);
  await page.screenshot({ path: out });
  fs.unlinkSync(tmp);
  console.log('wrote', out, `${w}x${h}`);
  await browser.close();
})();
```

### `merge.js`

Pastes a checked fragment into `js/data/courses.js`.

```js
// Paste a checked fragment into js/data/courses.js.
//   node merge.js <fragment.js> [--dry]
// COURSES blocks go in before the HOME_OF map; HOME_OF.x = 'y'; lines become map entries.
const fs = require('fs');
const FILE = '/Users/maxsudrzynski/Web Dev/Website2/js/data/courses.js';
const frag = fs.readFileSync(process.argv[2], 'utf8');
let src = fs.readFileSync(FILE, 'utf8');
const homeRe = /^\s*HOME_OF(?:\.([A-Za-z0-9_]+)|\[['"]([^'"]+)['"]\])\s*=\s*['"]([^'"]+)['"];?\s*$/gm;
const homes = [];
let m;
while ((m = homeRe.exec(frag))) homes.push([m[1] || m[2], m[3]]);
const body = frag.replace(homeRe, '').replace(/\n{3,}/g, '\n\n').trim();
const anchor = '  // schoolId -> courseId\n  const HOME_OF = {\n';
if (!src.includes(anchor)) throw new Error('anchor not found');
const indented = body.split('\n').map((l) => (l && !l.startsWith('  ') ? '  ' + l : l)).join('\n');
src = src.replace(anchor, `${indented}\n\n${anchor}`);
const end = src.indexOf('\n  };', src.indexOf(anchor));
const entries = homes.map(([sid, cid]) => `    ${/^[a-z_][a-z0-9_]*$/i.test(sid) ? sid : `'${sid}'`}: '${cid}'`).join(',\n');
src = src.slice(0, end) + ',\n' + entries + src.slice(end);
if (process.argv.includes('--dry')) console.log(`would add ${(body.match(/COURSES\[/g) || []).length} courses, ${homes.length} homeOf entries`);
else { fs.writeFileSync(FILE, src); console.log(`added ${(body.match(/COURSES\[/g) || []).length} courses, ${homes.length} homeOf entries`); }
```

### `strip-trace.js`

Makes a course venue only and adds a sentence to its notes.

```js
// Remove one course's trace from a fragment (making it venue-only) and append a sentence to its notes.
//   node strip-trace.js <fragment.js> <courseId> "<note sentence>"
const fs = require('fs');
const [file, id, add] = process.argv.slice(2);
let t = fs.readFileSync(file, 'utf8');
const s = t.indexOf(`COURSES['${id}'] = {`);
if (s < 0) throw new Error('course not found');
const end = t.indexOf('\n  };', s);
let block = t.slice(s, end);
const a = block.indexOf(',\n    trace: {');
if (a < 0) throw new Error('no trace');
block = block.slice(0, a);
block = block.replace(/(notes: '(?:[^'\\]|\\.)*)'/, (m, p) => `${p} ${add.replace(/'/g, "\\'")}'`);
t = t.slice(0, s) + block + t.slice(end);
fs.writeFileSync(file, t);
console.log('stripped', id);
```

### `sheet.js`

Contact sheet of every traced course.

```js
// Contact sheet of every traced course as the game draws it: node sheet.js [out.png]
const path = require('path');
const puppeteer = require(path.join(__dirname, '..', 'node_modules', 'puppeteer-core'));
const ROOT = '/Users/maxsudrzynski/Web Dev/Website2/';
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setViewport({ width: 1800, height: 1000 });
  await page.goto('file://' + ROOT.replace(/ /g, '%20') + 'index.html');
  await new Promise((r) => setTimeout(r, 600));
  const n = await page.evaluate(() => {
    const grid = document.createElement('div');
    grid.style.cssText = 'position:absolute;left:0;top:0;width:1800px;display:grid;grid-template-columns:repeat(6,1fr);gap:6px;background:#fff;z-index:99999;padding:6px;box-sizing:border-box';
    const ids = Object.keys(XC.courses.list).filter((id) => XC.courses.list[id].trace);
    ids.forEach((id) => {
      const c = XC.courses.byId(id);
      const cell = document.createElement('div');
      cell.style.cssText = 'font:11px sans-serif;color:#000';
      const t = document.createElement('div');
      t.textContent = id;
      cell.append(t, XC.ui.courseMap({ name: c.name, type: c.type, seed: 1, courseId: id }, ['M', 'W']));
      grid.appendChild(cell);
    });
    document.body.appendChild(grid);
    return ids.length;
  });
  const h = await page.evaluate(() => document.body.lastChild.getBoundingClientRect().height);
  await page.setViewport({ width: 1800, height: Math.ceil(h) });
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: process.argv[2] || 'sheet.png' });
  console.log(n, 'traced courses; errors:', errs);
  await browser.close();
})();
```

### `racecheck.js`

Puts each traced course on a meet and runs the preview and race view.

```js
// For every traced course: put it on the next meet, open the meet preview, run the race view.
//   node racecheck.js [width height] [base-url]
const path = require('path');
const puppeteer = require(path.join(__dirname, '..', 'node_modules', 'puppeteer-core'));
const [w = 1440, h = 900] = process.argv.slice(2, 4).map(Number);
const base = process.argv[4] || 'file:///Users/maxsudrzynski/Web%20Dev/Website2/index.html';
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setViewport({ width: w, height: h });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(base);
  await new Promise((r) => setTimeout(r, 800));
  const ids = await page.evaluate(() => Object.keys(XC.courses.list).filter((id) => XC.courses.list[id].trace));
  const bad = [];
  for (const id of ids) {
    const before = errs.length;
    await page.evaluate((id) => {
      const school = XC.schools.byId('washu');
      XC.state = XC.season.newGame({ coachName: 'T', school: Object.assign({}, school), programs: ['M', 'W'], people: { M: [], W: [] } });
      XC.season.finishRecruiting(XC.state);
      XC.activeSquad = 'M';
      const c = XC.courses.byId(id);
      const m = XC.state.schedule[XC.state.meetIndex];
      m.course = { name: c.name, type: c.type, seed: 7, courseId: id };
      XC.go('meet');
    }, id);
    await new Promise((r) => setTimeout(r, 120));
    const over1 = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    await page.evaluate(() => XC.screens.meet.start());
    await new Promise((r) => setTimeout(r, 700));
    const st = await page.evaluate(() => ({ screen: document.body.dataset.screen, over: document.documentElement.scrollWidth > innerWidth + 1 }));
    if (errs.length > before || over1 || st.over || st.screen !== 'race') bad.push(`${id}: screen=${st.screen} overflowPreview=${over1} overflowRace=${st.over} errors=${errs.slice(before).join(' | ')}`);
  }
  await page.screenshot({ path: `race-${w}.png` });
  console.log(`${ids.length} traced courses at ${w}x${h}:`, bad.length ? '\n' + bad.join('\n') : 'all OK');
  await browser.close();
})();
```
