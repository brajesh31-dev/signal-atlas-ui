# Route Compare

Set `routes` to exactly two complete route summaries. Each needs a nonempty `name`, integer `minutes` (0–1440), USD `cents` (0–1,000,000), and integer `transfers` (0–100). Invalid route pairs show an empty state instead of invented zeros. The component displays supplied prices only and does not query routing or payment systems.

Compare by time, fare, or transfers. For the selected metric, both bars start at zero and use the same upper bound: the larger of the two values. Zero-length bars are valid. Equal values show a tie; nothing is marked as the best route overall. The numeric data and differences are also shown as text.

The native radios support touch, click, and arrow keys. A user metric switch emits one `routecomparechange` event with `{metric,previous}`. Setting the route data does not emit that event. The bars resize in 340 ms, or update instantly when reduced motion is preferred. The original workprint is decorative and has no embedded data.
