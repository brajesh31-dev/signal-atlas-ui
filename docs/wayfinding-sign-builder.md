# Wayfinding Sign Builder

Compose a local sign face with a destination, optional second line and direction arrow. The component does not publish signage or validate physical routes.

Set `element.sign = {destination, detail, direction}`. Direction is `left`, `ahead` (default), `right`, or `down`. Destination and supporting lines have 48- and 55-character limits. Text is inserted literally, with whitespace normalized for the value and visual. A named form receives the JSON draft only while the destination is non-empty. Disabled or blank drafts are omitted, and form reset restores the original supplied values.

The arrow pivots on the sign rather than sliding the background. Labels remain readable and the accessible sign description updates along with the visible content. Reduced motion disables the pivot transition. The blank enamel sign WebP is included in both package variants.
