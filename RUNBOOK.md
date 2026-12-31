# Daily drone edit: runbook

The daily scheduled task follows this. Goal: by morning, every drone job from yesterday is edited, checked and published at
`bakerproduction.com/aerials/<day-id>/`, and can be opened in the editor (`/pins` → Previous days).

## 0. Setup (container)
```
git clone -b aerial-pipeline https://github.com/jasonbaker-cpu/baker-production-website.git ~/aerial && cd ~/aerial
git clone https://github.com/jasonbaker-cpu/baker-production-website.git ~/site      # main branch = the live site
pip install --break-system-packages rawpy tifffile opencv-python-headless playwright pillow numpy >/dev/null
python3 editor/build.py
```
Chromium is already installed for Playwright (`/opt/pw-browsers`).

## 1. Find yesterday's drone jobs
- Google Calendar `admin@bakerproduction.com`, yesterday (Perth time). A job counts if its description lists "Aerial / Drone Photography".
- For each job, read:
  - address
  - listing agent and their email domain → pin style via `agency_map.json`. If the domain isn't listed, use plain grey pins (`grey`, Jason 28 Oct) and flag it.
  - "Any specific boundaries or land features to mark" → `must` places
  - **Agent emails (Jason 30 Nov 2026, 15 Glenora Wy: "make sure we include it in the future").** Agents often send their pin list by REPLYING to the booking/confirmation email, not in the booking form. Before building the day file, search Gmail admin@ for the street address (e.g. `"15 Glenora"`), open every thread with get_thread (search previews hide newer replies) and read every message from the agent since the booking. Every place they name → `must` AND the places file (Google coordinates), using the agent's own wording for the label where it is a real name. Re-check Gmail just before publishing. In the report, list each requested place and the frame(s) it is on; a requested place on no frame = issue (issues email). Never write "Boundaries/land features to mark: -" in `notes` when an email lists places: put the list in `notes` so the VA sees it in the editor banner.
  - strata answer and land size

## 2. Get the files (Dropbox connector)
**Use everything in the job's Dropbox folder, not just the photos (Jason, 26 Oct).** Before editing, read every non-photo file in the
job folder (all subfolders, e.g. `Aerial - Drone Photography` and `Floorplan or Drone`):
- `*_qa.txt` / `*_directions.txt` / `*_map.html`: the amenity list for pins (three map formats exist; the editor reads all of them).
- Certificate of Title, Survey-Strata Plan, deposited plan, agent sketches, screenshots, emails saved as images: these set the
  lot size, side lengths and lot shape. Title/plan figures beat the cadastre: put them in the day file as `"area"` and `"lens"`
  (lens in edge order). If the agent says a site is being subdivided, make one job per lot (`<slug>_lot1`, `<slug>_lot2`),
  each with only its own boundary, area and side lengths, and its own places file centred on that lot.
- Booking "specific boundaries or land features to mark" → `must`.
- Check the drone files really are this address: GPS in the DNG must be within ~150 m of the address. If a folder holds another
  job's flight (same file names/content hash as another folder), stop and tell Jason; don't edit it.
- Skip ground-level frames (RelativeAltitude ≈ 0).
- Raw folder: `Raw Files/<Photographer>/<DD-MM-YYYY>/<address>/Aerial - Drone Photography`. Search for the address with the Dropbox tool.
  Shooters sometimes use another subfolder name (e.g. `Drone`, 9/95 Tyler St 2 Nov). List the whole job folder and take every `dji_*`/`DJI_*` still (DNG/JPG) from any subfolder except video folders (Listing Video, Social Media Walkthrough). A booking with "(a la cart) Aerial / Drone Photography" is a drone job even when "Floorplan or Drone" = Floorplan.
- Get `download_link` for the DJI files plus the `*_map.html` and any title or strata PDFs, then `curl` them into `batch/<slug>/raw/`.
- Slug: the street part of the address, lowercase, with underscores (e.g. `28_george_st`).
- (5 Nov: premium.py raw grade was tried on Mandurah and REJECTED by Jason as "really bad" — over-processed HDR look. Do NOT use it. Keep the normal finish + Contrast +10.)
- DNG only (no JPG): run `python3 dng2jpg.py batch/<slug>/raw/*.DNG` and move the jpgs into `batch/<slug>/jpg/`. Drone XMP is kept.
- No `*_map.html`: build `batch/<slug>/<slug>_places.json` WITHOUT TomTom (Jason 28 Oct: TomTom refuses the key — make no TomTom calls). Sources in order: Project doc claude/amenity-known-changes*.md, `amenity_ref.py <lat> <lng> <dir>` (claude/amenity_ref.py + claude/amenity-perth-reference.json), then `amenity_arcgis.py` (claude/amenity_arcgis.py, rules in claude/amenity-brief-fallback.md: named verify for every ArcGIS pin, stations never from ArcGIS alone), WebSearch to settle names. Use the format below. Pick 8–14 real amenities: schools, shopping centres, stations, beaches, parks, golf. **Always include every park within ~300 m of the house** (prep_day looks them up, see 31 Dec). Skip childcare businesses, driving schools and dance studios.
  ```
  {"address":..., "lat":..., "lng":..., "pins":[{"name","cat","lat","lng"}]}
  ```
  `cat` is one of: train, shopping, school, park, beach, golf, lake, reserve.

## 3. Boundary and satellite (needs Jason's Mac: Claude Browser pane)
- Open `https://bakerproduction.com/pins/` in the Browser pane (tab `seed`).
- **Cadastre.** In the page, fetch:
  ```
  https://public-services.slip.wa.gov.au/public/rest/services/SLIP_Public_Services/Property_and_Planning/MapServer/2/query
  geometry=<lng>,<lat>  geometryType=esriGeometryPoint  inSR=4326  spatialRel=esriSpatialRelIntersects
  outFields=*  returnGeometry=true  outSR=4326  f=json
  ```
  Use the first ring as `poly` (convert to [lat,lng]).
  - Strata, unit or townhouse with no survey-strata lot → no `poly` (pins only).
  - If the booking gives a land size, it must agree with the cadastre area within about 3%. Otherwise flag it.
- **Satellite.** Run the `mosaic.js` function body in the page as `mos(lat,lng,18,6,0.85)` and store the result in `window.__S[slug]`.
  Then fetch chunks with:
  ```
  window.__chunk=(k,i)=>{const s=window.__S[k], n=Math.max(1,Math.floor(s.length/200000)), L=Math.ceil(s.length/n); return 'CHUNK|'+k+'|'+i+'|'+n+'|'+s.slice(i*L,(i+1)*L)+'|END|';}
  ```
  Equal chunks of at least 200k characters get saved to tool-result files. Rebuild them into `sat/<slug>.jpg` and `sat/<slug>.json` (`{z,x0,y0,N}`), the same way as `assemble.py` in the session.
- If the Mac can't be reached, skip satellite and cadastre. Pins still work from the drone data. Note it in the report and leave out boundaries unless a title or strata plan gives one.

## 4. Run
Every oblique photo is levelled automatically in `prep_day.py` (`straighten.py`: skyline fitted, rotated + zoomed, camera roll/zoom carried into the editor). The highest straight-down shot is used for the boundary. Texture defaults are the natural look (fine 1.3 / mid 1.0 / LUT 20%); don't raise them.

```
# days/<day-id>.json  — see prep_day.py docstring (slug, addr, who, agency, photos dir, map, poly, must)
echo '[{"slug":"<slug>","photos":[...jpgs...]}, ...]' > e2e/reg.json && python3 regall.py e2e/reg.json   # satellite line-up (skips jobs without sat)
python3 prep_day.py <day-id>
python3 runjobs.py e2e/run_<day-id>.json
```
`day-id` looks like `23-oct-2026`.

## 5. Check (always — the fence check is mandatory, publishing refuses without it)
1. For every top-down: `python3 edgeruler.py <slug>__nadir` (strips in qc/er_<slug>__nadir_*.jpg, UP = outside lot).
2. Spawn a NEW independent subagent (it must not see your earlier conclusions) to read the strips and return per-edge fence offsets as JSON {"<slug>":[{"edge","offset_m","confidence"}]}.
3. `python3 fencefix.py <day-id> checks.json` — records e2e/fence_<slug>__nadir.json; edges >0.3 m off (med/high confidence) go into edgeOff.
4. If any FIX: `python3 prep_day.py <day-id>`, re-run only those `__nadir` jobs, edgeruler again, a fresh independent check, fencefix again. Repeat until PASS (max 3 rounds; if still failing, publish with SKIP_FENCE=1 and flag it in the report).
5. Contact sheets: look at every photo yourself + an independent subagent QC of the horizon band. Fix or flag: wrong agency pin style, clipped/overlapping pins, horizon halo/fog/ghosting, lot area vs title mismatch.

## 6. Publish
```
SITE=~/site python3 mkday.py <day-id> "<Day DD Mon YYYY>" e2e/run_<day-id>.json e2e/meta_<day-id>.json
cd ~/site && git add aerials && git commit -m "Aerials <day>" && git push
```
Commit lines must end with the attribution the session gives.

## 7. Report
Send Jason a short message:
- the gallery link
- jobs done
- anything flagged (no map, strata, Mac offline, area mismatch, QC issues)

Push-notify him.

## 26 Oct fixes (automatic in the editor, nothing to do per job)
- Horizon haze: the new-sky fade line is now smoothed (no more grey boxes of old sky beside hills/buildings).
- Beach pins charted offshore are walked toward the house until they sit on sand.
- Zoo / wildlife / sanctuary places get the park icon, never shopping.
- Strata lots: if the cadastre only returns the shared parent lot (several identical features), leave the boundary off unless a strata plan is in Dropbox (e.g. 8a Coogan Cl).

