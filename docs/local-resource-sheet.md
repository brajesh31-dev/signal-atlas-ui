# Local Resource Sheet

Display site-managed station links in three native disclosures. Use
`station`, `access`, or `help` as the category; groups with no links are omitted.
The kinds refer to information, accessibility, and help or service updates.

```js
sheet.resources = [{
  id: 'entrance',
  category: 'station',
  label: 'Find a station entrance',
  note: 'Map and entrance directions',
  href: '#station-entrance'
}];
```

Supply an HTTPS URL without embedded credentials, or a same-page lowercase
fragment. Resources are plain text and links, not HTML. Opening a leaflet does
not open a link or fetch data; a rider chooses a specific destination.
The example links lead to other demo components, not live transit information.
The standard disclosure marker, labels, and focus are usable without the
photograph or motion; reduced-motion mode presents an open leaflet immediately.
