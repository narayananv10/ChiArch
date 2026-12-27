# Project Status

_Last updated: 2026-12-27_

An honest snapshot of where the Chicago Architecture Explorer stands. Update it as things change.

## Goal

A phone-friendly companion for walking around Chicago: when you see an interesting building, tap "Use my location" (or enter cross streets) and get every historic building nearby with **when it was built, who designed it, its architectural style**, and some context.

## Working (on the `data-enrichment` branch)

**Finding where you are**
- Cross-street geocoding from a prebuilt index of City street center lines: instant, free, and handles diagonal streets (e.g. Milwaukee & Damen)
- Place names and addresses through Mapbox (optional), then Nominatim, bounded to Chicago
- GPS location, with clear messages when permission is denied

**Data**
- ~14,600 prebuilt, de-duplicated buildings, searched locally in well under a second with no runtime calls to the City's API
- Every Historic Resources Survey rating, not just Red and Orange: Yellow, Yellow-Green, Green, Purple and Blue buildings come from the City's survey search app and are placed on their Building Footprint by address
  - Footprint placement reproduces the City's own coordinates for 99% of the Red/Orange buildings (within 30 m)
  - New survey buildings that turn out to be open-dataset rows (same street, overlapping address, nearby) are merged rather than duplicated
- Style, architect, building type and historic name from the survey search app, joined by form number or address
- Official descriptions and photos for 287 Chicago Landmarks, with "More information" links (checked to still work)
- City style-guide summaries and characteristics for 24 styles
- National Register / National Historic Landmark status, plus nearby NR districts
- Template summary for every non-landmark building, built from City records (no AI, no API calls, no running cost)

**Interface**
- Tapping a building opens its details inside its card in the list (tap again to close); tapping a map marker opens that card
- Map markers colored by survey rating, with a map key; Chicago Landmarks outlined
- "Notable" filter: Chicago Landmarks, National Register listings, and Red/Orange buildings
- Badges, a facts grid, collapsible style explainers, and a walking-directions link
- Light and dark mode; map beside the list on wide screens; pinch-zoom allowed
- The geocode function validates input, is rate-limited per IP, and returns clear errors; `npm run dev` runs it locally
- Tested end to end in headless Chrome at phone size (search, open/close cards, filter, light and dark) and on desktop

## Partial / known gaps

| Area | Detail |
|---|---|
| Coverage | Year is known for ~77% of buildings, building type ~66%, style ~33%, architect ~26%. The City never recorded them for the rest. The Yellow/Green/Purple buildings are thinnest: most have only an address, rating and decade. |
| Unplaced survey buildings | ~1,580 survey buildings have no Building Footprint at their address (most likely demolished or renumbered since the 1980s-90s survey), so they aren't shown. |
| Shared footprints | Some attached row houses share one footprint, so their markers sit on the same spot. The list still shows each one. |
| Long lists | Dense neighborhoods can return 200+ buildings within 400 m. The Notable filter narrows them. |
| Post-1940 buildings | Only shown if they're Chicago Landmarks, on the National Register, or rated Blue in the survey. |
| Landmarks without descriptions | 30 Landmarks site pages (mostly bridges, monuments and some Bronzeville buildings) don't match a dataset record. |
| Districts | NR districts are matched by bounding box, so "nearby" is approximate. Chicago Landmark Districts aren't included yet. |
| Two crossings | If two streets cross in more than one place, the geocoder returns the first. |
| Netlify rate limit untested | The geocode rate limit only runs on Netlify; it needs a deploy preview to verify. |
| Photos | Loaded directly from the City's server (allowed today, but could change). |
| Map tiles | Standard OpenStreetMap tiles: fine for light use, but heavy traffic should switch to a provider with an API key. |

## Not built

- Offline support / service worker (the data files would cache well, which makes this a good next step)
- Tests in the repo (only ad-hoc scripts so far)

## Next up

1. Test the Netlify deploy preview on a phone (real GPS, rate limit)
2. Offline support
3. Chicago Landmark Districts and Landmark Designation Report links
