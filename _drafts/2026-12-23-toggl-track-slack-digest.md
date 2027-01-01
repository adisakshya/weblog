---
title: "How to Send a Weekly Toggl Track Digest to Slack with Python and GitHub Actions"
date: 2026-12-23 12:00:00 +0530
author: "Adisakshya Chauhan"
tags: [python, github-actions, slack, toggl-track, automation]
excerpt: "A stateless Python job that fetches Toggl Track entries, aggregates hours by project, tag and day, and posts a weekly Slack digest."
header:
  teaser: "https://raw.githubusercontent.com/adisakshya/weblog/static-assets/toggl-track-slack-digest/meta/toggl-slack-digest-hero.png"
  image: "https://raw.githubusercontent.com/adisakshya/weblog/static-assets/toggl-track-slack-digest/meta/toggl-slack-digest-hero.png"
---

![Time entries flow through an automated process into a summarized chat message.](https://raw.githubusercontent.com/adisakshya/weblog/static-assets/toggl-track-slack-digest/meta/toggl-slack-digest-hero.png)

Tracking time is easy. Looking at where the time actually went is the part we skip. Toggl Track already has the entries, and Slack is already where we look every day — so let's connect the two with a small job that posts a weekly digest for us.

We'll build a stateless Python script that fetches Toggl Track entries for the last N days, aggregates them, and posts the result to Slack through an Incoming Webhook. The full code is in the [toggl-track-slack-digest](https://github.com/adisakshya/toggl-track-slack-digest) repo, and we'll walk through how it works and how to run it yourself.

## What the digest contains

Each digest is aggregate-only — no per-entry detail. It includes:

- Total hours for the period
- Hours per project and per tag, with each one's share of the total
- Per-day totals
- Entry counts and the average per day
- An anomaly flag when a day crosses a configurable threshold

The message is formatted with Slack Block Kit, and it also carries a complete plain-text fallback. That fallback matters more than it sounds: if an LLM reads the channel later to summarise patterns, it gets the full data as text instead of having to reconstruct it from blocks.

## Prerequisites

- Python 3.11 or later
- A Toggl Track account and API token
- A Slack workspace where you can create an Incoming Webhook
- A GitHub account, if you want the scheduled run

The project itself is deliberately small: Python, `requests`, and `python-dotenv`. That's it.

## Step 1: How the flow works

The job does five things, in order:

1. Loads its configuration from environment variables.
2. Computes the trailing date range in the configured timezone.
3. Fetches time entries and projects from the Toggl API (v9).
4. Optionally filters to specific projects, after the fetch.
5. Formats the Block Kit message plus the plain-text fallback, and posts it to the webhook.

There is no dry-run switch. `make run` and a manual workflow dispatch both fetch real data and post to the configured Slack channel. To preview formatting safely, call the formatter with invented fixture data and no live credentials, as the test suite does.

There is no database and no state to maintain. Every run recomputes the digest from Toggl for the trailing window ending now. A missed run is not replayed for its exact original window: running it again produces the digest for the most recent N days.

## What a digest looks like

Here is an example using entirely made-up numbers over a 7-day period:

| Project | Hours | Entries | Share of total |
|---|---|---|---|
| Beacon Docs | 4h | 2 | 50% |
| Harbor Build | 3h | 2 | 37.5% |
| Cedar Lab | 1h | 1 | 12.5% |

That is 8h across 5 entries, or about 1.14h per day over 7 days.

## Step 2: Configure it

You'll need two secrets and one variable:

| Name | Kind | Purpose |
|---|---|---|
| `TOGGL_API_TOKEN` | Secret | Authenticates against the Toggl API |
| `SLACK_WEBHOOK_URL` | Secret | Where the digest is posted |
| `TOGGL_WORKSPACE_ID` | Variable | Which Toggl workspace to read |

And a few optional settings with sensible defaults: `DIGEST_PERIOD_DAYS=7`, `TOGGL_PROJECT_IDS` (empty means all projects), `TIMEZONE=UTC`, and `ANOMALY_THRESHOLD_HOURS=16`.

To run it locally, copy `.env.example` to `.env`, fill in your values, and use `make run`. `make test` and `make lint` cover the checks; the test suite has four pytest files covering config, dates, the formatter, and the Toggl client.

## Step 3: Schedule it with GitHub Actions

A cron workflow ([`weekly_digest.yml`](https://github.com/adisakshya/toggl-track-slack-digest/blob/master/.github/workflows/weekly_digest.yml)) runs the digest every Monday at 08:00 UTC (`0 8 * * 1`), and you can also trigger it manually with workflow dispatch.

One detail worth stealing: GitHub disables scheduled workflows after 60 days of inactivity in public repos. The workflow includes a keepalive that commits a timestamp marker at 45 days, so the schedule doesn't quietly switch itself off. That keepalive was its own small pull request — the kind of boring fix that saves you from wondering, two months later, why the digest stopped arriving.

## Limits to know before you rely on it

A few constraints shaped the design, and they're worth knowing up front:

- **Toggl rate limits.** The API allows 1 request per second overall and 30 per hour on the `/me/*` endpoints. The client throttles itself and retries on `429` with backoff, honouring `Retry-After`.
- **Lookback and truncation.** The entries endpoint looks back roughly three months and caps a call at 1000 entries, which can silently truncate. Rather than post a wrong digest, the job fails with an error when a call returns 1000 or more entries. That check runs before project filtering, so setting `TOGGL_PROJECT_IDS` alone will not get you under the cap. Shorten `DIGEST_PERIOD_DAYS` instead.
- **Slack's 50-block cap.** A very detailed digest can exceed it, so blocks are trimmed with a truncation notice — while the plain-text fallback keeps the complete data.
- **Webhooks are one-way.** An Incoming Webhook can only post plain messages. It can't add reactions, reply in threads, or use richer bot features, and the digest doesn't thread its output. If you need those, you'll need a bot token and OAuth instead.

## Next Steps

Fork the repo, set the two secrets and the workspace variable, and run the workflow manually once to see your first digest. From there, the obvious extensions are a per-person breakdown for a team workspace, or feeding the plain-text fallback to an LLM for a short written summary of the week.

## Contribution

The code is open source under the MIT licence: [github.com/adisakshya/toggl-track-slack-digest](https://github.com/adisakshya/toggl-track-slack-digest). If you build on it, find a bug, or have a better way to handle any of the limits above, open an issue or a pull request — and if this was useful, share it with someone whose Toggl reports nobody reads.
