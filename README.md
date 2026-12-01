# 4Core Performance Companion (Demo)

A full performance companion for 4Core members: scan cans, track everything you eat and drink, follow a structured training programme, get AI performance coaching, and unlock targeted member offers and rewards.

## Features

- **Scan & Rewards**: Scan serialized under-tab 4Core codes to bank lifetime points that never spend (free cans, Founders Package, quarterly raffle entries), with 16+ age verification and daily caps. Also supports food barcode scanning.
- **Goals & Fuel Tracking**: Mifflin-St Jeor daily calorie and macro targets (training-day vs rest-day), micronutrients, water quick-add, Open Food Facts search with UK food fallback, favourites, recents, saved meals, and 7-day nutrition and caffeine charts.
- **Training Coach**: Four goal-matched programmes with progression rules, full-screen workout logger (sets, weight, reps, RPE, rest timer, previous performance, PRs), estimated 1RM and volume progress, wearable readiness score, and per-session fuelling plans.
- **AI Performance Coach**: Streaming Gemini coach with daily 3-bullet briefings (plus rules-based fallback), "Log this" meal actions, and strict regulatory guardrails (caffeine caps, age gating, GB-authorised product claims, medical disclaimer).
- **Offers Engine & Push Notifications**: Rule-based member offers with countdowns, copyable codes, age and marketing-consent guardrails, in-app notification centre, simulated iOS-style push banners, quiet hours, Web Notification API support, and `?demo=1` investor controls.
- **UK GDPR Data Controls**: Explicit special-category health data consent in onboarding, separate opt-in marketing consent, one-click JSON data export, and full local data deletion in Profile.

## Local Development

```sh
bun install
bun run dev
```

Open `/today?demo=1` to access the live demo notification triggers.
