# Transfer Clock

Use a walking-time estimate to see whether a connection leaves enough time. This component does not know station conditions or receive live departure data.

Set `estimate` to an object with whole-minute `departure` (0–60), `walk` (0–60) and `buffer` (0–30) values. `summary` is null while an input is invalid; otherwise it adds `needed`, `remaining` and `fits` to those values. A user edit commits one `transferestimate` event on input change when all three values are valid. Setting the property does not emit it.

The blue hand represents minutes available. The shorter burnt-orange hand represents walking time plus buffer. When more than 60 minutes are needed, the dial scale changes to 90. The total and sign are always given in text; equal times read **Just enough time**. Hands rotate over 380 ms and switch instantly with reduced motion. There is no sound. The original photographic dial provides material only; numbers and needles are rendered from the actual values.
