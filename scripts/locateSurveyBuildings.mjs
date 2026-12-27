// Builds data/chrs-locations.json: map coordinates for Historic Resources
// Survey buildings that aren't in the open Red & Orange dataset (Yellow,
// Green, Purple, etc.), by matching their address to the City's Building
// Footprints dataset (data.cityofchicago.org syp8-uezg, ~820k buildings).
//
// Needs data/chrs-details.json from fetchChrsDetails.mjs.
// Usage (from chiarch/): node scripts/locateSurveyBuildings.mjs

import fs from 'node:fs';
import path from 'node:path';
import { parseAddress, streetKey, streetType, typesConflict } from '../src/lib/address.js';
import { statePlaneToLatLng } from './lib/stateplane.mjs';

const DATASET = 'https://data.cityofchicago.org/resource/syp8-uezg.json';
const CHRS_DETAILS = path.join(process.cwd(), 'data/chrs-details.json');
const CACHE = path.join(process.cwd(), 'scripts/.cache/footprints-typed.json');
const OUT = path.join(process.cwd(), 'data/chrs-locations.json');
const PAGE = 50000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchPage(offset, attempts = 8) {
  const url = new URL(DATASET);
  url.searchParams.set('$select', 'f_add1,t_add1,pre_dir1,st_name1,st_type1,x_coord,y_coord,shape_area');
  url.searchParams.set('$where', "bldg_statu = 'ACTIVE' AND f_add1 > 0");
  url.searchParams.set('$order', ':id');
  url.searchParams.set('$limit', String(PAGE));
  url.searchParams.set('$offset', String(offset));
  for (let i = 1; i <= attempts; i++) {
    try {
      const data = await (await fetch(url, { signal: AbortSignal.timeout(300_000) })).json();
      if (Array.isArray(data)) return data;
      throw new Error(JSON.stringify(data).slice(0, 100));
    } catch (err) {
      if (i === attempts) throw err;
      console.warn(`  retry ${i} at offset ${offset}: ${err.message}`);
      await sleep(3000 * i);
    }
  }
}

/** Footprints as compact rows [lo, hi, dir, street, x, y, area, type], cached locally (~800k rows). */
async function loadFootprints() {
  if (fs.existsSync(CACHE)) return JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  console.log('Downloading Building Footprints (one time, cached)...');
  const rows = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await fetchPage(offset);
    for (const r of page) {
      const lo = Number(r.f_add1);
      const hi = Number(r.t_add1) || lo;
      const x = Number(r.x_coord);
      const y = Number(r.y_coord);
      if (!lo || !r.pre_dir1 || !r.st_name1 || !x || !y) continue;
      rows.push([lo, Math.max(lo, hi), r.pre_dir1, r.st_name1, x, y, Math.round(Number(r.shape_area) || 0), streetType(r.st_type1)]);
    }
    console.log(`  ${offset + page.length} footprints`);
    if (page.length < PAGE) break;
  }
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  fs.writeFileSync(CACHE, JSON.stringify(rows));
  return rows;
}

async function main() {
  const chrs = JSON.parse(fs.readFileSync(CHRS_DETAILS, 'utf8'));
  const footprints = await loadFootprints();
  if (!Array.isArray(chrs.extra)) {
    console.log('data/chrs-details.json has no "extra" list yet: run scripts/fetchChrsDetails.mjs first.');
    return;
  }

  const byStreet = new Map();
  const typesOnStreet = new Map(); // street -> types it has, e.g. "W|18" -> ST, PL
  for (const [lo, hi, dir, street, x, y, area, type] of footprints) {
    const k = streetKey(dir, street);
    if (!byStreet.has(k)) {
      byStreet.set(k, []);
      typesOnStreet.set(k, new Set());
    }
    byStreet.get(k).push({ lo, hi, x, y, area, type });
    typesOnStreet.get(k).add(type);
  }

  const sameSide = (a, b) => a % 2 === b % 2;
  const locations = {};
  const stats = { buildings: chrs.extra.length, noAddress: 0, located: 0, notFound: 0 };
  for (const form of chrs.extra) {
    const address = chrs.records[form]?.[6];
    const a = parseAddress(address);
    if (!a) {
      stats.noAddress++;
      continue;
    }
    // "W 18 ST" must not land on W 18th Pl. If the survey's type isn't used on
    // this street at all, it was mislabeled or renamed, so ignore the type.
    const street = streetKey(a.dir, a.street);
    const type = typesOnStreet.get(street)?.has(a.type) ? a.type : null;
    // Footprints on the same street and side whose address range overlaps the
    // survey's; when several (house + garage), take the largest.
    const candidates = (byStreet.get(street) ?? []).filter(
      (fp) => !typesConflict(fp.type, type) && fp.lo <= a.hi && a.lo <= fp.hi && (sameSide(fp.lo, a.lo) || sameSide(fp.hi, a.lo))
    );
    if (!candidates.length) {
      stats.notFound++;
      continue;
    }
    const best = candidates.sort((p, q) => q.area - p.area)[0];
    const { lat, lng } = statePlaneToLatLng(best.x, best.y);
    locations[form] = [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
    stats.located++;
  }

  fs.writeFileSync(
    OUT,
    JSON.stringify({ source: 'https://data.cityofchicago.org/d/syp8-uezg', generated: new Date().toISOString().slice(0, 10), locations })
  );
  console.log('Located survey buildings:', stats);
  console.log(`Saved to ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
