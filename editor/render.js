// ================= icons (white, drawn in a unit box -1..1) =================
const ICONS = {
  tree(c){ c.beginPath(); c.moveTo(0,-.88); c.lineTo(.36,-.42); c.lineTo(.2,-.42); c.lineTo(.52,0); c.lineTo(.3,0); c.lineTo(.66,.42); c.lineTo(-.66,.42); c.lineTo(-.3,0); c.lineTo(-.52,0); c.lineTo(-.2,-.42); c.lineTo(-.36,-.42); c.closePath(); c.fill(); c.fillRect(-.09,.4,.18,.42); },
  park(c){ ICONS.tree(c); },
  water(c){ c.lineWidth=.16; c.lineCap="round"; for (const y of [-.38,0,.38]){ c.beginPath(); c.moveTo(-.75,y); c.bezierCurveTo(-.45,y-.25,-.3,y+.25,0,y); c.bezierCurveTo(.3,y-.25,.45,y+.25,.75,y); c.stroke(); } },
  beach(c){ c.beginPath(); c.moveTo(-.8,-.05); c.quadraticCurveTo(0,-.95,.8,-.05); c.closePath(); c.fill(); c.lineWidth=.12; c.beginPath(); c.moveTo(0,-.3); c.lineTo(.12,.6); c.stroke(); c.beginPath(); c.moveTo(-.8,.72); c.quadraticCurveTo(0,.45,.8,.72); c.stroke(); },
  school(c){ c.beginPath(); c.moveTo(-.85,-.2); c.lineTo(0,-.62); c.lineTo(.85,-.2); c.lineTo(0,.22); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.48,0); c.lineTo(-.48,.42); c.quadraticCurveTo(0,.72,.48,.42); c.lineTo(.48,0); c.lineTo(0,.24); c.closePath(); c.fill(); c.lineWidth=.08; c.beginPath(); c.moveTo(.7,-.12); c.lineTo(.7,.42); c.stroke(); },
  child(c){ c.beginPath(); c.arc(0,-.52,.26,0,7); c.fill(); c.beginPath(); c.moveTo(-.42,-.12); c.lineTo(.42,-.12); c.lineTo(.3,.3); c.lineTo(.3,.8); c.lineTo(.07,.8); c.lineTo(0,.4); c.lineTo(-.07,.8); c.lineTo(-.3,.8); c.lineTo(-.3,.3); c.closePath(); c.fill(); },
  library(c){ c.beginPath(); c.moveTo(0,-.4); c.quadraticCurveTo(-.45,-.62,-.85,-.5); c.lineTo(-.85,.5); c.quadraticCurveTo(-.45,.38,0,.6); c.quadraticCurveTo(.45,.38,.85,.5); c.lineTo(.85,-.5); c.quadraticCurveTo(.45,-.62,0,-.4); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation="destination-out"; c.lineWidth=.08; c.beginPath(); c.moveTo(0,-.36); c.lineTo(0,.56); c.stroke(); c.restore(); },
  pool(c){ c.beginPath(); c.arc(.32,-.5,.2,0,7); c.fill(); c.lineWidth=.17; c.lineCap="round"; c.lineJoin="round"; c.beginPath(); c.moveTo(-.65,-.05); c.lineTo(-.15,-.3); c.lineTo(.25,-.05); c.stroke(); ICONS._waves(c,[.28,.6]); },
  _waves(c,ys){ c.lineWidth=.13; c.lineCap="round"; for (const y of ys){ c.beginPath(); c.moveTo(-.8,y); c.bezierCurveTo(-.5,y-.18,-.3,y+.18,0,y); c.bezierCurveTo(.3,y-.18,.5,y+.18,.8,y); c.stroke(); } },
  stadium(c){ c.lineWidth=.13; c.beginPath(); c.ellipse(0,.05,.82,.5,0,0,7); c.stroke(); c.beginPath(); c.ellipse(0,.05,.45,.24,0,0,7); c.stroke(); c.fillRect(-.66,-.85,.1,.5); c.fillRect(.56,-.85,.1,.5); c.fillRect(-.74,-.92,.26,.14); c.fillRect(.48,-.92,.26,.14); },
  shop(c){ c.beginPath(); c.moveTo(-.62,-.3); c.lineTo(.62,-.3); c.lineTo(.72,.78); c.lineTo(-.72,.78); c.closePath(); c.fill(); c.lineWidth=.12; c.beginPath(); c.arc(0,-.3,.3,Math.PI,0); c.stroke(); },
  train(c){ c.beginPath(); roundRect(c,-.55,-.8,1.1,1.25,.22); c.fill(); c.save(); c.globalCompositeOperation="destination-out"; c.fillRect(-.4,-.6,.8,.42); c.beginPath(); c.arc(-.27,.17,.11,0,7); c.arc(.27,.17,.11,0,7); c.fill(); c.restore(); c.lineWidth=.12; c.lineCap="round"; c.beginPath(); c.moveTo(-.35,.55); c.lineTo(-.6,.88); c.moveTo(.35,.55); c.lineTo(.6,.88); c.stroke(); },
  bus(c){ c.beginPath(); roundRect(c,-.6,-.75,1.2,1.35,.18); c.fill(); c.save(); c.globalCompositeOperation="destination-out"; c.fillRect(-.45,-.55,.9,.45); c.beginPath(); c.arc(-.3,.3,.1,0,7); c.arc(.3,.3,.1,0,7); c.fill(); c.restore(); c.fillRect(-.5,.6,.22,.2); c.fillRect(.28,.6,.22,.2); },
  hospital(c){ c.fillRect(-.22,-.75,.44,1.5); c.fillRect(-.75,-.22,1.5,.44); },
  golf(c){ c.lineWidth=.1; c.beginPath(); c.moveTo(-.2,.65); c.lineTo(-.2,-.8); c.stroke(); c.beginPath(); c.moveTo(-.2,-.8); c.lineTo(.6,-.52); c.lineTo(-.2,-.24); c.closePath(); c.fill(); c.beginPath(); c.ellipse(0,.7,.62,.16,0,0,7); c.fill(); },
  plane(c){ c.beginPath(); c.moveTo(0,-.9); c.quadraticCurveTo(.12,-.9,.12,-.6); c.lineTo(.12,-.15); c.lineTo(.85,.25); c.lineTo(.85,.42); c.lineTo(.12,.18); c.lineTo(.12,.55); c.lineTo(.35,.75); c.lineTo(.35,.88); c.lineTo(0,.78); c.lineTo(-.35,.88); c.lineTo(-.35,.75); c.lineTo(-.12,.55); c.lineTo(-.12,.18); c.lineTo(-.85,.42); c.lineTo(-.85,.25); c.lineTo(-.12,-.15); c.lineTo(-.12,-.6); c.quadraticCurveTo(-.12,-.9,0,-.9); c.fill(); },
  city(c){ c.fillRect(-.8,-.1,.4,.9); c.fillRect(-.32,-.75,.42,1.55); c.fillRect(.18,-.4,.32,1.2); c.fillRect(.56,.05,.26,.75); },
  uni(c){ ICONS.school(c); },
  star(c){ c.beginPath(); for (let i=0;i<10;i++){ const r = i%2 ? .36 : .85, a = -Math.PI/2 + i*Math.PI/5; c.lineTo(Math.cos(a)*r, Math.sin(a)*r); } c.closePath(); c.fill(); },
  house(c){ // roof outline + walls + window + ground swoosh, like the house marker in our finals
    c.lineWidth=.1; c.lineJoin="round"; c.lineCap="round";
    c.beginPath(); c.moveTo(-.88,-.02); c.lineTo(0,-.78); c.lineTo(.88,-.02); c.stroke();
    c.beginPath(); c.moveTo(-.62,-.16); c.lineTo(0,-.66); c.lineTo(.62,-.16); c.lineTo(.62,.44); c.lineTo(-.62,.44); c.closePath(); c.fill();
    c.fillRect(-.6,-.62,.16,.3);
    c.save(); c.globalCompositeOperation="destination-out"; const wx=.05, wy=-.08, ws=.15; c.fillRect(wx,wy,ws,ws); c.fillRect(wx+ws+.04,wy,ws,ws); c.fillRect(wx,wy+ws+.04,ws,ws); c.fillRect(wx+ws+.04,wy+ws+.04,ws,ws); c.restore();
    c.beginPath(); c.moveTo(-.95,.68); c.quadraticCurveTo(0,.4,.95,.68); c.quadraticCurveTo(0,.52,-.95,.68); c.fill();
  }
};
const CAT_ICON = { transport:"train", education:"school", health:"hospital", leisure:"pool", park:"park", playground:"sport", reserve:"pine", regional_park:"pine", lake:"lake", river:"lake", marina:"lake", beach:"sand", school:"school", university:"school", tafe:"school", childcare:"child", library:"library", aquatic:"pool", recreation:"pool", sport:"track", stadium:"stadium", shopping:"shop", regional_shopping:"shop", train:"train", bus:"bus", hospital:"hospital", medical:"medical", golf:"golf", airport:"plane", city:"city", community:"hall", landmark:"star", other:"star" };
const ICON_CHOICES = [["park","Park"],["pine","Reserve / bushland"],["picnic","Gardens / picnic"],["lake","Lake / wetland"],["sand","Beach"],["lounger","Beach / pool club"],["palm","Foreshore"],["school","School / uni"],["child","Childcare"],["library","Library"],["book","Books / learning"],["pool","Pool / leisure centre"],["swim","Swimming pool"],["sport","Playground / sport"],["track","Oval / track"],["field","Sports field"],["stadium","Stadium"],["arts","Arena / arts centre"],["racing","Racecourse"],["golf","Golf"],["shop","Shopping centre"],["mall","Shops / retail"],["bag","Shop"],["train","Train station"],["bus","Bus"],["hospital","Hospital"],["medical","Medical"],["hall","Community / hall"],["govt","Civic / government"],["civic","Town hall"],["gazebo","Pavilion"],["lookout","Lookout"],["beach","Beach (umbrella)"],["plane","Airport"],["city","City"],["star","Other"]];
const NAME_ICON = [[/golf/i,"golf"],[/\bhotel\b|tavern/i,"star"],[/village (park|green|reserve)/i,"park"],[/\bzoo\b|wildlife|sanctuary|reptile|animal park/i,"park"],[/racecourse|turf club|raceway/i,"racing"],[/station/i,"train"],[/hospital/i,"hospital"],[/medical|clinic|health/i,"medical"],[/library/i,"library"],[/stadium|arena/i,"stadium"],[/aquatic|leisure|recreation centre|swim/i,"pool"],[/oval|sports? ground|reserve.*oval/i,"track"],[/skate ?park|skatepark/i,"sport"],[/early learning|childcare|child care|kindergarten|kindy|daycare/i,"child"],[/school|college|university|tafe|campus|montessori|grammar/i,"school"],[/shopping|plaza|westfield|forum|centro|marketplace|shopping city|\bdfo\b|outlet|homemaker|(park|town|city|village|square|central) centre|\biga\b|woolworths|coles|aldi|foods? market|supermarket/i,"shop"],[/beach/i,"sand"],[/\blake\b|wetland|swamp|river|\bdam\b|reservoir/i,"lake"],[/foreshore/i,"palm"],[/lookout/i,"lookout"],[/playground/i,"sport"],[/skate ?park|skatepark/i,"sport"],[/early learning|childcare|child care|kindergarten|kindy|daycare/i,"child"],[/school|college|university|tafe|campus|montessori|grammar/i,"school"],[/shopping|plaza|westfield|forum|centro|marketplace|shopping city|village|\bdfo\b|outlet|homemaker|boulevard/i,"shop"],[/community centre|\bhall\b|club ?house/i,"hall"],[/gardens/i,"park"],[/bushland|nature reserve|regional park|reserve/i,"pine"],[/park/i,"park"]];
function iconForPlace(name, cat){ for (const [re, ic] of NAME_ICON) if (re.test(name||"")) return ic; return CAT_ICON[cat] || "star"; }
const _icoImg = {};
function iconImg(name){ const src = ICON_BMP[name]; if (!src) return null; let im = _icoImg[name]; if (!im){ im = _icoImg[name] = new Image(); im.onload = ()=>{ if (typeof requestDraw === "function") requestDraw(); }; im.src = src; } return im.complete && im.naturalWidth ? im : null; }
function roundRect(c,x,y,w,h,r){ r=Math.min(r,w/2,h/2); c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function drawIcon(c, name, cx, cy, size, R){ if (R){ const im = iconImg(name); if (im){ const d = 2*R*.86; c.drawImage(im, cx-d/2, cy-d/2, d, d); return; } } const f = ICONS[name] || ICONS.star; c.save(); c.translate(cx,cy); c.scale(size,size); c.fillStyle="#fff"; c.strokeStyle="#fff"; f(c); c.restore(); }

// ================= pins: one preset per agency, measured from the editors' delivered finals (3000 px wide) =================
const AGENCIES = {
  "red":         { name:"Laurie Kelly — red pins (Devon, Daniel, Franklin; Cooper Winter)",            kind:"pin",  color:"#E2181C", house:{ type:"pin", w:240, h:340, mark:"house", ring:true } },
  "grey":        { name:"Default — plain grey pins (agency not recognised)", kind:"pin", color:"#8A8A8A", house:{ type:"pin", w:240, h:340, mark:"house", ring:true } },
  "rodway":      { name:"Rodway Group — black pins", kind:"pin", color:"#111111", line:"#2A2A2A", house:{ type:"pin", w:240, h:340, mark:"house", ring:true } },
  "black":       { name:"Laurie Kelly — black pins", kind:"pin", color:"#111111", line:"#FFFFFF", lotWidth:9, lotOutside:"none", lensInside:true, lensWeight:700, lensK:0.62, areaFit:0.4, house:{ type:"pin", w:240, h:340, mark:"house", ring:true } },   /* 11 Nov (Jason): Laurie Kelly pins black from now on, "more clean" */
"charcoal":    { name:"Raspa — charcoal pins (John O'Brien, Simon Raspa)", kind:"pin", color:"#3A3C40", house:{ type:"pin", w:240, h:340, mark:"house", ring:true } },
  "beshay":      { name:"Beshay Realty — cream flag labels + cream B. pin (David Beshay)", kind:"cream", color:"#F3EFE6", line:"#F3EFE6", scale:1.6, bigHouse:true, house:{ type:"pin", w:190, h:269, mark:"beshay", markR:.86, color:"#F3EFE6" } },   /* 4 Nov (Jason): Beshay's own look — cream B. pin, cream uppercase flags on thin lines */   /* 3 Nov (Jason); 4 Nov: Beshay's own black B. pin (white B, sage dot) */
  "c21":         { name:"Century 21 — Obsessed Grey pins + square C21 seal board (Josh Brockhurst)", kind:"pin", color:"#252526", line:"#BEAF87", lotFill:"rgba(0,0,0,.55)", lotWidth:9, house:{ type:"board", w:178, h:178, stem:260, mark:"c21" } },   /* 4 Nov (Jason, C21 marketing): top-down = thin gold outline + black transparency inside the lot; 10 Nov (Jason): blur outside the lot too */   /* 3 Nov (Jason): square C21 seal board on a post */
  "grey-s":      { name:"Grey pins + S logo (Kasey Summers, Semple)",               kind:"pin",  color:"#9C9C9C", house:{ type:"pin", w:255, h:360, mark:"s", markR:.9, ring:true } },
  "black-photo": { name:"Black pins + agent photo (Jayden Cooke)",          kind:"pin",  color:"#060606", house:{ type:"pin", w:236, h:330, mark:"photo", markR:.69 } },
  "navy":        { name:"Navy pins + emblem (Biljana)",                     kind:"pin",  color:"#122068", scale:.88, house:{ type:"board", w:170, h:143, stem:300, mark:"emblem" } },
  "navy-h":      { name:"Harcourts — navy pins + H board (Tim Fidock, Mario Condipodero)",          kind:"pin",  color:"#022048", house:{ type:"board", w:178, h:178, stem:240, mark:"hboard" } },
  "fn":          { name:"Blue pins + First National board (Suresh Sama, Nish Jayant)",   kind:"pin",  color:"#004480", scale:.88, house:{ type:"board", w:142, h:142, stem:250, mark:"fn" } },
  "orange":      { name:"Top Realty — orange pins + small black house pin on a white post (Raymond Chen)", kind:"pin",  color:"#F4783C", house:{ type:"pin", w:144, h:196, stem:296, mark:"house", color:"#111111" } },
  "green-belle": { name:"Green pins + belle (Shane Garrett, Cory Garrett, Megan Topham)", kind:"pin", color:"#22644E", house:{ type:"pin", w:176, h:281, mark:"belle", markR:.91 } },
  "flags-p":     { name:"Red flags + P pin (Professionals: Annique Woodford, Nic Pulvirenti, Stephanie Briers, Emma Scharf, James Kennedy; Armadale: Grant Wilson)", kind:"flag", color:"#FF2744", scale:1.3, bigHouse:true, house:{ type:"pin", w:208, h:296, color:"#3C3C3C", mark:"p", markR:.85 } },   /* 11 Nov (Jason): Professionals P pin bigger */
  "yellow":      { name:"Yellow labels + address (Gregory Swiatek, Shah Akbari)", kind:"ylab", color:"#F4DC00", house:{ type:"label" } },
  "simple":      { name:"Simple — dark labels on thin lines, name + distance (28 Oct template)", kind:"simple", color:"#34373B", house:{ type:"pin", w:150, h:206, outline:true, color:"#FFFFFF" } },
  "pill-r":      { name:"Navy labels + R pin (Mandie Cubeddu)",             kind:"pill", color:"#223454", house:{ type:"pin", w:150, h:190, stem:240, mark:"r", markR:.9 } /* 25 Nov: Jason "drone logo too small" (was 82x104) */ },
  "realty-plus": { name:"Realty Plus — teal pins + board (Tracy Garbes, Leonie Adam)",     kind:"pin",  color:"#7ACCD6", scale:.88, house:{ type:"board", w:220, h:183, stem:170, mark:"realty" } },
  "peard":       { name:"Navy pins + Peard board (Wesley Majeks)",          kind:"pin",  color:"#0E2357", scale:.88, house:{ type:"board", w:285, h:111, stem:160, mark:"peard" } },
  "ausvision":   { name:"Aus Vision Realty — red pins + Aus Vision logo pin (Lucy Deng, Heidi Yang, Martin Ma)", kind:"pin", color:"#B9232E", house:{ type:"pin", w:240, h:340, mark:"ausvision", markR:.74, ring:true } },   /* 18 Nov (Jason): red pins, white labels, logo house pin */
  "mallison":    { name:"Navy pins + Mallison logo (Oshi Thilakarathna)",   kind:"pin",  color:"#0B2A4F", scale:.88, house:{ type:"board", w:300, h:69, stem:180, mark:"mallison" } }
};
const HOUSE_STYLES = {
  "":        { name:"Default (ring, or the agency logo)" },
  classic:   { name:"Classic pin", house:{ type:"pin", w:226, h:322, mark:"house" } },
  ring:      { name:"Pin with white ring", house:{ type:"pin", w:240, h:340, mark:"house", ring:true } },
  white:     { name:"White pin on a post", house:{ type:"pin", w:150, h:208, stem:200, mark:"house-black", color:"#FFFFFF" } },
  board:     { name:"Square sign on a post", house:{ type:"board", w:170, h:170, stem:220, mark:"houseboard" } },
  big:       { name:"Big pin", house:{ type:"pin", w:290, h:410, mark:"house" } }
};
// 31 Oct 2026 (Jason): every job uses the same SMALL pins — pin head ≈109 px wide and label ≈95 px tall per 3000 px of photo
// (measured from his Top Realty reference). One size for all agencies; house pins capped to the same small size.
const PIN_K = .77, HOUSE_MAXW = 216;   /* 12 Nov (Jason): house pin 1.5x bigger (was 144) */
function agency(){ const A0 = AGENCIES[prefs.agency] || AGENCIES.grey, o = HOUSE_STYLES[prefs.houseStyle||""];
  const A = Object.assign({}, A0, { scale:PIN_K * ((A0.kind==="cream" || A0.kind==="flag") ? (A0.scale||1) : 1) }, o && o.house ? { house:o.house } : {});   /* Beshay cream labels sized to their own reference */
  const H = A.house; if (H && H.type === "pin" && H.w > HOUSE_MAXW && prefs.houseStyle !== "big" && !A0.bigHouse) A.house = Object.assign({}, H, { w:HOUSE_MAXW, h:Math.round(HOUSE_MAXW*H.h/H.w) });
  return A; }
function pinColour(){ return prefs.pinColor || agency().color; }
function houseColour(){ const h = agency().house; return h.color || pinColour(); }
function shade(hex, pct){ const n=parseInt(hex.slice(1),16); const f=v=>Math.max(0,Math.min(255,Math.round(v + 255*pct/100))); return `rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`; }
const _imgs = {};
function cachedImg(src){ if (!src) return null; let im = _imgs[src]; if (!im){ im = _imgs[src] = new Image(); im.onload = ()=>requestDraw(); im.src = src; } return im.complete && im.naturalWidth ? im : null; }
function logoImg(){ return cachedImg(prefs.logo); }
function markImg(){ const m = agency().house.mark; return logoImg() || (AGENCY_MARKS[m] ? cachedImg(AGENCY_MARKS[m]) : null); }
const LABEL_FONT = ()=>`"${prefs.labelFont}", "Source Sans 3", "Myriad Pro", "Segoe UI", sans-serif`;
// pin: head 141×200, label 116 tall, text 72, 34 from head edge to text, 33 right pad, corner 6, 86% white.
// flag: box 128 tall, text 52 white, pads 18/14, 9 px stem. pill: 108 tall, text 64 white, pad 39, white ring, dotted stem.
function pinGeom(p, pin){
  const A = agency(), s = p.w/3000 * (prefs.pinScale/100) * (A.scale||1);
  const house = !!pin.house, kind = house ? (A.house.type === "label" ? A.kind : "house") : A.kind;
  const g = { s, kind, house, lift:0, flip:false };
  const text = house ? houseText() : (pin.name||"");
  if (house && A.house.type !== "label"){
    const H = A.house, w = H.w*s, h = H.h*s;
    g.lift = (H.stem||0)*s + (pin.lift||0);
    if (H.type === "board"){
      g.board = true; g.box = [pin.ex - w/2, pin.ey - g.lift - h, w, h]; g.tipY = pin.ey - g.lift; g.hx = pin.ex; g.hy = g.box[1] + h/2; g.R = w/2;
    } else {
      g.mw = w; g.mh = h; g.R = w/2; g.tipY = pin.ey - g.lift; g.hx = pin.ex; g.hy = g.tipY - h + g.R; g.box = [pin.ex - g.R, g.tipY - h, w, h];
      if (H.outline){ // "simple": hollow white pin with the street address in a dark box above it
        const t = houseText().split(",")[0].replace(/^(.*?\b(?:St|Street|Rd|Road|Ave|Avenue|Dr|Drive|Way|Wy|Cres|Crescent|Ct|Court|Pl|Place|Cir|Circle|Cct|Circuit|Tce|Terrace|Pde|Parade|Bvd|Blvd|Boulevard|Lane|Ln|Cl|Close|Rise|Gr|Grove|Hwy|Highway|Loop|Mews|Vista|View|Esp|Esplanade|Gdns|Gardens|Pkwy|Parkway|Retreat|Rtt|Link|Ramble|Bend)\b).*$/i,"$1"), fs = 54*s; ctx.font = `600 ${fs}px ${LABEL_FONT()}`; const lw = 30*s + ctx.measureText(t).width + 30*s, lh = 100*s;
        g.label = { x:pin.ex - lw/2, y:g.tipY - h - 22*s - lh, w:lw, h:lh, fs, side:"top", tx:pin.ex - lw/2 + 30*s, text:t };
      }
    }
    return g;
  }
  const FS = { pin:72, flag:52, pill:64, ylab:52, simple:54 }[kind];
  const text2 = kind === "simple" && !house ? (distText(pin) ? `${text} - ${distText(pin)}` : text) : kind === "cream" ? text.toUpperCase() : text;
  if ("letterSpacing" in ctx) ctx.letterSpacing = kind === "cream" ? `${2.2*s}px` : "0px";
  ctx.font = kind === "cream" ? `600 ${44*s}px ${LABEL_FONT()}` : `${kind==="simple"?600:400} ${FS*s}px ${LABEL_FONT()}`;
  const tw = ctx.measureText(text2).width;
  if (kind === "flag" || kind === "pill" || kind === "ylab" || kind === "simple" || kind === "cream"){
    const fh = ({ flag:128, pill:108, ylab:114, simple:100, cream:84 })[kind]*s, padL = ({ flag:18, pill:39, ylab:24, simple:30, cream:34 })[kind]*s, padR = ({ flag:14, pill:39, ylab:24, simple:30, cream:34 })[kind]*s, fw = padL + tw + padR;
    g.lift = ({ flag:110, pill:150, ylab:120, simple:170, cream:260 })[kind]*s + (pin.lift||0);
    const off = pin.off == null ? .5 : pin.off; let y = pin.ey - g.lift - fh, x = pin.ex - Math.max(fh/2, Math.min(fw - fh/2, fw*off));
    if (kind === "cream"){ x = pin.ex - 2.4*s; if (off > .8 || x + fw > p.w - 14*s) x = pin.ex + 2.4*s - fw; x = Math.max(14*s, Math.min(p.w - fw - 14*s, x)); }   /* 5 Nov (Jason): Beshay line sits on the label's LEFT edge, like his reference (flips to the right edge only near the right side) */
    if (kind === "cream" && pin.flip){ y = pin.ey + g.lift; if (y + fh > p.h - 14*s){ y = p.h - 14*s - fh; g.lift = y - pin.ey; } }   /* 5 Nov: label BELOW the place (line goes up to it) — lets crowded far pins fit */
    else if (kind === "cream" && y < 14*s){ const d = Math.min(14*s - y, g.lift - 70*s); if (d > 0){ g.lift -= d; y = pin.ey - g.lift - fh; } }
    g.box = [x, y, fw, fh]; g.tipY = (kind === "cream" && pin.flip) ? pin.ey + g.lift : pin.ey - g.lift; g.flag = { x, y, w:fw, h:fh, fs:(kind==="cream"?44:FS)*s, tx:x+padL, text:text2 };
    return g;
  }
  const mw = 141*s, mh = 200*s, R = mw/2;
  g.lift = 0; g.flip = !!pin.flip; /* editors never put pins on stems */ g.mw = mw; g.mh = mh; g.R = R;
  g.tipY = g.flip ? pin.ey + g.lift : pin.ey - g.lift;
  g.hx = pin.ex; g.hy = g.flip ? g.tipY + mh - R : g.tipY - mh + R;
  g.box = [g.hx-R, g.flip ? g.tipY : g.tipY-mh, mw, mh];
  const fs = 72*s, lh = 116*s, side = ["left","top","bottom"].includes(pin.side) ? pin.side : "right";
  if (side === "top" || side === "bottom"){ // label centred over (or under) the head, the head tucked into its edge — as in the grey finals
    const lw = 33*s + tw + 33*s, lx = g.hx - lw/2, ly = side === "top" ? g.hy - R + 13*s - lh : g.hy + R - 13*s;
    g.label = { x:lx, y:ly, w:lw, h:lh, fs, side, tx: lx + 33*s };
  } else {
    const lw = R + 34*s + tw + 33*s, lx = side === "right" ? g.hx : g.hx - lw;
    g.label = { x:lx, y:g.hy - lh/2, w:lw, h:lh, fs, side, tx: side==="right" ? g.hx + R + 34*s : lx + 33*s };
  }
  return g;
}
function markerPath(c, g, tipX, tipY){
  const d = g.mh - g.R, beta = Math.acos(Math.min(1, g.R/d)), dir = g.flip ? -Math.PI/2 : Math.PI/2;
  c.beginPath(); c.moveTo(tipX, tipY);
  c.lineTo(g.hx + g.R*Math.cos(dir+beta), g.hy + g.R*Math.sin(dir+beta));
  c.arc(g.hx, g.hy, g.R, dir+beta, dir-beta+Math.PI*2, false);
  c.closePath();
}
function drawEmblem(c, x, y, w, h){ // navy / grey / teal mark, vector-traced (unit: 1 = mark height)
  c.save(); c.translate(x, y); const k = h/287; c.scale(k, k); c.translate(-145, -75);
  c.fillStyle = "#13216A"; c.beginPath(); c.moveTo(168, 100); c.arc(175, 218, 120, -1.63, 1.63, true); c.closePath(); c.fill();
  c.fillStyle = "#C7C7C7"; c.beginPath(); c.moveTo(168,104); c.lineTo(282,150); c.lineTo(282,286); c.lineTo(168,334); c.closePath(); c.fill();
  c.fillStyle = "#5AB0BD";
  c.beginPath(); c.moveTo(145,90); c.quadraticCurveTo(300,40,385,160); c.lineTo(282,160); c.lineTo(168,110); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(145,348); c.quadraticCurveTo(300,398,385,278); c.lineTo(282,278); c.lineTo(168,328); c.closePath(); c.fill();
  c.restore();
}
function drawHBoard(c, x, y, w, h){
  c.fillStyle = "#002049"; c.fillRect(x, y, w, h);
  c.fillStyle = "#fff"; const sw = w*.1;
  c.fillRect(x+w*.31, y+h*.2, sw, h*.44); c.fillRect(x+w*.67-sw, y+h*.2, sw, h*.44); c.fillRect(x+w*.31, y+h*.39, w*.36, h*.085);
  c.fillStyle = "#03ABF2"; c.fillRect(x+w*.31, y+h*.71, w*.36, h*.085);
}
function distText(pin){ const q = job && job.places && job.places.find(z=>z.key===pin.key); const d = q && q.dist; if (!d && d!==0) return ""; return d >= 1000 ? (d/1000).toFixed(1)+"km" : (Math.max(50, Math.round(d/50)*50))+"m"; }
function houseText(){ return job && job.address ? job.address.replace(/,\s*Australia\s*$/i,"").replace(/\s+\d{4}\s*$/,m=>m) : "The property"; }
function drawHouseGlyph(c, cx, cy, size, col){ // solid home glyph (roof, chimney, body with door)
  c.save(); c.translate(cx, cy); c.scale(size, size); c.fillStyle = col;
  c.beginPath(); c.moveTo(0,-.82); c.lineTo(.92,.02); c.lineTo(.74,.2); c.lineTo(0,-.46); c.lineTo(-.74,.2); c.lineTo(-.92,.02); c.closePath(); c.fill();
  c.fillRect(.42,-.72,.2,.4);
  c.beginPath(); c.moveTo(0,-.32); c.lineTo(.62,.24); c.lineTo(.62,.82); c.lineTo(.16,.82); c.lineTo(.16,.36); c.lineTo(-.16,.36); c.lineTo(-.16,.82); c.lineTo(-.62,.82); c.lineTo(-.62,.24); c.closePath(); c.fill();
  c.restore();
}
function drawHouse(c, p, pin, g){
  const A = agency(), H = A.house;
  if (g.flag) return drawBoxLabel(c, pin, g, A);
  if (g.lift > 1){ // stem down to the exact spot
    if (A.kind === "pill"){ dottedStem(c, pin.ex, pin.ey, g.tipY, g.s); }
    else { c.fillStyle = "#fff"; c.fillRect(pin.ex - 4.5*g.s, g.tipY - 2, 9*g.s, pin.ey - g.tipY + 2); }
  }
  const img = markImg();
  if (g.board){
    const [x,y,w,h] = g.box;
    if (img) c.drawImage(img, x, y, w, h);
    else if (H.mark === "emblem") drawEmblem(c, x - w*.08, y, w, h);
    else if (H.mark === "houseboard"){ c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 8*g.s; c.shadowOffsetY = 3*g.s; roundRect(c, x, y, w, h, 10*g.s); c.fillStyle = pinColour(); c.fill(); c.restore(); c.strokeStyle = "#fff"; c.lineWidth = 6*g.s; roundRect(c, x+9*g.s, y+9*g.s, w-18*g.s, h-18*g.s, 6*g.s); c.stroke(); drawIcon(c, "house", x+w/2, y+h/2, w*.38); }
    else drawHBoard(c, x, y, w, h);
    return;
  }
  if (H.outline){
    c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 8*g.s; c.shadowOffsetY = 2*g.s;
    markerPath(c, g, pin.ex, g.tipY); c.fillStyle = "rgba(255,255,255,.12)"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 7*g.s; c.lineJoin = "round"; c.stroke();
    c.beginPath(); c.arc(g.hx, g.hy, g.R*.3, 0, 7); c.lineWidth = 6*g.s; c.stroke(); c.restore();
    if (g.label) simpleBox(c, g.label.x, g.label.y, g.label.w, g.label.h, g.label.fs, g.label.tx, g.label.text, g.s);
    return;
  }
  c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 10*g.s; c.shadowOffsetX = 2*g.s; c.shadowOffsetY = 4*g.s;
  c.fillStyle = houseColour(); markerPath(c, g, pin.ex, g.tipY); c.fill(); c.restore();
  if (H.ring){ c.strokeStyle = "#fff"; c.lineWidth = g.R*.065; c.beginPath(); c.arc(g.hx, g.hy, g.R*.955, 0, 7); c.stroke(); }
  if (H.mark === "house-black" && !logoImg()){ drawHouseGlyph(c, g.hx, g.hy - g.R*.04, g.R*.6, "#111"); return; }
  if (img){
    const r = g.R*(logoImg() ? .8 : (H.markR||.85));
    c.save(); c.beginPath(); c.arc(g.hx, g.hy, r, 0, 7); c.clip();
    const k = Math.max(2*r/img.width, 2*r/img.height); c.drawImage(img, g.hx - img.width*k/2, g.hy - img.height*k/2, img.width*k, img.height*k); c.restore();
    if (H.mark === "photo" && !logoImg()){ c.strokeStyle = "#fff"; c.lineWidth = 3*g.s; c.beginPath(); c.arc(g.hx, g.hy, r, 0, 7); c.stroke(); }
  } else drawIcon(c, "house", g.hx, g.hy, g.R*.72);
}
function dottedStem(c, x, y0, y1, s){
  c.fillStyle = "#fff"; const step = 23*s;
  for (let y = y1 + step*.6; y < y0 - 18*s; y += step){ c.beginPath(); c.arc(x, y, 6*s, 0, 7); c.fill(); }
  c.beginPath(); c.arc(x, y0, 15*s, 0, 7); c.fill(); c.fillStyle = pinColour(); c.beginPath(); c.arc(x, y0, 11*s, 0, 7); c.fill();
}
function simpleBox(c, x, y, w, h, fs, tx, text, s){
  c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 10*s; c.shadowOffsetY = 3*s;
  roundRect(c, x, y, w, h, 12*s); c.fillStyle = "rgba(52,55,59,.93)"; c.fill(); c.restore();
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2.5*s; roundRect(c, x, y, w, h, 12*s); c.stroke();
  c.fillStyle = "#fff"; c.textBaseline = "middle"; c.textAlign = "left"; c.font = `600 ${fs}px ${LABEL_FONT()}`; c.fillText(text, tx, y + h/2 + fs*0.03);
}
function drawBoxLabel(c, pin, g, A){
  const F = g.flag, col = pinColour();
  if (A.kind === "simple"){ // thin white line from the box straight down to the spot
    c.save(); c.shadowColor = "rgba(0,0,0,.4)"; c.shadowBlur = 3*g.s; c.fillStyle = "rgba(255,255,255,.92)"; c.fillRect(pin.ex - 2.2*g.s, F.y + F.h, 4.4*g.s, pin.ey - F.y - F.h); c.restore();
    simpleBox(c, F.x, F.y, F.w, F.h, F.fs, F.tx, F.text, g.s); return;
  }
  if (A.kind === "cream"){   // Beshay: thin cream line straight down, cream box, dark uppercase text
    c.save(); c.shadowColor = "rgba(0,0,0,.25)"; c.shadowBlur = 3*g.s; c.fillStyle = "#F3EFE6"; c.fillRect(pin.ex - 2.4*g.s, F.y + F.h, 4.8*g.s, pin.ey - F.y - F.h); c.restore();
    c.save(); c.shadowColor = "rgba(0,0,0,.18)"; c.shadowBlur = 8*g.s; c.shadowOffsetY = 2*g.s; c.fillStyle = "#F3EFE6"; c.fillRect(F.x, F.y, F.w, F.h); c.restore();
    c.save(); if ("letterSpacing" in c) c.letterSpacing = `${2.2*g.s}px`; c.fillStyle = "#10191F"; c.textBaseline = "middle"; c.textAlign = "left"; c.font = `600 ${F.fs}px ${LABEL_FONT()}`;
    c.fillText(F.text, F.tx, F.y + F.h/2 + F.fs*0.04); c.restore(); return;
  }
  if (A.kind === "flag"){
    c.fillStyle = col; c.fillRect(pin.ex - 4.5*g.s, F.y + F.h, 9*g.s, pin.ey - F.y - F.h);
    c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 6*g.s; c.shadowOffsetX = 3*g.s; c.shadowOffsetY = 3*g.s;
    c.fillRect(F.x, F.y, F.w, F.h); c.restore(); c.fillStyle = "#fff";
  } else if (A.kind === "ylab"){
    c.fillStyle = "#fff"; c.fillRect(pin.ex - 3.5*g.s, F.y + F.h, 7*g.s, pin.ey - F.y - F.h);
    c.beginPath(); c.arc(pin.ex, pin.ey, 16*g.s, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(pin.ex, pin.ey, 12.5*g.s, 0, 7); c.fill();
    c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 6*g.s; c.shadowOffsetY = 2*g.s;
    roundRect(c, F.x, F.y, F.w, F.h, 11*g.s); c.fillStyle = "#fff"; c.fill(); c.restore();
    roundRect(c, F.x+5*g.s, F.y+5*g.s, F.w-10*g.s, F.h-10*g.s, 7*g.s); c.fillStyle = col; c.fill(); c.fillStyle = "#111";
  } else {
    dottedStem(c, pin.ex, pin.ey, F.y + F.h, g.s);
    roundRect(c, F.x, F.y, F.w, F.h, F.h/2); c.fillStyle = col; c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 4*g.s; roundRect(c, F.x+5*g.s, F.y+5*g.s, F.w-10*g.s, F.h-10*g.s, F.h/2-5*g.s); c.stroke(); c.fillStyle = "#fff";
  }
  c.textBaseline = "middle"; c.textAlign = "left"; c.font = `400 ${F.fs}px ${LABEL_FONT()}`;
  c.fillText(F.text, F.tx, F.y + F.h/2 + F.fs*0.03);
}
function drawPins(c, p){
  const A = agency();
  const list = p.pins.slice().sort((a,b)=>(a.house?1:0)-(b.house?1:0) || a.ey-b.ey);
  for (const pin of list){
    const g = pinGeom(p, pin);
    c.save();
    if (pin.house){ drawHouse(c, p, pin, g); c.restore(); continue; }
    const col = pinColour();
    if (g.flag){ drawBoxLabel(c, pin, g, A); c.restore(); continue; }
    const L = g.label;
    c.fillStyle = `rgba(255,255,255,${prefs.labelOpacity/100})`;
    roundRect(c, L.x, L.y, L.w, L.h, 6*g.s); c.fill();
    c.fillStyle = "#000"; c.textBaseline = "middle"; c.textAlign = "left"; c.font = `400 ${L.fs}px ${LABEL_FONT()}`;
    c.fillText(pin.name||"", L.tx, L.y + L.h/2 + L.fs*0.03);
    c.fillStyle = col;
    if (g.lift > 1){ c.fillRect(pin.ex - 3*g.s, Math.min(pin.ey, g.tipY), 6*g.s, Math.abs(pin.ey - g.tipY)); c.beginPath(); c.arc(pin.ex, pin.ey, 9*g.s, 0, 7); c.fill(); }
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 8*g.s; c.shadowOffsetX = 2*g.s; c.shadowOffsetY = 3*g.s;
    markerPath(c, g, pin.ex, g.tipY); c.fill(); c.restore();
    drawIcon(c, pin.icon || "star", g.hx, g.hy, g.R*.82, g.R);
    c.restore();
  }
}
function pinHit(p, pin, pt, tol){
  const g = pinGeom(p, pin), b = g.box;
  if (pt[0]>=b[0]-tol && pt[0]<=b[0]+b[2]+tol && pt[1]>=b[1]-tol && pt[1]<=b[1]+b[3]+tol) return true;
  const L = g.label; return !!L && pt[0]>=L.x-tol && pt[0]<=L.x+L.w+tol && pt[1]>=L.y-tol && pt[1]<=L.y+L.h+tol;
}
function pinRect(p, pin){ const g = pinGeom(p, pin); let x0=g.box[0], y0=Math.min(g.box[1], pin.ey), x1=x0+g.box[2], y1=Math.max(g.box[1]+g.box[3], pin.ey); if (g.label){ x0=Math.min(x0,g.label.x); x1=Math.max(x1,g.label.x+g.label.w); y0=Math.min(y0,g.label.y); y1=Math.max(y1,g.label.y+g.label.h); } return [x0,y0,x1,y1]; }
// Auto layout: keep every point exact; pick the label side, and lift crowded pins on a stem so nothing overlaps.
function pinParts(p, pin){ // marker+label box, plus the stem as a thin box
  const g = pinGeom(p, pin); let x0=g.box[0], y0=g.box[1], x1=x0+g.box[2], y1=y0+g.box[3];
  if (g.label){ x0=Math.min(x0,g.label.x); x1=Math.max(x1,g.label.x+g.label.w); y0=Math.min(y0,g.label.y); y1=Math.max(y1,g.label.y+g.label.h); }
  const parts = [[x0,y0,x1,y1]];
  if (g.lift > 1 || Math.abs(pin.ey-g.tipY) > 4) parts.push([pin.ex-10*g.s, Math.min(pin.ey,g.tipY), pin.ex+10*g.s, Math.max(pin.ey,g.tipY)]);
  return parts;
}
// 25 Nov 2026 (Jason): "Perth CBD … not covering the city". Box around the projected CBD towers (core blocks, up to 250 m tall).
function cbdBox(p){ if (!p.cam || !p.cam.ready || p.cam.pitch < -60) return null;
  const key = JSON.stringify(p.cam)+p.w+"x"+p.h+(p.x0||0)+"/"+(p.k||1); if (p._cbdKey === key) return p._cbd; p._cbdKey = key; p._cbd = null;
  const C = [[-31.9505,115.8505],[-31.9505,115.8655],[-31.9590,115.8655],[-31.9590,115.8505],[-31.9545,115.8580]], pts = [];
  for (const q of C) for (const a of [0, 250]){ const o = projectOrig(p.cam, p.ow, p.oh, q[0], q[1], a); if (!o) return null; pts.push(toWork(p, o)); }
  const xs = pts.map(q=>q[0]), ys = pts.map(q=>q[1]); let r = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const m = 0.01*p.w; r = [r[0]-m, r[1]-m, r[2]+m, r[3]+0.004*p.h];
  if (r[2] < 0 || r[0] > p.w || r[3] < 0 || r[1] > p.h || r[2]-r[0] > 0.6*p.w) return null;   // out of frame, or so close the "city" fills the photo
  p._cbd = [Math.max(0,r[0]), Math.max(0,r[1]), Math.min(p.w,r[2]), Math.min(p.h,r[3])]; return p._cbd; }
const isCbdPin = q => /perth cbd|city of perth|perth city/i.test((q && (q.name||q.key)) || "");
function tidySides(p){
  const A = agency(), s = p.w/3000*(prefs.pinScale/100)*(A.scale||1), step = 115*s, gap = 12*s, boxed = A.kind !== "pin";
  const house = p.pins.find(x=>x.house);
  const list = p.pins.filter(x=>!x.house).sort((a,b)=>a.ey-b.ey);   // farthest (top of frame) first: they have the least room
  const ov = (r,q) => { const ox = Math.min(r[2],q[2])-Math.max(r[0],q[0])+gap, oy = Math.min(r[3],q[3])-Math.max(r[1],q[1])+gap; return ox>0 && oy>0 ? ox*oy : 0; };
  const K = boxed ? 16 : 1, st = boxed ? (A.kind==="simple" ? 62*s : 70*s) : step;
  const place = (pin, others) => {
    let best = null;
    for (let k=0;k<K;k++) for (const flip of (A.kind==="cream" ? [false,true] : [false])) for (const side of (boxed ? [.5,.25,.75,.08,.92] : pin.sideLocked ? [pin.side] : ["right","left","top","bottom"])){   /* 28 Oct: above/below only win when left/right overlap (2500 penalty) — lets 3 pins fit per photo */
      if (boxed){ pin.off = side; pin.side = "right"; } else pin.side = side;
      pin.flip = flip; pin.lift = (A.kind==="cream" ? (flip ? 70*s/st + k : k-3) : k)*st;   /* cream labels can also drop below their default height */
      const parts = pinParts(p,pin), r = parts[0];
      const mg = 10*s, off = Math.max(0, mg-r[0]) + Math.max(0, r[2]-(p.w-mg)) + Math.max(0, mg-r[1]) + Math.max(0, r[3]-(p.h-mg));
      let o = 0; for (const q of others) for (const a of parts) for (const b of q) o += ov(a,b);
      { const cb = cbdBox(p); if (cb){ if (!isCbdPin(pin)) for (const a of parts) o += 3*ov(a, cb); else o += 3*ov(parts[0], cb); } }   /* 25 Nov: keep the city skyline clear (the CBD's own label sits above the towers, its stem may go in) */
      { const cb = cbdBox(p); if (cb && !isCbdPin(pin)) for (const a of parts) o += 3*ov(a, cb); }   /* 25 Nov: keep the city skyline clear */
      const score = off*20000 + o*8 + ((A.kind==="cream" ? Math.abs(k-3) : k)*(boxed?3000:9000) + (flip?5000:0))*s*s + (side==="top"||side==="bottom"?2500*s*s:0) + (!boxed && side!==(pin.ex > p.w*0.68 ? "left" : "right") ? 6000*s*s : 0) + (boxed && side!==.5 ? 4000*s*s : 0);
      if (!best || score < best.score) best = { side, flip, lift:pin.lift, score };
    }
    if (boxed){ pin.off = best.side; pin.side = "right"; } else pin.side = best.side;
    pin.flip = best.flip; pin.lift = best.lift;
  };
  const done = house ? [house] : [];
  for (const pin of list){ if (!pin.layoutLocked) place(pin, done.map(q=>pinParts(p,q))); done.push(pin); }
  for (let it=0; it<2; it++) for (const pin of list){ if (pin.layoutLocked) continue; place(pin, p.pins.filter(q=>q!==pin).map(q=>pinParts(p,q))); }
  // flag anything still overlapping so the editor can drop a place (the finals never have overlapping labels)
  p.pins.forEach(a=>{ a.clash = false; if (!a.house){ const m = 0.012*p.h; for (const r of pinParts(p,a)) if (r[0] < m || r[2] > p.w-m || r[1] < 1.6*m) a.clash = true; } });
  { const cb = cbdBox(p); if (cb) p.pins.forEach(a=>{ if (a.house) return; for (const r of (isCbdPin(a) ? [pinParts(p,a)[0]] : pinParts(p,a))){ const ox = Math.min(r[2],cb[2])-Math.max(r[0],cb[0]), oy = Math.min(r[3],cb[3])-Math.max(r[1],cb[1]); if (ox > 0 && oy > 0) a.clash = true; } }); }   /* 25 Nov: a label over the CBD counts as a clash */
  { const cb = cbdBox(p); if (cb) p.pins.forEach(a=>{ if (a.house || isCbdPin(a)) return; for (const r of pinParts(p,a)){ const ox = Math.min(r[2],cb[2])-Math.max(r[0],cb[0]), oy = Math.min(r[3],cb[3])-Math.max(r[1],cb[1]); if (ox > 0 && oy > 0) a.clash = true; } }); }   /* 25 Nov: a label over the CBD counts as a clash */   // any part touching the frame edge counts as a clash   // label hanging off the frame counts as a clash too
  for (const a of p.pins) for (const b of p.pins){ if (a===b) continue; let o=0; for (const x of pinParts(p,a)) for (const y of pinParts(p,b)) { const ox = Math.min(x[2],y[2])-Math.max(x[0],y[0]), oy = Math.min(x[3],y[3])-Math.max(x[1],y[1]); if (A.kind==="simple" ? (ox > 2*s && oy > 2*s) : (ox > -30*s && oy > -30*s)) o++;   /* simple: thin lines may pass close to other labels, as in the reference; only real overlaps count */ } if (o){ a.clash = b.clash = true; } }
}

// ================= scene =================
function hexA(hex, a){ const n=parseInt(hex.slice(1),16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; }
// area label: "560m2" / "560m²" → big "560m" + small raised "2"
const AREA_FONT = '"Open Sans", "Segoe UI", sans-serif';   // matches Jason's 560m2 reference
function areaSplit(txt, sup){ if (!sup) return [String(txt||" ").replace(/m2$/,"m\u00B2"), ""]; const m = String(txt||"").match(/^(.*?m)(2|²)$/); return m ? [m[1], "2"] : [String(txt||" "), ""]; }
function areaWidth(c, txt, size, weight, sup){ const [a,b] = areaSplit(txt, sup); c.font = `${weight} ${size}px ${AREA_FONT}`; let w = c.measureText(a).width;
  if (b){ c.font = `${weight} ${size*0.42}px ${AREA_FONT}`; w += size*0.03 + c.measureText(b).width; } return w; }
function textMetrics(c, t, p){
  const s = p.w/3000, size = t.size*s;
  const weight = t.style==="area" ? (t.weight||700) : t.bold ? 700 : 400;
  c.font = `${weight} ${size}px ${t.style==="area" ? AREA_FONT : '"Source Sans 3", "Segoe UI", sans-serif'}`;
  const lines = String(t.text||" ").split("\n"), lh = size*1.12;
  let w=0; lines.forEach(l=>{ w=Math.max(w, t.style==="area" ? areaWidth(c,l,size,weight,t.sup) : c.measureText(l).width); }); c.font = `${weight} ${size}px ${t.style==="area" ? AREA_FONT : '"Source Sans 3", "Segoe UI", sans-serif'}`;
  const padX = t.style==="pill" ? size*.55 : 0, padY = t.style==="pill" ? size*.3 : 0;
  const bw = w+padX*2, bh = lines.length*lh + padY*2;
  return { size, weight, lines, lh, bw, bh, x:t.x-bw/2, y:t.y-bh/2, padX, padY };
}
const ADJ0 = { exp:0, con:0, hl:0, sh:0, warm:0, tint:0, sat:0, bright:0, even:0, land:0, sea:0, sky:0 };
function adjActive(a){ return a && Object.keys(ADJ0).some(k=>a[k]); }
// Photo-only adjustments: applied to the picture underneath; pins, boundaries and text are drawn on top afterwards, untouched.
function adjustedCanvas(src, a){
  const w=src.width, h=src.height, c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d"); x.drawImage(src,0,0);
  const id=x.getImageData(0,0,w,h), d=id.data, cl=v=>v<0?0:v>255?255:v;
  const ex=Math.pow(2,a.exp/100), con=1+a.con/100, hl=a.hl/100, sh=a.sh/100, sat=1+a.sat/100;
  const T=new Float32Array(256);
  for (let v=0;v<256;v++){ let t=v/255; t=Math.min(1,t*ex); t=0.5+(t-0.5)*con; t=Math.max(0,Math.min(1,t));
    const wh=t*t*(3-2*t); t = t + sh*(1-wh)*t*(1-t)*1.6 + hl*wh*t*(1-t)*1.6; T[v]=cl(t*255); }
  const wr=1+a.warm/400, wb=1-a.warm/400, tg=1-a.tint/400;
  for (let i=0;i<d.length;i+=4){ let r=T[d[i]]*wr, g=T[d[i+1]]*tg, b=T[d[i+2]]*wb; const Y=.299*r+.587*g+.114*b; d[i]=cl(Y+(r-Y)*sat); d[i+1]=cl(Y+(g-Y)*sat); d[i+2]=cl(Y+(b-Y)*sat); }
  if (a.even || a.land || a.sea || a.sky){   /* 5 Nov (Jason): automatic masks for LAND / SEA / SKY — land evened out (no bright or dark patches), each zone brightened or darkened on its own */
    x.putImageData(id,0,0);
    const mw=Math.max(24,Math.round(w/12)), mh=Math.max(16,Math.round(h/12)), N=mw*mh;
    const z1=document.createElement("canvas"); z1.width=mw; z1.height=mh; const z1x=z1.getContext("2d"); z1x.drawImage(c,0,0,mw,mh);
    const q=z1x.getImageData(0,0,mw,mh).data, LY=new Float32Array(N), rowY=new Float32Array(mh);
    for (let i=0;i<N;i++){ const j=i*4; LY[i]=Math.log(1+(.299*q[j]+.587*q[j+1]+.114*q[j+2])); }
    for (let yy=0;yy<mh;yy++){ let s=0; for (let xx=0;xx<mw;xx++) s+=LY[yy*mw+xx]; rowY[yy]=s/mw; }
    let hz=Math.round(mh*.3), best=1e9; for (let yy=Math.round(mh*.04); yy<Math.round(mh*.6); yy++){ const a0=rowY[Math.max(0,yy-2)]+rowY[Math.max(0,yy-1)], b0=rowY[Math.min(mh-1,yy+1)]+rowY[Math.min(mh-1,yy+2)], dd=b0-a0; if (dd<best){ best=dd; hz=yy; } }
    if (best > -0.15) hz = 0;   // no clear horizon (top-down / looking down): everything is land
    const Ls=new Float32Array(N), Ws=new Float32Array(N), Ss=new Float32Array(N);
    for (let yy=0;yy<mh;yy++) for (let xx=0;xx<mw;xx++){ const i=yy*mw+xx, j=i*4, r=q[j], g=q[j+1], b=q[j+2];
      if (yy<hz){ Ss[i]=1; continue; } if (hz>0 && yy < hz + mh*.45 && ((b>r+22 && g>r+8 && b>90) || (b>r+8 && g>r+4 && b>150 && g>140))) Ws[i]=1; else Ls[i]=1; }
    const blur=(A,R)=>{ const B=new Float32Array(N), C=new Float32Array(N); for (let pass=0;pass<3;pass++){ const S=pass?C:A;
        for (let yy=0;yy<mh;yy++){ let acc=0,cnt=0; const row=yy*mw; for (let xx=-R;xx<mw;xx++){ if (xx+R<mw){ acc+=S[row+xx+R]; cnt++; } if (xx-R-1>=0){ acc-=S[row+xx-R-1]; cnt--; } if (xx>=0) B[row+xx]=acc/cnt; } }
        for (let xx=0;xx<mw;xx++){ let acc=0,cnt=0; for (let yy=-R;yy<mh;yy++){ if (yy+R<mh){ acc+=B[(yy+R)*mw+xx]; cnt++; } if (yy-R-1>=0){ acc-=B[(yy-R-1)*mw+xx]; cnt--; } if (yy>=0) C[yy*mw+xx]=acc/cnt; } } } return C; };
    const Lf=blur(Ls,1), Wf=blur(Ws,1), Sf=blur(Ss,1);
    const R=Math.max(3,Math.round(mw/16)), num=new Float32Array(N); for (let i=0;i<N;i++) num[i]=LY[i]*Ls[i];
    const bn=blur(num,R), bd=blur(Ls,R); let tg=0, tn=0; for (let i=0;i<N;i++) if (Ls[i]){ tg+=LY[i]; tn++; } tg = tn ? tg/tn : 0;
    const ke=(a.even||0)/100, G=new Float32Array(N);
    for (let i=0;i<N;i++){ const base = bd[i]>.02 ? bn[i]/bd[i] : tg; let ev = ke*0.85*(tg+0.12-base); ev = ev<-.6?-.6:ev>0?0:ev;   /* 5 Nov: pull bright patches DOWN only — lifting dark trees made the land muddy */
      G[i] = Lf[i]*(ev + (a.land||0)/100*0.7) + Wf[i]*((a.sea||0)/100*0.7) + Sf[i]*((a.sky||0)/100*0.7); }
    const sx=(mw-1)/Math.max(1,w-1), sy=(mh-1)/Math.max(1,h-1);
    for (let yy=0;yy<h;yy++){ const fy=yy*sy, y0=fy|0, y1=Math.min(mh-1,y0+1), ty=fy-y0;
      for (let xx=0;xx<w;xx++){ const fx=xx*sx, x0=fx|0, x1=Math.min(mw-1,x0+1), tx=fx-x0;
        const gv=(G[y0*mw+x0]*(1-tx)+G[y0*mw+x1]*tx)*(1-ty)+(G[y1*mw+x0]*(1-tx)+G[y1*mw+x1]*tx)*ty; if (gv>-0.003 && gv<0.003) continue;
        const k=Math.exp(gv), i=(yy*w+xx)*4; d[i]=cl(d[i]*k); d[i+1]=cl(d[i+1]*k); d[i+2]=cl(d[i+2]*k); } }
  }
  if (a.bright){   /* 4–5 Nov (Jason): "mask the really bright parts" — feathered mask of every bright area (sky, ocean, glare), pulled down with a bit more colour so clouds read */
    const k=a.bright/100, mw=Math.max(8,Math.round(w/8)), mh=Math.max(8,Math.round(h/8));
    const m1=document.createElement("canvas"); m1.width=mw; m1.height=mh; const m1x=m1.getContext("2d"); m1x.drawImage(src,0,0,mw,mh);
    const md=m1x.getImageData(0,0,mw,mh), q=md.data, rowY=new Float32Array(mh);
    for (let yy=0;yy<mh;yy++){ let s=0; for (let xx=0;xx<mw;xx++){ const j=(yy*mw+xx)*4; s+=Math.log(1+(.299*q[j]+.587*q[j+1]+.114*q[j+2])); } rowY[yy]=s/mw; }
    let hz=Math.round(mh*.35), best=1e9; for (let yy=Math.round(mh*.06); yy<Math.round(mh*.65); yy++){ const a0=rowY[Math.max(0,yy-3)]+rowY[Math.max(0,yy-2)]+rowY[Math.max(0,yy-1)], b0=rowY[Math.min(mh-1,yy+1)]+rowY[Math.min(mh-1,yy+2)]+rowY[Math.min(mh-1,yy+3)], dd=b0-a0; if (dd<best){ best=dd; hz=yy; } }   // horizon = sharpest bright-to-dark step
    for (let yy=0;yy<mh;yy++){ const rel=(yy-hz)/mh, vert = rel<0 ? 1 : 1-.2*Math.min(1,rel/.08);   /* 5 Nov (Jason): every bright part — sky, ocean, glare — not just the sky; slightly gentler below the horizon */
      for (let xx=0;xx<mw;xx++){ const j=(yy*mw+xx)*4, Y=(.299*q[j]+.587*q[j+1]+.114*q[j+2])/255; let t=(Y-.42)/.3; t=t<0?0:t>1?1:t; t=t*t*(3-2*t); if (vert<1){ let bl=(q[j+2]-q[j])/40; bl=bl<0?0:bl>1?1:bl; let vb=(Y-.78)/.12; vb=vb<0?0:vb>1?1:vb; let rf=(Y-.62)/.26; rf=rf<0?0:rf>1?1:rf; rf=rf*rf*(3-2*rf); t=Math.max(t*bl, vb*.6, rf*.9);   /* 5 Nov (Jason): white roofs / bright buildings on the land too */ }   /* below the horizon: bright WATER (blue) + only the very brightest glare — land, roofs and sand untouched */ q[j]=q[j+1]=q[j+2]=255; q[j+3]=Math.round(t*255); } }
    m1x.putImageData(md,0,0);
    const m2=document.createElement("canvas"); m2.width=w; m2.height=h; const m2x=m2.getContext("2d"); m2x.imageSmoothingQuality="high";
    if ("filter" in m2x) m2x.filter=`blur(${Math.max(2,w/400)}px)`; m2x.drawImage(m1,0,0,w,h); m2x.filter="none";
    const M=m2x.getImageData(0,0,w,h).data, show=window.__showMask;
    for (let i=0;i<d.length;i+=4){ const f=M[i+3]/255*k; if (f<=0.002) continue;
      if (show){ d[i]=cl(d[i]*(1-.55*f)+255*.55*f); d[i+1]=cl(d[i+1]*(1-.55*f)); d[i+2]=cl(d[i+2]*(1-.55*f)); continue; }
      let r=d[i]/255, g=d[i+1]/255, b=d[i+2]/255; const lift=1+.10*f; r=(r-f*(.38*r*r+.06))*lift; g=(g-f*(.38*g*g+.06))*lift; b=(b-f*(.38*b*b+.06))*lift;   /* pulls the brightest values hardest — roofs get detail back */   // pull the haze down, keep clouds brighter than the blue
      const Y=.299*r+.587*g+.114*b, s2=1+.45*f; d[i]=cl((Y+(r-Y)*s2)*255); d[i+1]=cl((Y+(g-Y)*s2)*255); d[i+2]=cl((Y+(b-Y)*s2)*255); } }
  x.putImageData(id,0,0); return c;
}
function photoImage(p, before){
  const r0 = photoImage0(p, before);
  if (before || !p.match || p.editorPhoto || p.extraEdited) return r0;
  const key = JSON.stringify(p.match) + "|" + (p._adjKey||"") + (r0===p.fin ? "f"+(p.finKey||"") : "b");
  if (!p._mt || p._mtKey !== key){ p._mt = matchedCanvas(r0, p, p.match); p._mtKey = key; }
  return p._mt;
}
function photoImage0(p, before){
  const src = (!before && p.finishOn && p.fin) ? p.fin : p.base;
  if (before || !adjActive(p.adj)) return src;
  const key = JSON.stringify(p.adj) + (window.__showMask?"M":"") + (src===p.fin ? "f"+(p.finKey||"") : "b");
  if (!p._adj || p._adjKey !== key){ p._adj = adjustedCanvas(src, p.adj); p._adjKey = key; }
  return p._adj;
}
// ---- 25 Nov 2026 (Jason): "every frame in a job matches" — Lab helpers, ground stats, Reinhard transfer below the horizon
const _lin = v => { v/=255; return v <= 0.04045 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
const _LIN = new Float32Array(256).map((_,i)=>_lin(i));
const _fLab = t => t > 0.008856 ? Math.cbrt(t) : 7.787*t + 16/116;
function rgb2lab(r,g,b){ const R=_LIN[r], G=_LIN[g], B=_LIN[b];
  const X=(0.4124*R+0.3576*G+0.1805*B)/0.95047, Y=0.2126*R+0.7152*G+0.0722*B, Z=(0.0193*R+0.1192*G+0.9505*B)/1.08883;
  const fx=_fLab(X), fy=_fLab(Y), fz=_fLab(Z); return [116*fy-16, 500*(fx-fy), 200*(fy-fz)]; }
function lab2rgb(L,a,b){ const fy=(L+16)/116, fx=fy+a/500, fz=fy-b/200, iv = t => { const t3=t*t*t; return t3 > 0.008856 ? t3 : (t-16/116)/7.787; };
  const X=iv(fx)*0.95047, Y=iv(fy), Z=iv(fz)*1.08883;
  const R=3.2406*X-1.5372*Y-0.4986*Z, G=-0.9689*X+1.8758*Y+0.0415*Z, B=0.0557*X-0.2040*Y+1.0570*Z, gm = v => 255*(v <= 0.0031308 ? 12.92*v : 1.055*Math.pow(Math.max(0,v),1/2.4)-0.055);
  return [gm(R), gm(G), gm(B)]; }
function hzAt(p, c){ const L = p.skyLine; if (!L) return null; const s = c.height/(L.h||c.height); return x => (L.m*x + L.b)*s; }
function groundStats(p, after){ const c = after ? photoImage(p, false) : photoImage0(p, false); if (!c) return null; const w=c.width, h=c.height, d=c.getContext("2d").getImageData(0,0,w,h).data;
  const hz = hzAt(p, c), st = Math.max(2, Math.round(Math.sqrt(w*h/90000))); let n=0; const S=[0,0,0], Q=[0,0,0]; let sn=0; const SK=[0,0,0];
  for (let y=0; y<h; y+=st) for (let x=0; x<w; x+=st){ const i=(y*w+x)*4, yh = hz ? hz(x) : -1;
    if (hz && y < yh - 0.03*h){ const l = rgb2lab(d[i],d[i+1],d[i+2]); SK[0]+=l[0]; SK[1]+=l[1]; SK[2]+=l[2]; sn++; continue; }
    if (y < (hz ? Math.max(yh + 0.04*h, 0.3*h) : 0)) continue;
    const l = rgb2lab(d[i],d[i+1],d[i+2]); for (let k=0;k<3;k++){ S[k]+=l[k]; Q[k]+=l[k]*l[k]; } n++; }
  if (n < 50) return null; const m = S.map(v=>v/n), sd = Q.map((v,k)=>Math.sqrt(Math.max(1e-6, v/n - m[k]*m[k])));
  return { m, sd, sky: sn > 50 ? SK.map(v=>v/sn) : null, hz: hz ? Math.round(hz(w/2)*(p.h/h)) : null }; }
function matchedCanvas(src, p, M){ const w=src.width, h=src.height, c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d"); x.drawImage(src,0,0);
  const id = x.getImageData(0,0,w,h), d = id.data, hz = hzAt(p, src), k = Math.max(0, Math.min(1, M.k ?? 0.9)), rampH = 0.06*h;
  const cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
  for (let y=0;y<h;y++){ for (let xx=0; xx<w; xx++){ let wgt = k; if (hz){ const t = (y - hz(xx))/rampH; if (t <= 0) continue; if (t < 1) wgt *= t*t*(3-2*t); }
      const i=(y*w+xx)*4, l = rgb2lab(d[i],d[i+1],d[i+2]);
      const L2 = (l[0]-M.src.m[0])*(M.tgt.sd[0]/M.src.sd[0]) + M.tgt.m[0], A2 = (l[1]-M.src.m[1])*(M.tgt.sd[1]/M.src.sd[1]) + M.tgt.m[1], B2 = (l[2]-M.src.m[2])*(M.tgt.sd[2]/M.src.sd[2]) + M.tgt.m[2];
      const o = lab2rgb(l[0]+(L2-l[0])*wgt, l[1]+(A2-l[1])*wgt, l[2]+(B2-l[2])*wgt); d[i]=cl(o[0]); d[i+1]=cl(o[1]); d[i+2]=cl(o[2]); } }
  x.putImageData(id,0,0); return c; }
function blurredCopy(img, w, h, amt, sigma){
  if (sigma){ try{ const pad=Math.ceil(sigma*3), c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d");
      if ("filter" in x){ const t=document.createElement("canvas"); t.width=w+2*pad; t.height=h+2*pad; const tx=t.getContext("2d");
        tx.drawImage(img,pad,pad,w,h); tx.drawImage(img,0,0,1,h,0,pad,pad,h); tx.drawImage(img,w-1,0,1,h,w+pad,pad,pad,h); tx.drawImage(t,pad,pad,w,1,pad,0,w,pad); tx.drawImage(t,pad,pad+h-1,w,1,pad,h+pad,w,pad);   // edge-extend so borders don't go dark
        x.filter=`blur(${sigma}px)`; x.drawImage(t,-pad,-pad); x.filter="none"; return c; } }catch(e){} } // cheap, cross-browser blur: shrink then scale back up twice
  const f = Math.max(2, amt/4);
  const a = document.createElement("canvas"); a.width = Math.max(1,Math.round(w/f)); a.height = Math.max(1,Math.round(h/f));
  const ax = a.getContext("2d"); ax.imageSmoothingQuality="high"; ax.drawImage(img,0,0,a.width,a.height);
  const b = document.createElement("canvas"); b.width = Math.max(1,Math.round(w/(f/2))); b.height = Math.max(1,Math.round(h/(f/2)));
  const bx = b.getContext("2d"); bx.imageSmoothingQuality="high"; bx.drawImage(a,0,0,b.width,b.height);
  return b;
}
function drawScene(c, p, opt){
  const img = photoImage(p, opt.before);
  c.drawImage(img, 0, 0, p.w, p.h);
  if (opt.hide) return;
  const s = p.w/3000;
  const polys = p.shapes.filter(x=>x.type==="poly" && x.pts.length>=3);
  const AGL = AGENCIES[prefs.agency] || {};
  if (polys.length && AGL.lotOutside!=="none"){   // a boundary photo is always blurred outside the lot (except overlay-look agencies, e.g. C21)
    c.save(); c.beginPath(); c.rect(0,0,p.w,p.h);
    polys.forEach(sh=>{ c.moveTo(sh.pts[0][0],sh.pts[0][1]); for(let i=1;i<sh.pts.length;i++) c.lineTo(sh.pts[i][0],sh.pts[i][1]); c.closePath(); });
    c.clip("evenodd");
    { const key = (opt.before?"b":"a") + p.blurAmt + (p.finishOn?"f":"") + (p._adjKey||"");
      const cr = lotCrop(p), fw = cr ? Math.max(cr[2], cr[3]*1.5) : p.w, sig = fw * 0.0028 * Math.max(35, p.blurAmt||45) / 45;   // ~0.28% of the delivered frame width, smooth gaussian (matches Jason's reference)
      if (!p._blur || p._blurKey !== key + "|" + Math.round(sig)){ p._blur = blurredCopy(img, p.w, p.h, Math.max(35, p.blurAmt||45)*s, sig); p._blurKey = key + "|" + Math.round(sig); }
      c.drawImage(p._blur, 0, 0, p.w, p.h);
    }
    c.restore();
  }
  if (polys.length && AGL.lotFill){ c.save(); c.fillStyle = AGL.lotFill; c.beginPath(); polys.forEach(sh=>{ c.moveTo(sh.pts[0][0],sh.pts[0][1]); for(let i=1;i<sh.pts.length;i++) c.lineTo(sh.pts[i][0],sh.pts[i][1]); c.closePath(); }); c.fill(); c.restore(); }
  for (const sh of p.shapes){
    if (sh.pts.length<2) continue;
    const w = sh.width*s*3, edges = edgesOf(sh);   // width is per-1000 of 3000 px → ×3
    c.save(); c.strokeStyle = sh.color; c.lineWidth = w; c.lineJoin = "miter"; c.lineCap = "square";
    edges.forEach((e,i)=>{ const dashed = !!(sh.dashed && sh.dashed[i]); c.setLineDash(dashed ? [w*3,w*2.2] : []); c.lineCap = dashed ? "butt" : "square"; c.beginPath(); c.moveTo(e[0][0],e[0][1]); c.lineTo(e[1][0],e[1][1]); c.stroke(); });
    c.restore();
    if (sh.type==="poly" && sh.showLens && sh.lens) drawEdgeLengths(c, p, sh, s);
  }
  for (const t of p.texts){
    if (t.style==="area"){
      const sh = p.shapes.find(x=>x.id===t.link);
      if (sh && t.autoSize !== false) fitAreaText(c, p, t, sh);
    }
    const m = textMetrics(c, t, p);
    c.save(); c.textBaseline="middle"; c.textAlign="center";
    if (t.style==="pill"){ c.fillStyle=t.bg; roundRect(c, m.x, m.y, m.bw, m.bh, m.size*.18); c.fill(); }
    c.font = `${m.weight} ${m.size}px ${t.style==="area" ? AREA_FONT : '"Source Sans 3", "Segoe UI", sans-serif'}`;
    m.lines.forEach((l,i)=>{
      const ly = m.y + m.padY + m.lh*(i+.5);
      if (t.style!=="pill"){ c.shadowColor="rgba(0,0,0,.45)"; c.shadowBlur=m.size*(t.style==="area"?.06:.18); c.shadowOffsetY=m.size*.02; }
      c.globalAlpha = t.style==="area" ? 0.95 : 1;
      c.fillStyle=t.color;
      if (t.style==="area"){ const [a,b] = areaSplit(l, t.sup); if (b){ const W = areaWidth(c,l,m.size,m.weight,true); c.textAlign="left"; c.font=`${m.weight} ${m.size}px ${AREA_FONT}`; const wa=c.measureText(a).width, x0=t.x-W/2; c.fillText(a, x0, ly);
          c.font=`${m.weight} ${m.size*0.42}px ${AREA_FONT}`; c.fillText(b, x0+wa+m.size*0.03, ly - m.size*0.24); c.textAlign="center"; } else c.fillText(a, t.x, ly); }
      else c.fillText(l, t.x, ly);
    });
    c.restore();
  }
  drawPins(c, p);
  if (!p.disc.off && (p.disc.text||DEFAULT_DISC).trim() && p.shapes.some(x=>x.type==="poly")){   /* 4 Nov (Jason): disclaimer ON by default, inside the export area */
    const cr = lotCrop(p) || [0,0,p.w,p.h], ks = cr[2]/3000, fs = Math.max(10, 30*ks);
    c.save(); c.font=`400 ${fs}px "Source Sans 3", sans-serif`; c.textBaseline="bottom"; c.textAlign="left";
    c.shadowColor="rgba(0,0,0,.8)"; c.shadowBlur=fs*.4; c.fillStyle="rgba(255,255,255,.92)";
    c.fillText((p.disc.text||DEFAULT_DISC).trim(), cr[0]+40*ks, cr[1]+cr[3]-30*ks); c.restore();
  }
}
function fitAreaText(c, p, t, sh){
  const pts = sh.pts; let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity; pts.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);});
  const s = p.w/3000; const bw = x1-x0, bh = y1-y0;
  const w100 = areaWidth(c, t.text||" ", 100, t.weight||700, t.sup) || 1;
  const byW = (t.fitW||0.5)*bw/w100*100, byH = (t.fitH||0.55)*bh;
  t.size = Math.max(20, Math.min(byW, byH)/s);
  if (!t.moved){ /* 12 Nov (Jason): lot size ALWAYS in the centre — true area centroid of the lot */
    let A=0, cx=0, cy=0; for (let i=0;i<pts.length;i++){ const a=pts[i], b=pts[(i+1)%pts.length], k=a[0]*b[1]-b[0]*a[1]; A+=k; cx+=(a[0]+b[0])*k; cy+=(a[1]+b[1])*k; }
    if (Math.abs(A) > 1e-6){ t.x = cx/(3*A); t.y = cy/(3*A); } else { const ct = centroid(pts); t.x = ct[0]; t.y = ct[1]; } }
  // irregular lots (battleaxe, curved corners): move to the roomiest spot and shrink until the text sits clear of every edge
  if (!t.moved && pts.length > 4){
    const inside = (x,y)=>{ let c=false; for (let i=0,j=pts.length-1;i<pts.length;j=i++){ const a=pts[i], b=pts[j]; if ((a[1]>y)!==(b[1]>y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; };
    const segD = (x,y)=>{ let m=1e9; for (let i=0;i<pts.length;i++){ const a=pts[i], b=pts[(i+1)%pts.length], dx=b[0]-a[0], dy=b[1]-a[1], L=dx*dx+dy*dy||1, u=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L)); m=Math.min(m, Math.hypot(x-a[0]-u*dx, y-a[1]-u*dy)); } return m; };
    let best=null; const N=28; for (let i=1;i<N;i++) for (let j=1;j<N;j++){ const x=x0+bw*i/N, y=y0+bh*j/N; if (!inside(x,y)) continue; const d=segD(x,y); if (!best||d>best[2]) best=[x,y,d]; }
    if (best){ /* stays centred; only shrinks to fit */
      const fits = sz => { c.font = `${t.weight||700} ${sz*s}px ${AREA_FONT}`; const w = areaWidth(c, t.text||" ", sz*s, t.weight||700, t.sup)*1.08, h = sz*s*0.8;
        for (let a=0;a<=8;a++) for (let b=0;b<=4;b++){ const x=t.x-w/2+w*a/8, y=t.y-h/2+h*b/4; if (!inside(x,y) || segD(x,y) < 0.05*h) return false; } return true; };
      let sz=t.size; while (sz>30 && !fits(sz)) sz*=0.92; t.size=sz; } }
}
function drawEdgeLengths(c, p, sh, s){
  const fs = 62*s*(sh.lensScale||1), ct = centroid(sh.pts);
  edgesOf(sh).forEach((e,i)=>{
    const txt = (sh.lens[i]||"").trim(); if (!txt) return;
    const mx=(e[0][0]+e[1][0])/2, my=(e[0][1]+e[1][1])/2;
    let ang = Math.atan2(e[1][1]-e[0][1], e[1][0]-e[0][0]);
    let nx = -(e[1][1]-e[0][1]), ny = (e[1][0]-e[0][0]); const nl = Math.hypot(nx,ny)||1; nx/=nl; ny/=nl;
    if ((ct[0]-mx)*nx + (ct[1]-my)*ny > 0){ nx=-nx; ny=-ny; }     // point outward
    if (ang > Math.PI/2) ang -= Math.PI; if (ang < -Math.PI/2) ang += Math.PI;
    if (Math.abs(Math.abs(ang) - Math.PI/2) < 0.35){                // near-vertical: text top faces outward
      ang = nx < 0 ? -Math.PI/2 : Math.PI/2;
    }
    const off = (fs*0.85 + sh.width*s*1.5) * (sh.lensInside ? -1 : 1);
    c.save(); c.translate(mx + nx*off, my + ny*off); c.rotate(ang);
    c.font = `${sh.lensWeight||400} ${fs}px ${AREA_FONT}`; c.textAlign="center"; c.textBaseline="middle";
    c.shadowColor="rgba(0,0,0,.7)"; c.shadowBlur=fs*.25; c.fillStyle="#fff"; c.fillText(txt, 0, 0); c.restore();
  });
}

// 3:2 export box for a boundary photo shot at 4:3: frames the lot (same rule as the auto edit)
function lotCrop(p){
  if (p.crop && p.crop.length===4) return p.crop;   /* 4 Nov (Jason): manual crop from the Crop tool */
  const polys = p.shapes.filter(x=>x.type==="poly" && x.pts.length>=3); if (!polys.length || Math.abs(p.w/p.h-1.5) < 0.01) return null;
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; polys.forEach(sh=>sh.pts.forEach(q=>{ x0=Math.min(x0,q[0]); y0=Math.min(y0,q[1]); x1=Math.max(x1,q[0]); y1=Math.max(y1,q[1]); }));
  const bw=x1-x0, bh=y1-y0; let cw=Math.max(bw/0.6, bh*1.5/0.56); cw=Math.min(cw, p.w, p.h*1.5); cw=Math.max(cw, Math.min(p.w, p.h*1.5)*0.3); const ch=cw/1.5;
  /* 12 Nov (Jason): the house/lot must sit dead centre of the frame — shrink the box around the lot centre before ever sliding it off-centre */
  const mx=(x0+x1)/2, my=(y0+y1)/2, room=Math.min(2*mx, 2*(p.w-mx), 1.5*2*my, 1.5*2*(p.h-my)), need=Math.max(bw/0.78, bh*1.5/0.74);
  if (room >= need){ const c2=Math.min(cw, room), h2=c2/1.5; return [mx-c2/2, my-h2/2, c2, h2]; }
  let cx=mx-cw/2, cy=my-ch/2; cx=Math.max(0,Math.min(p.w-cw,cx)); cy=Math.max(0,Math.min(p.h-ch,cy)); return [cx,cy,cw,ch];
}
