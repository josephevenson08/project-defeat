---
type: module
layer: features
source: src/features/search/recentSearches.ts
lines: 27
generated: true
tags: [brain/architecture, layer/features]
---

# features.search.recentSearches

`src/features/search/recentSearches.ts` · **features** layer · 27 lines

From the top of the file:

> The last few things opened from the search, newest first, kept in this browser.
> 
> **Keys only, never names or places.** An entry is looked up in today's index each time, so a recent
> item always shows today's data, and one that has left the app simply stops being listed.

## Exports

**function** — `loadRecentSearches`, `rememberSearch`

## Imports

_None._

## Imported by

- [[features.search.SearchDialog]] — `src/features/search/SearchDialog.tsx`

## Concepts & phases

_None._

Up: [[Architecture Map]]

<!-- brain:manual -->

## Notes

_Anything you write below the marker above is kept when the brain is regenerated._
