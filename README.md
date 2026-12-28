# Chicago Architecture Explorer

A mobile-first web app for discovering historic buildings while walking around Chicago. Tap **Use my location** (or type the nearest cross streets) and it lists every historic building within 400 m, nearest first: when it was built, who designed it, its architectural style and building type, and the City's official description where one exists.

Everything shown comes from City of Chicago records. Nothing is AI-generated.

See [STATUS.md](STATUS.md) for what's working, what's partial, and what's next.

## What it does

**Find where you are**
- GPS ("Use my location"), or cross streets such as `Milwaukee & Damen`, `LaSalle and Madison`, `18th / Halsted`, `MLK & 35th`
- Place names and addresses (`Wrigley Field`, `410 S Michigan`) also work

**See what's around you**
- A map with one marker per building, colored by its Historic Resources Survey rating; Chicago Landmarks have a dark outline
- A list sorted by distance, filterable to **Notable** buildings only (Chicago Landmarks, National Register listings, and Red/Orange survey ratings)
- Nearby National Register historic districts

**Tap a building** and its card opens in place, showing:
- for Chicago Landmarks: the official description, photo and links from the Commission on Chicago Landmarks
- for other buildings: a one- or two-sentence summary filled into a fixed template from the City's records, e.g. *"An Italianate commercial building constructed in the 1880s, designed by William Ohlhaber."*
- facts: address, year built, architect, style, building type, landmark designation date, National Register status, survey rating
- the City's style-guide explanation of each style and what to look for
- walking directions (opens Google Maps)

### Survey ratings

The Chicago Historic Resources Survey (1983-1995) rated about 17,000 pre-1940 buildings. The app shows every rating:

| Rating | Meaning |
|---|---|
| Red | Potentially significant to Chicago, Illinois, or the nation |
| Orange | Potentially significant to the surrounding community |
| Yellow | Relatively unaltered, part of a concentration of significant buildings |
| Yellow-Green | As Yellow, but covered in artificial siding at the time of the survey |
| Green | Slightly altered from its original condition |
| Purple | Extensively altered from its original condition |
| Blue | Built after 1940; too recent to evaluate |

## Data

### Sources

