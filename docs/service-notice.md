# Service Notice: detour shutter

The line picker is the source of truth. An affected line with an explanation or
alternative has a shutter; a running line doesn't offer a fake action. The
illustrated stops are optional labels, not a map or a live feed.

- **Pull:** the enamel handle and slats follow the pointer after 6 px of movement.
  Release beyond 52% of travel to open. Pull back above the threshold to close.
- **Reverse or cancel:** a short release settles to the nearest stop; pointer
  cancellation or Escape during a drag restores the last committed state.
  Escape outside a drag closes the open notice and returns focus to the handle.
- **Read:** the map traces the alternate route and the text below gives the
  replacement instructions. Use the button with a tap or Enter, or use the
  Up/Down keys with the handle focused. Reduced motion keeps the same states
  without transitions.
- **Sound:** optional, synthesized locally. No sound before interaction and
  no contact cues for a cancelled drag.
- **Integration:** set `notice` with `scope`, `updated`, and up to 12 `services`.
  Include `route: [start, destination, alternateStop]` if a service has an
  alternative and named stops. Read the open service via `activeService`.
  `servicechange` bubbles once per committed change with `{ service, previous }`.

The enamel surround and handle are local WebP assets. The route diagram is SVG,
so it can follow the state rather than showing a static picture.
