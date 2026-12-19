# Security Policy

## Reporting a vulnerability

Please do **not** open a public issue. Use **Security → Report a vulnerability** on this repository, with a description, steps to reproduce and the likely impact. I'll acknowledge within 48 hours.

## What the deployed prototype does

- It is a static site: no API routes, no server-side code, no secrets and no environment variables.
- It makes no network calls at runtime. The only script that reaches the network is `npm run fetch:catalogue`, run by hand to refresh the catalogue.
- Nothing is collected or stored. The bag, orders and wishlist live in the page's memory and reset on refresh.

## Personal data

The shopper, the family profiles, the order history and the delivery address are fictional. There is no phone number or real account.

## Images

Product images and catalogue data are Myntra's (see `LICENSE`). This is a concept prototype, not affiliated with Myntra.
