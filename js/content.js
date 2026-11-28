// All copy for the prototype lives here so it is easy to edit without touching the 3D code.
// Metric values are illustrative (simulated) — this is a concept prototype, not a working solver.

const int = (v) => Math.round(v).toString();
const pct = (v) => `${Math.round(v)}%`;

export const OVERVIEW = {
  tag: 'How it works',
  title: 'Messy inputs in. A clean plan out.',
  lead: 'Peryqo takes people, time slots, rules and preferences, finds the conflicts, and returns a schedule that respects every hard constraint. Pick a use case to see it in action.',
  facts: [
    ['Problem', 'Schedules in hospitals, logistics and student life are still built by hand — in spreadsheets, group chats and paper calendars. That costs time and causes clashes, gaps and burnout.'],
    ['Idea', 'One shared optimization core with configurable front-ends: one engine, several markets.'],
    ['Team', 'Emmanuel Okosa, Rona Torres, Sven Chatfield, Navhin Nantha Kumar, Garsha Khaksari · Entrepreneurship & Innovation module, Fachhochschule Südwestfalen (Soest)'],
    ['3D prototype', 'Designed and built by Rona Torres.'],
    ['This prototype', 'A conceptual model — the digital version of a cardboard prototype. It shows the idea and the user value, not a finished product.'],
  ],
};

