// ==UserScript==
// @name         AtmoBurn Services - AWACS v2 (Dock)
// @namespace    sk.seko
// @license      MIT
// @version      2.0.15
// @description  UI for abs-archivist - display nearest fleets, colonies, rally points in various contexts; uses data produced by abs-archivist
// @updateURL    https://github.com/seko70/tm-atmoburn/raw/refs/heads/main/abs-awacs/abs-awacs-v2.user.js
// @downloadURL  https://github.com/seko70/tm-atmoburn/raw/refs/heads/main/abs-awacs/abs-awacs-v2.user.js
// @homepageURL  https://github.com/seko70/tm-atmoburn/blob/main/abs-awacs/README.md
// @match        https://*.atmoburn.com/fleet.php?*
// @match        https://*.atmoburn.com/fleet/*
// @match        https://*.atmoburn.com/view_colony.php*
// @require      https://cdn.jsdelivr.net/npm/dexie@4.2.1/dist/dexie.min.js
// @require      https://github.com/seko70/tm-atmoburn/raw/refs/tags/commons/abs-utils/v1.2.2/commons/abs-utils.js
// @require      https://github.com/seko70/tm-atmoburn/raw/refs/tags/commons/atmoburn-service-db/v1.2.0/commons/atmoburn-service-db.js
// @require      https://unpkg.com/tabulator-tables@6.6.1/dist/js/tabulator.min.js
// @resource     TABULATOR_CSS https://unpkg.com/tabulator-tables@6.6.1/dist/css/tabulator_site_dark.min.css
// @grant        GM_getResourceText
// @grant        GM_setClipboard
// @grant        unsafeWindow
// ==/UserScript==

/* jshint esversion: 11 */
/* jshint node: true */

// @ts-check
/// <reference types="tabulator-tables" />
/* global Tabulator */

