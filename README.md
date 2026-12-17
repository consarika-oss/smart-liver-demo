# SMART LIVER public demo

This repository publishes the SMART LIVER research-dashboard prototype as a mobile-friendly progressive web app:

**https://consarika-oss.github.io/smart-liver-demo/**

On Android, open the link in Chrome and choose **Install app** or **Add to Home screen**. On iPhone, open it in Safari and choose **Share → Add to Home Screen**.

## Demo data and privacy

This is a public demonstration only. It uses synthetic sample records; participant entries added in the demo stay in that browser's local storage and are not sent to a clinic. Do not enter real patient information.

The demo is not clinically validated and does not provide diagnosis, treatment, or emergency monitoring. Real research use requires institutional approval, participant consent, authentication, secure storage and transmission, audit logging, and clinical/privacy review.

## Run locally

```bash
cd dashboard
npm ci
npm run dev
```

GitHub Pages is built and deployed automatically when changes are pushed to `main`.
