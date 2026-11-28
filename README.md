# Peryqo: 3D concept prototype of a scheduling & optimization engine

**▶ Live demo: https://GITHUB_USER.github.io/peryqo/**

![Peryqo, hospital rostering view after optimization](docs/hospital.png)

Peryqo is a startup concept from our **Entrepreneurship & Innovation** course: one optimization engine that turns messy schedules into clean, conflict-free plans. The same engine serves three markets:

| # | Use case | Segment | What Peryqo plans |
|---|----------|---------|---------------------|
| 01 | **Hospital & clinic staff rostering** | B2B | Weekly shift rosters that respect rest times, qualifications and staff wishes |
| 02 | **Logistics, transport & events** | B2B | Vehicle routes, delivery windows and clash-free event timetables |
| 03 | **Personal life optimization for students** | B2C | A realistic week around exams, lectures, part-time work, travel and budget |

Hospital rostering came out as the strongest use case in our evaluation. The student use case is being validated with a survey among fellow students.

## What the prototype shows

The course asks for *conceptual* prototypes (wireframes, cardboard or Lego models), not finished products. This is the digital equivalent of a cardboard model: a 3D scene you can explore in the browser that explains the idea and its value in under a minute.

- **Labelled schedule boards:** every card shows who or what it is (e.g. *Anna · Nurse*, *Soest · Delivery*, *Stats prep · Study*), with days, shifts, vehicles or times as row and column headings, a colour legend and a BEFORE/AFTER tag.
- **Optimization core** in the centre. Data flows in from each use case (coloured particles) and optimized plans flow back (white particles).
- **Three islands**, one per use case, each with a floating schedule board.
- **Run optimization** turns a scrambled board full of red conflicts into a clean plan, and the KPIs count up from "before" to "after".
- **Break the plan:** once a plan is ready, trigger a real-world disruption (*nurse calls in sick*, *truck breaks down*, *exam moved forward*) or tap any slot on the board to knock it out. The engine re-plans on its own, and the KPIs dip and recover.
- **Open on your phone:** a built-in QR code lets visitors, for example in a pitch audience, scan it and try the prototype on their own phone.
- Works on desktop and mobile. You can deep-link to a use case: `#hospital`, `#logistics`, `#student`.
- Keyboard: `1` `2` `3` jump to a use case, `0`/`Esc` returns to the overview, `Space` runs the optimization (or triggers a disruption once optimized).

> The numbers are simulated for illustration. No real solver runs behind this prototype.

| Overview | Logistics timetable | Student week |
|---|---|---|
| ![Overview](docs/overview.png) | ![Logistics](docs/logistics.png) | ![Student](docs/student.png) |

## Tech

- **Three.js** (WebGL) for the 3D scene, built entirely from code with no 3D model files
- `OrbitControls` for camera interaction, `CSS2DRenderer` for the clickable 3D labels
- Plain HTML, CSS and ES modules with no build step and no framework
- Hosted on **GitHub Pages**
- Respects `prefers-reduced-motion`

## Project structure

```
index.html        page layout and UI panel
css/style.css     styling (desktop and mobile)
js/main.js        3D scene, animations, camera, interaction
js/content.js     all texts and KPI values (edit here to change the copy)
vendor/           Three.js r160 (MIT licence)
docs/             screenshots for this README
```

## Run locally

ES modules need a local web server (opening the file directly won't work):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Team

- **Rona Torres**: concept, use-case research, prototype
- **Sven Chatfield**: concept, use-case research

Built for the Entrepreneurship & Innovation module, Business Administration with Informatics, Fachhochschule Südwestfalen (Soest), winter semester 2026/27.
