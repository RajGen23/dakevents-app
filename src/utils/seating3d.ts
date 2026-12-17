// Generates an interactive isometric 3D HTML scene for the seating plan.
// Used inside a WebView (native) or iframe (web).
//
// The HTML uses pure CSS 3D transforms (no JS libs) + a tiny touch-drag
// handler so users can rotate the scene. Tables auto-arrange in a grid.

export type Seat3DTable = {
  table_id: string;
  name: string;
  capacity: number;
  shape?: string; // "round" | "square" | "oval"
  guest_ids?: string[];
  notes?: string;
};

export type Seat3DGuest = {
  guest_id: string;
  name: string;
  side?: string;
};

export function buildSeating3D(
  tables: Seat3DTable[],
  guests: Seat3DGuest[],
  lang: "fr" | "en" = "fr",
): string {
  const guestById: Record<string, Seat3DGuest> = {};
  guests.forEach((g) => (guestById[g.guest_id] = g));

  // Auto-layout grid for tables
  const cols = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(Math.max(tables.length, 1)))));
  const cellSize = 220;

  const renderTable = (t: Seat3DTable, i: number) => {
    const seated = (t.guest_ids || []).map((id) => guestById[id]).filter(Boolean);
    const seatCount = seated.length;
    const cap = t.capacity || 8;
    const isSquare = t.shape === "square";
    const fillPct = Math.min(100, (seatCount / cap) * 100);
    const fillColor = seatCount >= cap ? "#DC2626" : seatCount > 0 ? "#D6577A" : "#aaa";

    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cellSize;
    const y = row * cellSize;

    // Render seat dots around the table
    const seats: string[] = [];
    const tableSize = 110;
    const seatRadius = tableSize / 2 + 20;
    for (let k = 0; k < cap; k++) {
      const angle = (k / cap) * Math.PI * 2 - Math.PI / 2;
      const dx = Math.cos(angle) * seatRadius;
      const dy = Math.sin(angle) * seatRadius;
      const filled = k < seatCount;
      const guestName = seated[k] ? escapeHtml(seated[k].name) : "";
      seats.push(`
        <div class="seat ${filled ? "filled" : ""}" style="left:${tableSize / 2 + dx - 12}px;top:${tableSize / 2 + dy - 12}px"
             ${guestName ? `data-guest="${guestName}" title="${guestName}"` : ""}></div>
      `);
    }

    return `
      <div class="table-group" style="left:${x}px;top:${y}px;">
        <div class="table-base ${isSquare ? "square" : "round"}">
          <div class="table-shadow"></div>
          <div class="table-top">
            <div class="table-name">${escapeHtml(t.name)}</div>
            <div class="table-count" style="color:${fillColor};">${seatCount} / ${cap}</div>
            <div class="fill-bar"><span style="width:${fillPct}%;background:${fillColor}"></span></div>
          </div>
          ${seats.join("")}
        </div>
      </div>
    `;
  };

  const sceneWidth = cols * cellSize + 80;
  const sceneHeight = Math.max(1, Math.ceil(tables.length / cols)) * cellSize + 80;

  const empty = tables.length === 0;
  const emptyMsg = lang === "fr" ? "Aucune table. Ajoutez-en pour voir le plan 3D." : "No tables yet. Add tables to see the 3D plan.";

  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"/>