| Source | What it provides |
|---|---|
| [Individual Landmarks](https://data.cityofchicago.org/d/uct4-hrvh) | Chicago Landmarks: name, address, year, architect, designation date |
| [Historic Resources Survey – Red & Orange](https://data.cityofchicago.org/d/2u8t-236p) | ~9,300 Red/Orange survey buildings with locations |
| [Historic Resources Survey search](https://webapps1.chicago.gov/landmarksweb/search/home.htm) | The full survey (all ratings): style, architect, building type, historic name, rating. Not on the open data portal |
| [Building Footprints](https://data.cityofchicago.org/d/syp8-uezg) | Locations for survey buildings outside the Red/Orange dataset, matched by address |
| [Landmarks website](https://webapps1.chicago.gov/landmarksweb/web/listings.htm) | Official descriptions, photos and links |
| [Architectural Style Guide](https://webapps1.chicago.gov/landmarksweb/web/styles.htm) | Style summaries and characteristics |
| [National Register of Historic Places](https://data.cityofchicago.org/d/bqx3-yhry) | National Register / National Historic Landmark listings and districts |
| [Street center lines](https://data.cityofchicago.org/d/pr57-gg9e) | The cross-street geocoding index |

### How it's put together

The data is prebuilt by scripts and committed to the repo, so the app never queries the City's servers at runtime (they're often slow or down).

1. `fetchChrsDetails.mjs` reads the full survey from the City's search app and joins it to the open Red/Orange dataset by survey form number (zero-padded; the open data drops leading zeros), falling back to address on the same side of the street. With `--details` it also reads each building's detail page for its type and rating.
2. `locateSurveyBuildings.mjs` places survey buildings that aren't in the open dataset on their building footprint, by address. Footprint coordinates are converted from Illinois State Plane feet to latitude/longitude (`scripts/lib/stateplane.mjs`, accurate to ~1 mm against the City's own coordinates).
3. `fetchLandmarkDetails.mjs` collects official landmark descriptions, photos, styles and links (dead links are dropped).
4. `fetchStyles.mjs` collects the City's style guide and maps survey style names onto it.
5. `buildBuildings.mjs` merges everything into `public/data/buildings.json`, removing duplicates (a landmark and its survey record become one building).
6. `buildIntersections.mjs` builds `netlify/lib/intersections.json`: every point where two named streets meet, from the City's street center lines.

```bash
npm run data                # refresh survey, landmarks, styles and locations, then rebuild buildings.json
npm run data:details        # also re-read every survey detail page (~14,000 requests, a couple of hours; resumable)
npm run data:intersections  # rebuild the cross-street index
```

The scripts pause between requests to the City's servers and cache their progress in `scripts/.cache/` (not committed). Rebuild occasionally: new Chicago Landmarks are designated a few times a year.

### Coverage

About 14,600 buildings in all: 413 Chicago Landmarks, ~8,500 Red/Orange survey buildings, ~5,600 survey buildings with other ratings, and ~55 National Register listings not covered by either.

| Field | Share of buildings |
|---|---|
| Year or decade built | ~77% |
| Building type (e.g. 2-3 Flat, Church, Commercial) | ~66% |
| Architectural style | ~33% |
| Architect | ~26% |
| Official description + photo | 287 Chicago Landmarks |

Gaps are in the City's records themselves; the Yellow, Green and Purple buildings mostly have only an address, rating and decade. About 1,580 survey buildings have no building footprint at their address (most likely demolished or renumbered since the survey) and aren't shown. Footprint placement was checked against the Red/Orange buildings, which have City coordinates: 99% land within 30 m. The survey only covered buildings from before 1940, so newer buildings appear only if they're Chicago Landmarks, on the National Register, or rated Blue.

## Architecture

```
[React app] ── loads once ──▶ /data/buildings.json, styles.json, landmark-details.json
  ├─ cross streets / place ─▶ /api/geocode ─▶ intersection index → Mapbox (optional) → Nominatim
  ├─ GPS (browser)
  ├─ nearby search: local distance filter over buildings.json (no API calls)
  └─ tap a building: card expands in the list
        ├─ Chicago Landmark: official description, photo, links
        └─ otherwise: template summary from the facts
```

- **Front end:** Vite, React 18, Leaflet / react-leaflet, OpenStreetMap tiles. Components live in `src/components/`; data access, address parsing, ratings and summaries in `src/lib/`.
- **Server:** one Netlify Function, `netlify/functions/geocode.mjs` at `/api/geocode`, rate-limited to 30 requests per minute per IP.

## Running locally

```bash
cd chiarch
npm install
npm run dev     # http://localhost:5173, including /api/geocode
```

`npm run dev` serves the geocode function through a small Vite plugin, so you don't need the Netlify CLI. The rate limit only applies on Netlify.

### Environment variables

| Variable | Required? | Used for |
|---|---|---|
| `MAPBOX_TOKEN` | Optional | Place-name and address searches. Cross streets never need it; without it, those searches fall back to OpenStreetMap Nominatim |

On Netlify, set it in the site's environment settings (include the Deploy Previews scope). Locally, put it in `chiarch/.env` (gitignored).

## Deployment (Netlify)

`netlify.toml` sets the build command (`npm run build`), the publish directory (`dist`), Node 22, and the esbuild function bundler. The function declares its own path and rate limit in code. Pull requests get a Netlify Deploy Preview.

## Running costs

| Service | Free allowance | Use |
|---|---|---|
| Netlify | Free plan: 300 credits/month | Static site + 1 small function |
| OpenStreetMap tiles | Free under the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) (light use) | Map background |
| Mapbox (optional) | 100,000 requests/month | Place-name searches |
| Nominatim | Free; ~1 request/second policy | Fallback for place names |
| City of Chicago data | Free | Only when rebuilding the data |

For heavy traffic, switch the map to a tile provider with an API key, as the OpenStreetMap policy asks.

## License

The code is released under the [MIT License](LICENSE). The building data, descriptions and photos come from the City of Chicago and aren't covered by that license; see the [City's data portal terms](https://www.chicago.gov/city/en/narr/foia/data_disclaimer.html).
