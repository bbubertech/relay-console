# Design notes

Relay console is for the person on call for
[webhook-relay](https://github.com/bbubertech/webhook-relay). They open it when
something is wrong, or to check that nothing is. The interface has one job: show
where traffic is flowing and where it is stuck, then make the fix one click away.

## The one bold thing

The overview is a **route map**: sources on the left, destinations on the right, and a
line for every route between them. Line weight follows volume; colour follows health.
That map is the only decorated element in the product. Everything else is quiet:
hairlines, white sheets, no shadows, no gradients.

## Colour

| Token  | Hex       | Use                                                                 |
| ------ | --------- | ------------------------------------------------------------------- |
| ground | `#E9ECE8` | Page background, a cool sage grey                                   |
| sheet  | `#FAFBF9` | Panels, tables, dialogs                                             |
| ink    | `#121719` | Text and primary buttons                                            |
| muted  | `#5F6B6D` | Secondary text                                                      |
| route  | `#2D4BD1` | Routes, links, focus rings. Only things that move or lead somewhere |
| ok     | `#1D8160` | Delivered                                                           |
| warn   | `#B97F03` | Retrying                                                            |
| fail   | `#C93A22` | Gave up                                                             |

Signal colours only ever describe delivery outcomes, and never on their own: every
lamp has a word next to it, or a visually hidden one where the column already says
it.

## Type

- **Bricolage Grotesque** for headings and large numbers. Its slightly irregular
  shapes keep a data-heavy screen from looking like every other dashboard.
- **Instrument Sans** for everything else, at 15 px with a 1.2 scale.
- **JetBrains Mono** only for payloads and ids, which really are code.

Headlines are sentences that say what is going on ("3 deliveries gave up in the last
hour"), not labels.

## Motion

One orchestrated moment: on the route map, small pulses travel along each route at a
rate that follows its traffic. Nothing else animates on its own. Panels and drawers
move only in answer to the user. With reduced motion turned on, the pulses stop and
the lines stay.