<style>
  * { box-sizing:border-box; margin:0; padding:0; -webkit-tap-highlight-color:transparent; }
  html,body { height:100%; overflow:hidden; background:linear-gradient(180deg,#fdf2f8 0%,#fce7f3 60%,#f9a8d4 100%); font-family:-apple-system,'Helvetica Neue',Helvetica,Arial,sans-serif; touch-action:none; }
  .viewport { position:fixed; inset:0; perspective:1400px; perspective-origin:50% 35%; overflow:hidden; cursor:grab; }
  .viewport.dragging { cursor:grabbing; }
  .floor {
    position:absolute; left:50%; top:50%;
    width:${sceneWidth}px; height:${sceneHeight}px;
    margin-left:-${sceneWidth / 2}px; margin-top:-${sceneHeight / 2}px;
    transform-style:preserve-3d;
    transform:rotateX(55deg) rotateZ(0deg) scale(var(--scale,1));
    background:repeating-linear-gradient(0deg,rgba(214,87,122,0.08) 0,rgba(214,87,122,0.08) 1px,transparent 1px,transparent 40px),
               repeating-linear-gradient(90deg,rgba(214,87,122,0.08) 0,rgba(214,87,122,0.08) 1px,transparent 1px,transparent 40px),
               radial-gradient(circle at center,#fff 0%,#fce7f3 100%);
    border:2px solid #D6577A;
    border-radius:24px;
    box-shadow:0 80px 80px rgba(0,0,0,0.25);
    transition:transform 0.05s linear;
  }
  .table-group { position:absolute; width:110px; height:110px; transform-style:preserve-3d; }
  .table-base { position:absolute; inset:0; transform-style:preserve-3d; }
  .table-shadow {
    position:absolute; inset:8px;
    background:rgba(0,0,0,0.18); border-radius:50%;
    transform:translateZ(-1px);
    filter:blur(8px);
  }
  .table-base.round .table-top { border-radius:50%; }
  .table-base.square .table-top { border-radius:14px; }
  .table-top {
    position:absolute; inset:0;
    background:linear-gradient(135deg,#fff,#fde7ee);
    border:2px solid #D6577A;
    transform:translateZ(28px);
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    box-shadow:0 0 0 4px rgba(214,87,122,0.15);
  }
  /* Side walls of the table cylinder */
  .table-base.round .table-top:before {
    content:''; position:absolute; left:-2px; right:-2px; bottom:-28px; height:28px;
    background:linear-gradient(180deg,#D6577A,#9d2e4f);
    border-radius:0 0 50% 50%/0 0 6px 6px;
    transform:translateZ(-14px);
  }
  .table-name { font-size:11px; font-weight:800; color:#1F1A1B; text-align:center; max-width:90px; }
  .table-count { font-size:10px; font-weight:700; margin-top:2px; }
  .fill-bar { width:60px; height:4px; background:#fce7f3; border-radius:2px; margin-top:4px; overflow:hidden; }
  .fill-bar span { display:block; height:100%; transition:width 0.3s; }
  .seat {
    position:absolute; width:24px; height:24px; border-radius:50%;
    background:#fff; border:2px solid #f9a8d4;
    transform:translateZ(14px);
    box-shadow:0 4px 6px rgba(0,0,0,0.15);
  }
  .seat.filled { background:#D6577A; border-color:#9d2e4f; }
  /* Controls */
  .controls { position:fixed; top:14px; right:14px; display:flex; gap:6px; z-index:10; }
  .ctrl-btn {
    width:36px; height:36px; border-radius:50%;
    background:rgba(255,255,255,0.95); border:1px solid #f9a8d4;
    display:flex; align-items:center; justify-content:center; font-size:18px;
    color:#D6577A; font-weight:800; user-select:none; cursor:pointer;
    box-shadow:0 2px 8px rgba(0,0,0,0.1);
  }
  .ctrl-btn:active { background:#D6577A; color:#fff; }
  .hint {
    position:fixed; bottom:14px; left:50%; transform:translateX(-50%);
    background:rgba(255,255,255,0.95); padding:6px 14px; border-radius:999px;
    font-size:10px; color:#9d2e4f; letter-spacing:0.5px;
    border:1px solid #f9a8d4;
  }
  .empty { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#9d2e4f; font-size:14px; padding:30px; text-align:center; }
</style></head><body>
${empty ? `<div class="empty">${emptyMsg}</div>` : ""}
<div class="viewport" id="vp">
  <div class="floor" id="floor">
    ${empty ? "" : tables.map(renderTable).join("")}
  </div>
</div>
<div class="controls">
  <div class="ctrl-btn" id="zoomIn">+</div>
  <div class="ctrl-btn" id="zoomOut">−</div>
  <div class="ctrl-btn" id="reset">⟲</div>
</div>
<div class="hint">${lang === "fr" ? "Glissez pour pivoter · Pincez pour zoomer" : "Drag to rotate · Pinch to zoom"}</div>
<script>
  (function(){
    var floor = document.getElementById('floor');
    var vp = document.getElementById('vp');
    var rotX = 55, rotZ = 0, scale = 1;
    var startX = 0, startY = 0, startRotX = 0, startRotZ = 0;
    var dragging = false;
    var pinchStart = 0, pinchScale = 1;

    function update(){
      floor.style.transform = 'rotateX(' + rotX + 'deg) rotateZ(' + rotZ + 'deg) scale(' + scale + ')';
    }

    function dist(t1, t2){
      var dx = t1.clientX - t2.clientX, dy = t1.clientY - t2.clientY;
      return Math.sqrt(dx*dx + dy*dy);
    }

    vp.addEventListener('touchstart', function(e){
      if (e.touches.length === 2){
        pinchStart = dist(e.touches[0], e.touches[1]); pinchScale = scale;
      } else {
        dragging = true; vp.classList.add('dragging');
        startX = e.touches[0].clientX; startY = e.touches[0].clientY;
        startRotX = rotX; startRotZ = rotZ;
      }
    }, { passive: true });
    vp.addEventListener('touchmove', function(e){
      if (e.touches.length === 2){
        var d = dist(e.touches[0], e.touches[1]);
        scale = Math.max(0.3, Math.min(2, pinchScale * (d / pinchStart)));
        update();
      } else if (dragging){
        var dx = e.touches[0].clientX - startX;
        var dy = e.touches[0].clientY - startY;
        rotZ = startRotZ + dx * 0.3;
        rotX = Math.max(15, Math.min(85, startRotX - dy * 0.3));
        update();
      }
    }, { passive: true });
    vp.addEventListener('touchend', function(){ dragging = false; vp.classList.remove('dragging'); });

    vp.addEventListener('mousedown', function(e){
      dragging = true; vp.classList.add('dragging');
      startX = e.clientX; startY = e.clientY; startRotX = rotX; startRotZ = rotZ;
    });
    window.addEventListener('mousemove', function(e){
      if (!dragging) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      rotZ = startRotZ + dx * 0.3;
      rotX = Math.max(15, Math.min(85, startRotX - dy * 0.3));
      update();
    });
    window.addEventListener('mouseup', function(){ dragging = false; vp.classList.remove('dragging'); });
    vp.addEventListener('wheel', function(e){
      e.preventDefault();
      scale = Math.max(0.3, Math.min(2, scale - e.deltaY * 0.001));
      update();
    }, { passive: false });

    document.getElementById('zoomIn').onclick = function(){ scale = Math.min(2, scale + 0.15); update(); };
    document.getElementById('zoomOut').onclick = function(){ scale = Math.max(0.3, scale - 0.15); update(); };
    document.getElementById('reset').onclick = function(){ rotX = 55; rotZ = 0; scale = 1; update(); };
  })();
</script>
</body></html>`;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ─────────────────────────────────────────────────────────────────────
// Print-friendly 3D plan — static (no JS), fitted to A4 landscape, with
// a legend below listing each table & seated guests. Used for PDF export.
// ─────────────────────────────────────────────────────────────────────
export function buildSeating3DPrintable(
  tables: Seat3DTable[],
  guests: Seat3DGuest[],
  lang: "fr" | "en" = "fr",
): string {
  const guestById: Record<string, Seat3DGuest> = {};
  guests.forEach((g) => (guestById[g.guest_id] = g));

  const cols = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(Math.max(tables.length, 1)))));
  const cellSize = 220;
  const tableSize = 110;

  const renderTable = (t: Seat3DTable, i: number) => {
    const seated = (t.guest_ids || []).map((id) => guestById[id]).filter(Boolean);
    const seatCount = seated.length;
    const cap = t.capacity || 8;
    const isSquare = t.shape === "square";
    const fillPct = Math.min(100, (seatCount / cap) * 100);
    const fillColor = seatCount >= cap ? "#DC2626" : seatCount > 0 ? "#D6577A" : "#aaa";
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cellSize;
    const y = row * cellSize;

    const seatRadius = tableSize / 2 + 20;
    const seats: string[] = [];
    for (let k = 0; k < cap; k++) {
      const angle = (k / cap) * Math.PI * 2 - Math.PI / 2;
      const dx = Math.cos(angle) * seatRadius;
      const dy = Math.sin(angle) * seatRadius;
      const filled = k < seatCount;
      const guestName = seated[k] ? escapeHtml(seated[k].name) : "";
      seats.push(`
        <div class="seat ${filled ? "filled" : ""}" style="left:${tableSize / 2 + dx - 12}px;top:${tableSize / 2 + dy - 12}px" ${guestName ? `title="${guestName}"` : ""}></div>
      `);
    }

    return `
      <div class="table-group" style="left:${x}px;top:${y}px;">
        <div class="table-base ${isSquare ? "square" : "round"}">
          <div class="table-shadow"></div>
          <div class="table-top">
            <div class="table-name">${escapeHtml(t.name)}</div>
            <div class="table-count" style="color:${fillColor};">${seatCount} / ${cap}</div>
            <div class="fill-bar"><span style="width:${fillPct}%;background:${fillColor}"></span></div>
          </div>
          ${seats.join("")}
        </div>
      </div>
    `;
  };

  const sceneWidth = cols * cellSize + 80;
  const sceneHeight = Math.max(1, Math.ceil(tables.length / cols)) * cellSize + 80;

  // Legend (table list with assigned guests)
  const legend = tables.map((t) => {
    const seated = (t.guest_ids || []).map((id) => guestById[id]).filter(Boolean);
    const list = seated.length === 0
      ? `<em style="color:#888;">${lang === "fr" ? "Aucun invité" : "No guests"}</em>`
      : seated.map((g, k) => `<li><span class="num">${k + 1}.</span> ${escapeHtml(g.name)}</li>`).join("");
    return `
      <div class="legend-card">
        <div class="legend-head">
          <span class="legend-dot"></span>
          <strong>${escapeHtml(t.name)}</strong>
          <span class="legend-cap">${seated.length} / ${t.capacity}</span>
        </div>
        <ol class="legend-list">${list}</ol>
      </div>
    `;
  }).join("");

  const assignedSet = new Set<string>();
  tables.forEach((t) => (t.guest_ids || []).forEach((id) => assignedSet.add(id)));
  const unassigned = guests.filter((g) => !assignedSet.has(g.guest_id));
  const unassignedHtml = unassigned.length > 0
    ? `<div class="legend-card unassigned">
        <div class="legend-head"><strong>${lang === "fr" ? "Non assignés" : "Unassigned"}</strong> <span class="legend-cap">${unassigned.length}</span></div>
        <ol class="legend-list">${unassigned.map((g) => `<li>${escapeHtml(g.name)}</li>`).join("")}</ol>
      </div>` : "";

  const title = lang === "fr" ? "Plan de table — Vue 3D" : "Seating Plan — 3D View";
  const empty = tables.length === 0;
  const emptyMsg = lang === "fr" ? "Aucune table" : "No tables";

  return `<!doctype html><html><head><meta charset="utf-8"/>
<title>${title}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { font-family:-apple-system,'Helvetica Neue',Helvetica,Arial,sans-serif; color:#1F1A1B; background:#fff; }
  .page { padding: 8px; }
  h1 { font-size:22px; font-weight:700; color:#9d2e4f; margin-bottom:4px; }
  .sub { font-size:11px; color:#9d2e4f; margin-bottom:14px; }
  .stage {
    width:100%;
    height:480px;
    background:linear-gradient(180deg,#fdf2f8 0%,#fce7f3 60%,#f9a8d4 100%);
    border-radius:16px;
    border:1px solid #f9a8d4;
    overflow:hidden;
    position:relative;
    page-break-inside:avoid;
  }
  .stage-inner { position:absolute; inset:0; perspective:1400px; perspective-origin:50% 35%; }
  .floor {
    position:absolute; left:50%; top:50%;
    width:${sceneWidth}px; height:${sceneHeight}px;
    margin-left:-${sceneWidth / 2}px; margin-top:-${sceneHeight / 2}px;
    transform-style:preserve-3d;
    transform:rotateX(55deg) rotateZ(0deg) scale(${Math.min(1, 800 / sceneWidth)});
    background:repeating-linear-gradient(0deg,rgba(214,87,122,0.08) 0,rgba(214,87,122,0.08) 1px,transparent 1px,transparent 40px),
               repeating-linear-gradient(90deg,rgba(214,87,122,0.08) 0,rgba(214,87,122,0.08) 1px,transparent 1px,transparent 40px),
               radial-gradient(circle at center,#fff 0%,#fce7f3 100%);
    border:2px solid #D6577A;
    border-radius:24px;
  }
  .table-group { position:absolute; width:110px; height:110px; transform-style:preserve-3d; }
  .table-base { position:absolute; inset:0; transform-style:preserve-3d; }
  .table-shadow { position:absolute; inset:8px; background:rgba(0,0,0,0.18); border-radius:50%; transform:translateZ(-1px); filter:blur(8px); }
  .table-base.round .table-top { border-radius:50%; }
  .table-base.square .table-top { border-radius:14px; }
  .table-top {
    position:absolute; inset:0;
    background:linear-gradient(135deg,#fff,#fde7ee);
    border:2px solid #D6577A;
    transform:translateZ(28px);
    display:flex; flex-direction:column; align-items:center; justify-content:center;
  }
  .table-base.round .table-top:before {
    content:''; position:absolute; left:-2px; right:-2px; bottom:-28px; height:28px;
    background:linear-gradient(180deg,#D6577A,#9d2e4f);
    border-radius:0 0 50% 50%/0 0 6px 6px;
    transform:translateZ(-14px);
  }
  .table-name { font-size:11px; font-weight:800; color:#1F1A1B; text-align:center; max-width:90px; }
  .table-count { font-size:10px; font-weight:700; margin-top:2px; }
  .fill-bar { width:60px; height:4px; background:#fce7f3; border-radius:2px; margin-top:4px; overflow:hidden; }
  .fill-bar span { display:block; height:100%; }
  .seat {
    position:absolute; width:24px; height:24px; border-radius:50%;
    background:#fff; border:2px solid #f9a8d4;
    transform:translateZ(14px);
  }
  .seat.filled { background:#D6577A; border-color:#9d2e4f; }
  .empty { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#9d2e4f; font-size:14px; }

  .legend { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-top:18px; }
  .legend-card {
    background:#fff; border:1px solid #f9a8d4; border-radius:10px;
    padding:10px 12px; page-break-inside:avoid; break-inside:avoid;
  }
  .legend-card.unassigned { border-color:#9d2e4f; background:#fdf2f8; }
  .legend-head { display:flex; align-items:center; gap:6px; font-size:12px; margin-bottom:6px; color:#1F1A1B; }
  .legend-head strong { flex:1; }
  .legend-dot { width:10px; height:10px; border-radius:50%; background:#D6577A; }
  .legend-cap { font-size:10px; font-weight:700; color:#9d2e4f; background:#fce7f3; padding:2px 6px; border-radius:999px; }
  .legend-list { list-style:none; padding:0; margin:0; }
  .legend-list li { font-size:10.5px; color:#333; padding:2px 0; border-bottom:1px dotted #fce7f3; }
  .legend-list li:last-child { border-bottom:0; }
  .legend-list .num { color:#9d2e4f; font-weight:700; margin-right:4px; }
  .meta { font-size:10px; color:#9d2e4f; text-align:right; margin-top:12px; }
</style></head><body>
<div class="page">
  <h1>${title}</h1>
  <div class="sub">${tables.length} ${lang === "fr" ? "tables" : "tables"} · ${guests.length - unassigned.length}/${guests.length} ${lang === "fr" ? "invités assis" : "guests seated"}</div>
  <div class="stage">
    <div class="stage-inner">
      ${empty
        ? `<div class="empty">${emptyMsg}</div>`
        : `<div class="floor">${tables.map(renderTable).join("")}</div>`}
    </div>
  </div>
  <div class="legend">${legend}${unassignedHtml}</div>
  <div class="meta">DakEvents · ${new Date().toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "long", year: "numeric" })}</div>
</div>
</body></html>`;
}
