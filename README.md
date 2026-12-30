# Women's cricket tours, 2022–2026

An interactive map of women's international cricket tours, May 2022 to December 2026 (series due to start by 31 December 2026): FTP series, series beyond the FTP, and A, Emerging and U19 tours.

## Run it

It's a static site with no build step.

- **GitHub Pages:** push these files to a repository, then go to Settings › Pages and pick the branch and the root folder.
- **Locally:** run `python3 -m http.server` in this folder and open http://localhost:8000. Opening `index.html` directly from disk won't load the data.

## Sharing

The address bar keeps the current filters, so a copied link opens the same view. **Save image** downloads the framed map with its title, numbers and key as a PNG.

## Files

- `index.html`, `app.js`: the page.
- `css/site.css`: the archive's shared stylesheet, unchanged. `css/tours.css`: this page's own rules, using the site's colour tokens apart from two line colours (navy and teal for A and U19), which are set at the top of the file. To put the page inside the archive, point the first link at the site's own copy of `site.css` and add the site header.
- `data/tours.json`: the data the map reads. `data/tours.csv` holds the same data for readers.
- `data/countries.json`: the map shapes (see below).

Map shapes are in `data/countries.json` (about 230 KB, 80 KB gzipped). They come from [world-atlas](https://github.com/topojson/world-atlas) 50m countries (Natural Earth), with the UK replaced by England, Wales, Scotland and Northern Ireland from Natural Earth's map units layer so the map can show cricket boards, and Antarctica removed.

D3 7.9.2 and topojson-client 3.1.0 load from jsDelivr at pinned versions with integrity (SRI) hashes. html-to-image 1.11.13 loads the same way, but only when someone clicks **Save image**. If you change a version, update its `integrity` hash too (`openssl dgst -sha384 -binary FILE | openssl base64 -A`).

## Editing the data

Each tour in `data/tours.json` has these fields:

| Field | Values |
|---|---|
| `level` | `Senior`, `A` (A and Emerging sides) or `U19` |
| `squad` | optional, `Emerging` for an Emerging side |
| `status` | `ftp` (in the FTP), `extra` (beyond it), `regional` (regional championship or multi-sport games, at any level), `cut` (not played) or `camp` (overseas internal camp) |
| `kind` | `bilateral`, `tri`, `tournament`, `academy` (visitors played academies, not the host's team) or `camp` |
| `host`, `guests` | team codes from `TEAMS` in `app.js` |
| `start` | `YYYY-MM-DD` |

Optional fields:

- `matches`, `formats`, `note`, `source`
- `sameTrip: true`: part of a visit that's already counted, so it isn't counted as a new trip.
- `ongoing: true`: being played now; shown as “now” in the tour list. Remove it once the series ends.

After editing `tours.json`, rebuild `tours.csv` so the two stay the same: `python3 tools/csv_from_json.py data/tours.json data/tours.csv`.

To add a team, add an entry to `TEAMS` in `app.js` with its map point (`ll`, as longitude, latitude) and ISO numeric country codes.

## Rebuilding the map shapes

Using Node, from an empty folder:

```sh
npm i world-atlas@2 topojson-client mapshaper
curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_map_units.geojson
```

Merge `countries-50m.json` (without ids `010` and `826`) with the four `GU_A3` units `ENG`, `WLS`, `SCT`, `NIR` given ids `GB-ENG`, `GB-WLS`, `GB-SCT`, `GB-NIR`, then:

```sh
npx mapshaper merged.geojson -rename-layers countries -simplify 25% keep-shapes -clean -o format=topojson quantization=1e5 id-field=id countries.json
```

## Before publishing

In `index.html`, fill in the commented-out `canonical`, `og:url` and `og:image` tags once the page has its address. A 1200×630 PNG made with **Save image** works as the preview picture.

## Extra and cut series tab

The second tab is worked out from `data/tours.json` (senior `extra` and `cut` bilateral and tri-series, counted for FTP teams only), so it updates with the data. The map's filters don't change it. A link ending `&v=series` opens it.
