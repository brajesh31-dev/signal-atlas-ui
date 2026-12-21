# Service Legend

Show and hide rail, shuttle, and transfer layers on an illustrative schematic. Symbols use pattern and shape as well as color, and a visible text summary names the layers. The schematic is not geographic or live routing.

Set `element.legend = {available?, visible?}` using the IDs `rail`, `shuttle`, and `transfer`. Unknown IDs are ignored. Unavailable choices remain visible but cannot be selected. Form reset restores the supplied visibility. A named enabled control submits a stable JSON array of visible IDs, including an empty array when the user explicitly hides every layer. Disabled controls are omitted. A selection dispatches one host change.

New layers appear with a brief settle motion; disabling motion does not change their state. The original enamel legend WebP is included in both package variants.
