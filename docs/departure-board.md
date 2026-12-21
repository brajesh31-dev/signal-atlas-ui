# Departure Board

This display reads a supplied schedule. It does not make network requests or silently substitute demo times for real departures.

- Supply up to 240 records with a unique `id`, `destination`, and scheduled `minute` (minutes from the start of the service day). `line`, `platform`, `estimatedMinute`, and `cancelled` are optional. A minute of 1440 starts the next day.
- Use the **Jump to** menu to go directly to a scheduled-time window, or use **Earlier** and **Later**. One user action commits one window, updates both navigation controls, and emits one `departurepagechange` with `{page, previous, total, visible}`. Event page numbers are one-based. The component's `page` getter is zero-based. Assigning a new schedule resets to the first window without firing the event.
- Reversing the direction reverses the flap rotation. Timings are 290 ms per row, with a 37 ms row stagger. Reduced motion leaves the same data and controls without the flap animation. The click sound runs only after a user commits a new window and can be muted on the board.
- Cancelled trains remain visibly labelled; a missing platform shows **TBA**. Estimates do not change the schedule's ordering. The window list uses scheduled times, not delayed ones.
- The cabinet photo and the existing flap plate are original project artwork. Neither carries timetable text; all times, labels, controls and status remain real HTML.

Run `python build-preview.py` followed by `python verify-departures.py` with Playwright Chromium installed. The browser checks cover forward and reverse paging, direct jumps, mute, focus, reduced motion, mobile layout, an empty schedule, cancellation and next-day display.
