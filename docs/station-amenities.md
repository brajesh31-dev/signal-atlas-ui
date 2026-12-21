# Station Amenities

`<atlas-station-amenities>` renders reports that you provide through its `amenities` property. Each record needs a distinct string `id` and a nonblank `name`. It may also include `where` text, `availability` (`available` or `unavailable`), a boolean `stepFree`, and `hours`: either `all-day` or an array of `{opens, closes}` objects. Times are integer minutes since station-local midnight. Provide the display's reference time through the `minute` property; the component does not read the visitor's clock.

Intervals include the opening minute and exclude the closing minute. A closing time smaller than the opening time is an overnight interval. This is a daily schedule, not date-specific operating information. Missing or invalid hours stay unknown. An explicit unavailable report overrides hours. Missing availability is unconfirmed, even when hours are supplied. The step-free filter includes only reports where `stepFree` is true.

The tile, fountain, and blue column are original decorative artwork. The checkboxes filter the reported listings; the count is announced to assistive technology. Native details keep expanded entries associated with their IDs as filters change. The disclosure marker turns in 150 ms, or immediately under reduced motion. The examples are fictional and make no live queries.
