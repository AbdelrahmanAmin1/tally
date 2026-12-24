# Tally

Your whole life, counted. Tally is a personal dashboard that keeps track of your health, money, goals, mood, focus and reading, and does the maths for you: how much you can spend today, whether a goal is ahead or behind, when a savings jar will be full, how many pages a day finish your reading goal.

![Tally on a laptop](docs/desktop-today.jpg)

<p>
  <img src="docs/phone-today-light.jpg" width="31%" alt="Today in light mode on a phone" />
  <img src="docs/phone-health.jpg" width="31%" alt="Health on a phone" />
  <img src="docs/phone-mind.jpg" width="31%" alt="Mind on a phone" />
</p>

## What's inside

| Screen | What you can do |
| --- | --- |
| **Today** | A sky that follows the real time of day, a short briefing of what needs you, tap-to-log water, steps, mood, spending and focus, your tasks by morning, afternoon and evening, habits, and **Ask Tally** for answers from your own numbers |
| **Health** | Readiness score, calories and macros, a water bottle that fills, sleep gauge and bedtime rhythm, a step hill, workouts this week, supplements, and "days without" streaks with medals |
| **Money** | Where the month went, how much you can spend per day for the rest of the month, pace against your budget, day-by-day spending, savings jars with a finish date, and every payment |
| **Goals** | The year in weeks, a mountain you climb with one flag per goal, ahead/behind pace for each goal, and a life-balance wheel across seven areas of life |
| **Mind** | Mood and energy check-in, a focus timer that plants a flower for every finished session, a year in pixels, and reading with a goal, a shelf and a finish date |
| **Me** | Life in numbers (days alive, heartbeats, full moons…), profile, targets, 10 colour themes, light/dark, sidebar or floating dock, your lists, and backup/restore |

## How the numbers are worked out

| Number | Calculation |
| --- | --- |
| **Readiness** | 50% last night's sleep against your sleep target, 30% how you feel (energy slider, or mood), 20% how steady your bedtime has been over the last week |
| **Yours to spend a day** | (monthly budget − spent so far) ÷ days left in the month, today included |
| **Budget pace** | Spending compared with an even pace (budget × day of month ÷ days in month); within 8% counts as on pace |
| **Jar finish date** | Average monthly deposits over the last 90 days, projected forward. With a deadline: the monthly amount needed to make it |
| **Goal pace** | Progress (ticked steps, or current ÷ target) compared with time elapsed between the day you set it and its deadline |
| **Reading catch-up** | Pages left in your current book plus an average-length book for each remaining book, divided by days left in the year |
| **Life balance** | For each area: habit completion over two weeks, goal pace, and area signals (sleep, steps and water for Health; budget pace for Money; mood for Mind) |
| **Calories estimate** | Mifflin–St Jeor from height, weight, age and activity |
| **Life in numbers** | From your birthday; heartbeats and breaths use everyday averages (80 and 16 a minute), so they're estimates |

## Your data

Everything is saved in your browser's local storage on your device. There's no account and no server. Use **Me → Download backup** now and then, and **Restore a backup** to move to another device.

## Run it

```bash
npm install
npm run dev          # local development
npm run build        # type-check and build to dist/
npm run build:single # one self-contained index.html in dist-single/
```

Handy links while developing:

- `/?demo=Luna` opens a fresh install filled with sample data
- `/?theme=aurora&mode=light&nav=dock` picks the look (`theme`: golden, aurora, twilight, bluehour, rose, mars, lagoon, meadow, saffron, moonstone)

## Install it on your phone

Tally is a web app you can add to your home screen. Host the `dist/` folder anywhere static (GitHub Pages, Netlify, Vercel, Cloudflare Pages), open it on your phone, then choose **Add to Home Screen**. It works offline after the first visit.

GitHub Pages: the included workflow deploys on every push to `main` once the repository is public (or on a plan that allows Pages for private repositories). Turn it on in **Settings → Pages → Source: GitHub Actions**.

## Built with

React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Zustand, date-fns and Lucide icons. Type: Newsreader for numbers and headings, Alexandria for everything else (it covers Arabic too).

```
src/
  lib/          calculations, dates, formatting, the sky, sample data, Ask Tally
  store/        data types and the saved store
  components/   UI kit, charts and the illustrations (sky, bottle, jar, mountain, garden, shelf…)
  screens/      Today, Health, Money, Goals, Mind, Me, onboarding and the add/edit sheets
  shell/        sidebar, floating dock and layout
```

## Next up

- Family: birthdays, a chore wheel and plants to water
- A weekly review
- Reminders
- Syncing between devices
- Ask Tally powered by Claude, with your own API key
- Arabic and right-to-left layout
