# Station Bookmark

Use this control to offer riders three shortcuts to locations they already know.
Saving moves a station card into the first empty slot, and its yellow latch removes
the shortcut. Opening a filed card instead tells the host to show that station.
The control never navigates, writes to storage, or contacts an account service.

```html
<atlas-station-bookmark></atlas-station-bookmark>
```

Assign `stations` first: an array of `{id, label}` objects with unique lowercase
slug IDs. Then assign `bookmarks` to restore up to three known, distinct IDs. Read
`bookmarks` for a defensive copy. Host-driven assignments do not emit user events.
Updating the station list discards bookmarks that no longer point to a supplied
station. Listen for `atlas-bookmark-change` (with `detail.ids`) to persist edits
yourself, and `atlas-station-select` (with `detail.id` and `detail.label`) to open
a station. These are separate actions.

The original WebP is the housing rather than the text or tap target. Keyboard
users can reach every card and removal latch. After removal, focus moves to the
next latch or the station selector when the rack is empty. The final save places
focus on the newly filed card. Reduced-motion mode removes the insertion slide.