## Quality gates (26 Oct — every day, before committing)
0. **Aerial audit (9 Dec, Jason: "make sure its perfect always").** `mkday.py` now runs `aerial_audit.py <day>` itself and exits 3 on any FAIL:
   do NOT commit/push until it prints `AUDIT PASS`. It checks: every photo published + thumbnail; Laurie Kelly red outline + R-code line;
   m² only with a plan/title/IntraMaps/agent `areaSource` in the day file and equal to the day file's `area`; side lengths only with day-file
   `lens`; noBlur only on Birchley; style = day-file agency; house pin on every oblique; Stratton plain pin; duplicate frames; white/grey sky strip.
   Also run `python3 aerial_audit.py --since 7` once per run and report any FAIL on an older day (editor/VA edits after publishing land there).
      RIGHT COUNCIL (9 Dec): get the lot's council from SLIP Boundaries layer 14 at the house point (query in council_maps.json `_lga_rule`), never from
   the suburb name. Write `"lga": "MUNDARING, SHIRE OF"` on the job; the audit fails an IntraMaps areaSource that names a different council.
   PIN CHECK (9 Dec): pinverify.py (ArcGIS) FAR/NOMATCH is mostly noise (it matches police stations, suburbs, interstate parks). Second source for
   every flagged pin = OpenStreetMap via Overpass, queried from the mini Chrome (container can't reach it):
   fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent('[out:json];nwr["name"~"<name>"](<s>,<w>,<n>,<e>);out center tags;')}).
   Local parks: also the council's parks list (Gosnells lists Huntingdale parks by name). A name no source confirms = drop the pin.
   Day file jobs that are deliberately pins-only (strata, new estate, no cadastre) get `"noArea": true` and a note saying why.
