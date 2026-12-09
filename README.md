# relay-console

An operations console for [webhook-relay](https://github.com/bbubertech/webhook-relay).
It shows where webhooks flow and where they are stuck, and turns the usual fixes into
one click.

Work in progress.

## Stack

- React 19, TypeScript (strict), Vite
- TanStack Router and TanStack Query; every API response is parsed with Zod
- React Aria Components for accessible form fields
- Mock Service Worker for the demo mode and the tests
- Tailwind CSS 4 with design tokens; see [docs/design.md](docs/design.md)
- Vitest and Testing Library; ESLint and Prettier on GitHub Actions

## Running locally

```bash
npm install
npm run dev
```

Choose **Use demo data** to explore a day of made-up traffic without a relay. The demo
is a Mock Service Worker that answers like webhook-relay's admin API, including its
status codes and validation errors.

To use a real relay, enter its address and `ADMIN_TOKEN`. The token stays in this
tab's session storage and is sent only to that relay.
