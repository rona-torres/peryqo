// Content for the guided demo (journey.html). All data is illustrative sample data.
// Cell format: "Title:cat" or "Title|Subtitle:cat". "-" is an empty slot.
// Option B / C are option A plus `overrides` ("row,col": cell). Clashes are listed explicitly with a reason.

export const LINKS = {
  // Used when the page is not running on GitHub Pages (there, relative links are used).
  world: 'https://claude.ai/artifact/VdFEydB5mx1EtFJftVvCra',
  journey: 'https://claude.ai/artifact/SNykgbmU58wYMNMkhqgrkq',
};

export const STEPS = ['Inputs', 'Options', 'Compare', 'Approve', 'Adapt'];

export const CASES = {
  hospital: {
    tab: 'Hospital rostering',
    accent: '#0f9f8f',
    who: 'Sophie, ward manager',
    inputs: 'Monday, 08:00. Sophie needs next week\'s roster for Ward A. Peryqo pulls in the staff list, qualifications, contracts and everyone\'s wishes.',
    boardTitle: 'Ward A roster',
    cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    rows: ['Early', 'Late', 'Night'],
    legend: [['Doctor', '#2dd4bf'], ['Nurse', '#7dd3fc'], ['Trainee', '#bef264']],
    base: [
      'Anna:1 Ben:0 Clara:1 Mara:1 Greta:1',
      'Farid:0 David:2 Elif:1 Jonas:0 Hiro:2',
      'Ina:1 Greta:1 Jonas:0 Ben:0 Clara:1',
    ],
    options: [
      { fit: 96, why: 'Every shift covered, all rest rules kept, 14 of 15 wishes met.', overrides: {}, clashes: [] },
      { fit: 89, why: 'Fewer weekend changes for the team, but Clara is double-booked.', overrides: { '1,0': 'Clara:1' },
        clashes: [{ cell: [1, 0], text: 'Clara is already on Ward B\'s Late shift on Monday.' }] },
      { fit: 74, why: 'Cheapest option on paper, but it borrows three people who already work on Ward B.', overrides: { '1,0': 'Clara:1', '2,2': 'Max:1', '0,4': 'Paul:0' },
        clashes: [
          { cell: [1, 0], text: 'Clara is already on Ward B\'s Late shift on Monday.' },
          { cell: [2, 2], text: 'Max works Ward B\'s Night shift on Wednesday.' },
          { cell: [0, 4], text: 'Paul is on Ward B\'s Early shift on Friday.' },
        ] },
    ],
    other: {
      title: 'Ward B roster',
      note: 'other schedule',
      cells: [
        'Lena:0 Tom:1 Sara:1 Ida:2 Paul:0',
        'Clara:1 Nora:1 Max:1 Lena:0 Tom:1',
        'Sara:1 Ida:2 Max:1 Nora:1 Tom:1',
      ],
    },
    publish: 'The roster is published to the team\'s phones, and everyone sees their shifts.',
    disruption: {
      cell: [2, 1], becomes: 'Greta|Sick:1', button: 'A nurse calls in sick',
      text: 'Tuesday, 06:40. Greta calls in sick for tonight\'s Night shift.',
      fixes: [
        { becomes: 'Ina:1', text: 'Ina covers it. She is off on Tuesday and has had 11 hours of rest.' },
        { becomes: 'Clara:1', text: 'Clara covers it. That is one extra shift for her this week.' },
      ],
    },
  },

  logistics: {
    tab: 'Logistics & events',
    accent: '#d97706',
    who: 'Mehmet, dispatcher',
    inputs: 'Friday morning. Mehmet plans the day: deliveries and pickups for two trucks, plus a concert setup in the event hall. Peryqo takes in the orders, time windows, driver rota and hall bookings.',
    boardTitle: 'Today\'s timetable',
    cols: ['08:00', '10:00', '12:00', '14:00', '16:00'],
    rows: ['Truck A', 'Truck B', 'Event hall'],
    legend: [['Delivery', '#fbbf24'], ['Pickup', '#fb923c'], ['Event', '#fde68a'], ['Break', '#e2e8f0']],
    base: [
      'Soest:0 Hamm:0 Unna:1 Break|Mia:3 Werl:0',
      'Dortmund:0 Bochum:0 Lünen:1 Hagen:1 Depot:1',
      'Crew call:2 Stage build:2 Lights:2 Soundcheck:2 Doors open:2',
    ],
    options: [
      { fit: 95, why: 'All jobs inside their time windows, legal breaks kept, 38 km less driving.', overrides: {}, clashes: [] },
      { fit: 90, why: 'Truck A finishes an hour earlier, but it drives through Mia\'s legal break.', overrides: { '0,3': 'Werl:0', '0,4': 'Depot:1' },
        clashes: [{ cell: [0, 3], text: 'Mia\'s legal driving break is at 14:00, so Truck A can\'t drive to Werl then.' }] },
      { fit: 71, why: 'Squeezes in one more delivery, but breaks three rules.', overrides: { '0,3': 'Werl:0', '0,4': 'Depot:1', '1,4': 'Iserlohn:0', '2,0': 'Stage build:2' },
        clashes: [
          { cell: [0, 3], text: 'Mia\'s legal driving break is at 14:00, so Truck A can\'t drive to Werl then.' },
          { cell: [1, 4], text: 'Iserlohn is a 50-minute round trip, but Jan\'s shift ends at 16:30.' },
          { cell: [2, 0], text: 'The hall is being cleaned until 10:00, so the stage can\'t go up yet.' },
        ] },
    ],
    other: {
      title: 'Driver & hall rota',
      note: 'other schedule',
      cells: [
        'Mia|Driving:4 Mia|Driving:4 Mia|Driving:4 Mia|Break:4 Mia|Driving:4',
        'Jan|Driving:4 Jan|Driving:4 Jan|Driving:4 Jan|Driving:4 Jan|Until 16:30:4',
        'Cleaning|Hall:4 - - - -',
      ],
    },
    publish: 'Routes go out to Mia\'s and Jan\'s phones, and the hall crew gets the event timeline.',
    disruption: {
      cell: [1, 2], becomes: 'Lünen|Truck B broke down:1', button: 'A truck breaks down',
      text: '11:30. Truck B breaks down before the Lünen pickup.',
      fixes: [
        { becomes: 'Lünen|By Truck A, 16:00:1', text: 'Truck A takes the Lünen pickup at 16:00, still inside the customer\'s time window.' },
        { becomes: 'Lünen|Partner van:1', text: 'A partner van collects it at 12:30. That is on time, but costs €45 extra.' },
      ],
    },
  },

  student: {
    tab: 'Student life',
    accent: '#7c3aed',
    who: 'Lea, business student',
    inputs: 'Sunday evening. Lea has lectures, a part-time job, a group project and the stats exam coming up. Peryqo reads her timetable, work shifts, train times and study goals.',
    boardTitle: 'Lea\'s week',
    cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    rows: ['Morning', 'Afternoon', 'Evening'],
    legend: [['Study', '#c4b5fd'], ['Work', '#f9a8d4'], ['Travel', '#93c5fd'], ['Free time', '#86efac']],
    base: [
      'Lecture:0 Train:2 Lecture:0 Library:0 Lecture:0',
      'Stats prep:0 Part-time job:1 Group work:0 Part-time job:1 Exam prep:0',
      'Gym:3 Study:0 Friends:3 Train home:2 Free:3',
    ],
    options: [
      { fit: 93, why: 'Eight hours of exam prep, every commitment kept, and two free evenings.', overrides: {}, clashes: [] },
      { fit: 85, why: 'More exam prep, but it lands on top of your Tuesday work shift.', overrides: { '1,1': 'Exam prep:0' },
        clashes: [{ cell: [1, 1], text: 'Tuesday afternoon is your shift at work.' }] },
      { fit: 70, why: 'Moves the gym to the morning and travels on Wednesday, which clashes with fixed dates.', overrides: { '1,1': 'Exam prep:0', '0,2': 'Gym:3', '1,2': 'Train:2' },
        clashes: [
          { cell: [1, 1], text: 'Tuesday afternoon is your shift at work.' },
          { cell: [0, 2], text: 'Wednesday morning has a compulsory lecture.' },
          { cell: [1, 2], text: 'Your project group meets on Wednesday afternoon.' },
        ] },
    ],
    other: {
      title: 'Fixed commitments',
      note: 'lectures, job & group',
      cells: [
        'Lecture|Compulsory:4 - Lecture|Compulsory:4 - Lecture|Compulsory:4',
        '- Job shift|Café:4 Group meeting|Project:4 Job shift|Café:4 -',
        '- - - - -',
      ],
    },
    publish: 'The plan syncs to Lea\'s calendar, with reminders before each block.',
    disruption: {
      cell: [1, 4], becomes: 'Stats exam|Moved here:0', button: 'The exam date moves',
      text: 'Email from the exam office: the stats exam moves to Friday afternoon.',
      fixes: [
        { cell: [2, 3], becomes: 'Exam prep:0', text: 'Thursday evening becomes exam prep. The trip home moves to Saturday.' },
        { cell: [2, 0], becomes: 'Exam prep:0', text: 'Monday\'s gym session becomes exam prep instead.' },
      ],
    },
  },
};