1. **Agency branding.** The booking email domain picks the style from `agency_map.json`. A domain that isn't in the map is NEVER guessed:
   open the agency's website, read the logo (franchise brand = franchise style, e.g. armadalerealestate.com.au is Professionals → `flags-p`),
   add it to the map, and note it in the report. If the agency has no clear brand colour (or the site can't be read), use `grey` — the default (Jason 28 Oct), never red. Century 21 = Obsessed Grey pins + Relentless Gold house pin (`c21`).
2. **Pin locations.** Collect the pins actually shown (from `e2e/report_<slug>.json`) with their map coordinates, then run
   `python3 pinverify.py qc/pins_shown.json`. ArcGIS is noisy (police stations, same-name places elsewhere), so check each FAR/NOMATCH
   by hand: if a second source puts the place >250 m away, fix the coordinate (a council page or street address beats both) and the spelling.
3. **Portal parity.** After `mkday.py`, run `python3 parity.py <day> <run.json>`. It renders the 3000 px files the portal loads and
   compares them with the gallery. Anything but `PARITY PASS` = don't publish; look at `qc/parity_<day>.jpg`.
   Then replay the portal itself: serve the website repo (`python3 -m http.server 8766 --directory <website repo>`) and run
   `node portalcheck.js <day> <slug> <slug> ...`. It opens `/pins/?open=<day>/<slug>` exactly as a VA does (saved project, registered
   camera) and saves every finished photo to `qc/portal/<day>_<slug>.jpg`. Look at every sheet: no grey bands/boxes above the horizon.
   (26 Oct: the portal finished photos with the registered camera and clamped the sky ~130 px too high; the batch never showed it.)
4. **Places.** At most 4 places per photo. Small parks, reserves and playgrounds only within 1.5 km. Nothing beyond 6 km unless it's
   a station, regional shopping centre, hospital, beach, regional park, golf course or lake.

## 27 Oct
- Twilight / sunset shoots: set `"noSky": true, "noFinish": true` on the job in days/<day>.json — keeps the real blue→orange sky and the dusk mood (no daytime sky, no brightening).
- Late uploads for a day already published: publish with `MERGE=1 python3 mkday.py ...` so the earlier jobs stay.
- mkday now refreshes final_aerials/<slug> from e2e/ itself (a stale folder had put old edits in the gallery).
- Amenity maps with `{n, la, lo, t}` records are read too (they were showing no pins).

## 27 Oct — twilight sky + towers
- Sky plate "S" = editors' Rutland sunset (blue top → peach horizon, from DSC03542). Use `"skyPlate": "S"` in the day json for dusk/twilight jobs; project.json keeps the plate so the portal reopens with it.
- Tall buildings above the horizon are no longer painted over: land guard reaches 10% of frame height, and brick/dark solids connected to the horizon are kept (dark clouds are not — they aren't connected).

## 27 Oct (Tue 27 run)
- Scripts no longer need the old session scratchpad: t12/mkday/parity run from the clone (fonts/ in the repo); `SITE=~/site` is honoured by mkday and parity; `python3 assemble.py <this session's tool-results dir>`. Create `qc/` before edgeruler (it fails silently without it).
- DJI Fly app exports (photos saved from the phone, ~14 MB) have GPS but NO drone XMP (no gimbal pitch/yaw/height). Run `python3 estpose.py <slug> <house_lat> <house_lng> batch/<slug>/raw/*.JPG` after the satellite is in `sat/` (keep a copy of the originals first; run top-downs separately with `NADIR=1`). It solves yaw/pitch/height against the satellite and writes an XMP packet so the rest of the pipeline works. Check with `python3 regview.py <slug> <photos>`.
- If the skyline finder can't level a flight (hazy horizon, "no-change" on every photo), measure it by hand and set `"level": <deg, + = right side high>` on the job in days/<day>.json; prep_day applies it to every oblique.
- Top-down jobs with no registered camera lost their boundary (t12 only treated a photo as top-down when a registered camera said so) — fixed. If a satellite registration of a top-down scores low, check the lot is parallel to the street; a bad one rotated Balga's lot 7°. Mini 4 Pro RelativeAltitude can read high on top-downs: size the lot to the fences (h is in the reg_all cam).
- Newer amenity maps use short categories (shop, zoned, privschool, rec, edu); the editor now maps them (they were never pinned before). Live /pins editor on main still has the old loader until the editor build is deployed.
- Agent-requested places beyond the distance rules (e.g. "Perth CBD") must be in the places file and in `must`; must places now skip the 1.5 km / 6 km filters.
## 28 Oct — triple-check fixes
- agency_map: rodwaygroup.com.au → rodway (black pins, black boundary), professionals.com.au → flags-p. Karangi (Rodway) went out red because the domain was missing.
- Agency styles can carry `line` (boundary colour); rodway = #2A2A2A.
- Booking "specific boundaries or land features to mark" MUST go in `must` AND every one must exist in the places file — add any that are missing (Google coordinates) before running. Lathlain went out without Crown/Optus because of this.
- Never publish an address of "Property": set the real address in the places file / project.
- Solid-object keep (towers above the horizon) compares against sky 18–30% of frame height above the horizon (a frame-wide median kept the dark side of a dusk sky) and follows a building up to 28% of frame height. Land guard is back to 5% (10% put a pale arc beside tall buildings).
- portalcheck waits until the thumbnail count stops growing (it used to capture after the first thumb).

## 28 Oct 2026 — 3 pins per location photo (Jason)
- Every oblique (location) photo carries **3 amenity pins** — not 2, not 4. t12.py `TARGET = job.perPhoto or 3`; if the strict list can't reach 3 it falls back to any other in-view place (still never childcare/kindy/driving/dance).
- Labels may sit above/below the pin when left/right would overlap (render.js tidySides). Still no stems, no overlaps, nothing off-frame.
- If a photo can't fit 3 clean pins, drop that photo rather than show 1–2 pins, or pick a different frame.
- Agent requests: `must` (places that have to appear), `skip` (e.g. ["library"]), `pick` (only these frames, matched on filename), `perPhoto`. Per-photo hand choices go in the run file as `steps: {photo: {ticks: [three names]}}`.
- A satellite overview (satmap/) is made only when asked: property pin + the requested places, labels never covering pins.

## 28 Oct 2026 — "Simple" template (Jason)
- New pin style `simple` in the editor (Template list → "Simple"): dark rounded labels reading "Name - 1.5km", a thin white line straight down to the spot, hollow white house pin with the street address above it. Based on a realestate.com.au listing Jason liked.
- Use it only when Jason or the agent asks (set `"agency": "simple"` on the job). Agency branding still wins by default.
- Simple template takes more pins: thin lines may pass near other labels (only real overlaps count). Jenny Fry (City to Surf, jenny@citytosurf.net.au) likes lots of pins: Simple, 5 per photo, no library.

## 29 Oct 2026 — top-down in the same set + quick check (Jason)
- mkday.py publishes ONE editor job per address: top-down first (kept full frame via index `fullPhotos`), then the aerials. No more separate "— top-down" entries.
- Gallery section shows the top-down first and a "Quick check" panel (check.html): lot boundary on satellite + every pinned place on a map with distances, for the VA to eyeball.

## 29 Oct 2026
- **Two top-downs**: `prep_day.py` keeps a second nadir when yaw differs >25° or altitude >8 m — but check it isn't a near-duplicate (Coulthard 0880/0881 and St Kilda 0900/0902 were; dropped). DJI Fly files can carry EXIF orientation 8: register against the raw pixels (tag stripped), not the rotated view.
- **Oblique location map** (Jenny/City to Surf style, asked for 47 Attra St): `oblique.py maps/obl_<slug>.json out.jpg`. Satellite mosaics z17/z16/z15/z13 come from the Mac browser (`box()` helper → `__chunk` → `assemble.py`). `style: "elegant"` = frosted label cards with distances, slim white pin, address bottom-left, Perth CBD chip. Jason rejected the bold red/white version as "cheap". Min 6 places.
- **Fence accuracy**: `ruler_pub.py <day> <slug> <photo>` makes edge-ruler crops from the *published* project.json; an independent agent reads offsets → `fence_apply.py result.json` builds pixel-polygon (`pxpoly`) re-render jobs; low-confidence edges are not moved.
- **No logo on top-downs** (Jason, 29 Oct).
- **Maps in the editor** (Jason, 29 Oct): satellite and location maps must also open in /pins. Give the clean map image a virtual DJI camera with `tagcam.py in.jpg cam.json out.jpg` (satellite: nadir cam fitted from known pin pixels; oblique: the oblique.py camera, `style: "none"` base), run them through t12 as `<slug>__maps`, then add the photo entries to the job's src/project.json and to index photos + fullPhotos. The gallery keeps the finished map images.
- **Lot area rule** (29 Oct, after 47 Attra showed 809 m² instead of 812): a typed `area` is only used with an `areaSource` (title, strata plan, agent sketch). Without one, t12 uses the Landgate cadastre area and logs it to AREA_FLAGS.txt. Note the source whenever you type an area.
- **Editor map panel + centred top-downs** (29 Oct): gallery jobs open with a Map & boundary panel (check.html; rebuild all with gen_check.py). Top-down crops shrink to stay centred on the lot (never tighter than lot+labels).
- **Sky always replaced on daytime shoots** (Jason, 29 Oct, after 22/337 Lord St went out with a white overcast sky): `noSky` is for real twilight/sunset shoots only. If the plate ghosts a skyline, fix the mask; don't keep the grey sky. `resky.js <day> <slug>` re-exports a published job with the sky on.
- **Belle Property** (belleproperty.com → green-belle, Jason 29 Oct, ref: 6/33 Malcolm St West Perth listing): green teardrop pins, white label cards, belle logo house pin.
  Belle jobs also get sky plate D (Belle blue, puffy cumulus) and 2 pins per photo (prep_day default; picking green-belle in the editor switches the sky).
- **Street at the bottom** (Jason, 29 Oct): every top-down must have the street at the bottom. Look at each nadir and set `streetRot: {"<slug>__nadir": 90|180|270}` (clockwise) in the day file; prep_day turns the photo and the camera yaw. Corner lots: the street the house faces. 90 Tibradden fixed by hand.
  Both top-downs get turned (road-at-bottom and wide). A 90/270 turn makes a portrait frame, so prep_day/rot_fx.py halve it and pad the sides with a soft blurred mirror (the outside of the lot is blurred anyway) to keep the lot whole and centred in the 3:2 export.

## Booking notes (29 Oct)
- Every job carries the booking notes (`notes`) into index.json; the editor shows them in a "Booking notes — follow these" banner.
- Follow every note. "Vertical" → `portrait: true` (4:5, 1800×2250 aerials; top-down cropped 4:5). Landmarks/CBD → add as `must` pins. Measurements → all edge lengths on.
- Report any note not followed.

## Default satellite map = "hood map" (Jason, 29 Oct 2026)
- Every satellite / location map uses `hoodmap.py cfg.json out.jpg` (ref: Crib Creative 36A Cobham Way). Natural satellite, black teardrop pins with white icons (icons/ = editor set; lake/river = drawn waves), white rectangle labels in thin caps "NAME - 1.4km", house pin with no label, front-of-house photo inset in a white frame in the emptiest corner. 3000×1875 (1.6:1).
- At least 6 places. Pins never covered: labels are placed around reserved pin boxes, and places under the photo are dropped (printed) — move the photo corner or the crop if that loses one you need.
- Bins, cars or clutter in the inset photo: `lama.py in.jpg mask.png out.jpg` (LaMa ONNX from opencv_zoo, models/lama.onnx — download from media.githubusercontent.com opencv_zoo inpainting_lama_2025jan.onnx).
- satpop.py (frosted cards + pop-up) and oblique.py stay available only when asked.

## Clean photos for agents who add their own graphics (Jason, 30 Oct 2026)
- Drew Dwyer / One Residential (oneresidential.com.au, e.g. 217 Marmion St Palmyra) wants ALL drone images with NO graphics or markings — they do it in house. agency_map value `plain` → prep_day sets `plain` (no pins, no house pin, no boundary, no lot text); t12 calls `__bae.plain()` before every export. Sky, levelling and grade still apply.
- Re-export a published job clean: `PLAIN=1 node resky.js <day> <slug>`.
- Any other agent who asks for no graphics: add their domain to agency_map as `plain`.
## Horizon smear fix (30 Oct)
- core.js: hazy distant land was toned toward the new sky (band 3.5% below the land line) and bright pixels got the short fade → white streaky band along the skyline (Marmion, Keymer, Throttle). Defaults now toneBelow 0, toneK 0.5, brtK 0. resky.js takes TUNE='{...}' and ONLY=<file numbers>.
## Twilight look (Jason 30 Oct: "the drone photo editing looks really bad" on 2993 Albany Hwy)
- Twilight jobs: sky plate S IS applied (the editor used to skip warm dusk skies, leaving a flat white sky) and the finish is ON with the dusk grade setAdj {exp:-45, con:18, sat:18, hl:-25}. Don't publish twilight with noFinish/flat drone colour.
- Re-export: `ADJ='{"exp":-45,"con":18,"sat":18,"hl":-25}' FINISH=1 node resky.js <day> <slug>`.
- A 90/270 street-rotated top-down whose mirror pad shows (blurry blobs, smeared street lights) is dropped if the other top-down already has the street at the bottom.

## HARD JOBS AND ALL TWILIGHT JOBS GO TO THE PHOTO EDITOR (Jason, 30 Oct 2026)
"Any hard ones to edit lets give to our photo editor from now on" + "and all twilight ones".
- EVERY twilight / dusk / night drone job → photo editor. No exceptions.
- Also any job that is HARD after your best attempt: fence check still failing after 3 rounds or the boundary can't be drawn (no cadastre/title, odd or multi-part lot, subdivision); drone GPS doesn't match the booked address (e.g. booked 3 Throttle St, flown over 4 Throttle St); fewer than 3 usable aerials; independent QC still sees a visible defect (smeared/hazy horizon, sky painted over buildings, tilted horizon, white sky, blurry mirror padding); a booking note you couldn't follow.
- What to do: still publish your best version to the gallery for reference, but set `"toEditor": true` and a one-line `"editorReason"` on the job in aerials/index.json and start its gallery section heading with "SEND TO EDITOR — <reason>". Do NOT contact the editor and don't create tasks anywhere — Jason/the VA send the raws.
- Report: add a line "To editor: <address — reason>, …" (or "To editor: none") to the final message, before the other flags.
- Editor workflow (Jason 30 Oct): the photo editor edits the raws (sky, colour, no graphics) and drops their finished JPGs onto the job at bakerproduction.com/pins/?open=<day>/<slug> (Add photos or drag-drop). Each file replaces its matching drone photo by frame number (DJI ..._0172, DJI Fly _0937_, DSC01234; "-edited"/"_final" suffixes are fine) and KEEPS our pins, boundary, labels and lot size; finish/sky are switched off for that photo. They then click Send to Baker — they do NOT check pins (Jason 2 Nov: "just upload and VA will check after"); the VA checks pins, marks checked and delivers. If they drop finished JPGs straight into Dropbox Finals instead, align them to the job's src (fix02/align.py approach) and swap in with run30/swapin.js. Every SEND TO EDITOR job also gets `editor_map.jpg` (hoodmap.py with every pinned place) in its gallery folder.
- Automatic editor email (Jason 30 Oct: "we need automated"): the website repo's GitHub Action `editor-alert.yml` emails the photo editor (repo variable EDITOR_EMAIL, sent from admin@ with the GMAIL_APP_PASSWORD secret) as soon as aerials/index.json is pushed with a new `toEditor` job — once per job (aerials/editor_sent.json). So on every SEND TO EDITOR job also set `rawPath` (the Dropbox raw drone folder, display path) and `lot` ("1500 m² — a / b / c / d m (title)") and make editor_map.jpg BEFORE pushing index.json.

## Pin size (Jason, 31 Oct 2026)
Every job uses the same SMALL pins: head ~109 px and label ~95 px tall per 3000 px of photo (PIN_K .77 in render.js; house pins capped at 144 before scale). Top Realty (toprealty.com.au, "orange"): orange place pins + small black house pin with white house on a thin white post. Never enlarge pins per job.

## Day look (Jason, 31 Oct 2026)
Every DAY drone photo must look like the Holdsworth/REIWA reference (23 Karabil Way, Nollamara): bright land (median ~145), clean whites, neutral-warm, crisp not crunchy, bright airy pale-blue sky. Defaults in editor/core.js TUNE (lookY 172, lvlAmt 1, fine 1.0, mid 1.1, sat .36, relative off). Twilight (plate S) keeps the darker dusk targets.

## Twilight = editor only (Jason, 31 Oct 2026)
Twilight/dusk drone jobs are edited only by Profocus. Do NOT grade, sky-replace or re-export them, and don't 'fix' their look later. Pipeline still publishes the job (untouched photos + pins/boundary/editor map) flagged SEND TO EDITOR so the automatic email goes out and Profocus can swap in and Send to Baker.

## Editor-edited photos are never touched (Jason, 31 Oct 2026)
Any photo the photo editor edited (swapped in, or saved via Send to Baker) is never re-graded, sky-replaced, adjusted or re-exported by us. The editor locks finish/sky/adjust on those photos and the __bae.setSky/setFinish/setAdj calls do nothing on them. Never run resky or any re-export on a job with editor photos; pins/boundary/labels only.

## 2 Nov 2026 (Sun 1 Nov run)
- `nadirSplit: 1` on a job in days/<day>.json gives the top-down its own `__nadir` job (street-at-bottom turn via `streetRot`) even with no boundary (subdivided / strata lot, pins only).
- House pin follows the amenity map's `P` (property point). If the geocode lands on the road (3 Hythe Way did), copy the map html into batch/<slug>/ with `P` set to the roof (top-down GPS) and point the day file at the copy — otherwise every oblique pins the verge.
- Icon fix: "Ocean Village Park" and other "<x> Village Park/Green/Reserve" names now get the park icon (the later `village` → shop rule caught them).
- mkday sorts days by real date (01-nov sorted after 30-oct as a string).

## Potential lots tool (Jason 2 Nov 2026)
bakerproduction.com/lots/ — open a clean top-down (or the gallery's "Lots" button, which preloads the job's src top-down + street name), click the 4 block corners, click the street edge, set number of lots / layout / driveway / frontage / total area, drag the blue dots to resize, Download JPG (3000 px). North arrow auto from DJI yaw when the file has XMP; `&north=<deg>` in the link overrides. mkday runs lotslinks.py to add the button.
- **Potential lots: driveway on the EXISTING driveway's side, surroundings blurred (Jason 30 Dec 2026, every job).** Look at the top-down and set in the day file: `driveSide` 'left'/'right' (side of the existing driveway as you face the house from the street; potlots.py skips the job without it), and if needed `streetSide` ('left'/'right'/'top'/'bottom' of the photo, when the street isn't at the bottom), `potLots` (number of lots) and `front` (frontage in metres). potlots.js always turns on "Blur around the block" at the top-downs' softness (0.28% of width; the /lots page's own blur is about 3x stronger, Jason: "too strong"). If a very blurred strip shows at one side (the photo ran out), crop it off: lotpost.py did this for 6 Kyarra St (paths and crop numbers are hard-coded, edit them). The lots are drawn on the EDITED top-down (Jason 30 Dec: "the base image doesnt seem edited"): t12.py saves it clean in e2e/lotbase when the __nadir job renders, and potlots.py skips the job if it is missing. Compare the colours with the job's other top-downs. Look at the result: driveway over the real driveway, block sharp, everything else blurred.
- **Potential lots on every job with backyard room (Jason 2 Nov 2026).** mkday runs `potlots.py <day>` (needs the site on :8766). A job qualifies if its top-down has a boundary, the lot is ≥700 m², it isn't a unit/strata/plain job, and the block is roughly rectangular (corners within 14° of square). Lots = area ÷ 350 (2–4), front-to-back with a 4 m side driveway, rendered through /lots auto mode → `<slug>_potential_lots.jpg`, shown first in the gallery. Odd-shaped blocks (corner, cul-de-sac, battle-axe) are skipped — list them in the report so the VA can do them by hand in /lots. Mention "Potential lots: <addresses>" in the morning report.
- **No empty-looking aerials (Jason 2 Nov 2026: "ones that have still empty pins").** After runjobs, every oblique above ~60 m must carry place pins. If a frame ends with only the house pin, it's because no place in the job's list is in that view direction: add 2–3 real places that lie inside that photo's view (amenity_ref.py / known-changes docs, verified names) and re-run that photo; if there's genuinely nothing worth pinning that way, drop the frame from the gallery. Low hero shots (<40 m) and extra top-downs keep house-pin-only. Report any frame you dropped.