export const USE_CASES = {
  hospital: {
    board: {
      title: 'WEEKLY ROSTER',
      cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      rows: ['Early', 'Late', 'Night'],
      legend: [['Doctor', '#2dd4bf'], ['Nurse', '#7dd3fc'], ['Trainee', '#bef264']],
      cells: [
        'Anna:1 Ben:0 Clara:1 Anna:1 Elif:1 Greta:1 Ina:1',
        'Farid:0 Clara:1 David:2 Elif:1 Jonas:0 Hiro:2 Greta:1',
        'Ina:1 Greta:1 Jonas:0 Ben:0 Clara:1 Anna:1 Farid:0',
      ],
      howto: 'Each card is one shift: who works it and their role. Columns are days, rows are Early, Late and Night shifts.',
      chip: { before: 'BEFORE · double-booked & empty shifts', after: 'AFTER · every shift covered', disrupted: 'DISRUPTED · re-planning…' },
    },
    tip: 'Tap any shift on the board to cancel it and watch the engine fix the gap.',
    disruption: { button: 'Nurse calls in sick', event: 'A nurse called in sick, so 2–3 shifts are uncovered.', tap: 'You removed a shift, so the roster has a gap.', fixed: 'Cover found, with rest-time rules still respected.' },
    short: '01 · Hospital rostering',
    hex: '#2dd4bf',
    tag: 'Use case 01 · B2B',
    title: 'Hospital & clinic staff rostering',
    lead: 'Rosters are often built by hand. Peryqo covers every shift while respecting rest-time rules, qualifications and staff preferences.',
    facts: [
      ['Inputs', 'Staff list, qualifications, contracts, vacation requests, required staffing per ward and shift'],
      ['Constraints', 'Minimum rest between shifts, max. weekly hours, required skills per shift, fair weekend rotation'],
      ['Output', 'A conflict-free weekly roster, ready to share with the team'],
      ['Why first', 'Rated the strongest use case in our evaluation — a clear B2B buyer with a painful manual process.'],
    ],
    metrics: [
      { label: 'Uncovered shifts', before: 6, after: 0, fmt: int },
      { label: 'Rule conflicts', before: 9, after: 0, fmt: int },
      { label: 'Wishes met', before: 61, after: 94, fmt: pct },
    ],
  },
  logistics: {
    board: {
      title: 'FLEET & VENUE TIMETABLE',
      cols: ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'],
      rows: ['Truck A', 'Truck B', 'Event hall'],
      legend: [['Delivery', '#fbbf24'], ['Pickup', '#fb923c'], ['Event', '#fde68a']],
      cells: [
        'Soest:0 Hamm:0 Unna:1 Werl:0 Lippstadt:0 Arnsberg:1 Soest:1 Depot:1',
        'Dortmund:0 Lünen:1 Bochum:0 Essen:0 Hagen:1 Iserlohn:0 Menden:1 Depot:1',
        'Stage build:2 Stage build:2 Lights:2 Soundcheck:2 Catering:0 Doors open:2 Concert:2 Teardown:2',
      ],
      howto: 'Each card is one job: a delivery or pickup in a town, or a step of an event. Columns are time slots, rows are the two trucks and the event hall.',
      chip: { before: 'BEFORE · overlapping trips & missed windows', after: 'AFTER · every job on time', disrupted: 'DISRUPTED · re-routing…' },
    },
    tip: 'Tap any slot on the timetable to cancel it and watch the engine re-route.',
    disruption: { button: 'Truck breaks down', event: 'A truck broke down, so deliveries are at risk.', tap: 'You cancelled a slot, so a delivery has no vehicle.', fixed: 'Loads moved to other vehicles, still inside their time windows.' },
    short: '02 · Logistics & events',
    hex: '#fbbf24',
    tag: 'Use case 02 · B2B',
    title: 'Logistics, transport & events',
    lead: 'Vehicles, drivers, delivery windows and venues all compete for the same hours. Peryqo sequences routes and event slots so nothing waits and nothing clashes.',
    facts: [
      ['Inputs', 'Orders, delivery windows, fleet, driver shifts, venue and stage bookings'],
      ['Constraints', 'Time windows, vehicle capacity, driving-time limits, setup and teardown buffers'],
      ['Output', 'A route plan per vehicle and a clash-free event timetable'],
    ],
    metrics: [
      { label: 'Missed time windows', before: 7, after: 0, fmt: int },
      { label: 'Idle vehicle hours', before: 18, after: 4, fmt: int },
      { label: 'Fleet utilisation', before: 58, after: 87, fmt: pct },
    ],
  },
  student: {
    board: {
      title: 'MY WEEK',
      cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      rows: ['Morning', 'Midday', 'Afternoon', 'Evening'],
      legend: [['Study', '#c4b5fd'], ['Work', '#f9a8d4'], ['Travel', '#93c5fd'], ['Free time', '#86efac']],
      cells: [
        'Lecture:0 Train:2 Lecture:0 Train:2 Lecture:0 Sleep in:3 Revision:0',
        'Stats prep:0 Part-time job:1 Group work:0 Part-time job:1 Library:0 Brunch:3 Exam prep:0',
        'Part-time job:1 Part-time job:1 Stats prep:0 Part-time job:1 Train home:2 Hiking:3 Exam prep:0',
        'Gym:3 Study:0 Friends:3 Study:0 Party:3 Free:3 Plan week:0',
      ],
      howto: 'Each card is one block of your week: study, work, travel or free time. Columns are days, rows are parts of the day.',
      chip: { before: 'BEFORE · clashes & no free time', after: 'AFTER · a week that works', disrupted: 'DISRUPTED · adapting…' },
    },
    tip: 'Tap any block in your week to move it and watch the plan adapt.',
    disruption: { button: 'Exam moved forward', event: 'An exam moved forward a week, so study blocks clash.', tap: 'You blocked a slot, so something has to move.', fixed: 'Study time shifted and your free evenings protected.' },
    short: '03 · Student life',
    hex: '#a78bfa',
    tag: 'Use case 03 · B2C',
    title: 'Personal life optimization for students',
    lead: 'Exams, lectures, a part-time job, train times and a budget. Peryqo turns a chaotic week into a realistic plan — with room to breathe.',
    facts: [
      ['Inputs', 'Exam dates, lecture timetable, work shifts, commute and train times, monthly budget'],
      ['Constraints', 'Study hours per module, travel time, sleep, fixed work hours, spending limits'],
      ['Output', 'A weekly plan with study blocks, travel and protected free time'],
      ['Validation', 'Being tested with a survey among fellow students.'],
    ],
    metrics: [
      { label: 'Calendar clashes', before: 5, after: 0, fmt: int },
      { label: 'Study hours planned', before: 11, after: 22, fmt: int },
      { label: 'Free evenings', before: 1, after: 4, fmt: int },
    ],
  },
};

// Public link the QR code points to. On GitHub Pages the page's own address is used automatically.
// Elsewhere (e.g. a hosted preview) this link is used instead.
export const PUBLIC_URL = 'https://claude.ai/artifact/VdFEydB5mx1EtFJftVvCra';

// The guided step-by-step demo (approve / decline / choose). On GitHub Pages the relative journey.html is used.
export const JOURNEY_URL = 'https://claude.ai/artifact/SNykgbmU58wYMNMkhqgrkq';
