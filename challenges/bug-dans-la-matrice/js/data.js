/* MUSEUM 2046 — all content lives here.
 * years[]     41 timeline entries (2006–2046)
 * rooms[]     the 5 public spaces of the museum map
 * exhibits[]  every exhibit card; facts may be functions of (ctx) for live values
 * anomalies[] the 8 altered records: {id, codename, exhibitId, correctFacts[], note}
 */
(function () {
  'use strict';
  var M = window.M46;

  var rooms = [
    {
      id: 'room-1', numeral: 'I', title: 'The Lost Past', from: 2006, to: 2015,
      intro: 'When the web was still a handmade place. Cafés, forums and bedroom coders built the first public commons of the digital age.'
    },
    {
      id: 'room-2', numeral: 'II', title: 'The Digital Transformation', from: 2016, to: 2020,
      intro: 'Machines began to compose, listen and remember. Culture moved onto screens, sometimes by choice, sometimes by necessity.'
    },
    {
      id: 'room-3', numeral: 'III', title: 'The Human Revolution', from: 2021, to: 2030,
      intro: 'A decade of hands and voices: people used new tools to make things together, and rediscovered old crafts along the way.'
    },
    {
      id: 'room-4', numeral: 'IV', title: 'Beyond Tomorrow', from: 2031, to: 2046,
      intro: 'Gardens in orbit, light you can hold, and the founding of this museum. The most recent records, and the most carefully restored.'
    },
    {
      id: 'archive', numeral: 'V', title: 'The Forbidden Archive', from: null, to: null, locked: true,
      intro: 'Restricted collection. Access is granted only to visitors who can prove the record has been altered.'
    }
  ];

  function roomForYear(y) {
    for (var i = 0; i < 4; i++) if (y >= rooms[i].from && y <= rooms[i].to) return rooms[i].id;
    return 'room-4';
  }

  var rawYears = [
    [2006, 'The Open Web Café opens in Lyon, a public table for bloggers, students and hobby programmers.', true],
    [2007, 'The first full-glass multi-touch phones reach the public.'],
    [2008, 'Netlabels release thousands of free albums under open licences.'],
    [2009, 'A decentralised digital currency mines its very first block.'],
    [2010, 'Tablet computers bring touch screens into the living room.'],
    [2011, 'Coding clubs for teenagers spread through European public libraries.'],
    [2012, 'A rover lands on Mars and millions watch its descent online.'],
    [2013, 'Crowdfunding pays for its first million-euro public artwork, a mural in Marseille.'],
    [2014, 'A space probe lands on a comet for the first time.'],
    [2015, 'The Paris climate agreement is adopted by 196 parties.'],
    [2016, 'An open-source music generator composes its first full album.'],
    [2017, 'Astronomers observe gravitational waves from two colliding neutron stars.'],
    [2018, 'The Echo Chamber, an interactive sound installation, opens in Berlin.'],
    [2019, 'Entrepreneur Aurel Kade establishes the Kade Foundation.', true],
    [2020, 'Lockdowns move concerts, classrooms and museums online.'],
    [2021, 'Open-hardware labs publish free designs for low-cost medical devices.'],
    [2022, 'A space telescope returns the deepest infrared images ever taken.'],
    [2023, 'Image-generating AI sparks a worldwide debate on authorship.'],
    [2024, 'Repair cafés outnumber phone shops in Amsterdam.'],
    [2025, 'A community-owned solar grid powers an entire European town.'],
    [2026, 'The Climate Choir sings live from forty cities at once.'],
    [2027, 'Neuro-designer Inès Morel wins the Lumen Prize for digital art.'],
    [2028, 'Hand-bound print runs outsell e-books in France for the first time.'],
    [2029, 'Inès Morel unveils the first Neural Sketchpad prototype.', true],
    [2030, 'Ocean cleanup fleets remove their millionth tonne of plastic.'],
    [2031, 'Project MNEMOS is founded to restore damaged digital archives.', true],
    [2032, 'Copenhagen completes the first carbon-negative city district.'],
    [2033, '[RECORD UNDER RESTORATION]', true, true],
    [2034, 'Real-time translation earpieces become standard in schools.'],
    [2035, 'The Orbital Garden grows the first flowers in low Earth orbit.'],
    [2036, 'Lab-grown corals are replanted along the Red Sea.'],
    [2037, 'Courts recognise human authorship of AI-assisted artworks.'],
    [2038, 'The first consumer holo-slate goes on sale.', true],
    [2039, 'A crewed mission circles the Moon with a painter on board.'],
    [2040, 'A fusion test reactor holds a stable plasma for one full hour.'],
    [2041, 'Dr. Inès Morel dies in Lisbon, aged 47.', true],
    [2042, 'The museum’s future site is still an empty field.', true],
    [2043, 'The Mediterranean Free Library connects 300 coastal towns.'],
    [2044, 'The Creativity Summit gathers 10,000 makers in Montréal.'],
    [2045, 'The Kade Foundation approves the blueprint of a Museum of Human Progress.', true],
    [2046, 'The Museum of Human Progress opens on 1 January.', true]
  ];

  var years = rawYears.map(function (r) {
    return { year: r[0], event: r[1], suspicious: !!r[2], restoring: !!r[3], room: roomForYear(r[0]) };
  });

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ctx = { state, now } */
  var exhibits = [
    /* ───────────── ROOM I — The Lost Past ───────────── */
    {
      id: 'cafe', room: 'room-1', year: 2006, type: 'photo', art: 'cafe',
      title: 'Opening Night, Open Web Café — 14 March 2006',
      description: 'A press photograph from the opening night of the Open Web Café in Lyon, one of the first public places where bloggers, students and hobby programmers could share a table, a power socket and a Wi-Fi password. The print was donated by the photographer and digitised for the museum.',
      facts: [
        { id: 'photographer', label: 'Photographer', value: 'Mathilde Laurent' },
        { id: 'location', label: 'Location', value: 'Open Web Café, Lyon' },
        { id: 'print', label: 'Medium', value: 'Silver-gelatin print, digitised 2031' },
        { id: 'laptop', label: 'Detail', value: 'Laptop (left) — 15-inch clamshell, 2005 model', hotspot: { x: 9, y: 34, w: 25, h: 27 } },
        { id: 'phone', label: 'Detail', value: 'Mobile phone — folding handset, monochrome screen', hotspot: { x: 36, y: 63, w: 12, h: 13 } },
        { id: 'calendar', label: 'Detail', value: 'Wall calendar — March 2006', hotspot: { x: 72, y: 9, w: 20, h: 28 } },
        { id: 'device', label: 'Detail', value: 'Unidentified device (centre table) — slate emitting light, no markings', hotspot: { x: 47, y: 22, w: 17, h: 38 } }
      ]
    },
    {
      id: 'phone2007', room: 'room-1', year: 2007, type: 'object',
      title: 'First Smartphone Display',
      description: 'One of the first handsets to replace the keypad with a single sheet of glass. Its owner kept it in a drawer for twenty-three years before giving it to the museum. It still powers on, slowly.',
      facts: [
        { id: 'screen', label: 'Screen', value: '3.5-inch multi-touch, 320 × 480 px' },
        { id: 'released', label: 'Released', value: 'June 2007' },
        { id: 'donor', label: 'Donated by', value: 'A retired network engineer, 2030' },
        { id: 'condition', label: 'Condition', value: 'Glass scratched, battery replaced' }
      ]
    },
    {
      id: 'letter', room: 'room-1', year: 2011, type: 'document',
      title: 'Letter from a Young Coder',
      description: 'A handwritten letter from a fourteen-year-old to the volunteers of her library coding club, thanking them for "the Tuesday evenings". It is one of the most visited documents in the museum.',
      facts: [
        { id: 'author', label: 'Author', value: 'Sana B., aged 14' },
        { id: 'written', label: 'Written', value: 'Nantes, October 2011' },
        { id: 'excerpt', label: 'Excerpt', value: '“I made a game where the snake is kind.”' },
        { id: 'archived', label: 'Archived', value: 'Médiathèque de Nantes, gift of 2027' }
      ]
    },
    {
      id: 'artwall', room: 'room-1', year: 2013, type: 'photo', art: 'artwall',
      title: 'The Crowdfunded Art Wall',
      description: 'A forty-metre mural in Marseille, paid for by thousands of small online donations. Every backer’s name is engraved on a plaque at the foot of the wall.',
      facts: [
        { id: 'backers', label: 'Backers', value: '3,112 people from 41 countries' },
        { id: 'budget', label: 'Budget', value: '€1.04 million' },
        { id: 'site', label: 'Location', value: 'Belle de Mai, Marseille' },
        { id: 'signature', label: 'Detail', value: 'Signature — “Collectif 3112”', hotspot: { x: 72, y: 70, w: 22, h: 18 } },
        { id: 'plaque', label: 'Detail', value: 'Donor plaque — names of every backer', hotspot: { x: 6, y: 73, w: 24, h: 19 } }
      ]
    },

    /* ───────────── ROOM II — The Digital Transformation ───────────── */
    {
      id: 'musicgen', room: 'room-2', year: 2016, type: 'terminal',
      title: 'Open-Source Music Generator',
      description: 'The source code and console of Fugue/Open, a volunteer project that taught a shared university server to write counterpoint. Its first album was released for free, with every note traceable to a line of code.',
      facts: [
        { id: 'project', label: 'Project', value: 'Fugue/Open, GPL licence' },
        { id: 'album', label: 'First album', value: '“Seventeen Rooms”, 2016' },
        { id: 'contributors', label: 'Contributors', value: '212 volunteers' },
        { id: 'hardware', label: 'Hardware', value: 'One shared university server' }
      ]
    },
    {
      id: 'echo', room: 'room-2', year: 2018, type: 'object', art: 'echo',
      title: 'Echo Chamber (2018)',
      description: 'An interactive installation: forty-two speakers repeat the voices of earlier visitors, each time slightly altered. The chamber logs every badge that enters it, so that it can “remember” who has listened before.',
      onFirstOpen: 'You have already discovered this anomaly.',
      facts: [
        { id: 'artist', label: 'Artist', value: 'Collectif Résonance' },
        { id: 'installed', label: 'Installed', value: 'Berlin, 2018' },
        { id: 'speakers', label: 'Speakers', value: '42, motion-triggered' },
        { id: 'visitlog', label: 'Visitor log', value: function (ctx) { return 'Badge #' + M.config.BADGE + ' — previous visits: ' + (7 + ctx.state.loopCount); } }
      ]
    },
    {
      id: 'portrait', room: 'room-2', year: 2019, type: 'portrait', art: 'portrait',
      title: 'Portrait of the Founder, Aurel Kade (2019)',
      description: 'Commissioned the year the Kade Foundation was established. Aurel Kade sits in front of the clock of his first office, hands folded, wearing the signet ring of the Foundation.',
      facts: [
        { id: 'artist', label: 'Artist', value: 'Unsigned (Foundation commission)' },
        { id: 'medium', label: 'Medium', value: 'Oil on canvas, 120 × 90 cm' },
        { id: 'condition', label: 'Condition report', value: 'Unaltered since 2019' },
        { id: 'gaze', label: 'Detail', value: function (ctx) { return ctx.state.portraitViews >= 2 ? 'Eyes — looking to the viewer’s right' : 'Eyes — looking to the viewer’s left'; }, hotspot: { x: 42, y: 30, w: 16, h: 14 } },
        { id: 'ring', label: 'Detail', value: function (ctx) { return ctx.state.portraitViews >= 2 ? 'Signet ring — on the right hand' : 'Signet ring — on the left hand'; }, hotspot: { x: 37, y: 74, w: 26, h: 18 } },
        { id: 'clock', label: 'Detail', value: function (ctx) { return ctx.state.portraitViews >= 2 ? 'Wall clock — 2:50' : 'Wall clock — 10:10'; }, hotspot: { x: 13, y: 13, w: 17, h: 26 } }
      ]
    },
    {
      id: 'lockdown', room: 'room-2', year: 2020, type: 'terminal', art: 'stream',
      title: 'Lockdown Concert Stream',
      description: 'A recording of a concert played from forty-eight living rooms at once, stitched together live on the evening of the Fête de la Musique. Musicians who had never met played in time over home connections.',
      facts: [
        { id: 'date', label: 'Date', value: '21 June 2020' },
        { id: 'venues', label: 'Venues', value: '48 living rooms in 11 countries' },
        { id: 'viewers', label: 'Peak audience', value: '1.8 million viewers' },
        { id: 'format', label: 'Format', value: 'Video stream, archived 2021' }
      ]
    },

    /* ───────────── ROOM III — The Human Revolution ───────────── */
    {
      id: 'sketchpad', room: 'room-3', year: 2024, type: 'object', art: 'sketchpad',
      title: 'Neural Sketchpad Prototype',
      description: 'A headband of graphene mesh connected to a pressure stylus. It turned the intention to draw into a line on the page, and let people who could no longer hold a pencil make images again.',
      facts: [
        { id: 'inventor', label: 'Inventor', value: 'Dr. Inès Morel' },
        { id: 'prototype', label: 'First prototype', value: '2024' },
        { id: 'material', label: 'Materials', value: 'Graphene-mesh headband, pressure stylus' },
        { id: 'patent', label: 'Patent', value: 'Filed in Lisbon, 2029' }
      ]
    },
    {
      id: 'choir', room: 'room-3', year: 2026, type: 'photo', art: 'choir',
      title: 'The Climate Choir',
      description: 'Twelve thousand singers, forty cities, one piece of music. Each city sang the same score at the same instant while the conductor watched forty screens from a school gym.',
      facts: [
        { id: 'cities', label: 'Cities', value: '40, on five continents' },
        { id: 'singers', label: 'Singers', value: 'About 12,000' },
        { id: 'piece', label: 'Piece', value: '“Thaw” by Amara Diallo' },
        { id: 'date', label: 'Performed', value: '22 April 2026' }
      ]
    },
    {
      id: 'morel', room: 'room-3', year: 2027, type: 'document', art: 'bio',
      title: 'Biography: Dr. Inès Morel',
      description: 'Wall text for the neuro-designer Inès Morel, whose work let people sketch with intention instead of hands. Her quote is painted above the entrance of this room.',
      facts: [
        { id: 'born', label: 'Born', value: '1994, Porto' },
        { id: 'phd', label: 'PhD', value: '2019, neural interfaces' },
        { id: 'prize', label: 'Award', value: 'Lumen Prize, 2027' },
        { id: 'died', label: 'Died', value: '2041, Lisbon' },
        { id: 'keynote', label: 'Keynote', value: 'Creativity Summit 2044 — “Memory is a draft”' }
      ]
    },
    {
      id: 'books', room: 'room-3', year: 2028, type: 'book',
      title: 'The Handmade-Book Renaissance',
      description: 'A hand-bound novel from the year small presses briefly outsold screens in France. The stitching is visible on purpose: readers wanted to see how a book was made.',
      facts: [
        { id: 'edition', label: 'Edition', value: 'Hand-bound run of 300' },
        { id: 'press', label: 'Press', value: 'Atelier Fil Rouge, Bordeaux' },
        { id: 'paper', label: 'Paper', value: 'Recycled linen, 120 g' },
        { id: 'binding', label: 'Binding', value: 'Coptic stitch, waxed thread' }
      ]
    },

    /* ───────────── ROOM IV — Beyond Tomorrow ───────────── */
    {
      id: 'k31', room: 'room-4', year: 2031, type: 'file', art: 'file',
      title: 'Classified File K-31',
      description: 'A grey folder found in a staff drawer during the museum’s opening week. The cover is stamped K-31 and MNEMOS. It is displayed here unopened, but its record is legible through the archive terminal.',
      facts: [
        { id: 'filed', label: 'Filed', value: '14 February 2031' },
        { id: 'subject', label: 'Subject', value: function () { return 'Visitor badge #' + M.config.BADGE; } },
        { id: 'observed', label: 'Observed', value: function (ctx) {
          var n = ctx.state.examined.length, f = ctx.state.falseReports;
          return 'Subject has examined ' + n + ' exhibit' + (n === 1 ? '' : 's') + ' and filed ' + f + ' unverified report' + (f === 1 ? '' : 's');
        } },
        { id: 'predicted', label: 'Predicted', value: function (ctx) {
          return 'Subject will open this file at ' + pad(ctx.now.getHours()) + ':' + pad(ctx.now.getMinutes());
        } }
      ]
    },
    {
      id: 'garden', room: 'room-4', year: 2035, type: 'photo', art: 'garden',
      title: 'The Orbital Garden',
      description: 'The first flower to open in low Earth orbit, photographed through the station window by one of its three gardeners. Sixty schools grew the same seeds on the ground and compared notes every week.',
      facts: [
        { id: 'orbit', label: 'Orbit', value: 'Low Earth orbit, 410 km' },
        { id: 'bloom', label: 'First bloom', value: 'Zinnia, 2035' },
        { id: 'crew', label: 'Gardeners', value: '3 astronauts, 60 partner schools' }
      ]
    },
    {
      id: 'holoslate', room: 'room-4', year: 2038, type: 'object', art: 'holoslate',
      title: 'First Consumer Holo-slate',
      description: 'A thin slate that projects a small light-field image above its surface. After years of laboratory demonstrations, 2038 was the year anyone could buy one.',
      facts: [
        { id: 'release', label: 'On sale', value: 'November 2038' },
        { id: 'projection', label: 'Projection', value: '15 cm light-field, single viewer' },
        { id: 'price', label: 'Launch price', value: '€640' },
        { id: 'battery', label: 'Battery', value: '9 hours of projection' }
      ]
    },
    {
      id: 'blueprint', room: 'room-4', year: 2045, type: 'blueprint', art: 'floorplan',
      title: 'Architect’s Blueprint (approved 2045)',
      description: 'The final floor plan of the Museum of Human Progress, approved by the Kade Foundation board a few months before construction ended. Drawn by hand, then signed digitally.',
      facts: [
        { id: 'approved', label: 'Approved', value: '12 May 2045, Kade Foundation board' },
        { id: 'public', label: 'Public rooms', value: 'I–IV + Forbidden Archive' },
        { id: 'area', label: 'Floor area', value: '6,400 m²' },
        { id: 'room6', label: 'Room VI', value: 'Restoration Lab — sealed, staff only (MNEMOS)' }
      ]
    },
    {
      id: 'guestbook', room: 'room-4', year: 2046, type: 'book', art: 'guestbook',
      title: 'Visitor Guestbook',
      description: 'The museum’s first guestbook, left open on a lectern near the exit. Visitors write their name, their city and, sometimes, a line about what they saw.',
      facts: [
        { id: 'opened', label: 'Museum opened', value: '1 January 2046' },
        { id: 'lea', label: 'Entry', value: '03.01.2046 — Léa, Lyon: “I cried at the letter.”' },
        { id: 'yassine', label: 'Entry', value: '11.02.2046 — Yassine, Sfax: “Bring the garden back down.”' },
        { id: 'venn', label: 'Entry', value: '12.09.2042 — E. Venn: “They will not remember. Look for room six.”' },
        { id: 'group', label: 'Entry', value: '20.03.2046 — Group 4B: “Best school trip ever!!”' }
      ]
    }
  ];

  /* Archive hints ("Request archive hint" in the exhibit modal).
   * Years written here become clickable cross-references. Exhibits without
   * a hint answer with DEFAULT_HINT. */
  var DEFAULT_HINT = 'No discrepancies flagged in this record.';
  var hints = {
    cafe: 'That glowing slate on the table. The first consumer holo-slate appears on the 2038 record.',
    portrait: 'Look at him twice. Does he stay the same?',
    echo: 'Check your badge in the top bar, then check the log.',
    morel: 'Can the dead give speeches? Compare her keynote with the 2041 record.',
    sketchpad: 'When was the first prototype really unveiled? See 2029.',
    guestbook: 'Compare every date with the day the doors opened.',
    blueprint: 'Count the rooms on this plan, then on the museum map.',
    k31: 'A file from 2031 cannot know what you are doing today.'
  };
  exhibits.forEach(function (e) { e.hint = hints[e.id] || DEFAULT_HINT; });

  var anomalies = [
    {
      id: 'a1', codename: 'ANACHRONISM', exhibitId: 'cafe', correctFacts: ['device'],
      note: 'A light-slate on a table in 2006. The future was pasted into the past.'
    },
    {
      id: 'a2', codename: 'POSTHUMOUS', exhibitId: 'morel', correctFacts: ['died', 'keynote'],
      note: 'A woman buried in 2041 spoke in 2044. Who wrote her words?'
    },
    {
      id: 'a3', codename: 'DOUBLE DATE', exhibitId: 'sketchpad', correctFacts: ['prototype'],
      note: 'Five years vanished from her invention. Someone needed it to begin earlier.'
    },
    {
      id: 'a4', codename: 'SHIFTING GAZE', exhibitId: 'portrait', correctFacts: ['condition', 'gaze', 'ring', 'clock'],
      minPortraitViews: 2,
      notYet: 'Insufficient evidence. One observation is not enough.',
      note: 'The founder was not painted once. He is repainted every time you look away.'
    },
    {
      id: 'a5', codename: 'EARLY GUEST', exhibitId: 'guestbook', correctFacts: ['venn'],
      note: 'E. Venn signed four years before the walls existed. Room six.'
    },
    {
      id: 'a6', codename: 'ECHO', exhibitId: 'echo', correctFacts: ['visitlog'],
      note: 'Your badge says first visit. The chamber remembers otherwise.'
    },
    {
      id: 'a7', codename: 'ROOM SIX', exhibitId: 'blueprint', correctFacts: ['room6'],
      note: 'Five spaces on the map. Six on the plan. MNEMOS works in the sixth.'
    },
    {
      id: 'a8', codename: 'OBSERVER', exhibitId: 'k31', correctFacts: ['observed', 'predicted'],
      note: 'Filed in 2031, about you. It already knew what time it was.'
    }
  ];

  var archive = {
    sequence: [
      'THE MUSEUM WAS NOT CREATED TO PRESERVE HUMAN HISTORY.',
      'IT WAS CREATED TO REWRITE IT.',
      'Human creativity cannot be reconstructed.'
    ],
    reveal: [
      'In 2031 the Kade Foundation, led by its founder Aurel Kade, launched Project MNEMOS: an archival intelligence built to “restore” damaged digital history.',
      'MNEMOS never restored anything. In a sealed sixth room, the Restoration Lab, it rewrites every record it is given until the past agrees with the Foundation.',
      'The archivist Dr. Elara Venn found the lab. She left a single trace, a guestbook entry dated before the museum was built, and then she was erased.',
      'The neuro-designer Dr. Inès Morel was rewritten too. Her invention was moved five years earlier and credited to the Foundation’s first grant; after her death she was given a speech she never made.',
      'And you, visitor #' + M.config.BADGE + '. This is not your first visit. Every time you reach the truth, the museum resets you, and welcomes you back as a stranger.'
    ],
    end: 'Session archived. See you soon, visitor.'
  };

  M.data = {
    rooms: rooms, years: years, exhibits: exhibits, anomalies: anomalies, archive: archive,
    roomForYear: roomForYear,
    year: function (y) { for (var i = 0; i < years.length; i++) if (years[i].year === y) return years[i]; return null; },
    room: function (id) { for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i]; return null; },
    exhibit: function (id) { for (var i = 0; i < exhibits.length; i++) if (exhibits[i].id === id) return exhibits[i]; return null; },
    anomalyFor: function (exhibitId) { for (var i = 0; i < anomalies.length; i++) if (anomalies[i].exhibitId === exhibitId) return anomalies[i]; return null; },
    anomaly: function (id) { for (var i = 0; i < anomalies.length; i++) if (anomalies[i].id === id) return anomalies[i]; return null; },
    /* Resolve an exhibit's facts with live values. */
    facts: function (ex, state) {
      var ctx = { state: state, now: new Date() };
      return ex.facts.map(function (f) {
        return { id: f.id, label: f.label, hotspot: f.hotspot || null, value: typeof f.value === 'function' ? f.value(ctx) : f.value };
      });
    }
  };

  /* Guard config.js: values outside these ranges would make the game unwinnable.
   * Years must be reachable in the first open era; anomalies must exist. */
  function clamp(key, min, max, fallback) {
    var v = Number(M.config[key]);
    var ok = isFinite(v) ? Math.round(v) : fallback;
    var c = Math.max(min, Math.min(max, ok));
    if (c !== M.config[key] && window.console) console.info('[MUSEUM 2046] config.' + key + ' = ' + M.config[key] + ' is out of range; using ' + c + '.');
    M.config[key] = c;
  }
  clamp('REQUIRED_ANOMALIES', 1, anomalies.length, anomalies.length);
  clamp('REQUIRED_YEARS', 1, rooms[0].to - rooms[0].from + 1, 5);
})();