## MINIMUM 6 AERIALS + BOTH TOP-DOWNS (Jason, 3 Nov 2026 — overrides older drop rules)
"From now on let's always have a minimum of 6 photos of each direction and the Birds Eye view always include the both."
- Every job publishes AT LEAST 6 directional aerials (obliques). This overrides "3 pins or drop the frame" (28 Oct) and "no empty-looking aerials" (2 Nov): never drop a frame for pin count. A direction with fewer than 3 places in view keeps the 1–2 pins it gets (add real places for that direction when you can).
- Drop a frame only for a real defect re-running can't fix (sky ghosting, cut terrain, tilt) and only while the job still has 6+. Otherwise publish and flag it. Shooter took fewer than 6 → publish them all and flag it.
- ALWAYS publish BOTH top-downs when two were shot. Never drop one as a near-duplicate or for mirror padding (overrides 29/30 Oct). Set nadirPick to both frames and streetRot for both; fence-check both.
- Stale `*_rNN` rotated files in batch/<slug>/jpg are picked up as extra top-downs by the next prep_day run — delete them before re-running prep_day.

## NO PINS ON CLOSE-UPS OR TOP-DOWNS (Jason, 3 Nov 2026)
"These like closeups and Birds Eye view don't add pins."
- t12.py now exports with NO pins (no house pin, no place pins) any photo where the drone is under 60 m and the gimbal is above -75° (close-up obliques), and any top-down that has no boundary (strata / pins-only jobs).
- Top-downs WITH a boundary keep the lot outline, side lengths and lot size, but never a house or place pin.

## 3 Nov 2026 (Jason)
- NO mirror padding on top-downs ever. A 90/270 street turn now gives a real 3:2 crop of the turned photo (prep_day.py). If the boundary doesn't fit inside that crop, set streetRot to 0/180 for that frame instead (street at the side is better than fake blurred edges). Never publish a frame with blurred/mirrored sides.
- Top-downs must not look more saturated than the obliques. If a top-down's colour is punchier than the rest of the set, take saturation down (adj sat about -20) before export.
- Places priority (Jason: "the most important locations — beaches, big established parks, schools, shopping centres"): pin in this order: beach, shopping centre, school, train station, regional/big established park, golf, hospital, aquatic/leisure centre, library. Pocket reserves named after a street ("Rede Street Reserve", "Ivanhoe Place Reserve") are last resort only — use run30/repin.js logic. Build the places file with plenty of the important ones in every direction (beaches within ~8 km for coastal suburbs, every shopping centre and school within ~4 km).
- Editor threshold (Jason: "the editors edit it if it's even a little bit bad"): if ANY photo in a job has a visible problem after our edit (over-saturated, patchy/hazy sky, ghosting, blown sky, odd colour), mark the whole job toEditor with a clear editorReason — don't publish our version as final. Sent 3 Nov: 9/95 Tyler St, 32B Hetherington Dr.
- Century 21 (c21) house pin is now a CENTURY 21 board (gold wordmark on Obsessed Grey), same as the Peard board style.
- A booking can cover two lots (e.g. 75 Roberts St was 75–77). If the agent/title says two numbers, draw the outer boundary of both lots and also publish a "_split_lots" copy of the top-down with each lot's area.

## Same-day jobs (Jason, 4 Nov 2026)
Jason sometimes asks for a job the same day it's shot (4 Nov: 42/86 Caledonian Ave, Maylands — already published in 04-nov-2026).
Before building days/<day>.json overnight, check aerials/index.json on the site: any job already in that day is DONE — keep it, don't re-run or overwrite it; add only the other jobs to the day file (mkday merges).

