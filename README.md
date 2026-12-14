# relay-console

An operations console for [webhook-relay](https://github.com/bbubertech/webhook-relay).
It shows where webhooks flow and where they are stuck, and turns the usual fixes
(retry, pause, rotate a secret) into one click.

**[Open the live demo](https://bbubertech.github.io/relay-console/?demo)**. It runs
entirely in the browser on a day of made-up traffic, with an outage on one destination.

![Service status: a board of sources and their destinations next to a network map, with one disruption](docs/screenshots/overview.png)

## What it does

- **Service status.** A board in the style of a transit status page: every source is a
  line, every destination a stop, each with good service, delays, disruption or
  suspended, worst first. A network map draws the same lines next to it.
- **Events.** Every accepted webhook, newest first, with source and type filters in
  the URL. Opening one shows each destination's delivery and the payload.
- **Deliveries.** The ones that gave up, the ones retrying, and the ones delivered.
  Select several and retry them together.
- **Routes.** Sources and their destinations. Add, edit, pause or delete a destination;
  rotate a source's secret. New secrets are shown once.
- **Jump anywhere** with <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd>, or <kbd>g</kbd> then
  <kbd>s</kbd>, <kbd>e</kbd>, <kbd>d</kbd> or <kbd>r</kbd>.

|                                                                               |                                                                                       |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| ![Event detail panel with deliveries and payload](docs/screenshots/event.png) | ![Deliveries that gave up, three selected for retry](docs/screenshots/deliveries.png) |
| ![Routes grouped by source with pause switches](docs/screenshots/routes.png)  | <img src="docs/screenshots/mobile.png" alt="Service status on a phone" width="260">   |

## Stack

- React 19, TypeScript (strict), Vite
- **TanStack Router** with Zod-validated search params, so every view has a URL
- **TanStack Query** for caching, polling and optimistic updates; **TanStack Table**
  and **TanStack Form**
- **React Aria Components** for the select, switch, fields and side panels: focus
  handling and keyboard support come from a tested library rather than hand-rolled code
- **visx** for the chart, **Motion** for the one animated moment, **cmdk** for the
  palette, **Sonner** for toasts
- **Mock Service Worker** for the demo and the tests
- Tailwind CSS 4 with design tokens; see [docs/design.md](docs/design.md)

## How it fits together

```
src/
  api/        client, Zod schemas, queries and mutations
  app/        connection, router, shell, palette, formatting
  overview/   status board, network map layout (pure functions) and its SVG
  events/     table and detail panel
  deliveries/ search params
  routing/    source and destination forms
  demo/       seeded demo world and MSW handlers
  ui/         small components on React Aria
```

Every response from the relay is parsed with Zod at the edge, so a relay on a
different version fails with a clear message instead of rendering `undefined`. The
cache is keyed by the relay's address, and disconnecting clears it, so nothing from one
relay can show up while looking at another.

## Running it

```bash
npm install
npm run dev
```

Choose **Use demo data**, or enter a relay's address and its `ADMIN_TOKEN`. The token
stays in this tab's session storage and is sent only to that relay. The relay needs to
allow the console's origin if they are served from different hosts.

## Tests

```bash
npm test
```

The tests render the whole app against the same mock handlers the demo uses: connecting,
the network map layout, URL filters, the event panel, bulk retry with a partial failure,
form validation from the browser and from the relay, and keyboard navigation. CI runs
lint, formatting, type checks, tests and a build on every push, and publishes the demo
to GitHub Pages.

## License

MIT