// main function/definition/script
(function () {
    'use strict';

    // specific colors
    const MY_GREEN = "#3BCC72";
    const MY_GRAY = "#cccccc";
    const MY_RED = "#ff3838";
    const MY_ORANGE = "#faca4b";
    const MY_YELLOW = "#f5ff80";
    const MY_BLACK = "#111111";
    const DARK1 = "#2b2b2b";
    const DARK2 = "#242424";
    const DARK4 = "#444444";

    // Relation constants
    const Relation = {MY: 'm', Friend: 'f', Neutral: 'n', Enemy: 'e',};

    // Recrod types
    const Type = {Colony: 'Colony', Fleet: 'Fleet', RP: 'RP', WH: 'WH',};

    // color map for relation value
    const REL_COLOR = {'e': MY_RED, 'f': MY_GREEN, 'n': MY_GRAY, 'm': MY_YELLOW,};

    // Rally Points subtype code-to-name map
    const RP_SUBTYPES = {'L': 'Location', 'C': 'Colony', 'F': 'Fleet', 'W': 'Wormhole', 'T': 'Target'};

    // icons for labels
    const ICON = {Colony: "👥", Fleet: "🛰️", WH: "🌀", RP: "🧾", Navigate: "🧭", Launch: "🚀️", Reference: "👆", Edit: "🖉", Map: "🌌", Link: "🔗", Path: "⚓"};

    const DOCK_PROFILES = [
        {id: "MyCols", label: "My Colonies", icon: ICON.Colony, colonies: true, rel: Relation.MY},
        {id: "AllCols", label: "All Colonies", icon: ICON.Colony, colonies: true, relFilter: true},
        {id: "MyFleets", label: "My Fleets", icon: ICON.Fleet, fleets: true, rel: Relation.MY},
        {id: "AllFleets", label: "All Fleets", icon: ICON.Fleet, fleets: true, relFilter: true},
        {id: "RP", label: "Rally Points", icon: ICON.RP, rps: true},
        {id: "WH", label: "Wormholes", icon: ICON.WH, whs: true},
        {
            id: "All", label: "All Records", icon: ICON.Colony + ICON.Fleet + ICON.RP + ICON.WH,
            colonies: true, fleets: true, rps: true, whs: true, relFilter: true, typeFilter: true,
        },
    ];

    // dock style
    const DOCK_STYLE = `
#dock { font-family:Arial,sans-serif; background-color:${DARK2}; color:${MY_GRAY}; }
* { margin:0; padding:0; box-sizing:border-box; }
a { color:inherit; }
a.icon { text-decoration: none !important; }
.icon-btn { cursor: pointer; user-select: none; font-size: 15px; }
.icon-btn:hover { filter: brightness(1.2); }
.tabulator { font-size: 12px !important; background-color: ${DARK2} !important; color: ${MY_GRAY} !important; }
.tabulator-header-contents { background-color: ${DARK2}; }
.tabulator .tabulator-header .tabulator-col { background: ${DARK2} !important; }
.tabulator-row .tabulator-cell { color: ${MY_GRAY} !important; padding: 2px !important; }
.tabulator-row.tabulator-row-even { background-color: ${DARK1} !important; }
.tabulator-row.tabulator-row-odd { background-color: ${DARK2} !important; }
.tabulator-row.tabulator-selectable:hover { background-color: ${MY_BLACK} !important; }
.tabulator .tabulator-header .tabulator-col input, .tabulator .tabulator-header .tabulator-col select { background-color: ${DARK2} !important; }
.tabulator-row,.tabulator-cell { cursor: default !important; }
.tabulator-menu .tabulator-menu-item { font-size: 12px !important; background-color: ${DARK4}; color: #eeeeee !important; }
.tabulator-menu .tabulator-menu-item:hover { color: ${MY_BLACK} !important; }
.topline { display: flex; justify-content: center; align-items: center; background-color: ${DARK1} !important; padding: 4px 10px; }
.toplineleft { margin-right: auto; }
.toplineright {margin-left: auto; }
.cfgreen { color: ${MY_GREEN}; }
.cfgray { color: ${MY_GRAY}; }
.cfred { color: ${MY_RED}; }
.cfblack { color: ${MY_BLACK}; }
.cfyellow { color: ${MY_YELLOW}; }
.tg {
  min-width: 30px; height: 22px; padding: 0 6px; background: ${DARK4};
  border-radius: 4px; border: 1px solid #999;
  font-size: 11px; font-weight: 600; cursor: pointer; user-select: none;
}
.tg.on { filter: brightness(0.50); border-color: #4caf50; }
.tg:active { transform: translateY(1px);}
.tg.on:hover { filter: brightness(0.60); }
.tg:hover { filter: brightness(0.90); }
.tabulator .tabulator-header .tabulator-col .tabulator-col-content .tabulator-col-sorter .tabulator-arrow {
    border-left: 3px solid transparent !important;
    border-right: 3px solid transparent !important;
}
.tabulator .tabulator-header .tabulator-col.tabulator-sortable .tabulator-col-title { padding-right: 12px !important; }
`;

    const host = document.createElement("div");
    const root = host.attachShadow({mode: "open"});
    // Keep icons in the page DOM to use the game's Font Awesome rules.
    for (const [action, classes] of [
        ["reload", "fa fa-sync-alt"],
        ["hide", "fa fa-minus-square"],
        ["close", "modal_close fa fa-times-square"],
    ]) {
        const icon = document.createElement("span");
        icon.className = classes;
        icon.slot = action + "-icon";
        icon.setAttribute("aria-hidden", "true");
        host.append(icon);
    }
    const style = document.createElement("style");
    style.textContent = GM_getResourceText("TABULATOR_CSS") + DOCK_STYLE + `
        :host { all: initial; color-scheme: dark; }
        #toggle, #dock { position: fixed; z-index: 2147483646; box-shadow: 0 6px 24px #0008; }
        #toggle { right: 16px; bottom: 16px; z-index: 2147483647; padding: 5px 11px;
            border: 1px solid #888; border-radius: 999px; background: #383838; color: dodgerblue; font: bold 12px Arial; }
        button { cursor: pointer; }
        #dock { border: 1px solid #777; border-radius: 6px; font-size: 13px; }
        #dock:not([hidden]) { display: flex; flex-direction: column; }
        #awacsHead { flex-wrap: wrap; gap: 4px; max-height: 40%; overflow: auto;
            border-bottom: 1px solid #666;
            cursor: move; user-select: none; touch-action: none; }
        #controls { display: contents; }
        .toplineright { display: flex; gap: 4px; }
        .toplineright button { display: grid; place-items: center; width: 22px; height: 22px;
            background: none; border: 0; color: inherit; font-size: 16px; }
        .toplineright button:hover { color: white; }
        #close:hover { color: ${MY_RED}; }
        .toplineright slot::slotted(.fa) {
            position: static !important; margin: 0 !important; pointer-events: none !important;
            font-size: inherit !important; color: inherit !important;
        }
        #content { flex: 1; min-height: 0; }
        .edge { position: absolute; touch-action: none; z-index: 20; }
        .n, .s { left: 0; right: 0; height: 8px; cursor: ns-resize; }
        .w, .e { top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
        .n { top: -5px; } .s { bottom: -5px; }
        .w { left: -5px; } .e { right: -5px; }
    `;
    root.innerHTML = `
        <button id="toggle" title="Toggle AWACS" hidden>[AWACS]</button>
        <section id="dock" hidden aria-label="AWACS">
            <div id="awacsHead" class="topline">
                <div id="controls"></div>
                <span class="toplineright">
                    <button type="button" id="reload" title="Reload data" aria-label="Reload data"><slot name="reload-icon"></slot></button>
                    <button type="button" id="hide" title="Hide panel" aria-label="Hide panel"><slot name="hide-icon"></slot></button>
                    <button type="button" id="close" title="Close panel (Esc)" aria-label="Close panel"><slot name="close-icon"></slot></button>
                </span>
            </div>
            <div id="content"></div>
        </section>`;
    root.prepend(style);
    document.body.append(host);
    const dock = root.getElementById("dock");
    const controls = root.getElementById("controls");
    const content = root.getElementById("content");
    const toggle = root.getElementById("toggle");
    const rectKey = "awacs.rectangle";
    let activeLoad = null;

    function fitRect({left, top, width, height}) {
        const maxW = Math.max(1, innerWidth - 8);
        const maxH = Math.max(1, innerHeight - 8);
        width = Math.min(maxW, Math.max(400, width));
        height = Math.min(maxH, Math.max(300, height));
        left = Math.max(4, Math.min(left, maxW + 4 - width));
        top = Math.max(4, Math.min(top, maxH + 4 - height));
        Object.assign(dock.style, {left: left + "px", top: top + "px", width: width + "px", height: height + "px"});
        return {left, top, width, height};
    }

    function restoreRect() {
        let saved;
        try { saved = JSON.parse(localStorage.getItem(rectKey)); } catch {}
        if (saved && [saved.x, saved.y, saved.w, saved.h].every(Number.isFinite)) {
            fitRect({left: saved.x, top: saved.y, width: saved.w, height: saved.h});
        } else {
            fitRect({left: innerWidth - 1004, top: 4, width: 1000, height: 800});
        }
    }

    function enableDrag(handle, edge) {
        handle.addEventListener("pointerdown", event => {
            if (event.button !== 0 || !event.isPrimary || event.target.closest("button, #awacsRefEdit")) return;
            event.preventDefault();
            handle.setPointerCapture(event.pointerId);
            const start = dock.getBoundingClientRect();
            let rect;
            handle.onpointermove = move => {
                if (move.pointerId !== event.pointerId) return;
                const dx = move.clientX - event.clientX;
                const dy = move.clientY - event.clientY;
                let {left, top, width, height} = start;
                if (edge === "w") {
                    left = Math.max(4, Math.min(left + dx, start.right - 400));
                    width = start.right - left;
                } else if (edge === "n") {
                    top = Math.max(4, Math.min(top + dy, start.bottom - 300));
                    height = start.bottom - top;
                } else if (edge === "e") width = Math.min(width + dx, innerWidth - left - 4);
                else if (edge === "s") height = Math.min(height + dy, innerHeight - top - 4);
                else { left += dx; top += dy; }
                rect = fitRect({left, top, width, height});
            };
            handle.onlostpointercapture = () => {
                handle.onpointermove = handle.onlostpointercapture = null;
                if (rect) {
                    try { localStorage.setItem(rectKey, JSON.stringify({x: rect.left, y: rect.top, w: rect.width, h: rect.height})); } catch {}
                }
            };
        });
    }

    enableDrag(root.getElementById("awacsHead"), null);
    for (const edge of ["n", "s", "e", "w"]) {
        const handle = document.createElement("div");
        handle.className = "edge " + edge;
        dock.append(handle);
        enableDrag(handle, edge);
    }
    window.addEventListener("resize", () => {
        if (!dock.hidden) fitRect(dock.getBoundingClientRect());
    });

    function showDock() {
        toggle.hidden = true;
        dock.hidden = false;
        restoreRect();
    }

    function closeDock() {
        dock.hidden = true;
        toggle.hidden = true;
        activeLoad?.dispose();
        activeLoad = null;
        controls.replaceChildren();
        content.replaceChildren();
    }

    root.getElementById("close").onclick = closeDock;
    root.getElementById("hide").onclick = () => {
        dock.hidden = true;
        toggle.hidden = false;
    };
    root.getElementById("reload").onclick = () => activeLoad?.reload();
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !dock.hidden) closeDock();
    });
    toggle.onclick = () => {
        showDock();
        activeLoad?.resume(activeLoad.table);
    };

    // --- Dexie DB
    const db = window.sharedDB;
    function escapeHtml(value) {
        return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
    }

    function xerror(msg, ...err) {
        console.warn('AWACS', msg, ...err);
    }

    function exportToCSV(table) {
        table.download("csv", "data.csv", {bom: true, delimiter: csvDelimiterByLocale()});
    }

    function _computeNavigateLink(objType, obj) {
        if (!obj.id) return null;
        if (objType === Type.Colony) {
            return `/view_colony.php?colony=${obj.id}`;
        }
        if (objType === Type.Fleet && (obj.relation === Relation.MY || obj.player === "(CONFED)")) {
            return `/fleet.php?fleet=${obj.id}`;
        }
        return null;
    }

    function _getTargetFleetUrlParams(o) {
        // example: tpos=colony&tsystem=123&x=3949&y=-1&z=-1
        const s = o.system ?? -1;
        if (o.id && o.colony) return `tpos=colony&tsystem=${s}&x=${o.colony}&y=-1&z=-1&tfleet=${o.id}`;
        if (o.world) return `tworld=${o.world}`;
        if (o.x == null) return null;
        if (o.id && o.system) return `tpos=global&tsystem=${s}&x=${o.x}&y=${o.y}&z=${o.z}&tfleet=${o.id}`;
        if (o.id) return `tpos=global&x=${o.x}&y=${o.y}&z=${o.z}&tfleet=${o.id}`;
        return `tpos=global&x=${o.x}&y=${o.y}&z=${o.z}`;
    }

    function _concatStrings(...strings) {
        return strings.filter(s => s != null && s !== '').join(', ') || null;
    }

    function _showSubtype(objType, obj) {
        return objType === Type.RP ? `Subtype:RP/${RP_SUBTYPES[obj.type] ?? "?"}` : null;
    }

    function _showId(objType, obj) {
        return objType === Type.Fleet || objType === Type.Colony
            ? obj.id ? `Id:${obj.id}` : null
            : null;
    }

    function _showSig(obj) {
        return obj.signature ? `Signature:${obj.signature}` : null;
    }

    async function loadSystems(usedSystemIds, wormholes) {
        for (const w of wormholes) {
            usedSystemIds.add(w.system).add(w.tsystem);
        }
        const ids = [...usedSystemIds].filter(id => Number.isFinite(id) || typeof id === "string");
        const systems = ids.length ? await db.system.bulkGet(ids) : [];
        const systemMap = new Map();
        for (const s of systems) {
            // Dexie returns undefined for missing keys.
            if (s) systemMap.set(s.id, s);
        }
        return systemMap;
    }

    function initializePathfinding(systemMap, wormholes, refPoint) {
        systemMap.set(-1, {id: -1, name: refPoint.name ?? "(start)", x: refPoint.x, y: refPoint.y, z: refPoint.z});
        const shortestPath = createShortestPathFinder(systemMap, wormholes);
        const cache = new Map();
        return endId => {
            if (!cache.has(endId)) cache.set(endId, shortestPath(-1, endId));
            return cache.get(endId);
        };
    }

    function addAllWormholes(wormholes, objects) {
        for (const wh of wormholes) {
            objects.push({type: Type.WH, icon: ICON.WH, object: wh});
        }
    }

    async function addAllRallyPoints(objects) {
        const rps = await db.rp.toArray();
        for (const rp of rps) {
            objects.push({type: Type.RP, icon: ICON.RP, object: rp});
        }
    }

    function formatMinutesCompact(totalMinutes) {
        const absMinutes = Math.abs(totalMinutes);
        const days = Math.floor(absMinutes / 1440);
        const remainingMinutes = absMinutes % 1440;
        const hours = Math.floor(remainingMinutes / 60);
        const minutes = remainingMinutes % 60;
        const parts = [
            days > 0 ? `${days}d` : '',
            hours > 0 ? `${hours}h` : '',
            (minutes > 0 || absMinutes === 0) && days === 0 ? `${minutes}m` : '' // don't show minutes if there are days
        ].filter(Boolean);
        return (totalMinutes < 0 ? '-' : '') + parts.join(' ');
    }

    function getTimeColor(totalMinutes) {
        const absMinutes = Math.abs(totalMinutes);
        if (absMinutes <= 60) return MY_GREEN;
        if (absMinutes <= 6 * 60) return MY_GRAY;
        if (absMinutes <= 24 * 60) return MY_ORANGE;
        if (absMinutes <= 30 * 24 * 60) return MY_RED;
        return "black";
    }

    // helper function for creating labeled value
    const _u = function (label, value) {
        return `${label}: <b>${escapeHtml(value ?? "-")}</b>`
    }

    // Field tooltips
    const TT = {
        REL: function (e, cell, _onRendered) {
            const r = cell.getRow().getData();
            return `${_u("System", r.system)}<br>${_u("World", r.world)}<br>${_u("Colony", r.colony)}<br>${_u("Position", r.position)}<br>${_u("Location", r.location)}`;
        },
        DIR: function (e, cell, _onRendered) {
            const r = cell.getRow().getData();
            return `${_u("Horizontal direction", r.horiz)}<br>${_u("Vertical direction", r.vert)}`;
        },
        PATH: function (e, cell, _onRendered) {
            const r = cell.getRow().getData();
            return r.pathSteps ? escapeHtml(r.pathSteps.join(",")) : null;
        },
        SIZE: function (e, cell, _onRendered) {
            return `${_u("Roster", cell.getRow().getData().roster)}`;
        },
        UPDATED: function (e, cell, _onRendered) {
            return cell.getValue() ? `${formatDateTime(new Date(cell.getValue()))}` : null;
        },
    }

    function formatDistance(km) {
        return km == null ? null : (Math.round(km / 10_000) / 100).toFixed(2);
    }

    function numericHeaderFilter(maxDistance) {
        return {
            headerFilter: "input",
            headerFilterPlaceholder: maxDistance ? "max" : "min",
            headerFilterFunc(input, value) {
                const text = String(input ?? "").trim();
                if (!text) return true;
                const limit = Number(text.replace(",", "."));
                const raw = typeof value === "string" && value.trim() ? Number(value) : value;
                if (!Number.isFinite(raw)) return true;
                if (!Number.isFinite(limit)) return false;
                // Compare distances in the same rounded million km shown in the table.
                return maxDistance ? Number(formatDistance(raw)) <= limit : raw >= limit;
            },
        };
    }

    const maxDistanceFilter = numericHeaderFilter(true);
    const minimumFilter = numericHeaderFilter(false);

    function createShortestPathFinder(systemMap, wormholes) {
        function getSystem(id) {
            const system = systemMap.get(id);
            if (!system || !Number.isFinite(system.x) || !Number.isFinite(system.y) || !Number.isFinite(system.z)) {
                xerror(`Unknown or invalid system: ${id}`);
                return null;
            }
            return system;
        }

        function distance(x1, y1, z1, x2, y2, z2) {
            const [dx, dy, dz] = [x1 - x2, y1 - y2, z1 - z2];
            return Math.round(4000.0 * Math.sqrt(dx * dx + dy * dy + dz * dz));
        }

        const whNames = [];

        const fromX = [];
        const fromY = [];
        const fromZ = [];

        const toX = [];
        const toY = [];
        const toZ = [];

        // remove duplicate wormholes
        const seen = new Map();

        function addWormhole(fromId, toId, whName) {
            let targets = seen.get(fromId);
            if (!targets) {
                targets = new Set();
                seen.set(fromId, targets);
            }
            if (targets.has(toId)) return;
            targets.add(toId);
            const from = getSystem(fromId);
            const to = getSystem(toId);
            if (!from || !to) return;
            whNames.push(whName);
            fromX.push(from.x);
            fromY.push(from.y);
            fromZ.push(from.z);
            toX.push(to.x);
            toY.push(to.y);
            toZ.push(to.z);
        }

        for (const {system, tsystem, name} of wormholes) {
            addWormhole(system, tsystem, name);
        }

        const count = whNames.length;
        const transfers = new Float64Array(count * count);
        for (let u = 0; u < count; u++) {
            const row = u * count;
            for (let v = 0; v < count; v++) {
                transfers[row + v] = distance(toX[u], toY[u], toZ[u], fromX[v], fromY[v], fromZ[v]);
            }
        }

        // Reuse the shortest paths to all wormhole exits for the current origin.
        const distances = new Float64Array(count);
        const previous = new Int32Array(count);
        const visited = new Uint8Array(count);
        const visitOrder = [];
        let origin = null;

        function computePathsFrom(start) {
            visitOrder.length = 0;
            previous.fill(-1);
            visited.fill(0);

            for (let i = 0; i < count; i++) {
                distances[i] = distance(start.x, start.y, start.z, fromX[i], fromY[i], fromZ[i]);
            }

            // linear search is better for complete graph
            for (let step = 0; step < count; step++) {
                let current = -1;
                let currentDistance = Infinity;
                for (let i = 0; i < count; i++) {
                    if (!visited[i] && distances[i] < currentDistance) {
                        current = i;
                        currentDistance = distances[i];
                    }
                }
                if (current === -1) break;
                visited[current] = 1;
                visitOrder.push(current);
                const row = current * count;
                for (let next = 0; next < count; next++) {
                    if (visited[next]) continue;
                    const candidate = currentDistance + transfers[row + next];
                    if (candidate < distances[next]) {
                        distances[next] = candidate;
                        previous[next] = current;
                    }
                }
            }

            origin = start;
        }

        return function findShortestPath(startId, endId) {
            if (startId === endId) {
                return {startId, endId, distance: 0, path: [startId]};
            }
            const start = getSystem(startId);
            const end = getSystem(endId);
            if (!start || !end) return null;
            if (origin !== start) computePathsFrom(start);

            // Visit exits in Dijkstra order to preserve tie-breaking and stop early.
            let bestDistance = distance(start.x, start.y, start.z, end.x, end.y, end.z);
            let bestLastWormhole = -1;
            for (const i of visitOrder) {
                if (distances[i] >= bestDistance) break;
                const candidate = distances[i] + distance(toX[i], toY[i], toZ[i], end.x, end.y, end.z);
                if (candidate < bestDistance) {
                    bestDistance = candidate;
                    bestLastWormhole = i;
                }
            }

            // No wormhole route improved on the direct path.
            if (bestLastWormhole === -1) {
                return {startId, endId, distance: bestDistance, path: null,};
            }

            // determine the path
            const wormholePath = [];
            for (let current = bestLastWormhole; current !== -1; current = previous[current]) {
                wormholePath.push(current);
            }
            wormholePath.reverse();
            const path = [];

            for (const wormholeIndex of wormholePath) {
                path.push(whNames[wormholeIndex]);
            }

            return {startId, endId, distance: bestDistance, path,};
        };
    }

    function csvDelimiterByLocale() {
        // If decimal separator is "," then CSV delimiter is (almost always) ";"
        const number = 1.1;
        return number.toLocaleString().includes(",") ? ";" : ",";
    }

    // Each request owns its data and callbacks. Only the current request may update the dock.
    async function reloadDock(dockProfile, refPoint = unsafeWindow.refPoint) {
        const request = createDockLoad(dockProfile, refPoint ? {...refPoint} : {x: 0, y: 0, z: 0, name: "???"});
        activeLoad?.dispose();
        activeLoad = request;
        controls.replaceChildren();
        content.textContent = "Loading AWACS…";
        try {
            const result = await request.loadAwacsData();
            if (activeLoad === request) request.table = request.buildTable(result);
        } catch (err) {
            if (activeLoad !== request) return;
            xerror(err);
            content.textContent = "Could not load AWACS. Check the console and click Reload to retry.";
        }
    }

    function createDockLoad(dockProfile, refPoint) {
        let now = Date.now();
        let disposed = false;
        let transaction = null;

        function dispose() {
            disposed = true;
            if (transaction?.active) transaction.abort();
            request.table?.destroy();
        }

        function resume(table) {
            const previousNow = now;
            now = Date.now();
            if (table) {
                // Shift active cutoffs as well so their buttons can still remove them.
                const filters = table.getFilters();
                const ageFilters = filters.filter(f => f.field === "ts" && f.type === ">");
                for (const filter of ageFilters) filter.value += now - previousNow;
                if (ageFilters.length) table.setFilter(filters);
                table.getRows().forEach(row => row.reformat());
                table.redraw(true);
            }
        }

        function _modifyFilter(table, field, value, isOn) {
            const filterOp = isOn ? table.addFilter.bind(table) : table.removeFilter.bind(table);
            if (field === "ts") {
                filterOp(field, ">", now - value * 60_000);
            } else {
                filterOp(field, "!=", value);
            }
        }

        function _setButtonState(btn, state) {
            if (btn.classList.contains("on") !== state) btn.click();
        }

        function _setupFilter(doc, table, elementId, field, value, disable) {
            const btn = doc.getElementById(elementId);
            if (!btn) return;
            if (disable) {
                btn.hidden = true;
                return;
            }
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                const groupId = {rel: "filtersRel", type: "filtersType"}[field];
                if (e.ctrlKey && groupId) {
                    // Each changed button applies or removes its filter exactly once.
                    doc.getElementById(groupId).querySelectorAll(".tg").forEach(ele => {
                        _setButtonState(ele, ele !== btn);
                    });
                } else {
                    btn.classList.toggle("on");
                    _modifyFilter(table, field, value, btn.classList.contains("on"));
                }
            });
        }

        function setupGlobalFilters(doc, table) {
            // filter by relation
            const relFilterDisabled = !dockProfile.relFilter;
            _setupFilter(doc, table, "cbfMe", "rel", Relation.MY, relFilterDisabled);
            _setupFilter(doc, table, "cbfFriend", "rel", Relation.Friend, relFilterDisabled);
            _setupFilter(doc, table, "cbfNeutral", "rel", Relation.Neutral, relFilterDisabled);
            _setupFilter(doc, table, "cbfEnemy", "rel", Relation.Enemy, relFilterDisabled);
            // filter by type
            const typeFilterDisabled = !dockProfile.typeFilter;
            _setupFilter(doc, table, "cbfColony", "type", Type.Colony, typeFilterDisabled);
            _setupFilter(doc, table, "cbfFleet", "type", Type.Fleet, typeFilterDisabled);
            _setupFilter(doc, table, "cbfRP", "type", Type.RP, typeFilterDisabled);
            _setupFilter(doc, table, "cbfWH", "type", Type.WH, typeFilterDisabled);
            // filter by timestamp
            _setupFilter(doc, table, "cbf30d", "ts", 30*24*60, false);
            _setupFilter(doc, table, "cbf24h", "ts", 24*60, false);
            _setupFilter(doc, table, "cbf6h", "ts", 6*60, false);
        }

        async function setReferencePoint() {
            let val = window.prompt("Input global coordinates as reference point", "");
            if (val === null) return; // cancel was pressed
            const match = val.trim().replace(/^\((.*)\)$/, "$1")
                .match(/^\s*([+-]?\d+)(?:\s*[,;]\s*|\s+)([+-]?\d+)(?:\s*[,;]\s*|\s+)([+-]?\d+)\s*$/);
            if (!match) return;
            const [x, y, z] = match.slice(1).map(Number);
            if (![x, y, z].every(Number.isSafeInteger)) return;
            const nextPoint = {x, y, z, name: "(custom)", fid: null, range: null, maxRange: null};
            await reloadDock(dockProfile, nextPoint);
        }


        function buildTable({data, columns}) {
            controls.innerHTML = `
                    <span class="toplineleft cfyellow" title="Reference point for distance, directions etc"><b id="reference"></b> (${escapeHtml(refPoint.x)},${escapeHtml(refPoint.y)},${escapeHtml(refPoint.z)})&nbsp;
                        <span class="icon-btn" id="awacsRefEdit" title="Set custom Reference point (enter global coordinates)">${ICON.Edit}</span>
                    </span>
                    <span id="filtersRel">
                        <button class="tg cfyellow" id="cbfMe" title="Hide my own; use CTRL to show only my own">M</button>
                        <button class="tg cfgreen" id="cbfFriend" title="Hide friends; use CTRL to show only friends">F</button>
                        <button class="tg cfgray" id="cbfNeutral" title="Hide neutrals; use CTRL to show only neutrals">N</button>
                        <button class="tg cfred" id="cbfEnemy" title="Hide enemies; use CTRL to show only enemies">E</button>
                    </span>
                    <span id="filtersType">&nbsp;&nbsp;&nbsp;
                        <button class="tg" id="cbfColony" title="Hide colonies; use CTRL to show only colonies">${ICON.Colony}</button>
                        <button class="tg" id="cbfFleet" title="Hide fleets; use CTRL to show only fleets">${ICON.Fleet}</button>
                        <button class="tg" id="cbfRP" title="Hide rally points; use CTRL to show only rally points">${ICON.RP}</button>
                        <button class="tg" id="cbfWH" title="Hide wormholes; use CTRL to show only wormholes">${ICON.WH}</button>
                    </span>
                    <span>&nbsp;&nbsp;&nbsp;
                        <button class="tg cfblack" id="cbf30d" title="Hide older than 30d">30d</button>
                        <button class="tg cfred" id="cbf24h" title="Hide older than 24h">24h</button>
                        <button class="tg cfyellow" id="cbf6h" title="Hide older than 6h">6h</button>
                    </span>
                    <span>&nbsp;&nbsp;&nbsp;
                        <button class="tg" id="exportCSV" title="Export current view to CSV file">CSV</button>
                        <button class="tg" id="resetFilters" title="Clear all filters">Reset</button>
                    </span>
            `;
            content.innerHTML = '<div id="awacsTable"></div>';
            root.getElementById("reference").textContent = refPoint.name;
            root.getElementById("awacsRefEdit").onclick = setReferencePoint;
            const table = new Tabulator(root.getElementById("awacsTable"), {
                index: "awacsRowId",
                popupContainer: dock,
                data,
                columns,
                layout: "fitColumns",
                height: "100%",
                initialSort: [{column: "name", dir: "asc"}, {column: "dist", dir: "asc"}],
            });
            setupGlobalFilters(root, table);
            root.getElementById("exportCSV").onclick = () => exportToCSV(table);
            root.getElementById("resetFilters").onclick = () => {
                table.clearFilter(true);
                controls.querySelectorAll(".tg.on").forEach(btn => btn.classList.remove("on"));
            };

            return table;
        }

        function _computeMapLink(row) {
            if (row.x == null || row.y == null || row.z == null) return null;
            const fleetLink = (refPoint && refPoint.fid) ? `&fleet=${refPoint.fid}` : '';
            return `/extras/view_universe.php?x=${row.x}&y=${row.y}&z=${row.z}${fleetLink}`;
        }

        function _computeLaunchLink(objType, obj) {
            if (!refPoint.fid) return null;
            const isControlled = obj.relation === Relation.MY || obj.player === "(CONFED)";
            const isCivilGov = obj.player === 'Civil Goverment' || obj.player === 'Ghosts of the Past';
            if (objType === Type.Colony) {
                if (obj.id && (isControlled || isCivilGov)) return `/fleet.php?tcolony=${obj.id}&fleet=${refPoint.fid}`;
                if (obj.world) return `/fleet.php?tworld=${obj.world}&fleet=${refPoint.fid}`;
                if (obj.system) return `/fleet.php?tsystem=${obj.system}&fleet=${refPoint.fid}`;
                return null;
            }
            if (objType === Type.Fleet) {
                const p = _getTargetFleetUrlParams(obj);
                return p ? `/fleet.php?fleet=${refPoint.fid}&${p}` : null;
            }
            if (objType === Type.RP || objType === Type.WH) {
                if (![obj.x, obj.y, obj.z].every(Number.isFinite)) return null;
                return `/fleet.php?x=${obj.x}&y=${obj.y}&z=${obj.z}&tpos=global&fleet=${refPoint.fid}`;
            }
            return null;
        }

        function _fillFrom(objType, icon, o, findPath) {
            const havePosition = o.x != null;
            const directions = havePosition ? absDirections(refPoint, o) : null;
            const direct_dist = havePosition ? absDistance(refPoint, o) : null;
            const pathResult = ([Type.Colony, Type.WH, Type.RP].includes(objType) && havePosition && o.system)
                ? findPath?.(o.system)
                : null;
            return {
                id: o.id,
                icon: icon,
                type: objType,
                name: o.name,
                comment: _concatStrings(o.location, o.comment, _showSubtype(objType, o), _showId(objType, o), _showSig(o)),
                navigate: _computeNavigateLink(objType, o),
                launch: _computeLaunchLink(objType, o),
                player: o.player,
                faction: o.faction,
                rel: o.relation ?? 'n',
                ships: o.ships,
                tonnage: o.tonnage,
                roster: o.roster,
                pop: o.population,
                size: o.size,
                position: havePosition ? `${o.x},${o.y},${o.z}` : null,
                x: o.x,
                y: o.y,
                z: o.z,
                system: o.system,
                world: o.world,
                colony: o.colony,
                location: o.location,
                dist: direct_dist,
                path: pathResult ? pathResult.distance : null,
                pathSteps: pathResult ? pathResult.path : null,
                horiz: havePosition ? `${directions.arrow} ${directions.clock}'` : null,
                vert: havePosition ? `${directions.v}º` : null,
                ts: o.ts,
            };
        }

        async function addAllColonies(usedSystemIds, objects) {
            const colonies = await db.colony.toArray();
            colonies.forEach(c => usedSystemIds.add(c.system));
            for (const c of colonies) {
                if (!dockProfile.rel || dockProfile.rel === c.relation) {
                    objects.push({type: Type.Colony, icon: ICON.Colony, object: c});
                }
            }
        }

        async function addAllFleets(objects) {
            await db.fleet.each(f => {
                if (!dockProfile.rel || dockProfile.rel === f.relation) {
                    objects.push({type: Type.Fleet, icon: ICON.Fleet, object: f});
                }
            });
            await db.signature.each(f => {
                if (!dockProfile.rel || dockProfile.rel === f.relation) {
                    objects.push({type: Type.Fleet, icon: ICON.Fleet, object: {...f, id: null, signature: f.id, comment: 'Subtype:scan'}});
                }
            });
            await db.outpost.each(f => {
                if (!dockProfile.rel || dockProfile.rel === f.relation) {
                    objects.push({type: Type.Fleet, icon: ICON.Fleet, object: {...f, id: null, comment: 'Subtype:outpost'}});
                }
            });
        }

        function getTimeDiffInMinutes(ts) {
            return Math.round((ts - now) / 60_000);
        }

        // Formatters
        const FMT = {
            MENU: () => `<span style="cursor:pointer;">⋮</span>`,
            FIXED2: function (cell, formatterParams, onRendered) {
                const distkm = cell.getValue();
                if (distkm == null) return null;
                const dist = formatDistance(distkm);
                if (!refPoint || refPoint.range == null) return dist;
                if (refPoint.maxRange != null && distkm > refPoint.maxRange) return dist;
                const color = distkm < 10_000 ? MY_YELLOW : distkm <= refPoint.range ? MY_GREEN : MY_RED;
                onRendered(function () {
                    cell.getElement().style.setProperty("color", color, "important");
                });
                return dist;
            },
            PATH: cell => formatDistance(cell.getValue()),
            TS: function (cell, formatterParams, onRendered) {
                const ts = cell.getValue();
                if (!ts) return null;
                const timeDiffInMinutes = getTimeDiffInMinutes(ts);
                const tsFormat = formatMinutesCompact(timeDiffInMinutes);
                const tsColor = getTimeColor(timeDiffInMinutes);
                onRendered(function () {
                    cell.getElement().style.setProperty("color", tsColor, "important");
                });
                return tsFormat;
            },
            REF_COLOR_FG: function (cell, formatterParams, onRendered) {
                const color = REL_COLOR[cell.getRow().getData().rel] ?? "white"
                onRendered(function () {
                    cell.getElement().style.setProperty("color", color, "important");
                });
                return escapeHtml(cell.getValue());
            },
            NAME: function (cell, _formatterParams, _onRendered) {
                const r = cell.getRow().getData();
                const name = escapeHtml(cell.getValue());
                if (r.launch && refPoint && refPoint.fid) {
                    const tooltip = `Launch '${refPoint.name}' toward '${r.name}'`;
                    return `${r.icon} <a href="${escapeHtml(r.launch)}" target="_self" title="${escapeHtml(tooltip)}">${name}</a>`;
                }
                if (r.navigate && r.rel === Relation.MY) {
                    const tooltip = `Open screen for '${r.name}'`;
                    return `${r.icon} <a href="${escapeHtml(r.navigate)}" target="_self" title="${escapeHtml(tooltip)}">${name}</a>`;
                }
                return `${r.icon} ${name}`;
            },
        }

        function setReferencePointTo(row) {
            if (!row || row.x == null) return null;
            const controlledFleet = row.type === Type.Fleet && (row.rel === Relation.MY || row.player === "(CONFED)");
            const nextPoint = {
                x: row.x, y: row.y, z: row.z, name: row.name ?? "???",
                fid: controlledFleet ? row.id ?? null : null, range: null, maxRange: null,
            };
            reloadDock(dockProfile, nextPoint).catch(console.error);
        }

        const CLCK = {
            MENU: function (e, cell) {
                const row = cell.getRow().getData();
                const actions = [];
                // 'Navigate' menu item
                if (row.navigate) {
                    actions.push({
                        label: `<a href="${escapeHtml(row.navigate)}" class="icon" target="_self">${ICON.Navigate} Open screen for ${escapeHtml(row.name)}</a>`,
                    });
                }
                // 'Map' menu item
                const mapLink = _computeMapLink(row);
                if (mapLink) {
                    actions.push({
                        label: `${ICON.Map} Open universe map`,
                        action: () => window.open(mapLink, "_blank", "popup,noopener"),
                    });
                }
                // 'Launch' menu item
                if (row.launch) {
                    actions.push({
                        label: `<a href="${escapeHtml(row.launch)}" class="icon" target="_self">${ICON.Launch} Launch ${escapeHtml(refPoint.name)} toward ${escapeHtml(row.name)}</a>`,
                    });
                }
                // 'Set reference point' menu item
                if (row.x != null) {
                    actions.push({
                        label: `<a class="icon">${ICON.Reference} Set ${escapeHtml(row.name)} as Reference point</a>`,
                        action: () => setReferencePointTo(row),
                    });
                }
                // 'Copy coords''
                if (row.x != null) {
                    actions.push({
                        label: `${ICON.Link} Copy coords`,
                        action: () => GM_setClipboard(String(row.position), "text"),
                    });
                }

                return actions;
            },
        }

        async function readRecords() {
            const stores = [];
            if (dockProfile.colonies) stores.push("colony");
            if (dockProfile.fleets) stores.push("fleet", "signature", "outpost");
            if (dockProfile.rps) stores.push("rp");
            if (dockProfile.colonies || dockProfile.whs) stores.push("wh", "system");

            try {
                return await db.transaction("r", stores, async tx => {
                    if (disposed) return;
                    transaction = tx;
                    const ids = new Set();
                    const objects = [];
                    if (dockProfile.colonies) await addAllColonies(ids, objects);
                    if (dockProfile.fleets) await addAllFleets(objects);
                    if (dockProfile.rps) await addAllRallyPoints(objects);
                    const wormholes = (dockProfile.whs || ids.size) ? await db.wh.toArray() : [];
                    if (dockProfile.whs) addAllWormholes(wormholes, objects);
                    const systems = (ids.size || wormholes.length) ? await loadSystems(ids, wormholes) : null;
                    return {objects, wormholes, systems};
                });
            } finally {
                transaction = null;
            }
        }

        async function loadAwacsData() {
            const records = await readRecords();
            if (disposed) return;
            const {objects, wormholes, systems} = records;
            // Header tooltips
            const HTT = {
                REL: "Player relation; (m)e,(f)riend,(n)eutral,(e)nemy",
                DIST: `Distance from ${escapeHtml(refPoint.name)}, in mkm`,
                PATH: `Shortest path, using wormholes, in mkm (only between systems, for now)`,
                DIR: `O’clock direction from ${escapeHtml(refPoint.name)}; relative vertical direction (in degrees) is in tooltip`,
            };

            const findPath = systems ? initializePathfinding(systems, wormholes, refPoint) : null;
            // Game IDs can overlap across stores or be absent on scans and outposts.
            const data = objects.map((item, index) => {
                const row = _fillFrom(item.type, item.icon, item.object, findPath);
                row.awacsRowId = index + 1;
                return row;
            });

            // define columns
            let columns = [
                {title: "Name", field: "name", headerFilter: true, minWidth: 130, maxWidth: 300, formatter: FMT.NAME},
                {title: "Detail", field: "comment", headerFilter: true, minWidth: 130, tooltip: TT.REL},
                {
                    title: "", field: "actions", minWidth: 20, width: 25, hozAlign: "center", headerSort: false,
                    formatter: FMT.MENU, clickMenu: CLCK.MENU, download: false
                },
                {title: "Player", field: "player", headerFilter: true, minWidth: 70, maxWidth: 120, formatter: FMT.REF_COLOR_FG},
                {title: "Rel", field: "rel", headerFilter: true, width: 50, headerSort: false, formatter: FMT.REF_COLOR_FG, headerTooltip: HTT.REL},
                {title: "X", field: "x", visible: false, download: true},
                {title: "Y", field: "y", visible: false, download: true},
                {title: "Z", field: "z", visible: false, download: true},
                {
                    title: "Dist", field: "dist", hozAlign: "right", width: 70, sorter: "number",
                    ...maxDistanceFilter,
                    headerTooltip: HTT.DIST, formatter: FMT.FIXED2, download: false
                },
                {
                    title: "Path", field: "path", hozAlign: "right", width: 70, sorter: "number",
                    ...maxDistanceFilter,
                    headerTooltip: HTT.PATH, formatter: FMT.PATH, tooltip: TT.PATH, download: false
                },
                {title: "Dir", field: "horiz", hozAlign: "right", headerFilter: true, width: 50, headerSort: false, headerTooltip: HTT.DIR, tooltip: TT.DIR},
                {title: "Pop", field: "pop", hozAlign: "right", ...minimumFilter, width: 60, sorter: "number"},
                {title: "Size", field: "size", hozAlign: "right", ...minimumFilter, width: 60, sorter: "number"},
                {title: "Ships", field: "ships", hozAlign: "right", ...minimumFilter, width: 65, sorter: "number", tooltip: TT.SIZE},
                {title: "Tons", field: "tonnage", hozAlign: "right", ...minimumFilter, width: 60, sorter: "number"},
                {title: "Updated", field: "ts", headerSort: false, minWidth: 70, maxWidth: 120, formatter: FMT.TS, tooltip: TT.UPDATED}
            ];
            // remove columns if not appropriate
            if (!dockProfile.colonies) columns = columns.filter(c => !["pop", "size"].includes(c.field));
            if (!dockProfile.fleets) columns = columns.filter(c => !["ships", "tonnage"].includes(c.field));
            if (!dockProfile.fleets && !dockProfile.colonies) columns = columns.filter(c => c.field !== "player");
            if (!dockProfile.colonies && !dockProfile.whs) columns = columns.filter(c => c.field !== "path");

            return {data, columns};
        }

        const request = {table: null, loadAwacsData, buildTable, resume, dispose, reload: () => reloadDock(dockProfile, refPoint)};
        return request;
    }

    function createMenu(topmenu) {
        // create menu item
        const e = document.createElement("li");
        e.id = "AWACSMenu";
        e.innerHTML = `
		<a href="#" class="hide_mobile hide_small menu_title" id="awacsMenuTitle" style="color: dodgerblue">[AWACS]</a>
        <div><ul></ul></div>`;
        const list = e.querySelector("ul");
        for (const profile of DOCK_PROFILES) {
            const item = document.createElement("li");
            const link = document.createElement("a");
            link.id = "awacs" + profile.id + "Menu";
            link.textContent = profile.icon + "\u00a0" + profile.label;
            if (profile.rel) link.style.color = REL_COLOR[profile.rel];
            link.addEventListener("click", () => {
                showDock();
                return reloadDock(profile);
            });
            item.append(link);
            list.append(item);
        }
        topmenu.append(e);
    }

    const topmenu = document.getElementById("topmenu");
    if (topmenu) createMenu(topmenu);
})();
