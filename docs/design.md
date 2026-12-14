# Design notes

Relay console is for the person on call for
[webhook-relay](https://github.com/bbubertech/webhook-relay). They open it when
something is wrong, or to check that nothing is. The interface has one job: show
where traffic is flowing and where it is stuck, then make the fix one click away.

## Where the look comes from

A relay moves things from a few origins to many destinations on fixed routes. Public
transport has solved how to show that for a hundred years, so the console borrows
its signage instead of a generic dashboard kit:

- The home page is a **service status board**. Each source is a line, each destination
  a stop, and the status is said in the words people already know: good service,
  delays, disruption, suspended. "Disruption to Ledger" reads faster than "6 dead
  deliveries in 3 hours".
- Beside it, a **network map** draws the same thing: one coloured line per source,
  branching at 45° to its destinations. A stop with a problem changes shape as well as
  colour (a diamond for disruption, a dashed line when suspended), so it works without
  colour.
- The header is a black sign bar with white type, the way a platform sign is.

That map and board are the only decorated parts. Tables, forms and panels stay plain:
white sheets, one grey rule between rows, small radii, no shadows, no gradients.

## Colour

| Token     | Hex       | Use                                                      |
| --------- | --------- | -------------------------------------------------------- |
| ground    | `#F5F5F2` | Page background                                          |
| sheet     | `#FFFFFF` | Panels, tables, dialogs                                  |
| ink       | `#1B1B1D` | Text, the sign bar, primary buttons                      |
| muted     | `#66676C` | Secondary text                                           |
| route     | `#0B5CAD` | Links and focus rings                                    |
| ok        | `#127A55` | Good service, delivered                                  |
| warn      | `#A86400` | Delays, retrying                                         |
| fail      | `#C3261A` | Disruption, gave up                                      |
| metro 1–5 | various   | Source lines, given by slug so a source keeps its colour |

Status colours only describe delivery health, and never on their own: every marker
has a word next to it. Line colours only identify a source; they never mean good or
bad.

## Type

**Overpass** throughout, a typeface drawn after the US highway signage alphabet. It
was made to be read at a glance from a distance, which is what a status board asks of
it. Overpass Mono is used only for payloads and ids, which really are code.

## Motion

One moment: when the status page opens, the lines of the network map draw in from
their source. Nothing else moves on its own. Panels and drawers move only in answer
to the user. With reduced motion turned on, the map appears already drawn.
