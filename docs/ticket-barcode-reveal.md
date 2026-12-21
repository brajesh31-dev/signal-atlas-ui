# Ticket Barcode Reveal

Open the reader window to see a supplied linear barcode with its matching, selectable text. Enter, Space, touch, and mouse operate the disclosure; Escape closes it and restores focus. Changing the input closes the window. The demo uses a fictional identifier; it does not validate a ticket or control access to sensitive data.

~~~js
import '@brajesh31-dev/atlas-ticket-barcode-reveal';
// encodedModules comes from your barcode generator or existing ticket data.
document.querySelector('atlas-ticket-barcode-reveal').ticket = {
  identifier:'DEMO1846', label:'Fictional demonstration barcode', modules:encodedModules
};
~~~

Use `<atlas-ticket-barcode-reveal></atlas-ticket-barcode-reveal>`. Supply the already-encoded bar/space modules as a binary string, 1 for ink and 0 for space, starting and ending with ink. The renderer adds blank space on both sides. It doesn't encode the identifier, verify that the blocks match the text, or establish that a given scanner or symbology will read it. The demonstration modules were generated with [bwip-js](https://github.com/metafloor/bwip-js); there is no runtime encoder dependency. The registry command applies after publication; see [local package installation](npm.md).
