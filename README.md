# Rum Nomads

Sleep under the Wadi Rum stars, then ride out at sunrise.

**Live demo:** [English](https://naderdweik.github.io/rum-nomads/) · [العربية](https://naderdweik.github.io/rum-nomads/ar/)

> **Concept project.** Rum Nomads is a fictional business, not a real client. This site was designed and built as a portfolio piece by Nibnee.

![Rum Nomads, English version](screenshots/en.webp)

<details>
<summary>Arabic version</summary>

![Rum Nomads, Arabic version](screenshots/ar.webp)

</details>

## The brief (fictional)

Desert stays were booked through long WhatsApp threads. Guests could not see which nights were free, what a weekend would cost, or how a jeep tour or balloon ride changed the total. Moon phases decided the trip, and nobody could check them.

## The solution

A sunset-toned bilingual site with a night-by-night stay booking (weekend rates, tent types, sold-out nights), a live tour add-on total, a stargazing planner that works out the moon phase for your dates, and a saved “My trip” itinerary.

## Features

- Night-by-night stays with weekend rates
- Availability calendar with sold-out nights
- Tour add-ons with a live total
- Stargazing planner using real moon phases
- Saved “My trip” itinerary

## Pages

Home · Stay · Tours · Stargazing · My trip

## Built with

- [Astro](https://astro.build) and TypeScript
- English (`/`) and right-to-left Arabic (`/ar`)

## Run it locally

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static build in dist/
```

## Code layout

- `src/site/`: the website itself: page sections, content in both languages, and artwork
- `src/layouts/Shell.astro`: HTML shell, photo credits and language switch
- `src/pages/`: the English and Arabic routes

Photos are from [Unsplash](https://unsplash.com), loaded from its CDN, with photographers credited in the site footer.
