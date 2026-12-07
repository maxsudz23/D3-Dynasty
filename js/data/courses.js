/* Real home courses, researched from each school's athletics site, meet
   results and published course maps. Keyed by course, since schools can
   share a venue. A school with no verified course keeps a generated venue;
   never enter a course that couldn't be verified.

   Course fields:
     name, city, state       where it is
     type                    flat, rolling, hilly or mud (race profile)
     kind                    'loop' or 'point'
     climbPerKm?             meters of climb per km, when a source gives it
     features                short notes shown nowhere yet, kept for later use
     confidence              'high' or 'medium', with the reason in notes
     sources                 URLs for every fact above
     trace?                  the route traced from the course map:
       mapSource             URL of the map it was traced from
       rotate?               degrees to turn the trace so it fits 16:9
       legs                  { id: { pts: [[x, y], ...], closed? } } in the
                             tracer's own coordinates, y down, drawn in the
                             direction runners go
       races                 { M, W }: { label, path: [segment, ...] }
                             segment: { leg, from?, to?, laps?, reverse? },
                             with from/to as leg fractions or [x, y] points
       hills?                [{ x, y, r, h }] where the map shows climbs
       layoutLabel, describe text for the meet preview
   Ship only names, facts and our own traced points, never map images. */
(function (XC) {
  'use strict';

  const COURSES = {
    // Traced from UR's map for the 2021 UAA Championships. RIT's map for the
    // 2025 Niagara Regional shows the same route.
    'genesee-valley-park': {
      name: 'Genesee Valley Park',
      city: 'Rochester',
      state: 'NY',
      type: 'flat',
      kind: 'loop',
      features: [
        'A 2K loop around one big riverside field of ballfields',
        'A long diagonal start straight across the middle of the field',
        'Two hairpins through the field each lap, then the river bank',
        'Floodplain grass: flat and fast, but it turns muddy in rain'
      ],
      confidence: 'high',
      notes: 'Home of the Yellowjacket Invitational, 2022–2026. Also hosted the 2021 UAA Championships and the 2025 NCAA Niagara Regional.',
      sources: [
        'https://uofrathletics.com/facilities/genesee-valley-park/5',
        'https://uofrathletics.com/sports/2021/10/27/MXC_2021_UAAChamps.aspx',
        'https://uofrathletics.com/sports/mens-cross-country/schedule/2026',
        'https://ritathletics.com/sports/2025/9/17/niagara-region-XC-championships25.aspx',
        'https://campustimes.org/?p=17143'
      ],
      trace: {
        mapSource: 'https://static.uofrathletics.com/custompages/UR%20CROSS%20COUNTRY/2021/GVP-Course-Map-UAA.pdf',
        // Pixel coordinates on the map's 2000×1545 render, north up.
        legs: {
          start: { pts: [[1230, 1110], [935, 700], [635, 297]] },
          loop: {
            closed: true,
            pts: [
              [635, 297], [555, 295], [510, 320], [470, 390], [455, 470], [445, 540], [445, 612],
              // Top arm east to the east tip, then the middle arm back west
              [560, 660], [700, 720], [850, 790], [1000, 860], [1120, 915], [1200, 942], [1240, 965],
              [1225, 992], [1180, 1012], [1100, 1000], [980, 960], [830, 905], [680, 840], [450, 740],
              [300, 682], [262, 662], [262, 685],
              // River bank, the south edge, then north up the east side
              [330, 735], [580, 890], [780, 990], [865, 1060], [920, 1160], [1000, 1210], [1050, 1232],
              [1100, 1225], [1250, 1170], [1400, 1120], [1530, 1105], [1565, 1085], [1540, 1040],
              [1510, 990], [1500, 900], [1502, 840], [1545, 750], [1570, 640], [1560, 560], [1530, 480],
              [1500, 420], [1450, 370], [1415, 358], [1370, 380], [1330, 430], [1280, 460], [1200, 470],
              [1130, 450], [1050, 400], [950, 340], [880, 300], [760, 305]
            ]
          },
          finish: { pts: [[1502, 840], [1490, 760], [1470, 720], [1400, 690], [1300, 650], [1205, 612]] }
        },
        races: {
          M: {
            label: 'Start straight, about 3¾ laps of the 2K loop, then the finish lane',
            path: [{ leg: 'start' }, { leg: 'loop', to: [1502, 840], laps: 3 }, { leg: 'finish' }]
          },
          W: {
            label: 'Start straight, about 2¾ laps of the 2K loop, then the finish lane',
            path: [{ leg: 'start' }, { leg: 'loop', to: [1502, 840], laps: 2 }, { leg: 'finish' }]
          }
        },
        // The floodplain field has no hills worth drawing.
        hills: [],
        layoutLabel: '2 km loop with a start straight',
        describe: 'A compact 2K loop around one riverside field, with two hairpins each lap'
      }
    }
  };

  COURSES['youthtowne-fields'] = {
    name: 'Youthtowne Fields',
    city: 'Clinton',
    state: 'PA',
    type: 'rolling',
    kind: 'loop',
    // The Horizon League map's elevation profile: 235 ft of climb over 8K.
    climbPerKm: 9,
    features: [
      'All grass except one short gravel road crossing',
      'Crosses Youthtowne Rd between the west field and the big east field',
      'A pond loop to the south and a meadow loop to the north, both run once',
      'Many short ups and downs rather than one big climb'
    ],
    confidence: 'medium',
    notes: 'Robert Morris\'s home course. CMU moved the CMU Invitational here from Schenley Park in 2025 and ran it here again in 2026. Traced from the 2026 Horizon League map; CMU\'s own layout (women race 5K at its invitational) isn\'t published, so the route is medium confidence.',
    sources: [
      'https://athletics.cmu.edu/sports/mxc/2026-27/releases/20261010nkil56',
      'https://athletics.cmu.edu/sports/mxc/2025-26/releases/20251011ohzjz6',
      'https://athletics.cmu.edu/sports/mxc/2026-27/schedule',
      'https://rmucolonials.com/news/2025/9/11/mens-cross-country-rmu-mens-and-womens-cross-country-host-colonial-invitational.aspx',
      'https://horizonleague.org/documents/2026/8/10//Men_s_XC_Champ_Map.pdf?id=17377',
      'https://horizonleague.org/documents/2026/8/10//Women_s_XC_Champ_Map.pdf?id=17376'
    ],
    trace: {
      mapSource: 'https://horizonleague.org/documents/2026/8/10//Men_s_XC_Champ_Map.pdf?id=17377',
      // Pixel coordinates on the map's 1236×1600 render, north up. The site
      // runs north to south, so it's turned to fit the wide frame.
      rotate: 90,
      legs: {
        start: { pts: [[382, 612], [440, 608], [510, 604], [560, 600]] },
        // The orange loop: east across the road, around the east field,
        // back west, and a lap of the west field. Eastbound and westbound
        // lanes run side by side between the fields.
        loop: {
          closed: true,
          pts: [
            [492, 655], [494, 622], [510, 605], [560, 600], [610, 595], [648, 590], [668, 605],
            [692, 665], [705, 740], [732, 810], [757, 867], [800, 858], [850, 842], [840, 810],
            [800, 682], [785, 610], [775, 595], [725, 580], [665, 576], [600, 575], [540, 578],
            [485, 572], [440, 566], [390, 575], [365, 600], [357, 645], [360, 685], [390, 712],
            [455, 712], [490, 690]
          ]
        },
        // Around the ponds south of the east field, from its SW corner.
        ponds: {
          pts: [[757, 867], [752, 895], [745, 935], [700, 965], [670, 995], [645, 1020], [630, 1015],
            [627, 995], [620, 950], [620, 900], [635, 887], [700, 887], [745, 900], [757, 870]]
        },
        // From the east field's NE corner up the road to the meadow loop,
        // then down the farm lane to the westbound lane.
        north: {
          pts: [[775, 595], [750, 572], [712, 545], [700, 500], [695, 440], [680, 392], [640, 388],
            [592, 388], [560, 365], [545, 352], [470, 356], [420, 368], [405, 392], [420, 415],
            [490, 425], [570, 438], [600, 455], [612, 500], [615, 560], [600, 575]]
        },
        finish: { pts: [[357, 650], [365, 672], [395, 692], [440, 695], [468, 693]] }
      },
      races: {
        M: {
          label: 'One big lap with the pond and meadow loops, two shorter laps, then the finishing straight',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [560, 600], to: [757, 867] },
            { leg: 'ponds' },
            { leg: 'loop', from: [757, 867], to: [775, 595] },
            { leg: 'north' },
            { leg: 'loop', from: [600, 575], to: [492, 655] },
            { leg: 'loop', from: [492, 655], laps: 1 },
            { leg: 'loop', from: [492, 655], to: [357, 645] },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'One big lap with the pond and meadow loops, one shorter lap, then the finishing straight',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [560, 600], to: [757, 867] },
            { leg: 'ponds' },
            { leg: 'loop', from: [757, 867], to: [775, 595] },
            { leg: 'north' },
            { leg: 'loop', from: [600, 575], to: [492, 655] },
            { leg: 'loop', from: [492, 655], to: [357, 645] },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Two fields across a country road',
      describe: 'A big opening lap past the ponds and the north meadow, then shorter laps between two fields'
    }
  };

  COURSES['highland-park-attleboro'] = {
    name: 'Highland Park (Mark Coogan Course)',
    city: 'Attleboro',
    state: 'MA',
    type: 'flat',
    kind: 'loop',
    features: [
      'A former golf course: open fairways, bunkers and tree lines, all grass',
      'An out-and-back up the long north fairway and a hairpin through the middle each lap',
      'A long diagonal to the far southwest corner, then the south fairway home',
      'About a 200 m home straight'
    ],
    confidence: 'medium',
    notes: 'Brandeis has no regular home meet; this is where it hosted the 2024 UAA Championships, about 35 miles from campus. Also used by Wheaton, Babson and Suffolk for their season opener. Traced from Brandeis\'s own lap-by-lap 8K and 6K maps.',
    sources: [
      'https://brandeisjudges.com/sports/2024/10/22/uaa-xc-championships-2024.aspx',
      'https://brandeisjudges.com/news/2024/11/2/carleo-forde-pace-x-country-teams-at-uaa-championships.aspx',
      'https://brandeisjudges.com/news/2024/8/31/x-country-teams-take-third-in-season-opening-meet-at-wheaton.aspx',
      'https://brandeisjudges.com/documents/2024/10/2/Highland_Park_XC_Maps.pdf',
      'https://newengland.usatf.org/News/2024/USATF-NE-cross-country-hammers-at-Highland-Park'
    ],
    trace: {
      mapSource: 'https://brandeisjudges.com/documents/2024/10/2/Highland_Park_XC_Maps.pdf',
      // Pixel coordinates on the 8K page's 1980×1530 render, north up.
      legs: {
        // Lap 1 only: from the start up the middle of the north fairway.
        center: { pts: [[1420, 655], [1200, 560], [1050, 480], [960, 420], [870, 350], [760, 270], [650, 195], [560, 148], [540, 128]] },
        // The full lap, from the north edge by the start: up the fairway,
        // back down its far side, the hairpin, the long diagonal, the
        // south fairway, and north up the east side.
        loop: {
          closed: true,
          pts: [
            [1420, 578], [1250, 505], [1000, 395], [800, 295], [650, 215], [540, 128], [490, 130],
            [480, 170], [530, 230], [620, 300], [720, 390], [835, 478], [1000, 535], [1150, 590],
            [1300, 650], [1400, 700], [1415, 760], [1370, 830], [1320, 855], [1280, 845], [1150, 770],
            [1000, 690], [880, 625], [838, 605], [800, 625], [700, 690], [560, 800], [430, 920],
            [300, 1060], [200, 1200], [150, 1330], [175, 1395], [260, 1390], [370, 1350], [480, 1250],
            [560, 1150], [680, 1060], [850, 1000], [1000, 960], [1150, 950], [1270, 970], [1400, 1040],
            [1550, 1090], [1700, 1120], [1800, 1115], [1840, 1060], [1830, 950], [1800, 820],
            [1760, 700], [1700, 680], [1600, 640], [1500, 605]
          ]
        },
        // The one-time cut-through between the fairway and the hairpin.
        cut: { pts: [[838, 605], [832, 540], [835, 478]] },
        // Women's lap 1: from the hairpin's tip past the start to 1K.
        connector: { pts: [[1415, 760], [1490, 690], [1505, 645], [1475, 605], [1420, 578]] },
        finish: { pts: [[1420, 578], [1330, 505], [1200, 410], [1080, 320], [995, 262]] }
      },
      races: {
        M: {
          label: 'A short opening lap, then three big laps, then the home straight',
          path: [
            { leg: 'center' },
            { leg: 'loop', from: [540, 128], to: [838, 605] },
            { leg: 'cut' },
            { leg: 'loop', from: [835, 478], to: [1420, 578] },
            { leg: 'loop', from: [1420, 578], laps: 2 },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'A 1K opening lap, then two 2.5K laps, then the home straight',
          path: [
            { leg: 'center' },
            { leg: 'loop', from: [540, 128], to: [835, 478] },
            { leg: 'cut', reverse: true },
            { leg: 'loop', from: [838, 605], to: [1415, 760], reverse: true },
            { leg: 'connector' },
            { leg: 'loop', from: [1420, 578], laps: 2 },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: '2.5 km golf-course loop with an opening lap',
      describe: 'Open fairways on an old golf course: an out-and-back, a hairpin and a long sweep around the edge'
    }
  };

  COURSES['siue'] = {
    name: 'SIUE Cross Country Course',
    city: 'Edwardsville',
    state: 'IL',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Start and finish side by side in an open field beside University Dr',
      'A long out-and-back along University Dr to a hairpin, run every lap',
      'A wooded loop out to New Poag Rd and back',
      'The "first mile hill" on the meadow loop',
      'Permanent color-coded course signs'
    ],
    confidence: 'high',
    notes: 'WashU has no course of its own. It hosts its home opener, the Gabby Reuveni Invite, at SIUE, 25 miles away, and hosted the 2025 UAA Championships here. Traced from the 8K and 6K maps WashU posted for that meet, which match SIUE\'s own.',
    sources: [
      'https://washubears.com/news/2025/9/6/rv-mens-cross-country-wins-gabby-reuveni-invite-in-home-opener.aspx',
      'https://washubears.com/news/2026/9/5/no-17-washu-mens-cross-country-claims-gabby-reuveni-invite-to-open-season.aspx',
      'https://washubears.com/sports/2025/9/25/2025-uaa-cross-country-championships.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/siuecougars.com/documents/2021/6/14/8k_Map.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/washubears.com/images/2025/10/22/8k_Map.jpg',
      // Pixel coordinates on the 8K map's 1763×1364 image, north up.
      legs: {
        start: { pts: [[1010, 645], [1100, 685], [1195, 725]] },
        // The 3K loop from the bottom of the start field: NW beside
        // University Dr, the New Poag Rd woods, past 1M, the meadow's north
        // edge, the spur, down the straight to the hairpin and back.
        loop: {
          closed: true,
          pts: [
            [1195, 725], [1120, 660], [1060, 595], [1000, 545], [930, 490], [850, 440], [770, 375],
            [700, 368], [665, 360], [655, 250], [648, 140], [640, 85], [590, 65], [400, 85], [140, 120],
            [60, 240], [40, 300], [75, 390], [125, 415], [230, 408], [280, 425], [410, 478], [490, 500],
            [600, 610], [670, 690], [680, 765], [760, 790], [800, 820], [840, 830], [930, 822],
            [1060, 822], [1190, 890], [1240, 935], [1225, 1040], [1212, 1110], [1330, 1112],
            [1470, 1118], [1550, 1210], [1640, 1320], [1700, 1335], [1710, 1320], [1600, 1180],
            [1450, 980], [1300, 800], [1250, 755]
          ]
        },
        // The meadow loop with the first mile hill, back to the start field.
        meadow: {
          pts: [[1240, 935], [1160, 1060], [1130, 1095], [1060, 1105], [1010, 1100], [1000, 1050],
            [900, 1035], [820, 1025], [800, 1000], [810, 880], [820, 820], [830, 750], [860, 738],
            [1000, 738], [1100, 722], [1150, 700], [1195, 725]]
        },
        // Women only: the 1K add-on, a right turn at the end of the start field.
        addon: { pts: [[1195, 725], [1250, 775], [1300, 840], [1350, 905], [1365, 930], [1330, 945], [1290, 930], [1240, 935]] },
        finish: { pts: [[1250, 755], [1180, 670], [1115, 600]] }
      },
      races: {
        M: {
          label: 'An opening 2K down the straight and around the meadow, then the 3K loop twice',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [1195, 725], to: [1240, 935], reverse: true },
            { leg: 'meadow' },
            { leg: 'loop', from: [1195, 725], to: [1250, 755], laps: 1 },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'The opening 2K, a 1K add-on around the meadow again, then one 3K loop',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [1195, 725], to: [1240, 935], reverse: true },
            { leg: 'meadow' },
            { leg: 'addon' },
            { leg: 'meadow' },
            { leg: 'loop', from: [1195, 725], to: [1250, 755] },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: '3 km loop with an opening 2K',
      describe: 'Out-and-back along University Dr, a wooded loop by New Poag Rd and a meadow with the first mile hill'
    }
  };

  COURSES['squire-valleevue-farm'] = {
    name: 'Squire Valleevue Farm',
    city: 'Hunting Valley',
    state: 'OH',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Case Western\'s University Farm: field edges, meadows and hayfields',
      'Start and finish side by side at the top of a long, narrow start field',
      'An opening mile through two fields east of the farm buildings',
      'A big western loop out along the woods to a far hayfield, back past the ponds with a V around a small one',
      'A gradual rise of 20–30 m from the farm buildings to the west fields'
    ],
    confidence: 'high',
    notes: 'Called the teams\' home by CWRU\'s facilities page. Hosts the Bill Sudeck Invitational every year and hosted the 2023 UAA Championships. Traced from CWRU\'s 2023 UAA 8K and 6K maps.',
    sources: [
      'https://athletics.case.edu/facilities/?id=10',
      'https://athletics.case.edu/sports/2023/10/3/2023-uaa-cross-country-championships.aspx',
      'https://athletics.case.edu/documents/2023/10/26/23_XC_Champ_Program.pdf',
      'https://athletics.case.edu/news/2025/8/29/mens-cross-country-records-fall-as-spartan-men-women-win-sudeck-invite.aspx',
      'https://athletics.case.edu/images/2023/10/5/CWRU_8k_Revised_4_mi.jpg',
      'https://athletics.case.edu/images/2023/10/5/CWRU6kCourse.jpg'
    ],
    trace: {
      mapSource: 'https://athletics.case.edu/images/2023/10/5/CWRU_8k_Revised_4_mi.jpg',
      // Pixel coordinates on the 8K map's 2000×1413 image, north up.
      legs: {
        start: { pts: [[1555, 330], [1552, 500], [1550, 700], [1550, 795]] },
        // The two east fields, from the junction south of the start field:
        // the lower field clockwise, then the upper field.
        east: {
          closed: true,
          pts: [[1550, 795], [1560, 880], [1650, 940], [1760, 1010], [1860, 1080], [1970, 1080],
            [1985, 980], [1960, 935], [1760, 930], [1755, 915], [1880, 910], [1870, 800], [1840, 710],
            [1790, 700], [1730, 705], [1660, 760], [1630, 800]]
        },
        // Women only: across the middle of the upper field to the lower one.
        cross: { pts: [[1550, 795], [1640, 815], [1760, 812], [1872, 805], [1876, 880], [1855, 912], [1760, 930]] },
        // The big western loop: past the buildings, along the south edge of
        // the central meadow, out to the far west field, back past the
        // ponds, up through the north meadow and down the start field.
        loop: {
          closed: true,
          pts: [
            [1550, 795], [1505, 830], [1490, 868], [1462, 900], [1445, 940], [1420, 950], [1240, 955],
            [1080, 900], [1070, 840], [1020, 790], [1000, 790], [800, 785], [700, 720], [530, 560],
            [360, 495], [25, 435], [15, 400], [20, 378], [100, 378], [240, 395], [330, 420], [370, 465],
            [480, 490], [650, 595], [780, 605], [900, 620], [990, 725], [1000, 730], [1040, 690],
            [1140, 590], [1220, 565], [1250, 500], [1330, 420], [1440, 410], [1460, 460], [1480, 500],
            [1490, 630], [1487, 700], [1552, 692], [1550, 740]
          ]
        },
        finish: { pts: [[1490, 630], [1595, 615], [1600, 500], [1610, 335]] }
      },
      races: {
        M: {
          label: 'An opening mile through the east fields, then the big western loop twice',
          path: [
            { leg: 'start' },
            { leg: 'east' },
            { leg: 'loop', from: [1550, 795], to: [1490, 630], laps: 1 },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'Both east fields, back around the lower one, then one big western loop',
          path: [
            { leg: 'start' },
            { leg: 'east' },
            { leg: 'cross' },
            { leg: 'east', from: [1760, 930], to: [1550, 795], reverse: true },
            { leg: 'loop', from: [1550, 795], to: [1490, 630] },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: '3.2 km western loop with an opening mile',
      describe: 'Farm fields and meadows: two east fields, then a long loop out to the west hayfield and back past the ponds'
    }
  };

  COURSES['st-james-farm'] = {
    name: 'St. James Farm',
    city: 'Warrenville',
    state: 'IL',
    type: 'flat',
    kind: 'loop',
    features: [
      'A forest preserve loop of about 1.9 km around a wooded block and a heart-shaped pond',
      'A long straight north side, where the start joins and the finish leaves',
      'The south side runs beside Butterfield Rd',
      'Very spectator friendly: most of the loop is visible from the central fields'
    ],
    confidence: 'medium',
    notes: 'Home course for Wheaton (IL), whose Gil Dodds Invitational is held here every year, and North Central, which hosted the CCIW Championships here. UChicago hosted the 2026 UAA Championships here, about 30 miles from campus; it hosted no other meet in 2022–2026. Also a CCIW championship course. Traced from the 2012 CCIW men\'s map, which shows the same loop as the 2026 UAA map; the direction and lap counts are read from its lap colors and mile markers, not published.',
    sources: [
      'https://athletics.uchicago.edu/sports/2026/8/6/cross-country-2027-uaa-championships.aspx',
      'https://athletics.uchicago.edu/news/2026/10/31/-18-mens-cross-country-claims-third-place-finish-at-uaa-championships.aspx',
      'https://athletics.uchicago.edu/images/2026/10/27/UAA_XC_Course_Map.png',
      'https://athletics.wheaton.edu/news/2025/9/20/mens-cross-country-the-thunder-mens-cross-country-team-places-third-at-its-gil-dodds-invitational.aspx',
      'https://cciw.org/sports/2012/10/10/MCC_1010122531.aspx?id=772',
      'https://cciw.org/custompages/CCIW_Links/CrossCountry/Results/2012/Mens.Course.jpg'
    ],
    trace: {
      mapSource: 'https://cciw.org/custompages/CCIW_Links/CrossCountry/Results/2012/Mens.Course.jpg',
      // Pixel coordinates on the 893×774 map, north up.
      legs: {
        start: { pts: [[385, 510], [290, 525], [195, 540], [180, 568]] },
        // Counterclockwise: west along the north straight, down the Winfield
        // Rd side, east along Butterfield Rd with a jog around the pond, the
        // rectangle by Madison St, then back west.
        loop: {
          closed: true,
          pts: [
            [180, 568], [60, 568], [35, 580], [28, 620], [30, 670], [40, 685], [200, 682], [300, 652],
            [330, 612], [352, 600], [358, 618], [335, 642], [352, 662], [440, 672], [480, 690],
            [600, 688], [760, 682], [830, 675], [833, 642], [700, 640], [686, 615], [668, 565],
            [540, 560], [415, 558], [300, 562]
          ]
        },
        finish: { pts: [[415, 558], [403, 505], [400, 455], [485, 452]] }
      },
      races: {
        M: {
          label: 'A short lead-in, almost four laps of the loop, then north to the finish',
          path: [{ leg: 'start' }, { leg: 'loop', from: [180, 568], to: [415, 558], laps: 3 }, { leg: 'finish' }]
        },
        W: {
          label: 'A short lead-in, almost three laps of the loop, then north to the finish',
          path: [{ leg: 'start' }, { leg: 'loop', from: [180, 568], to: [415, 558], laps: 2 }, { leg: 'finish' }]
        }
      },
      layoutLabel: '1.9 km loop',
      describe: 'A flat 1.9K loop around a wooded block and a pond, almost all of it in view'
    }
  };

  /* ---------- NESCAC ---------- */

  COURSES['middlebury-golf-course'] = {
    name: 'Middlebury College XC Course',
    city: 'Middlebury',
    state: 'VT',
    type: 'rolling',
    kind: 'loop',
    // Estimated from the maps' elevation profile (366–474 ft, two big
    // climbs per lap); no total is published.
    climbPerKm: 9,
    features: [
      'The Red Kelly Trail around the Ralph Myhre Golf Course',
      'Starts and finishes on the playing fields by the Athletics Complex',
      'A ridge along the north edge of the golf course and a wooded ridge along the south',
      'A footbridge before the woods that lead back to the fields'
    ],
    confidence: 'high',
    notes: 'Home of the Aldrich Invitational; Middlebury hosts the 2026 NESCAC Championships here. Traced from Middlebury\'s 2023 men\'s 8K and 2024 women\'s 6K maps.',
    sources: [
      'https://athletics.middlebury.edu/facilities/cross-country-course/2',
      'https://athletics.middlebury.edu/documents/2023/8/28/CrossCountryCourseMapMen23_2.pdf',
      'https://athletics.middlebury.edu/documents/2024/7/30/WomenXCCourse24.pdf',
      'https://www.middleburycampus.com/article/2014/10/xc-runners-gear-up-for-nescacs-on-home-course'
    ],
    trace: {
      mapSource: 'https://athletics.middlebury.edu/documents/2023/8/28/CrossCountryCourseMapMen23_2.pdf',
      // Pixel coordinates on the men's map rendered at 2000×1545, north up.
      // The women's map uses the same base.
      legs: {
        // Down the west side of the field block and along its bottom.
        start: { pts: [[1330, 600], [1332, 760], [1335, 945], [1420, 948], [1515, 945]] },
        // The golf-course lap, counterclockwise from the field block's SE
        // corner: up its east side, north past the stadium, west along the
        // north ridge, down the west side, east along the south ridge,
        // over the footbridge and back through the woods.
        loop: {
          closed: true,
          pts: [
            [1515, 945], [1510, 800], [1507, 700], [1505, 640], [1500, 580], [1420, 577], [1350, 575],
            [1335, 520], [1330, 420], [1325, 320], [1300, 270], [1200, 280], [1080, 300], [1000, 270],
            [930, 235], [800, 210], [660, 212], [560, 215], [470, 225], [400, 280], [340, 350],
            [290, 440], [275, 520], [300, 610], [270, 680], [330, 720], [450, 768], [530, 785],
            [570, 820], [620, 880], [680, 890], [800, 882], [900, 890], [925, 935], [1030, 935],
            [1090, 980], [1200, 1080], [1300, 1160], [1420, 1170], [1480, 1120], [1550, 1010], [1535, 960]
          ]
        },
        // Women: the lower fields by South Street.
        lower: {
          closed: true,
          pts: [[1515, 945], [1600, 965], [1640, 1040], [1690, 1160], [1712, 1280], [1700, 1370],
            [1600, 1378], [1520, 1372], [1512, 1300], [1515, 1180], [1525, 1100], [1555, 1010]]
        },
        // Women's finish: from the woods south past km 5 to the lower fields.
        wbranch: { pts: [[1480, 1120], [1488, 1170], [1495, 1230], [1512, 1300]] },
        wfinish: { pts: [[1600, 965], [1555, 900], [1515, 800], [1490, 720], [1450, 710]] },
        mfinish: { pts: [[1507, 700], [1470, 688], [1430, 685]] }
      },
      races: {
        M: {
          label: 'Around the playing fields, two laps of the golf course, then the finish on the fields',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [1515, 945], to: [1507, 700], laps: 2 },
            { leg: 'mfinish' }
          ]
        },
        W: {
          label: 'The lower fields, one lap of the golf course, then back through the lower fields to the finish',
          path: [
            { leg: 'start' },
            { leg: 'lower' },
            { leg: 'loop', from: [1515, 945], to: [1480, 1120] },
            { leg: 'wbranch' },
            { leg: 'lower', from: [1512, 1300], to: [1600, 965], reverse: true },
            { leg: 'wfinish' }
          ]
        }
      },
      hills: [{ x: 560, y: 230, r: 220, h: 1 }, { x: 760, y: 890, r: 220, h: 1 }, { x: 330, y: 700, r: 120, h: 0.6 }],
      layoutLabel: '4 km golf-course loop',
      describe: 'Around the golf course on the Red Kelly Trail, with a ridge on each side'
    }
  };

  COURSES['pickard-field'] = {
    name: 'Pickard Cross Country Course',
    city: 'Brunswick',
    state: 'ME',
    type: 'flat',
    kind: 'loop',
    features: [
      'A perimeter loop around Bowdoin\'s playing fields: woods on the west, Harpswell Rd on the east',
      'Grass, dirt and a wood-chip trail through the trees',
      'A long diagonal start across the fields',
      'Called "pancake flat" and fast'
    ],
    confidence: 'high',
    notes: 'Re-laid after the 2022–2024 Pickard Field renovations. Bowdoin hosted the 2024 NESCAC Championships here and the Maine State Meet in 2025 and 2026. Traced from Bowdoin\'s 2025 course map.',
    sources: [
      'https://athletics.bowdoin.edu/facilities/pickard-cross-country-course/4',
      'https://athletics.bowdoin.edu/images/2025/9/16/XCcourse25.png',
      'https://bowdoinorient.com/2024/09/12/bowdoin-hosts-first-cross-country-meet-since-2022/',
      'https://athletics.bowdoin.edu/news/2024/10/31/mens-cross-country-bowdoin-to-host-nescac-cross-country-championships-saturday.aspx',
      'https://www.middleburycampus.com/article/2024/11/middlebury-cross-country-competes-at-nescac-championship-meet'
    ],
    trace: {
      mapSource: 'https://athletics.bowdoin.edu/images/2025/9/16/XCcourse25.png',
      // Pixel coordinates on the 2000×1174 map, north up.
      legs: {
        // The white starting segment: diagonally across the fields, east
        // along the turf field, round to Harpswell Rd.
        start: { pts: [[380, 135], [690, 570], [1000, 1000], [1300, 950], [1560, 905], [1640, 920], [1720, 960], [1840, 950], [1940, 925]] },
        // The yellow perimeter loop, from the junction south-west of Pickard
        // Field: north past Farley, west along the top, down the woods
        // edge, east along the south, north by Harpswell Rd, back west.
        loop: {
          closed: true,
          pts: [
            [890, 710], [800, 680], [755, 620], [725, 500], [725, 330], [705, 200], [680, 120], [665, 60],
            [500, 50], [300, 72], [150, 140], [125, 250], [140, 400], [170, 530], [215, 600], [150, 665],
            [80, 700], [75, 800], [110, 920], [125, 990], [150, 1100], [200, 1160], [500, 1140], [760, 1125],
            [1100, 1060], [1400, 1010], [1670, 965], [1800, 962], [1940, 925], [1965, 800], [1950, 650],
            [1900, 475], [1600, 545], [1300, 612], [1000, 685]
          ]
        }
      },
      races: {
        M: {
          label: 'The starting segment, then three laps of the perimeter loop',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [1940, 925], to: [890, 710] },
            { leg: 'loop', from: [890, 710], to: [705, 200], laps: 3 }
          ]
        },
        W: {
          label: 'The starting segment, then two laps of the perimeter loop',
          path: [
            { leg: 'start' },
            { leg: 'loop', from: [1940, 925], to: [890, 710] },
            { leg: 'loop', from: [890, 710], to: [705, 200], laps: 2 }
          ]
        }
      },
      hills: [],
      layoutLabel: '2 km perimeter loop with a starting segment',
      describe: 'A flat, fast loop around Bowdoin\'s playing fields'
    }
  };

  COURSES['wainwright'] = {
    name: 'Wainwright Recreation Complex',
    city: 'South Portland',
    state: 'ME',
    type: 'flat',
    kind: 'loop',
    features: [
      'A flat grass loop around six ball diamonds',
      'Start and finish on parallel chutes in the south-east corner',
      'A long straight along a tree line',
      'The 8K adds an out-and-back up a lane between two tree rows'
    ],
    confidence: 'medium',
    notes: 'Bates has no fixed home course and races nothing on its Lewiston campus. Its hosted meets moved between Pineland Farms (2022, 2024; hilly, no map found), Roy\'s Golf Center in Auburn (2023) and Wainwright, where it hosted the 2026 Regional Preview and the 2026 NCAA DIII East Regional. Wainwright is the current venue and the only one with maps. Traced from Bates\'s 2026 regional 8K and 6K maps.',
    sources: [
      'https://gobatesbobcats.com/sports/2026/10/19/2026-ncaa-east-regionals-m.aspx',
      'https://gobatesbobcats.com/documents/2026/10/22/BatesXC_2026NCAARegionals_CourseMap_v2-3.pdf',
      'https://ncaaorg.s3.amazonaws.com/championships/sports/crosstrack/d3/crosscountry/2026-27D3XCC_RegionalFinalsHosts.pdf',
      'https://www.tfrrs.org/results/xc/28016/Bates_Regional_Preview',
      'https://brandeisjudges.com/news/2026/9/6/cross-country-earns-two-individual-one-team-win-at-bates-regional-preview-race.aspx',
      'https://gobatesbobcats.com/sports/mens-cross-country/schedule/2026'
    ],
    trace: {
      mapSource: 'https://gobatesbobcats.com/documents/2026/10/22/BatesXC_2026NCAARegionals_CourseMap_v2-3.pdf',
      // Pixel coordinates on the men's 8K page rendered at 1999×1545.
      legs: {
        start: { pts: [[1475, 1060], [1600, 850], [1700, 680], [1740, 560], [1790, 520], [1890, 545]] },
        // The 8K loop from the top of the start chute: down the east side,
        // west along the south past the tents, round the diamonds, the
        // tree-line diagonal, up beside the chutes, out and back along the
        // northern lane.
        loop: {
          closed: true,
          pts: [
            [1890, 545], [1925, 600], [1905, 800], [1850, 950], [1790, 1050], [1690, 1150], [1590, 1240],
            [1530, 1205], [1390, 1130], [1250, 1045], [1100, 1050], [900, 1080], [700, 1100], [600, 1105],
            [450, 1070], [330, 960], [200, 860], [100, 780], [75, 710], [130, 640], [250, 545], [350, 465],
            [420, 520], [650, 640], [900, 770], [1100, 880], [1290, 1020], [1340, 950], [1400, 830],
            [1460, 740], [1530, 640], [1420, 570], [1200, 420], [950, 265], [720, 115], [770, 45],
            [1000, 180], [1300, 330], [1590, 520], [1640, 420], [1690, 395], [1730, 420], [1800, 480]
          ]
        },
        // Women: straight up beside the chutes, skipping the lane.
        shortcut: { pts: [[1530, 640], [1560, 580], [1590, 520]] },
        finish: { pts: [[1730, 420], [1600, 640], [1480, 840], [1370, 1030]] }
      },
      races: {
        M: {
          label: 'Up the start chute, two 4K loops with the northern lane, then the finish chute',
          path: [{ leg: 'start' }, { leg: 'loop', to: [1730, 420], laps: 1 }, { leg: 'finish' }]
        },
        W: {
          label: 'Up the start chute, two 3K loops, then the finish chute',
          path: [
            { leg: 'start' },
            { leg: 'loop', to: [1530, 640] },
            { leg: 'shortcut' },
            { leg: 'loop', from: [1590, 520], to: [1890, 545] },
            { leg: 'loop', from: [1890, 545], to: [1530, 640] },
            { leg: 'shortcut' },
            { leg: 'loop', from: [1590, 520], to: [1730, 420] },
            { leg: 'finish' }
          ]
        }
      },
      hills: [],
      layoutLabel: 'Loop around the ball diamonds',
      describe: 'Flat grass around six ball diamonds, with a long tree-line straight'
    }
  };

  COURSES['long-lane-farm'] = {
    name: 'Wes Fuhrman \'05 Trails at Long Lane Farm',
    city: 'Middletown',
    state: 'CT',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Start and finish at the south end of a long, narrow upper field by Long Lane',
      'Wooded trails west of the field, with a creek crossing',
      'Two out-and-back fingers: one in the back field by West St., one in the woods',
      'Long gradual hills and one major hill, which the 8K climbs twice'
    ],
    confidence: 'high',
    notes: 'Home of the Cardinal Invitational; hosted the 2005 and 2015 NESCAC Championships. Traced from Wesleyan\'s official 8000 m and 6000 m maps, which are schematic drawings from 2015 or earlier, so the shape is approximate.',
    sources: [
      'https://athletics.wesleyan.edu/sports/2020/6/17/facilities-xc-course.aspx',
      'https://athletics.wesleyan.edu/sports/2020/8/20/wesleyan-university-cross-country-home-course-maps.aspx?id=1608',
      'https://athletics.wesleyan.edu/news/2025/9/20/womens-cross-country-womens-cross-country-places-third-at-home.aspx',
      'https://athletics.wpi.edu/news/2025/9/20/mens-cross-country-places-fourth-at-stacked-wesleyan-cardinal-invitational.aspx'
    ],
    trace: {
      mapSource: 'https://athletics.wesleyan.edu/documents/2020/8/20//wesfuhrman8kxccoursemap_men.pdf?id=1959',
      // Pixel coordinates on the 8000 m map rendered at 1545×2000, north up.
      // The park runs north to south, so it's turned to fit the wide frame.
      rotate: -90,
      legs: {
        // The long upper field: up its west side, round the top, down the
        // east side and back to the start/finish at its south end.
        field: {
          closed: true,
          pts: [[745, 1515], [725, 1300], [740, 1060], [785, 800], [825, 600], [850, 525], [905, 528],
            [918, 620], [900, 800], [875, 1000], [850, 1200], [835, 1270], [815, 1400], [800, 1540],
            [760, 1570], [710, 1555]]
        },
        // Out to the Long Lane edge (mile 1) and back to the top of the field.
        east: { pts: [[835, 1270], [900, 1255], [945, 1215], [985, 1050], [990, 975], [930, 950], [920, 800], [918, 620]] },
        // The woods circuit from the junction on the field's west side:
        // over the creek, up and down the back-field finger, then up and
        // down the woods finger.
        woods: {
          closed: true,
          pts: [[740, 1060], [690, 1100], [660, 1250], [630, 1390], [570, 1450], [450, 1470], [432, 1260],
            [340, 1245], [300, 1100], [285, 900], [280, 770], [305, 745], [328, 770], [345, 900],
            [365, 1100], [385, 1200], [440, 1228], [520, 1180], [590, 1060], [620, 900], [640, 700],
            [670, 535], [705, 555], [712, 640], [690, 800], [665, 980], [700, 1050]]
        }
      },
      races: {
        M: {
          label: 'Around the upper field and Long Lane, then the woods circuit twice',
          path: [
            { leg: 'field', to: [835, 1270] },
            { leg: 'east' },
            { leg: 'field', from: [918, 620], to: [740, 1060], reverse: true },
            { leg: 'woods' },
            { leg: 'field', from: [740, 1060], to: [745, 1515], reverse: true },
            { leg: 'field', from: [745, 1515], to: [740, 1060] },
            { leg: 'woods' },
            { leg: 'field', from: [740, 1060], to: [745, 1515], reverse: true }
          ]
        },
        W: {
          label: 'Around the upper field and Long Lane, the woods circuit, then one more lap of the field',
          path: [
            { leg: 'field', to: [835, 1270] },
            { leg: 'east' },
            { leg: 'field', from: [918, 620], to: [740, 1060], reverse: true },
            { leg: 'woods' },
            { leg: 'field', from: [740, 1060], to: [745, 1515], reverse: true },
            { leg: 'field' }
          ]
        }
      },
      layoutLabel: 'Field loop and woods circuit',
      describe: 'A long upper field and a wooded circuit across the creek, with two out-and-back fingers'
    }
  };

  COURSES['wickham-park'] = {
    name: 'Wickham Park',
    city: 'Manchester',
    state: 'CT',
    type: 'hilly',
    kind: 'point',
    features: [
      '"The Green Monster", a steep hill on the east side, climbed in the second mile',
      'A big open-field loop in the north of the park',
      'A stone wall and dirt road through the woods in the middle',
      'Separate start and finish lines in the eastern field; the finish is slightly uphill'
    ],
    confidence: 'high',
    notes: 'Trinity\'s home course (its datelines say Hartford, but the park is in Manchester). The home invitational, renamed the George Suitor Invitational in 2025, is a 5K; the 8K and 6K routes traced here are from the 2021 NESCAC Championships Trinity hosted. The maps are hand-drawn sketches, so shapes are approximate.',
    sources: [
      'https://bantamsports.com/sports/2021/8/30/wickham-park-cross-country-course-maps.aspx',
      'https://nescac.com/news/2021/10/26/trinity-set-to-host-nescac-cross-country-championship-sunday.aspx',
      'https://bantamsports.com/news/2025/9/7/mens-cross-country-mens-xc-finished-third-at-george-suitor-invitational.aspx',
      'https://bantamsports.com/news/2024/9/7/mens-cross-country-bantams-take-5th-in-home-invitational.aspx',
      'https://en.wikipedia.org/wiki/Wickham_Park_(Manchester,_Connecticut)'
    ],
    trace: {
      mapSource: 'https://bantamsports.com/documents/2021/9/9/WickhamPark_8k_TrinityCollege.pdf',
      // Pixel coordinates on the 8K sketch rendered at 2000×1214, north up.
      // The 6K sketch uses the same base. Not laps: one tour of the park.
      legs: {
        start: { pts: [[1785, 940], [1785, 700], [1790, 450], [1800, 250], [1790, 160], [1720, 105]] },
        north: { pts: [[1720, 105], [1200, 115], [700, 100], [300, 95], [285, 130]] },
        // Mile 1 ends cutting back east below the open field.
        west1: { pts: [[285, 130], [300, 300], [340, 430], [390, 515], [480, 530], [640, 490], [715, 465]] },
        // Mile 4 runs all the way down the west side to the stone wall.
        west4: { pts: [[285, 130], [240, 300], [210, 450], [195, 600], [215, 720], [270, 790], [330, 820]] },
        cabin: { pts: [[715, 465], [850, 420], [1000, 370], [1150, 310], [1300, 260], [1450, 225], [1580, 200], [1800, 180]] },
        // Down the far east edge and up Green Monster Hill to the cabin.
        monster: {
          pts: [[1800, 180], [1845, 250], [1855, 450], [1870, 700], [1880, 900], [1850, 975], [1750, 990],
            [1680, 985], [1640, 900], [1615, 780], [1580, 620], [1530, 520], [1450, 470], [1380, 380],
            [1300, 300], [1200, 330], [1150, 350]]
        },
        west3: { pts: [[1150, 350], [1000, 410], [800, 465], [600, 525], [420, 605], [240, 680], [235, 740], [300, 800], [330, 820]] },
        wall: { pts: [[330, 820], [590, 830], [800, 800], [1000, 775], [1300, 750], [1520, 725]] },
        // Mile 3 round the south-east corner and up the east edge.
        southeast: {
          pts: [[1520, 725], [1580, 725], [1615, 820], [1650, 960], [1700, 1000], [1800, 1005], [1930, 975],
            [1955, 850], [1940, 700], [1915, 560], [1895, 400], [1870, 250], [1820, 150], [1720, 105]]
        },
        // Men's last mile: the wooded path beside Green Monster, round the
        // team-tent field, north to the finish.
        tents: {
          pts: [[1520, 725], [1495, 600], [1430, 480], [1455, 420], [1550, 400], [1700, 440], [1712, 540],
            [1680, 690], [1730, 790], [1850, 850], [1905, 810], [1880, 620], [1840, 460], [1760, 330]]
        },
        // Women's last 1000 m from the 3-mile mark.
        wlast: {
          pts: [[1915, 560], [1895, 400], [1870, 250], [1840, 170], [1780, 165], [1730, 195], [1600, 215],
            [1450, 235], [1400, 300], [1410, 410], [1530, 420], [1690, 445], [1700, 480], [1660, 600],
            [1650, 700], [1750, 800], [1860, 870], [1880, 850], [1840, 700], [1810, 600], [1790, 450], [1770, 330]]
        }
      },
      races: {
        M: {
          label: 'A tour of the park: the open field twice, Green Monster Hill, the stone wall, and the team-tent field to finish',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'west1' }, { leg: 'cabin' }, { leg: 'monster' },
            { leg: 'west3' }, { leg: 'wall' }, { leg: 'southeast' }, { leg: 'north' }, { leg: 'west4' },
            { leg: 'wall' }, { leg: 'tents' }
          ]
        },
        W: {
          label: 'The open field, Green Monster Hill, the stone wall, then a loop of the team-tent field to finish',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'west1' }, { leg: 'cabin' }, { leg: 'monster' },
            { leg: 'west3' }, { leg: 'wall' }, { leg: 'southeast', to: [1915, 560] }, { leg: 'wlast' }
          ]
        }
      },
      hills: [{ x: 1600, y: 650, r: 160, h: 1 }, { x: 1200, y: 360, r: 160, h: 0.5 }],
      layoutLabel: 'A tour of the park',
      describe: 'A winding tour of the park with the steep Green Monster Hill'
    }
  };

  // Verified venues with no usable map: real name and terrain, generated
  // layout. Trace them when a map turns up.

  COURSES['mt-greylock'] = {
    name: 'Mt. Greylock XC Loops',
    city: 'Williamstown',
    state: 'MA',
    type: 'hilly',
    kind: 'loop',
    features: [
      'At Mount Greylock Regional School, off campus',
      'Very hilly, with technical woods sections',
      'One big hill climbed twice in the 8K'
    ],
    confidence: 'medium',
    notes: 'Williams hosts the Purple Valley Classic here, its only home meet in 2025 and 2026, and hosted the 2019 NESCAC Championships. No course map: the old 2008 map images on Williams\'s directions page return 404 with no archived copy.',
    sources: [
      'https://ephsports.williams.edu/sports/2020/8/11/cross-country-directions.aspx?id=1257',
      'https://ephsports.williams.edu/sports/mens-cross-country/schedule/2025',
      'https://ephsports.williams.edu/news/2026/6/16/mens-cross-country-williams-cross-country-announces-2026-schedule.aspx',
      'https://ephsports.williams.edu/news/2025/9/20/mens-cross-country-mens-cross-country-puts-in-strong-showing-at-purple-valley-classic.aspx'
    ]
  };

  COURSES['quarry-road'] = {
    name: 'Quarry Road Trails',
    city: 'Waterville',
    state: 'ME',
    type: 'hilly',
    features: [
      'Colby\'s own trail system, used for Nordic skiing in winter',
      'Known as hilly and challenging'
    ],
    confidence: 'medium',
    notes: 'Colby calls Quarry Road its home course and hosted the 2019 Maine State Meet (8K) there, but it has hosted no cross country meet since a September 2022 dual with Thomas. No race map or lap structure is published, so even loop or point-to-point is unknown.',
    sources: [
      'https://colbyathletics.com/news/2019/10/5/10_5_2019_1223.aspx',
      'https://colbyathletics.com/sports/2020/5/28/facilities-xc-trails.aspx',
      'https://colbyathletics.com/sports/cross-country/schedule/2022',
      'https://colbyathletics.com/sports/cross-country/schedule/2026'
    ]
  };

  COURSES['hamilton-college'] = {
    name: 'Hamilton College Cross Country Course',
    city: 'Clinton',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'On campus: the golf course and farm fields west of the athletic complex',
      'Mostly grass with one short gravel stretch',
      'Starts on high ground with a fast downhill opening'
    ],
    confidence: 'high',
    notes: 'Hamilton hosts three home meets each fall, including the Hamilton Invitational, and hosted the 2022 NESCAC Championships. The only maps found are from 2014, before the course was rebuilt alongside new baseball and softball fields, so the layout is generated.',
    sources: [
      'https://athletics.hamilton.edu/facilities/?id=6',
      'https://results.runnercard.com/runner/data/13582/5680/schedule/2014%20Hamilton%20XC%20Invitational%20Information.pdf',
      'https://athletics.hamilton.edu/news/2022/10/30/mens-cross-country-brady-23-paces-mens-cross-country-in-nescac-championships.aspx',
      'https://athletics.hamilton.edu/news/2025/10/12/mens-cross-country-mens-cross-country-dominates-in-capturing-hamilton-invitational-title.aspx'
    ]
  };

  COURSES['harkness-park'] = {
    name: 'Harkness Memorial State Park',
    city: 'Waterford',
    state: 'CT',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Open coastal lawns of the Eolia mansion estate on Long Island Sound',
      'Stretches along the shoreline fence, dirt roads and a crushed-stone path',
      'Two field loops, run in opposite directions',
      'Only gentle grades; fast course records (8K 23:43, 6K 19:51)'
    ],
    confidence: 'high',
    notes: 'Home of the Connecticut College Invitational; hosted the NCAA DIII Mideast Regionals (2021, 2024) and the 2025 NESCAC Championships. Conn\'s map has no direction arrows and its km labels don\'t match Conn\'s own turn-by-turn description, so the running order couldn\'t be traced reliably; the layout is generated. Conn\'s course-tour videos could settle it.',
    sources: [
      'https://camelathletics.com/sports/2024/9/3/harkness-park-course-description.aspx',
      'https://camelathletics.com/facilities/?id=14',
      'https://camelathletics.com/sports/2024/9/24/2024-ncaa-division-iii-mideast-regional-cross-country-championship.aspx',
      'https://camelathletics.com/news/2025/10/30/mens-cross-country-camels-set-to-host-2025-nescac-xc-championships.aspx',
      'http://oak.conncoll.edu/sports/xcmap.pdf'
    ]
  };

  // Traced from Elmhurst's hand-drawn map (2009), still the "Course Map"
  // link on the Earlybird meet page in 2022. The map labels each loop
  // 2,000 m; the real meet ran 6K/4K (3 and 2 loops), so the game's 8K/6K
  // run 4 and 3.
  COURSES['eldridge-park'] = {
    name: 'Eldridge Park',
    city: 'Elmhurst',
    state: 'IL',
    type: 'flat',
    kind: 'loop',
    features: [
      'A 2K loop on both banks of Salt Creek, crossing the footbridge twice a lap',
      'North of the creek: out along Butterfield Rd, past the tennis courts and an S-bend over the park\'s one hill',
      'South of the creek: a big field loop and a lap of the pond',
      'Finish chute straight north off the bridge, beside the soccer fields'
    ],
    confidence: 'medium',
    notes: 'Home of Elmhurst\'s Earlybird Invitational, last held in 2022 (men 6K, women 4K). No home meet in 2023–2026; Elmhurst hosted the 2022 CCIW Championships at St. James Farm. The only map is a hand-drawn 2009 sketch with one start arrow; running order comes from its 1K, 1-, 2- and 3-mile marks.',
    sources: [
      'https://elmhurstbluejays.com/sports/2009/7/27/WXC_0727090431.aspx?path=cross',
      'https://elmhurstbluejays.com/news/2022/9/2/mens-cross-country-takes-fourth-at-earlybird.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/elmhurstbluejays.com/documents/2022/9/2/mindividual.htm',
      'https://elmhurstbluejays.com/sports/cross-country/schedule/2026',
      'https://cciw.org/news/2022/10/26/cciw-mens-cross-country-championship-set-for-saturday.aspx/'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/elmhurstbluejays.com/documents/2009/8/7/coursemap.pdf',
      // Pixel coordinates on the map's 2000×1514 render. North is to the
      // left; the frame doesn't need north up.
      legs: {
        loop: {
          closed: true,
          pts: [
            // Start line by the soccer fields, out along Butterfield Rd
            [1730, 650], [1715, 480], [1700, 320], [1690, 180], [1660, 95], [1580, 55], [1420, 45],
            // Across the top past the tennis courts, then the S-bend over the hill
            [1150, 40], [850, 45], [580, 52], [400, 85], [270, 170], [150, 250], [95, 320], [100, 410],
            [170, 460], [320, 475], [440, 485], [520, 525], [550, 590], [520, 645], [440, 675], [340, 700],
            [330, 745], [430, 752], [570, 728], [720, 715], [850, 728], [960, 770], [1040, 830],
            // 1K on the bridge, then west along the creek (2 miles) round the big field
            [1085, 900], [1040, 955], [880, 968], [700, 975], [540, 980], [390, 995], [270, 1060],
            [215, 1190], [225, 1320], [300, 1395], [450, 1438], [700, 1450], [950, 1442], [1170, 1425],
            // Round the pond (1 mile on its far side) and back over the bridge
            [1320, 1365], [1520, 1310], [1700, 1285], [1795, 1215], [1840, 1090], [1825, 975],
            [1750, 918], [1590, 905], [1400, 905], [1230, 918], [1150, 905], [1135, 860],
            // Up the creek to the start line
            [1200, 800], [1340, 772], [1500, 748], [1640, 722], [1710, 690]
          ]
        },
        finish: { pts: [[1135, 860], [1080, 790], [1040, 700], [1020, 610], [1010, 545]] }
      },
      races: {
        M: {
          label: 'Four laps of the 2K loop, finishing straight off the bridge',
          path: [{ leg: 'loop', to: [1135, 860], laps: 3 }, { leg: 'finish' }]
        },
        W: {
          label: 'Three laps of the 2K loop, finishing straight off the bridge',
          path: [{ leg: 'loop', to: [1135, 860], laps: 2 }, { leg: 'finish' }]
        }
      },
      // The one labelled hill, inside the S-bend.
      hills: [{ x: 500, y: 590, r: 150, h: 1 }],
      layoutLabel: '2 km loop over two creek crossings',
      describe: 'A flat 2K park loop across Salt Creek twice a lap, with an S-bend over the one hill'
    }
  };

  // Traced from Augustana's 2021 8K and 6K maps, which match the course
  // appendices in the 2026 NCAA Midwest Regional technical manual.
  COURSES['saukie'] = {
    name: 'Saukie Golf Course',
    city: 'Rock Island',
    state: 'IL',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Fairways of a city golf course, laid out as two laps for both races',
      'A long start diagonal down to a junction, then a south loop and a southwest loop',
      'The men\'s lap adds a northeast tongue through the far fairways; the women turn back on the north fairway',
      'Finish chute down the west side by the clubhouse'
    ],
    confidence: 'high',
    notes: 'Home of the Brissman-Lundeen Invitational and the Augustana Interregional Invitational. Hosted the 2025 CCIW Championships and the NCAA DIII Midwest Regional (2021, 2024, 2026). Augustana calls it rolling; no climb figure is published.',
    sources: [
      'https://athletics.augustana.edu/sports/2021/8/9/home-cross-country-meet-info',
      'https://athletics.augustana.edu/news/2025/10/14/womens-cross-country-5th-annual-augustana-interregional-invitational-set-for-this-saturday-at-saukie-golf-course.aspx',
      'https://athletics.augustana.edu/news/2025/10/31/womens-cross-country-augustana-set-to-host-2025-cciw-xc-championships.aspx',
      'https://athletics.augustana.edu/sports/2024/9/27/2024-ncaa-division-iii-cross-country-midwest-regional.aspx',
      'https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/augustana.sidearmsports.com/documents/2021/10/6/Saukie_Womens_Course_Map.pdf',
      'https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/augustana.sidearmsports.com/documents/2026/10/2/Men_sCourse.pdf'
    ],
    trace: {
      mapSource: 'https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/augustana.sidearmsports.com/documents/2021/10/6/Saukie_Mens_Course_Map_1_.pdf',
      // Pixel coordinates on the men's map's 1545×2000 render, north up.
      // The course is taller than wide, so turn it to fill the frame.
      rotate: -90,
      legs: {
        start: { pts: [[335, 598], [385, 705], [440, 815], [495, 905]] },
        // Shared by both races: down to the junction, the south loop, the
        // southwest loop, the curl (mile 1), up the west edge and east
        // along the north fairway.
        main: {
          pts: [
            [495, 905], [530, 965], [575, 1020], [610, 1068], [650, 1110], [700, 1160], [760, 1210],
            [772, 1300], [772, 1450], [770, 1600], [745, 1680], [690, 1712], [640, 1690], [605, 1620],
            [595, 1555], [600, 1400], [605, 1290], [612, 1150], [610, 1075], [580, 1035], [530, 1013],
            [460, 1012], [390, 1015], [345, 1045], [310, 1110], [270, 1200], [230, 1280], [195, 1318],
            [160, 1325], [135, 1300], [132, 1220], [145, 1150], [180, 1080], [225, 1035], [280, 1005],
            [320, 995], [360, 1003], [410, 998], [445, 965], [450, 915], [425, 875], [380, 840],
            [320, 790], [285, 758], [255, 720], [232, 660], [205, 580], [165, 525], [125, 490],
            [118, 445], [140, 415], [195, 385], [250, 345], [300, 305], [350, 275], [430, 255],
            [560, 246], [700, 243], [850, 243]
          ]
        },
        // Men: the northeast tongue (mile 2 at its south tip).
        ne: {
          pts: [
            [850, 243], [940, 247], [985, 262], [1010, 300], [1030, 320], [1100, 365], [1180, 425],
            [1250, 455], [1305, 465], [1320, 500], [1300, 545], [1265, 610], [1230, 655], [1205, 660],
            [1195, 620], [1190, 560], [1170, 510], [1130, 500], [1080, 520], [1040, 570], [1015, 630],
            [1005, 720], [1005, 800], [990, 825], [965, 818], [945, 760], [945, 700], [965, 650],
            [1000, 590], [1025, 520], [1030, 480], [1005, 420], [970, 370], [945, 330], [900, 325],
            [850, 322]
          ]
        },
        // Women: a short turnaround on the north fairway instead.
        hairpin: { pts: [[850, 243], [915, 246], [932, 268], [925, 300], [900, 315], [850, 322]] },
        // Both: west along the inner fairway, then down the straight past the start.
        inner: {
          pts: [
            [850, 322], [700, 315], [550, 305], [450, 292], [370, 288], [330, 300], [325, 340],
            [345, 465], [375, 580], [430, 760], [495, 905]
          ]
        },
        finish: { pts: [[330, 300], [275, 365], [228, 445], [220, 500], [240, 610], [270, 712]] }
      },
      races: {
        M: {
          label: 'Two 4K laps, each with the northeast tongue, then the chute down the west side',
          path: [
            { leg: 'start' }, { leg: 'main' }, { leg: 'ne' }, { leg: 'inner' },
            { leg: 'main' }, { leg: 'ne' }, { leg: 'inner', to: [330, 300] }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two 3K laps, turning back on the north fairway, then the chute down the west side',
          path: [
            { leg: 'start' }, { leg: 'main' }, { leg: 'hairpin' }, { leg: 'inner' },
            { leg: 'main' }, { leg: 'hairpin' }, { leg: 'inner', to: [330, 300] }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Two laps through the fairways',
      describe: 'Two laps of a rolling golf course, a south loop and a southwest loop off one junction'
    }
  };

  // Traced from the 2016 CCIW Championships maps (IWU host). IWU's own
  // meet there since is a short opener (3 mi / 2 mi), so the game's 8K/6K
  // follow the championship maps, as with Trinity's Wickham Park.
  COURSES['maxwell-park'] = {
    name: 'Maxwell Park',
    city: 'Normal',
    state: 'IL',
    type: 'flat',
    kind: 'loop',
    features: [
      'A town park with a marked cross country course, 99% grass',
      'A long start straight west from Parkside Dr to a junction',
      'A big northern loop along Gregory St and Parkside Dr, and a southern loop past the water tower through a wooded strip',
      'Women finish with a lap around the track before the run-in to Parkside Dr'
    ],
    confidence: 'medium',
    notes: 'Home of IWU\'s Titan Opener (2022, 2025, 2026; 3 mi men, 2 mi women); no home meet in 2023–2024. IWU last ran 8K/6K here at the 2016 CCIW Championships; the route is from those 10-year-old maps, with no sign of changes since.',
    sources: [
      'https://www.normalil.gov/1418/Maxwell',
      'https://iwusports.com/news/2022/9/1/mens-cross-country-cross-country-earns-a-second-and-third-place-team-finish-at-the-titan-opener.aspx',
      'https://www.iwusports.com/news/2025/8/29/mens-cross-country-cross-country-leads-way-at-titan-opener.aspx',
      'https://www.iwusports.com/sports/mens-cross-country/schedule/2026',
      'https://cciw.org/sports/2016/10/19/MCC_1019164256.aspx',
      'https://cciw.org/custompages/CCIW_Links/CrossCountry/Results/2016/info16.doc',
      'https://cciw.org/custompages/CCIW_Links/CrossCountry/Results/2016/6K.doc'
    ],
    trace: {
      mapSource: 'https://cciw.org/custompages/CCIW_Links/CrossCountry/Results/2016/8K.doc',
      // Pixel coordinates on the men's map's 1558×2000 render, north up.
      // The women's map shares the same base. Turned to fill the frame.
      rotate: -90,
      legs: {
        start: { pts: [[1300, 990], [1100, 990], [900, 990], [700, 990], [545, 990]] },
        // North loop, clockwise: far-west leg, Gregory St, Parkside Dr, back
        // west and down the inner leg to the junction.
        north: {
          pts: [
            [545, 990], [530, 940], [505, 800], [450, 760], [385, 700], [440, 590], [540, 375],
            [700, 372], [950, 375], [1000, 345], [1045, 295], [1180, 292], [1315, 295], [1325, 330],
            [1315, 500], [1300, 680], [1200, 705], [1090, 722], [990, 708], [900, 692], [870, 600],
            [830, 485], [700, 535], [570, 582], [585, 700], [605, 850], [630, 995]
          ]
        },
        // South loop: the long straight, past the water tower, up the wooded strip.
        south: {
          pts: [
            [630, 995], [622, 1150], [610, 1350], [595, 1580], [575, 1610], [470, 1612], [370, 1610],
            [370, 1460], [400, 1410], [460, 1360], [510, 1320], [540, 1230], [540, 1190], [510, 1140],
            [505, 1100], [520, 1060], [535, 1040], [530, 1010], [545, 990]
          ]
        },
        finishM: { pts: [[630, 995], [660, 1005], [900, 1015], [1100, 1023], [1290, 1030]] },
        // Women: down the straight, east at the bottom, up past the track and round to the line.
        finishW: {
          pts: [
            [630, 995], [622, 1150], [610, 1350], [595, 1580], [612, 1622], [650, 1638], [690, 1612],
            [730, 1450], [790, 1250], [845, 1110], [830, 1088], [720, 1085], [702, 1055], [725, 1030],
            [950, 1025], [1100, 1035], [1290, 1050]
          ]
        }
      },
      races: {
        M: {
          label: 'Start straight, north loop three times with the south loop between, then the run-in',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'south' }, { leg: 'north' },
            { leg: 'south' }, { leg: 'north' }, { leg: 'finishM' }
          ]
        },
        W: {
          label: 'Start straight, north loop twice with the south loop between, then down the straight and round the track',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'south' }, { leg: 'north' }, { leg: 'finishW' }
          ]
        }
      },
      layoutLabel: 'Two loops off one junction',
      describe: 'A flat, grassy town park: a big north loop and a wooded south loop, crossing at one junction'
    }
  };

  // North Park's first home meet in 20+ years (2024, co-hosted with
  // Concordia Chicago) and again in 2025, both 5K. No course map.
  COURSES['schiller-woods'] = {
    name: 'Schiller Woods',
    city: 'Schiller Park',
    state: 'IL',
    type: 'flat',
    features: [
      'Cook County forest preserve on the Des Plaines River floodplain',
      'Shared with Concordia University Chicago for the season opener'
    ],
    confidence: 'medium',
    notes: 'Venue of the North Park Invite / NPU-CUC Early Invite (2024, 2025; 5K for both races). No home meet in 2022–2023 or 2026; North Park hosted the 2024 CCIW Championships at St. James Farm. No course map or description was found, so the layout is generated; flat terrain is inferred from the riverside forest-preserve setting. North Park\'s earlier home course was Montrose Harbor (2011 CCIW host), which has 8K/6K maps but hasn\'t been used since.',
    sources: [
      'https://athletics.northpark.edu/news/2024/8/31/mens-cross-country-vikings-cross-country-opens-season-at-co-hosted-meet.aspx',
      'https://athletics.northpark.edu/sports/mens-cross-country/schedule/2025',
      'https://www.cucougars.com/news/2025/8/29/mens-cross-country-cougars-celebrate-four-seniors-in-npu-cuc-season-opener.aspx',
      'https://fpdcc.com/places/locations/schiller-woods/',
      'https://athletics.northpark.edu/news/2024/11/2/mens-cross-country-north-park-competes-at-hosted-cciw-championships.aspx'
    ]
  };

  // Traced from Wellesley's 2024 NEWMAC Championships map (one aerial with
  // the 8K drawn a mile at a time in five colors).
  COURSES['nehoiden'] = {
    name: 'Nehoiden Golf Club',
    city: 'Wellesley',
    state: 'MA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Wellesley College\'s own nine-hole golf course, a short walk from campus',
      'Start and finish by the golf house along the 6th fairway',
      'A long fairway out to a hairpin, a lap of the west fairways, and a loop round the far east holes',
      'Every lap comes back up the long northeast edge to the tip of the first fairway'
    ],
    confidence: 'medium',
    notes: 'Home of the Wellesley Invitational (a Friday-evening opener, 2021–2026) and host of the 2021 and 2024 NEWMAC Championships. The only map is one aerial with the 8K drawn a mile at a time in five colors and no arrows: running order comes from the colors and where each mile meets the next. The map is labelled 6k & 8k but shows no separate 6K; the women\'s route (the first three miles, then the white fourth mile straight to the finish) is inferred and its length matches 6K. Terrain is called rolling from the golf-course setting; no climb figure is published.',
    sources: [
      'https://wellesleyblue.com/news/2024/10/29/blue-set-to-host-newmac-cross-country-championships-on-saturday-november-2.aspx',
      'https://wellesleyblue.com/sports/womens-cross-country/schedule/2026',
      'https://mitathletics.com/sports/mens-cross-country/schedule/2021',
      'https://coastguardathletics.com/sports/womens-cross-country/schedule/2024',
      'https://athletics.mtholyoke.edu/sports/wxc/2026-27/schedule'
    ],
    trace: {
      mapSource: 'https://wellesleyblue.com/documents/2024/10/16/Nehoiden_XC_6k_8k_-1-.pdf',
      // Taller than wide: turned to fill the frame.
      rotate: 90,
      // Pixel coordinates on the map's 1523×2000 render, north up.
      legs: {
        // Red line, from the start line down the west side of the long fairway.
        start: { pts: [[432, 295], [455, 350], [480, 410], [505, 465], [522, 505], [545, 548]] },
        // From the tip of the fairway down its west side (later laps).
        tipDown: { pts: [[465, 150], [475, 200], [483, 260], [495, 330], [510, 400], [522, 460], [530, 510], [545, 548]] },
        east1: { pts: [[545, 548], [580, 562], [640, 568], [700, 562], [760, 557], [805, 568], [830, 595], [840, 640], [860, 685], [875, 705]] },
        hairpin: { pts: [[875, 705], [920, 745], [965, 790], [1005, 830], [1030, 855], [1028, 875], [1005, 887], [990, 890]] },
        middle: { pts: [[990, 890], [900, 893], [808, 895]] },
        // West along the middle, then the lap of the west fairways.
        west: {
          pts: [
            [808, 895], [720, 902], [650, 905], [580, 898], [520, 882], [480, 867], [462, 885], [448, 930],
            [440, 995], [458, 1040], [485, 1075], [535, 1125], [575, 1135]
          ]
        },
        bottom: { pts: [[575, 1135], [620, 1150], [660, 1175], [700, 1205], [735, 1238], [770, 1272], [800, 1288], [830, 1288], [858, 1265], [875, 1240]] },
        diag: { pts: [[875, 1240], [905, 1185], [940, 1100], [985, 1060], [1040, 1030]] },
        // Round the far east holes, ending at the junction at the top.
        eastLoop: {
          pts: [
            [1040, 1030], [1085, 1025], [1115, 1058], [1175, 1105], [1235, 1095], [1280, 1060], [1300, 1000],
            [1296, 915], [1250, 865], [1195, 845], [1150, 830]
          ]
        },
        diag2: { pts: [[1040, 1030], [1090, 985], [1135, 935], [1155, 870], [1150, 830]] },
        westCut: { pts: [[1150, 830], [1100, 842], [1060, 865], [1020, 885], [990, 890]] },
        // Up the long northeast edge to the tip of the first fairway.
        edge: {
          pts: [
            [1150, 830], [1125, 780], [1075, 730], [1025, 685], [960, 632], [900, 600], [850, 555], [800, 535],
            [750, 528], [700, 505], [660, 470], [620, 420], [590, 370], [565, 320], [540, 270], [515, 220],
            [488, 170], [465, 150]
          ]
        },
        // Mile 5's detour: south from the middle through the open ground.
        south: { pts: [[808, 895], [782, 975], [768, 1100], [748, 1195], [770, 1238], [810, 1255], [845, 1248], [875, 1240]] },
        finish: { pts: [[465, 150], [448, 200], [434, 260], [421, 320], [410, 385]] }
      },
      races: {
        M: {
          label: 'Two laps round the west and east holes, two trips up the northeast edge, then the south detour home',
          path: [
            { leg: 'start' }, { leg: 'east1' }, { leg: 'hairpin' }, { leg: 'middle' }, { leg: 'west' },
            { leg: 'bottom' }, { leg: 'diag' }, { leg: 'eastLoop' }, { leg: 'westCut' }, { leg: 'middle' },
            { leg: 'west' }, { leg: 'bottom' }, { leg: 'diag' }, { leg: 'eastLoop' }, { leg: 'edge' },
            { leg: 'tipDown' }, { leg: 'east1' }, { leg: 'hairpin' }, { leg: 'middle' }, { leg: 'west' },
            { leg: 'bottom' }, { leg: 'diag' }, { leg: 'diag2' }, { leg: 'edge' },
            { leg: 'tipDown' }, { leg: 'east1' }, { leg: 'hairpin' }, { leg: 'middle' }, { leg: 'south' },
            { leg: 'diag' }, { leg: 'diag2' }, { leg: 'edge' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'The men\'s first three miles, then the west holes once more and up the northeast edge to the finish',
          path: [
            { leg: 'start' }, { leg: 'east1' }, { leg: 'hairpin' }, { leg: 'middle' }, { leg: 'west' },
            { leg: 'bottom' }, { leg: 'diag' }, { leg: 'eastLoop' }, { leg: 'westCut' }, { leg: 'middle' },
            { leg: 'west' }, { leg: 'bottom' }, { leg: 'diag' }, { leg: 'eastLoop' }, { leg: 'edge' },
            { leg: 'tipDown' }, { leg: 'east1' }, { leg: 'hairpin' }, { leg: 'middle' }, { leg: 'west' },
            { leg: 'bottom' }, { leg: 'diag' }, { leg: 'diag2' }, { leg: 'edge' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Golf-course laps off one long fairway',
      describe: 'A rolling college golf course: out a long fairway to a hairpin, round the west and east holes, and back up the northeast edge'
    }
  };

  // Traced from Smith's 2023 NEWMAC Championships maps (separate men's 8K
  // and women's 6K aerials). The 8K map is the base; the women's loop round
  // the athletic fields was placed on it from the 6K map by matching the
  // river trail's zigzag and the track.
  COURSES['smith-college'] = {
    name: 'Smith College Cross Country Course',
    city: 'Northampton',
    state: 'MA',
    type: 'flat',
    kind: 'loop',
    features: [
      'Starts and finishes at Smith\'s track and athletic fields',
      'A long out-and-back trail along the Mill River with one sharp zigzag',
      'Woods and meadows at the far end: a big northern loop and a wooded southern loop',
      'Women finish with a lap round the outside of the athletic fields'
    ],
    confidence: 'high',
    notes: 'Smith\'s home course: the Smith Invitational (2023) and Ellen O\'Neil Invitational (2026, 6K), and host of the 2018, 2023 and 2026 NEWMAC Championships. The women\'s link to the south loop and their lap round the fields are placed from the 6K map by matching landmarks, so they are close but not exact. Flat terrain is inferred from the river floodplain setting; no climb figure is published.',
    sources: [
      'https://gosmithbears.com/sports/2023/10/17/2023-newmac-cross-country-championship-central.aspx',
      'https://gosmithbears.com/news/2026/9/19/cross-country-bears-post-perfect-score-at-ellen-o-neil-invitational.aspx',
      'https://gosmithbears.com/news/2026/10/31/cross-country-smith-places-third-as-host-of-newmac-championship.aspx',
      'https://gosmithbears.com/sports/womens-cross-country/schedule/2023',
      'https://babsonathletics.com/sports/womens-cross-country/schedule/2026',
      'https://tfrrs.org/results/xc/14602/2018_NEWMAC_Cross_Country_Championship',
      'https://gosmithbears.com/documents/2023/10/17/Smith_College_6k_Course_Map.pdf'
    ],
    trace: {
      mapSource: 'https://gosmithbears.com/documents/2023/10/17/Smith_College_8k_Course_Map.pdf',
      // Pixel coordinates on the 8K map's 2000×1545 render, north up.
      legs: {
        // Diagonally across the track infield to the north corner of the fields.
        start: { pts: [[1590, 832], [1612, 745], [1635, 660], [1655, 590], [1675, 530]] },
        // From the corner, west along the Mill River trail to the far junction.
        trail: {
          pts: [
            [1675, 530], [1645, 525], [1620, 528], [1607, 555], [1600, 605], [1575, 640], [1535, 665],
            [1480, 665], [1400, 645], [1330, 628], [1280, 618], [1255, 600], [1240, 565], [1225, 535],
            [1215, 532], [1205, 548], [1190, 580], [1165, 615], [1130, 640], [1100, 657], [1078, 682],
            [1060, 708], [1048, 712], [1045, 680], [1042, 655], [1020, 642], [990, 640], [900, 648],
            [850, 645], [780, 625], [730, 602], [680, 572], [640, 545], [615, 527], [590, 495]
          ]
        },
        // From the junction: the big northern loop (north up its east side),
        // down past mile 3, the dog-leg up to mile 2, and back up to the junction.
        west: {
          closed: true,
          pts: [
            [590, 495], [570, 460], [555, 420], [550, 380], [560, 340], [590, 300], [625, 250], [645, 200],
            [630, 170], [600, 140], [560, 110], [510, 80], [460, 58], [430, 70], [400, 110], [365, 155],
            [355, 200], [350, 270], [320, 340], [290, 365], [250, 385], [240, 410], [245, 470], [255, 530],
            [265, 580], [275, 615], [290, 655], [325, 690], [347, 712], [370, 728], [407, 752], [402, 685],
            [412, 652], [435, 640], [465, 640], [490, 637], [475, 595], [467, 565], [485, 540], [530, 520],
            [575, 502]
          ]
        },
        // The wooded southern loop, back up to the river trail.
        south: {
          pts: [
            [490, 637], [515, 685], [555, 740], [585, 757], [597, 800], [597, 875], [592, 950], [588, 1020],
            [580, 1100], [600, 1130], [660, 1152], [668, 1120], [680, 1060], [700, 980], [700, 920],
            [690, 850], [675, 825], [660, 760], [645, 675], [630, 600], [620, 545], [615, 527]
          ]
        },
        // Women: from the dog-leg southeast to the southern loop's west side.
        link: { pts: [[407, 752], [440, 775], [470, 800], [520, 822], [560, 842], [597, 862]] },
        // From the corner, diagonally back down the west side of the track.
        finish: { pts: [[1675, 530], [1625, 590], [1595, 640], [1565, 690], [1567, 740], [1572, 800], [1578, 852]] },
        // Women: south past the tennis courts and round the outside of the fields.
        fields: {
          pts: [
            [1578, 852], [1585, 930], [1590, 1007], [1613, 1003], [1650, 960], [1691, 914], [1768, 883],
            [1764, 780], [1760, 681], [1776, 565], [1753, 549], [1675, 534]
          ]
        }
      },
      races: {
        M: {
          label: 'Out along the river, two laps of the far loops, the wooded south loop, then back along the river',
          path: [
            { leg: 'start' }, { leg: 'trail' }, { leg: 'west', to: [490, 637], laps: 1 }, { leg: 'south' },
            { leg: 'trail', from: [615, 527], reverse: true }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Out along the river, one far loop, back along the river, then a lap round the athletic fields',
          path: [
            { leg: 'start' }, { leg: 'trail' }, { leg: 'west', from: [590, 495], to: [407, 752], reverse: true },
            { leg: 'link' }, { leg: 'south', from: [597, 862] }, { leg: 'trail', from: [615, 527], reverse: true },
            { leg: 'finish' }, { leg: 'fields' }, { leg: 'finish', to: [1572, 791] }
          ]
        }
      },
      layoutLabel: 'Out and back along the Mill River',
      describe: 'Out along a river trail from the track to wooded loops at the far end, then back to the athletic fields'
    }
  };

  // Wheaton's home course, already in this file for Brandeis: Wheaton and
  // Babson co-hosted their season opener here through 2024 (Suffolk's
  // Short Course Classic since 2025), and Wheaton hosted the 2022 and 2025
  // NEWMAC Championships on it.
  // https://wheatoncollegelyons.com/sports/womens-cross-country/schedule/2022
  // https://wheatoncollegelyons.com/sports/womens-cross-country/schedule/2024
  // https://wheatoncollegelyons.com/sports/2025/10/23/2022-newmac-womens-mens-cross-country-championships.aspx
  // https://babsonathletics.com/sports/womens-cross-country/schedule/2024

  // Mount Holyoke's campus course round Upper Lake. Its only map is a 2006
  // women's 5K sketch, not to scale, so there's no 8K/6K route to trace.
  COURSES['upper-lake'] = {
    name: 'Mount Holyoke Upper Lake Course',
    city: 'South Hadley',
    state: 'MA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Starts on the far end of the athletic fields by the Kendall complex',
      'A dirt road down to the canoe house, then a loop round Upper Lake past the equestrian field',
      'Two bridges, a steep downhill and a slight uphill on the lake loop'
    ],
    confidence: 'medium',
    notes: 'Mount Holyoke has no home meet in 2015–2026; its last were the Seven Sisters Championships in South Hadley (2009, 2014). The only map is a 2006 sketch of the women\'s 5K (two laps of the lake loop), not to scale and with no 6K or 8K, so the layout is generated. Rolling is inferred from the sketch\'s steep downhill and slight uphills.',
    sources: [
      'https://mtfxc.mit.edu/xc/Maps/Holyoke_5k.pdf',
      'https://athletics.mtholyoke.edu/sports/wxc/2014-15/schedule',
      'https://athletics.mtholyoke.edu/sports/wxc/2009-10/schedule',
      'https://athletics.mtholyoke.edu/sports/wxc/2026-27/schedule'
    ]
  };

  // Traced from St. Lawrence's Hoffmann 8000 m and 6000 m course maps (with
  // elevation profiles), posted on its course page.
  COURSES['hoffmann-course'] = {
    name: 'Ronald C. Hoffmann Cross Country Course',
    city: 'Canton',
    state: 'NY',
    type: 'hilly',
    kind: 'loop',
    climbPerKm: 14,
    features: [
      'On campus beside Newell and Leithead Field Houses, between County Route 27 and the Grasse River',
      'Field loops around the baseball diamond and the fields north of it',
      'A wooded loop down by the river, then the course\'s one big climb back up to the baseball field',
      'A long straightaway over the final 400 m'
    ],
    confidence: 'high',
    notes: 'St. Lawrence\'s home course: the Hoffmann Invitational every year (33rd edition in 2025) plus its alumni race. Hosted the 2024 and 2025 Liberty League Championships (2025 run by Clarkson) and the 2025 NCAA Mideast Regional. Mile marks and colours on the official maps set the running order. The elevation profiles show about 30 m from the river woods (about 350 m) up to the baseball field (about 383 m), climbed twice in each race. No climb figure is published: the 14 m/km is our sum of the rises on the 8K profile (about 114 m).',
    sources: [
      'https://saintsathletics.com/facilities/ronald-c-hoffmann-cross-country-course/36',
      'https://static.saintsathletics.com/custompages/pdfs/Hoffmann%206k.pdf',
      'https://saintsathletics.com/sports/mens-cross-country/schedule/2026',
      'https://saintsathletics.com/sports/2024/9/27/2024-liberty-league-cross-country-championships.aspx',
      'https://clarksonathletics.com/sports/2025/10/29/2025-liberty-league-championship-program.aspx',
      'https://saintsathletics.com/sports/2025/9/26/ncaa-diii-regionals-championships.aspx',
      'https://athletics.ithaca.edu/news/2025/10/31/womens-cross-country-cross-country-travels-to-st-lawrence-for-liberty-league-championships-this-saturday.aspx'
    ],
    trace: {
      mapSource: 'https://static.saintsathletics.com/custompages/pdfs/Hoffmann%208k.pdf',
      // Pixel coordinates on the 8K map's 1545×2000 render, north up. The
      // 6K map shares the same base image.
      legs: {
        // From the start box by County Route 27 diagonally southwest across
        // the field to its southwest corner. The men's second loop runs it too.
        diag: { pts: [[1380, 450], [1340, 482], [1295, 520], [1230, 568], [1150, 625], [1060, 668], [950, 715], [870, 750], [838, 768]] },
        // Up the west side of the field to the baseball diamond.
        west: { pts: [[838, 768], [810, 750], [790, 725], [765, 690], [740, 645], [712, 605], [695, 580], [682, 545]] },
        // Round the baseball diamond, east past the 2-mile mark, then the
        // northeast field loop to the corner by the start.
        ball: {
          pts: [
            [682, 545], [686, 505], [710, 478], [750, 450], [790, 422], [810, 413], [845, 416], [870, 440],
            [882, 480], [893, 525], [905, 570], [920, 610], [940, 636], [975, 642], [1015, 636], [1060, 630],
            [1110, 625], [1150, 620], [1158, 600], [1145, 565], [1118, 515], [1102, 470], [1096, 425],
            [1110, 398], [1145, 375], [1195, 342], [1240, 308], [1270, 302], [1300, 322], [1340, 370],
            [1385, 435]
          ]
        },
        // Down the east edge along County Route 27 to the 1-mile mark.
        east: { pts: [[1385, 435], [1420, 475], [1450, 505], [1468, 532], [1477, 565], [1472, 600], [1456, 632], [1443, 662]] },
        // Down through the woods toward the river, the far western bend, and
        // the big climb back up to the baseball diamond.
        woods: {
          pts: [
            [1443, 662], [1440, 695], [1428, 722], [1375, 768], [1275, 848], [1180, 925], [1135, 965],
            [1118, 1000], [1110, 1028], [1092, 1032], [1068, 1015], [1035, 997], [1008, 1005], [992, 1040],
            [975, 1090], [948, 1125], [900, 1145], [820, 1150], [730, 1140], [682, 1120], [663, 1080],
            [656, 1000], [664, 905], [680, 825], [705, 758], [732, 715], [745, 690], [735, 660], [705, 615],
            [683, 575], [682, 545]
          ]
        },
        // Men: the south field loop, then up the long line to the curl at the 1-mile mark.
        south: {
          pts: [
            [838, 768], [835, 800], [845, 825], [880, 836], [935, 852], [985, 895], [1020, 925], [1060, 895],
            [1150, 815], [1250, 735], [1350, 660], [1420, 602], [1462, 562], [1477, 565]
          ]
        },
        // Women: from the east side of the diamond back across the field to the southwest corner.
        cut: { pts: [[905, 572], [912, 605], [865, 630], [765, 668], [762, 682], [780, 708], [810, 750], [838, 770]] },
        // The final straightaway northeast to the line by County Route 27.
        finish: { pts: [[840, 775], [900, 754], [1000, 718], [1150, 660], [1300, 606], [1390, 572]] }
      },
      races: {
        M: {
          label: 'The baseball and northeast field loops, the river woods twice, then the south field loop and the long run-in',
          path: [
            { leg: 'diag' }, { leg: 'west' }, { leg: 'ball' }, { leg: 'east' }, { leg: 'woods' }, { leg: 'ball' },
            { leg: 'diag' }, { leg: 'south' }, { leg: 'east', from: [1477, 565] }, { leg: 'woods' }, { leg: 'ball' },
            { leg: 'east', to: [1477, 565] }, { leg: 'south', reverse: true }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'The baseball and northeast field loops, the river woods twice, then back across the field to the run-in',
          path: [
            { leg: 'diag' }, { leg: 'west' }, { leg: 'ball' }, { leg: 'east' }, { leg: 'woods' }, { leg: 'ball' },
            { leg: 'east' }, { leg: 'woods' }, { leg: 'ball', to: [905, 572] }, { leg: 'cut' }, { leg: 'finish' }
          ]
        }
      },
      // The rise to the baseball diamond, the high ground of the course.
      hills: [{ x: 780, y: 520, r: 230, h: 1 }],
      layoutLabel: 'Field loops and a river woods loop',
      describe: 'Campus fields above the Grasse River, with a woods loop down by the river and a steep climb back to the baseball diamond'
    }
  };

  // Clarkson has no home course; it hosted the 2025 Liberty League
  // Championships on St. Lawrence's course, eleven miles away.

  // RIT has no home meet of its own; it hosted the 2025 NCAA Niagara Regional
  // at Genesee Valley Park, already traced for Rochester.

  // Vassar's home meets. No course map found.
  COURSES['vassar-preserve'] = {
    name: 'The Preserve at Vassar (Vassar Farm)',
    city: 'Poughkeepsie',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Vassar\'s 500-acre farm and ecological preserve across Raymond Ave from campus',
      'Starts by the rugby fields, then a cross country path carved through the trees',
      'Marked 5K, 6K and 8K courses'
    ],
    confidence: 'medium',
    notes: 'Home of every Vassar home meet: the Vassar Season Starter and the Ron Stonitsch Invitational (2023–2026). Also Marist\'s season opener (men 6K, women 5K) and the 2017 and 2022 Liberty League Championships (8K in 2022). No course map was found, so the layout is generated. Vassar Athletics calls the trail a loop; rolling terrain is inferred from the preserve\'s contour map, not from a published profile.',
    sources: [
      'https://www.vassarathletics.com/facilities/?id=13',
      'https://www.vassar.edu/sites/default/files/2026-06/Preserve-Overview-March-2026-v3.pdf',
      'https://www.vassarathletics.com/sports/mens-cross-country/schedule/2026',
      'https://www.vassarathletics.com/news/2025/8/25/mens-cross-country-cross-country-begins-2025-slate-with-vassar-season-starter.aspx',
      'https://goredfoxes.com/news/2024/8/30/mens-cross-country-cross-country-set-for-2024-home-meet-at-vassar-farm',
      'https://athletics.ithaca.edu/news/2022/10/29/mens-cross-country-mens-cross-country-takes-fourth-at-liberty-league-championships.aspx',
      'https://ritathletics.com/news/2017/10/28/womens-cross-country-places-fourth-at-2017-liberty-league-championships.aspx'
    ]
  };

  // HWS's home meet. No course map found.
  COURSES['seneca-lake-state-park'] = {
    name: 'Seneca Lake State Park',
    city: 'Geneva',
    state: 'NY',
    type: 'flat',
    kind: 'loop',
    features: [
      'A state park on the north shore of Seneca Lake',
      'Part of the course runs along the lake'
    ],
    confidence: 'medium',
    notes: 'HWS\'s home course: the Cross Country Only (CCOC) Championships (men 8K, women 6K; 2023 and 2025), renamed the Warner-Fleury Invitational in 2026, and the 2023 Liberty League Championships. No course map was found, so the layout is generated. Flat terrain is inferred from the lakeshore setting and the loop is assumed; no source describes the route.',
    sources: [
      'https://hwsathletics.com/news/2023/10/13/william-smith-cross-country-ccoc-championships-return-to-seneca-lake-state-park.aspx',
      'https://hwsathletics.com/sports/mens-cross-country/schedule/2026',
      'https://hwsathletics.com/sports/mens-cross-country/schedule/2023',
      'https://ny.milesplit.com/venues/15963',
      'https://hwsathletics.com/news/2021/10/16/hobart-cross-country-statesmen-finish-2nd-in-ccoc-championships.aspx'
    ]
  };

  // RPI's usual home venue. No course map found.
  COURSES['saratoga-spa-state-park'] = {
    name: 'Saratoga Spa State Park',
    city: 'Saratoga Springs',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A certified 5K cross country course through the state park, starting in the open field north of the Hall of Springs',
      'Mixed footing: grass, asphalt, gravel and dirt',
      'Used by Section 2 high schools and for past USATF national 5K championships'
    ],
    confidence: 'medium',
    notes: 'RPI\'s home venue: the RPI Saratoga Invitational in past years, the RPI Harvest Classic (2024) and the RPI Alumni Cup (2025, 5K). RPI and Union co-hosted the 2021 Liberty League Championships here (men 8K, women 6K). In 2026 RPI moved its home meet to the new Fairgrounds Showdown at the Washington County Fairgrounds, Greenwich NY, which has no map or description either. No race map of the park was found, so the layout is generated; rolling terrain and a loop are assumed.',
    sources: [
      'https://rpiathletics.com/sports/mens-cross-country/schedule/2024',
      'https://rpiathletics.com/news/2025/8/30/cross-country-mixes-past-and-present-at-rpi-alumni-cup.aspx',
      'https://rpiathletics.com/sports/2021/10/30/womens-cross-country-103021.aspx',
      'https://rpiathletics.com/news/2021/10/30/mens-cross-country-wins-fifth-straight-title.aspx',
      'https://williamsrecord.com/2018/10/mens-and-womens-cross-country-finish-second-at-saratoga-invitational/',
      'https://adirondack.usatf.org/events/2021/2021-saratoga-cross-country-classic',
      'https://rpiathletics.com/news/2026/6/10/rpi-announces-2026-mens-and-womens-cross-country-schedules.aspx'
    ]
  };

  // Union hasn't hosted a meet since co-hosting the 2021 Liberty League
  // Championships here with RPI.

  // Traced from UWL's 2022 Jim Drews (8K) and Tori Neubauer (6K) maps,
  // which were also the 2022 WIAC Championship maps.
  COURSES['maple-grove'] = {
    name: 'Maple Grove Venues',
    city: 'West Salem',
    state: 'WI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A south loop of fairways and a pond, and a north loop of hairpin "fingers" up a hillside',
      'Start straight along the south edge, then an outer lap and an inner lap of the south loop',
      'The fingers loop: a long diagonal, three up-and-back fingers and a run down the spectator lane',
      'Finish on the north side of the south loop, by the team camp'
    ],
    confidence: 'high',
    notes: 'Home of UW-La Crosse\'s Jim Drews / Tori Neubauer Invitational from 2022 through at least 2024 (it was at Ettrick Golf Club before that), and of the 2022 WIAC Championships. UWL\'s 2026 schedule has only an alumni meet at Myrick Park at home. Terrain type is inferred from the map (a hillside north loop); no climb figure is published.',
    sources: [
      'https://uwlathletics.com/sports/2024/9/6/2024-drews-neubauer-invitational.aspx',
      'https://uwlathletics.com/news/2024/10/19/uwl-captures-drews-invitational.aspx',
      'https://uwlathletics.com/sports/2019/9/10/2019-drews-neubauer-invitational.aspx',
      'https://wiacsports.com/sports/2022/9/26/MXC_0926222613.aspx',
      'https://uwlathletics.com/news/2026/8/11/cross-country-teams-announce-2026-schedules.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwlathletics.com/documents/2022/10/6/Course_Map_-_Women_2022.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwlathletics.com/documents/2022/10/6/Course_Map_-_Men_2022.pdf',
      // Pixel coordinates on the men's map's 2000×1545 render, north up.
      // The women's map shares the same base.
      legs: {
        start: { pts: [[1262, 1228], [1150, 1240], [1000, 1255], [870, 1268]] },
        // Outer lap of the south loop: west along the south edge, round the
        // west end and back east along the north side to the finish line.
        outer: {
          pts: [
            [870, 1268], [700, 1235], [490, 1200], [350, 1182], [275, 1145], [250, 1085], [285, 1020],
            [350, 965], [425, 905], [580, 915], [700, 945], [785, 965], [860, 925], [1000, 950],
            [1150, 975], [1240, 995]
          ]
        },
        // Inner lap: west through the middle, round the pond, east along the
        // south fairway and north to the fingers.
        inner: {
          pts: [
            [1240, 995], [1245, 1035], [1100, 1030], [900, 1020], [790, 1015], [700, 980], [640, 985],
            [600, 1030], [582, 1080], [580, 1130], [600, 1145], [680, 1140], [750, 1127], [900, 1130],
            [1020, 1132], [1150, 1136], [1260, 1140], [1310, 1128], [1370, 1088], [1440, 1080],
            [1455, 1000], [1458, 880], [1460, 775]
          ]
        },
        // The 2K fingers loop: diagonal northwest, the fingers, and back down the spectator lane.
        fingers: {
          closed: true,
          pts: [
            [1460, 775], [1350, 705], [1220, 630], [1090, 550], [1080, 505], [1095, 470], [1175, 485],
            [1300, 550], [1405, 605], [1455, 575], [1450, 450], [1443, 330], [1445, 312], [1490, 310],
            [1525, 345], [1535, 450], [1545, 560], [1550, 625], [1575, 660], [1635, 640], [1610, 530],
            [1580, 400], [1550, 280], [1545, 215], [1580, 145], [1640, 105], [1700, 100], [1730, 130],
            [1700, 190], [1655, 262], [1650, 400], [1655, 560], [1660, 730], [1640, 800], [1560, 790],
            [1490, 780]
          ]
        },
        // Back south past the clubhouse and west along the south fairway to the outer loop.
        back: {
          pts: [
            [1490, 780], [1475, 850], [1470, 950], [1465, 1100], [1380, 1105], [1320, 1145], [1130, 1150],
            [900, 1148], [750, 1145], [680, 1155], [590, 1165], [490, 1200]
          ]
        }
      },
      races: {
        M: {
          label: 'South loop twice, the fingers loop twice, then back round the south loop to the finish',
          path: [
            { leg: 'start' }, { leg: 'outer' }, { leg: 'inner' }, { leg: 'fingers' }, { leg: 'fingers' },
            { leg: 'back' }, { leg: 'outer', from: [490, 1200] }
          ]
        },
        W: {
          label: 'South loop twice, the fingers loop once, then back round the south loop to the finish',
          path: [
            { leg: 'start' }, { leg: 'outer' }, { leg: 'inner' }, { leg: 'fingers' },
            { leg: 'back' }, { leg: 'outer', from: [490, 1200] }
          ]
        }
      },
      layoutLabel: 'South loop and a fingers loop',
      describe: 'Two laps of a pond-side south loop, then hairpin fingers up the north hillside'
    }
  };

  // Traced from UW-Eau Claire's 8K and 6K maps for the Blugold Invitational
  // (map by Jacob Burandt, elevation profile by Burandt and Sean Hartnett).
  COURSES['whitetail'] = {
    name: 'Whitetail Golf Course',
    city: 'Colfax',
    state: 'WI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Fairways of a golf course, run as two big laps with different middles',
      'A long west side along the highway, and a north edge along the road past the pond',
      'A narrow hairpin around the start area and a curl round the lower pond',
      'Finish straight north up the fairway past the start'
    ],
    confidence: 'high',
    notes: 'Home of UW-Eau Claire\'s Blugold Invitational (at least 2021–2025) and host of the NCAA DIII North Regional (2021, 2025) and the WIAC Championships (2018 by UWEC, 2021 by UW-Stout). UW-Stout\'s only home meet is an alumni meet at Riverside Park in Menomonie, so Stout uses the course it hosted the 2021 WIAC meet on. The maps\' elevation profiles show about 25 m of relief and many short rises; no climb figure is given.',
    sources: [
      'https://blugolds.com/sports/2023/9/5/2023-blugold-meet-info.aspx',
      'https://blugolds.com/news/2025/7/22/cross-country-teams-set-schedule-for-2025-seasons.aspx',
      'https://wiacsports.com/sports/2018/9/19/MXC_0919181536.aspx',
      'https://uwplatt.prestosports.com/links/6d8jrh',
      'https://wiacsports.com/sports/2021/10/27/MXC_1027214513.aspx',
      'https://stoutbluedevils.com/sports/mens-cross-country/schedule',
      'https://dbukjj6eu5tsf.cloudfront.net/sidearm.sites/uweauclaire.sidearmsports.com/documents/2023/9/5/Women_s_6K_Course.pdf'
    ],
    trace: {
      mapSource: 'https://dbukjj6eu5tsf.cloudfront.net/sidearm.sites/uweauclaire.sidearmsports.com/documents/2023/9/5/Men_s_8K_Course.pdf',
      // Pixel coordinates on the men's map's 1545×2000 render, north up. The
      // women's map is the same photo shifted about 30 px up. Turned to fill the frame.
      rotate: -90,
      legs: {
        // From the start line down the east side of the start hairpin and the
        // long fairway to the south corner, then back northwest to the highway side.
        east: {
          pts: [
            [878, 1060], [882, 1120], [895, 1210], [915, 1290], [940, 1340], [965, 1390], [1000, 1480],
            [1043, 1625], [1090, 1720], [1125, 1800], [1135, 1840], [1115, 1862], [1040, 1858],
            [960, 1820], [920, 1790], [880, 1750], [850, 1705], [825, 1665], [790, 1640], [715, 1620],
            [655, 1595], [600, 1562]
          ]
        },
        // Along the highway to the northwest corner.
        west: {
          pts: [
            [600, 1562], [540, 1490], [450, 1400], [370, 1300], [300, 1180], [240, 1050], [195, 920],
            [175, 820], [178, 730], [200, 700]
          ]
        },
        // East along the inner fairway, down the middle and round the lower pond.
        diag: {
          pts: [
            [200, 700], [300, 720], [420, 745], [540, 770], [545, 800], [530, 900], [518, 1000],
            [520, 1100], [545, 1220], [575, 1330], [600, 1410], [625, 1460], [650, 1495], [675, 1510],
            [700, 1505], [710, 1485], [700, 1440], [688, 1395]
          ]
        },
        north: {
          pts: [[688, 1395], [686, 1300], [684, 1150], [680, 1000], [672, 880], [662, 780], [640, 705], [615, 678]]
        },
        // West along the road past the upper pond.
        road: { pts: [[615, 678], [520, 676], [400, 676], [290, 680], [230, 688], [200, 700]] },
        // The start hairpin: over the top, down its west side and out northwest.
        u: {
          pts: [
            [878, 1060], [868, 1035], [840, 1028], [812, 1040], [808, 1075], [830, 1170], [860, 1270],
            [890, 1370], [925, 1480], [940, 1530], [930, 1563], [880, 1572], [820, 1568], [790, 1552],
            [755, 1515], [722, 1470], [700, 1430], [688, 1395]
          ]
        },
        finish: { pts: [[878, 1060], [876, 1000], [872, 945]] }
      },
      races: {
        M: {
          label: 'A big lap round the pond, two laps through the start hairpin, then the run-in',
          path: [
            { leg: 'east' }, { leg: 'west' }, { leg: 'diag' }, { leg: 'north' }, { leg: 'road' },
            { leg: 'west', reverse: true }, { leg: 'east', reverse: true }, { leg: 'u' }, { leg: 'north' },
            { leg: 'road' }, { leg: 'west', reverse: true }, { leg: 'east', reverse: true }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Down the start hairpin and round the pond, one lap through the hairpin, then the run-in',
          path: [
            { leg: 'u', from: [812, 1060] }, { leg: 'diag', reverse: true }, { leg: 'west', reverse: true },
            { leg: 'east', reverse: true }, { leg: 'u' }, { leg: 'north' }, { leg: 'road' },
            { leg: 'west', reverse: true }, { leg: 'east', reverse: true }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Two laps through the fairways',
      describe: 'A rolling golf course: long laps along the highway and the road, through a start-area hairpin'
    }
  };

  // Traced from UW-Oshkosh's official 8K and 6K maps for the 2025 WIAC
  // Championships, the course's first season.
  COURSES['xc-ranch'] = {
    name: 'XC Ranch (Moore\'s Field of Dreams)',
    city: 'Oshkosh',
    state: 'WI',
    type: 'flat',
    kind: 'loop',
    features: [
      'A purpose-built cross country course on open farmland, opened in 2025',
      'A long diagonal start across the middle field to the northeast corner',
      'Switchbacks across the north field, and two hairpin fingers on the east side',
      'A west loop round the woods and the south edge, run three times by the men'
    ],
    confidence: 'high',
    notes: 'UW-Oshkosh\'s home course since 2025: the Titan Fall Classic (2025, 2026), the Oshkosh Open (2025) and the 2025 WIAC Championships. UWO\'s earlier home course was Lake Breeze Golf Club in Winneconne. Flat terrain is inferred from the farm-field setting; no elevation data is published.',
    sources: [
      'https://uwoshkoshtitans.com/facilities/?id=640',
      'https://wiacsports.com/sports/2025/9/16/MXC_0916253348.aspx',
      'https://uwoshkoshtitans.com/news/2025/9/19/womens-cross-country-feitl-leads-titans-at-home-course-debut.aspx',
      'https://uwoshkoshtitans.com/news/2025/10/24/mens-cross-country-hertel-leads-titans-in-titan-open.aspx',
      'https://stoutbluedevils.com/sports/mens-cross-country/schedule',
      'https://s3.amazonaws.com/sidearm.sites/wiacsports.com/documents/2025/10/14/2025_WIAC_Championship_Course_Map_Women.pdf'
    ],
    trace: {
      mapSource: 'https://s3.amazonaws.com/sidearm.sites/wiacsports.com/documents/2025/10/14/2025_WIAC_Championship_Course_Map_Men.pdf',
      // Pixel coordinates on the men's map's 1414×2000 render, north up. The
      // women's map is the same photo slightly shifted. Turned to fill the frame.
      rotate: -90,
      legs: {
        start: {
          pts: [
            [500, 1260], [560, 1150], [620, 1065], [680, 960], [740, 880], [800, 780], [860, 680],
            [930, 575], [990, 490], [1040, 410], [1075, 350], [1090, 300]
          ]
        },
        // West along the north edge and down the west side.
        top: {
          pts: [
            [1090, 300], [1085, 262], [1060, 240], [900, 238], [700, 238], [500, 240], [350, 245],
            [295, 262], [282, 300], [280, 380], [283, 440]
          ]
        },
        left: { pts: [[283, 440], [283, 480], [290, 525], [310, 545]] },
        mid: { pts: [[310, 545], [400, 550], [500, 552], [570, 555], [600, 565]] },
        // The west loop: down beside the woods, round the southwest, along the
        // south edge, up the east side to the middle.
        west: {
          pts: [
            [600, 565], [625, 590], [635, 640], [637, 700], [638, 790], [620, 830], [590, 845],
            [460, 858], [400, 870], [375, 910], [355, 970], [320, 1020], [275, 1050], [258, 1080],
            [258, 1200], [260, 1350], [262, 1480], [275, 1515], [400, 1522], [560, 1525], [665, 1522],
            [760, 1515], [820, 1490], [900, 1440], [950, 1395], [970, 1330], [968, 1250], [940, 1195],
            [900, 1180], [860, 1165], [845, 1130], [840, 1040], [838, 970], [860, 945]
          ]
        },
        // East, up the east side and down and up the two fingers to the northeast corner.
        east: {
          pts: [
            [860, 945], [960, 935], [1060, 925], [1150, 918], [1180, 895], [1185, 820], [1182, 600],
            [1178, 460], [1160, 430], [1135, 430], [1125, 460], [1128, 600], [1130, 690], [1110, 740],
            [1060, 748], [1010, 745], [998, 700], [1020, 655], [1060, 600], [1075, 520], [1085, 430],
            [1095, 330], [1090, 300]
          ]
        },
        // The north-field switchbacks.
        switchbacks: {
          pts: [
            [283, 440], [300, 460], [350, 470], [400, 490], [405, 525], [360, 535], [330, 530],
            [322, 480], [322, 330], [345, 300], [450, 293], [600, 288], [800, 285], [960, 288],
            [965, 310], [945, 320], [800, 322], [600, 322], [420, 328], [397, 345], [395, 385],
            [430, 412], [520, 405], [650, 395], [760, 392], [835, 400], [862, 430], [860, 465],
            [820, 515], [790, 570], [775, 630], [755, 655], [730, 652]
          ]
        },
        curl: {
          pts: [
            [730, 652], [705, 630], [692, 580], [690, 530], [660, 495], [600, 470], [570, 472],
            [548, 500], [550, 535], [575, 560], [605, 575], [625, 590]
          ]
        },
        // Last kilometer: the east side and a finger, then down the middle to the finish.
        finish: {
          pts: [
            [860, 945], [960, 945], [1060, 940], [1160, 935], [1205, 890], [1212, 700], [1210, 490],
            [1190, 430], [1160, 410], [1130, 420], [1120, 560], [1112, 700], [1090, 740], [1040, 745],
            [1020, 700], [1050, 640], [1075, 560], [1080, 510], [1060, 490], [1030, 515], [980, 570],
            [930, 640], [880, 720], [840, 820], [810, 920], [800, 1050], [800, 1160], [830, 1230],
            [872, 1282]
          ]
        }
      },
      races: {
        M: {
          label: 'Start diagonal, three west loops with the north field and east fingers between, then the run-in',
          path: [
            { leg: 'start' }, { leg: 'top' }, { leg: 'left' }, { leg: 'mid' }, { leg: 'west' },
            { leg: 'east' }, { leg: 'top' }, { leg: 'switchbacks' }, { leg: 'curl' },
            { leg: 'west', from: [625, 590] }, { leg: 'east' }, { leg: 'top' }, { leg: 'left' },
            { leg: 'mid' }, { leg: 'west' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Start diagonal, two west loops with the north field and east fingers between, then the run-in',
          path: [
            { leg: 'start' }, { leg: 'top' }, { leg: 'left' }, { leg: 'mid' }, { leg: 'west' },
            { leg: 'east' }, { leg: 'top' }, { leg: 'switchbacks' }, { leg: 'curl' },
            { leg: 'west', from: [625, 590] }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Winding loops on open farmland',
      describe: 'A flat, purpose-built farm course of switchbacks, hairpin fingers and a big west loop'
    }
  };

  // Traced from UW-Stevens Point's maps for the 2024 WIAC Championships.
  COURSES['wisconsin-river-golf-club'] = {
    name: 'Wisconsin River Golf Club',
    city: 'Stevens Point',
    state: 'WI',
    type: 'flat',
    kind: 'loop',
    features: [
      'Golf course fairways between West River Drive and the Wisconsin River',
      'A big northeast loop of fairways, and a long out-and-back south along the river',
      'One junction in the middle links the loop, the diagonal and a short cut to the start straight',
      'Finish on the start straight by the road'
    ],
    confidence: 'medium',
    notes: 'UW-Stevens Point\'s championship venue: it hosted the WIAC Championships here in 2008, 2016 and 2024. UWSP\'s only regular home meet is an alumni meet at Iverson Park (no map or distances). Flat terrain is inferred from the riverside setting; no elevation data is published. The women\'s map is printed upside down; its final loop near the start was converted onto the men\'s map.',
    sources: [
      'https://wiacsports.com/sports/2024/9/16/MXC_0916242701.aspx',
      'https://athletics.uwsp.edu/news/2008/10/20/08MXC_07.aspx',
      'https://athletics.uwsp.edu/news/2026/6/1/uwsp-cross-country-docket-unveiled-for-2026-season.aspx',
      'https://s3.amazonaws.com/sidearm.sites/wiacsports.com/documents/2024/10/10/2024_Championship_Map_Women.pdf'
    ],
    trace: {
      mapSource: 'https://s3.amazonaws.com/sidearm.sites/wiacsports.com/documents/2024/10/10/2024_Championship_Map_Men.pdf',
      // Taller than wide: turned to fill the frame.
      rotate: 90,
      // Pixel coordinates on the men's map's 2000×1506 render, north up.
      legs: {
        start: { pts: [[510, 320], [560, 300], [640, 272]] },
        // The northeast loop, clockwise: along the road, down the east end,
        // back southwest to the junction.
        loop: {
          pts: [
            [640, 272], [800, 210], [950, 155], [1100, 95], [1160, 75], [1205, 90], [1222, 140],
            [1225, 250], [1210, 320], [1150, 355], [1080, 385], [1000, 415], [940, 420], [900, 410],
            [880, 380], [840, 385], [760, 410], [690, 430]
          ]
        },
        // The cut from the junction north to the start straight.
        cut: { pts: [[690, 430], [705, 380], [700, 330], [680, 295], [640, 272]] },
        diag: { pts: [[690, 430], [600, 480], [500, 530], [400, 580], [300, 615], [250, 640]] },
        westOut: { pts: [[250, 640], [215, 680], [190, 750], [180, 830], [210, 890], [235, 915]] },
        southOut: {
          pts: [
            [235, 915], [300, 995], [400, 1090], [500, 1180], [560, 1225], [600, 1250], [585, 1285],
            [560, 1315], [590, 1350], [700, 1365], [830, 1375]
          ]
        },
        // First lap only: a small loop at the far end.
        tip: { pts: [[830, 1375], [850, 1320], [900, 1318], [912, 1360], [910, 1405], [885, 1415], [860, 1385], [845, 1345]] },
        back: {
          pts: [
            [845, 1345], [780, 1290], [680, 1230], [585, 1165], [480, 1090], [415, 1010], [385, 945],
            [368, 880], [352, 820], [300, 775], [245, 740], [240, 690], [250, 640]
          ]
        },
        // Women's finish (from the upside-down women's map): a small loop
        // south of the start, out east through the loop and back along the road.
        finishW: {
          pts: [
            [605, 470], [595, 495], [505, 495], [425, 525], [365, 500], [350, 460], [405, 440],
            [465, 425], [460, 390], [485, 365], [555, 350], [685, 325], [805, 305], [905, 290],
            [1025, 270], [1055, 260], [1085, 230], [1065, 190], [1015, 155], [905, 190], [785, 225],
            [675, 270], [660, 290]
          ]
        }
      },
      races: {
        M: {
          label: 'The northeast loop, the river out-and-back twice with the loop between, then the loop backwards to the finish',
          path: [
            { leg: 'start' }, { leg: 'loop' }, { leg: 'diag' }, { leg: 'westOut' }, { leg: 'southOut' },
            { leg: 'tip' }, { leg: 'back' }, { leg: 'diag', reverse: true }, { leg: 'cut' }, { leg: 'loop' },
            { leg: 'diag' }, { leg: 'westOut' }, { leg: 'southOut' }, { leg: 'back' },
            { leg: 'diag', reverse: true }, { leg: 'loop', reverse: true }
          ]
        },
        W: {
          label: 'The northeast loop, the river out-and-back, the loop again, then a finishing loop by the start',
          path: [
            { leg: 'start' }, { leg: 'loop' }, { leg: 'diag' }, { leg: 'westOut' }, { leg: 'southOut' },
            { leg: 'tip' }, { leg: 'back' }, { leg: 'diag', reverse: true }, { leg: 'cut' }, { leg: 'loop' },
            { leg: 'diag', to: [605, 470] }, { leg: 'finishW' }
          ]
        }
      },
      layoutLabel: 'A fairway loop and a river out-and-back',
      describe: 'A flat riverside golf course: a big fairway loop and a long out-and-back along the river'
    }
  };

  // Traced from the 2026 WIAC Championships 8K and 6K maps (course design and
  // survey by Jeff Miller and Justin Krause, map by Sean Hartnett).
  COURSES['uww-campus'] = {
    name: 'UW-Whitewater Campus Course',
    city: 'Whitewater',
    state: 'WI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'The only on-campus course in the WIAC, through the athletic fields on the north end of campus',
      'Start and finish on the fields west of Kachel Fieldhouse',
      'A field loop past the baseball diamond, then wooded trails over a moraine on the west edge of campus',
      'A long loop through the woods with an out-and-back to the far corner'
    ],
    confidence: 'high',
    notes: 'Home of UW-Whitewater\'s Tom Hoffman Invitational and Warhawk Open, and of the WIAC Championships in 1985, 1990, 2000, 2009, 2017 and 2026. The maps\' elevation profiles run between about 250 and 270 m, with four short climbs; no climb figure is given.',
    sources: [
      'https://uwwsports.com/facilities/?id=81',
      'https://uwwsports.com/news/2025/9/20/mens-cross-country-warhawk-men-sweep-top-three-at-tom-hoffman-invite.aspx',
      'https://uwwsports.com/news/2024/10/25/mens-cross-country-uww-men-finish-first-in-warhawk-open.aspx',
      'https://wiacsports.com/tournaments/?id=5',
      'https://wiacsports.com/images/2026/10/20/2026_WIAC_Championship_Course_Map_Women.jpg'
    ],
    trace: {
      mapSource: 'https://wiacsports.com/images/2026/10/20/2026_WIAC_Championship_Course_Map_Men.jpg',
      // Pixel coordinates on the men's 2000×1551 map image. North is to the
      // left; the frame doesn't need north up.
      legs: {
        start: {
          pts: [[1895, 755], [1905, 850], [1912, 950], [1920, 1100], [1928, 1200], [1930, 1265], [1910, 1295], [1880, 1305]]
        },
        // West along the south path to the junction by the soccer fields.
        south: {
          pts: [
            [1880, 1305], [1800, 1318], [1650, 1322], [1550, 1325], [1420, 1320], [1340, 1305],
            [1300, 1270], [1260, 1225], [1225, 1195], [1195, 1178]
          ]
        },
        // The field loop past the baseball diamond, back to the junction (2K).
        field: {
          pts: [
            [1195, 1178], [1100, 1172], [1000, 1170], [880, 1168], [760, 1166], [722, 1158], [708, 1120],
            [706, 1000], [706, 880], [708, 790], [722, 750], [800, 746], [900, 745], [960, 748],
            [975, 775], [976, 900], [972, 1000], [940, 1040], [915, 1075], [908, 1110], [925, 1140],
            [960, 1150], [1060, 1155], [1160, 1160], [1200, 1180]
          ]
        },
        mid: {
          pts: [[1200, 1180], [1260, 1200], [1350, 1213], [1450, 1220], [1505, 1218], [1560, 1195], [1650, 1188], [1800, 1185], [1900, 1183]]
        },
        corner: { pts: [[1900, 1183], [1935, 1192], [1945, 1240], [1940, 1285], [1910, 1300], [1880, 1305]] },
        // From the junction west to the woods.
        toWoods: {
          pts: [[1195, 1178], [1100, 1186], [1000, 1188], [880, 1190], [790, 1192], [720, 1180], [698, 1150], [692, 1050], [690, 960], [690, 900]]
        },
        // North along the edge of the woods to the far end.
        edge: {
          pts: [
            [690, 900], [675, 890], [650, 890], [600, 900], [500, 912], [400, 920], [300, 925], [200, 930],
            [110, 932], [75, 920], [62, 880], [62, 820], [72, 770]
          ]
        },
        // Back through the woods over the moraine.
        woods: {
          pts: [[72, 770], [95, 730], [150, 690], [220, 655], [300, 618], [380, 600], [480, 588], [560, 578], [605, 570]]
        },
        // Men: out and back to the far corner of the woods.
        corner2: {
          pts: [
            [605, 570], [628, 530], [645, 460], [645, 390], [638, 340], [655, 312], [700, 300], [800, 300],
            [900, 298], [930, 305], [915, 325], [880, 370], [860, 410], [856, 470], [856, 530], [840, 552],
            [790, 560], [730, 563], [700, 575], [692, 600]
          ]
        },
        // Women: the short way round.
        shortcut: {
          pts: [[605, 570], [628, 530], [645, 460], [645, 390], [638, 340], [660, 312], [692, 306], [694, 400], [694, 500], [692, 600]]
        },
        descent: { pts: [[692, 600], [690, 700], [690, 800], [690, 900]] },
        // Back east past the field loop to the junction.
        home: {
          pts: [
            [690, 900], [700, 960], [712, 1050], [716, 1110], [735, 1145], [800, 1150], [900, 1152],
            [1000, 1154], [1100, 1157], [1160, 1160], [1200, 1180]
          ]
        },
        finish: { pts: [[1900, 1183], [1890, 1100], [1878, 1000], [1865, 920], [1855, 860]] }
      },
      races: {
        M: {
          label: 'The field loop, a lap of the south paths, two laps of the woods, then back across the fields to the finish',
          path: [
            { leg: 'start' }, { leg: 'south' }, { leg: 'field' }, { leg: 'mid' }, { leg: 'corner' },
            { leg: 'south' }, { leg: 'toWoods' }, { leg: 'edge' }, { leg: 'woods' }, { leg: 'corner2' },
            { leg: 'descent' }, { leg: 'edge' }, { leg: 'woods' }, { leg: 'corner2' }, { leg: 'descent' },
            { leg: 'home' }, { leg: 'mid' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'The field loop, a lap of the south paths, one lap of the woods, then back across the fields to the finish',
          path: [
            { leg: 'start' }, { leg: 'south' }, { leg: 'field' }, { leg: 'mid' }, { leg: 'corner' },
            { leg: 'south' }, { leg: 'toWoods' }, { leg: 'edge' }, { leg: 'woods' }, { leg: 'shortcut' },
            { leg: 'descent' }, { leg: 'home' }, { leg: 'mid' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Campus fields and a wooded moraine',
      describe: 'An on-campus course: a loop of the athletic fields, then wooded trails over a moraine'
    }
  };

  // Traced from UW-Platteville's maps for the 2019 WIAC Championships. They
  // have no arrows; the running order comes from the mile markers and the
  // "1st and 2nd loop" and "To finish" notes.
  COURSES['cole-acres'] = {
    name: 'Cole Acres Golf Course',
    city: 'Cuba City',
    state: 'WI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A nine-hole golf course east of Cuba City',
      'Start and finish side by side on the east side, near the pond',
      'A 3K loop up the long west side, round the northern holes and back down the middle',
      'The men open with a 2K loop that cuts across the middle of the course'
    ],
    confidence: 'medium',
    notes: 'Home of UW-Platteville\'s Pioneer Gender Equity Invitational (2021–2024) and of the 2019 WIAC Championships. The 2019 maps have no direction arrows: the order is read from the mile markers and the loop notes. Terrain type is inferred (a golf course in the hilly Driftless Area); no elevation data is published.',
    sources: [
      'https://wiacsports.com/sports/2019/8/27/MXC_0827193035.aspx',
      'https://letsgopioneers.com/news/2024/9/14/9_14_2024_365.aspx',
      'https://wi.milesplit.com/venues/29578/cole-acres-golf-course',
      'https://s3.amazonaws.com/sidearm.sites/wiacsports.com/documents/2019/10/22/2019_WIAC_Championship_Women_Map.pdf'
    ],
    trace: {
      mapSource: 'https://s3.amazonaws.com/sidearm.sites/wiacsports.com/documents/2019/10/22/2019_WIAC_Championship_Men_Map.pdf',
      // Pixel coordinates on the men's map's 1214×2000 render, north up.
      // Turned to fill the frame.
      rotate: -90,
      legs: {
        // South from the northeast corner of the middle loop, past the start,
        // round the southeast and along the south edge.
        down: {
          pts: [
            [625, 712], [630, 825], [634, 1000], [633, 1150], [627, 1225], [605, 1268], [500, 1300],
            [380, 1335], [300, 1335], [245, 1292], [210, 1250]
          ]
        },
        westLow: { pts: [[210, 1250], [195, 1150], [180, 1050], [165, 930], [150, 800], [145, 680]] },
        westHigh: { pts: [[145, 680], [135, 560], [122, 430], [112, 300], [115, 205]] },
        // The northern holes: east along the top, round the northeast and back west.
        north: {
          pts: [
            [115, 205], [125, 180], [275, 178], [360, 250], [450, 325], [560, 305], [630, 245], [665, 245],
            [705, 285], [690, 350], [660, 410], [620, 445], [420, 465], [245, 478], [240, 520], [248, 590],
            [270, 630]
          ]
        },
        // Men's first loop: the 2K cut across.
        cross: { pts: [[145, 680], [200, 632], [270, 625]] },
        middle: {
          pts: [[270, 625], [300, 680], [332, 738], [328, 900], [325, 1000], [340, 1080], [325, 1150], [320, 1205], [350, 1240], [440, 1258]]
        },
        // Up the diagonal through the middle loop and east along its top.
        diag: {
          pts: [[440, 1258], [445, 1200], [440, 1110], [400, 1000], [370, 920], [355, 850], [358, 790], [380, 735], [405, 713], [520, 710], [625, 712]]
        },
        finish: { pts: [[440, 1258], [520, 1262], [598, 1262], [602, 1200], [604, 1000], [606, 830]] }
      },
      races: {
        M: {
          label: 'A 2K loop, a 3K loop, then a second 3K loop to the finish',
          path: [
            { leg: 'down', from: [630, 825] }, { leg: 'westLow' }, { leg: 'cross' }, { leg: 'middle' },
            { leg: 'diag' }, { leg: 'down' }, { leg: 'westLow' }, { leg: 'westHigh' }, { leg: 'north' },
            { leg: 'middle' }, { leg: 'diag' }, { leg: 'down' }, { leg: 'westLow' }, { leg: 'westHigh' },
            { leg: 'north' }, { leg: 'middle' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'A 3K loop, then a second 3K loop to the finish',
          path: [
            { leg: 'down', from: [630, 830] }, { leg: 'westLow' }, { leg: 'westHigh' }, { leg: 'north' },
            { leg: 'middle' }, { leg: 'diag' }, { leg: 'down' }, { leg: 'westLow' }, { leg: 'westHigh' },
            { leg: 'north' }, { leg: 'middle' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: '3 km loop round the golf course',
      describe: 'Loops of a small-town golf course: up the long west side, round the northern holes and down the middle'
    }
  };

  // Traced from UW-River Falls' 8K and 6K maps (also the 2023 WIAC
  // Championship maps).
  COURSES['prescott-high-school'] = {
    name: 'Prescott High School',
    city: 'Prescott',
    state: 'WI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A loop of the school grounds and fields, then trails through the wooded ravine to the south',
      'Start and finish by the soccer fields',
      'An east loop and a west loop through the prairie and woods off one junction',
      'A last loop inside the east loop before the run-in to the fields'
    ],
    confidence: 'high',
    notes: 'Home of UW-River Falls\' River Town Invitational (2023–2026) and of the 2023 WIAC Championships. Terrain type is inferred from the wooded ravine on the map; no elevation data is published.',
    sources: [
      'https://uwrfsports.com/facilities/?id=101',
      'https://uwrfsports.com/sports/2023/6/30/uwrf-cross-country-home-meets.aspx',
      'https://uwrfsports.com/news/2025/9/12/womens-cross-country-cross-country-opens-fall-with-solid-results-hosting-river-town-invite.aspx',
      'https://uwrfsports.com/news/2026/9/4/mens-cross-country-falcons-open-2026-season-at-fourth-annual-river-town-invitational.aspx',
      'https://wiacsports.com/sports/2023/9/13/MXC_0913231425.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwrfsports.com/documents/2023/6/30/Women_s_6K_Course.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwrfsports.com/documents/2023/6/30/Men_s_8K_Course.pdf',
      // Pixel coordinates on the men's map's 1545×2000 render, north up. The
      // women's map shares the same base. Turned to fill the frame.
      rotate: -90,
      legs: {
        start: { pts: [[990, 868], [990, 700], [990, 560], [990, 490]] },
        // Round the school grounds: a hairpin by the roundabout, then east
        // along the highway and south down the east side.
        north: {
          pts: [
            [990, 490], [935, 460], [880, 430], [870, 380], [862, 338], [750, 330], [622, 323], [560, 333],
            [500, 385], [460, 430], [432, 452], [436, 410], [440, 365], [500, 320], [670, 302], [835, 295],
            [970, 300], [1035, 345], [1068, 400], [1065, 470], [1060, 540], [1068, 640], [1072, 735],
            [1068, 800], [1065, 850], [1035, 880], [1000, 885], [875, 893], [858, 920], [845, 958]
          ]
        },
        // The east loop through the prairie, clockwise.
        east: {
          pts: [
            [845, 958], [870, 995], [905, 1025], [950, 1060], [975, 1130], [1020, 1195], [1028, 1290],
            [1022, 1420], [1030, 1530], [1012, 1660], [960, 1715], [910, 1705], [880, 1650], [878, 1560],
            [880, 1480], [830, 1365], [780, 1280], [730, 1215], [690, 1175], [655, 1120], [640, 1090]
          ]
        },
        ridge: { pts: [[640, 1090], [600, 1058], [545, 1042], [478, 1055]] },
        // The west loop: down through the woods, along the south edge and up
        // past the ballfields.
        west: {
          pts: [
            [478, 1055], [485, 1120], [492, 1180], [525, 1270], [552, 1340], [580, 1400], [612, 1490],
            [640, 1580], [665, 1690], [690, 1810], [680, 1835], [520, 1838], [380, 1840], [340, 1832],
            [335, 1790], [380, 1770], [380, 1660], [380, 1560], [350, 1480], [340, 1400], [335, 1290],
            [345, 1200], [360, 1130], [385, 1085], [430, 1068], [478, 1055]
          ]
        },
        link: { pts: [[640, 1090], [680, 1078], [720, 1073], [762, 1070]] },
        up: { pts: [[762, 1070], [790, 1030], [820, 985], [845, 945], [862, 910], [875, 893], [930, 885], [990, 878], [990, 868]] },
        // Women: straight on from the school loop to the last loop.
        cut: { pts: [[845, 958], [805, 1015], [770, 1060], [762, 1070]] },
        // The last loop inside the east loop, then north to the finish by the fields.
        finish: {
          pts: [
            [762, 1070], [770, 1140], [810, 1205], [850, 1270], [905, 1335], [912, 1420], [905, 1490],
            [925, 1560], [950, 1600], [970, 1625], [1000, 1620], [1010, 1530], [1015, 1430], [1020, 1300],
            [1010, 1220], [985, 1140], [962, 1065], [900, 1022], [850, 985], [857, 925], [870, 905],
            [1000, 895], [1012, 850], [1015, 785], [1015, 700], [1012, 640], [990, 602], [940, 606],
            [915, 625], [910, 700], [905, 810]
          ]
        }
      },
      races: {
        M: {
          label: 'Two laps of the school grounds and both ravine loops, then the last loop to the finish',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'east' }, { leg: 'ridge' }, { leg: 'west' },
            { leg: 'ridge', reverse: true }, { leg: 'link' }, { leg: 'up' }, { leg: 'start' }, { leg: 'north' },
            { leg: 'east' }, { leg: 'ridge' }, { leg: 'west' }, { leg: 'ridge', reverse: true }, { leg: 'link' },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'The school grounds and both ravine loops, the school grounds again, then the last loop to the finish',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'east' }, { leg: 'ridge' }, { leg: 'west' },
            { leg: 'ridge', reverse: true }, { leg: 'link' }, { leg: 'up' }, { leg: 'start' }, { leg: 'north' },
            { leg: 'cut' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'School grounds and two ravine loops',
      describe: 'A lap of the high school grounds, then prairie and wooded ravine loops south of the fields'
    }
  };

  // Traced from Carleton's 8K and 6K maps for the Bill Huyck course (the
  // 6K map is the 2026 edition; both were posted for the 2026 NCAA
  // Championships).
  COURSES['bill-huyck-course'] = {
    name: 'Bill Huyck Championship Course',
    city: 'Northfield',
    state: 'MN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Carleton\'s own course in the Upper Arboretum, behind the Recreation Center',
      'A long start diagonal across the fields, then laps of a big rectangular field loop',
      'South through the prairie to a wooded loop in the Arb, then back north to the fields',
      'Mostly grass, with some dirt and crushed rock; the finish diagonal runs back down past the softball field'
    ],
    confidence: 'high',
    notes: 'Carleton\'s home course, named for coach Bill Huyck, and home of its Running of the Cows invitational (Pre-Nationals in 2026). Hosted the 2016 and 2017 NCAA Central Regionals, the 2019 and 2023 MIAC Championships, the 2024 NCAA North Regional and the 2026 NCAA DIII Championships. The maps show no hill details, so the profile is set to rolling (an arboretum course with prairie and woods) and hills are left to the game.',
    sources: [
      'https://athletics.carleton.edu/sports/2019/9/12/bill-huyck-championship-cross-country-course.aspx',
      'https://athletics.carleton.edu/sports/2024/9/26/2024-ncaa-north-region-cross-country-championships.aspx',
      'https://athletics.carleton.edu/sports/2019/7/15/cowling-arboretum.aspx',
      'https://gogusties.com/sports/mens-cross-country/schedule/2024',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/athletics.carleton.edu/documents/2019/9/12/Carleton_Womens_XC_6K_Course_2026.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/athletics.carleton.edu/documents/2019/9/12/Carleton_Mens_XC_8K_Course.pdf',
      // Pixel coordinates on the men's map's 1545×2000 render, north up.
      // The women's map is the same photo shifted about 7 px left; its
      // women-only stretch is moved onto the men's coordinates. Turned to
      // fill the frame.
      rotate: -90,
      legs: {
        start: { pts: [[205, 672], [330, 588], [460, 500], [590, 412], [700, 300], [722, 238], [732, 160], [745, 88]] },
        // The big field: along the top, down the east side to the SE corner.
        topE: {
          pts: [
            [745, 88], [850, 82], [960, 80], [1060, 80], [1100, 86], [1128, 115], [1140, 170], [1143, 260],
            [1145, 400], [1147, 520], [1142, 600], [1137, 670]
          ]
        },
        bottom: { pts: [[1137, 670], [1000, 671], [850, 671], [700, 670], [600, 670], [565, 662], [540, 645]] },
        west: { pts: [[540, 645], [531, 615], [528, 520], [524, 440], [525, 330], [527, 210]] },
        topW: { pts: [[527, 210], [540, 150], [575, 110], [630, 88], [700, 85], [745, 88]] },
        // SE corner south through the prairie to the junction J.
        south1: { pts: [[1137, 670], [1140, 730], [1120, 820], [1070, 930], [1080, 1000], [1085, 1050], [1050, 1080], [990, 1125]] },
        // J west to the 3K corner, then north to K.
        cross: { pts: [[990, 1125], [970, 1130], [900, 1112], [790, 1120], [780, 1090], [770, 990], [760, 955], [745, 945]] },
        // K west, then up to the field's SW corner.
        k2w: { pts: [[745, 945], [650, 943], [607, 942], [575, 928], [548, 888], [532, 840], [525, 780], [527, 700], [535, 660], [540, 645]] },
        // The wooded loop in the Arb (3 mile, 5K), back up to the cross leg.
        loop: {
          pts: [
            [990, 1125], [960, 1160], [935, 1220], [910, 1280], [900, 1310], [915, 1335], [980, 1350],
            [1020, 1390], [1030, 1420], [1040, 1490], [1060, 1500], [1145, 1497], [1147, 1600], [1148, 1800],
            [1145, 1905], [1130, 1925], [1000, 1928], [880, 1922], [860, 1900], [840, 1870], [800, 1800],
            [760, 1740], [725, 1690], [720, 1665], [735, 1645], [790, 1640], [815, 1620], [815, 1580],
            [800, 1560], [760, 1557], [710, 1552], [690, 1530], [688, 1450], [685, 1365], [695, 1340],
            [705, 1330], [715, 1290], [725, 1240], [730, 1215], [775, 1190], [782, 1140], [780, 1090]
          ]
        },
        // Women: west of the field round the small loop by the ballfields.
        wloop: {
          pts: [
            [540, 645], [507, 635], [440, 635], [397, 638], [372, 655], [352, 695], [329, 740], [292, 810],
            [285, 850], [302, 900], [347, 935], [422, 948], [442, 935], [477, 890], [497, 878], [532, 878],
            [557, 910], [577, 935], [607, 942]
          ]
        },
        finish: { pts: [[524, 440], [510, 455], [450, 535], [380, 622], [300, 722], [205, 840]] }
      },
      races: {
        M: {
          label: 'Start diagonal, three times round the big field with two trips south, then the finish diagonal',
          path: [
            { leg: 'start' }, { leg: 'topE' }, { leg: 'bottom' }, { leg: 'west' }, { leg: 'topW' },
            { leg: 'topE' }, { leg: 'south1' }, { leg: 'cross' }, { leg: 'k2w' }, { leg: 'west' },
            { leg: 'topW' }, { leg: 'topE' }, { leg: 'south1' }, { leg: 'loop' },
            { leg: 'cross', from: [780, 1090] }, { leg: 'k2w' }, { leg: 'bottom', reverse: true },
            { leg: 'topE', reverse: true }, { leg: 'topW', reverse: true },
            { leg: 'west', reverse: true, from: [527, 210], to: [524, 440] }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Start diagonal, round the big field, out through the ballfield loop and the Arb, then back round the field',
          path: [
            { leg: 'start' }, { leg: 'topE' }, { leg: 'bottom' }, { leg: 'wloop' },
            { leg: 'k2w', reverse: true, from: [607, 942] }, { leg: 'cross', reverse: true }, { leg: 'loop' },
            { leg: 'cross', from: [780, 1090] }, { leg: 'k2w', to: [607, 942] }, { leg: 'wloop', reverse: true },
            { leg: 'bottom', reverse: true }, { leg: 'topE', reverse: true }, { leg: 'topW', reverse: true },
            { leg: 'west', reverse: true, from: [527, 210], to: [524, 440] }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Field loops and an Arb loop',
      describe: 'An arboretum course: laps of a big open field, then a wooded loop through the Arb to the south'
    }
  };

  // Traced from St. Olaf's 2026–27 8K and 6K maps (the MIAC's 2026
  // championship map). Both maps share one photo.
  COURSES['st-olaf-course'] = {
    name: 'St. Olaf Cross Country Course',
    city: 'Northfield',
    state: 'MN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Grass and dirt trails through the prairie and woods of St. Olaf\'s Natural Lands, east of Tostrud Center',
      'A 200 m wide start straight, then a loop round the ballfields and through the woods',
      'Two laps of a big prairie loop around the pond, with a wooded out-and-back loop to the south',
      'Flat to rolling, with a bigger hill just after 4K and a short one 150 m before the finish straight'
    ],
    confidence: 'high',
    notes: 'St. Olaf\'s home course: the St. Olaf Invitational (53rd edition in 2024) and the Ole Opener. Hosted the 2002 and 2007 NCAA DIII Championships, the 2026 MIAC Championships and the 2026 NCAA North Regional; the MSHSL state meet has also been held here since 1992. Traced from the 2026–27 maps, which replace the 2025 maps\' double lap of the pond with a bigger prairie loop.',
    sources: [
      'https://athletics.stolaf.edu/sports/2014/9/23/crosscountrytrails.aspx',
      'https://athletics.stolaf.edu/news/2024/9/21/mens-cross-country-four-in-top-eight-give-no-15-mens-cross-country-team-title-at-home.aspx',
      'https://miacathletics.com/news/2026/8/27/2026-miac-cross-country-season-preview.aspx',
      'https://bvmsports.com/2026/10/30/mens-cross-country-macalester-heads-to-miac-championships-at-st-olaf/',
      'https://athletics.stolaf.edu/documents/2026/7/30/Sto_Cross_Country_26-27_Map_6k.pdf',
      'https://athletics.stolaf.edu/documents/2025/8/20/2025_STO_Cross_Country_Course_Map.pdf'
    ],
    trace: {
      mapSource: 'https://athletics.stolaf.edu/documents/2026/7/30/Sto_Cross_Country_26-27_Map_8k.pdf',
      // Pixel coordinates on the 1545×1999 render of the 8K map, north up.
      // The 6K map is the same photo.
      legs: {
        start: {
          pts: [
            [645, 1010], [655, 960], [668, 905], [685, 860], [712, 820], [760, 797], [820, 780], [900, 750],
            [980, 715], [1050, 660], [1100, 590]
          ]
        },
        // Round the ballfields and the woods (1K, 1600 m), then the wiggly
        // trail down past 2K to the top of the diagonal.
        east: {
          pts: [
            [1100, 590], [1135, 580], [1175, 590], [1205, 625], [1215, 675], [1210, 720], [1205, 770],
            [1210, 840], [1230, 900], [1260, 935], [1310, 948], [1360, 938], [1390, 910], [1405, 870],
            [1400, 810], [1375, 750], [1350, 690], [1345, 640], [1360, 620], [1390, 590], [1405, 555],
            [1395, 520], [1365, 502], [1300, 500], [1210, 505], [1160, 525], [1140, 538], [1125, 530],
            [1110, 510], [1080, 505], [1030, 505], [1000, 515], [975, 535], [962, 560], [970, 580],
            [1000, 595], [1025, 610], [1040, 630], [1035, 655], [1010, 675], [960, 700]
          ]
        },
        diag: {
          pts: [[960, 700], [900, 722], [850, 742], [790, 765], [740, 795], [700, 822], [665, 848], [615, 872], [575, 893]]
        },
        // The big prairie loop round the pond, run west along the top,
        // down the west side (3K) and east along the south shore (3200 m).
        prairie: {
          pts: [
            [575, 893], [515, 865], [475, 825], [435, 800], [385, 795], [340, 805], [300, 805], [265, 795],
            [220, 787], [165, 787], [135, 815], [125, 865], [130, 925], [148, 985], [178, 1035], [215, 1068],
            [258, 1075], [340, 1062], [440, 1047], [510, 1045], [548, 1062], [558, 1095]
          ]
        },
        // Wooded loop to the south (4K at the bottom), back up to the pond.
        south: {
          closed: true,
          pts: [
            [558, 1095], [553, 1150], [550, 1300], [548, 1450], [550, 1590], [570, 1630], [620, 1642],
            [680, 1632], [720, 1600], [730, 1555], [715, 1505], [680, 1470], [645, 1410], [615, 1330],
            [595, 1250], [578, 1170], [568, 1120]
          ]
        },
        finishM: { pts: [[820, 780], [760, 815], [728, 850], [714, 895], [712, 968]] },
        finishW: { pts: [[700, 822], [725, 826], [745, 838], [752, 862], [748, 892], [735, 922], [720, 952]] }
      },
      races: {
        M: {
          label: 'Start straight, the ballfield loop, two laps of the prairie loop round the south woods, then the ballfield loop the other way',
          path: [
            { leg: 'start' }, { leg: 'east' }, { leg: 'diag' }, { leg: 'prairie' }, { leg: 'south' },
            { leg: 'prairie', reverse: true }, { leg: 'diag', reverse: true }, { leg: 'east', reverse: true },
            { leg: 'start', reverse: true, to: [820, 780] }, { leg: 'finishM' }
          ]
        },
        W: {
          label: 'Start straight, the ballfield loop, two laps of the prairie loop round the south woods, then the hook to the finish',
          path: [
            { leg: 'start' }, { leg: 'east' }, { leg: 'diag' }, { leg: 'prairie' }, { leg: 'south' },
            { leg: 'prairie', reverse: true }, { leg: 'diag', reverse: true, to: [700, 822] }, { leg: 'finishW' }
          ]
        }
      },
      layoutLabel: 'Ballfield loop, prairie loop and a wooded spur',
      describe: 'Prairie and woodland trails on campus: a loop round the ballfields, a big loop round the pond and a wooded loop to the south'
    }
  };

  // Venue only: the 2025 MIAC maps contradict themselves (see notes).
  COURSES['highland-9'] = {
    name: 'Highland 9 Golf Course',
    city: 'Saint Paul',
    state: 'MN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'The city\'s 9-hole course in Highland Park, with a cross country ski trailhead',
      'A wide start funnel southwest to Edgcumbe Rd, then laps through the fairways',
      'Each lap: up the west side, round the north fairway, down a V and an inner loop, back down the east side',
      'Men add a loop west along Edgcumbe Rd on their last lap; the finish runs down the east edge'
    ],
    confidence: 'medium',
    notes: 'Home of the Hamline Invite (2021, 2022, 2025; Highland 9 per Hamline). Hamline hosted the 2022 MIAC Championships here and co-hosted the 2025 meet. No Hamline Invite in 2023–2024 or 2026. The 2025 maps have no arrows and their km marks disagree: the men\'s marks put a lap plus the add-on at 3K, the women\'s put the lap alone at 3K, so as drawn the men\'s route is about 19% too long against the women\'s. The two routes can\'t both be right, so the layout is generated until a consistent map turns up; the 2022 MIAC map (in sources) shows an older layout. Running order would come from the men\'s km marks. Terrain isn\'t documented; rolling is assumed for a parkland golf course.',
    sources: [
      'https://hamlineathletics.com/news/2025/9/13/mens-cross-country-cross-country-teams-hosted-hamline-invite.aspx',
      'https://hamlineathletics.com/news/2021/10/1/mens-cross-country-hosts-hamline-invite.aspx',
      'https://hamlineathletics.com/news/2022/10/29/womens-cross-country-pipers-hosted-miac-championship-at-highland-9-golf-course.aspx',
      'https://miacathletics.com/news/2025/10/31/2025-miac-womens-cross-country-championship-preview.aspx',
      'https://hamlineathletics.com/sports/mens-cross-country/schedule/2026',
      'https://miac_ftp.sidearmsports.com/custompages/championships/XC/2022/22-XC-Map.jpg'
    ]
  };

  // CSB and SJU's shared season-opening venue (Toni St. Pierre
  // Invitational, Bennie Johnnie Autumn Classic). Only a 5K map.
  COURSES['river-oaks'] = {
    name: 'River Oaks Golf Club',
    city: 'Cold Spring',
    state: 'MN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A golf course beside the Sauk River, south of a reservoir',
      'Co-hosted by Saint Benedict and Saint John\'s'
    ],
    confidence: 'medium',
    notes: 'Venue of CSB and SJU\'s Toni St. Pierre Invitational in 2025 and 2026 (Boulder Ridge GC in St. Cloud in 2024) and of the 2026 Bennie Johnnie Autumn Classic. The only map is the 2025 5K (two laps), so there\'s no 8K/6K route to trace and the layout is generated; kind is from that two-lap map. Terrain isn\'t documented; rolling is assumed.',
    sources: [
      'https://gojohnnies.com/news/2025/9/4/cross-country-hosts-toni-st-pierre-invitational-to-open-2025-season.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/gojohnnies.com/images/2025/9/1/Toni_St._Pierre_Invitational_Course_Map.png',
      'https://gobennies.com/sports/womens-cross-country/schedule/2026',
      'https://scsuhuskies.com/news/2024/9/6/womens-cross-country-st-cloud-state-cross-country-makes-strong-debut-at-the-toni-st-pierre-invitational'
    ]
  };

  // Saint John's own annual Fall Finale. No course map.
  COURSES['saint-johns-campus'] = {
    name: 'Saint John\'s Campus Trails',
    city: 'Collegeville',
    state: 'MN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Trails across Saint John\'s 3,200-acre campus, combined into courses each fall',
      'Starts near the Collegeville water tower by the Radio Tower Fields'
    ],
    confidence: 'medium',
    notes: 'Home of SJU\'s Fall Finale (29th edition in 2025; men 8K, women 5K), held every year 2022–2026. SJU also co-hosts CSB\'s meets at River Oaks GC in Cold Spring. No course map or route description was found, so the layout is generated; loop and rolling are assumed (SJU calls its courses challenging).',
    sources: [
      'https://gojohnnies.com/news/2025/11/6/cross-country-johnnie-harriers-host-annual-fall-finale-friday-in-collegeville.aspx',
      'https://gojohnnies.com/news/2010/11/3/XCOUNTRY_1103103108.aspx',
      'https://gojohnnies.com/sports/2025/6/28/collegeville-trails-facilities.aspx',
      'https://gobennies.com/sports/womens-cross-country/schedule/2026'
    ]
  };

  // Gustavus's annual Alumni Meet (5K). Only a 5K map.
  COURSES['linnaeus-arboretum'] = {
    name: 'Linnaeus Arboretum',
    city: 'Saint Peter',
    state: 'MN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Gustavus\'s campus arboretum: prairie, pines and a pond on the west side of campus',
      'Loops through the woods and prairie, crossing between the north and south halves'
    ],
    confidence: 'medium',
    notes: 'Venue of Gustavus\'s annual Alumni Meet (5K, the team\'s only home meet; on the schedule every year 2023–2026). The only map is the 2021 5K layout, so there\'s no 8K/6K route and the layout is generated. Terrain isn\'t documented; rolling is assumed.',
    sources: [
      'https://athletics.blog.gustavus.edu/?p=85622',
      'https://athletics.blog.gustavus.edu/wp-content/uploads/sites/33/2021/08/2021_Alumni_5k_Map_V2.xcf_.jpg',
      'https://athletics.blog.gustavus.edu/2019/08/26/cross-country-knocks-off-rust-at-alumni-meet/',
      'https://gogusties.com/sports/mens-cross-country/schedule/2026'
    ]
  };

  // Traced from Kenyon's men's 8000m and women's 6000m course maps (the
  // course page's current maps, also used for the 2025 NCAC Championships).
  COURSES['kenyon-xc'] = {
    name: 'Kenyon College Cross Country Course',
    city: 'Gambier',
    state: 'OH',
    type: 'rolling',
    kind: 'loop',
    features: [
      '62 acres across the lower athletic fields, run clockwise round the fields',
      'Start and finish on a flat, mown field just north of Mavec Field',
      'Every lap drops off the east side to an out-and-back along the Kokosing River',
      'Grass, dirt and wood chips; open fields, wooded trails, two gradual hills and the climb called "Goat Hill"'
    ],
    confidence: 'high',
    notes: 'Kenyon\'s own course: home of the Port Kenyon Opener (2025, 2026) and host of the 2015 and 2025 NCAC Championships. The men run three laps (the middle one swings out through the woods west of Athletics Ln), the women two of that longer lap. The maps mark Goat Hill nowhere, so hills are left to the game.',
    sources: [
      'https://athletics.kenyon.edu/sports/2026/1/29/GEN_0716122646.aspx',
      'https://athletics.kenyon.edu/sports/2026/1/29/mens-cross-country-map.aspx',
      'https://athletics.kenyon.edu/sports/2026/1/29/womens-cross-country-map.aspx',
      'https://athletics.kenyon.edu/news/2026/8/29/mens-cross-country-2026-mens-cross-country-preview.aspx',
      'https://athletics.kenyon.edu/sports/2025/9/19/2025-ncac-cross-country-championship-men.aspx',
      'https://wittenbergtigers.com/sports/mxc/2025-26/releases/20250829z5fixz'
    ],
    trace: {
      mapSource: 'https://athletics.kenyon.edu/images/2026/1/29/Mens8000mMap.jpg',
      // Pixel coordinates on the men's map's 1716×1980 image, north up. The
      // women's map is the same base shifted 15 px, so both share these points.
      legs: {
        start: { pts: [[700, 868], [800, 868], [920, 868], [1040, 870], [1178, 870]] },
        // Down the east side, out and back along the river (2 mile at the
        // turn), round the south tip and up Newcastle Rd to the west field.
        outer: {
          pts: [
            [1178, 870], [1174, 1000], [1170, 1150], [1166, 1300], [1162, 1400], [1160, 1458],
            [1200, 1430], [1260, 1400], [1330, 1365], [1400, 1330], [1470, 1280], [1530, 1230],
            [1545, 1210], [1525, 1185], [1520, 1165], [1540, 1155], [1570, 1160], [1582, 1185],
            [1560, 1218], [1500, 1300], [1452, 1360], [1435, 1420], [1420, 1490], [1402, 1563],
            [1350, 1590], [1300, 1615], [1200, 1635], [1110, 1650], [1096, 1680], [1090, 1750],
            [1060, 1790], [1020, 1818], [960, 1770], [880, 1700], [800, 1640], [750, 1600]
          ]
        },
        // Short lap: straight up the west side past the baseball field (1 mile).
        inner: {
          pts: [
            [750, 1600], [746, 1480], [742, 1400], [738, 1300], [712, 1242], [670, 1205],
            [674, 1100], [680, 1000], [686, 900], [692, 780]
          ]
        },
        // Long lap: on along the road, north through the woods west of
        // Athletics Ln and back across.
        west: {
          pts: [
            [750, 1600], [680, 1550], [610, 1500], [550, 1445], [500, 1430], [390, 1350],
            [300, 1280], [210, 1200], [228, 1080], [245, 970], [270, 895], [325, 850], [390, 805],
            [405, 775], [425, 780], [432, 850], [440, 940], [510, 920], [590, 880], [650, 830],
            [692, 780]
          ]
        },
        // Up the diagonal (3 mile), round the softball field and back to the east side.
        top: {
          pts: [
            [692, 780], [730, 725], [790, 640], [850, 520], [900, 420], [930, 385], [962, 368],
            [992, 372], [1012, 402], [1040, 480], [1062, 560], [1082, 576], [1180, 578],
            [1184, 620], [1182, 700], [1179, 800], [1178, 870]
          ]
        },
        finish: { pts: [[1179, 800], [1050, 798], [900, 797], [770, 796]] }
      },
      races: {
        M: {
          label: 'Three laps round the fields and down to the river, the middle one through the west woods',
          path: [
            { leg: 'start' }, { leg: 'outer' }, { leg: 'inner' }, { leg: 'top' },
            { leg: 'outer' }, { leg: 'west' }, { leg: 'top' },
            { leg: 'outer' }, { leg: 'inner' }, { leg: 'top', to: [1179, 800] }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two long laps round the fields, down to the river and through the west woods',
          path: [
            { leg: 'start' }, { leg: 'outer' }, { leg: 'west' }, { leg: 'top' },
            { leg: 'outer' }, { leg: 'west' }, { leg: 'top', to: [1179, 800] }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Laps round the fields with a river out-and-back',
      describe: 'A clockwise campus course round the athletic fields, with a wooded out-and-back to the Kokosing River every lap'
    }
  };

  // Traced from Denison's maps for the 2023 NCAC Championships (men 8K,
  // women 6K). The women's map is drawn on a slightly different crop, so
  // its route is placed on the men's map's trails.
  COURSES['infirmary-mound-park'] = {
    name: 'Infirmary Mound Park',
    city: 'Granville',
    state: 'OH',
    type: 'rolling',
    kind: 'point',
    features: [
      'Licking County park: dirt and grass trails over rolling hills through fields, meadows and woods',
      'Start and finish side by side at the south end, up a long lane to the trails',
      'An S-bend through the woods, a loop round the pond, and square loops through the eastern fields',
      'Rated moderate to challenging'
    ],
    confidence: 'medium',
    notes: 'Denison hosted the 2023 NCAC Championships here and runs its Denison Invitational here (2024). No Denison home meet is listed for 2026. The maps are hand-drawn routes on an aerial photo with colored miles and no arrows, so the running order comes from the mile marks; the women\'s route was moved onto the men\'s map, whose base photo is cropped differently.',
    sources: [
      'https://denisonbigred.com/sports/2023/9/13/genrel-ncaccrosscountrychampionship2023.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/denisonbigred.com/images/2023/10/9/NCAC_W6K_Course_Map.jpeg',
      'https://wooster.edu/event/cross-country-at-denison-invite',
      'https://denisonbigred.com/news/2025/8/29/season-preview-2025-womens-cross-country.aspx'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/denisonbigred.com/images/2023/10/9/NCAC_M8K_Course_Map.jpeg',
      // Pixel coordinates on the men's map's 1710×1656 image, north up.
      legs: {
        stem: {
          pts: [
            [1072, 1415], [1074, 1300], [1076, 1150], [1078, 1000], [1076, 950], [1055, 932],
            [900, 920], [750, 905], [620, 887], [600, 866]
          ]
        },
        // The S-bend through the woods to the junction south of the pond.
        scurve: {
          pts: [
            [600, 866], [578, 848], [570, 800], [572, 758], [600, 738], [660, 742], [720, 725],
            [748, 690], [740, 650], [700, 630], [650, 624], [560, 632], [480, 640]
          ]
        },
        // Men: west below the pond, a triangle by the beach, up the west side (mile 1).
        westM: {
          pts: [
            [480, 640], [380, 650], [260, 662], [145, 672], [190, 790], [245, 915], [232, 962],
            [180, 915], [128, 872], [115, 760], [108, 640], [104, 500], [100, 350]
          ]
        },
        // Women: the same way round the pond without the triangle.
        pondW: {
          pts: [
            [480, 640], [380, 652], [260, 668], [145, 672], [115, 640], [108, 540], [104, 450],
            [100, 350]
          ]
        },
        pondtop: {
          pts: [
            [100, 350], [88, 300], [95, 220], [118, 140], [150, 95], [210, 72], [300, 80],
            [400, 92], [500, 105], [512, 150], [515, 210], [522, 258], [545, 275]
          ]
        },
        // Straight north from the junction (men after mile 3, women first lap).
        north: { pts: [[480, 640], [484, 600], [495, 530], [510, 450], [525, 370], [540, 300], [545, 275]] },
        diag: {
          pts: [
            [545, 275], [650, 276], [760, 280], [825, 285], [845, 315], [870, 400], [895, 470],
            [915, 515], [935, 530]
          ]
        },
        // Two square loops through the eastern fields (mile 2), down the east edge (mile 4).
        east: {
          pts: [
            [935, 530], [958, 522], [967, 495], [967, 350], [967, 230], [985, 205], [1100, 203],
            [1200, 206], [1280, 212], [1297, 245], [1295, 400], [1292, 540], [1310, 552],
            [1348, 548], [1362, 525], [1362, 420], [1362, 330], [1365, 278], [1382, 264],
            [1500, 265], [1640, 268], [1650, 295], [1645, 400], [1638, 500], [1632, 590],
            [1626, 700], [1620, 860], [1605, 892]
          ]
        },
        // Back west along the wooded edge to the S-bend.
        wiggle: {
          pts: [
            [1605, 892], [1500, 890], [1372, 888], [1340, 868], [1295, 822], [1200, 815],
            [1100, 825], [1050, 818], [985, 780], [940, 800], [880, 830], [780, 842], [700, 848],
            [620, 852], [600, 866]
          ]
        },
        // Women: straight south through the woods to the wiggle (mile 1 after it).
        drop: { pts: [[935, 530], [942, 600], [946, 700], [945, 780], [940, 800]] },
        finish: {
          pts: [
            [600, 866], [606, 900], [750, 915], [900, 925], [1060, 935], [1088, 955], [1088, 1100],
            [1086, 1300], [1086, 1418], [1105, 1430], [1122, 1416], [1124, 1330], [1125, 1240]
          ]
        }
      },
      races: {
        M: {
          label: 'Round the pond and the eastern fields, back through the woods, then the fields again and down the lane',
          path: [
            { leg: 'stem' }, { leg: 'scurve' }, { leg: 'westM' }, { leg: 'pondtop' }, { leg: 'diag' },
            { leg: 'east' }, { leg: 'wiggle' }, { leg: 'scurve' }, { leg: 'north' }, { leg: 'diag' },
            { leg: 'east' }, { leg: 'wiggle' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'A woods loop, round the pond, the eastern fields, then back down the lane',
          path: [
            { leg: 'stem' }, { leg: 'scurve' }, { leg: 'north' }, { leg: 'diag' }, { leg: 'drop' },
            { leg: 'wiggle', from: [940, 800] }, { leg: 'scurve' }, { leg: 'pondW' }, { leg: 'pondtop' },
            { leg: 'diag' }, { leg: 'east' }, { leg: 'wiggle' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Woods, pond and field loops off a long lane',
      describe: 'A rolling park course through woods, round a pond and across square field loops, out and back up a long lane'
    }
  };

  // Traced from Oberlin's 2026 Inter-Regional Rumble 8K and 6K (km) maps.
  COURSES['oberlin-north-fields'] = {
    name: 'Oberlin College North Fields',
    city: 'Oberlin',
    state: 'OH',
    type: 'flat',
    kind: 'loop',
    features: [
      'Over 70 acres of fields north of the athletics facilities, with wood-chip trail loops',
      'A diagonal start across the east field to the north-east corner',
      'Each lap goes round the solar array field to the west, then back round the east field',
      'Men run three laps counterclockwise; the women add the north field and a loop round the ballfields'
    ],
    confidence: 'high',
    notes: 'Home of the Inter-Regional Rumble (2019, 2022, 2025, 2026), on the North Athletics Fields and Community Trail. Flat terrain is inferred from the open fields; no climb figure is published.',
    sources: [
      'https://goyeo.com/sports/2019/7/3/2019-inter-regional-rumble.aspx',
      'https://goyeo.com/facilities/?id=12',
      'https://goyeo.com/news/2025/10/18/cross-country-oberlin-hosts-first-rumble-in-three-years.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/goyeo.com/documents/2026/6/4/Oberlin_Rumble_6k_Kilos_2026.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/goyeo.com/documents/2026/6/4/Oberlin_Rumble_8k_2026.pdf',
      // Pixel coordinates on the 8K map's 2000×1413 render, north up. The
      // 6K map is the same base and frame.
      legs: {
        start: { pts: [[1690, 835], [1500, 750], [1300, 660], [1150, 590], [1100, 563]] },
        // From the north-east corner of the east field up and west to the solar field.
        top: {
          pts: [
            [1100, 563], [1100, 500], [1092, 440], [1078, 390], [1075, 345], [1055, 305], [1020, 282],
            [960, 270], [880, 273], [820, 292], [760, 310], [700, 314]
          ]
        },
        top8: { pts: [[700, 314], [600, 320], [450, 320], [300, 321], [160, 322]] },
        // Women: up round the north field instead.
        north6: {
          pts: [
            [700, 314], [675, 300], [668, 240], [666, 190], [655, 168], [600, 168], [450, 182],
            [300, 197], [200, 210], [163, 228], [157, 270], [157, 322]
          ]
        },
        // Down the west side and east along the south edge.
        west: {
          pts: [
            [157, 322], [158, 450], [160, 600], [158, 800], [155, 960], [165, 995], [200, 1010],
            [400, 1010], [600, 1005], [735, 997], [900, 1012], [1085, 1022]
          ]
        },
        eastbottom: {
          pts: [[1085, 1022], [1120, 1042], [1300, 1062], [1500, 1074], [1700, 1077], [1850, 1077], [1870, 1060]]
        },
        // Women's second lap: a loop south round the ballfields.
        detour: {
          pts: [
            [1085, 1022], [1108, 1045], [1106, 1150], [1102, 1290], [1135, 1302], [1280, 1305],
            [1295, 1250], [1305, 1170], [1340, 1112], [1500, 1095], [1760, 1093], [1862, 1082],
            [1870, 1060]
          ]
        },
        // Up the east side and back west along the north edge of the east field.
        east: {
          pts: [
            [1870, 1060], [1866, 900], [1862, 720], [1845, 650], [1800, 612], [1700, 590], [1600, 578],
            [1580, 566], [1400, 563], [1250, 562], [1100, 563]
          ]
        },
        finish: {
          pts: [
            [1100, 563], [1062, 563], [1058, 700], [1054, 850], [1052, 985], [1075, 1020], [1115, 1038],
            [1300, 1045], [1500, 1047], [1720, 1047]
          ]
        }
      },
      races: {
        M: {
          label: 'Three counterclockwise laps round the solar field and the east field, then down to the finish',
          path: [
            { leg: 'start' },
            { leg: 'top' }, { leg: 'top8' }, { leg: 'west' }, { leg: 'eastbottom' }, { leg: 'east' },
            { leg: 'top' }, { leg: 'top8' }, { leg: 'west' }, { leg: 'eastbottom' }, { leg: 'east' },
            { leg: 'top' }, { leg: 'top8' }, { leg: 'west' }, { leg: 'eastbottom' }, { leg: 'east' },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two laps by way of the north field, the second round the ballfields, then down to the finish',
          path: [
            { leg: 'start' },
            { leg: 'top' }, { leg: 'north6' }, { leg: 'west' }, { leg: 'eastbottom' }, { leg: 'east' },
            { leg: 'top' }, { leg: 'north6' }, { leg: 'west' }, { leg: 'detour' }, { leg: 'east' },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: '2.4 km field loop, run counterclockwise',
      describe: 'A flat field course: counterclockwise laps round the solar array field and the big east field'
    }
  };

  // OWU's only clear map (2012) is an 8K/5K; the current 2023 map is a
  // hand-drawn sketch whose running order can't be read. No trace.
  COURSES['liberty-park-powell'] = {
    name: 'Liberty Park',
    city: 'Powell',
    state: 'OH',
    type: 'flat',
    kind: 'loop',
    features: [
      'Liberty Township park on Home Road, south of Delaware',
      'Mostly flat grass and crushed stone, with one short, steep hill and a wooded stretch',
      'Fields round the ballfields and pond, then a long loop through the woods to the south'
    ],
    confidence: 'medium',
    notes: 'Home of the OWU Invitational since 2009 (6K/8K, still run in 2025). Hosted the 2009 and 2018 NCAC Championships and the 2017 NCAA Great Lakes Regional. OWU\'s 2023 course map is a hand-drawn sketch over a satellite photo with only a few arrows and mile marks that don\'t fit one route, and the clearer 2012 maps are 8K/5K, so the layout is generated. OWU describes the 8K as two loops.',
    sources: [
      'https://www.owu.edu/athletics/athletics-fitness-facilities/liberty-park/',
      'https://battlingbishops.com/sports/2014/7/15/Liberty_Park.aspx',
      'https://owu_ftp.sidearmsports.com/custompages/files/wxc/2023/Liberty%20Park%20course%202023.jpg',
      'https://battlingbishops.com/news/2025/10/3/mens-cross-country-bishops-host-owu-invitational.aspx',
      'https://athletics.capital.edu/news/2024/10/4/cross-country-races-at-owu-invitational.aspx'
    ]
  };

  // Wooster's map links are on its PrestoSports site, behind a bot check.
  COURSES['lc-boles-golf-course'] = {
    name: 'L.C. Boles Memorial Golf Course',
    city: 'Wooster',
    state: 'OH',
    type: 'rolling',
    kind: 'loop',
    features: [
      'The college\'s own golf course at the east end of campus, at E. Wayne Ave. and Gasche St.',
      'Home of the season-opening Wooster Invitational'
    ],
    confidence: 'medium',
    notes: 'Home of the Wooster Invitational (2023, 2026; a short opener, 4K for the men in 2023) and host of the 2022 NCAC Championships (8K/6K). The 2022 course maps sit behind a bot check on wooster.prestosports.com and couldn\'t be fetched, so the layout is generated; rolling terrain and a loop are assumed for a golf course.',
    sources: [
      'https://wooster.prestosports.com/facilities/files/cross-country-course.html',
      'https://wooster.prestosports.com/sports/xc/2022-23/NCAC/2022_Cross_Country_Championships',
      'https://woosterathletics.com/news/2023/10/23/10_23_2023_7216',
      'https://woosterathletics.com/news/2026/9/1/cross-country-showcases-team-as-season-gets-underway.aspx'
    ]
  };

  // Only the women's 6K map was found (2025 PAC Championships); no 8K map.
  COURSES['robertson-athletic-complex'] = {
    name: 'Robertson Athletic Complex',
    city: 'Meadville',
    state: 'PA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Allegheny\'s athletics complex at 204 Park Ave., with wooded trails behind the fields',
      'A start beside the ballfields and a lap round the outside of the stadium and fields',
      'Then into the woods: a long western loop and a northern loop on the trails'
    ],
    confidence: 'medium',
    notes: 'Home of the Allegheny Classic / Ben Mourer \'07 Memorial Classic (2023–2026, men 8K in 2025) and host of the 2025 PAC Championships. The 2025 PAC women\'s 6K map (two 3K laps) is clear, but the championship page links an older map from another venue for the men\'s 8K and no Allegheny 8K map was found, so the layout is generated. Rolling is inferred from the wooded hillside trails.',
    sources: [
      'https://alleghenygators.com/sports/2017/2/23/campus-map-directions.aspx',
      'https://alleghenygators.com/news/2024/9/21/freeman-leads-mens-cross-country-to-allegheny-classic-title.aspx',
      'https://alleghenygators.com/news/2025/9/20/mens-cross-country-freeman-leads-gators-at-ben-mourer-07-classic.aspx',
      'https://pacathletics.org/sports/2025/10/29/2025-XC-Champs.aspx',
      'https://s3.amazonaws.com/sidearm.sites/pacathletics.com/documents/2025/10/31/Womens_Course_2025XCChamps.pdf'
    ]
  };

  // Traced from the venue's official 8,000 m and 6,000 m course maps, which
  // the user supplied (the venue site blocks automated requests). Both maps
  // share one base drawing; points are pixels on it (1035×800, north to the
  // right). The hills are fitted to both maps' elevation profiles.
  COURSES['lavern-gibson'] = {
    name: 'LaVern Gibson Championship Cross Country Course',
    city: 'Terre Haute',
    state: 'IN',
    type: 'rolling',
    kind: 'loop',
    // Our sum of the rises on the maps' elevation profiles: about 59 m over
    // the 8K and 43 m over the 6K, between 172 and 190 m.
    climbPerKm: 7,
    features: [
      'Purpose-built championship course at the Wabash Valley Family Sports Center',
      'A wide start box and a long diagonal straight to the far corner, run twice by the men',
      'A long top trail, two inner trails and a serpentine through the middle of the grounds',
      'The low ground is the far corner; the start, the serpentine and the east side sit about 15 m higher'
    ],
    confidence: 'high',
    notes: 'DePauw hosted the 2024 NCAC Championships here (men 8K, women 6K); it has held no regular home meet in 2022–2026. Rose-Hulman, which is not in the game, also hosts here. Traced from the official maps: the men run two different laps (the inner trail and serpentine on lap 1, a short cut and the 7K loop on lap 2), and the women run one long route with the hairpin and serpentine. The traced men\'s and women\'s routes come within 0.3% of 8:6, and each kilometer mark falls where the maps print it. The hills fitted to the 8K profile also match the 6K profile (correlation 0.95).',
    sources: [
      'https://athletics.kenyon.edu/news/2024/11/3/womens-cross-country-owls-secure-sixth-place-at-ncac-championship.aspx',
      'https://wittenbergtigers.com/news/2024-25/NCAC-XC-Preview-2024',
      'https://www.terrehaute.com/lavern-gibson/about/',
      'https://mtfxc.mit.edu/xc/Maps/gibson-course-maps.pdf'
    ],
    trace: {
      mapSource: 'https://www.terrehaute.com/lavern-gibson/about/',
      legs: {
        // The start corner up the long diagonal straight to the far corner.
        straight: { pts: [[895, 600], [870, 592], [735, 533], [600, 473], [435, 400], [300, 340], [175, 285], [100, 250], [76, 226], [66, 205], [72, 185]] },
        // Men: up the outside of the far corner to the top trail.
        outerW: { pts: [[72, 185], [78, 165], [90, 140], [110, 116], [132, 101], [150, 96]] },
        // The long top trail to its far end and round to the 2K junction.
        top: { pts: [[150, 96], [175, 95], [200, 97], [240, 97], [270, 90], [300, 83], [340, 78], [400, 73], [500, 71], [600, 72], [700, 74], [780, 78], [815, 88], [832, 105], [826, 124], [805, 138], [780, 146], [758, 152]] },
        // The inner trail, run west from the 2K junction.
        inner: { pts: [[758, 152], [730, 158], [690, 170], [640, 180], [590, 184], [545, 178], [500, 162], [460, 145], [440, 132], [400, 108], [370, 97], [330, 93], [298, 96]] },
        // A U-turn from the inner trail's west end onto the lower trail.
        uturn: { pts: [[298, 96], [279, 104], [270, 122], [274, 140], [290, 149]] },
        // Women: from the far corner along the west end of the lower trail.
        lowerW: { pts: [[72, 185], [82, 176], [97, 166], [150, 153], [200, 147], [250, 146], [290, 149]] },
        // The lower trail east to the 3K junction.
        lower: { pts: [[290, 149], [340, 153], [390, 170], [412, 181], [450, 195], [490, 210], [525, 228], [560, 233], [595, 234], [665, 226], [740, 216], [788, 216]] },
        // Women's first pass: the short link up from the lower trail to the inner one.
        hook: { pts: [[525, 228], [552, 226], [565, 212], [562, 195], [545, 178]] },
        // Women: the small hairpin at the west end, back onto the top trail.
        hairpin: { pts: [[298, 96], [265, 106], [235, 112], [200, 122], [160, 132], [135, 130], [126, 118], [133, 104], [150, 96]] },
        // Men's lap 2: the short cut from the 2K junction to the 3K junction.
        hookR: { pts: [[758, 152], [742, 165], [740, 185], [750, 203], [770, 213], [788, 216]] },
        // The east side: from the 3K junction down the outside to the start corner.
        east: { pts: [[788, 216], [850, 222], [885, 236], [908, 262], [916, 290], [925, 320], [940, 362], [950, 395], [954, 425], [954, 455], [952, 490], [948, 530], [940, 560], [930, 580], [915, 597], [895, 600]] },
        // The serpentine (men's 4K, women's 5K).
        curl: { pts: [[908, 262], [914, 288], [900, 297], [880, 285], [860, 265], [845, 245], [810, 235], [770, 237], [730, 250], [700, 264], [655, 270], [620, 270], [607, 280], [605, 320], [605, 385], [610, 410], [630, 425], [680, 445], [705, 452], [717, 440], [712, 420], [690, 397], [660, 380], [645, 365], [650, 347], [680, 340], [730, 340], [780, 352], [805, 360], [830, 356], [870, 340], [900, 332], [920, 337], [932, 350], [940, 362]] },
        // Men's lap 2: the 7K loop inside the east side.
        loop7: { pts: [[952, 470], [935, 485], [900, 490], [860, 488], [815, 477], [770, 462], [745, 462], [740, 478], [752, 498], [785, 510], [840, 515], [890, 516], [920, 522], [936, 536], [944, 552]] }
      },
      races: {
        M: {
          label: 'Two laps up the long straight and round the top trail: the inner trail and serpentine on lap 1, a short cut and the 7K loop on lap 2',
          path: [
            { leg: 'straight' }, { leg: 'outerW' }, { leg: 'top' }, { leg: 'inner' }, { leg: 'uturn' }, { leg: 'lower' },
            { leg: 'east', to: [908, 262] }, { leg: 'curl' }, { leg: 'east', from: [940, 362] },
            { leg: 'straight' }, { leg: 'outerW' }, { leg: 'top' }, { leg: 'hookR' },
            { leg: 'east', to: [952, 470] }, { leg: 'loop7' }, { leg: 'east', from: [944, 552] },
            { leg: 'straight', to: [515, 433] }
          ]
        },
        W: {
          label: 'Up the long straight, the lower and inner trails, the hairpin and top trail, the inner and lower trails again, then the serpentine',
          path: [
            { leg: 'straight' }, { leg: 'lowerW' }, { leg: 'lower', to: [525, 228] }, { leg: 'hook' }, { leg: 'inner', from: [545, 178] },
            { leg: 'hairpin' }, { leg: 'top' }, { leg: 'inner' }, { leg: 'uturn' }, { leg: 'lower' },
            { leg: 'east', to: [908, 262] }, { leg: 'curl' }, { leg: 'east', from: [940, 362] },
            { leg: 'straight', to: [515, 433] }
          ]
        }
      },
      // Fitted to the 8K profile: the far corner is low; the start corner,
      // the middle of the straight, the serpentine and the east side are high.
      hills: [
        { x: 790, y: 370, r: 180, h: 1 },
        { x: 430, y: 340, r: 180, h: 0.64 },
        { x: 970, y: 610, r: 180, h: 0.79 },
        { x: 670, y: 40, r: 180, h: 0.56 },
        { x: 520, y: 520, r: 180, h: 0.63 },
        { x: 970, y: 250, r: 180, h: 0.5 }
      ],
      layoutLabel: 'A long start straight and trails off it, with a serpentine',
      describe: 'A purpose-built championship course: a long start straight, a top trail, inner trails and a serpentine'
    }
  };

  // Traced from PLU's course map in the 2025 NWC Championships digital meet
  // program (a 2K loop; 6K is 3 loops, 8K is 4).
  COURSES['plu-meadows'] = {
    name: 'PLU Meadows',
    city: 'Tacoma',
    state: 'WA',
    type: 'flat',
    kind: 'loop',
    features: [
      'A 2K loop through the meadows on the south end of PLU\'s campus',
      'Start straight down the east edge, then west along the south side',
      'Round the far west end and back east along the north side',
      'Finish chute north off the loop\'s northeast corner'
    ],
    confidence: 'high',
    notes: 'PLU\'s home course: the PLU Invitational (2024, 2025) and the 2025 NWC Championships (men 8K in four loops, women 6K in three). The map marks 1600, 3200, 4800 and 6400 m at points that line up with a 2K loop. No source gives the terrain; flat is inferred from the open meadow setting.',
    sources: [
      'https://nwcsports.com/news/2025/10/31/2025-northwest-conference-cross-country-championship-preview.aspx',
      'https://golutes.com/news/2025/10/27/mens-cross-country-2025-nwc-cross-country-championships-digital-meet-program.aspx',
      'https://golutes.com/news/2025/9/20/mens-cross-country-mens-xc-9th-on-home-turf-at-plu-invite.aspx',
      'https://athletics.georgefox.edu/sports/cross-country/schedule/2025'
    ],
    trace: {
      mapSource: 'https://golutes.com/images/2025/10/27/XC_Course_Map_PLU.png',
      // Pixel coordinates on the map's 1080×566 image, north up.
      legs: {
        start: { pts: [[1048, 121], [1030, 165], [1017, 206], [1017, 247], [1018, 350], [1020, 453], [1020, 515], [1004, 533]] },
        // From the junction at the northeast corner: down the east edge,
        // west along the south side, round the west end, east along the north.
        loop: {
          closed: true,
          pts: [
            [963, 206], [999, 203], [1030, 211], [1043, 237], [1046, 329], [1040, 391], [1046, 463],
            [1038, 520], [1020, 533], [1004, 533], [927, 512], [860, 494], [805, 497], [747, 509],
            [694, 528], [661, 524], [651, 492], [642, 454], [613, 416], [584, 382], [546, 368],
            [512, 372], [478, 384], [440, 388], [380, 392], [300, 393], [200, 393], [140, 395],
            [100, 410], [70, 435], [55, 445], [45, 430], [42, 380], [38, 310], [37, 265], [42, 225],
            [65, 208], [90, 210], [115, 225], [135, 255], [160, 280], [200, 295], [250, 298],
            [330, 293], [400, 288], [440, 281], [478, 293], [531, 309], [584, 306], [637, 307],
            [666, 291], [685, 260], [709, 245], [747, 245], [814, 250], [862, 267], [901, 270],
            [932, 257], [958, 221]
          ]
        },
        finish: { pts: [[963, 206], [961, 165], [961, 131], [984, 103], [1010, 77], [1028, 57]] }
      },
      races: {
        M: {
          label: 'Start straight, then four laps of the 2K loop to the finish chute',
          path: [{ leg: 'start' }, { leg: 'loop', from: [1004, 533], to: [963, 206], laps: 3 }, { leg: 'finish' }]
        },
        W: {
          label: 'Start straight, then three laps of the 2K loop to the finish chute',
          path: [{ leg: 'start' }, { leg: 'loop', from: [1004, 533], to: [963, 206], laps: 2 }, { leg: 'finish' }]
        }
      },
      layoutLabel: '2 km campus meadow loop',
      describe: 'A flat 2K loop round the meadows on the south end of campus, lapped four times by the men and three by the women'
    }
  };

  // Traced from the 2024 NCAA DIII West Regional 8K and 6K maps (L&C host),
  // linked from L&C's meet information page.
  COURSES['milo-mciver'] = {
    name: 'Milo McIver State Park',
    city: 'Estacada',
    state: 'OR',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Meadows of an unfinished golf course along the Clackamas River, all grass or woodchip trail',
      'A 2K loop: west along the inner fairways, up the west end, back east along the river bank',
      'A lollipop round the east meadow by Parking Lot A, past the team tents',
      'Start and finish close together, so spectators see several stages'
    ],
    confidence: 'high',
    notes: 'Lewis & Clark\'s home course: the Lewis & Clark Invitational (8K/6K) and, since 2025, the L&C XC Opener. L&C hosted the 2024 NCAA DIII West Regional and the 2018 NWC Championships here; it was also the 1999, 2003 and 2007 West Regional site. L&C calls the terrain challenging, with enough hills to test runners. The men\'s route is the women\'s plus one more 2K loop.',
    sources: [
      'https://lcpioneers.com/sports/2022/7/11/milo-mciver-state-park.aspx',
      'https://lcpioneers.com/sports/2022/6/23/meet-information',
      'https://lcpioneers.com/news/2024/11/14/regional-preview-cross-country-hosts-regionals-on-saturday-at-mciver.aspx',
      'https://lcpioneers.com/news/2025/8/18/cross-country-set-to-race-eight-times-in-2025.aspx',
      'https://s3.amazonaws.com/nwcsports.com/documents/2023/7/5/XC_History_2022.pdf',
      'https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/lcpioneers.com/documents/2024/9/30/McIver_6k_course_map.pdf'
    ],
    trace: {
      mapSource: 'https://s3.us-east-2.amazonaws.com/sidearm.nextgen.sites/lcpioneers.com/documents/2024/9/30/McIver_8k_course_map.pdf',
      // Pixel coordinates on the 8K map's 2000×1545 render, north up. The
      // 6K map shares the same base.
      legs: {
        start: { pts: [[1420, 1105], [1380, 1060], [1340, 1020], [1290, 967]] },
        // West along the inner fairways, north up the west end (1 km),
        // then east along the river to the junction above the start (2 km).
        main: {
          pts: [
            [1290, 967], [1250, 970], [1150, 950], [1050, 930], [930, 870], [870, 860], [790, 870],
            [750, 885], [670, 892], [590, 895], [560, 870], [540, 830], [480, 750], [440, 690],
            [425, 650], [415, 590], [390, 545], [300, 450], [230, 370], [215, 330], [230, 320],
            [300, 340], [410, 390], [490, 440], [520, 480], [530, 505], [570, 525], [650, 545],
            [750, 550], [800, 550], [900, 600], [1010, 660], [1150, 710], [1230, 760], [1310, 850]
          ]
        },
        // Men only: drop from the river back to the junction for another lap.
        drop: { pts: [[1310, 850], [1350, 880], [1357, 920], [1330, 950], [1290, 967]] },
        // East along the river, round the lollipop by Parking Lot A (5 km
        // men / 3 km women) and back west to the junction.
        east: {
          pts: [
            [1310, 850], [1370, 865], [1470, 895], [1570, 912], [1655, 907], [1680, 890], [1710, 889],
            [1745, 905], [1845, 925], [1880, 950], [1870, 1000], [1820, 1080], [1760, 1150],
            [1695, 1210], [1650, 1227], [1622, 1210], [1630, 1180], [1680, 1120], [1725, 1060],
            [1745, 1020], [1730, 997], [1695, 1002], [1665, 1030], [1645, 1055], [1595, 1060],
            [1520, 1060], [1445, 1050], [1380, 1040], [1330, 1005], [1290, 967]
          ]
        },
        // Last time east: round the outside of the lollipop and up to the line.
        finish: {
          pts: [
            [1310, 850], [1370, 860], [1470, 888], [1570, 905], [1655, 900], [1685, 882], [1712, 880],
            [1750, 896], [1850, 918], [1890, 965], [1830, 1080], [1720, 1195], [1660, 1232],
            [1620, 1225], [1615, 1205], [1655, 1155], [1710, 1090], [1760, 1010], [1787, 970]
          ]
        }
      },
      races: {
        M: {
          label: 'Start loop, a second 2K lap, the east lollipop, a third lap, then the finish loop',
          path: [
            { leg: 'start' }, { leg: 'main' }, { leg: 'drop' }, { leg: 'main' }, { leg: 'east' },
            { leg: 'main' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Start loop, the east lollipop, a second 2K lap, then the finish loop',
          path: [{ leg: 'start' }, { leg: 'main' }, { leg: 'east' }, { leg: 'main' }, { leg: 'finish' }]
        }
      },
      layoutLabel: '2 km riverside loop and a lollipop',
      describe: 'Old golf meadows along the Clackamas River: a 2K loop out to the west end and back along the bank, with a lollipop by the finish'
    }
  };

  // Traced from Willamette's 2023 Charles Bowles Invitational maps (men's
  // 8K and women's 5K, each drawn a mile at a time). Women race 5K here;
  // there is no 6K map, so the game stretches the 5K route to 6K.
  COURSES['bush-pasture-park'] = {
    name: 'Bush\'s Pasture Park',
    city: 'Salem',
    state: 'OR',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A city park next to Willamette\'s McCulloch Stadium, start and finish by the stadium',
      'A figure eight in mile 1: round the stadium and ballfields, then round the softball field',
      'A big lap of the west meadow along the park\'s west and south edges',
      'Men: a wooded diagonal, a run across the middle and a woods loop to the east; finish on the track'
    ],
    confidence: 'medium',
    notes: 'Home of the Charles Bowles Willamette Invitational (50th edition in 2025; men 8K, women 5K), and site of the 2014 NWC Championships. Willamette hosted the 2024 NWC Championships at Oak Knoll Golf Course instead. Medium because the women\'s race is 5K: the game\'s 6K uses the 5K route stretched, so the men\'s and women\'s routes are about 8:5, not 8:6. No source gives the terrain; rolling is inferred from the wooded slopes on the east side.',
    sources: [
      'https://wubearcats.com/sports/xc/meetinfo/bowles',
      'https://wubearcats.com/sports/xc/2023-24/files/cross_country_course_maps_9-30-2023.pdf',
      'https://wubearcats.com/sports/mxc/2025-26/releases/20251004l4e70v',
      'https://athletics.georgefox.edu/sports/cross-country/schedule/2025',
      'https://s3.amazonaws.com/nwcsports.com/documents/2023/7/5/XC_History_2022.pdf'
    ],
    trace: {
      mapSource: 'https://wubearcats.com/sports/xc/2023-24/files/cross_country_course_maps_9-30-2023.pdf',
      // Pixel coordinates on the PDF's 1545×1999 render (page 1 men's 8K,
      // page 2 women's 5K on the same aerial), north up.
      legs: {
        start: { pts: [[1015, 1437], [975, 1370], [950, 1325], [905, 1215], [890, 1160], [885, 1125]] },
        // Round the stadium and ballfields from the crossing: north up the
        // east side, west across the top, down the west side, back east.
        stadium: {
          closed: true,
          pts: [
            [885, 1125], [897, 1060], [905, 1000], [917, 945], [920, 870], [935, 830], [957, 790],
            [972, 730], [967, 700], [945, 650], [920, 590], [895, 540], [870, 490], [850, 465],
            [800, 432], [725, 405], [675, 387], [650, 397], [630, 435], [600, 540], [575, 630],
            [542, 695], [540, 750], [542, 825], [555, 890], [585, 935], [610, 955], [630, 975],
            [638, 1010], [640, 1050], [700, 1070], [780, 1095], [860, 1112]
          ]
        },
        // From the crossing round the softball field to mile 1 on the south road.
        softball: {
          pts: [
            [885, 1125], [950, 1160], [1020, 1195], [1085, 1235], [1175, 1232], [1250, 1255],
            [1275, 1290], [1290, 1335], [1287, 1400], [1280, 1450], [1265, 1467], [1135, 1475],
            [1000, 1490], [900, 1495], [830, 1497]
          ]
        },
        mid: { pts: [[830, 1497], [700, 1500], [575, 1505]] },
        bw: { pts: [[575, 1505], [490, 1498], [400, 1493], [310, 1488]] },
        // The west meadow: up the west edge, across the top, down the inner path.
        ring: {
          pts: [
            [310, 1488], [200, 1485], [130, 1482], [122, 1450], [130, 1200], [145, 1000],
            [160, 700], [180, 460], [200, 440], [230, 435], [300, 440], [380, 460], [430, 478],
            [445, 505], [430, 580], [400, 680], [370, 780], [342, 870]
          ]
        },
        inner: {
          pts: [
            [342, 870], [320, 950], [300, 1050], [292, 1150], [298, 1200], [325, 1228], [375, 1248],
            [405, 1290], [430, 1360], [460, 1435], [490, 1490], [575, 1505]
          ]
        },
        // Men's mile 3: through the woods north of the softball field to the
        // stadium loop's northeast corner.
        woodsN: {
          pts: [
            [1250, 1255], [1200, 1222], [1150, 1175], [1120, 1110], [1097, 1055], [1060, 980],
            [1040, 910], [1020, 855], [1000, 800], [980, 707], [950, 632], [900, 525], [870, 477]
          ]
        },
        // Men's mile 3: down the wooded diagonal path to a hairpin.
        diag: {
          pts: [
            [542, 700], [520, 750], [500, 800], [465, 900], [425, 1000], [385, 1115], [347, 1205],
            [325, 1228]
          ]
        },
        // Men's mile 4: across the middle of the park to the east woods.
        cross: {
          pts: [
            [310, 1488], [340, 1455], [348, 1350], [352, 1270], [372, 1250], [480, 1245], [570, 1240],
            [620, 1225], [700, 1200], [800, 1210], [950, 1225], [1085, 1240], [1200, 1252],
            [1290, 1265], [1320, 1250], [1337, 1205]
          ]
        },
        // Men's mile 5: north through the east woods to the stadium loop.
        woodsE: {
          pts: [
            [1337, 1205], [1370, 1137], [1395, 1070], [1410, 1000], [1415, 900], [1415, 800],
            [1405, 725], [1370, 690], [1290, 650], [1190, 610], [1100, 590], [1037, 577], [995, 557],
            [952, 532], [912, 502], [870, 477]
          ]
        },
        // Men: up the east side, past the tennis courts onto the track, finish
        // on the west straight.
        finishM: {
          pts: [
            [885, 1125], [897, 1067], [915, 945], [917, 850], [937, 805], [957, 760], [962, 720],
            [937, 702], [915, 690], [872, 665], [830, 640], [812, 597], [800, 577], [775, 562],
            [730, 555], [690, 577], [677, 600], [660, 645], [645, 690], [640, 710]
          ]
        },
        // Women's mile 3: from the softball field up the east side, just
        // outside the stadium loop.
        eastW: {
          pts: [
            [1250, 1255], [1200, 1215], [1100, 1210], [1065, 1200], [1015, 1170], [975, 1125],
            [950, 1075], [932, 1010], [935, 940], [940, 875], [965, 790], [985, 720], [960, 610],
            [925, 550], [880, 485], [870, 477]
          ]
        },
        // Women: in to the track, up the east straight, round the north bend,
        // finish on the west straight.
        finishW: {
          pts: [
            [595, 950], [615, 970], [650, 967], [665, 950], [690, 887], [725, 850], [750, 800],
            [775, 740], [795, 675], [810, 600], [800, 570], [770, 547], [735, 542], [700, 557],
            [675, 595], [655, 650], [637, 700]
          ]
        }
      },
      races: {
        M: {
          label: 'Figure eight, the west meadow, the woods and the diagonal, across the middle, the east woods, then the track',
          path: [
            { leg: 'start' }, { leg: 'stadium' }, { leg: 'softball' }, { leg: 'mid' }, { leg: 'bw' },
            { leg: 'ring' }, { leg: 'inner' }, { leg: 'mid', reverse: true },
            { leg: 'softball', from: 1, to: [1250, 1255], reverse: true }, { leg: 'woodsN' },
            { leg: 'stadium', from: [870, 477], to: [542, 700] }, { leg: 'diag' },
            { leg: 'inner', from: [325, 1228], to: 0, reverse: true }, { leg: 'ring', reverse: true },
            { leg: 'cross' }, { leg: 'woodsE' }, { leg: 'stadium', from: [870, 477], to: 0 },
            { leg: 'finishM' }
          ]
        },
        W: {
          label: 'Figure eight, the west meadow, back round the stadium loop, then once round the track (the real race is 5K)',
          path: [
            { leg: 'start' }, { leg: 'stadium' }, { leg: 'softball' }, { leg: 'mid' }, { leg: 'bw' },
            { leg: 'ring' }, { leg: 'inner' }, { leg: 'mid', reverse: true },
            { leg: 'softball', from: 1, to: [1250, 1255], reverse: true }, { leg: 'eastW' },
            { leg: 'stadium', from: [870, 477], to: [595, 950] }, { leg: 'finishW' }
          ]
        }
      },
      layoutLabel: 'Figure eight and park loops',
      describe: 'A city park beside Willamette\'s stadium: a figure eight round the ballfields, a lap of the west meadow, and a finish on the track'
    }
  };

  // Linfield's George Oja Invitational (8K/6K) and the 2024 and 2026 NWC
  // Championships (Willamette and George Fox hosts). No course map found.
  COURSES['oak-knoll'] = {
    name: 'Oak Knoll Golf Course',
    city: 'Independence',
    state: 'OR',
    type: 'flat',
    kind: 'loop',
    features: [
      'A former golf course on OR-22 west of Salem',
      'Flat and open, per Linfield\'s 2024 NWC report'
    ],
    confidence: 'medium',
    notes: 'Home of Linfield\'s George Oja Invitational (2023–2026; men 8K, women 6K). Willamette hosted the 2024 NWC Championships here and George Fox hosts the 2026 edition; Willamette also ran its Oak Knoll Loop Run here (2012–2013). No course map was found, so the layout is generated; loop is assumed. Linfield\'s other home meet, the early-season Linfield Harrier Classic, is at Joe Dancer Park in McMinnville.',
    sources: [
      'https://golinfieldwildcats.com/news/2025/10/18/cross-country-cross-country-reaches-new-heights-at-george-oja-invitational.aspx',
      'https://golinfieldwildcats.com/news/2024/10/19/cross-country-ideal-weather-greets-runners-at-george-oja-invitational.aspx',
      'https://golinfieldwildcats.com/news/2024/11/2/cross-country-alex-oathout-and-jayden-taylor-are-top-linfield-placers-at-nwc-championships.aspx',
      'https://athletics.georgefox.edu/news/2026/9/3/cross-country-preview-bruins-aim-for-another-nationals-trip.aspx',
      'https://www.everettcc.edu/node/40417',
      'https://www.wubearcats.com/sports/xc/2012-13/releases/15_CC_Oak_Knoll.html'
    ]
  };

  // The Puget Sound Invitational (5K). No course map found.
  COURSES['fort-steilacoom'] = {
    name: 'Fort Steilacoom Park',
    city: 'Lakewood',
    state: 'WA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A county park by Waughop Lake, mixed grass, dirt and gravel with short paved road crossings',
      'Part of the park is very flat and part quite steep'
    ],
    confidence: 'medium',
    notes: 'Home of the Puget Sound Invitational, Puget Sound\'s season opener (2023–2026, 5K for both races). Puget Sound hosted the 2019 NWC Championships here (8K/6K). No course map was found, so the layout is generated; loop is assumed.',
    sources: [
      'https://www.pugetsound.edu/events/crosscountry-vs-puget-sound-invite',
      'https://loggerathletics.com/news/2024/9/2/XC-makes-big-strides-at-puget-sound-invitational.aspx',
      'https://tfrrs.org/results/89379/2025_Puget_Sound_Invitational',
      'https://sites.google.com/view/camas-xc/schedule/meets/ft-steilacoom-invite',
      'https://www.cascadeoc.org/map/fort-steilacoom/',
      'https://s3.amazonaws.com/nwcsports.com/documents/2023/7/5/XC_History_2022.pdf'
    ]
  };

  // The Whitman Invitational / Whitman Open (8K/6K). No course map found.
  COURSES['veterans-memorial-walla-walla'] = {
    name: 'Veterans Memorial Golf Course',
    city: 'Walla Walla',
    state: 'WA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A city golf course north of Highway 12',
      'A 2K loop, mostly flat with a few hills, starting and finishing on the 17th hole'
    ],
    confidence: 'medium',
    notes: 'Home of the Whitman Invitational, run as the Whitman Open in 2025 (men 8K, women 6K). Whitman hosted the 2017 NWC Championships here. The loop description comes from a single Gonzaga preview, and no course map was found, so the layout is generated.',
    sources: [
      'https://whitmanblues.com/news/2025/10/4/cross-country-faces-the-field-at-the-whitman-open-harrington-places-fourth.aspx',
      'https://whitworthpirates.com/news/2025/10/4/cross-country-thygesen-takes-second-leads-pirates-at-whitman.aspx',
      'https://www.pugetsound.edu/events/crosscountry-vs-whitman-invite',
      'https://gozags.com/news/2024/10/3/no-18-rv-cross-country-travels-to-walla-walla-for-whitman-invitational.aspx',
      'https://s3.amazonaws.com/nwcsports.com/documents/2023/7/5/XC_History_2022.pdf'
    ]
  };

  // Whitworth's hosted championships: the 2022 NCAA DIII West Regional and
  // the 2023 NWC Championships. No course map found.
  COURSES['plantes-ferry'] = {
    name: 'Plantes Ferry Park',
    city: 'Spokane Valley',
    state: 'WA',
    type: 'flat',
    kind: 'loop',
    features: [
      'A sports complex on the Spokane River',
      'Hosted 8K/6K championship races in 2022 and 2023'
    ],
    confidence: 'medium',
    notes: 'No regular Whitworth home invitational was found for 2024–2026 (its 2025 meets were all away); Whitworth hosted the 2022 NCAA DIII West Regional and the 2023 NWC Championships (men 8K, women 6K) at Plantes Ferry Park & Sports Complex. No course map was found, so the layout is generated; flat terrain is inferred from the riverside sports-complex setting, and loop is assumed.',
    sources: [
      'https://www.wubearcats.com/sports/xc/2023-24/files/CC_20231028_NWC_Championships.pdf',
      'https://s3.amazonaws.com/nwcsports.com/documents/2023/7/5/XC_History_2022.pdf',
      'https://callutheran.prestosports.com/sports/mxc/2022-23/releases/20221113mk6m75',
      'https://www.spokesman.com/stories/2022/nov/14/locally-lakeside-product-madelyn-buckley-leads-the/'
    ]
  };

  // Pacific hosted the 2022 NWC Championships here (8K/6K). No course map found.
  COURSES['killarney-west'] = {
    name: 'Killarney West Golf Course',
    city: 'Hillsboro',
    state: 'OR',
    type: 'flat',
    kind: 'loop',
    features: [
      'A golf course in the Tualatin Valley west of Portland'
    ],
    confidence: 'medium',
    notes: 'No regular Pacific home invitational was found for 2023–2026; Pacific hosted the 2022 NWC Championships here (women 6K, men 8K). It hosted the 2012 NWC Championships at Sunset Grove Golf Course in Forest Grove. No course map or terrain description was found, so the layout is generated; flat terrain and a loop are assumed from the valley-floor golf course.',
    sources: [
      'https://goboxers.com/news/2022/11/1/mens-cross-country-boxer-cross-country-competes-in-nwc-championships-two-all-conference-honors-for-the-womens-team.aspx',
      'https://s3.amazonaws.com/nwcsports.com/documents/2023/7/5/XC_History_2022.pdf'
    ]
  };

  // Traced from Pomona-Pitzer's 2025 campus course map (one aerial with the
  // start section, the repeating loop and the finish section in three
  // colors), posted for the 2025 Pomona-Pitzer Invite and NCAA West Regional.
  COURSES['pomona-college-campus'] = {
    name: 'Pomona College Campus Course',
    city: 'Claremont',
    state: 'CA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Starts on the lower soccer field and finishes on the grass infield of Strehle Track',
      'Grass and dirt trails through the oaks of the Blanchard Park Wash, mostly uphill or downhill',
      'A start section through the wash and twice around the lower field before the first loop',
      'Each loop: around the track, down the east edge to Mills Avenue, back up through the wash and a long north lobe past the tennis courts',
      'Men cut up the west side of a small wooded triangle each loop; women go round its east side',
      'Spectators see runners several times from the central start/finish area'
    ],
    confidence: 'high',
    notes: 'Home of the Pomona-Pitzer Invitational (since 2009, 17th edition in 2026, men 8K and women 6K), the 2021, 2022 and 2025 SCIAC Championships and the NCAA West Regional in odd years (2009–2021, 2025). Start section, then 3 loops (men) or 2 loops (women), then the finish section, per the map key. The men\'s and women\'s loops differ only at the small triangle marked "Men this way / Women this way each loop".',
    sources: [
      'https://sagehens.com/sports/2023/8/11/pomona-pitzer-cross-country-invite.aspx',
      'https://sagehens.com/sports/2025/9/4/2025-NCAA-D3-CrossCountry-West-Region-Champs.aspx',
      'https://cmsathletics.org/sports/mens-cross-country/schedule/2025',
      'https://leopardathletics.com/sports/mens-cross-country/schedule/2025'
    ],
    trace: {
      mapSource: 'https://dbukjj6eu5tsf.cloudfront.net/sidearm.sites/pomapitzer.sidearmsports.com/images/2025/9/30/PPXC_Course_Map_-_2025.jpg',
      // Pixel coordinates on the map's 1545×2000 original, north up.
      rotate: -90,
      legs: {
        // Green: up the lower field into the track, round the north bend,
        // out through the wash, twice down and round the lower field, then
        // the diagonal back into the infield to the start of the loop.
        start: {
          pts: [
            [1030, 1665], [1045, 1500], [1060, 1300], [1075, 1200], [1085, 1100], [1090, 950],
            [1085, 860], [1060, 810], [1000, 792], [940, 808], [905, 850], [890, 900], [860, 925],
            [790, 950], [740, 990], [690, 1040], [650, 1090], [640, 1150], [660, 1220], [700, 1260],
            [790, 1295], [915, 1340], [930, 1390], [932, 1500], [935, 1670], [955, 1688], [1100, 1688],
            [1140, 1675], [1143, 1540], [1070, 1400], [1010, 1300], [955, 1210], [935, 1100],
            [920, 980], [905, 870]
          ]
        },
        // Orange, first part: round the track's north bend, down its east
        // side and the east edge past the 1 mile mark, west along the south
        // edge and north to the fork.
        loopA: {
          pts: [
            [905, 870], [918, 815], [950, 790], [1000, 782], [1060, 792], [1100, 830], [1112, 880],
            [1112, 950], [1110, 1050], [1108, 1150], [1105, 1230], [1098, 1300], [1110, 1375],
            [1150, 1410], [1155, 1500], [1160, 1650], [1165, 1760], [1150, 1800], [1100, 1810],
            [1010, 1825], [880, 1850], [750, 1855], [640, 1852], [615, 1840], [610, 1760], [612, 1638]
          ]
        },
        // The fork: men straight up the triangle's west side...
        men: { pts: [[612, 1638], [620, 1580], [635, 1500], [655, 1420], [675, 1360]] },
        // ...women east and round its east side.
        women: {
          pts: [
            [612, 1638], [680, 1615], [760, 1590], [810, 1560], [820, 1500], [800, 1430], [760, 1380],
            [710, 1360], [675, 1360]
          ]
        },
        // Orange, second part: west past the 4 mile mark, the north lobe past
        // the tennis courts, back down the wash, down and round the lower
        // field and up the diagonal into the infield.
        loopB: {
          pts: [
            [675, 1360], [580, 1365], [480, 1370], [455, 1330], [445, 1250], [430, 1150], [420, 1060],
            [440, 1025], [530, 1010], [640, 1015], [680, 1005], [695, 970], [680, 930], [660, 860],
            [665, 780], [680, 710], [685, 630], [685, 540], [690, 515], [730, 520], [770, 535],
            [785, 560], [790, 630], [810, 680], [820, 740], [820, 810], [825, 900], [800, 930],
            [760, 960], [710, 1010], [660, 1060], [640, 1100], [635, 1160], [650, 1230], [680, 1250],
            [780, 1290], [920, 1340], [935, 1390], [938, 1500], [940, 1670], [960, 1692], [1100, 1692],
            [1145, 1680], [1148, 1540], [1075, 1400], [1015, 1300], [960, 1210], [940, 1100],
            [925, 980], [910, 875]
          ]
        },
        // Red: round the north bend and down the infield to the finish.
        finish: { pts: [[910, 875], [925, 820], [960, 798], [1000, 795], [1060, 810], [1085, 870], [1070, 950], [1040, 1030], [1015, 1110]] }
      },
      races: {
        M: {
          label: 'Start section, three loops (west of the triangle), then round the track to the infield finish',
          path: [
            { leg: 'start' },
            { leg: 'loopA' }, { leg: 'men' }, { leg: 'loopB' },
            { leg: 'loopA' }, { leg: 'men' }, { leg: 'loopB' },
            { leg: 'loopA' }, { leg: 'men' }, { leg: 'loopB' },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'Start section, two loops (east of the triangle), then round the track to the infield finish',
          path: [
            { leg: 'start' },
            { leg: 'loopA' }, { leg: 'women' }, { leg: 'loopB' },
            { leg: 'loopA' }, { leg: 'women' }, { leg: 'loopB' },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Start section, then a 2.2 km campus loop',
      describe: 'A campus course through the wooded Blanchard Park Wash, starting on the lower soccer field and finishing inside Strehle Track'
    }
  };

  // Venue only: no map of the current (2021) campus course was found.
  COURSES['redlands-campus'] = {
    name: 'University of Redlands Campus Course',
    city: 'Redlands',
    state: 'CA',
    type: 'flat',
    kind: 'loop',
    features: [
      'Starts and finishes inside Ted Runner Stadium',
      'Run over the campus playing fields, including Farquhar Field'
    ],
    confidence: 'medium',
    notes: 'Home of the Redlands Invitational, the season opener every year 2016–2026 (except 2020). Since a 2021 redesign the meet is a men\'s 6K and women\'s 4.5K. Course maps were posted for pre-2021 editions only, and the athletics site is behind a bot challenge, so the layout is generated; loop and flat terrain are assumed from the campus-fields setting.',
    sources: [
      'https://goredlands.com/news/2026/6/30/2026-redlands-cross-country-schedule-preview.aspx',
      'https://goredlands.com/news/2025/8/30/asper-and-beyer-take-individual-wins-for-u-of-r-cross-country.aspx',
      'https://redlands.prestosports.com/sports/xc/2022-23/releases/20220903t1j4xn',
      'https://redlands.prestosports.com/sports/xc/2021-22/releases/20210904sbd193',
      'https://ca.milesplit.com/venues/15099/university-of-the-redlands'
    ]
  };

  // Traced from Dickinson's 8,000 m and 6,000 m maps (2023), which mark
  // every kilometer in its own color.
  COURSES['big-spring-high-school'] = {
    name: 'Big Spring High School',
    city: 'Newville',
    state: 'PA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Grass and dirt trails round a high school campus in the Cumberland Valley',
      'A first kilometer round the school\'s ballfields, then a long straight along the rail line',
      'Two loops through the woods west of the school, out to 4K at the far corner',
      'Men add a second lap of the ballfields before a final loop into the finish'
    ],
    confidence: 'high',
    notes: 'Dickinson\'s home course: the Dickinson Long-Short Invitational (2023–2026), the 2024 Centennial Championships, the 2023 NCAA DIII Championships and the 2025 NCAA Mid-Atlantic Regional. Dickinson calls it grass and dirt trails; no climb figure is published.',
    sources: [
      'https://dickinsonathletics.com/sports/2023/6/12/2026-long-short-meet.aspx',
      'https://dickinsonathletics.com/sports/2022/11/17/2025-ncaa-regional-cross-country-championship.aspx',
      'https://dickinsonathletics.com/sports/mens-cross-country/schedule/2026',
      'https://hopkinssports.com/sports/mens-cross-country/schedule/2024',
      'https://hopkinssports.com/sports/mens-cross-country/schedule/2023',
      'https://dickinsonathletics.com/images/2023/10/31/Cross_Country-6000m-092623.jpg'
    ],
    trace: {
      mapSource: 'https://dickinsonathletics.com/images/2023/10/31/Cross_Country-8000m-092623.jpg',
      // Pixel coordinates on the 8,000 m map's 2000×1545 image, north up.
      // The 6,000 m map is the same base.
      legs: {
        // 0–1K: round the ballfields east of the school, clockwise.
        fields: {
          pts: [
            [1400, 1053], [1500, 1047], [1600, 1040], [1700, 1036], [1790, 1033], [1818, 1000],
            [1825, 910], [1800, 850], [1720, 820], [1660, 815], [1635, 840], [1610, 890], [1565, 940],
            [1520, 955], [1470, 940], [1435, 915], [1410, 925], [1375, 980], [1360, 1030], [1375, 1060],
            [1400, 1068]
          ]
        },
        // 1–2K: east past the soccer fields, then west along the rail line.
        rail: {
          pts: [
            [1400, 1068], [1500, 1062], [1600, 1055], [1720, 1048], [1800, 1052], [1820, 1100],
            [1800, 1125], [1700, 1145], [1640, 1150], [1450, 1160], [1250, 1168], [1145, 1172]
          ]
        },
        // 2–3K: up into the woods and round the southern wood loop.
        wood: {
          pts: [
            [1145, 1172], [1080, 1172], [1040, 1150], [980, 1060], [930, 990], [905, 958], [885, 948],
            [830, 975], [775, 1000], [730, 980], [700, 910], [670, 845], [690, 830], [730, 825],
            [790, 790], [830, 775], [870, 780], [910, 810], [970, 850], [1000, 870], [1015, 855],
            [1015, 800], [1010, 780]
          ]
        },
        // 3–4K: west through the trees and up the field edge to the far corner.
        west: {
          pts: [
            [1010, 780], [1005, 760], [990, 755], [900, 750], [820, 745], [700, 762], [660, 780],
            [650, 760], [640, 740], [600, 742], [560, 752], [520, 775], [470, 795], [410, 820],
            [390, 808], [345, 755], [300, 700], [250, 640], [200, 578], [185, 540], [185, 470],
            [200, 464], [235, 462]
          ]
        },
        // 4–5K: east along the northern woods, back down to the track.
        north: {
          pts: [
            [235, 462], [330, 458], [425, 460], [438, 480], [440, 540], [420, 600], [440, 615],
            [490, 625], [520, 612], [560, 560], [620, 470], [650, 458], [700, 470], [800, 500],
            [880, 520], [940, 540], [955, 560], [960, 620], [980, 680], [995, 722], [1030, 732]
          ]
        },
        // Men 5–6K: down past the woods and east along the rail line.
        down: {
          pts: [
            [1030, 732], [1090, 722], [1130, 720], [1145, 735], [1150, 770], [1130, 800], [1080, 840],
            [1020, 880], [950, 920], [905, 945], [895, 970], [910, 1000], [950, 1060], [1000, 1130],
            [1050, 1175], [1100, 1187], [1250, 1180], [1450, 1168], [1640, 1158]
          ]
        },
        // Men 6–7K: the ballfields again, round the outside, to the school.
        fields2: {
          pts: [
            [1640, 1158], [1780, 1145], [1820, 1130], [1832, 1060], [1830, 960], [1820, 905],
            [1790, 830], [1750, 810], [1650, 808], [1625, 830], [1600, 880], [1560, 932], [1510, 950],
            [1465, 922], [1435, 918], [1400, 960], [1370, 1000], [1340, 1025], [1310, 1030],
            [1285, 1000]
          ]
        },
        // Men 7K: north round the field below the school.
        loopback: {
          pts: [[1285, 1000], [1240, 960], [1210, 880], [1190, 810], [1170, 790], [1145, 790], [1100, 830], [1080, 880]]
        },
        // Women from 5K: straight down to the same field.
        cut: {
          pts: [[1030, 732], [1090, 722], [1130, 720], [1145, 735], [1150, 770], [1120, 820], [1090, 860], [1080, 880]]
        },
        finish: {
          pts: [
            [1080, 880], [1080, 940], [1090, 1010], [1110, 1070], [1145, 1130], [1180, 1150],
            [1250, 1152], [1350, 1148], [1450, 1144], [1470, 1125], [1466, 1060], [1458, 1010],
            [1452, 990]
          ]
        }
      },
      races: {
        M: {
          label: 'Ballfields, rail line, two wood loops, rail line and ballfields again, then the field into the finish',
          path: [
            { leg: 'fields' }, { leg: 'rail' }, { leg: 'wood' }, { leg: 'west' }, { leg: 'north' },
            { leg: 'down' }, { leg: 'fields2' }, { leg: 'loopback' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Ballfields, rail line, two wood loops, then down the field into the finish',
          path: [
            { leg: 'fields' }, { leg: 'rail' }, { leg: 'wood' }, { leg: 'west' }, { leg: 'north' },
            { leg: 'cut' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Ballfields out to two wood loops',
      describe: 'A high school campus course: round the ballfields, along the rail line and out through two wooded loops'
    }
  };

  // Traced from Gettysburg's 8k/6k course map (2025), with kilometer and
  // mile marks but no arrows.
  COURSES['gettysburg-college'] = {
    name: 'Gettysburg College Cross Country Course',
    city: 'Gettysburg',
    state: 'PA',
    type: 'flat',
    kind: 'loop',
    features: [
      'On campus: fields north of the tennis courts, the athletic fields and round the college pond',
      'A start diagonal into a field loop run three times in the first 3K',
      'Out along Mummasburg Road past the ballfields to the pond',
      'Gently rolling grass and dirt/gravel, with one road crossing'
    ],
    confidence: 'medium',
    notes: 'Home of the Aubrey Shenk Invitational (8K/6K, 2025–2026) and the 2025 Centennial Championships. Gettysburg calls it gently rolling and relatively flat, mostly grass and dirt/gravel. The map has no arrows: running order is inferred from its 1K–7K and mile marks, which fit only this order (the east field loop three times, the pond loop twice for men); the women\'s 6K is read as the men\'s route without the second pond lap.',
    sources: [
      'https://gettysburgsports.com/sports/2020/3/25/aubrey-shenk-invitational.aspx',
      'https://gettysburgsports.com/documents/2026/3/23/Aubrey_Shenk_Invitational_2026.pdf',
      'https://gettysburgsports.com/sports/mens-cross-country/schedule/2025',
      'https://centennial.org/news/2025/10/29/womens-cross-country-championship-preview.aspx'
    ],
    trace: {
      mapSource: 'https://gettysburgsports.com/documents/2025/9/1/Gettysburg_Course_Map.pdf',
      // Pixel coordinates on the map's 1545×2000 render, north up. The
      // course is taller than wide, so turn it to fill the frame.
      rotate: -90,
      legs: {
        start: { pts: [[985, 765], [1070, 720], [1162, 675], [1250, 622], [1340, 568], [1415, 520]] },
        // The north lobe, counterclockwise from the east junction.
        lobe: {
          pts: [
            [1415, 520], [1420, 475], [1420, 425], [1415, 390], [1400, 375], [1350, 367], [1300, 372],
            [1240, 400], [1200, 430], [1180, 455], [1172, 475]
          ]
        },
        // Across the middle of the field to the east junction (1K).
        arc: {
          pts: [[1172, 475], [1172, 505], [1175, 535], [1200, 557], [1250, 562], [1325, 555], [1384, 530], [1415, 520]]
        },
        // Down the middle (1 mile), round the bottom field and up the east side (2K).
        middle: {
          pts: [
            [1172, 475], [1168, 530], [1165, 575], [1161, 675], [1156, 767], [1154, 890], [1165, 897],
            [1260, 898], [1350, 897], [1365, 885], [1362, 800], [1370, 710], [1390, 625], [1405, 550],
            [1415, 520]
          ]
        },
        // Out the west side and round the hairpin to the road (3K).
        out: {
          pts: [
            [1172, 475], [1160, 515], [1145, 560], [1125, 600], [1060, 637], [1000, 670], [975, 680],
            [930, 705], [920, 755], [940, 815], [925, 852], [905, 857], [880, 830], [860, 795],
            [800, 715], [775, 685], [747, 660]
          ]
        },
        // Along Mummasburg Road (2 miles) to the ballfield junction.
        road: {
          pts: [
            [747, 660], [708, 606], [650, 540], [605, 470], [560, 440], [505, 432], [460, 440],
            [445, 452], [432, 475], [430, 510], [420, 530]
          ]
        },
        // Down the west edge (4K), round the pond and the field (4 miles),
        // back up the pond's east side (3 miles) to 5K.
        pond: {
          pts: [
            [420, 530], [415, 545], [416, 575], [417, 615], [390, 655], [360, 690], [325, 755],
            [295, 800], [260, 860], [245, 935], [220, 990], [215, 1050], [212, 1110], [202, 1150],
            [200, 1215], [170, 1290], [175, 1350], [200, 1425], [225, 1450], [260, 1460], [325, 1458],
            [355, 1420], [385, 1360], [408, 1320], [395, 1280], [350, 1225], [315, 1180], [312, 1140],
            [335, 1100], [380, 1070], [405, 1050], [415, 1020], [405, 990], [375, 930], [365, 895],
            [375, 850], [387, 835], [405, 802]
          ]
        },
        // Clockwise round the ballfields back to the junction.
        ball: {
          pts: [
            [405, 802], [475, 801], [580, 802], [598, 795], [602, 725], [600, 655], [590, 600],
            [575, 580], [555, 550], [535, 535], [500, 525], [470, 522], [420, 530]
          ]
        },
        finish: { pts: [[747, 660], [770, 705], [800, 760], [827, 810]] }
      },
      races: {
        M: {
          label: 'The north field loop three times, out along Mummasburg Road, twice round the pond and ballfields, then back down the road',
          path: [
            { leg: 'start' }, { leg: 'lobe' }, { leg: 'arc' }, { leg: 'lobe' }, { leg: 'middle' },
            { leg: 'lobe' }, { leg: 'out' }, { leg: 'road' }, { leg: 'pond' }, { leg: 'ball' },
            { leg: 'pond' }, { leg: 'ball' }, { leg: 'road', reverse: true }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'The north field loop three times, out along Mummasburg Road, once round the pond and ballfields, then back down the road',
          path: [
            { leg: 'start' }, { leg: 'lobe' }, { leg: 'arc' }, { leg: 'lobe' }, { leg: 'middle' },
            { leg: 'lobe' }, { leg: 'out' }, { leg: 'road' }, { leg: 'pond' }, { leg: 'ball' },
            { leg: 'road', reverse: true }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'North field loops, then out to the pond',
      describe: 'A campus course: three laps of a field loop, then along Mummasburg Road to loops round the pond and ballfields'
    }
  };

  // Haverford's on-campus course. The 2022 Centennial Championships page
  // linked a course map, but that site is gone and no archived copy exists.
  COURSES['fran-rizzo-course'] = {
    name: 'Fran Rizzo Cross Country Course',
    city: 'Haverford',
    state: 'PA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'On campus: the open spaces in the southwest corner and the College\'s Nature Trail',
      'Starts on Featherbed Field and crosses the Ryan Pinetum onto the Nature Trail',
      'A loop past the outdoor track, Featherbed Lane, the softball field and the HaverFarm, repeated to the 6K or 8K exit',
      'Finishes back through the Pinetum on Featherbed Field'
    ],
    confidence: 'medium',
    notes: 'Haverford\'s home course (named for coach Fran Rizzo in 2025): the Main Line Invitational and Haverford Invitational every year, and the Centennial Championships in 2018, 2022 and 2026. No course map could be found, so the layout is generated; the loop structure is from the 2022 championship page\'s course description. Rolling terrain is assumed.',
    sources: [
      'https://haverfordathletics.com/sports/2025/5/16/information-facilites-alumni-xc.aspx',
      'https://haverfordathletics.com/news/2026/7/24/mens-cross-country-settles-2026-schedule.aspx',
      'https://haverfordathletics.com/news/2026/10/31/five-earn-all-conference-honors-as-no-22-mens-cross-country-takes-second-at-cc-championships.aspx',
      'https://haverford.prestosports.com/sports/mxc/xc_championship_2022'
    ]
  };

  // McDaniel hosted the 2023 Centennial Championships on its campus golf
  // course. No course map was found.
  COURSES['mcdaniel-golf-club'] = {
    name: 'McDaniel College Golf Club',
    city: 'Westminster',
    state: 'MD',
    type: 'hilly',
    kind: 'loop',
    features: [
      'The college\'s own nine-hole golf course on campus',
      'Steep uphill, downhill and side-hill fairways, with plateaus at the tee boxes'
    ],
    confidence: 'medium',
    notes: 'McDaniel has no regular home invitational (2023–2026). It hosted the 2023 Centennial Championships here (its first time at the Golf Club since 2000) and the 2024 ECAC Mid-Atlantic Championships in Westminster. No course map was found, so the layout is generated; hilly terrain is from the club\'s description and a 2013 high school state-meet course summary. A loop is assumed.',
    sources: [
      'https://mcdanielathletics.com/news/2023/10/28/mens-cross-country-sears-32nd-men-finish-eighth-at-centennial-championships.aspx',
      'https://centennial.org/news/2023/10/27/mens-cross-country-championship-preview.aspx',
      'https://mcdanielathletics.com/sports/2022/4/29/information-facilities-golf.aspx',
      'https://mcdanielathletics.com/sports/mens-cross-country/schedule/2024',
      'https://web.archive.org/web/2020/https://washear.org/mcdaniel2.htm'
    ]
  };

  // Johns Hopkins's last hosted meets (2021). No course map was found.
  COURSES['maryland-agriculture-center'] = {
    name: 'Center for Maryland Agriculture and Farm Park',
    city: 'Cockeysville',
    state: 'MD',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Baltimore County\'s agricultural center and farm park on Shawan Road',
      'Open fields used for local cross country meets and races'
    ],
    confidence: 'medium',
    notes: 'Johns Hopkins hosted the 2021 Centennial Championships here (8K/6K) and its 2021 Kickoff Invitational (5K), and called it its home course that year. It hosted no meet in 2023–2026 (those schedules are all away). No course map was found, so the layout is generated; rolling terrain and a loop are assumed.',
    sources: [
      'https://hopkinssports.com/news/2021/10/29/mens-cross-country-johns-hopkins-to-host-centennial-conference-mens-cross-championships.aspx',
      'https://www.jhunewsletter.com/article/2021/11/womens-and-mens-cross-country-show-out-at-centennial-conference-championships',
      'https://notredamegators.com/news/2021/9/3/cross-country-gators-start-season-at-johns-hopkins-kickoff-invitational.aspx',
      'https://hopkinssports.com/sports/mens-cross-country/schedule/2025',
      'https://hopkinssports.com/sports/mens-cross-country/schedule/2026'
    ]
  };

  // F&M's home meets on its Baker Campus fields. Short races only; no map.
  COURSES['baker-campus'] = {
    name: 'Baker Campus',
    city: 'Lancaster',
    state: 'PA',
    type: 'flat',
    kind: 'loop',
    features: [
      'Franklin & Marshall\'s athletic fields campus',
      'Home of the F&M Invitational (two miles) and the Little Three Meet'
    ],
    confidence: 'medium',
    notes: 'Home of the F&M Invitational (2024–2026, two miles), the 2026 Little Three Meet (two miles, with Dickinson and Gettysburg) and a 2026 home 5K. F&M has never hosted an 8K/6K there in 2022–2026. No course map was found, so the layout is generated; flat terrain and a loop are assumed from the athletic-fields setting.',
    sources: [
      'https://godiplomats.com/news/2024/8/30/mccann-leads-mens-cross-country-at-f-m-invitational.aspx',
      'https://godiplomats.com/news/2026/9/1/mens-cross-country-houff-takes-home-first-place-at-little-three-meet.aspx',
      'https://godiplomats.com/news/2026/10/8/mens-cross-country-wins-home-invitational.aspx',
      'https://godiplomats.com/sports/mens-cross-country/schedule/2026'
    ]
  };

  // Traced from Calvin's 2024 8K and 6K maps (Jacob Buit, posted 2025), one
  // aerial with each loop in its own color and km and mile markers.
  COURSES['calvin-xc'] = {
    name: 'Calvin University Cross Country Course',
    city: 'Grand Rapids',
    state: 'MI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'On Calvin\'s east campus at the Gainey Athletic Complex, beside the Calvin Nature Preserve',
      'Starts with a short first loop through the preserve meadow north of the track, run as a figure eight through a "loop switch"',
      'Then big laps out west along the preserve edge, through a spiral of trail in the brush, and back east past the tennis courts and ballfields',
      'Up the east side along the boulevard to the meadow; the 8K finishes off a hairpin, the 6K up the inner meadow path'
    ],
    confidence: 'high',
    notes: 'Calvin\'s home course since 2004 and home of its Knight Invitational (2022–2026). Hosted the 2024 MIAA Championships and, per Calvin, several MIAA Championships and NCAA DIII Great Lakes Regionals. Grass course; no climb figure is published, so the rolling profile is assumed. Running order comes from the maps\' loop colors and km and mile markers.',
    sources: [
      'https://calvinknights.com/sports/2022/7/26/facilities-cross-country.aspx',
      'https://calvin.edu/places/cross-country-course',
      'https://www.calvin.edu/archive/calvin-sports/201109/0012.html',
      'https://gobrits.com/news/2022/9/10/mens-cross-country-xc-returns-to-action-at-knight-invitational.aspx',
      'https://hornets.kzoo.edu/sports/mens-cross-country/schedule/2026',
      'https://athletics.hope.edu/news/2025/10/4/balanced-effort-leads-mens-cross-country-at-knight-invite.aspx',
      'https://gobrits.com/news/2024/11/2/womens-cross-country-degraaf-all-miaa-xc-competes-at-championships.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/calvinknights.com/documents/2025/10/21/6k_College.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/calvinknights.com/documents/2025/10/21/8k_KnightInvite9.22.24.pdf',
      // Pixel coordinates on the 8K map's 2000×1545 render, north up. The 6K
      // map is the same aerial at the same scale.
      legs: {
        // Start line north of the track, diagonally up the meadow to the loop switch.
        start: {
          pts: [[1590, 615], [1578, 550], [1556, 458], [1525, 405], [1480, 355], [1430, 300], [1390, 256]]
        },
        // From the loop switch round the pond lobe and down the preserve edge.
        west: {
          pts: [
            [1390, 256], [1315, 242], [1240, 255], [1228, 315], [1250, 350], [1325, 375], [1375, 400],
            [1390, 470], [1370, 550], [1345, 630], [1310, 700], [1272, 775]
          ]
        },
        // First loop only: back up the inner meadow path to the junction by the boulevard.
        inner: {
          pts: [
            [1272, 775], [1278, 808], [1335, 815], [1380, 750], [1395, 720], [1428, 650], [1425, 580],
            [1430, 520], [1460, 485], [1510, 485], [1556, 458]
          ]
        },
        // Up to the northeast corner and west along the top to the loop switch.
        ne: {
          pts: [
            [1556, 458], [1575, 405], [1610, 335], [1625, 275], [1615, 250], [1570, 228], [1480, 240],
            [1390, 256]
          ]
        },
        // Big laps: south past the track, west along the north straight to the far end.
        south: {
          pts: [
            [1272, 775], [1310, 830], [1335, 865], [1333, 920], [1305, 958], [1260, 972], [1150, 980],
            [1060, 985], [950, 995], [840, 1005], [760, 1022], [680, 1038], [600, 1050], [540, 1062],
            [510, 1090], [505, 1130], [530, 1152], [620, 1152], [700, 1148], [775, 1145]
          ]
        },
        // The spiral of trail in the brush south of the bike path (2nd loop and the 6K).
        spiral: {
          pts: [
            [775, 1145], [785, 1110], [810, 1080], [850, 1050], [925, 1030], [1000, 1017], [1050, 1022],
            [1078, 1050], [1092, 1100], [1095, 1135], [1000, 1135], [900, 1133], [810, 1128], [810, 1100],
            [865, 1075], [940, 1057], [990, 1058], [1050, 1080], [1085, 1115], [1110, 1145]
          ]
        },
        // The 8K's third loop runs straight along the south edge instead.
        straight: { pts: [[775, 1145], [950, 1145], [1110, 1145]] },
        // East past the ballfields and up the boulevard side to the junction.
        east: {
          pts: [
            [1110, 1145], [1200, 1145], [1340, 1148], [1480, 1155], [1550, 1175], [1590, 1190],
            [1620, 1175], [1660, 1135], [1695, 1095], [1705, 1040], [1695, 950], [1680, 850],
            [1665, 750], [1645, 650], [1620, 570], [1590, 510], [1556, 458]
          ]
        },
        // 8K finish: a hairpin up the meadow and back down to the line.
        finishM: {
          pts: [
            [1556, 458], [1530, 410], [1500, 370], [1470, 350], [1442, 358], [1432, 395], [1450, 450],
            [1480, 505], [1505, 555], [1520, 590]
          ]
        },
        // 6K: from the loop switch straight down inside the pond lobe to the preserve edge.
        cut: { pts: [[1390, 256], [1355, 240], [1343, 290], [1347, 375], [1385, 410], [1390, 470]] },
        // 6K finish: off the inner path down to the line.
        finishW: { pts: [[1460, 485], [1478, 495], [1500, 530], [1520, 590]] }
      },
      races: {
        M: {
          label: 'A short meadow loop, a big lap with the spiral, a big lap without it, then the hairpin finish',
          path: [
            { leg: 'start' }, { leg: 'west' }, { leg: 'inner' }, { leg: 'ne' },
            { leg: 'west' }, { leg: 'south' }, { leg: 'spiral' }, { leg: 'east' }, { leg: 'ne' },
            { leg: 'west' }, { leg: 'south' }, { leg: 'straight' }, { leg: 'east' }, { leg: 'finishM' }
          ]
        },
        W: {
          label: 'A short meadow loop, a big lap with the spiral, then down the preserve edge and up the inner path to the finish',
          path: [
            { leg: 'start' }, { leg: 'west' }, { leg: 'inner' }, { leg: 'ne' },
            { leg: 'west' }, { leg: 'south' }, { leg: 'spiral' }, { leg: 'east' }, { leg: 'ne' },
            { leg: 'cut' }, { leg: 'west', from: [1390, 470] }, { leg: 'inner', to: [1460, 485] }, { leg: 'finishW' }
          ]
        }
      },
      layoutLabel: 'Meadow loop, then big laps',
      describe: 'A campus course: a short loop through the preserve meadow, then big laps out west along the preserve and back past the ballfields'
    }
  };

  // Traced from the 2023 MIAA Championships 8K and 6K maps (Hope host).
  COURSES['three-fires'] = {
    name: 'Three Fires Golf Club',
    city: 'Holland',
    state: 'MI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Fairways of a golf course about 10 miles north of Holland, off US-31',
      'Start and finish by the 18th green at the southeast corner',
      'North up the 17th, west along the 16th, and back down the 12th and 11th',
      'The men open with a 2K lap round the 13th; the 3K laps go out to the 15th and 14th and hairpin round the 13th'
    ],
    confidence: 'medium',
    notes: 'Hope hosted the 2023 MIAA Championships here (men 8K, women 6K). Hope has no regular home meet: its Vanderbilt Invitational ran at Ridge Point Community Church until about 2019, and its 2025 and 2026 schedules are all road meets. The rolling profile is assumed; the maps show no elevation.',
    sources: [
      'https://athletics.hope.edu/news/2023/10/22/general-miaa-cross-country-championships-information.aspx',
      'https://athletics.hope.edu/sports/mens-cross-country/schedule/2026',
      'https://athletics.hope.edu/news/2016/9/3/9_3_2016_2917.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/athletics.hope.edu/documents/2023/10/22/2023_WXCMap_Three_Fires_Golf_Club.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/athletics.hope.edu/documents/2023/10/22/2023_MXCMap_Three_Fires_Golf_Club.pdf',
      // Pixel coordinates on the men's map's 1545×2000 render, north up. The
      // women's map uses the same drawing.
      legs: {
        // From the start by the 18th green, northwest and up the 17th.
        east: {
          pts: [
            [1315, 1140], [1270, 1100], [1200, 1075], [1100, 1050], [1000, 1020], [980, 990], [975, 900],
            [972, 800], [968, 700], [966, 600], [962, 520], [950, 475], [910, 445], [850, 435]
          ]
        },
        // Men's opening 2K lap: a short loop round the 13th.
        lap13: {
          pts: [
            [850, 435], [760, 438], [660, 445], [560, 465], [480, 500], [425, 540], [408, 590], [420, 640],
            [470, 680], [525, 692], [570, 670], [640, 610], [720, 545], [790, 500]
          ]
        },
        // 3K laps: west along the 16th, down the 15th, up the 14th, round the 13th, up the 12th.
        lapW: {
          pts: [
            [850, 435], [750, 430], [620, 428], [500, 428], [380, 415], [280, 405], [200, 400], [170, 430],
            [150, 500], [132, 580], [118, 660], [120, 720], [150, 745], [200, 738], [280, 690], [380, 625],
            [470, 565], [530, 520], [560, 505], [568, 525], [540, 570], [480, 640], [420, 710], [375, 765],
            [375, 800], [420, 815], [465, 800], [520, 750], [600, 680], [680, 610], [750, 545], [790, 500]
          ]
        },
        // Down the 11th and back east along the 10th to the 18th.
        down: {
          pts: [
            [790, 500], [815, 505], [825, 540], [805, 620], [790, 720], [792, 850], [815, 950], [860, 1030],
            [920, 1090], [1000, 1140], [1100, 1175], [1140, 1190], [1220, 1205], [1300, 1210], [1335, 1190],
            [1330, 1165], [1315, 1140]
          ]
        }
      },
      races: {
        M: {
          label: 'A 2K lap round the 13th, then two 3K laps out to the 15th',
          path: [
            { leg: 'east' }, { leg: 'lap13' }, { leg: 'down' },
            { leg: 'east' }, { leg: 'lapW' }, { leg: 'down' },
            { leg: 'east' }, { leg: 'lapW' }, { leg: 'down', to: [1140, 1190] }
          ]
        },
        W: {
          label: 'Two 3K laps out to the 15th',
          path: [
            { leg: 'east' }, { leg: 'lapW' }, { leg: 'down' },
            { leg: 'east' }, { leg: 'lapW' }, { leg: 'down', to: [1140, 1190] }
          ]
        }
      },
      layoutLabel: '3 km laps through the fairways',
      describe: 'Golf course laps north up the 17th, out west to the 15th and back down the 11th to the 18th green'
    }
  };

  // Traced from Olivet's 2025 MIAA Championships 8K and 6K maps.
  COURSES['broadway-acres'] = {
    name: 'Broadway Acres Golf Course',
    city: 'Charlotte',
    state: 'MI',
    type: 'flat',
    kind: 'loop',
    features: [
      'A long, narrow nine-hole golf course between Battle Creek (the river) and W Broadway Hwy',
      'Start by the clubhouse, then a long diagonal across the course to the far fairways',
      'The outside perimeter runs north up the road side and back round the ponds in the woods',
      'Out-and-back "fingers" up the fairways; the finish chute runs up beside the road'
    ],
    confidence: 'high',
    notes: 'Home of Olivet\'s Comet Open season opener (held there in 2025 and 2026) and host of the 2025 MIAA Championships (men 8K, women 6K). The map lists the men\'s loops as outside perimeter, both fingers, then the first finger only; the women run two big loops and the run-in. Flat farmland setting assumed; no climb figure is published.',
    sources: [
      'https://olivetcomets.com/25_MIAA_XC_CHAMPS',
      'https://olivetcomets.com/sports/mxc/2025-26/releases/20250829vcnfap',
      'https://olivet.prestosports.com/sports/mxc/2016-17/releases/20160901wsefuo',
      'https://gobrits.com/sports/mens-cross-country/schedule/2026',
      'https://olivetcomets.com/images/setup/MIAA_WXC_COURSE_MAP.jpg',
      'https://olivetcomets.com/images/setup/MIAA_XC_COURSE_MAP.jpg'
    ],
    trace: {
      mapSource: 'https://olivetcomets.com/images/setup/MIAA_MXC_COURSE_MAP.jpg',
      // Pixel coordinates on the men's 706×1651 map image, north up. The
      // women's map is the same aerial at about 1.14× scale; its route is moved
      // onto the men's coordinates. The course is tall, so turn it.
      rotate: -90,
      legs: {
        // From the start by the clubhouse, the long diagonal and down the west side.
        diag: {
          pts: [
            [523, 490], [490, 525], [400, 615], [300, 705], [200, 795], [110, 875], [90, 935], [88, 1100],
            [88, 1275], [90, 1420], [100, 1480], [130, 1495], [176, 1497], [242, 1476]
          ]
        },
        bottom1: { pts: [[242, 1476], [282, 1446], [348, 1416]] },
        bottom2: { pts: [[348, 1416], [403, 1418], [459, 1413]] },
        // First finger: up the west fairway and back.
        finger1: {
          pts: [
            [242, 1476], [212, 1426], [187, 1360], [176, 1300], [180, 1100], [183, 950], [190, 860],
            [215, 825], [245, 820], [280, 835], [292, 870], [292, 1000], [282, 1150], [260, 1260],
            [252, 1300], [262, 1355], [303, 1391], [348, 1416]
          ]
        },
        // Second finger: up the middle fairway and back.
        finger2: {
          pts: [
            [348, 1416], [368, 1376], [373, 1300], [372, 1100], [372, 900], [375, 760], [395, 715],
            [440, 705], [485, 715], [510, 745], [520, 790], [518, 900], [505, 1050], [490, 1150],
            [475, 1250], [469, 1300], [459, 1413]
          ]
        },
        // Round the southeast corner, north up the road side, west across the
        // top and back round the ponds to the start.
        east: {
          pts: [
            [459, 1413], [504, 1421], [535, 1446], [555, 1466], [630, 1466], [650, 1441], [640, 1300],
            [635, 1100], [628, 900], [622, 700], [625, 500], [640, 300], [655, 120], [658, 60], [645, 32],
            [500, 34], [300, 37], [165, 33], [140, 55], [132, 150], [135, 260], [160, 340], [190, 400],
            [195, 470], [198, 525], [215, 557], [270, 560], [330, 505], [380, 465], [450, 430], [540, 425],
            [556, 448], [523, 490]
          ]
        },
        finish: { pts: [[628, 900], [615, 820], [600, 740], [583, 668]] }
      },
      races: {
        M: {
          label: 'The outside perimeter, a lap with both fingers, a lap with the first finger, then the chute',
          path: [
            { leg: 'diag' }, { leg: 'bottom1' }, { leg: 'bottom2' }, { leg: 'east' },
            { leg: 'diag' }, { leg: 'finger1' }, { leg: 'finger2' }, { leg: 'east' },
            { leg: 'diag' }, { leg: 'finger1' }, { leg: 'bottom2' }, { leg: 'east', to: [628, 900] },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two laps of the outside perimeter, then the diagonal again and up the road side to the chute',
          path: [
            { leg: 'diag' }, { leg: 'bottom1' }, { leg: 'bottom2' }, { leg: 'east' },
            { leg: 'diag' }, { leg: 'bottom1' }, { leg: 'bottom2' }, { leg: 'east' },
            { leg: 'diag' }, { leg: 'bottom1' }, { leg: 'bottom2' }, { leg: 'east', to: [628, 900] },
            { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Perimeter loop with fairway fingers',
      describe: 'A flat, narrow golf course: a long perimeter loop, with out-and-back fingers up the fairways on the men\'s later laps'
    }
  };

  // Albion hosted the 2026 MIAA Championships here. No course map found.
  COURSES['marshall-country-club'] = {
    name: 'Marshall Country Club',
    city: 'Marshall',
    state: 'MI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Golf course in Marshall, the next town west of Albion',
      'Host of the 2026 MIAA Championships, with Albion as host school'
    ],
    confidence: 'medium',
    notes: 'Albion hosted the 2026 MIAA Championships here (Oct. 31). Albion has no other home meet on its 2026 schedule. No course map or description was found, so the layout is generated; rolling terrain and a loop layout are assumed.',
    sources: [
      'https://miaa.org/news/2026/8/27/hope-tabbed-preseason-favorite-in-2026-miaa-womens-cross-country-poll.aspx',
      'https://gobrits.com/sports/mens-cross-country/schedule/2026',
      'https://gobrits.com/news/2026/11/2/mens-cross-country-places-8th-at-miaa-conference-championship-race.aspx'
    ]
  };

  // Kalamazoo hosted the 2018 MIAA Championships here. The meet page's
  // interactive maps are behind a bot check and not archived.
  COURSES['eastern-hills'] = {
    name: 'Eastern Hills Golf Club',
    city: 'Kalamazoo',
    state: 'MI',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Golf club on the east side of Kalamazoo (6075 East G Avenue)',
      'Almost entirely grass, with one asphalt cart path crossing'
    ],
    confidence: 'medium',
    notes: 'Kalamazoo hosted the 2018 MIAA Championships here (women 6K, men 8K). Kalamazoo has no home meet on its 2024–2026 schedules. Its meet page linked interactive 8K/6K maps, but the page is behind a Cloudflare check and isn\'t archived, so the layout is generated; rolling terrain and a loop layout are assumed.',
    sources: [
      'https://kalamazoo.prestosports.com/information/miaa-xc-2018',
      'https://olivetcomets.com/sports/mxc/2018-19/releases/20181027qjtbk5',
      'https://hornets.kzoo.edu/sports/mens-cross-country/schedule/2026'
    ]
  };

  // Trine hosted the 2019 MIAA Championships at its own golf course. No map found.
  COURSES['zollner-golf-course'] = {
    name: 'Zollner Golf Course',
    city: 'Angola',
    state: 'IN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Trine University\'s own 18-hole golf course in Angola',
      'Host of the 2019 MIAA Championships (men 8K)'
    ],
    confidence: 'medium',
    notes: 'Trine hosted the 2019 MIAA Championships here. Trine\'s athletics site is behind a Cloudflare check, so no later home meet or course map could be confirmed; the layout is generated, and rolling terrain and a loop layout are assumed.',
    sources: [
      'https://olivetcomets.com/sports/mxc/2019-20/releases/20191102oom395',
      'https://trine.prestosports.com/sports/mxc/2019-20/releases/20191102tb4r70',
      'https://trine.edu/news/2024/zollner-open.aspx'
    ]
  };

  // Adrian's Bulldog Invitational (2026). No course map found.
  COURSES['heritage-park-adrian'] = {
    name: 'Heritage Park',
    city: 'Adrian',
    state: 'MI',
    type: 'flat',
    kind: 'loop',
    features: [
      'City park on North Adrian Hwy (3221 N Adrian Hwy)',
      'Trails on service roads, single and double track, and open fields'
    ],
    confidence: 'medium',
    notes: 'Venue of Adrian\'s Bulldog Invitational in 2026 (the "Adrian College Invite" on Hope\'s schedule); MileSplit lists an Adrian Invitational here back to 2012. Adrian also hosted the 2017 MIAA Championships. No course map was found, so the layout is generated; flat terrain and a loop layout are assumed.',
    sources: [
      'https://gobrits.com/sports/mens-cross-country/schedule/2026',
      'https://gobrits.com/news/2026/9/26/mens-cross-country-brits-place-10th-in-bulldog-invitational.aspx',
      'https://athletics.hope.edu/sports/mens-cross-country/schedule/2026',
      'https://mi.milesplit.com/venues/26307/heritage-park',
      'https://runsignup.com/Race/MI/Adrian/HeritagePark12and50k'
    ]
  };

  // Alma hosted the 2022 MIAA Championships at Shepherd High School. No map found.
  COURSES['shepherd-high-school'] = {
    name: 'Shepherd High School',
    city: 'Shepherd',
    state: 'MI',
    type: 'flat',
    kind: 'loop',
    features: [
      'High school course in Shepherd, near Alma',
      'Also the site of Central Michigan\'s Jeff Drenth Memorial, Alma\'s usual season opener'
    ],
    confidence: 'medium',
    notes: 'Alma hosted the 2022 MIAA Championships here; Alma has no home meet on its 2025–2026 schedules (its old Scottie Classic at Pine River Country Club ended in 2018). No course map was found, so the layout is generated; flat terrain and a loop layout are assumed.',
    sources: [
      'https://olivetcomets.com/sports/mxc/2022-23/releases/20221029qks930',
      'https://athletics.hope.edu/news/2022/10/29/mens-cross-country-challenges-for-miaa-championship.aspx',
      'https://almascots.com/sports/mens-cross-country/schedule/2026',
      'https://mi.milesplit.com/venues/17918'
    ]
  };

  // Traced from Wartburg's Max course maps (one PDF with the 5K, 6K and 8K
  // routes; no arrows, so the order comes from the km and mile markers).
  COURSES['max-course'] = {
    name: 'Max Championship Cross Country Course',
    city: 'Waverly',
    state: 'IA',
    type: 'flat',
    kind: 'loop',
    features: [
      'On the northwest corner of Wartburg\'s campus, built to host championships',
      'A long start straight west, then a big rectangle out around the west fields and back along the north edge',
      'A tangle of hairpins in the middle: a dip, a hump and a long out-and-back finger',
      'The first lap goes clockwise round the outside; the second comes back the other way',
      'Finish straight along the south edge beside the railroad'
    ],
    confidence: 'high',
    notes: 'Wartburg\'s own course: home of the John Kurtt Invite and the Dan Huston / Steve Johnson Invitational (8K/6K), host of the 2010 NCAA Division III Championships and the NCAA Midwest Regional (2023, 2025). The maps show no arrows; running order comes from the km and mile markers, which fit the route to within a few percent. Terrain type is inferred from the map and the open prairie setting; no climb figure is published.',
    sources: [
      'https://go-knights.net/news/2025/11/14/womens-cross-country-cross-country-set-to-host-2025-midwest-regional-championships.aspx',
      'https://go-knights.net/news/2024/10/5/mens-cross-country-hammerand-sets-course-record-no-2-knights-win-dan-huston-invite.aspx',
      'https://go-knights.net/news/2025/8/30/mens-cross-country-cross-country-sweeps-john-kurtt-invite-to-start-2025-season.aspx',
      'https://go-knights.net/sports/2018/10/3/2018-ncaa-regionals.aspx',
      'https://go-knights.net/documents/2020/9/4/MaxCrossCountryCourseMaps.pdf'
    ],
    trace: {
      mapSource: 'https://go-knights.net/documents/2020/9/4/MaxCrossCountryCourseMaps.pdf',
      // Pixel coordinates on the 8K page's 2000×1545 render, north up. The
      // 6K page has the same base map and lines.
      legs: {
        start: { pts: [[1700, 1150], [1500, 1110], [1300, 1070], [1100, 1035], [980, 1018]] },
        // Shared diagonal between the start junction and the southwest corner.
        diag: { pts: [[980, 1018], [870, 995], [760, 965], [600, 900], [450, 840], [300, 775], [230, 735]] },
        // Up the west side, along the north edge (1K), the dip (1 mile) and
        // down the east side to the junction (2K).
        outer: {
          pts: [
            [230, 735], [222, 600], [220, 450], [222, 300], [225, 150], [235, 110], [270, 95], [400, 93],
            [550, 92], [700, 92], [800, 90], [870, 92], [905, 97], [920, 120], [928, 180], [925, 240],
            [910, 280], [905, 305], [930, 318], [1000, 320], [1100, 318], [1250, 315], [1290, 345],
            [1360, 365], [1430, 345], [1470, 320], [1550, 312], [1650, 315], [1720, 335], [1775, 370],
            [1800, 420], [1805, 500], [1805, 650], [1805, 800], [1805, 900], [1800, 940]
          ]
        },
        // The middle: the dip and hump, the inner lobe, east along the finger,
        // back west on the upper straight (3K, 2 miles) and down to the junction.
        inner: {
          pts: [
            [1800, 940], [1760, 950], [1720, 975], [1680, 1010], [1640, 1050], [1600, 1065], [1570, 1055],
            [1540, 1010], [1500, 940], [1460, 870], [1420, 820], [1360, 805], [1300, 820], [1265, 870],
            [1245, 925], [1200, 955], [1120, 985], [1040, 1000], [990, 995], [970, 960], [975, 900],
            [1010, 860], [1080, 820], [1160, 775], [1240, 725], [1400, 722], [1550, 722], [1700, 725],
            [1740, 705], [1750, 670], [1735, 630], [1700, 612], [1550, 612], [1400, 613], [1250, 613],
            [1150, 632], [1050, 665], [990, 700], [955, 760], [945, 850], [950, 950], [965, 1000], [980, 1018]
          ]
        },
        // Southeast along the railroad and up the east side to the junction.
        bottom: {
          pts: [
            [980, 1018], [1100, 1100], [1250, 1190], [1400, 1270], [1550, 1320], [1700, 1345], [1780, 1360],
            [1800, 1330], [1803, 1200], [1805, 1050], [1805, 960], [1800, 940]
          ]
        },
        finish: { pts: [[980, 1018], [1080, 1080], [1200, 1160], [1350, 1240], [1500, 1290], [1715, 1312]] }
      },
      races: {
        M: {
          label: 'Out round the big rectangle and the middle hairpins, back the other way, then the hairpins again',
          path: [
            { leg: 'start' }, { leg: 'diag' }, { leg: 'outer' }, { leg: 'inner' }, { leg: 'bottom' },
            { leg: 'outer', reverse: true }, { leg: 'diag', reverse: true }, { leg: 'bottom' }, { leg: 'inner' },
            { leg: 'finish' }
          ]
        },
        W: {
          label: 'Out round the big rectangle and the middle hairpins, then back the other way to the finish',
          path: [
            { leg: 'start' }, { leg: 'diag' }, { leg: 'outer' }, { leg: 'inner' }, { leg: 'bottom' },
            { leg: 'outer', reverse: true }, { leg: 'diag', reverse: true }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Big rectangle and middle hairpins',
      describe: 'A flat championship course: a big rectangle round the campus fields, run both ways, with hairpins through the middle'
    }
  };

  // Traced from Central's 2021 8K and 6K maps (same base map; the 8K adds a
  // shorter red loop before the finish).
  COURSES['central-college-course'] = {
    name: 'Central College Cross Country Course',
    city: 'Pella',
    state: 'IA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'On campus, one of the few on-campus courses in Iowa, opened in 2004',
      'A big lap: down to the south tip, up the wooded southwest edge, along the north field, then up and down a long wooded creek stem',
      'Men add a shorter third lap inside the first; both finish up the middle of the open field',
      'Woods, open field and a creek valley'
    ],
    confidence: 'high',
    notes: 'Home of the Central Dutch Invitational every September (8K/6K) and the 2023 American Rivers Conference Championships; also an NCAA Central Regional site in the past. Central says the course "traverses a wide variety of terrain"; rolling is inferred from that and the wooded creek valley. No climb figure is published.',
    sources: [
      'https://athletics.central.edu/facilities/cross-country-course/4',
      'https://duhawks.com/news/2023/9/2/womens-cross-country-harvey-runs-fourth-fastest-6k-time-in-school-history-as-duhawks-excel-at-central-dutch-invitational.aspx',
      'https://udspartans.com/sports/mens-cross-country/schedule/2023',
      'https://athletics.central.edu/documents/2021/9/14/XCMap6K2021.pdf'
    ],
    trace: {
      mapSource: 'https://athletics.central.edu/documents/2021/9/14/XCMap8K2021.pdf',
      // Taller than wide: turned to fill the frame.
      rotate: 90,
      // Pixel coordinates on the 8K map's 2000×1588 render, north up.
      legs: {
        start: {
          pts: [[318, 872], [450, 875], [600, 878], [670, 880], [720, 900], [750, 940], [770, 1000], [785, 1080], [800, 1150], [805, 1165]]
        },
        // The large loop from the junction above the south tip.
        loop: {
          closed: true,
          pts: [
            [805, 1165], [800, 1200], [790, 1260], [780, 1330], [775, 1400], [760, 1440], [740, 1470],
            [720, 1500], [690, 1515], [660, 1505], [640, 1480], [620, 1440], [585, 1395], [550, 1340],
            [500, 1300], [470, 1260], [445, 1210], [410, 1170], [370, 1120], [330, 1070], [290, 1020],
            [250, 975], [215, 935], [195, 895], [140, 870], [95, 850], [78, 800], [90, 770], [140, 765],
            [165, 780], [195, 815], [215, 840], [240, 820], [265, 790], [300, 778], [400, 772], [550, 775],
            [700, 782], [850, 787], [890, 780], [920, 750], [930, 700], [920, 640], [915, 560], [915, 480],
            [925, 400], [930, 330], [930, 250], [935, 190], [950, 155], [1060, 150], [1085, 175], [1085, 205],
            [1060, 225], [1010, 240], [990, 270], [985, 330], [990, 400], [1000, 470], [1020, 550],
            [1050, 630], [1090, 710], [1115, 780], [1125, 850], [1130, 950], [1130, 1050], [1125, 1080],
            [1060, 1090], [1000, 1100], [900, 1120], [840, 1130], [810, 1150]
          ]
        },
        // Men's third lap (red): inside the big lap, turning short of the top.
        short: {
          pts: [
            [805, 1165], [800, 1190], [785, 1260], [770, 1340], [745, 1440], [720, 1480], [690, 1500],
            [665, 1490], [640, 1460], [600, 1410], [560, 1360], [520, 1320], [490, 1290], [455, 1240],
            [425, 1195], [380, 1140], [330, 1080], [280, 1020], [240, 975], [215, 935], [210, 880],
            [225, 840], [260, 810], [300, 795], [350, 787], [450, 790], [600, 795], [750, 800], [800, 802],
            [870, 785], [915, 770], [935, 730], [935, 650], [930, 560], [935, 450], [940, 380], [950, 345],
            [975, 348], [985, 400], [1000, 460], [1020, 540], [1050, 620], [1080, 690], [1105, 760],
            [1118, 850], [1120, 950], [1122, 1075], [1100, 1085], [1000, 1098], [900, 1110], [800, 1118],
            [760, 1115], [725, 1105]
          ]
        },
        // Women turn off the bottom of the big lap.
        cut: { pts: [[865, 1127], [800, 1118], [760, 1112], [725, 1105]] },
        finish: {
          pts: [
            [725, 1105], [718, 1150], [715, 1250], [718, 1350], [715, 1395], [690, 1405], [650, 1385],
            [600, 1330], [550, 1260], [520, 1200], [500, 1120], [490, 1040], [482, 980], [480, 945]
          ]
        }
      },
      races: {
        M: {
          label: 'Two big laps and a shorter inside lap, then up the middle of the field',
          path: [{ leg: 'start' }, { leg: 'loop', laps: 2 }, { leg: 'short' }, { leg: 'finish' }]
        },
        W: {
          label: 'Two big laps, then up the middle of the field',
          path: [{ leg: 'start' }, { leg: 'loop' }, { leg: 'loop', to: [865, 1127] }, { leg: 'cut' }, { leg: 'finish' }]
        }
      },
      layoutLabel: 'About 2.7 km lap with a creek stem',
      describe: 'An on-campus course of woods and open field, with a long out-and-back up a wooded creek each lap'
    }
  };

  // Venue only: Luther's only maps are a 4-mile and a 5K (see notes).
  COURSES['luther-college-course'] = {
    name: 'Luther College Cross Country Course',
    city: 'Decorah',
    state: 'IA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'On lower campus: open fields, the Gateway Prairie and woods along the Upper Iowa River',
      'Out round the north fields and down past Lindeman Pond, then a prairie loop and the River Loop',
      'Back up the same corridor and round the pond the other way to the finish north of the soccer pitch',
      'Grass and dirt trails, flat fields with a few defining hills'
    ],
    confidence: 'medium',
    notes: 'Luther\'s own course, home of the All-American Invitational (53rd edition in 2026; college races are 5K). Luther publishes only 5K and 4-mile maps. The game\'s 8K follows the 4-mile route (big prairie loop) and the 6K the 5K route (small prairie loop), each stretched to length. That leaves the men\'s:women\'s path ratio 13% under 8:6: 3% from 4 mi vs 5K, and 10% because the 5K map\'s line, measured on its own aerial (track for scale), runs about 5.5 km. The 2- and 3-mile and 1600/3200/4800 m marks set the running order. Rolling is from a visiting team\'s course description; no climb figure is published. Venue only for now: Luther publishes only 5K and 4-mile maps, and the 5K map\'s line measures about 5.5 km, so no consistent 8K/6K trace can be made.',
    sources: [
      'https://luthernorse.com/facilities/?id=3',
      'https://luthernorse.com/All-AmericanInvitational',
      'https://luthernorse.com/news/2025/9/10/general-52nd-annual-luther-all-american-to-take-place-saturday-sept-13.aspx',
      'https://luthernorse.com/documents/2023/9/5/Luther_XC_5K_Course.pdf',
      'https://sites.google.com/isd271.org/jhscrosscountry/season-schedule/all-american-invitational'
    ]
  };

  // Loras's home course (Bob Schultz Invite, 2025 A-R-C Championships). No
  // course map found.
  COURSES['dubuque-soccer-complex'] = {
    name: 'Dubuque Soccer Complex',
    city: 'Dubuque',
    state: 'IA',
    type: 'flat',
    kind: 'loop',
    features: [
      'City soccer complex on John F. Kennedy Road, north of Dubuque',
      'Loras calls it a fast course'
    ],
    confidence: 'medium',
    notes: 'Loras\'s home course: the Bob Schultz Invite (2024–2026, 5K) and the 2025 American Rivers Conference Championships (8K/6K), and earlier Loras meets at 8K (2016, 2020). No course map or description was found, so the layout is generated; flat is inferred from the soccer-complex setting and Loras\'s "fast course", and the loop kind is assumed.',
    sources: [
      'https://duhawks.com/news/2025/8/29/mens-cross-country-bourne-breaks-school-record-leitzen-wins-debut-at-bob-schultz-invite.aspx',
      'https://cornellrams.com/news/2025/8/30/mens-cross-country-cornell-men-place-5th-at-opening-meet-in-dubuque.aspx',
      'https://rollrivers.com/news/2025/10/28/preview-2025-american-rivers-conference-cross-country-championships.aspx',
      'https://duhawks.com/news/2025/11/2/womens-cross-country-leitzen-secures-individual-title-while-duhawks-finish-third-at-a-r-c-cross-country-championships.aspx',
      'https://duhawks.com/news/2020/9/26/mens-cross-country-wins-home-triangular.aspx',
      'https://m.tfrrs.org/results/xc/27838/Loras_College_Bob_Schultz_Invite'
    ]
  };

  // Simpson's home course (Bill Buxton Invitational). No course map found.
  COURSES['pickard-park'] = {
    name: 'Pickard Park',
    city: 'Indianola',
    state: 'IA',
    type: 'hilly',
    kind: 'loop',
    features: [
      'City park on Highway 92 east of Indianola, shared with a disc golf course',
      'Start and finish in the park\'s central field, set up for spectators',
      'Simpson calls it hilly, and muddy after rain'
    ],
    confidence: 'medium',
    notes: 'Home of Simpson\'s Bill Buxton Invitational, the season opener (2022–2026; men 6K, women 4K–5K), and the 2022 American Rivers Conference Championships. No course map was found, so the layout is generated and the loop kind is assumed; hilly is from Simpson\'s 2014 report ("the hilly, muddy course").',
    sources: [
      'https://simpsonathletics.com/sports/wxc/2025-26/releases/20250826qa5npg',
      'https://simpsonathletics.com/sports/mxc/2026-27/schedule',
      'https://simpsonathletics.com/sports/mxc/2022-23/schedule',
      'https://simpsonathletics.com/sports/mxc/2014-15/releases/20140830umrygk',
      'https://simpsonathletics.com/sports/mxc/2016-17/releases/20160916io1xd0',
      'https://ia.milesplit.com/venues/8675'
    ]
  };

  // BVU's new home site, host of the 2026 A-R-C Championships. No course map.
  COURSES['bvu-lake-creek'] = {
    name: 'BVU Golf Course at Lake Creek',
    city: 'Storm Lake',
    state: 'IA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Buena Vista\'s own 18-hole golf course, about three miles west of Storm Lake on Highway 7',
      'Fairways of a golf course'
    ],
    confidence: 'medium',
    notes: 'Host of the 2026 American Rivers Conference Championships (8K/6K); BVU\'s 2025–2026 home races are a homecoming 5K in Storm Lake. As Lake Creek Country Club it also hosted the 2008 IIAC Championships; BVU\'s earlier home course was Sunrise Pointe Golf Course (2016 A-R-C host). No course map was found, so the layout is generated; rolling and the loop kind are assumed from the golf-course setting.',
    sources: [
      'https://bvuathletics.com/news/2026/10/30/mens-cross-country-preview-buena-vista-set-to-host-2026-a-r-c-cross-country-championships.aspx',
      'https://bvuathletics.com/sports/mens-cross-country/schedule/2026',
      'https://bvuathletics.com/news/2026/9/2/season-preview-cross-country-teams-continue-to-grow-competitively.aspx',
      'https://static.rollrivers.com/custompages/news/2008-09/Previews/xcountry.pdf'
    ]
  };

  // ---- ODAC ----

  // Traced from the men's 8K and women's 6K maps (Appendixes C and D, "Roanoke
  // College XC Course") in the 2025 NCAA DIII South Region participant
  // manual. Roanoke's 2026 invitational info describes the same loops.
  COURSES['green-hill-park'] = {
    name: 'Green Hill Park',
    city: 'Salem',
    state: 'VA',
    type: 'flat',
    kind: 'loop',
    features: [
      'A 2K loop and a 3K loop through the park\'s grass fields, almost all on grass',
      'Both loops climb the west side from the start, sweep round under the park road and out to an east field',
      'The 3K loop adds an S-shaped zigzag back through the middle fields',
      'Start and finish side by side in the southwest corner, with a few crossings of a short gravel road'
    ],
    confidence: 'high',
    notes: 'Roanoke\'s home course: the Roanoke XC Invitational / South Region Showdown (men 8K, women 6K; held there in 2019, 2021, 2022 and 2024–2026), the 2023 and 2024 ODAC Championships, and the 2025 NCAA DIII South Region Championships. Men run the 2K loop then the 3K loop twice; women run the 3K loop twice. Roanoke\'s practice home is Mowles Spring Park, but its meets are at Green Hill.',
    sources: [
      'https://roanokemaroons.com/documents/2026/7/4/Roanoke_XC_Invitational_2026.pdf',
      'https://roanokemaroons.com/sports/2023/9/14/2023-home-meet-information.aspx',
      'https://ncaaorg.s3.amazonaws.com/championships/sports/crosstrack/d3/crosscountry/2025-26D3XCC_RegionalParticipantManual_RegionVII-South.pdf',
      'https://odaconline.com/news/2024/10/30/103124-xc-champ-preview.aspx',
      'https://roanokemaroons.com/news/2024/10/19/womens-cross-country-maroons-place-8th-at-rc-invitational.aspx',
      'https://roanokemaroons.com/sports/2023/6/13/facilities-the-city-of-salems-mowles-spring-park-index.aspx'
    ],
    trace: {
      mapSource: 'https://ncaaorg.s3.amazonaws.com/championships/sports/crosstrack/d3/crosscountry/2025-26D3XCC_RegionalParticipantManual_RegionVII-South.pdf',
      // Pixel coordinates on the manual's page 17 (men's map) rendered at
      // 1545×1999. The women's map on page 16 shows the same loops.
      legs: {
        start: { pts: [[268, 1590], [267, 1420], [266, 1225]] },
        // Green 2K loop
        short: {
          closed: true,
          pts: [
            [266, 1225], [265, 1000], [265, 800], [265, 600], [272, 540], [300, 500], [360, 485],
            [460, 488], [560, 505], [640, 535], [710, 580], [760, 640], [795, 710], [812, 790],
            [815, 860], [818, 925], [860, 937], [1000, 955], [1180, 1010], [1370, 1072], [1390, 1100],
            [1388, 1160], [1365, 1180], [1100, 1180], [830, 1180], [525, 1182], [512, 1200],
            [512, 1335], [530, 1355], [780, 1360], [793, 1380], [793, 1560], [790, 1678], [770, 1690],
            [650, 1690], [540, 1625], [420, 1550], [318, 1450], [300, 1360], [280, 1280]
          ]
        },
        // Red 3K loop
        long: {
          closed: true,
          pts: [
            [285, 1225], [283, 1000], [283, 800], [284, 600], [292, 545], [320, 515], [390, 500],
            [500, 510], [600, 540], [680, 585], [740, 645], [780, 720], [797, 800], [803, 880],
            [810, 935], [850, 950], [1000, 968], [1180, 1025], [1365, 1083], [1378, 1110],
            [1375, 1150], [1355, 1165], [1100, 1165], [760, 1165], [732, 1145], [727, 1060],
            [724, 950], [720, 840], [705, 760], [670, 690], [610, 625], [530, 575], [440, 538],
            [370, 515], [350, 530], [345, 600], [345, 700], [345, 800], [355, 828], [385, 845],
            [680, 848], [693, 870], [695, 1030], [678, 1050], [350, 1052], [332, 1072], [330, 1200],
            [330, 1360], [350, 1380], [760, 1380], [775, 1400], [775, 1560], [772, 1675], [755, 1690],
            [650, 1690], [540, 1610], [420, 1525], [318, 1445], [300, 1340]
          ]
        },
        finish: { pts: [[650, 1690], [560, 1660], [480, 1630], [405, 1600]] }
      },
      races: {
        M: {
          label: 'The 2K loop, then the 3K loop twice',
          path: [{ leg: 'start' }, { leg: 'short' }, { leg: 'long', to: [650, 1690], laps: 1 }, { leg: 'finish' }]
        },
        W: {
          label: 'The 3K loop twice',
          path: [{ leg: 'start' }, { leg: 'long', to: [650, 1690], laps: 1 }, { leg: 'finish' }]
        }
      },
      layoutLabel: '2 km and 3 km grass loops',
      describe: 'A flat, fast park course on grass: men run a 2K loop then two laps of a 3K loop with an S-bend through the middle fields, women the 3K loop twice'
    }
  };

  // Traced from Lynchburg's 2026 Panorama Farms 8K and 6K maps (laps drawn
  // in white, red and orange, with kilometer marks).
  COURSES['panorama-farms'] = {
    name: 'Panorama Farms',
    city: 'Earlysville',
    state: 'VA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'University of Virginia\'s home course: nine miles of grass trails on a farm north of Charlottesville, mowed year-round',
      'A long start straight up the middle of the field into a tall northern hairpin',
      'A 2K lower loop down the west side and through a D-shaped hook by the finish',
      'The last lap runs the hairpin the other way and finishes on its own lane in the southeast corner'
    ],
    confidence: 'medium',
    notes: 'Lynchburg has no home course of its own; in 2026 it hosted both the NCAA DIII South Region Preview and the South Region Championships at Panorama Farms (men 8K, women 6K). No other Lynchburg home meet was found for 2022–2025. The maps are schematic, so distances are scaled from the drawn route.',
    sources: [
      'https://lynchburgsports.com/news/2026/8/27/cross-country-2026-home-meet-information-hub.aspx',
      'https://lynchburgsports.com/news/2026/7/15/lynchburg-cross-country-reveals-2026-schedule.aspx',
      'https://lynchburgsports.com/news/2025/7/23/cross-county-mens-and-womens-cross-country-announces-2025-slate.aspx',
      'https://virginiasports.com/panorama-farms',
      'https://clubrunning.org/races/race_info.php?race=1402'
    ],
    trace: {
      mapSource: 'https://dbukjj6eu5tsf.cloudfront.net/sidearm.sites/lynchburg.sidearmsports.com/images/2026/8/27/Panorama_XC_8K.png',
      // Pixel coordinates on the 1428×2000 8K map; the 6K map
      // (Panorama_XC_6K.png) has the same frame.
      rotate: 90,
      legs: {
        // Lap 1: up the middle, round the north hairpin clockwise, back
        // down the east side to the cross trail
        top: {
          pts: [
            [773, 1700], [773, 1500], [772, 1300], [770, 1100], [767, 900], [762, 830], [745, 760],
            [728, 690], [735, 600], [760, 500], [785, 420], [810, 330], [830, 230], [845, 180],
            [870, 155], [905, 150], [935, 165], [950, 200], [958, 260], [970, 320], [990, 380],
            [995, 450], [995, 550], [995, 650], [993, 740], [980, 785], [950, 805], [880, 815],
            [830, 830]
          ]
        },
        // The 2K lower loop (lap 2 of the 8K): west on the cross trail, down
        // the west side, east along the bottom and round the D-shaped hook
        lower: {
          closed: true,
          pts: [
            [950, 880], [935, 850], [880, 843], [790, 842], [700, 843], [640, 848], [612, 870],
            [605, 905], [620, 945], [655, 985], [667, 1040], [668, 1150], [668, 1300], [668, 1450],
            [662, 1550], [640, 1610], [590, 1645], [520, 1675], [485, 1710], [480, 1760], [505, 1790],
            [560, 1795], [700, 1795], [900, 1793], [1100, 1785], [1180, 1775], [1240, 1750],
            [1258, 1700], [1258, 1600], [1252, 1520], [1225, 1460], [1175, 1418], [1100, 1405],
            [1065, 1415], [1055, 1460], [1058, 1540], [1075, 1600], [1110, 1660], [1122, 1710],
            [1100, 1738], [1050, 1742], [990, 1720], [952, 1670], [930, 1610], [918, 1520],
            [915, 1400], [915, 1300], [918, 1150], [925, 1020], [940, 930]
          ]
        },
        // Last lap: the hairpin counterclockwise, the outer west trail, then
        // round the outside of the hook to the finish
        last: {
          pts: [
            [950, 880], [970, 820], [990, 750], [1000, 650], [1000, 550], [1000, 450], [990, 380],
            [970, 310], [965, 240], [950, 180], [925, 150], [890, 140], [850, 150], [825, 180],
            [810, 230], [800, 280], [770, 320], [700, 345], [620, 360], [540, 380], [500, 410],
            [490, 470], [500, 540], [530, 600], [570, 650], [585, 720], [585, 800], [588, 900],
            [600, 960], [630, 1010], [645, 1080], [645, 1200], [645, 1350], [642, 1500], [620, 1600],
            [560, 1640], [480, 1670], [420, 1700], [395, 1760], [410, 1810], [470, 1840], [580, 1830],
            [700, 1815], [820, 1812], [880, 1800], [905, 1760], [905, 1650], [905, 1500], [910, 1420],
            [940, 1385], [1050, 1380], [1150, 1385], [1230, 1410], [1270, 1450], [1290, 1520],
            [1290, 1600], [1288, 1700], [1288, 1760]
          ]
        }
      },
      races: {
        M: {
          label: 'The north hairpin and lower loop, a second lower loop, then the hairpin the other way to the finish',
          path: [{ leg: 'top' }, { leg: 'lower', from: [790, 842] }, { leg: 'lower' }, { leg: 'last' }]
        },
        W: {
          label: 'The north hairpin and lower loop, then the hairpin the other way to the finish',
          path: [{ leg: 'top' }, { leg: 'lower', from: [790, 842] }, { leg: 'last' }]
        }
      },
      layoutLabel: 'Farm trails: a north hairpin and a 2 km lower loop',
      describe: 'Rolling, mowed farm trails: up the middle into a long hairpin, round a lower loop with a hook by the finish, and back through the hairpin the other way'
    }
  };

  // Traced from CNU's Lee Hall Mansion 8K and 6K maps (miles drawn in five
  // colors), still posted on the CNU track & XC meet page in 2026.
  COURSES['lee-hall-mansion'] = {
    name: 'Lee Hall Mansion',
    city: 'Newport News',
    state: 'VA',
    type: 'flat',
    kind: 'loop',
    features: [
      'A course CNU built in the fields below Lee Hall Mansion with the Newport News parks department',
      'Bounded by I-64 on the west and the railroad along US 60 on the east',
      'A big triangle of grass trails with an inner trail through a copse in the middle',
      'Start chute in the middle of the field; the finish is on the north edge by the team camp'
    ],
    confidence: 'high',
    notes: 'Home of the CNU Invitational (men 8K, women 6K; 2021 and 2024–2026), the 2022 NCAA South Regional Preview, and the 2013 and 2017 NCAA South/Southeast and 2022 South Region Championships. Grass and dirt, mostly flat with a few gentle rises.',
    sources: [
      'https://tfxc.groups.cnu.edu/meet-info/college-xc-meets',
      'https://www.cnusports.com/news/2025/9/11/mens-cross-country-christopher-newport-cross-country-to-host-cnu-invitational-on-friday-at-lee-hall-mansion.aspx',
      'https://cnusports.com/news/2022/9/15/womens-cross-country-christopher-newport-cross-country-to-host-ncaa-south-regional-preview-on-friday-evening-at-lee-hall-mansion.aspx',
      'https://www.cnusports.com/news/2012/10/12/XC_1012122300.aspx',
      'https://www.cnusports.com/sports/2013/9/18/XC_0918131448.aspx',
      'https://ncaaorg.s3.amazonaws.com/championships/sports/crosstrack/d3/crosscountry/2022-23D3XCC_ParticipantManual_RegionVII_ChristopherNewport.pdf',
      'https://va.milesplit.com/venues/17051/lee-hall-mansion'
    ],
    trace: {
      mapSource: 'https://drive.google.com/file/d/0BzQqzDz3G55HNmZ5UWJSOUEza2c/view',
      // Pixel coordinates on the 8K map's 1999×1545 render. The 6K map
      // (Drive file 0BzQqzDz3G55HYkdrMTFKeGt5bVk) has the same frame.
      legs: {
        // Mile 1: start chute northwest, the inner diagonal, round the
        // southwest corner and north up the inner trail
        open: {
          pts: [
            [1290, 545], [1150, 490], [1000, 430], [850, 375], [690, 318], [660, 330], [560, 460],
            [450, 600], [340, 740], [210, 900], [230, 925], [320, 1000], [405, 1078], [500, 1085],
            [605, 1078], [640, 1020], [675, 955], [683, 880], [683, 810], [670, 760], [650, 705],
            [610, 660], [585, 620], [600, 595], [630, 585]
          ]
        },
        // Mile 2: east round the middle field and back along the south edge
        south: {
          pts: [
            [630, 585], [700, 590], [800, 590], [890, 590], [960, 640], [1020, 690], [1005, 760],
            [970, 825], [880, 900], [780, 985], [670, 1080], [560, 1095], [440, 1100], [330, 1020],
            [250, 960], [185, 910]
          ]
        },
        diag: { pts: [[185, 910], [300, 760], [420, 610], [490, 520], [545, 420], [610, 345], [660, 280]] },
        // Along the north edge, round the east tip and back down the railroad
        east: {
          pts: [
            [660, 280], [800, 330], [940, 390], [1060, 425], [1190, 450], [1300, 420], [1420, 385],
            [1490, 365], [1530, 420], [1572, 490], [1450, 560], [1330, 630], [1230, 690], [1150, 745]
          ]
        },
        back: { pts: [[1150, 745], [1060, 680], [980, 600], [925, 555], [800, 545], [700, 535], [640, 530]] },
        hook: { pts: [[640, 530], [600, 548], [570, 565], [530, 540], [495, 495], [515, 455], [545, 420]] },
        inner: {
          pts: [[640, 530], [625, 575], [615, 610], [650, 670], [700, 755], [722, 850], [715, 960], [680, 1030], [630, 1115]]
        },
        // Last mile: the south edge west, up the outer west trail and along
        // the north edge to the finish
        home: {
          pts: [
            [630, 1115], [540, 1130], [470, 1135], [390, 1160], [300, 1080], [200, 990], [130, 925],
            [250, 770], [380, 600], [500, 440], [600, 310], [650, 245], [800, 290], [920, 335],
            [1005, 360], [1150, 335], [1270, 315], [1380, 300]
          ]
        },
        // Women's mile 3: from the railroad straight back down the south edge
        cut: {
          pts: [
            [1150, 745], [1100, 738], [1050, 735], [1030, 770], [1010, 810], [990, 840], [880, 930],
            [780, 1015], [690, 1105], [600, 1120], [530, 1135], [460, 1128], [390, 1160]
          ]
        }
      },
      races: {
        M: {
          label: 'The middle loops, two laps of the outer circuit, then the inner trail and the north edge to the finish',
          path: [
            { leg: 'open' }, { leg: 'south' }, { leg: 'diag' }, { leg: 'east' }, { leg: 'back' }, { leg: 'hook' },
            { leg: 'diag', from: [545, 420] }, { leg: 'east' }, { leg: 'back' }, { leg: 'inner' }, { leg: 'home' }
          ]
        },
        W: {
          label: 'The middle loops, one lap of the outer circuit, then the south edge and the north edge to the finish',
          path: [
            { leg: 'open' }, { leg: 'south' }, { leg: 'diag' }, { leg: 'east' }, { leg: 'cut' },
            { leg: 'home', from: [390, 1160] }
          ]
        }
      },
      layoutLabel: 'Field circuit between I-64 and the railroad',
      describe: 'A flat grass-and-dirt course in the fields below Lee Hall Mansion, looping the middle field before laps of the big outer triangle'
    }
  };

  // Bridgewater's campus course. No course map was found.
  COURSES['bridgewater-college'] = {
    name: 'Bridgewater College Cross Country Course',
    city: 'Bridgewater',
    state: 'VA',
    type: 'flat',
    kind: 'loop',
    features: [
      'Loops on the campus intramural and practice fields at Dinkle Ave and College View Dr',
      'Flat and all grass, with loops of 1600, 1400, 800 and 600 m and a ~300 m start',
      'Hosted the ODAC Championships for the eighth time in 2025'
    ],
    confidence: 'medium',
    notes: 'Home of the Eagle Cross Country Challenge (2025 and 2026; men 6K, women 4K) and the 2025 ODAC Championships (men 8K, women 6K). The meet info promises maps with final instructions, but none is posted, so the layout is generated.',
    sources: [
      'https://bridgewatereagles.com/documents/2026/8/6/EaglesXCChallengeMeetInformation2026.pdf',
      'https://bridgewatereagles.com/sports/mens-cross-country/schedule/2026',
      'https://bridgewatereagles.com/documents/2025/8/29/Bridgewater_Men_s_Cross_Country_Eagles_Challenge.pdf',
      'https://odaconline.com/news/2025/10/28/102825-xc-champ-preview.aspx',
      'https://odaconline.com/news/2025/11/1/110125-xc-champs-recap.aspx'
    ]
  };

  // EMU's on-campus course (in use since 2019). No course map was found.
  COURSES['emu-campus'] = {
    name: 'EMU Cross Country Course',
    city: 'Harrisonburg',
    state: 'VA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Eastern Mennonite\'s on-campus course, in use since 2019',
      'Home of the season-opening Heritage XC Invitational, renamed the Roland & Darlene Landes Invitational in 2026'
    ],
    confidence: 'medium',
    notes: 'Venue of EMU\'s only home meet, the EMU Heritage XC Invitational (2023, 2025) / Roland & Darlene Landes Invitational (2026), run as a 5K. No course map or description was found, so the layout is generated; loop and rolling are assumed.',
    sources: [
      'https://emuroyals.com/news/2025/8/7/mens-cross-country-cross-country-announces-2025-meet-schedule.aspx',
      'https://emuroyals.com/news/2025/8/29/womens-cross-country-loker-legs-out-podium-finish-to-lead-royal-women-in-xc-home-opener.aspx',
      'https://emuroyals.com/news/2026/8/4/mens-cross-country-hepler-announces-2026-cross-country-meet-schedule.aspx',
      'https://emuroyals.com/news/2026/9/4/mens-cross-country-royal-men-defend-home-course-with-victory-at-roland-darlene-landes-invite.aspx',
      'https://emoryhenry.prestosports.com/sports/mxc/2023-24/releases/20230901unqq8e'
    ]
  };

  // Virginia Wesleyan's campus course. No course map was found.
  COURSES['vwu-campus'] = {
    name: 'Virginia Wesleyan Campus Course',
    city: 'Virginia Beach',
    state: 'VA',
    type: 'flat',
    kind: 'loop',
    features: [
      'A 2 km loop laid out on the grounds of the Virginia Beach campus',
      'Home of the Blue Marlin Invitational'
    ],
    confidence: 'medium',
    notes: 'Venue of VWU\'s Blue Marlin Invitational (2022, 2023) and the 2017 ODAC Championships, which the ODAC preview says ran on a 2 km loop on the campus grounds. No home meet found for 2024–2026 and no course map, so the layout is generated; flat is inferred from the coastal-plain campus.',
    sources: [
      'https://odac.prestosports.com/tournament/xc/2017meet/102717-xc-preview',
      'https://gocuhawks.com/news/2023/9/1/mens-cross-country-hawks-open-season-at-blue-marlin-invite.aspx',
      'https://va.milesplit.com/venues/28734/virginia-wesleyan-university'
    ]
  };

  // Traced from Plattsburgh's 2025 SUNYAC Championships 8K and 6K maps
  // (aerials with each kilometer in its own color).
  COURSES['rugar-woods'] = {
    name: 'Rugar Woods',
    city: 'Plattsburgh',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Campus woods between the Field House and the Saranac River',
      'A start straight across the track-side field, then up the east edge to a softball-field loop',
      'A long trail west through the woods to a lap of the baseball field',
      'Back past the tennis courts and round the Field House to a hairpin finish beside the start'
    ],
    confidence: 'high',
    notes: 'Home of Plattsburgh\'s Cardinal Classic (43rd in 2025) and the 2025 SUNYAC Preview. Hosted the SUNYAC Championships in 2005, 2015 and 2025. No source gives the terrain or climb; rolling is assumed from the wooded river-bluff setting.',
    sources: [
      'https://gocardinalsports.com/sports/2025/7/30/2025-sunyac-cross-country-championship.aspx',
      'https://gocardinalsports.com/facilities/?id=5',
      'https://gocardinalsports.com/news/2025/8/30/mens-cross-country-mens-cross-country-places-third-at-43rd-annual-cardinal-classic.aspx',
      'https://gocardinalsports.com/news/2025/9/13/mens-cross-country-two-top-ten-finishes-lead-mens-cross-country-to-third-place-finish.aspx',
      'https://gocardinalsports.com/images/2025/9/1/6K_Cross_Country_Course.png'
    ],
    trace: {
      mapSource: 'https://gocardinalsports.com/images/2025/9/1/8K_Cross_Country_Course.png',
      // Pixel coordinates on the 8K map's 1920×1080 image, north up. The 6K
      // map is the same aerial at the same size.
      legs: {
        start: { pts: [[1255, 990], [1500, 972], [1727, 952], [1733, 905]] },
        // Up the east edge, round the softball field and back west to the trail.
        east: {
          pts: [
            [1733, 905], [1737, 800], [1740, 600], [1740, 450], [1742, 368], [1835, 300], [1838, 170],
            [1830, 52], [1680, 62], [1525, 75], [1522, 105], [1440, 180], [1367, 262], [1300, 240],
            [1150, 193], [1030, 147]
          ]
        },
        // West along the north trail, a lap of the baseball field, then east through the woods.
        north: {
          pts: [
            [1030, 147], [870, 152], [700, 158], [500, 180], [280, 202], [220, 270], [140, 425],
            [215, 502], [400, 470], [520, 420], [565, 360], [585, 290], [630, 308], [820, 280]
          ]
        },
        descent: { pts: [[820, 280], [860, 315], [900, 352], [955, 407]] },
        // The men's last lap cuts down from the north trail instead.
        cut: { pts: [[1030, 150], [880, 175], [720, 198], [835, 268], [900, 352]] },
        // Past the tennis courts and round the Field House.
        south: {
          pts: [
            [955, 407], [1157, 428], [1247, 432], [1360, 330], [1402, 375], [1375, 400], [1270, 497],
            [1050, 525], [1048, 615], [995, 690], [1003, 795], [1165, 845], [1240, 920]
          ]
        },
        bottom: { pts: [[1240, 920], [1380, 932], [1530, 932], [1725, 907], [1733, 905]] },
        finish: { pts: [[1240, 920], [1430, 925], [1580, 920], [1675, 935], [1655, 952], [1480, 990], [1340, 1032]] }
      },
      races: {
        M: {
          label: 'Two big laps, then a third cut short through the woods, and the hairpin finish',
          path: [
            { leg: 'start' }, { leg: 'east' }, { leg: 'north' }, { leg: 'descent' }, { leg: 'south' }, { leg: 'bottom' },
            { leg: 'east' }, { leg: 'north' }, { leg: 'descent' }, { leg: 'south' }, { leg: 'bottom' },
            { leg: 'east' }, { leg: 'cut' }, { leg: 'descent', from: [900, 352] }, { leg: 'south' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two big laps, then the hairpin finish',
          path: [
            { leg: 'start' }, { leg: 'east' }, { leg: 'north' }, { leg: 'descent' }, { leg: 'south' }, { leg: 'bottom' },
            { leg: 'east' }, { leg: 'north' }, { leg: 'descent' }, { leg: 'south' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Big campus laps through the woods',
      describe: 'Laps of the campus woods: a softball-field loop, a long trail to the baseball field, then round the Field House'
    }
  };

  // Traced from Geneseo's 2026 Mike Woods Invitational 8K and 6K maps.
  COURSES['letchworth-highbanks'] = {
    name: 'Letchworth State Park (Highbanks)',
    city: 'Mount Morris',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Grass and packed trail in the Highbanks Recreation Area at the north end of the Genesee gorge',
      'Out along the gorge rim to a turnaround by the Mount Morris Dam, back beside the park road',
      'A lap of the west end, then the gorge rim again',
      'Finish swings round the pavilion field; a few road crossings and gradual hills'
    ],
    confidence: 'high',
    notes: 'Home of the Mike Woods Invitational (44th in 2026, 8K/6K, championship races). The 2026 course is new: most of it matches the course of the 2013 and 2015 NCAA Atlantic Regionals, altered for reduced mowing since COVID. Geneseo held the meet at the National Warplane Museum in some recent years. "Some gradual hills" per the meet information; no climb figure.',
    sources: [
      'https://geneseoknights.com/sports/2026/9/3/2026-mike-woods-invitational.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/geneseoknights.com/documents/2026/9/3/44th_ANNUAL_GENESEO_INVITATIONAL_-_Meet__Information__1_.pdf',
      'https://geneseoknights.com/sports/mens-cross-country/schedule/2026',
      'https://geneseoknights.com/images/2026/9/3/Women_s_6k_Letch_2026.png',
      'https://geneseoknights.com/news/2024/10/19/mens-cross-country-takes-first-at-43rd-mike-woods-invitational.aspx'
    ],
    trace: {
      mapSource: 'https://geneseoknights.com/images/2026/9/3/Men_s_8k_Letch_2026.png',
      // Pixel coordinates on the men's map's 1616×936 image, north up. The
      // women's map is a different crop; its turn-offs were moved onto this
      // image with an affine fit on four shared landmarks (under 5 px off).
      legs: {
        start: { pts: [[564, 652], [680, 622], [750, 580], [780, 545], [830, 532]] },
        rim: { pts: [[830, 532], [860, 520], [900, 505], [1000, 467], [1060, 450]] },
        // Out along the gorge rim to the dam end, back beside the park road.
        tip: {
          pts: [
            [1060, 450], [1075, 452], [1110, 435], [1170, 427], [1220, 447], [1325, 467], [1350, 485],
            [1400, 502], [1450, 525], [1497, 555], [1500, 522], [1400, 492], [1325, 462], [1280, 445],
            [1220, 415], [1150, 406], [1067, 422]
          ]
        },
        // Women's second pass climbs straight up to the road.
        cut: { pts: [[1060, 450], [1062, 437], [1067, 422]] },
        roadA: { pts: [[1067, 422], [1000, 430], [900, 440], [750, 447], [637, 446]] },
        roadB: { pts: [[637, 446], [600, 445], [500, 441], [400, 425], [330, 415]] },
        roadC: { pts: [[330, 415], [250, 411], [125, 419]] },
        // The west end, then back east along the gorge rim.
        west: {
          pts: [
            [125, 419], [68, 430], [65, 440], [88, 464], [130, 450], [173, 447], [210, 470], [250, 492],
            [300, 520], [345, 540], [360, 570], [390, 605], [425, 635], [470, 645], [485, 660], [505, 680],
            [540, 682], [565, 670]
          ]
        },
        join: { pts: [[565, 670], [600, 655], [700, 615], [780, 560], [830, 532]] },
        mfinish: {
          pts: [
            [330, 415], [325, 420], [322, 472], [370, 482], [380, 465], [400, 455], [430, 452], [500, 460],
            [600, 467], [650, 470]
          ]
        },
        wfinish: { pts: [[637, 446], [605, 452], [602, 466], [650, 470]] },
        chute: { pts: [[650, 470], [700, 467], [745, 475], [765, 500], [770, 530], [760, 560], [725, 580], [700, 595], [665, 609]] }
      },
      races: {
        M: {
          label: 'Twice out to the dam end along the gorge rim, with a lap of the west end between, then round the pavilion field',
          path: [
            { leg: 'start' }, { leg: 'rim' }, { leg: 'tip' }, { leg: 'roadA' }, { leg: 'roadB' }, { leg: 'roadC' },
            { leg: 'west' }, { leg: 'join' }, { leg: 'rim' }, { leg: 'tip' }, { leg: 'roadA' }, { leg: 'roadB' },
            { leg: 'mfinish' }, { leg: 'chute' }
          ]
        },
        W: {
          label: 'Out to the dam end, a lap of the west end, back along the rim and up to the road, then round the pavilion field',
          path: [
            { leg: 'start' }, { leg: 'rim' }, { leg: 'tip' }, { leg: 'roadA' }, { leg: 'roadB' }, { leg: 'roadC' },
            { leg: 'west' }, { leg: 'join' }, { leg: 'rim' }, { leg: 'cut' }, { leg: 'roadA' }, { leg: 'wfinish' },
            { leg: 'chute' }
          ]
        }
      },
      layoutLabel: 'Out and back along the gorge rim',
      describe: 'Grass and trail along the rim of the Genesee gorge, out to the dam end and back beside the park road'
    }
  };

  // Traced from Oneonta's Fortin Park 8K and 6K maps (dated 2010), posted
  // again for the 2026 SUNYAC Championships.
  COURSES['fortin-park'] = {
    name: 'Fortin Park',
    city: 'Oneonta',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'City park fields on the Susquehanna River, below the Oneonta airport hill',
      'A start diagonal across the big field to the river corner',
      'A northeast loop through the upper field, out and back along the river edge, with the course\'s one real climb',
      'A long diagonal past the parking, round the south boundary and back up the river side'
    ],
    confidence: 'high',
    notes: 'Home of the Oneonta Airfield Invitational (6K). Hosted the SUNYAC Championships in 2023 and 2026. The maps\' elevation profiles run 334–357 m, with the climbs in the northeast loop each lap; no climb per km is given.',
    sources: [
      'https://oneontaathletics.com/sports/2026/10/21/sunyac-outdoor-track-field-championship.aspx',
      'https://oneontaathletics.com/sports/mens-cross-country/schedule/2026',
      'https://oneontaathletics.com/images/2026/10/21/Screenshot_2026-10-21_at_12.12.39_PM.png'
    ],
    trace: {
      mapSource: 'https://oneontaathletics.com/images/2026/10/21/Screenshot_2026-10-21_at_12.12.51_PM.png',
      // Pixel coordinates on the 8K map's 1123×845 image, north up. The 6K
      // map is the same aerial at nearly the same size.
      legs: {
        start: { pts: [[573, 565], [400, 440], [250, 320], [92, 167]] },
        top: { pts: [[92, 167], [150, 110], [245, 80], [390, 51]] },
        // Through the upper field and back to the river edge.
        ne: {
          pts: [
            [390, 51], [480, 115], [540, 135], [600, 150], [650, 158], [710, 145], [780, 145], [830, 165],
            [845, 190], [838, 250], [770, 265], [765, 300], [965, 318], [968, 360], [965, 390], [850, 378],
            [760, 355], [650, 345], [600, 310], [530, 255], [480, 185], [478, 127], [390, 57]
          ]
        },
        topback: { pts: [[390, 57], [245, 88], [150, 118], [92, 167]] },
        diag: {
          pts: [
            [92, 167], [300, 277], [495, 380], [595, 425], [772, 525], [767, 560], [775, 580], [820, 605],
            [975, 675], [972, 700], [962, 757]
          ]
        },
        // Round the south boundary and back up the river side.
        bottom: {
          pts: [
            [962, 757], [950, 795], [900, 790], [867, 770], [775, 732], [645, 695], [615, 700], [597, 720],
            [562, 750], [550, 750], [480, 665], [427, 620], [422, 575], [390, 537], [300, 425], [215, 460],
            [165, 445], [100, 330], [25, 222], [60, 195], [92, 167]
          ]
        },
        mfinish: { pts: [[333, 62], [228, 192], [225, 212], [400, 305], [525, 372]] },
        wfinish: { pts: [[92, 167], [300, 268], [480, 352], [525, 372]] }
      },
      races: {
        M: {
          label: 'Two laps of the northeast loop and the big field loop, then down past the team camp to the finish',
          path: [
            { leg: 'start' }, { leg: 'top' }, { leg: 'ne' }, { leg: 'topback' }, { leg: 'diag' }, { leg: 'bottom' },
            { leg: 'top' }, { leg: 'ne' }, { leg: 'topback' }, { leg: 'diag' }, { leg: 'bottom' },
            { leg: 'top', to: [333, 62] }, { leg: 'mfinish' }
          ]
        },
        W: {
          label: 'The northeast loop, the big field loop, the northeast loop again, then down the field to the finish',
          path: [
            { leg: 'start' }, { leg: 'top' }, { leg: 'ne' }, { leg: 'topback' }, { leg: 'diag' }, { leg: 'bottom' },
            { leg: 'top' }, { leg: 'ne' }, { leg: 'topback' }, { leg: 'wfinish' }
          ]
        }
      },
      // The climbs in the profile fall in the northeast loop.
      hills: [{ x: 830, y: 260, r: 160, h: 1 }],
      layoutLabel: 'Two loops off the river corner',
      describe: 'Riverside park fields: a hilly loop through the upper field and a big loop round the lower one'
    }
  };

  // Traced from Fredonia's 2024 NCAA Niagara Regional map (the same map as
  // the 2018 SUNYAC one). It has km marks but no arrows.
  COURSES['fredonia-campus'] = {
    name: 'Fredonia Campus Course',
    city: 'Fredonia',
    state: 'NY',
    type: 'flat',
    kind: 'loop',
    features: [
      'Fields inside the campus ring road, beside the Forever Wild woods',
      'A 2K loop: along the north side of the ring road, down the east side and back up a long diagonal',
      'A small figure loop in the west field each lap, by the soccer fields',
      'Start and finish side by side at the south end, by Steele Hall'
    ],
    confidence: 'medium',
    notes: 'Home of the Kara Hall Memorial Invitational. Hosted the 2018 SUNYAC Championships and the NCAA Niagara Regional in 2024 and 2026 (men 8K as 4 laps, women 6K as 3). The map marks 1, 3, 5, 7K on the east side and 2, 4, 6K in the west field but has no arrows, so the clockwise running order is inferred from those marks. No source gives the terrain; flat is assumed from the open campus fields.',
    sources: [
      'https://fredoniabluedevils.com/sports/2024/5/24/2024-niagara-region-championships-cross-country.aspx',
      'https://fredoniabluedevils.com/sports/mens-cross-country/schedule/2026',
      'https://fredoniabluedevils.com/sports/2018/10/23/2018-sunyac-meet-webpage.aspx',
      'https://ncaaorg.s3.amazonaws.com/championships/sports/crosstrack/d3/crosscountry/2026-27D3XCC_RegionalFinalsHosts.pdf',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/fredoniabluedevils.com/images/2025/8/12/course_map__1_.jpg'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/fredoniabluedevils.com/images/2024/6/17/XC_Regional_MAp-2024.jpg',
      // Pixel coordinates on the map's 913×666 image, north up.
      legs: {
        start: { pts: [[462, 480], [420, 380], [376, 282], [333, 156], [336, 136]] },
        loop: {
          closed: true,
          pts: [
            // North side of the ring road, then down the east side (1K)
            [336, 136], [400, 131], [468, 128], [560, 142], [570, 155], [650, 195], [700, 215], [790, 200],
            [815, 205], [895, 215], [905, 240], [898, 330], [893, 420], [890, 525],
            // West along the south edge, then the long diagonal back north
            [840, 530], [700, 545], [690, 560], [600, 592], [580, 520], [520, 440], [480, 380], [440, 320],
            [420, 292],
            // The west-field figure (2K at its south side), then up to the corner
            [360, 285], [292, 280], [290, 300], [340, 355], [384, 404], [382, 425], [330, 428], [288, 428],
            [284, 400], [272, 272], [244, 224], [280, 200], [316, 180], [333, 156]
          ]
        },
        finish: { pts: [[384, 404], [395, 440], [410, 480], [416, 495]] }
      },
      races: {
        M: {
          label: 'Start straight, four laps of the 2K loop, finishing off the west-field figure',
          path: [{ leg: 'start' }, { leg: 'loop', to: [384, 404], laps: 3 }, { leg: 'finish' }]
        },
        W: {
          label: 'Start straight, three laps of the 2K loop, finishing off the west-field figure',
          path: [{ leg: 'start' }, { leg: 'loop', to: [384, 404], laps: 2 }, { leg: 'finish' }]
        }
      },
      layoutLabel: '2 km loop inside the ring road',
      describe: 'A flat 2K campus loop round the Forever Wild woods, with a small figure in the west field each lap'
    }
  };

  // Traced from New Paltz's 2019 SUNYAC Championships 8K and 6K maps.
  COURSES['hudson-valley-sportsdome'] = {
    name: 'Hudson Valley Sportsdome',
    city: 'Milton',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Fields, woods and orchard edges around an indoor sports dome',
      'A start straight east, then north up the east edge and back west past the bus parking',
      'A wooded loop in the northwest corner and a long out-and-back strip along the south edge',
      'A hook back past the start to finish in front of the dome'
    ],
    confidence: 'medium',
    notes: 'New Paltz hosted the 2019 SUNYAC Championships here, and its New Paltz Invitational in 2023 and 2024. No home meet in 2025–2026 (New Paltz races in the NJAC from 2026). The 2019 page also posted a simpler "Course B" map the day before the meet, likely a weather backup; this trace follows the main 8K/6K maps. No source rates the terrain; rolling is assumed.',
    sources: [
      'https://nphawks.com/sports/2019/10/17/2019-cross-country-sunyac-championships.aspx',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/nphawks.com/documents/2019/10/22/6K_SUNYAC_Championships.pdf',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/nphawks.com/documents/2019/11/1/Course_B_men_s_and_women_s.pdf',
      'https://nphawks.com/sports/cross-country/schedule/2024',
      'https://nphawks.com/sports/cross-country/schedule/2023'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/nphawks.com/documents/2019/10/22/8K_SUNYAC_Championships.pdf',
      // Pixel coordinates on the 8K map's 2000×1545 render, north up. The 6K
      // map renders the same aerial in the same place.
      legs: {
        start: { pts: [[470, 882], [610, 885], [800, 893], [1000, 902], [1100, 905]] },
        // North up the east edge and back west past the bus parking.
        east: {
          pts: [
            [1100, 905], [1130, 820], [1150, 740], [1175, 650], [1190, 600], [1205, 480], [1215, 435],
            [1195, 420], [1160, 425], [1120, 445], [980, 455], [800, 470], [700, 490], [600, 500], [455, 515]
          ]
        },
        // Men's first loop skips the woods.
        shortcut: { pts: [[455, 515], [420, 545], [385, 585], [370, 605]] },
        woods: {
          pts: [
            [455, 515], [450, 450], [465, 435], [525, 420], [560, 380], [575, 330], [565, 310], [450, 308],
            [300, 305], [110, 315], [75, 340], [80, 420], [100, 480], [160, 472], [220, 500], [300, 505],
            [400, 515], [405, 530], [385, 575], [370, 605]
          ]
        },
        west: { pts: [[370, 605], [345, 660], [338, 720], [340, 790], [350, 865], [375, 897]] },
        jog: { pts: [[375, 897], [400, 893], [412, 870]] },
        // Out along the south edge to the east tip and back on the inner line.
        south: {
          pts: [
            [375, 897], [380, 950], [400, 1020], [460, 1075], [510, 1095], [650, 1090], [800, 1082],
            [960, 1075], [1100, 1090], [1300, 1120], [1500, 1140], [1650, 1160], [1760, 1150], [1870, 1070],
            [1910, 1030], [1700, 1025], [1420, 1025], [1105, 1018], [950, 1010], [700, 1000], [600, 1022],
            [500, 1040], [445, 1010], [415, 940], [412, 900]
          ]
        },
        // Women's first loop turns up the east edge from the inner line.
        eastUp: { pts: [[1105, 1018], [1103, 960], [1100, 905]] },
        hook: { pts: [[412, 900], [412, 840], [430, 805], [500, 800], [560, 825], [597, 867], [610, 885]] },
        finish: { pts: [[412, 900], [412, 840], [418, 800], [500, 792], [600, 790], [740, 790]] }
      },
      races: {
        M: {
          label: 'A short first loop, then two full loops with the woods and the south strip, and the finish in front of the dome',
          path: [
            { leg: 'start' }, { leg: 'east' }, { leg: 'shortcut' }, { leg: 'west' }, { leg: 'jog' },
            { leg: 'hook', from: [412, 870] }, { leg: 'start', from: [610, 885] },
            { leg: 'east' }, { leg: 'woods' }, { leg: 'west' }, { leg: 'south' }, { leg: 'hook' }, { leg: 'start', from: [610, 885] },
            { leg: 'east' }, { leg: 'woods' }, { leg: 'west' }, { leg: 'south' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two full loops with the woods and the south strip, then the finish in front of the dome',
          path: [
            { leg: 'start', from: [520, 884] }, { leg: 'east' }, { leg: 'woods' }, { leg: 'west' },
            { leg: 'south', to: [1105, 1018] }, { leg: 'eastUp' },
            { leg: 'east' }, { leg: 'woods' }, { leg: 'west' }, { leg: 'south' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Loops round the sports dome',
      describe: 'Field and woods loops round an indoor sports dome, with a long strip along the south edge'
    }
  };

  COURSES['fallbrook'] = {
    name: 'Fallbrook Recreation Center',
    city: 'Oswego',
    state: 'NY',
    type: 'rolling',
    kind: 'loop',
    features: [
      'SUNY Oswego\'s own wooded property off campus, rebuilt as a cross country course in 2022',
      'A mix of hills and flat fields, laid out to SUNYAC championship standards'
    ],
    confidence: 'medium',
    notes: 'Home of the Oswego Invitational (2022–2026; 5K for the 2022 opener). Hosted the SUNYAC Championships in 2022 and 2024 (men 8K, women 6K). The course was rebuilt for 2022 with "hills and flatlands"; the earlier home course in the Hidden Fields was flat. No course map was found (the SUNYAC release pages that linked one are behind a bot check), so the layout is generated and the loop is assumed.',
    sources: [
      'https://ww1.oswego.edu/news/story/teamwork-transforms-fallbrook-host-sunyac-cross-country-championships',
      'https://oswegolakers.com/news/2024/11/2/mens-cross-country-lakers-hosted-the-sunyac-cross-country-championships-at-fallbrook-recreation-center.aspx',
      'https://oswegolakers.com/sports/mens-cross-country/schedule/2026',
      'https://www.cortlandreddragons.com/news/2022/9/10/cross-country-teams-begin-season-at-oswego-invite-men-claim-team-crown.aspx'
    ]
  };

  COURSES['sweden-town-park'] = {
    name: 'Sweden Town Park',
    city: 'Brockport',
    state: 'NY',
    type: 'flat',
    kind: 'loop',
    features: [
      'Town park outside Brockport with woods and a large pond',
      'Home of the Tom Balon Alumni Classic, a 5K season opener'
    ],
    confidence: 'medium',
    notes: 'Home of Brockport\'s Tom Balon Alumni Classic (2023–2026, 5K). No course map or description was found, so the layout is generated; flat terrain and a loop are assumed. Brockport now races in the Empire 8.',
    sources: [
      'https://gobrockport.com/news/2026/9/3/mens-cross-country-cross-country-hosts-tom-balon-alumni-classic-to-open-2026-slate.aspx',
      'https://gobrockport.com/news/2025/9/5/womens-cross-country-cross-country-opens-2025-season-with-tom-balon-alumni-classic.aspx',
      'https://gobrockport.com/sports/mens-cross-country/schedule/2026',
      'https://bvmsports.com/2026/09/05/redhawks-open-season-at-suny-brockport/'
    ]
  };

  // Traced from Berry's 8K and 6K maps for the 2023 NCAA South Regional
  // (one campus base map, the route drawn a mile at a time in colors).
  COURSES['berry-college'] = {
    name: 'Berry College Main Campus',
    city: 'Mount Berry',
    state: 'GA',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Grass fields on the main campus, starting in the field by the Ford Buildings',
      'North up the Clara Bowl, then a big loop of the open field west of Rollins Road, run three times by the men and twice by the women',
      'Each pass of the field comes back east along the Barnwell Way houses and down into the south field',
      'Laps of the south field along Deerfield Drive and Bertrand Way; the men add an out-and-back up Rollins Road and the widest field loop before the finish'
    ],
    confidence: 'high',
    notes: 'Berry\'s home course: it hosts its own invitational there (8K/6K; the 2026 meet was Oct 17) and hosted the 2023 NCAA DIII South Regional. The coach calls it "rolling grass fields," neither flat nor hilly; no climb figure is published. Running order follows the maps\' mile colors and markers.',
    sources: [
      'https://www.berryvikings.com/sports/2020/6/8/home-meet-information',
      'https://berryvikings.com/sports/2023/10/31/ncaa-xc-south-regional-championship-page.aspx',
      'https://tfrrs.org/results/xc/17563/Berry_Cross_Country_Invitational',
      'https://www.pressreader.com/usa/rome-news-tribune/20140830/281831461914562'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/berryvikings.com/documents/2023/10/31/Cross_Country_8K_and_6K_course_maps__2_.pdf',
      // Pixel coordinates on the men's map's (page 1) 1545×2000 render,
      // north up. The women's map (page 2) shares the same base.
      rotate: -90,
      legs: {
        // Mile 1 (blue): north up the Clara Bowl, the inner field loop,
        // then east along the Barnwell Way houses.
        start: {
          pts: [
            [1010, 1565], [1010, 1490], [1005, 1425], [990, 1350], [970, 1250], [955, 1160], [945, 1110],
            [930, 1065], [905, 1035], [870, 1005], [830, 980], [770, 952], [700, 920], [650, 875],
            [600, 820], [540, 750], [500, 722], [450, 725], [410, 735], [340, 780], [285, 815],
            [245, 840], [208, 880], [220, 915], [245, 935], [290, 960], [340, 980], [380, 1000],
            [420, 1020], [450, 1037], [500, 1042], [550, 1047], [590, 1047]
          ]
        },
        // Mile 2 (white): down the west side of the south field, round it,
        // and back up Bertrand Way to the Viking Way junction.
        white: {
          pts: [
            [590, 1047], [650, 1047], [730, 1055], [800, 1040], [815, 1047], [840, 1060], [850, 1080],
            [865, 1135], [868, 1190], [855, 1240], [835, 1290], [815, 1350], [800, 1400], [798, 1475],
            [798, 1550], [798, 1625], [810, 1650], [860, 1662], [950, 1667], [1050, 1670], [1110, 1665],
            [1112, 1625], [1115, 1500], [1118, 1350], [1120, 1240], [1110, 1180], [1090, 1165],
            [1040, 1140], [990, 1100], [945, 1060], [915, 1025], [880, 995], [845, 965], [820, 940]
          ]
        },
        // Mile 3 (orange): the middle field loop, then down Barnwell Way.
        orange: {
          pts: [
            [820, 940], [775, 915], [715, 875], [680, 845], [630, 790], [590, 750], [555, 715],
            [515, 682], [460, 672], [410, 680], [375, 700], [320, 730], [265, 765], [230, 780],
            [200, 810], [175, 850], [170, 885], [200, 925], [235, 950], [285, 975], [335, 1000],
            [380, 1025], [400, 1040], [430, 1060], [460, 1080], [500, 1087], [600, 1092], [675, 1097],
            [750, 1092], [800, 1095], [820, 1110], [825, 1150], [822, 1200], [810, 1270], [797, 1350],
            [790, 1400], [785, 1440]
          ]
        },
        // Both races after mile 3: round the outside of the south field and
        // up its east side.
        south: {
          pts: [
            [785, 1440], [785, 1550], [785, 1640], [800, 1660], [900, 1677], [1000, 1682], [1100, 1682],
            [1125, 1670], [1130, 1575], [1135, 1450], [1137, 1325], [1137, 1250], [1135, 1200], [1120, 1165]
          ]
        },
        // Men: up Bertrand Way and Rollins Road (mile 4), the widest field
        // loop, back east past the houses and south to the finish chute.
        northM: {
          pts: [
            [1120, 1165], [1090, 1145], [1045, 1110], [1000, 1070], [960, 1010], [915, 965], [870, 940],
            [855, 910], [852, 845], [850, 770], [847, 695], [845, 620], [835, 580], [820, 550],
            [800, 525], [750, 495], [695, 460], [660, 485], [625, 530], [585, 580], [555, 610],
            [535, 620], [485, 640], [425, 655], [365, 665], [315, 692], [260, 725], [215, 755],
            [175, 790], [145, 830], [132, 870], [135, 910], [180, 945], [255, 975], [305, 1010],
            [365, 1032], [400, 1045], [450, 1055], [500, 1065], [600, 1070], [700, 1070], [805, 1070],
            [835, 1090], [847, 1115], [852, 1180], [855, 1250], [855, 1340], [855, 1390]
          ]
        },
        // Women: a hairpin at the top of the east side, then back down
        // Memorial Drive to the finish chute.
        finishW: {
          pts: [
            [1120, 1165], [1100, 1160], [1070, 1140], [1065, 1160], [1055, 1195], [1040, 1225],
            [1020, 1270], [1005, 1290], [980, 1320], [960, 1345], [935, 1357], [900, 1372], [865, 1380],
            [855, 1390]
          ]
        },
        finish: { pts: [[855, 1390], [855, 1460], [855, 1530]] }
      },
      races: {
        M: {
          label: 'Three loops of the west field and two of the south field, with a run up Rollins Road',
          path: [
            { leg: 'start' }, { leg: 'white' }, { leg: 'orange' }, { leg: 'south' },
            { leg: 'northM' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Two loops of the west field and two of the south field, finishing down Memorial Drive',
          path: [
            { leg: 'start' }, { leg: 'white' }, { leg: 'orange' }, { leg: 'south' },
            { leg: 'finishW' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Campus field loops, a mile at a time',
      describe: 'Rolling campus grass: loops of a big west field and the south field, starting and finishing side by side'
    }
  };

  // Traced from the 8K and 6K maps of E.P. Tom Sawyer State Park (NCAA DI
  // Pre-Nationals era, 2016 base aerial), as kept on MIT's XC map page.
  COURSES['tom-sawyer-park'] = {
    name: 'E.P. "Tom" Sawyer State Park',
    city: 'Louisville',
    state: 'KY',
    type: 'flat',
    kind: 'loop',
    features: [
      'Open park fields and ballfields on Louisville\'s east side, a regular big-meet venue',
      'A long start diagonal to a junction, then two laps of a west field loop',
      'Each west lap adds a loop to the south through the woods edge: a big one first, a short one second',
      'East past the tennis courts to a long field loop by Frey\'s Hill Road, finishing back west by the gym; the men add an inner east loop'
    ],
    confidence: 'medium',
    notes: 'Centre hosted the 2023 SAA Championships here (Oct 28, 2023; men 8K, women 6K). Centre\'s own course in Danville (by Admiral Stadium, off Old Stanford Road) has no map, and the last meet found there is the 2015 Centre Invitational, and Centre had no home meet in 2022 or 2024–2026. The route is from the park\'s 8K/6K maps from the NCAA DI Pre-Nationals era (2016 aerial); the SAA meet\'s exact route is unpublished. Flat terrain is read from the open fields; no climb figure is published.',
    sources: [
      'https://saa-sports.com/news/2023/10/28/womens-cross-country-centre-and-owens-roll-to-saa-womens-xc-title.aspx',
      'https://centrecolonels.com/news/2023/10/28/mens-cross-country-centre-men-finish-second-at-saa-cross-country-championships.aspx',
      'https://www.tfrrs.org/results/xc/23136',
      'https://centrecolonels.com/sports/2018/7/24/information-directions-directions',
      'https://centrecolonels.com/sports/mens-cross-country/schedule/2025',
      'https://mtfxc.mit.edu/xc/Maps/pre-natsWomens-6K-Course.pdf'
    ],
    trace: {
      mapSource: 'https://mtfxc.mit.edu/xc/Maps/pre-natsMen-8K-Course.pdf',
      // Pixel coordinates on the men's map's 2000×1545 render, north up.
      // The women's map runs the same first two sections and the men's
      // third section.
      legs: {
        start: { pts: [[1000, 1180], [900, 1075], [800, 970], [730, 912], [700, 880]] },
        // West field loop, run twice: up past the gym, round the top, down
        // the west edge and east to the hook.
        west: {
          pts: [
            [700, 880], [650, 830], [610, 780], [590, 740], [580, 700], [575, 550], [570, 425],
            [545, 390], [500, 320], [465, 282], [375, 282], [240, 285], [218, 315], [220, 400],
            [230, 550], [237, 675], [242, 775], [265, 860], [300, 920], [390, 885], [480, 848],
            [505, 825], [520, 815], [540, 825], [550, 860]
          ]
        },
        // First lap: the big south loop back to the junction.
        southBig: {
          pts: [
            [550, 860], [550, 875], [575, 960], [610, 1045], [660, 1100], [700, 1130], [730, 1175],
            [760, 1250], [800, 1290], [850, 1295], [885, 1265], [892, 1225], [885, 1185], [860, 1140],
            [820, 1080], [770, 1010], [730, 940], [700, 880]
          ]
        },
        // Second lap: the short south loop, then off east.
        southSmall: {
          pts: [
            [550, 860], [555, 890], [590, 980], [620, 1050], [670, 1110], [725, 1135], [800, 1090],
            [810, 1070], [775, 1000], [740, 940], [730, 930]
          ]
        },
        // East past the tennis courts, the big east field loop, up to the
        // northeast corner.
        east: {
          pts: [
            [730, 930], [735, 900], [750, 890], [850, 855], [975, 805], [1175, 725], [1365, 680],
            [1382, 645], [1385, 605], [1410, 585], [1450, 587], [1500, 625], [1550, 685], [1610, 750],
            [1635, 800], [1660, 875], [1685, 925], [1735, 962], [1795, 955], [1835, 940], [1855, 905],
            [1840, 840], [1820, 775], [1785, 625], [1755, 535], [1705, 415], [1695, 375], [1660, 350]
          ]
        },
        // Back west along Frey's Hill Road to the finish by the gym.
        back: {
          pts: [
            [1660, 350], [1615, 347], [1550, 380], [1450, 430], [1325, 515], [1300, 527], [1190, 532],
            [1145, 550], [1115, 590], [1090, 610], [975, 640], [900, 660], [820, 675]
          ]
        },
        // Men only: through the finish, round the west hook and the inner
        // east loop to the northeast corner.
        inner: {
          pts: [
            [820, 675], [725, 680], [650, 690], [625, 725], [625, 775], [640, 820], [680, 860],
            [730, 880], [850, 835], [1000, 785], [1175, 715], [1360, 668], [1372, 640], [1378, 600],
            [1405, 578], [1440, 573], [1475, 585], [1525, 635], [1575, 695], [1600, 705], [1635, 690],
            [1745, 615], [1752, 595], [1740, 535], [1690, 380], [1660, 350]
          ]
        }
      },
      races: {
        M: {
          label: 'Two laps of the west loop, the big east loop, then through the finish for the inner east loop',
          path: [
            { leg: 'start' }, { leg: 'west' }, { leg: 'southBig' }, { leg: 'west' }, { leg: 'southSmall' },
            { leg: 'east' }, { leg: 'back' }, { leg: 'inner' }, { leg: 'back' }
          ]
        },
        W: {
          label: 'Two laps of the west loop, then the big east loop to the finish',
          path: [
            { leg: 'start' }, { leg: 'west' }, { leg: 'southBig' }, { leg: 'west' }, { leg: 'southSmall' },
            { leg: 'east' }, { leg: 'back' }
          ]
        }
      },
      layoutLabel: 'West loops, then the east fields',
      describe: 'A flat park course: two laps of a west field loop, then long loops of the east fields to a finish by the gym'
    }
  };

  // Rhodes's Shelby Farms course. Its only course maps are from 2010, and
  // Rhodes changed both routes in 2024, so the layout is generated.
  COURSES['shelby-farms'] = {
    name: 'Shelby Farms Park',
    city: 'Memphis',
    state: 'TN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'A huge city park; the course is in its north end along Mullins Station Road, entered off Farm Road',
      'Wide grass paths over rolling ground',
      'Also the Tennessee high school state meet venue'
    ],
    confidence: 'medium',
    notes: 'Home of the Rhodes Invitational every September (men 8K, women 6K) and the 2024 SAA Championships, which Rhodes hosted. Rhodes changed both routes in 2024 (the women\'s gained hills), and the only course maps are from the 2010 NCAA regional Rhodes hosted (a mile-by-mile 8K along Mullins Station Road), so no route is traced. Loops are from those 2010 maps; "rolling terrain and wide paths" is from Mississippi College\'s 2025 preview.',
    sources: [
      'https://rhodeslynx.com/sports/2007/7/29/cross_Rhodes_Invitational.aspx',
      'https://rhodeslynx.com/news/2024/9/21/womens-cross-country-home-opener-for-rhodes-cross-country.aspx',
      'https://www.gochoctaws.com/news/2025/9/18/mens-cross-country-mc-cross-country-ready-for-midseason-test-at-rhodes-invitational.aspx',
      'https://berryvikings.com/news/2024/11/2/mens-cross-country-claims-fourth-consecutive-saa-title.aspx',
      'https://rhodeslynx.com/sports/2010/8/18/MXC_0818104747.aspx',
      'https://tssaa.org/cross-country-state-championship-information',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/rhodeslynx.com/documents/2017/9/15/Rhodes_Cross_Country_Site_Map_Parking.pdf'
    ]
  };

  // Sewanee's new course through the Domain (2024). No map published.
  COURSES['sewanee-domain'] = {
    name: 'Sewanee Domain Cross Country Course',
    city: 'Sewanee',
    state: 'TN',
    type: 'rolling',
    kind: 'loop',
    features: [
      'Built in 2024 beyond the Sewanee Equestrian Center, on the Cumberland Plateau campus',
      'A 2,000-yard loop on fire trails, Breakfield Road and the equestrian fields, run three to five times',
      'Mostly flat, with a few hills late in the loop'
    ],
    confidence: 'medium',
    notes: 'Opened for the Mountain Goat Invitational (Oct 5, 2024; Sewanee\'s first home meet since 2021) and home of the Mountain Goat Invitational since; Sewanee also hosted the 2026 SAA Championships on campus (Oct 31, 2026; men 8K). Sewanee raced on its golf course until 2022, then was asked to stop. The course has no official name or published map, so the layout is generated; the loop and terrain come from The Sewanee Purple\'s 2024 article.',
    sources: [
      'https://thesewaneepurple.org/2024/09/27/running-the-mountain-sewanees-new-cross-country-course/',
      'https://sewaneetigers.com/news/2024/8/23/mens-cross-country-season-preview.aspx',
      'https://sewaneetigers.com/news/2026/10/3/mens-cross-country-collins-myers-lead-tigers-to-fourth-place-finish-at-mountain-goat-invitational.aspx',
      'https://sewaneetigers.com/news/2026/10/31/mens-cross-country-collins-and-myers-tabbed-all-conference-tigers-place-fifth-at-saa-championships.aspx',
      'https://sewaneetigers.com/news/2026/8/19/mens-cross-country-picked-fifth-in-saa-preseason-poll.aspx'
    ]
  };

  // Trinity's only home venue in recent years. No course map.
  COURSES['olmos-basin-park'] = {
    name: 'Olmos Basin Park',
    city: 'San Antonio',
    state: 'TX',
    type: 'flat',
    kind: 'loop',
    features: [
      'City park in the Olmos Creek flood basin, a few minutes north of campus',
      'Laid out as laps (the 2012 women\'s 4K was three laps)'
    ],
    confidence: 'medium',
    notes: 'Trinity hosted the Alamo City Opener here (first held 2012; men 6K, women 4K) and its only recent home meet, the Trinity/TLU dual of Sept. 22, 2023 (5K). No home meet in 2024–2026. No course map, so the layout is generated; flat terrain is inferred from the flood-basin setting.',
    sources: [
      'https://trinitytigers.com/news/2012/8/31/8_31_2012_7542.aspx',
      'https://trinitytigers.com/news/2023/9/22/TUXCVTLU2023.aspx',
      'https://trinitytigers.com/sports/mens-cross-country/schedule/2023',
      'https://trinitytigers.com/sports/mens-cross-country/schedule/2026'
    ]
  };

  // Traced from Rowan's DREAM Park college 8K and 6K maps (2019), which
  // Rowan still linked for the 2023 and 2025 NCAA Metro Regionals. Each map
  // is one aerial with the route drawn a mile at a time in its own color.
  COURSES['dream-park'] = {
    name: 'DREAM Park',
    city: 'Logan Township',
    state: 'NJ',
    type: 'flat',
    kind: 'loop',
    features: [
      'A park on the bank of Raccoon Creek, where Rowan developed its own cross country course',
      'Starts and finishes on a big open field by the parking',
      'Out across a levee into two meadow fields by the creek marsh, with an out-and-back loop of the far west field',
      'The 8K runs the meadows a second time in reverse; both races wind back and forth across the start field before the finish'
    ],
    confidence: 'high',
    notes: 'Home of Rowan\'s Border Battle, its only home meet (2016–2026). Rowan hosted the 2021, 2023 and 2025 NCAA DIII Metro Regionals here. No climb figure is published; flat is inferred from the creekside meadow setting. Running order comes from the maps\' mile colors and arrows; mile marks agree with the traced lengths.',
    sources: [
      'https://today.rowan.edu/events/2024/10/xc1019.html',
      'https://www.rowanathletics.com/news/2021/10/16/-33-mens-cross-country-excels-at-border-battle.aspx',
      'https://rowanathletics.com/news/2021/8/2/womens-cross-country-makes-return-to-course-in-september-to-defend-njac-title-won-in-2019.aspx',
      'https://rowanathletics.com/news/2021/8/30/mens-cross-country-rowan-selected-to-host-2021-ncaa-mens-and-womens-cross-country-metro-regional-championship-on-november-13.aspx',
      'https://www.rowanathletics.com/sports/2023/9/28/2023-ncaa-cross-country-metro-regional.aspx',
      'https://www.rowanathletics.com/sports/2025/9/23/2025-ncaa-cross-country-metro-regional.aspx',
      'https://www.rowanathletics.com/sports/mens-cross-country/schedule/2026',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/rowanathletics.com/documents/2019/9/4/College_Women_6k_new.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/rowanathletics.com/documents/2019/10/14/College_Men_8k_new.pdf',
      // Pixel coordinates on the 8K map's 2000×1545 render, north up. The 6K
      // map is the same aerial shifted 4 px right; its points were moved onto
      // the 8K's frame.
      legs: {
        start: { pts: [[1368, 945], [1280, 965], [1190, 990], [1100, 1003], [1000, 1015], [920, 990], [845, 965], [810, 910], [772, 848]] },
        // Up the diagonal into the east meadow
        diagNE: { pts: [[772, 848], [810, 780], [850, 705], [910, 600], [968, 500], [985, 497]] },
        // Down the east meadow's creek side to the levee
        east: { pts: [[985, 497], [1010, 510], [1070, 557], [1135, 607], [1110, 648], [1085, 690], [1115, 735], [1080, 767]] },
        levee: { pts: [[1080, 767], [1030, 785], [950, 800], [880, 815], [815, 830], [772, 848]] },
        // North up the hedgerow between the meadows
        northArm: { pts: [[772, 848], [795, 770], [815, 700], [785, 648], [755, 597], [705, 530], [655, 462], [610, 452]] },
        westLoop: {
          pts: [
            [610, 452], [590, 505], [560, 570], [505, 640], [450, 705], [410, 735], [340, 730], [312, 655],
            [285, 575], [330, 515], [385, 430], [450, 428], [520, 425], [615, 405]
          ]
        },
        // East along the marsh edge over the top of the east meadow
        top: { pts: [[615, 405], [635, 430], [670, 440], [685, 395], [770, 382], [860, 370], [910, 420], [960, 470], [985, 497]] },
        // Men only: the second diagonal back down to the start field
        diag2: { pts: [[985, 497], [940, 565], [890, 640], [840, 720], [820, 780], [805, 830], [772, 848]] },
        // Men's third mile and first half of the fourth on the start field
        menSouth: {
          pts: [
            [772, 848], [800, 880], [830, 950], [860, 1050], [925, 1125], [1060, 1155], [1160, 1130], [1300, 1065],
            [1440, 1000], [1435, 970], [1250, 1008], [1050, 1045], [905, 1030], [895, 975], [1100, 882], [1310, 790],
            [1330, 840], [1350, 885], [1365, 878], [1358, 830], [1365, 800], [1350, 745], [1250, 775], [1050, 860],
            [845, 945], [810, 870], [772, 848]
          ]
        },
        menFinish: { pts: [[772, 848], [800, 900], [830, 955], [885, 1040], [930, 1085], [1020, 1098], [1115, 1110], [1230, 1060], [1350, 1010]] },
        // Women's third mile and the run in, back and forth across the start field
        womenSouth: {
          pts: [
            [772, 848], [810, 900], [846, 945], [861, 1060], [901, 1095], [1046, 1150], [1186, 1115], [1320, 1065],
            [1451, 1015], [1415, 925], [1381, 840], [1361, 830], [1381, 770], [1351, 745], [1100, 845], [866, 940],
            [876, 975], [1016, 920], [1170, 857], [1316, 795], [1350, 865], [1381, 935], [1180, 1020], [971, 1105],
            [1036, 1130], [1200, 1068], [1331, 1015]
          ]
        }
      },
      races: {
        M: {
          label: 'Out through both meadows, three miles of zigzags on the start field, then the meadows in reverse',
          path: [
            { leg: 'start' }, { leg: 'diagNE' }, { leg: 'east' }, { leg: 'levee' }, { leg: 'northArm' },
            { leg: 'westLoop' }, { leg: 'top' }, { leg: 'diag2' }, { leg: 'menSouth' },
            { leg: 'levee', reverse: true }, { leg: 'east', reverse: true }, { leg: 'top', reverse: true },
            { leg: 'westLoop', reverse: true }, { leg: 'northArm', reverse: true }, { leg: 'menFinish' }
          ]
        },
        W: {
          label: 'Out through both meadows and back down the east meadow, then zigzags on the start field',
          path: [
            { leg: 'start' }, { leg: 'diagNE' }, { leg: 'east' }, { leg: 'levee' }, { leg: 'northArm' },
            { leg: 'westLoop' }, { leg: 'top' }, { leg: 'east' }, { leg: 'levee' }, { leg: 'womenSouth' }
          ]
        }
      },
      layoutLabel: 'Creekside meadows and a zigzag start field',
      describe: 'A flat course out of a big open field and through meadows by the Raccoon Creek marsh, with the men running the meadows twice'
    }
  };

  // Traced from Stockton's 8K and 6K maps (marked 2023), posted for the 2024
  // NCAA Metro Regional.
  COURSES['stockton-xc'] = {
    name: 'Stockton University Cross Country Course',
    city: 'Galloway',
    state: 'NJ',
    type: 'flat',
    kind: 'loop',
    features: [
      'On Stockton\'s campus off Pomona Road, by the baseball and softball fields',
      'Start and finish on the intramural field; most of the course is grass, dirt roads and Pine Barrens woods trails',
      'A long out-and-back arm southwest along the field edges, then north through the woods',
      'Big laps go round the ballfields, tennis courts and soccer field; each lap after the first adds a short spur into the woods'
    ],
    confidence: 'medium',
    notes: 'Home of the Osprey Open and Stockton\'s season opener (2023–2026). Hosted the 2023 and 2025 NJAC Championships and the 2024 NCAA DIII Metro Regional. The maps are sketches: they name the loops (8K a small loop then two large; 6K two large) and draw arrows, but the start direction (southeast across the field) is inferred from the mile marks, which then land within about 7% of the traced distances. No climb figure is published; flat is inferred from the coastal-plain setting.',
    sources: [
      'https://stocktonathletics.com/sports/2024/7/8/2024-ncaa-cross-country-metro-regional.aspx',
      'https://njacsports.com/news/2025/10/31/mens-cross-country-mens-cross-country-preview.aspx',
      'https://stocktonathletics.com/news/2025/9/20/mens-cross-country-stockton-finishes-fifth-in-osprey-open.aspx',
      'https://stocktonathletics.com/sports/mens-cross-country/schedule/2026',
      'https://www.rowanathletics.com/sports/mens-cross-country/schedule/2023',
      'https://nj.milesplit.com/meets/769730-osprey-xc-high-school-invite-2026',
      'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/stockton.sidearmsports.com/documents/2024/8/15/6k_Course_2023.pdf'
    ],
    trace: {
      mapSource: 'https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/stockton.sidearmsports.com/documents/2024/8/15/8k_Course_2023.pdf',
      // Pixel coordinates on the 8K map's 2000×1545 render, north up. The 6K
      // map is the same aerial at the same scale.
      legs: {
        // From the start line southeast across the intramural field
        start: { pts: [[637, 857], [700, 900], [780, 953], [870, 1012], [950, 1065]] },
        north: { pts: [[950, 1065], [970, 1012], [990, 960], [1040, 895], [1085, 830]] },
        // 8K first lap only: the short cut back west below the ballfields
        cut: { pts: [[1085, 830], [1110, 808], [1190, 768], [1155, 728], [1125, 690]] },
        // Large laps: northeast past the tennis courts, round the soccer field and back
        east: {
          pts: [
            [1085, 830], [1150, 818], [1210, 806], [1330, 715], [1440, 630], [1500, 566], [1555, 505], [1540, 452],
            [1525, 402], [1480, 427], [1435, 450], [1405, 430], [1375, 410], [1330, 437], [1290, 465], [1278, 540],
            [1265, 615], [1195, 653], [1125, 690]
          ]
        },
        // Through the woods to the field, out the southwest arm and back
        west: {
          pts: [
            [1125, 690], [1045, 640], [965, 592], [940, 597], [870, 650], [800, 702], [730, 750], [660, 763],
            [590, 778], [500, 862], [400, 955], [300, 1045], [200, 1137], [130, 1197], [155, 1238], [178, 1270],
            [290, 1185], [400, 1100], [500, 1020], [585, 955], [700, 1040], [800, 1105], [878, 1148]
          ]
        },
        // Spur into the woods south of the field
        bump: { pts: [[878, 1148], [925, 1182], [970, 1215], [1010, 1170], [1045, 1125], [1025, 1092], [1005, 1062], [997, 1010], [990, 960]] },
        corner: { pts: [[878, 1148], [915, 1105], [950, 1065]] },
        finish: { pts: [[950, 1065], [900, 1032], [850, 998], [795, 955]] }
      },
      races: {
        M: {
          label: 'Across the field, a short first lap, then two large laps with the woods spur',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'cut' }, { leg: 'west' },
            { leg: 'bump' }, { leg: 'north', from: [990, 960] }, { leg: 'east' }, { leg: 'west' },
            { leg: 'bump' }, { leg: 'north', from: [990, 960] }, { leg: 'east' }, { leg: 'west' },
            { leg: 'corner' }, { leg: 'finish' }
          ]
        },
        W: {
          label: 'Across the field, a large lap with the woods spur, then a second large lap',
          path: [
            { leg: 'start' }, { leg: 'north' }, { leg: 'east' }, { leg: 'west' },
            { leg: 'bump' }, { leg: 'north', from: [990, 960] }, { leg: 'east' }, { leg: 'west' },
            { leg: 'corner' }, { leg: 'finish' }
          ]
        }
      },
      layoutLabel: 'Field arm and woods laps round the ballfields',
      describe: 'A flat campus course of grass, dirt roads and pine woods, with a long out-and-back arm and laps round the ballfields'
    }
  };

  // Venue only: no course map found.
  COURSES['green-lane'] = {
    name: 'Green Lane Fields',
    city: 'Ewing',
    state: 'NJ',
    type: 'flat',
    kind: 'loop',
    features: [
      'TCNJ\'s playing fields on Green Lane, a few minutes from campus off I-295',
      'Home of the Blue/Gold opener and the Herb Lorenz Invitational'
    ],
    confidence: 'medium',
    notes: 'TCNJ\'s home course: the Blue/Gold Invitational and Herb Lorenz Invitational (2023–2026), the 2024 NJAC Championships (8K/6K) and the 2026 NJAC Championships. No course map or description was found, so the layout is generated; flat terrain and a loop course are assumed from the playing-fields setting.',
    sources: [
      'https://tcnjathletics.com/sports/mens-cross-country/schedule/2026',
      'https://tcnjathletics.com/news/2024/11/2/mens-cross-country-chen-mens-xc-place-second-at-njac-championship.aspx',
      'https://tcnjathletics.com/news/2025/9/12/mens-cross-country-stellitano-finishes-4th-overall-as-mens-cross-country-wins-herb-lorenz-invitational.aspx',
      'https://njacsports.com/news/2026/9/3/njac-womens-cross-country-season-opens-this-weekend.aspx',
      'https://nj.milesplit.com/venues/37471/green-lane-fields',
      'https://owd.tcnj.edu/~wclublax/directions.php'
    ]
  };

  // schoolId -> courseId
  const HOME_OF = {
    middlebury: 'middlebury-golf-course',
    williams: 'mt-greylock',
    colby: 'quarry-road',
    hamilton: 'hamilton-college',
    conncoll: 'harkness-park',
    trinityct: 'wickham-park',
    wesleyan: 'long-lane-farm',
    bates: 'wainwright',
    bowdoin: 'pickard-field',
    washu: 'siue',
    uchicago: 'st-james-farm',
    wheatonil: 'st-james-farm',
    northcentral: 'st-james-farm',
    elmhurst: 'eldridge-park',
    augustanail: 'saukie',
    iwu: 'maxwell-park',
    northpark: 'schiller-woods',
    case: 'squire-valleevue-farm',
    rochester: 'genesee-valley-park',
    cmu: 'youthtowne-fields',
    brandeis: 'highland-park-attleboro',
    wellesley: 'nehoiden',
    smith: 'smith-college',
    wheatonma: 'highland-park-attleboro',
    babson: 'highland-park-attleboro',
    mtholyoke: 'upper-lake',
    stlawrence: 'hoffmann-course',
    clarkson: 'hoffmann-course',
    rit: 'genesee-valley-park',
    vassar: 'vassar-preserve',
    hws: 'seneca-lake-state-park',
    rpi: 'saratoga-spa-state-park',
    union: 'saratoga-spa-state-park',
    uwl: 'maple-grove',
    uwec: 'whitetail',
    uwstout: 'whitetail',
    uwosh: 'xc-ranch',
    uwsp: 'wisconsin-river-golf-club',
    uww: 'uww-campus',
    uwp: 'cole-acres',
    uwrf: 'prescott-high-school',
    carleton: 'bill-huyck-course',
    stolaf: 'st-olaf-course',
    hamline: 'highland-9',
    csb: 'river-oaks',
    sju: 'saint-johns-campus',
    gustavus: 'linnaeus-arboretum',
    kenyon: 'kenyon-xc',
    denison: 'infirmary-mound-park',
    oberlin: 'oberlin-north-fields',
    owu: 'liberty-park-powell',
    wooster: 'lc-boles-golf-course',
    allegheny: 'robertson-athletic-complex',
    depauw: 'lavern-gibson',
    plu: 'plu-meadows',
    lewisclark: 'milo-mciver',
    willamette: 'bush-pasture-park',
    linfield: 'oak-knoll',
    georgefox: 'oak-knoll',
    pugetsound: 'fort-steilacoom',
    whitman: 'veterans-memorial-walla-walla',
    whitworth: 'plantes-ferry',
    pacificu: 'killarney-west',
    pomonapitzer: 'pomona-college-campus',
    redlands: 'redlands-campus',
    dickinson: 'big-spring-high-school',
    gettysburg: 'gettysburg-college',
    haverford: 'fran-rizzo-course',
    mcdaniel: 'mcdaniel-golf-club',
    jhu: 'maryland-agriculture-center',
    fandm: 'baker-campus',
    calvin: 'calvin-xc',
    hope: 'three-fires',
    olivet: 'broadway-acres',
    albion: 'marshall-country-club',
    kzoo: 'eastern-hills',
    trine: 'zollner-golf-course',
    adrian: 'heritage-park-adrian',
    alma: 'shepherd-high-school',
    wartburg: 'max-course',
    centraliowa: 'central-college-course',
    luther: 'luther-college-course',
    loras: 'dubuque-soccer-complex',
    simpson: 'pickard-park',
    buenavista: 'bvu-lake-creek',
    roanoke: 'green-hill-park',
    lynchburg: 'panorama-farms',
    cnu: 'lee-hall-mansion',
    bridgewater: 'bridgewater-college',
    emu: 'emu-campus',
    vwu: 'vwu-campus',
    plattsburgh: 'rugar-woods',
    geneseo: 'letchworth-highbanks',
    oneonta: 'fortin-park',
    fredonia: 'fredonia-campus',
    newpaltz: 'hudson-valley-sportsdome',
    oswego: 'fallbrook',
    brockport: 'sweden-town-park',
    berry: 'berry-college',
    centre: 'tom-sawyer-park',
    rhodes: 'shelby-farms',
    sewanee: 'sewanee-domain',
    trinitytx: 'olmos-basin-park',
    rowan: 'dream-park',
    stockton: 'stockton-xc',
    tcnj: 'green-lane'
  };

  XC.courses = {
    list: COURSES,
    homeOf: HOME_OF,
    byId: (id) => (id && COURSES[id] ? Object.assign({ id }, COURSES[id]) : null),
    forSchool: (schoolId) => XC.courses.byId(HOME_OF[schoolId])
  };
})(window.XC = window.XC || {});