## Century 21 top-downs (Jason / C21 marketing, 4 Nov 2026)
C21 jobs (agency `c21`): boundary is a thin gold line (#BEAF87) with a black transparency (55%) filling the lot, white lot size on top, side lengths in white — and NO blur outside the lot. Built into the editor (AGENCIES.c21 lotFill/lotOutside/lotWidth); nothing to do per job.

## Hazy / blown sea-facing skies (Jason 4 Nov 2026: "make it perfect" when Profocus can't)
DNG skies are almost never clipped. Re-develop the bad frames with `python3 devsky.py <outdir> raw/<frame>.DNG ...` (graduated luminance-masked sky pull + light dehaze), lift contrast ~8%, then run those frames with noSky + noFinish (our sky swap ghosts towers and the finish re-blows the sky). Keep the good frames on the normal run and combine. Done first on 115 Mandurah Tce.

## TWO TOP-DOWNS ON EVERY JOB: road at the bottom + road on the side (Jason, 4 Nov 2026 — overrides "street at the bottom" for the second one)
- `__nadir`: road at the BOTTOM (streetRot as before).
- `__nadir2`: road on the SIDE of the house (left or right). If the shooter's frame already has the road down a side, streetRot 0 for it.
- Only one top-down shot: prep_day now uses it for both automatically (second = a quarter turn from the first unless streetRot says otherwise). Set streetRot for both so the road really is bottom / side. `noDup:1` turns this off.
- Look at both before publishing: road bottom on one, road on a side on the other.

## Skies — Karabil look every time (Jason 5 Nov)
- Every drone job gets the sky replaced with plate B (soft plain blue, like 23 Karabil Way Nollamara on REIWA) so all angles match. Finish on, Contrast +10. Do NOT add brightness/shadow lifts (tested: washes out).
- Ocean / beach frames are detected automatically (water right under the horizon) and the sky is swapped ONLY above the drone's true horizon (gimbal tilt) — no swapped sea, no ghost towers. Done on all 6 Mandurah frames, 5 Nov. In the editor: Photo tab → Draw horizon (click both ends) to set the line by hand; Clear horizon to undo.
- If an ocean frame has no drone tilt data (no true horizon) and its real sky is bad, the editor marks it `needsEditor`; t12 prints `NEEDS EDITOR` and writes needs_editor_<slug>.json. Then mark the job `toEditor: true` with editorReason "ocean shot with a bad sky — sky can't be swapped, please replace" (the GitHub Action emails the editor). Still publish our version for reference.

## Job documents in the editor (Jason 5 Nov)
- For EVERY job put `rawPath` (the job's Dropbox raw folder, display path) and `docs` in meta: `docs: [{"name": "Title.pdf", "path": "/Baker Production team folder/.../Title.pdf"}]` — every non-photo file in the job's folder (title, strata/survey plan, planning pack, site plan, notes). mkday copies them into aerials/index.json; the editor shows a "Documents" row (Dropbox links, need the team login) plus "Open job folder".
- NEVER copy the documents themselves onto the website — the site is public and titles have owner names.

## Public schools — ONLY the local intake (zone) school (Jason 5 Nov, "asap")
- Private / Catholic / independent schools: pin as before (no zones).
- PUBLIC schools: pin only if the house is inside that school's local intake area. Never pin an out-of-zone public school.
- How to check (desktop Chrome — the cloud can't reach it): det.wa.edu.au/schoolsonline/local_intake_school.do → "Search by an address" (no postcode) → click each nearby public primary/secondary → the school page carries `geoJsonFeatures` (intake polygons, intakeType MAIN or OPTIONAL). House point inside = keep (MAIN or OPTIONAL). Use the site's own geocode (form updateKmSearchForm vMapAddressLat/Long).
- Schools with "uses proximity to the school as a criterion" have no fixed zone: keep only if it is the nearest public school of its level.
- If the zone can't be confirmed, don't pin the public school.
- Scripted POSTs to the site are blocked — click the school links (chain from one school page to the next; the "Schools near" list is on every school page).
- 5 Nov audit of 2–4 Nov jobs: removed Bayswater PS, Inglewood PS, Mount Lawley SHS (42/86 Caledonian), Wirrabirra PS (22 Sandridge), Dudley Park PS (115 Mandurah). All other pinned public schools were confirmed in zone.

## Remove cars, people and CLOTHES ON WASHING LINES on the property (Jason, 7 Nov 2026: "from now on" — he means the washing itself, not the line)
- prep_day runs `clean_lot.py` on every photo of every job (after levelling, before the editor). Models: ../models/yolox.onnx (COCO detector) + ../models/lama.onnx — both download themselves on first run.
- AUTO: with a cadastre `poly`, any car / person / ute / motorbike whose box is ≥60% inside the lot (grown 1 m) is erased with LaMa. Size caps stop roofs being read as trucks. No `poly` (strata) → nothing is auto-removed; everything found is listed for you to decide.
- YOU MUST LOOK at every review sheet in `e2e/clean_<day>/` (`log.json` has the ids). Yellow = lot, blue = search area, RED box = will be removed, GREEN = left alone.
  - Clothes / sheets / towels hanging on a washing line, rotary hoist or clothes airer (box ONLY the washing — the line and hoist stay), and any car, trailer, boat or person on the property the detector missed → day file `"remove": {"<photo file name>": [{"sheet": [x0,y0,x1,y1]}]}` (pixels read straight off the review sheet) or the candidate id `"c3"`.
  - A green candidate that IS on the property (driveway, carport, yard) → add its id to `remove`. A red one that isn't (street, verge, neighbour) → `"keep": {"<photo file name>": ["c1"]}`.
  - Then run prep_day again. Street cars and neighbours' cars stay.
- Every patch must look natural. If a removal leaves a smear (big car close up, car half under a carport roof), keep it and flag the job toEditor with editorReason "remove car/people on property".
- Twilight / editor jobs: the editor email + guide now tell Profocus to remove cars, people and clothes hanging on washing lines on the property (keep the line itself) (their photos replace ours).
- `"noClean": true` on a job (or NOCLEAN=1) skips it — only if the agent asks to keep them.

## 8 Nov 2026 (Sat 7 Nov run)
- Amenity maps in the newer `{label, note, kind}` format (e.g. 195_jull_st_armadale_map.html) gave every pin the label "undefined": editor now reads `label` (strips "✓ ZONED") and infers cat from `note`. Safer still: build a places .json from it.
- Day file `tune` (e.g. `{"noSolid":1}`) now reaches t12 via prep_day. `noSolid` turns off the tower keep — hazy hills on 75 Innamincka were read as towers and pasted up as ghost columns. Portal parity fails on such jobs (project.json doesn't carry tune) — only use it on toEditor jobs.
- prep_day meta now carries `rawPath` and `docs` from the day file into index.json.
- Commercial lots (195 Jull St, bank + car park): kept the cars (noClean — a public car park, partial detection would leave a patchy lot) and removed the potential-lots image by hand.

## Top-downs always straight (Jason, 10 Nov 2026, 10 Spotted Wy on the listing: "make sure this is always straight")
- prep_day squares every top-down after the street turn: `straighten.nadir_skew` finds the lean of the houses/fences (needs straight edges in BOTH directions, so a curved or diagonal road can't fool it; max 6°) and `square_nadir` turns + zooms the photo (camera yaw/zoom follow). File gets `_sq`. `"noSquare": true` on a job skips it; frames with a hand-traced `pxpoly` are never turned.
- The run passes `gridAng` to the editor. In addLot a box-shaped lot that sits up to 20° off the houses gets the camera heading corrected by that amount and is re-projected (DJI Fly / Mini 4 Pro headings are often 10°+ out — 10 Spotted was 13°, which turned AND shifted the outline), then its corners are squared to the frame (≤4°).
- t12 prints `squared [yawFix, {by|skipped}]` per top-down. A yawFix over 10° or "skipped" → LOOK at that top-down before publishing (a lot genuinely angled to its street would be wrong to square).

## Lens correction + the look (Jason 10 Nov 2026, 157B Fulham: "not straight", "editing looks kinda weird", "a little brighter")
- prep_day lens-corrects Mavic 3 Pro (L2D-20c) photos that came from our DNG conversion before levelling (`straighten.undistort_flight`, k1 −0.038; marked `baker:Undist` in the XMP so it never runs twice). DJI's own JPGs (Mini 4 Pro / in-camera) are untouched. `"noLens": true` skips a job.
- 157B Fulham was redone with TUNE {fine 0.6, mid 0.8, lookY 180} + con 14 / sat 6 (less crunchy texture, brighter). If Jason approves, make those the core.js defaults.
- C21 top-downs: blur outside the lot is back on (Jason 10 Nov); gold line + dark lot fill stay.

## Automatic fence fit (Jason 10 Nov 2026: "yes automatic fence thing")
- prep_day runs `fencefit.py` on every top-down with a cadastre: projects the outline with the drone camera, then moves it onto the real fences (thin-line evidence — fences are thin lines, roof/wall edges are one-sided steps and don't count; whole outline ±4.5 m / ±2° / ±3%, then each side ±0.9 m). The result goes to the editor as `pxpoly` (editor snap off; squaring to the houses still runs).
- It only applies when it clearly sees fences (score ≥ 0.42 and well above the search median). Otherwise the editor's own snap runs and `e2e/fencefit_<day>.json` has no fit for that top-down → LOOK at it and fix by hand / send to editor. Twilight and bush lots usually fail this (45 Amethyst did) — that's intended.
- Tested 10 Nov from the raw cadastre on 9 Nov Price Ct, Phoenix, Wilfred (6 top-downs): all landed on the fences unaided; recovers from 2–3 m / 2° starting errors. `"noFenceFit": true` or NOFENCEFIT=1 skips it.
- The old independent-agent fence check (section 5) still runs after.

## Aerial Boundary Overlay (Satellite) = the hood map (Jason, 11 Nov 2026)
- The product 'Aerial Boundary Overlay (Satellite)' is ALWAYS made with `hoodmap.py` (identical to the hood map). Never a hand-built style. Front-exterior photo from the job's Sales Photography finals as the inset. Example: maps/hood_34_goodall_st.json.

## Key features first (Jason, 12 Nov 2026: "make sure from now the key features are picked first")
- Location pins: big key features ALWAYS before little places — beaches, shopping centres (Westfield/plaza/centro/forum/...), train stations, schools, golf, lakes, hospitals, regional parks.
- Small parks/reserves/playgrounds only win if within 200 m of the house; otherwise they are filler after every key feature.
- Dog beaches and corner shops/marts (e.g. "Luna Maxi Mart") are minor — filler only.
- Coded in t12.py rank() (auto runs). When ticking by hand (steps/ticks/must), follow the same order.
- Name matching is EXACT: "Scarborough Beach" must never tick "Scarborough Beach Skate Park" (that bug dropped Scarborough Beach on 6 Marsden, 11 Nov).
- Check every location photo before publishing: if a famous landmark is in frame (Scarborough Beach, Cottesloe, Westfield, a station) and not pinned, fix it.
- Also 12 Nov: top-down lot always dead centre of the frame; lot size always centred; house pin 1.5x (HOUSE_MAXW 216).

## Night pass + morning catch-up (Jason 13 Nov 2026: editors want the email "around 12")
- NIGHT PASS (scheduled 11:13pm Perth): edits the drone jobs shot TODAY (Perth date) whose raws are already in Dropbox, day-id = today. Do SEND TO EDITOR jobs (twilight, hard ones) FIRST: as soon as each editor job is ready (photos + pins/boundary + editor_map.jpg + rawPath + lot), push it in aerials/index.json straight away so the GitHub editor email goes out ~midnight — don't wait for the rest of the day. Then do the normal jobs. A job whose raws aren't uploaded yet is left for the morning catch-up (list it in the report).
- MORNING RUN (3:43am): it covers YESTERDAY. First read aerials/index.json and the day folder — any job the night pass already published is DONE: skip it (no re-run, no republish, no second editor email). Only do jobs that are missing (raws uploaded after the night pass). Editor jobs still go first.
- editor_sent.json already stops duplicate emails; never delete entries from it.

## Aerials always straight — editor Auto level (Jason 13 Nov 2026: "make sure aerials are straight")
- prep_day's straighten.py misses hazy horizons ("no-change") — 51 Trink went out 1–3° tilted. Now t12 also calls the editor's `__bae.autoStraight()` on every oblique (sky-colour horizon in 80 strips + RANSAC; levels if off by ≥0.15°). Log lines: `level <photo> <deg>` or `LEVEL? no clear horizon` → check that photo by eye and fix with the Straighten slider / Level tool.
- QC: every oblique's horizon must sit parallel to the editor grid. Tilt is a defect, never publish it.
- Editor Photo tab → Straighten is Lightroom-style: slider (−10…+10°, grid while dragging), Auto, Level tool (click two points along the horizon), ⟲/⟳ 0.1°, Reset. `"noAutoLevel": true` on a job skips the auto step.

## Boundaries: draw from the land plan + title whenever provided (Jason, 17 Nov)
- If the job folder has a title, deposited/strata plan, sketch or plot plan: ALWAYS add the lot boundary to the top-downs.
- Shape = SLIP cadastre polygon (layer 2 query at the house point). Side lengths + area = the plan/title figures, never measured guesses. Cross-check every cadastre edge against the plan (±0.1 m); mismatch → stop and flag.
- Arcs: if sagitta < 0.3 m, treat as one edge with the plan's arc length; otherwise keep the arc points and label one segment.
- areaSource names the doc (e.g. "DP 37800 Lot 131 + title").
- If a top-down can't contain the whole lot with margin (corner off-frame), leave that frame without a boundary and say so.

## Boundary disputes from agents (18 Nov, 43 William St — I told Jason the wrong answer)
1. Look at the EXACT image the agent has (editor/Profocus redo vs our gallery version can differ) before answering.
2. Measure the lot on the drone photo: front edge = inner edge of the footpath (never on the footpath/road); scale from a known width (fence-to-fence = title width, or 2.5 m parking bays); the title/cadastre length must land on a real feature at the back.
3. Never answer "it's outside the lot" from cadastre neighbour-parcel geometry alone. Cross-check with the photo; if they disagree, say so.
4. Editor/Profocus redraws must be checked against our boundary before delivery.

## 21 Nov 2026 (morning run) — satellite from the Browser pane without javascript_tool
- browser_repl output is capped at 50k chars, so base64 chunks don't work. Instead draw the mosaic canvas in a bakerproduction.com tab, set the viewport to 768x768, shift the canvas by 0/768 px and take 4 `tab.screenshot()`s (each saved 1:1 as a tool-results blob jpg), then `python3 satquad.py <slug> <z> <x0> <y0> 6 q00 q10 q01 q11`. Max ~4 screenshots per browser_repl call (bridge size limit).
- estpose: `HS=90,100,...` sets the height grid (DJI Fly obliques were 110–160 m); `HR=<row>` forces the horizon row when the sea haze fools the finder (37 Explorer 0156/0157: hz 1800).
- clean_lot: a tight detector box makes LaMa paint a ghost car — pass a generous plain box (original px) covering the whole vehicle + shadow.
- northerncoast.com.au = Professionals Northern Coast → flags-p.

## Realmark (Jason 24 Nov 2026, "Realmark Guide - Aerial Images.pdf" in /Jason Baker)
- realmark.com.au → `pill-r` (navy text-box labels with dotted markers + navy 'R' house pin with dotted marker). Already in agency_map.
- Three-quarter aerials ONLY: no top-downs / bird's-eye for Realmark (overrides "both top-downs"). Drop the `__nadir` jobs from the run file before mkday.
- Where there is a lot boundary, the guide wants an Azure Blue lot overlay on the obliques (#4E7FFF, 100%) — not built yet; flag it on boundary jobs.

## Which places get pinned (25 Nov 2026, Jason: "always pin the most important thing rather than the more irrelevant places")
Order per photo: agent's `must` places → headline landmarks (Perth CBD/Elizabeth Quay up to 7 km — Jason 25 Nov; Kings Park, Optus Stadium, Matagarup Bridge, Crown, RAC Arena, the river, Perth Zoo, unis, Perth Airport, racecourses up to 5 km — Jason 25 Nov) → beach → train station → shopping centres → schools → big parks/lakes → hospital → golf → leisure/library → other landmarks (cinema, tavern) → the park next door (≤200 m) → small parks ≤500 m.
Before this, landmarks were never auto-picked (category 'landmark' ranked last), so frames looking at the city got little reserves instead of "Perth CBD".
Filler: little parks/reserves more than 1.5 km away are never used just to reach 3 pins — a frame may go out with 1–2 strong pins instead. If a frame shows something big that isn't pinned (city, river, stadium, shopping centre), add it with `ticks`.

## Side lengths and land size: from the plan ONLY (25 Nov 2026, Jason — 28 Cameron Way went out with sides 1–4 cm off)
- Every side number on a top-down is copied EXACTLY from the land plan (deposited/survey-strata plan) into the day file `"lens"` (edge order = the `poly` edges, as strings, e.g. "9.85m"). Never computed from the cadastre, never rounded or "tidied". Land size = the plan/title figure in `"area"` with `"areaSource"`.
- The cadastre (SLIP) only gives the outline's SHAPE/position. Its corner coordinates drift a few cm, so lengths measured from it are wrong in the 2nd decimal (Cameron: 9.86 vs 9.85, 13.03 vs 13.02, 14.06 vs 14.05, 6.96 vs 6.92).
- No plan supplied → t12 prints NO side numbers and NO m², and writes PLAN_FLAGS.txt. Get the plan (title search / Landgate) or ask the agent; don't publish a top-down with made-up figures.
- Check: read every number on the finished top-down against the plan, one by one, before publishing.

## Other fixes 25 Nov (late morning)
- fencefit: a whole-outline move > 2 m must clearly beat the best move within 1.6 m (parallel neighbour fences score alike). Manito Ct now lands on the right fences automatically.
- Car check on top-downs: the detector can't see cars from straight above. Look at every `*_review.jpg` (now has a labelled 100 px grid) and box anything missed with `remove: [{"sheet": [x0,y0,x1,y1]}]`.
- Unit/strata with no boundary: put the unit's own cadastre lot in `"pinPoly"` so the house pin goes on that unit, not the complex centre. `STOREYS_FLAGS.txt` lists unit-type jobs with no `storeys`.
- Never fewer than 2 place pins (nearest named park ≤3 km as a last resort). The "Perth CBD" label sits above the towers.

## Land size from the council's IntraMaps (25 Nov 2026, Jason)
- Land size on every top-down = the council IntraMaps "Legal Area" for the lot (`council_maps.json` has the links + steps; Melville verified: 28 Cameron Way = 568 m², same as the plan). Day file: `"area": 568, "areaSource": "IntraMaps Melville Legal Area"`.
- Side lengths: only from the land plan (above). If the plan's area and IntraMaps disagree, stop and flag — don't pick one.
- Council not set up yet in council_maps.json: find its IntraMaps from the council "online maps" page, test it on the job, and add it (url + verified line + suburbs). No IntraMaps for that council → plan/title area, noted in areaSource.

## Aerial look, built into the code (Jason 25 Nov 2026 — standard approved on 54/2 Tenth Ave; Project doc claude/aerial-look-standard.md)
- ROOF PIN (default): the house pin's tip sits on the roof of the property's building, whole pin above it. t12 lifts the house point to roof height (lot middle 4.5 m; address point 3 m; apartments 3.2 m x `storeys` + roofline snap). Set `"storeys": N` on every multi-storey / apartment job (STOREYS_FLAGS.txt). LOOK at `qc/housepins_<slug>.jpg` every job; a pin over facade/driveway/neighbour -> `steps.<photo>.housepin` or fix storeys.
- SET-MATCH (after runjobs, inside t12 `set_match`/`apply_job_look`): ground Lab stats per frame vs job median, frames dE >= 2.5 get a clamped Reinhard transfer below the horizon (overlays untouched), unswapped-sky frames redone with the sky forced above the true horizon, top-downs matched to e2e/<slug>/job_look.json. `"noMatch": 1` for twilight/editor-only sets.
- Every run: all frames of a job on ONE contact sheet — nothing may stand out (sun-facing glare frames that can't be matched -> toEditor); then each frame at 100% for bands/halos at the horizon and around labels.
- Night pass 25 Nov: first run using this section (6 Pinewood Pl sun-glare frames could not be matched -> sent to editor).

## 26 Nov 2026 (night pass)
- mkday: top-downs with no lot boundary (no poly / pxpoly — strata, or cadastre unreachable on a Mac-offline night) skip the fence-check gate (there is no fence line to check). Boundary jobs still need a passing fence file.
- DJI Fly JPGs with no drone XMP and no satellite (Mac offline): pose estimated by sighting the house in each oblique (yaw = bearing to house minus its horizontal offset, pitch from the horizon, height from the house's depression angle; ~118 m on 318 Wanneroo Rd). Marked `baker:EstimatedPose="house-sighting"`. Always flag for the VA to check the house pins; prefer estpose.py against satellite when the Mac is up.
- mallison.com.au (Mallison Real Estate, same brand as mallisonre.com.au) → `mallison`.

## 1 Dec 2026 (morning run for Mon 30 Nov)
- `CLEANCACHE=1 python3 prep_day.py <day>` reuses the last clean_lot result of an unchanged photo (each clean is ~1 min; re-runs were taking 30+ min).
- Big / L-shaped lots: the house pin used the average of the lot corners, which landed on the paddock (771 Forrest Rd) or the neighbour's house (16 Lyall St, L-shaped Lots 200+263). Set `"roof": {"ll": [lat, lng]}` on the job (the house's own point) — the editor uses it for the house pin.
- Names with "Hotel"/"Tavern" get the star icon (Swan River Hotel had the water icon from "River").
- Multi-lot titles (e.g. CT 1265/874 = Lots 200 & 263): query the cadastre around the house point, sum the lot areas to match the booking land size, and draw the outer outline of the lots.

## Strata: unit number is NOT the lot number (25 Nov 2026)
3/106 Arlunya Ave is **Lot 4** on SSP 70268, not Lot 3 — I outlined Lot 3 first. Never map "unit N" to "Lot N".
Find the lot from the agent/Jason, the title (Lot on the CT), or the strata plan's schedule of unit entitlements / address list.
If none of those says it, ask before drawing. Also: a plan side may be measured to a paint mark (e.g. "0.1 short of bdy cnr") —
use the boundary figure, and DJI gimbal yaw can be ~36° off flight yaw on top-downs (check the outline lands on the fences).

- First National RS Group (fnrsgroup.com.au: Suresh Sama, Nish Jayant, Ronnie, PK) = agency `fn-rs` (Jason 1 Dec 2026, from his Byford reference): navy #084984 pins, white labels, FN board on a white post. Not the older `fn` look (Heron Johns keeps `fn`).
- Sellwood Realty (sellwoodrealty.com: Scott Ellwood) = agency `sellwood` (Jason 2 Dec 2026, from his Sheldrake Reserve reference): navy #1C4489 pins, big white labels, navy SE house pin.

## 4 Dec 2026 (morning run for Thu 3 Dec)
- Editor icon fix: "Redfox Park" got the shop icon (the `dfo` shopping rule matched inside "reDFOx") and "Rusthall Way Reserve" the hall icon ("hall" inside "Rusthall"). render.js NAME_ICON now uses \bdfo\b and \bhall\b. The live /pins editor on main still has the old rule until the editor build is deployed there — the portal shows those two with the wrong icons.
- 6 Loxton St, Dudley Park: Survey-Strata Plan 88539 (Lot 1 front 349 m², Lot 2 rear 315 m², CP3 84 m²) with both CTs supplied → drawn as the outer scheme lot 748 m². Mavic 3 Pro clock reads ~UTC+? (files named 22:36 for a 7pm flight) — ignore DJI filename times.
- Sparse site checkout: `git clone --filter=blob:none --no-checkout` + sparse-checkout keeps the clone small, but then `git add` needs `--sparse` for the new day folder (index.json went up first without the gallery files on 4 Dec).
- scripts_local/dl.py downloads every Dropbox download_link from this session's log; scripts_local/mkplaces.py builds a places .json from either amenity-map html format (+ extra/drop lists).

- **Subdivision = two versions (Jason 4 Dec 2026).** If the booking notes, the agent's email, or anything in the job's Dropbox folder mentions subdivision, zoning, R-codes, potential lots, lot splits or a development site, deliver BOTH: the normal set (outline only) and a matching set with the subdivision/zoning overlay (lot lines, zone shading, plan lengths), named `<file> - subdivision.jpg`. `prep_day.py` flags these jobs (`e2e/SUBDIV_FLAGS.txt`, `subdiv` in meta; force it with `"subdiv": 1` in days/<day>.json). Also check the agent's email thread and the Dropbox raw folder (title, plan, zoning PDFs) before building the day file, and put anything subdivision-related into the job's `notes`/`emailNotes`. List flagged jobs in the morning report as "Subdivision (2 versions): <addresses>". Example: 16 Lyall St, Ascot (Mixed Use / Residential zoning).

## 5 Dec 2026 (morning run for Fri 4 Dec)
- editor/*.js on this branch is BEHIND the live editor (main: pins/index.html has stratton, fn-rs, sellwood, lk looks). t12 timed out on `#agSel` for agency `stratton`. Fix used: `git show origin/main:pins/index.html > aerial-editor.html` before runjobs (t12 wraps it the same way). Port the new AGENCIES/house marks into editor/*.js when there is time.
- scripts_local/dl.py now reads the newest session log automatically (the hard-coded log path pointed at an old session).
- A frame dropped for a sky defect after runjobs: remove it from e2e/run_<day>.json photos AND from e2e/<slug>/<slug>.baker.json photos before mkday (prep_day rewrites the run file, so redo it after any later prep_day).
- Verna Ct, Cockburn Central = new estate: Landgate cadastre still shows the old 40 x 210 m strips; pins only.

- 5 Dec 2026: t12.py now pulls the live editor (origin/main:pins/index.html) into aerial-editor.html on every run. Editor changes go in pins/index.html on main ONLY — never edit aerial-editor.html (it's gitignored and overwritten).

## 5 Dec 2026: land size is mandatory on boundary top-downs (Jason)
- 13 Luffe Ct went out with no m² because the night run read "no title/plan in Dropbox" as "no m²" and City of Swan isn't in council_maps.json. Wrong: no plan only means no SIDE LENGTHS.
- mkday now STOPs on any top-down with a lot boundary and no `area` (or explicit `noArea` reason). Area source order (Jason 5 Dec, final): 1) what the agent provided — land size in the booking, email, or the plan/title in the Dropbox link; 2) otherwise the council's IntraMaps (every council has one). NEVER property.com.au or other portals (not accurate). `areaSource` says which.
- 5 Dec backfill: 771 Forrest Rd 8098 (Armadale IntraMaps), 11 Henrietta Ave 1994 (Armadale IntraMaps), 6 Hilton Cres 684 and 31 Middleton St 854 (property.com.au, within 0.5% of cadastre), 13 Luffe Ct 884 (property.com.au vs cadastre 887). All replaced in Finals and Tonomo re-synced.
- Exporting big _sq top-downs: run exp.js ONE job at a time (parallel runs crash Chromium) and if a 2-photo PICK crashes after the first export, export the second on its own.

- 5 Dec (Jason): property.com.au is NOT a land-size source. Correction 8 Dec: only Hilton was re-checked (Gosnells IntraMaps). Middleton 854 was property.com.au, wrong; Devon (agent) says 855, now used. Luffe 884 still unverified. 9 Dec: Luffe Ct is in the Shire of MUNDARING (SLIP LGA layer), not Swan: check Mundaring's map, not Swan's.

## 7 Dec 2026 — Stratton Realty: plain house pin ALWAYS (Jason, from Ryan)
- realestate.com.au compliance: no agency logo on the property pin. Stratton preset keeps navy place pins but the house pin is the plain house mark (no "S" logo). Never put the Stratton S back on the house pin.
- Re-exports of an editor-edited job MUST load the editor's photos (Firestore aerial_edits/<day>__<slug>): exp.js blocks Firestore, so use stratton/gexp.js with EDDIR=<folder of the editor JPGs> (fetch them in Chrome from Firestore, drop into Dropbox, download_link). 5 Dec Hilton 0226/0227 went out on raw src by mistake — fixed 7 Dec.

## Laurie Kelly top-downs (7 Dec 2026, Jason/Devon)
- Every Laurie Kelly job (lauriekelly.com.au → `black`, or `lk` board): RED lot outline (#E2181C), no blur outside, bold white m² and, under it, the zoning code (e.g. R20). Matches Devon's 31 Middleton finals.
- **16 Dec 2026 — Laurie Kelly layout changed (Leo Unasa / Devon's example, 44 Epsom Ave; Jason told Leo yes by email 16 Dec):** from 16 Dec every Laurie Kelly top-down uses the new look, built into the editor (`AGENCIES.black` / `lk` → `lkStyle:true`): thick RED outline with a WHITE line either side (white/red/white, red ≈ 6 px per 1000 px of width), side lengths in light rounded boxes with dark text (inside the lot), and the lot label as ONE light rounded box: street number in red (`#33`, `#1/49`) over the m² in dark bold, over the R-code. Still no blur outside the lot, still the disclaimer. `t12.py` passes the street number to `addLot` (9th arg, `street_no(job)`); `aerial_audit.py` FAILs an LK label with no `num` from 16 Dec. Lot-split labels (LOT 1 / LOT 2 / TOTAL) take the same box style. Older published LK jobs keep their old look unless Jason asks for a re-do.
- Zoning: set `"zone": "R20"` on the job in days/<day>.json, from the council IntraMaps zoning layer (same council source as land size). No confirmed zoning → leave `zone` out (m² only). Never guess an R-code.
- Side lengths only from a plan/title as always (`lens`).

## 8 Dec 2026 (morning run for Mon 7 Dec)
- Three top-downs shot (12 Pindipindi Lp): `"nadirMax": 3` on the job lets nadirPick keep all three (__nadir, __nadir2, __nadir3); mkday/fencefix already handle __nadirN.
- `"noArea": "<reason>"` in the day file now travels through prep_day to mkday's land-size gate.
- Serpentine Jarrahdale IntraMaps (ser.spatial.t1cloud.com, TechnologyOne) returns 403 "automated AI crawler agents blocked" to the Browser pane — no council land size for SJ Shire from the mini; Chrome had two connected browsers and none selected (unattended run can't choose).
- WA schools online (det.wa.edu.au) intake polygons are `LineString` rings, not Polygon — treat the coordinates as the ring. 12 Pindipindi Lp is in zone for West Byford PS and Byford Secondary College.
- Parity FAIL on 3 auto-levelled obliques (0329/0331/0333: pins/sky differ between batch and portal render) — same result after a clean re-run; job went to editor, flagged.

## LAND SIZE — STANDING RULE (Jason, 8 Dec 2026: "super important")
1. Land plan / title / strata plan in Dropbox or from the agent — ALWAYS first.
2. Otherwise the RIGHT council's IntraMaps (council_maps.json; Swan/Belmont need Jason's OK on the disclaimer). Name the council in areaSource.
3. NEVER property.com.au or any portal, never cadastre maths. No source → noArea with the reason, flag it, publish without m².
- 16 Dec 2026 (Jason: "if it fails do the lookup on mac mini from now on"; "landgate maps has always been wrong"): the daily run is in the cloud, and TechnologyOne council maps (*.spatial.t1cloud.com: Melville, Swan, Serpentine Jarrahdale) block cloud IPs. For those councils, when step 1 gives nothing: do the IntraMaps lookup ON JASON'S MAC MINI (jasons-mac-mini-local, never the MacBook). Reach it with the device/computer tools this thread has (list_devices → the mini; its Chrome via Claude in Chrome if the mini's browser is listed, else computer use on the mini to open Chrome), open the council_maps.json url in Chrome (the Browser pane got "AI crawler agents blocked" on SJ, 9 Dec), Address Search → Legal Area. Read only: change nothing on the mini, download nothing to it. If the mini is off, asleep, needs an approval, or the map still blocks it: noArea "council map blocked from cloud, Mac mini not reachable", flag it in the report, publish without m². NEVER Landgate/cadastre maths as a fallback.
mkday.py refuses any area whose areaSource doesn't name a plan/title or council IntraMaps.
- 8 Dec: adding a late job to a day that's already published: run mkday with MERGE=1 (without it the day's earlier jobs drop out of index.json and the day page). 21 Lateral Lp was added this way after a manual merge.
- 8 Dec: t12 now re-matches plan side lengths to the drawn edges by shape (the outline can start on a different corner after the closing-point drop) — 21 Lateral Lp top-down had 18/38 swapped before this.

## 9 Dec 2026 (morning run for Tue 8 Dec)
- Shallow clone (`--depth 1`; the full clone timed out at 2 min): t12's `git fetch origin main` times out, so first write `git -C <site clone> show origin/main:pins/index.html > aerial-editor.html`. t12 then falls back to it.
- Two flights in one booking: 94 Welshpool Rd was booked. The title in Dropbox (Unit 1/49, SP 14341) and the renamed job folder pointed to 49. Matched each flight's GPS against the cadastre and edited only the flight over the titled lot, then flagged it and sent it to the editor.
- Ghost columns from hazy Darling Scarp hills: `tune.noSolid` did NOT fix them. A hand sky line `steps.<photo>.hz` set just above the hill tops (about 0.14 of height) did.
- In the Browser pane satellite capture, set `overflow:hidden` on html/body first. Otherwise a scrollbar steals 15 px and satquad's 768 px assert fails.
- parity.py hung for more than 10 min (cdnjs/fonts blocked by the proxy). It was skipped on these toEditor jobs.

## COMMERCIAL JOBS: pin what businesses care about (Jason, 9 Dec 2026)
"Commercial properties care more about the roads around: the important connecting roads, train stations, bus stops, other industrial buildings, shopping centres, city distance, and nearby suburbs. Make sure every commercial job has this."
- Every commercial, industrial, office or retail job (booking or listing says lease/commercial/industrial/office/warehouse, or the agency is commercial: JLL, Vast Group, CBRE, Knight Frank, Colliers, Burgess Rawson and similar) gets these places in its places file and in `must`, with real coordinates:
  - the main connecting roads and highways within ~6 km, e.g. Leach Hwy, Roe Hwy, Tonkin Hwy, Albany Hwy, Orrong Rd. Use TomTom fuzzy-search with `idxSet: Str` near the property; the street result is a point on the road. TomTom worked again on 9 Dec.
  - the nearest train stations, and a bus interchange if there is a notable one
  - Perth CBD and Perth Airport, whatever the distance. Their distance labels are what commercial tenants read.
  - neighbouring suburbs or industrial precincts (e.g. Kewdale, Welshpool, Canning Vale) as place names, using TomTom `entityTypeSet: MunicipalitySubdivision`
  - shopping centres, and big neighbouring industrial landmarks or freight terminals where relevant
- Schools, small parks and reserves are low priority on commercial jobs.
- JLL (jll.com, jll.com.au) = agency `jll`: JLL red #DE0614 pins and a JLL logo board as the house pin. The preset was added to pins/index.html on 9 Dec. It wasn't pushed to main, so publish it before relying on the live editor.

- Vast Commercial Property (vastgroup.com.au, vastcommercialproperty.com.au) = agency `vast` (9 Dec 2026, Jason): red #C40F25 location pins, same red as the big Vast logo house pin. Preset live in pins/index.html.
- 94 Welshpool Rd (8 Dec): Jason confirmed the job is 94, not Unit 1/49 - a title for another unit sitting in the job folder does NOT override the booked address; when flights disagree, edit the flight over the booked address and ask.

## STRATA: ALWAYS DRAW THE COMMON PROPERTY (Jason, 9 Dec 2026 - "never want the same issue again")
2/31 Birchley Sq: the strata plan showed a shared driveway (CP3, 123 m2) and the agent had to email asking for it. Rule:
- Any job with a strata / survey-strata plan (or a unit address like 2/31): read the plan for every common property area the lot uses
  (driveway, accessway, visitor parking). Build its corners from the plan dimensions off the lot's own corners and put it in the day file:
  "cp": [{"ll": [[lat,lng],...], "label": "Common Property Driveway", "source": "SP89227 CP3 123 m2"}].
  t12 draws it on every top-down (white dashed outline, light fill, "Common Property Driveway" label) glued to the drawn lot.
- No common property on the plan (or not used by this lot): "cpNone": "<why>". aerial_audit.py FAILs a strata lot with neither.
- Never blur the common property away: if the lot is blurred outside, the driveway stays sharp (it is a poly too).

## 10 Dec 2026 (morning run for Wed 9 Dec)
- scripts_local/mkplaces.py now reads `const P=` / `P=[` maps and the `D=[` (n/la/ln) format. It still files hospitals as `park`, so they never auto-pin: tick them by hand (Fiona Stanley Hospital on 9 Nunn Cl 0007).
- steps.<photo>.hz is a fraction of the FINISHED 3:2 frame, not the 4:3 source. On 9 Nunn Cl 0008 neither 0.18 nor 0.14 kept the hazy Darling Scarp, so the frame was dropped (7 aerials left).
- Laurie Kelly top-downs: no blur outside the lot, by design (7 Dec rule). A QC agent will call it a defect, so tell it first.
- 11_oats_st__nadir4 fencefit moved the outline 6.3 m and was right. Stripping the pxpoly let the editor snap misregister the outline.
- 17 Dec 2026 (16 Dec run): wedge-shaped lots (55 Deller Dr: rear 14.75 m, frontage ~26 m, long sides 14 deg apart) count as "box-shaped" for the editor's gridAng squaring and get forced into a rectangle that misses the fences. Set `"noSquare": true` on such jobs. New day-file keys (t12 html patch): `"lensScale": 0.75` shrinks side-length labels when two short frontage segments overlap; `"areaRoomy": 1` puts the m² at the roomiest point inside an L-shaped lot (centroid falls in the notch, 7/60 Villena Pde). DJI Fly DNG filenames end in `_0185.jpg`, so nadirPick patterns need `_0185.` not `_0185_` (no match silently falls back to the auto pick). prep_day's subdivision regex also matches "lots 506" in notes.

## 23 Dec 2026 (morning run for Tue 22 Dec)
- Editor auto level tilted frames that face the Darling Scarp (up to 1.7 deg, it levels to the sloping hills) and undid prep_day's levelling. Set `"noAutoLevel": true` on the job and compare the finals with lvl/.
- DJI Mini 4 Pro (FC8482) GimbalYawDegree was ~45 deg off on every frame; FlightYawDegree was right. Rewrite it in working copies before regall.
- steps.<photo>.hz set just above the hills keeps the scarp from fading into the new sky (136A West Rd 0127/0128/0133).
- A place can be listed at several points in the places file (Swan River wraps Bassendean); ticks now take the one in view. New `steps.<photo>.lift`: {"Swan River": 130} raises one box label, e.g. clear of the skyline.
- Rear lot with no title (136A West Rd, Jason asked for the outline): trace fence corners on the straightest top-down, scale with the Landgate parent frontage/depth, check the traced area against the advertised lot size (573 v 573 m2), carry the corners to the second top-down by SIFT homography, and set `poly` + `pxpoly` + `nosnap` on both nadir jobs in the run file (corners kept in the day file as outlineLL / outlinePx). No m2 printed without a title. edgeruler's "UP = OUTSIDE" label is wrong on the concave edges of an L-shaped lot: tell the checker.

## 25 Dec 2026 (Thu 24 Dec shoot: 26 Flinn Ave, 10 Bogey Wy)
- `"levels": {"_0165_": -0.55, ...}` on a job in the day file = hand-measured tilt per photo (+ = right side high), wins over the skyline finder. Use it with `"noAutoLevel": true` when frames face the Darling Scarp: the finder read a sloping ridge as tilt (0169 Flinn got -2.0 deg). Measure the flat/ocean frames of the flight; the hill frames get about the same angle.
- Mini 4 Pro horizons are slightly bowed (middle ~7 px lower than the ends at 4032 wide): judge level by the two ends, not one half.
- A 270/90 street turn is only 2016 px deep on a Mini frame: a 36 m lot at ~50 m height does not fit, use streetRot 0/180 (the existing rule) and say so in the report.
- New-estate lots: the drone takes off below the house pad, so nadir height was 4.1 m too big on Bogey (sized to the fence bases by hand in reg_all).
- City of Wanneroo IntraMaps is on t1cloud and blocks the container (403). City of Armadale works.
- Mini 4 Pro aiming: use f35 = 27 (not 24), pitch = GimbalPitch (or up to ~1 deg flatter where the far ground is lower), yaw = FlightYaw + 3 to 8 deg. Solve it against two landmarks you can see (an oval, a station), then set the house pin by hand with `housepin`. With 24 mm every distant pin lands too low or too close.
- prep_day now copies `noAutoLevel` and `steps` from the day file. `levels` {"_0165_": -0.55} is a per-photo tilt. `camsFinal` and `outlinePx` in the day file record what was used; re-apply them by hand after any prep_day.
- Ocean frames: set `steps.<photo>.hz` ~0.013 below the true sea line, and run those photos as their own job with `"tune": {"landUp": 0.012}`. The default leaves a blue smudge above the water. The live editor doesn't read `tune`, so parity can differ there.
- Wedge lots: remove `gridAng` on the __nadir jobs and set `pxpoly` by hand on the fence bases.
- To halve render time, run a second clone (t12 on port 8766) side by side.

## 30 Dec 2026 (Tue 29 Dec shoot: 6 Kyarra St, Innaloo)
- When regall's oblique cameras disagree with the horizon (this flight: pitch up to 2.8 deg out), solve them from the terrain skyline: `skysolve.py` then `tiesolve.py`. Far pins then land within ~20 px. Flat-sea frames can settle on the wrong yaw (0182 was 9 deg off): check one tower or road by eye and give it a start yaw. Put the solved cams in reg_all.json with sc >= sc0; `levels` = minus the solved roll.
- New step in t12.py: `steps.<photo>.tip` {"Trigg Beach": [745, 216]} sets exact pin tips (3000x2000 frame) after `ticks`. Use the terrain-projected point minus 125 px, because the editor projects on flat ground. Beach tips go on the visible coastline, CBD tip on top of the towers.
- Don't start your own http.server on 8765: t12 uses that port and every render then fails on #tabBtnPins.
- clean_lot removed a neighbour's car (0178) and a non-person (0171): look at the sheets, use `keep`.
- City of Stirling map: see council_maps.json.
- **Scott Ellwood (Sellwood Realty) = pin on the house only (Jason, 30 Dec 2026).** No CBD, beach or other place pins, even when his booking mentions them (frame the shots that way, don't label them). `agent_prefs.json` applies it from the day file's `who`; prep_day prints "house pin only". The "every aerial carries place pins" rule does not apply to these jobs. Boundary and lot size on the top-downs stay. Add other agents' standing preferences to that file.

## 31 Dec 2026 (Wed 30 Dec shoot: 9/296 The Strand, Dianella)
- Flat inland skyline: skysolve can lock on a wrong yaw (0185 was 6 deg off). Reset yaw to FlightYaw (GimbalYaw was ~10 deg wrong on this Mavic 3 flight) and let tiesolve refine it. Shots matched to z17 satellite, z20 was blank.
- Villa in a strata row: find the unit from the ground photos (patio roof, fence colour, cooler box), then triangulate a roof object from 4 obliques for the exact house point, and set `housepin` per photo.
- False pale-blue hill beside the CBD (0184): the editor keeps a strip of the camera's old sky next to tall towers. `hz` does NOT fix it. `fixsky_strand.py` recolours that strip in the lvl/ photo to match the new sky's bright horizon; run it AFTER the last prep_day (prep_day rewrites lvl/). Check by stretching the contrast of the horizon strip.
- Globs like `*0184*` also match the time in DJI names (184652): use `*_0184_*`.
- skysolve.py / tiesolve.py on this branch are still hard-coded for Kyarra: change slug, satellite and start cams.

## Automatic pins: close parks and hand-only places (31 Dec 2026, Jason)
- **Close parks.** 9/296 The Strand went out without Leeds The Strand Reserve (next door) and Surrey Pola Reserve (216 m) because the places file was written by hand and its nearest entry was 840 m away. prep_day now runs `autopins.add_near_parks`: every named park whose edge is within 300 m goes into the places file marked `near`, and t12 ranks those first. Hand `ticks` skip the ranking, so t12 prints `NEARPARK?` when a close park is in the photo but not ticked: add it.
- Clear every line in `e2e/NEARPARK_FLAGS.txt` before publishing. A park with no name in Landgate/OSM gives a Google Maps link: open it in Chrome, read the name, add it to the places file, run `python3 autopins.py <places.json> --write`. The park lookup servers are often busy; run it again if it says outlines not checked.
- **Never automatic:** places of worship of any faith (mosques, churches, temples) and Australian Islamic College (any campus; agents complain about the pin). Keep them in the places file, they show in the editor as potential pins. Never put them in `ticks`; t12 skips them. Only an agent asking by name (`must`) puts one on. Every other school is automatic, religious ones included (Jason, 31 Dec: "put all religious schools on but put off australian islamic college").
- The lists are `hand_only_places.json` here and `HAND_SCHOOLS` / `WORSHIP_*` in pins/index.html on main: change both.
