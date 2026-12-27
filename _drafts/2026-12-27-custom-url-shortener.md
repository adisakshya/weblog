---
title: "How I Built a Custom URL Shortener with Express, MongoDB, Redis and Nginx — and What I'd Change Now"
date: 2026-12-27 12:00:00 +0530
author: "Adisakshya Chauhan"
tags: [express, mongodb, redis, nginx, docker, system-design]
excerpt: "A retrospective on a 2020 URL shortener: Express, MongoDB, a Redis redirect cache, Nginx and Docker Compose, plus what I would change now."
header:
  teaser: "https://raw.githubusercontent.com/adisakshya/weblog/static-assets/custom-url-shortener/meta/custom-url-shortener-hero.png"
  image: "https://raw.githubusercontent.com/adisakshya/weblog/static-assets/custom-url-shortener/meta/custom-url-shortener-hero.png"
---

![A flowing ribbon passes through an arch and becomes a glowing link, with abstract data stores behind it.](https://raw.githubusercontent.com/adisakshya/weblog/static-assets/custom-url-shortener/meta/custom-url-shortener-hero.png)

A URL shortener is the classic system-design exercise, so in 2020 I built one for real instead of just drawing boxes: an API to create short links, a store to keep them, a cache to resolve them fast, and a reverse proxy in front. The code is still on GitHub as [custom-url-shortener](https://github.com/adisakshya/custom-url-shortener).

Let's walk through how it was put together, and then, honestly, what I would change now. The repo has been effectively dormant since 2021, which makes it a useful time capsule: some choices hold up, and a few are exactly the kind of thing you only notice in hindsight.

## The architecture

Four pieces, run together with Docker Compose:

- **Express API** — the application server. It validates, creates, updates and deletes short URLs, and handles the redirect route.
- **MongoDB (via Mongoose)** — the store of record for short URLs.
- **Redis** — the redirect cache. Resolving a code reads from Redis, so the hot path never touches the database.
- **Nginx** — load-balancing and reverse-proxying in front of the app servers.

One confession up front: the README describes the project as "built using ExpressJS, MongoDB & Nginx" and never mentions Redis, even though the code and the Compose file use it for the most important path in the system. Documentation drift is real, and it's the first thing I'd fix.

## How a request flows

Creating a link goes through the application controller: the URL is validated, written to MongoDB through a small `dbInterface` layer, and set in Redis.

Resolving a link is the interesting path. `GET /:code` looks the code up in Redis and redirects. That is fast and simple, and it has a sharp edge we'll come back to: on a cache miss, it returns a 404.

The layout reflects its era. The app lives under `custom-url-shortner/application_server/` (yes, "shortner" — the spelling is in the paths, the package name, everywhere), and the Nginx config sits in `custom-url-shortner/nginx/nginx.conf`. There are tests too, endpoint and ping tests, which is more than many side projects manage.

## Running it

Local development was Docker-first: fork, clone, and `docker-compose up --build -d`. That command dates the project, since it is the Compose v1 spelling, and the README's example URL still has an empty port in it. The dependencies are a 2020–2021 snapshot as well. Later commits are Dependabot bumps, the last in October 2021.

Even the licence tells a story: `package.json` says ISC, while the repo `LICENSE` says MIT. Nobody was harmed, but it's the kind of inconsistency that accumulates when a project stops being maintained.

## What I'd change now

**1. Give the redirect a fallback.** This is the big one. Resolution depends on Redis with no MongoDB fallback in the redirect controller, so a cache flush or a restart without repopulation can 404 codes that exist perfectly well in the database. A cache should be an optimisation, not a single point of failure: on a miss, read through to MongoDB and repopulate Redis.

**2. Add the boring protections.** I found no auth, rate limiting or abuse control in the routes and controllers. For a personal experiment that's fine; for anything public, an open shortener is an invitation. Rate limits and some form of authentication would be table stakes now.

**3. Configuration from the environment.** Settings are hardcoded Docker-network values rather than env-first config. It worked because Compose made the network predictable, but it makes every other environment a code change.

**4. Keep the README honest.** Mention Redis. Fix the example URL. Use the current Compose command. The README is the front door, and right now it describes a slightly different house.

## Next Steps

If I picked this up again, the order would be: read-through cache fallback first, then rate limiting and auth, then env-based config and a dependency refresh, and only then new features. If you're building your own shortener as a learning project, I'd still recommend this shape — API, store, cache, proxy — because each piece teaches you something distinct. Just design the cache-miss path before you need it.

## Contribution

The code is on GitHub: [github.com/adisakshya/custom-url-shortener](https://github.com/adisakshya/custom-url-shortener). If you spot something else you'd change, or you've built the same thing differently, open an issue or a pull request, and if this retrospective was useful, share it with someone about to build their first shortener.
