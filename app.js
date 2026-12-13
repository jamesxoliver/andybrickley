// Andy Brickley Statistical Database — Hockey-Reference Utility Engine

(function () {
  const state = {
    careerMode: "playing", // 'playing' | 'broadcast'
    view: "playing",
    search: "",
    competition: "ALL",
    league: "ALL",
    team: "ALL",
    minPpg: 0,
    sortKey: "startYear",
    sortDir: "asc",
    tsMode: "playing",
    cohortMode: "finalpick",
    accuracyMode: "bellcurve",
  };

  const fmtNum = (n) => (n === null || n === undefined ? "—" : n.toLocaleString());
  const fmtRate = (n, d = 3) => (n === null || n === undefined ? "—" : Number(n).toFixed(d));

  // 1. Dynamic Hockey-Reference Summary Box (updates per careerMode)
  function renderSummaryBox() {
    const titleEl = document.getElementById("summary-title");
    let k = CAREER_DATA.kpis;

    if (state.careerMode === "playing") {
      titleEl.textContent = "CAREER SUMMARY — PLAYING (1974–1996)";
      const allTotals = sumPlaying(CAREER_DATA.playingRecords);
      const minorPo = sumPlaying(CAREER_DATA.playingRecords.filter((r) => r.tier === "Minor Pro" && r.competition === "Playoffs"));
      k = [
        { label: "NHL Games", value: "385", sub: "+17 Playoff GP · 5 Teams" },
        { label: "NHL Points", value: "222", sub: "82G · 140A · 16.94% S%" },
        { label: "All-Levels PTS", value: allTotals.pts.toLocaleString(), sub: `${allTotals.gp} GP · ${(allTotals.pts / allTotals.gp).toFixed(3)} P/GP` },
        { label: "All-Time #210", value: "#3", sub: "Behind Taylor & Zetterberg" },
        { label: "Peak 82-GP Pace", value: "96.3", sub: "1991–92 BOS (27 PTS / 23 GP)" },
        { label: "Pro Playoffs", value: `${minorPo.pts}`, sub: `${minorPo.gp} GP · 2× Turner Cup` },
      ];
    } else if (state.careerMode === "broadcast") {
      titleEl.textContent = "CAREER SUMMARY — BROADCAST (1996–2026)";
      const bb = CAREER_DATA.splits.allBruinsBooth;
      const je = CAREER_DATA.partnerSplits.find((p) => p.eraGroup.includes("Jack Edwards"));
      k = [
        { label: "Booth Seasons", value: "30", sub: "1 Radio · 29 TV (NESN)" },
        { label: "Games Called", value: `${CAREER_DATA.splits.estBroadcastGames.toLocaleString()}+`, sub: `~${Math.round(CAREER_DATA.splits.estBroadcastHours).toLocaleString()} On-Air Hrs` },
        { label: "Booth PTS%", value: `.${Math.round(bb.ptsPct * 1000)}`, sub: `${bb.w}-${bb.l}-${bb.t}T-${bb.otl}OTL` },
        { label: "Edwards Era", value: `.${Math.round(je.ptsPct * 1000)}`, sub: `${je.w}-${je.l}-${je.otl} · 19 Yrs` },
        { label: "Playoff Runs", value: `${bb.playoffAppearances}`, sub: "'11 Cup · 3 Finals · 3 Pres." },
        { label: "Bruins History", value: `~${CAREER_DATA.splits.bruinsHistoryPct}%`, sub: "Played + Called Since 1924" },
      ];
    } else {
      titleEl.textContent = "CAREER SUMMARY — FULL ARCHIVE (1974–2026)";
    }

    document.getElementById("summary-grid").innerHTML = k
      .slice(0, 6)
      .map(
        (item) => `<div class="summary-item">
          <div class="sum-label">${item.label}</div>
          <div class="sum-val">${item.value}</div>
          <div class="sum-sub">${item.sub}</div>
        </div>`
      )
      .join("");
  }

  // 2. Crisp 1-Line Highlights (no paragraph walls — tailored to active careerMode)
  function renderNotes() {
    const playingItems = [
      "<strong>#1 U.S.-born “Mr. Irrelevant” in NHL history</strong> (222 PTS; 1 of only 2 American final picks ever to play in the NHL) — #3 all-time among #210 picks and #3 in the modern Entry Draft era (1979–Present).",
      "<strong>16.94% career NHL shooting percentage</strong> (82 goals on 484 shots — 1 goal every 5.9 shots, within 0.63% of Wayne Gretzky).",
      "<strong>Peaked at age 30 in Boston:</strong> 96.3-pt 82-game pace in 1991–92, +21.8% hometown Bruins lift, and 1995 IHL Playoff Scoring Champion (30 PTS in 16 GP at age 33).",
    ];
    const broadcastItems = [
      "<strong>~29.1% of Boston Bruins franchise history:</strong> played in 187 games and called ~2,000+ regional broadcasts across 30 seasons and 13+ Bruins head coaches.",
      "<strong>.627 Bruins PTS% (840–464–182)</strong> across 19 seasons alongside Jack Edwards — 15 playoff runs, 3 Stanley Cup Finals, 2011 Cup, and the NHL-record 65-win 2022–23 season.",
      "<strong>Longest-tenured TV color analyst in Bruins history</strong> (29 TV seasons) and 2018 New England Emmy Winner for <em>On Course With Andy Brickley</em>.",
    ];
    const allItems = [
      playingItems[0],
      playingItems[1],
      broadcastItems[0],
      broadcastItems[1],
    ];
    const items =
      state.careerMode === "playing"
        ? playingItems
        : state.careerMode === "broadcast"
        ? broadcastItems
        : allItems;

    document.getElementById("notes-list").innerHTML = items.map((line) => `<li>${line}</li>`).join("");
  }

  function applyCareerMode(mode) {
    state.careerMode = mode;

    // Update top tab styles
    document.querySelectorAll("#career-mode-tabs .career-tab").forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    // Show/hide scoped charts & sub-sections
    document.querySelectorAll("[data-scope]").forEach((el) => {
      const scope = el.dataset.scope;
      const show = mode === "all" || scope === mode;
      el.classList.toggle("scope-hidden", !show);
    });

    // Show/hide scoped preset links
    document.querySelectorAll("[data-preset-scope]").forEach((el) => {
      const scope = el.dataset.presetScope;
      const show = mode === "all" || scope === mode;
      el.classList.toggle("scope-hidden", !show);
    });
    const midSep = document.querySelector("[data-preset-sep='mid']");
    if (midSep) midSep.style.display = mode === "all" ? "inline" : "none";

    // Update section headings
    const chartsHeading = document.getElementById("charts-heading");
    const moreSummary = document.getElementById("more-charts-summary");
    const ledgerHeading = document.getElementById("ledger-heading");
    const timelineHeading = document.getElementById("timeline-heading");
    if (mode === "playing") {
      if (chartsHeading) chartsHeading.textContent = "Playing Career in Charts (1979–1996)";
      if (moreSummary) moreSummary.textContent = "More Playing Charts & Career Trajectories (6 additional visuals)";
      ledgerHeading.textContent = "Raw Data & Interactive Playing Stats Explorer (34 rows · Filter, Sort, SQL & CSV/JSON)";
      timelineHeading.textContent = "Playing Career Timeline (1974–1996)";
    } else {
      if (chartsHeading) chartsHeading.textContent = "Broadcast Career in Charts (1996–Present)";
      if (moreSummary) moreSummary.textContent = "More Broadcast Charts & Career Trajectories (2 additional visuals)";
      ledgerHeading.textContent = "Raw Data & Bruins Broadcast Ledger (29 seasons · Filter, Sort, SQL & CSV/JSON)";
      timelineHeading.textContent = "Broadcast Career Timeline (1996–2026)";
    }

    // Switch default table view & cumulative chart mode to match tab
    resetFilters();
    if (mode === "broadcast") {
      state.view = "bruins-record";
      state.tsMode = "broadcast";
    } else {
      state.view = "playing";
      state.tsMode = "playing";
    }

    // Sync preset link highlight
    const targetPreset = mode === "broadcast" ? "bruins-record" : "all-playing";
    document.querySelectorAll("#preset-links a.preset-tab").forEach((el) => {
      el.classList.toggle("active", el.dataset.preset === targetPreset);
    });

    // Sync cumulative trajectory toggle highlight & visibility
    const tsTabs = document.getElementById("ts-mode-tabs");
    if (tsTabs) tsTabs.style.display = mode === "all" ? "inline" : "none";
    document.querySelectorAll("#ts-mode-tabs a").forEach((el) => {
      el.classList.toggle("active", el.dataset.mode === state.tsMode);
    });

    renderSummaryBox();
    renderNotes();
    renderTimeSeries();
    renderGantt();
    renderWorkbench();
    renderReferenceTables();
  }

  // Apple Design Language Chart Palette & SF Pro Typography
  const C = {
    ink: "#1d1d1f",
    subInk: "#6e6e73",
    barDark: "#1d1d1f",
    gold: "#b87a00",
    goldFill: "#ffb81c",
    goldTint: "rgba(255, 184, 28, 0.14)",
    goldRow: "rgba(255, 184, 28, 0.10)",
    blue: "#0071e3",
    blueTint: "rgba(0, 113, 227, 0.08)",
    muted: "#86868b",
    lightBar: "#d2d2d7",
    grid: "#e8e8ed",
    axis: "#86868b",
    rowSep: "#f5f5f7",
    font: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif',
  };

  // FIGURE 0 (LEAD OWID GRAPHER): Shooting Accuracy Bell Curve & Splits
  function renderAccuracyChart() {
    const acc = CAREER_DATA.shootingAccuracy;
    if (!acc) return;
    const wrap = document.getElementById("svg-accuracy-chart");
    const titleEl = document.getElementById("accuracy-title");
    const subEl = document.getElementById("accuracy-subtitle");
    if (!wrap) return;

    if (state.accuracyMode === "bellcurve") {
      if (titleEl) titleEl.textContent = "Shooting accuracy: Andy Brickley vs. every NHL forward in history";
      if (subEl) subEl.textContent = "Career shooting percentage distribution across all 1,635 NHL forwards with ≥400 career shots on goal. Brickley's 16.94% ranks #83 all-time (94.9th percentile, +1.75σ above the 12.03% mean).";

      const w = 980, h = 345, padL = 48, padR = 32, padT = 56, padB = 46;
      const innerW = w - padL - padR, innerH = h - padT - padB;
      const minX = 4, maxX = 24;
      const xOf = (sp) => padL + ((sp - minX) / (maxX - minX)) * innerW;

      // Exact normal density curve matching empirical mean=12.03, std=2.80 scaled to 1,635 forwards (bin width = 1%)
      const pdfCount = (x) => (acc.cohortN / (acc.std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - acc.mean) / acc.std, 2));
      const maxY = 260;
      const yOf = (cnt) => padT + innerH - (cnt / maxY) * innerH;

      // Build smooth curve points from 4.0 to 24.0 in 0.2% steps
      const ptsLeft = [];
      const ptsRight = [];
      const ptsAll = [];
      for (let x = minX; x <= maxX + 0.001; x += 0.2) {
        const px = xOf(x), py = yOf(pdfCount(x));
        ptsAll.push([px, py]);
        if (x <= acc.careerSpct) ptsLeft.push([px, py]);
        if (x >= acc.careerSpct) ptsRight.push([px, py]);
      }
      // Exact split point at 16.94%
      const bx = xOf(acc.careerSpct), by = yOf(pdfCount(acc.careerSpct));
      ptsLeft.push([bx, by]);
      ptsRight.unshift([bx, by]);

      const toLine = (arr) => "M " + arr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L ");
      const baseY = (padT + innerH).toFixed(1);
      const areaLeft = toLine(ptsLeft) + ` L ${bx.toFixed(1)},${baseY} L ${xOf(minX).toFixed(1)},${baseY} Z`;
      const areaRight = toLine(ptsRight) + ` L ${xOf(maxX).toFixed(1)},${baseY} L ${bx.toFixed(1)},${baseY} Z`;
      const fullCurve = toLine(ptsAll);

      // Cumulative players below each bin for rich tooltips
      let cum = 0;
      const binHtml = acc.bins.map((b) => {
        const pctBelow = ((cum / acc.cohortN) * 100).toFixed(1);
        const topShare = (100 - parseFloat(pctBelow)).toFixed(1);
        cum += b.count;
        const x1 = xOf(b.bin), bw = xOf(b.bin + 1) - x1;
        const bh = (b.count / maxY) * innerH;
        const isGoldBin = b.bin >= 17;
        return `
          <rect class="chart-item" x="${(x1 + 1).toFixed(1)}" y="${(padT + innerH - bh).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${bh.toFixed(1)}" rx="3"
            fill="${isGoldBin ? "rgba(255, 184, 28, 0.28)" : "rgba(0, 113, 227, 0.11)"}"
            data-cx="${(x1 + bw / 2).toFixed(1)}"
            data-tip-title="${b.bin}.0% – ${b.bin}.9% Shooting Accuracy"
            data-tip-body="${b.count} NHL forwards (≥400 SOG) · Top ${topShare}% of all-time forwards" />
          <rect x="${x1.toFixed(1)}" y="${padT}" width="${bw.toFixed(1)}" height="${innerH}" fill="transparent" style="cursor:pointer"
            data-cx="${(x1 + bw / 2).toFixed(1)}"
            data-tip-title="${b.bin}.0% – ${b.bin}.9% Shooting Accuracy"
            data-tip-body="${b.count} NHL forwards (≥400 SOG) · Top ${topShare}% of all-time forwards" />`;
      }).join("");

      const refs = [
        { name: "NHL Median", val: 11.95, yLabel: padT + 14, dx: -6, anchor: "end", color: "#64748b", sub: "11.95%" },
        { name: "Ovechkin", val: 12.90, yLabel: padT + 36, dx: 6, anchor: "start", color: "#475569", sub: "12.9%" },
        { name: "Crosby", val: 14.60, yLabel: padT + 14, dx: 6, anchor: "start", color: "#475569", sub: "14.6%" },
        { name: "Brett Hull", val: 15.20, yLabel: padT + 56, dx: -6, anchor: "end", color: "#475569", sub: "15.2%" },
        { name: "Gretzky", val: 17.57, yLabel: padT + 58, dx: 7, anchor: "start", color: "#1d3d63", sub: "17.57%" },
      ];

      wrap.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}">
          <defs>
            <linearGradient id="owidBlueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2b6cb0" stop-opacity="0.22" />
              <stop offset="100%" stop-color="#2b6cb0" stop-opacity="0.03" />
            </linearGradient>
            <linearGradient id="owidGoldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ffb81c" stop-opacity="0.58" />
              <stop offset="100%" stop-color="#ffb81c" stop-opacity="0.16" />
            </linearGradient>
          </defs>

          <!-- Horizontal gridlines -->
          ${[0, 50, 100, 150, 200, 250].map((v) => {
            const gy = yOf(v);
            return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="${v === 0 ? "#94a3b8" : "#eaecef"}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${padL - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" fill="#64748b" font-family="${C.font}" font-size="10">${v}</text>`;
          }).join("")}
          <text x="${padL}" y="${padT - 34}" fill="#64748b" font-family="${C.font}" font-size="10" font-weight="600">NUMBER OF NHL FORWARDS (≥400 SHOTS)</text>

          <!-- Real 1% histogram bars underneath -->
          ${binHtml}

          <!-- Smooth bell curve shaded areas -->
          <path d="${areaLeft}" fill="url(#owidBlueGrad)" pointer-events="none" />
          <path d="${areaRight}" fill="url(#owidGoldGrad)" pointer-events="none" />
          <path d="${fullCurve}" fill="none" stroke="#1d1d1f" stroke-width="2.5" stroke-linejoin="round" pointer-events="none" />
          <line class="crosshair-line" x1="${bx.toFixed(1)}" y1="${padT}" x2="${bx.toFixed(1)}" y2="${baseY}" stroke="#0071e3" stroke-width="1.4" stroke-dasharray="3,3" />

          <!-- Benchmark vertical reference lines -->
          ${refs.map((r) => {
            const rx = xOf(r.val), ry = yOf(pdfCount(r.val));
            return `
              <line x1="${rx.toFixed(1)}" y1="${r.yLabel - 10}" x2="${rx.toFixed(1)}" y2="${baseY}" stroke="${r.color}" stroke-width="1" stroke-dasharray="3,3" opacity="0.65" pointer-events="none" />
              <circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="3.5" fill="${r.color}" stroke="#ffffff" stroke-width="1.3"
                data-tip-title="${r.name} (${r.sub})" data-tip-body="Career NHL shooting percentage benchmark" />
              <text x="${(rx + r.dx).toFixed(1)}" y="${r.yLabel}" text-anchor="${r.anchor}" fill="${r.color}" font-family="${C.font}" font-size="10.5" font-weight="600" pointer-events="none">${r.name} ${r.sub}</text>`;
          }).join("")}

          <!-- ANDY BRICKLEY HIGHLIGHT CALLOUT -->
          <line x1="${bx.toFixed(1)}" y1="${padT - 18}" x2="${bx.toFixed(1)}" y2="${baseY}" stroke="#b57a00" stroke-width="2.2" pointer-events="none" />
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6.5" fill="#ffb81c" stroke="#111317" stroke-width="1.8"
            data-tip-title="Andy Brickley · 16.94% (94.9th Percentile)"
            data-tip-body="82 goals on 484 career NHL shots · #83 of 1,635 NHL forwards (Top 5.1%, +1.75σ)" />
          <text x="${(bx + 8).toFixed(1)}" y="${padT - 20}" fill="#111317" font-family="${C.font}" font-size="12.5" font-weight="700">Andy Brickley · 16.94%</text>
          <text x="${(bx + 8).toFixed(1)}" y="${padT - 5}" fill="#9a6700" font-family="${C.font}" font-size="10.5" font-weight="700">94.9th %ile · Top 5.1% (#83 of 1,635)</text>

          <!-- X-axis ticks -->
          ${[4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24].map((v) => {
            const gx = xOf(v);
            return `<line x1="${gx.toFixed(1)}" y1="${baseY}" x2="${gx.toFixed(1)}" y2="${(Number(baseY) + 5).toFixed(1)}" stroke="#94a3b8" />
                    <text x="${gx.toFixed(1)}" y="${h - 22}" text-anchor="middle" fill="#475569" font-family="${C.font}" font-size="10.5" font-weight="${v === 12 || v === 16 ? "600" : "400"}">${v}%</text>`;
          }).join("")}
          <text x="${padL + innerW / 2}" y="${h - 5}" text-anchor="middle" fill="#64748b" font-family="${C.font}" font-size="10.5" font-weight="600">CAREER NHL SHOOTING PERCENTAGE (GOALS ÷ SHOTS ON GOAL)</text>
        </svg>`;
      return;
    }

    if (state.accuracyMode === "seasons") {
      if (titleEl) titleEl.textContent = "Season-by-season NHL shooting accuracy (1982–1993)";
      if (subEl) subEl.textContent = "Three 20%+ seasons highlighted in Bruins Gold—peaking at an astonishing 35.71% (10 goals on 28 shots) with Boston in 1991–92.";

      const rows = acc.bySeason;
      const w = 980, h = 300, padL = 48, padR = 24, padT = 32, padB = 46;
      const innerW = w - padL - padR, innerH = h - padT - padB, maxV = 40, colW = innerW / rows.length;
      const yOf = (v) => padT + innerH - (v / maxV) * innerH;
      const medY = yOf(acc.median);

      wrap.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}">
          ${[0, 10, 20, 30, 40].map((v) => `<line x1="${padL}" y1="${yOf(v)}" x2="${w - padR}" y2="${yOf(v)}" stroke="${v === 0 ? "#94a3b8" : "#eaecef"}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
            <text x="${padL - 8}" y="${yOf(v) + 3.5}" text-anchor="end" fill="#64748b" font-family="${C.font}" font-size="10">${v}%</text>`).join("")}
          <line x1="${padL}" y1="${medY}" x2="${w - padR}" y2="${medY}" stroke="#64748b" stroke-width="1.3" stroke-dasharray="5,4" />
          <text x="${w - padR - 4}" y="${medY - 6}" text-anchor="end" fill="#64748b" font-family="${C.font}" font-size="10" font-weight="600">All-Time NHL Forward Median (11.95%)</text>
          ${rows.map((r, i) => {
            const cx = padL + i * colW + colW / 2;
            const bh = (r.sPct / maxV) * innerH, by = padT + innerH - bh;
            const isElite = r.sPct >= 20;
            const fill = isElite ? "#ffb81c" : r.sPct >= 14 ? "#1d3d63" : "#94a3b8";
            return `
              <rect x="${(cx - 22).toFixed(1)}" y="${by.toFixed(1)}" width="44" height="${Math.max(bh, 2).toFixed(1)}" rx="3" fill="${fill}"
                data-tip-title="${r.season} ${r.team} · ${r.sPct.toFixed(2)}% S%"
                data-tip-body="${r.g} goals on ${r.shots} shots across ${r.gp} NHL games" />
              <text x="${cx.toFixed(1)}" y="${(by - 7).toFixed(1)}" text-anchor="middle" fill="${isElite ? "#111317" : "#475569"}" font-family="${C.font}" font-size="11" font-weight="${isElite ? "700" : "600"}">${r.sPct.toFixed(1)}%</text>
              <text x="${cx.toFixed(1)}" y="${h - 24}" text-anchor="middle" fill="#121212" font-family="${C.font}" font-size="10.5" font-weight="600">${r.season}</text>
              <text x="${cx.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="${r.team === "BOS" ? "#9a6700" : "#64748b"}" font-family="${C.font}" font-size="9.5" font-weight="${r.team === "BOS" ? "700" : "500"}">${r.team} (${r.g}G/${r.shots}S)</text>`;
          }).join("")}
        </svg>`;
      return;
    }

    // Mode 3: By Franchise & Home vs. Road + Hat Tricks
    if (titleEl) titleEl.textContent = "Accuracy by NHL franchise & Home vs. Road splits";
    if (subEl) subEl.textContent = "Brickley was even sharper away from home (17.98% Road S% vs. 16.02% Home S%) and shot above 16% for Pittsburgh, Boston, and New Jersey.";

    const bars = [
      { label: "Pittsburgh Penguins", sub: "25G / 133 SOG (95 GP)", val: 18.80, fill: "#1d3d63" },
      { label: "NHL Road Games", sub: "41G / 228 SOG (194 GP · 121 PTS)", val: 17.98, fill: "#ffb81c" },
      { label: "Boston Bruins", sub: "37G / 223 SOG (177 GP)", val: 16.59, fill: "#ffb81c" },
      { label: "New Jersey Devils", sub: "19G / 116 SOG (96 GP)", val: 16.38, fill: "#3b6ea5" },
      { label: "NHL Home Games", sub: "41G / 256 SOG (191 GP · 101 PTS)", val: 16.02, fill: "#3b6ea5" },
      { label: "All-Time NHL Forward Median", sub: "1,635 forwards (≥400 SOG)", val: 11.95, fill: "#cbd5e1" },
    ];
    const w = 980, rowH = 40, padL = 220, padR = 120, padT = 18, padB = 34;
    const h = padT + bars.length * rowH + padB, innerW = w - padL - padR, maxV = 21;

    wrap.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 5, 10, 15, 20].map((v) => {
          const gx = padL + (v / maxV) * innerW;
          return `<line x1="${gx.toFixed(1)}" y1="${padT}" x2="${gx.toFixed(1)}" y2="${h - padB}" stroke="${v === 0 ? "#94a3b8" : "#eaecef"}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                  <text x="${gx.toFixed(1)}" y="${h - 12}" text-anchor="middle" fill="#64748b" font-family="${C.font}" font-size="10">${v}%</text>`;
        }).join("")}
        ${bars.map((b, i) => {
          const y = padT + i * rowH, bw = (b.val / maxV) * innerW;
          return `
            <text x="${padL - 12}" y="${y + 16}" text-anchor="end" fill="#121212" font-family="${C.font}" font-size="11.5" font-weight="600">${b.label}</text>
            <text x="${padL - 12}" y="${y + 30}" text-anchor="end" fill="#64748b" font-family="${C.font}" font-size="9.5">${b.sub}</text>
            <rect x="${padL}" y="${y + 9}" width="${bw.toFixed(1)}" height="20" rx="3" fill="${b.fill}"
              data-tip-title="${b.label} · ${b.val.toFixed(2)}% S%"
              data-tip-body="${b.sub}" />
            <text x="${(padL + bw + 9).toFixed(1)}" y="${y + 23}" fill="#121212" font-family="${C.font}" font-size="12" font-weight="700">${b.val.toFixed(2)}%</text>`;
        }).join("")}
      </svg>`;
  }

  // Global Live Apple/Stripe Floating Tooltip & Hover-Focus Engine (Desktop Hover + Mobile Tap)
  function bindOwidTooltips() {
    const tip = document.getElementById("owid-tooltip");
    if (!tip) return;

    function hydrateSvgTitles(root) {
      (root || document).querySelectorAll(".svg-wrap svg title").forEach((titleNode) => {
        const parent = titleNode.parentNode;
        if (!parent || !parent.classList) return;
        const raw = titleNode.textContent || "";
        const parts = raw.split(":");
        if (parts.length > 1) {
          parent.dataset.tipTitle = parts[0].trim();
          parent.dataset.tipBody = parts.slice(1).join(":").trim();
        } else {
          parent.dataset.tipBody = raw.trim();
        }
        parent.classList.add("chart-item");
        titleNode.remove();
      });
    }
    hydrateSvgTitles(document);
    // Re-hydrate whenever tabs re-render SVG charts
    const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) hydrateSvgTitles(n); })));
    document.querySelectorAll(".svg-wrap").forEach((w) => mo.observe(w, { childList: true, subtree: true }));

    let activeSvg = null;
    let activeNode = null;

    function clearFocus() {
      if (activeSvg) {
        activeSvg.classList.remove("is-hovering");
        const ch = activeSvg.querySelector(".crosshair-line");
        if (ch) ch.classList.remove("visible");
      }
      if (activeNode) activeNode.classList.remove("is-active");
      activeSvg = null;
      activeNode = null;
    }

    function getTipData(el) {
      let node = el;
      while (node && node.tagName && node.tagName.toLowerCase() !== "svg") {
        if (node.dataset && (node.dataset.tipTitle || node.dataset.tipBody)) {
          return { node, svg: node.closest("svg"), title: node.dataset.tipTitle || "", body: node.dataset.tipBody || "" };
        }
        const titleNode = node.querySelector && node.querySelector(":scope > title");
        if (titleNode && titleNode.textContent) {
          const raw = titleNode.textContent;
          node.dataset.tipBody = raw;
          titleNode.remove();
          const parts = raw.split(":");
          if (parts.length > 1) {
            node.dataset.tipTitle = parts[0].trim();
            node.dataset.tipBody = parts.slice(1).join(":").trim();
          }
          if (!node.classList.contains("chart-item")) node.classList.add("chart-item");
          return { node, svg: node.closest("svg"), title: node.dataset.tipTitle || "", body: node.dataset.tipBody || "" };
        }
        node = node.parentNode;
      }
      return null;
    }

    function applyFocus(data) {
      if (activeNode && activeNode !== data.node) activeNode.classList.remove("is-active");
      if (activeSvg && activeSvg !== data.svg) {
        activeSvg.classList.remove("is-hovering");
        const oldCh = activeSvg.querySelector(".crosshair-line");
        if (oldCh) oldCh.classList.remove("visible");
      }
      activeSvg = data.svg;
      activeNode = data.node;
      if (activeSvg) {
        activeSvg.classList.add("is-hovering");
        if (activeNode && activeNode.classList.contains("chart-item")) {
          activeNode.classList.add("is-active");
        }
        const ch = activeSvg.querySelector(".crosshair-line");
        if (ch && data.node && data.node.dataset && data.node.dataset.cx) {
          ch.setAttribute("x1", data.node.dataset.cx);
          ch.setAttribute("x2", data.node.dataset.cx);
          ch.classList.add("visible");
        }
      }
    }

    function positionTip(clientX, clientY) {
      const pad = 14;
      const rect = tip.getBoundingClientRect();
      let left = clientX + pad;
      let top = clientY - rect.height - 12;
      if (left + rect.width > window.innerWidth - 10) left = clientX - rect.width - pad;
      if (left < 10) left = 10;
      if (top < 10) top = clientY + 18;
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    }

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const data = getTipData(e.target);
      if (!data) {
        tip.classList.remove("visible");
        clearFocus();
        return;
      }
      applyFocus(data);
      tip.innerHTML = `${data.title ? `<div class="owid-tip-title">${data.title}</div>` : ""}<div class="owid-tip-body">${data.body}</div>`;
      tip.classList.add("visible");
      positionTip(e.clientX, e.clientY);
    });

    document.addEventListener("click", (e) => {
      const data = getTipData(e.target);
      if (!data) {
        tip.classList.remove("visible");
        clearFocus();
        return;
      }
      applyFocus(data);
      tip.innerHTML = `${data.title ? `<div class="owid-tip-title">${data.title}</div>` : ""}<div class="owid-tip-body">${data.body}</div>`;
      tip.classList.add("visible");
      positionTip(e.clientX, e.clientY);
    });
  }

  // FIGURE 1: All-Time Final Pick / All-Time #210 / 1980s #210 Cohort
  function renderCohortChart() {
    const titleEl = document.getElementById("cohort-fig-title");
    const noteEl = document.getElementById("cohort-fig-note");

    if (state.cohortMode === "alltime") {
      titleEl.textContent = "All-Time NHL #210 Draft Picks — Career Points";
      noteEl.textContent =
        "Across 50+ NHL Drafts, over 80% of 210th overall picks never played an NHL game. Andy Brickley ranks #3 all-time in points behind only Dave Taylor and Henrik Zetterberg—and is the only top-3 #210 pick who was the final pick of his draft.";

      const data = CAREER_DATA.draft210AllTime;
      const w = 560, rowH = 26, padL = 166, padR = 92, padT = 14, padB = 26;
      const h = padT + data.length * rowH + padB;
      const innerW = w - padL - padR;
      const maxPts = 1100;

      document.getElementById("svg-cohort-chart").innerHTML = `
        <svg viewBox="0 0 ${w} ${h}">
          ${[0, 250, 500, 750, 1000]
            .map((v) => {
              const gx = padL + (v / maxPts) * innerW;
              return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                      <text x="${gx}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v}</text>`;
            })
            .join("")}
          ${data
            .map((d, i) => {
              const y = padT + i * rowH;
              const bw = Math.max((d.nhlPts / maxPts) * innerW, 4);
              const isBrick = d.player === "Andy Brickley";
              const isBeers = d.player === "Bob Beers";
              const fill = isBrick ? C.goldFill : isBeers ? C.blue : C.barDark;
              const weight = isBrick ? "700" : "500";
              return `
                ${isBrick ? `<rect x="4" y="${y + 1}" width="${w - 8}" height="${rowH - 2}" rx="4" fill="${C.goldRow}" />` : ""}
                <text x="${padL - 10}" y="${y + 16.5}" text-anchor="end" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="${weight}">#${d.rank} ${d.player} ('${String(d.year).slice(2)})</text>
                <rect x="${padL}" y="${y + 6}" width="${bw}" height="14" rx="3" fill="${fill}">
                  <title>#${d.rank} ${d.player} (${d.year} ${d.team}): ${d.nhlPts} PTS in ${d.nhlGp} GP</title>
                </rect>
                <text x="${padL + bw + 7}" y="${y + 16.5}" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="10" font-weight="${isBrick ? "700" : "600"}">${d.nhlPts.toLocaleString()} PTS</text>`;
            })
            .join("")}
        </svg>`;
      return;
    }

    if (state.cohortMode === "finalpick") {
      titleEl.textContent = "All-Time NHL Final Draft Picks (“Mr. Irrelevant”) — Career Points";
      noteEl.textContent =
        "Only 4 final-overall picks since 1963 have ever reached 200 NHL points. Andy Brickley is #1 all-time among U.S.-born final picks (1 of only 2 Americans to make the NHL) and #3 in the modern Entry Draft era (1979–Present).";

      const data = CAREER_DATA.finalPickAllTime;
      const w = 560, rowH = 32, padL = 186, padR = 98, padT = 14, padB = 26;
      const h = padT + data.length * rowH + padB, innerW = w - padL - padR, maxPts = 560;

      document.getElementById("svg-cohort-chart").innerHTML = `
        <svg viewBox="0 0 ${w} ${h}">
          ${[0, 150, 300, 450, 550]
            .map((v) => {
              const gx = padL + (v / maxPts) * innerW;
              return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                      <text x="${gx}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v}</text>`;
            })
            .join("")}
          ${data
            .map((d, i) => {
              const y = padT + i * rowH, bw = Math.max((d.nhlPts / maxPts) * innerW, 5);
              const isBrick = d.player === "Andy Brickley";
              const fill = isBrick ? C.goldFill : C.barDark;
              return `
                ${isBrick ? `<rect x="4" y="${y + 2}" width="${w - 8}" height="${rowH - 4}" rx="4" fill="${C.goldRow}" />` : ""}
                <text x="${padL - 10}" y="${y + 19.5}" text-anchor="end" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="${isBrick ? "700" : "500"}">#${d.rank} ${d.player} ('${String(d.year).slice(2)} #${d.pick})</text>
                <rect x="${padL}" y="${y + 8}" width="${bw}" height="16" rx="3" fill="${fill}">
                  <title>#${d.rank} ${d.player} (${d.year} #${d.pick} ${d.team}): ${d.nhlPts} PTS in ${d.nhlGp} GP</title>
                </rect>
                <text x="${padL + bw + 7}" y="${y + 19.5}" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="10" font-weight="${isBrick ? "700" : "600"}">${d.nhlPts} PTS (${d.nhlGp} GP)</text>`;
            })
            .join("")}
        </svg>`;
      return;
    }

    titleEl.textContent = "1980s Pick #210 Peer Cohort — Career NHL Games";
    noteEl.textContent =
      "8 of 10 players drafted 210th overall in the 1980s played 0 NHL games. The only two who reached the NHL—Andy Brickley (385 GP, 59.9% share) and Bob Beers (258 GP)—both became Bruins broadcasters.";

    const data = [...CAREER_DATA.draft210Cohort].sort((a, b) => b.nhlGp - a.nhlGp || a.year - b.year);
    const w = 560, rowH = 22, padL = 156, padR = 98, padT = 10, padB = 24;
    const h = padT + data.length * rowH + padB;
    const innerW = w - padL - padR;

    document.getElementById("svg-cohort-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 100, 200, 300, 400]
          .map((v) => {
            const gx = padL + (v / 400) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${gx}" y="${h - 7}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v} GP</text>`;
          })
          .join("")}
        ${data
          .map((d, i) => {
            const y = padT + i * rowH;
            const bw = d.nhlGp > 0 ? Math.max((d.nhlGp / 400) * innerW, 4) : 3;
            const isBrick = d.player === "Andy Brickley";
            const isBeers = d.player === "Bob Beers";
            const fill = isBrick ? C.goldFill : isBeers ? C.blue : C.lightBar;
            const weight = isBrick || isBeers ? "700" : "400";
            return `
              ${isBrick ? `<rect x="4" y="${y + 1}" width="${w - 8}" height="${rowH - 2}" rx="4" fill="${C.goldRow}" />` : ""}
              <text x="${padL - 10}" y="${y + 14.5}" text-anchor="end" fill="${isBrick || isBeers ? C.ink : C.muted}" font-family="${C.font}" font-size="10.5" font-weight="${weight}">${d.year} ${d.player}</text>
              <rect class="chart-item" x="${padL}" y="${y + 5}" width="${bw}" height="12" rx="4" fill="${fill}" data-tip-title="${d.year} #210 · ${d.player}" data-tip-body="${d.nhlGp} NHL GP (${d.team}) · ${d.note || "1980s #210 draft cohort"}" />
              <text x="${padL + bw + 7}" y="${y + 14.5}" fill="${isBrick || isBeers ? C.ink : C.muted}" font-family="${C.font}" font-size="10" font-weight="${weight}">${d.nhlGp} GP${isBrick ? " (NESN)" : isBeers ? " (98.5)" : ""}</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 2: 82-Game Pace vs Actual NHL Points
  function renderPaceChart() {
    const rows = CAREER_DATA.playingRecords.filter((r) => r.league === "NHL" && r.competition === "Regular Season" && r.pace82 !== null);
    const w = 540, h = 236, padL = 36, padR = 14, padT = 28, padB = 38;
    const innerW = w - padL - padR, innerH = h - padT - padB, maxV = 105, colW = innerW / rows.length;

    document.getElementById("svg-pace-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 25, 50, 75, 100]
          .map((g) => {
            const gy = padT + innerH - (g / maxV) * innerH;
            return `<line x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" stroke="${g === 0 ? C.axis : C.grid}" stroke-dasharray="${g === 0 ? "none" : "2,3"}" />
                    <text x="${padL - 7}" y="${gy + 3.5}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${g}</text>`;
          })
          .join("")}
        ${rows
          .map((r, i) => {
            const cx = padL + i * colW + colW / 2;
            const actH = (r.pts / maxV) * innerH, actY = padT + innerH - actH;
            const paceY = padT + innerH - (r.pace82 / maxV) * innerH;
            const isBos = r.teamShort === "BOS";
            return `
              <line x1="${cx}" y1="${paceY}" x2="${cx}" y2="${actY}" stroke="${isBos ? C.gold : C.muted}" stroke-width="1.6" stroke-dasharray="2,2" />
              <rect x="${cx - 11}" y="${actY}" width="22" height="${actH}" rx="3" fill="${isBos ? C.barDark : C.blue}">
                <title>${r.season} ${r.team} (${r.gp} GP): ${r.pts} PTS → ${r.pace82} PTS/82 pace</title>
              </rect>
              <circle cx="${cx}" cy="${paceY}" r="4.5" fill="${C.goldFill}" stroke="#ffffff" stroke-width="1.5" />
              <circle cx="${cx}" cy="${paceY}" r="4.5" fill="none" stroke="${C.gold}" stroke-width="1" />
              ${r.pace82 >= 70 ? `<text x="${cx}" y="${paceY - 8}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="10" font-weight="700">${Math.round(r.pace82)}</text>` : ""}
              <text x="${cx}" y="${h - 21}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9">${r.season.slice(2, 4)}–${r.season.slice(5, 7)}</text>
              <text x="${cx}" y="${h - 8}" text-anchor="middle" fill="${isBos ? C.gold : C.muted}" font-family="${C.font}" font-size="9" font-weight="${isBos ? "700" : "500"}">${r.teamShort}</text>`;
          })
          .join("")}
        <rect x="${w - 226}" y="6" width="10" height="10" rx="2" fill="${C.barDark}" />
        <text x="${w - 212}" y="14.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">BOS Actual</text>
        <rect x="${w - 150}" y="6" width="10" height="10" rx="2" fill="${C.blue}" />
        <text x="${w - 136}" y="14.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">Other NHL</text>
        <circle cx="${w - 72}" cy="11" r="4" fill="${C.goldFill}" stroke="${C.gold}" stroke-width="1" />
        <text x="${w - 64}" y="14.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">82-GP Pace</text>
      </svg>`;
  }

  // FIGURE 3: Aging Curve
  function renderAgingChart() {
    const data = CAREER_DATA.agingSeries;
    const w = 540, h = 224, padL = 36, padR = 20, padT = 26, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB, maxV = 1.65;
    const xOf = (age) => padL + ((age - 18) / 16) * innerW;
    const yOf = (val) => padT + innerH - (val / maxV) * innerH;

    const benchPath = "M " + data.map((d) => `${xOf(d.age).toFixed(1)},${yOf(d.nhlBenchmark).toFixed(1)}`).join(" L ");
    const allPts = data.filter((d) => d.allPpg !== null);
    const allPath = "M " + allPts.map((d) => `${xOf(d.age).toFixed(1)},${yOf(d.allPpg).toFixed(1)}`).join(" L ");
    const nhlPts = data.filter((d) => d.nhlPpg !== null);
    const nhlPath = "M " + nhlPts.map((d) => `${xOf(d.age).toFixed(1)},${yOf(d.nhlPpg).toFixed(1)}`).join(" L ");

    document.getElementById("svg-aging-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 0.5, 1.0, 1.5]
          .map((g) => `<line x1="${padL}" y1="${yOf(g)}" x2="${w - padR}" y2="${yOf(g)}" stroke="${g === 0 ? C.axis : C.grid}" stroke-dasharray="${g === 0 ? "none" : "2,3"}" />
                       <text x="${padL - 7}" y="${yOf(g) + 3.5}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${g.toFixed(1)}</text>`)
          .join("")}
        <path d="${benchPath}" fill="none" stroke="${C.muted}" stroke-width="1.5" stroke-dasharray="4,3" />
        <path d="${allPath}" fill="none" stroke="${C.blue}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" opacity="0.7" />
        <path d="${nhlPath}" fill="none" stroke="${C.barDark}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
        ${nhlPts
          .map((d) => `<circle cx="${xOf(d.age).toFixed(1)}" cy="${yOf(d.nhlPpg).toFixed(1)}" r="${d.age === 30 ? 5.2 : 3.4}" fill="${d.age === 30 ? C.goldFill : C.barDark}" stroke="#ffffff" stroke-width="1.4"><title>Age ${d.age}: ${d.nhlPpg.toFixed(3)} NHL P/GP</title></circle>`)
          .join("")}
        <text x="${xOf(30)}" y="${yOf(1.174) - 10}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="10" font-weight="700">Age 30 Peak: 1.174</text>
        ${[18, 20, 22, 24, 26, 28, 30, 32, 34].map((age) => `<text x="${xOf(age)}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${age}</text>`).join("")}
        <line x1="${w - 240}" y1="10" x2="${w - 224}" y2="10" stroke="${C.barDark}" stroke-width="2.4" stroke-linecap="round" />
        <text x="${w - 219}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">NHL P/GP</text>
        <line x1="${w - 160}" y1="10" x2="${w - 144}" y2="10" stroke="${C.blue}" stroke-width="2" stroke-linecap="round" />
        <text x="${w - 139}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">All Levels</text>
        <line x1="${w - 84}" y1="10" x2="${w - 68}" y2="10" stroke="${C.muted}" stroke-width="1.6" stroke-dasharray="3,2" />
        <text x="${w - 63}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">Avg Winger</text>
      </svg>`;
  }

  // FIGURE 4: Conditional Splits
  function renderSplitsChart() {
    const s = CAREER_DATA.splits;
    const bars = [
      { label: "Other NHL", sub: "208 GP", val: s.nonBosPpg, color: C.blue },
      { label: "Boston (BOS)", sub: "177 GP", val: s.bosPpg, color: C.barDark },
      { label: "Minor Reg.", sub: "380 GP", val: s.minorRegPpg, color: C.blue },
      { label: "Minor Playoffs", sub: "51 GP", val: s.minorPoPpg, color: C.goldFill },
    ];
    const w = 540, h = 224, padL = 36, padR = 16, padB = 38, padT = 28, maxVal = 1.5;
    const innerH = h - padB - padT;
    const positions = [96, 186, 344, 434];

    document.getElementById("svg-splits-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 0.5, 1.0, 1.5]
          .map((g) => {
            const gy = padT + innerH - (g / maxVal) * innerH;
            return `<line x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" stroke="${g === 0 ? C.axis : C.grid}" stroke-dasharray="${g === 0 ? "none" : "2,3"}" />
                    <text x="${padL - 7}" y="${gy + 3.5}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${g.toFixed(1)}</text>`;
          })
          .join("")}
        <line x1="265" y1="${padT}" x2="265" y2="${h - padB}" stroke="${C.grid}" stroke-dasharray="4,3" />
        <text x="141" y="16" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="10" font-weight="700" letter-spacing="0.03em">NHL HOMETOWN (+${s.hometownLiftPct}%)</text>
        <text x="389" y="16" text-anchor="middle" fill="${C.gold}" font-family="${C.font}" font-size="10" font-weight="700" letter-spacing="0.03em">POSTSEASON LIFT (+${s.clutchLiftPct}%)</text>
        ${bars
          .map((b, i) => {
            const x = positions[i], barH = (b.val / maxVal) * (innerH - 8), y = h - padB - barH;
            return `<rect class="chart-item" x="${x - 26}" y="${y}" width="52" height="${barH}" rx="6" fill="${b.color}" data-tip-title="${b.label} (${b.sub})" data-tip-body="${b.val.toFixed(3)} points per game" />
                    <text x="${x}" y="${y - 6}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="11" font-weight="700">${b.val.toFixed(3)}</text>
                    <text x="${x}" y="${h - 20}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="10" font-weight="600">${b.label}</text>
                    <text x="${x}" y="${h - 7}" text-anchor="middle" fill="${C.muted}" font-family="${C.font}" font-size="9">${b.sub}</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 5: Era-Adjusted NHL Points
  function renderEraChart() {
    const rows = CAREER_DATA.playingRecords.filter((r) => r.league === "NHL" && r.competition === "Regular Season" && r.pts > 0);
    const w = 540, h = 218, padL = 34, padR = 14, padT = 26, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB, maxV = 44, colW = innerW / rows.length;

    document.getElementById("svg-era-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 10, 20, 30, 40]
          .map((g) => {
            const gy = padT + innerH - (g / maxV) * innerH;
            return `<line x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" stroke="${g === 0 ? C.axis : C.grid}" stroke-dasharray="${g === 0 ? "none" : "2,3"}" />
                    <text x="${padL - 7}" y="${gy + 3.5}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${g}</text>`;
          })
          .join("")}
        ${rows
          .map((r, i) => {
            const x0 = padL + i * colW + colW * 0.14, bw = colW * 0.34;
            const hAct = (r.pts / maxV) * innerH, hAdj = (r.eraAdjPts / maxV) * innerH;
            return `<rect x="${x0}" y="${padT + innerH - hAct}" width="${bw}" height="${hAct}" rx="2.5" fill="${C.barDark}"><title>${r.season}: ${r.pts} Actual PTS</title></rect>
                    <rect x="${x0 + bw + 2}" y="${padT + innerH - hAdj}" width="${bw}" height="${hAdj}" rx="2.5" fill="${C.goldFill}"><title>${r.season}: ${r.eraAdjPts} Era-Adj PTS</title></rect>
                    <text x="${x0 + bw}" y="${h - 10}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9">${r.season.slice(2, 4)}–${r.season.slice(5, 7)}</text>`;
          })
          .join("")}
        <rect x="${w - 238}" y="6" width="10" height="10" rx="2" fill="${C.barDark}" />
        <text x="${w - 224}" y="14.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">Actual (222)</text>
        <rect x="${w - 150}" y="6" width="10" height="10" rx="2" fill="${C.goldFill}" />
        <text x="${w - 136}" y="14.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">2024–25 Era-Adj (179.9)</text>
      </svg>`;
  }

  // FIGURE 6: Bruins Record by Broadcast Partner
  function renderPartnerChart() {
    const data = CAREER_DATA.partnerSplits;
    const w = 540, h = 218, padL = 184, padR = 64, padT = 14, padB = 26;
    const innerW = w - padL - padR, rowH = 44;

    document.getElementById("svg-partner-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 0.25, 0.5, 0.75]
          .map((v) => {
            const gx = padL + (v / 0.75) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : v === 0.5 ? C.muted : C.grid}" stroke-dasharray="${v === 0 ? "none" : v === 0.5 ? "4,3" : "2,3"}" />
                    <text x="${gx}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v === 0 ? ".000" : "." + String(Math.round(v * 1000))}</text>`;
          })
          .join("")}
        ${data
          .map((d, i) => {
            const y = padT + i * rowH, bw = (d.ptsPct / 0.75) * innerW;
            const isJE = d.eraGroup.includes("Jack Edwards");
            const rec = d.t > 0 ? `${d.w}-${d.l}-${d.t}T` : `${d.w}-${d.l}-${d.otl}`;
            return `${isJE ? `<rect x="4" y="${y + 2}" width="${w - 8}" height="${rowH - 4}" rx="4" fill="${C.goldRow}" />` : ""}
                    <text x="${padL - 10}" y="${y + 17}" text-anchor="end" fill="${isJE ? C.ink : C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="${isJE ? "700" : "600"}">${d.eraGroup}</text>
                    <text x="${padL - 10}" y="${y + 30}" text-anchor="end" fill="${C.muted}" font-family="${C.font}" font-size="9.5">${rec} (${d.seasons} yrs)</text>
                    <rect class="chart-item" x="${padL}" y="${y + 11}" width="${bw}" height="18" rx="5" fill="${isJE ? C.goldFill : C.blue}" data-tip-title="${d.eraGroup}" data-tip-body="${rec} (${d.ptsPct.toFixed(3)} PTS%) across ${d.seasons} seasons · ${d.playoffSeasons} playoff runs" />
                    <text x="${padL + bw + 7}" y="${y + 24}" fill="${C.ink}" font-family="${C.font}" font-size="11" font-weight="700">${d.ptsPct.toFixed(3)}</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 9: Playmaker Evolution (100% Stacked Goals vs Assists by Stop)
  function renderPlaymakerChart() {
    const stops = [
      { label: "UNH (NCAA)", g: 68, a: 69 },
      { label: "Pittsburgh (NHL)", g: 25, a: 35 },
      { label: "New Jersey (NHL)", g: 19, a: 26 },
      { label: "AHL (Reg. Season)", g: 105, a: 198 },
      { label: "Boston (NHL)", g: 37, a: 76 },
      { label: "IHL (Reg. Season)", g: 27, a: 69 },
      { label: "IHL Playoffs ('95–96)", g: 11, a: 38 },
    ];
    const w = 540, rowH = 28, padL = 138, padR = 58, padT = 24, padB = 12;
    const h = padT + stops.length * rowH + padB, innerW = w - padL - padR;

    document.getElementById("svg-playmaker-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        <rect x="${w - 178}" y="5" width="10" height="10" rx="2" fill="${C.barDark}" />
        <text x="${w - 164}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">Goals %</text>
        <rect x="${w - 108}" y="5" width="10" height="10" rx="2" fill="${C.goldFill}" />
        <text x="${w - 94}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="9.5" font-weight="500">Assists %</text>
        ${stops
          .map((s, i) => {
            const y = padT + i * rowH, tot = s.g + s.a;
            const gPct = s.g / tot, aPct = s.a / tot;
            const gW = gPct * innerW, aW = aPct * innerW;
            return `
              <text x="${padL - 10}" y="${y + 17}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="500">${s.label}</text>
              <rect x="${padL}" y="${y + 5}" width="${Math.max(gW - 1, 2)}" height="16" rx="3" fill="${C.barDark}"><title>${s.label}: ${s.g}G (${Math.round(gPct * 100)}%)</title></rect>
              <rect x="${padL + gW + 1}" y="${y + 5}" width="${Math.max(aW - 1, 2)}" height="16" rx="3" fill="${C.goldFill}"><title>${s.label}: ${s.a}A (${Math.round(aPct * 100)}%)</title></rect>
              <text x="${padL + gW / 2}" y="${y + 16.5}" text-anchor="middle" fill="#ffffff" font-family="${C.font}" font-size="9.5" font-weight="700">${Math.round(gPct * 100)}%</text>
              <text x="${padL + gW + aW / 2}" y="${y + 16.5}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="9.5" font-weight="700">${Math.round(aPct * 100)}%</text>
              <text x="${padL + innerW + 8}" y="${y + 16.5}" fill="${C.muted}" font-family="${C.font}" font-size="9.5" font-weight="500">${s.g}G/${s.a}A</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 10: NHL Points by Sweater Number
  function renderSweaterChart() {
    const sweaters = [
      { num: "#25", team: "Boston Bruins", gp: 177, pts: 113, color: C.goldFill },
      { num: "#2", team: "Pittsburgh Penguins", gp: 95, pts: 60, color: C.barDark },
      { num: "#4", team: "New Jersey Devils", gp: 96, pts: 45, color: C.blue },
      { num: "#21", team: "Philadelphia Flyers", gp: 3, pts: 2, color: C.muted },
      { num: "#9/#10", team: "Winnipeg Jets", gp: 14, pts: 2, color: C.lightBar },
    ];
    const w = 540, rowH = 36, padL = 166, padR = 98, padT = 14, padB = 24;
    const h = padT + sweaters.length * rowH + padB, innerW = w - padL - padR, maxPts = 120;

    document.getElementById("svg-sweater-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 30, 60, 90, 120]
          .map((v) => {
            const gx = padL + (v / maxPts) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${gx}" y="${h - 7}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v} PTS</text>`;
          })
          .join("")}
        ${sweaters
          .map((s, i) => {
            const y = padT + i * rowH, bw = Math.max((s.pts / maxPts) * innerW, 5);
            const pct = ((s.pts / 222) * 100).toFixed(1);
            const isBos = s.num === "#25";
            return `
              ${isBos ? `<rect x="4" y="${y + 2}" width="${w - 8}" height="${rowH - 4}" rx="4" fill="${C.goldRow}" />` : ""}
              <rect x="8" y="${y + 7}" width="42" height="22" rx="4" fill="${s.color}" />
              <text x="29" y="${y + 21.5}" text-anchor="middle" fill="${isBos || s.color === C.lightBar ? C.ink : "#ffffff"}" font-family="${C.font}" font-size="10" font-weight="700">${s.num}</text>
              <text x="58" y="${y + 21.5}" fill="${isBos ? C.ink : C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="${isBos ? "700" : "500"}">${s.team}</text>
              <rect class="chart-item" x="${padL}" y="${y + 10}" width="${bw}" height="16" rx="5" fill="${s.color}" data-tip-title="${s.num} · ${s.team}" data-tip-body="${s.pts} NHL PTS in ${s.gp} GP (${pct}% of career NHL scoring)" />
              <text x="${padL + bw + 7}" y="${y + 21.5}" fill="${isBos ? C.ink : C.subInk}" font-family="${C.font}" font-size="10" font-weight="${isBos ? "700" : "600"}">${s.pts} PTS (${pct}%)</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 11: 1980s Discipline Benchmark (PTS per PIM)
  function renderDisciplineChart() {
    const bars = [
      { label: "1980s Avg NHL Forward", sub: "~0.80 PTS/PIM", val: 0.80, color: C.lightBar },
      { label: "Brickley · Other NHL", sub: "109 PTS / 43 PIM", val: 2.53, color: C.blue },
      { label: "Brickley · NHL Career", sub: "222 PTS / 81 PIM", val: 2.74, color: C.barDark },
      { label: "Brickley · Boston Bruins", sub: "113 PTS / 38 PIM", val: 2.97, color: C.goldFill },
    ];
    const w = 540, rowH = 40, padL = 170, padR = 72, padT = 14, padB = 24;
    const h = padT + bars.length * rowH + padB, innerW = w - padL - padR, maxV = 3.2;

    document.getElementById("svg-discipline-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 1, 2, 3]
          .map((v) => {
            const gx = padL + (v / maxV) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${gx}" y="${h - 7}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v}.0</text>`;
          })
          .join("")}
        ${bars
          .map((b, i) => {
            const y = padT + i * rowH, bw = (b.val / maxV) * innerW;
            const isBos = i === 3;
            return `
              ${isBos ? `<rect x="4" y="${y + 2}" width="${w - 8}" height="${rowH - 4}" rx="4" fill="${C.goldRow}" />` : ""}
              <text x="${padL - 10}" y="${y + 16}" text-anchor="end" fill="${i >= 2 ? C.ink : C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="${i >= 2 ? "700" : "500"}">${b.label}</text>
              <text x="${padL - 10}" y="${y + 29}" text-anchor="end" fill="${C.muted}" font-family="${C.font}" font-size="9">${b.sub}</text>
              <rect class="chart-item" x="${padL}" y="${y + 10}" width="${bw}" height="18" rx="5" fill="${b.color}" data-tip-title="${b.label}" data-tip-body="${b.val.toFixed(2)} PTS/PIM (${b.sub})" />
              <text x="${padL + bw + 7}" y="${y + 22.5}" fill="${C.ink}" font-family="${C.font}" font-size="11" font-weight="700">${b.val.toFixed(2)}</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 11B: Career NHL Shooting Percentage Benchmark
  function renderShootingChart() {
    const bars = [
      { label: "NHL Forward Avg", sub: "Historical baseline", val: 11.0, color: C.lightBar },
      { label: "Alex Ovechkin", sub: "Career NHL S%", val: 12.9, color: C.blue },
      { label: "Sidney Crosby", sub: "Career NHL S%", val: 14.6, color: C.blue },
      { label: "Andy Brickley", sub: "82 G / 484 SOG", val: 16.94, color: C.goldFill },
      { label: "Wayne Gretzky", sub: "894 G / 5,088 SOG", val: 17.57, color: C.barDark },
    ];
    const w = 540, rowH = 38, padL = 152, padR = 76, padT = 14, padB = 24;
    const h = padT + bars.length * rowH + padB, innerW = w - padL - padR, maxV = 20.0;

    document.getElementById("svg-shooting-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 5, 10, 15, 20]
          .map((v) => {
            const gx = padL + (v / maxV) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${gx}" y="${h - 7}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v}%</text>`;
          })
          .join("")}
        ${bars
          .map((b, i) => {
            const y = padT + i * rowH, bw = (b.val / maxV) * innerW;
            const isBrick = b.label === "Andy Brickley";
            return `
              ${isBrick ? `<rect x="4" y="${y + 2}" width="${w - 8}" height="${rowH - 4}" rx="4" fill="${C.goldRow}" />` : ""}
              <text x="${padL - 10}" y="${y + 15.5}" text-anchor="end" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="${isBrick ? "700" : "600"}">${b.label}</text>
              <text x="${padL - 10}" y="${y + 28}" text-anchor="end" fill="${C.muted}" font-family="${C.font}" font-size="9">${b.sub}</text>
              <rect class="chart-item" x="${padL}" y="${y + 9}" width="${bw}" height="18" rx="5" fill="${b.color}" data-tip-title="${b.label} · ${b.val.toFixed(2)}% S%" data-tip-body="${b.sub}" />
              <text x="${padL + bw + 7}" y="${y + 21.5}" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="11" font-weight="${isBrick ? "700" : "600"}">${b.val.toFixed(2)}%</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 12: All-Time Boston Bruins Broadcaster Longevity
  function renderLongevityChart() {
    const data = CAREER_DATA.bruinsBroadcasters;
    const w = 1080, rowH = 30, padL = 165, padR = 125, padT = 14, padB = 26;
    const h = padT + data.length * rowH + padB, innerW = w - padL - padR, maxYrs = 46;

    document.getElementById("svg-longevity-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 10, 20, 30, 40]
          .map((v) => {
            const gx = padL + (v / maxYrs) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${gx}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="10">${v} yrs</text>`;
          })
          .join("")}
        ${data
          .map((d, i) => {
            const y = padT + i * rowH, bw = (d.seasons / maxYrs) * innerW;
            const isBrick = d.name === "Andy Brickley";
            const fill = isBrick ? C.goldFill : d.role.includes("TV") ? C.barDark : C.blue;
            return `
              ${isBrick ? `<rect x="4" y="${y + 2}" width="${w - 8}" height="${rowH - 4}" rx="4" fill="${C.goldRow}" />` : ""}
              <text x="${padL - 12}" y="${y + 19}" text-anchor="end" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="11.5" font-weight="${isBrick ? "700" : "500"}">${d.name}</text>
              <rect x="${padL}" y="${y + 7}" width="${bw}" height="16" rx="3" fill="${fill}">
                <title>${d.name} (${d.years}, ${d.role}): ${d.seasons} seasons. ${d.note}</title>
              </rect>
              <text x="${padL + bw + 9}" y="${y + 19}" fill="${isBrick ? C.ink : C.subInk}" font-family="${C.font}" font-size="11" font-weight="${isBrick ? "700" : "600"}">${d.seasons} yrs · ${d.role.split(" ")[0]}</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 13: 30-Season Bruins Booth Calendar Heatmap (1996–2026)
  function renderHeatmapChart() {
    const map = new Map(CAREER_DATA.bruinsBoothRecord.map((r) => [r.startYear, r]));
    const years = [];
    for (let yr = 1996; yr <= 2025; yr++) {
      if (yr === 2004) {
        years.push({ season: "2004–05", status: "lockout", label: "LO", tip: "2004–05: NHL Lockout (Season Cancelled)" });
        continue;
      }
      const r = map.get(yr);
      let status = r.madePlayoffs ? "playoffs" : "missed";
      let badge = r.madePlayoffs ? "PO" : "—";
      if (r.season === "2010–11") { status = "cup"; badge = "CUP"; }
      else if (r.season === "2012–13" || r.season === "2018–19") { status = "final"; badge = "SCF"; }
      else if (r.season === "2013–14" || r.season === "2019–20" || r.season === "2022–23") { status = "pres"; badge = "PRES"; }
      years.push({
        season: r.season,
        shortYr: `'${String(yr).slice(2)}–${String(yr + 1).slice(2)}`,
        status,
        badge,
        ptsPct: r.ptsPct.toFixed(3),
        tip: `${r.season} (${r.partner}): ${r.w}-${r.l}-${r.t ? r.t + "T" : r.otl} (${r.pts} PTS, ${r.ptsPct.toFixed(3)})${r.note ? " — " + r.note : ""}`,
      });
    }

    const styles = {
      cup: { bg: "#ffb81c", fg: "#111317", border: "#d99000", dash: "none" },
      final: { bg: "#fde68a", fg: "#111317", border: "#eab308", dash: "none" },
      pres: { bg: "#dbeafe", fg: "#1e3a8a", border: "#93c5fd", dash: "none" },
      playoffs: { bg: "#1e293b", fg: "#f8fafc", border: "#0f172a", dash: "none" },
      missed: { bg: "#f1f5f9", fg: "#64748b", border: "#cbd5e1", dash: "none" },
      lockout: { bg: "#ffffff", fg: "#94a3b8", border: "#cbd5e1", dash: "3,2" },
    };

    const cols = 10, tileW = 98, tileH = 46, gap = 7, padL = 12, padT = 30;
    const w = padL * 2 + cols * tileW + (cols - 1) * gap;
    const h = padT + 3 * tileH + 2 * gap + 12;

    document.getElementById("svg-heatmap-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        <rect x="12" y="6" width="12" height="12" rx="3" fill="${styles.cup.bg}" stroke="${styles.cup.border}" />
        <text x="29" y="15.5" fill="${C.ink}" font-family="${C.font}" font-size="10.5" font-weight="700">Stanley Cup ('11)</text>
        <rect x="142" y="6" width="12" height="12" rx="3" fill="${styles.final.bg}" stroke="${styles.final.border}" />
        <text x="159" y="15.5" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="500">Cup Final ('13, '19)</text>
        <rect x="278" y="6" width="12" height="12" rx="3" fill="${styles.pres.bg}" stroke="${styles.pres.border}" />
        <text x="295" y="15.5" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="500">Presidents' Trophy ('14, '20, '23)</text>
        <rect x="478" y="6" width="12" height="12" rx="3" fill="${styles.playoffs.bg}" />
        <text x="495" y="15.5" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="500">Playoffs (21 total)</text>
        <rect x="612" y="6" width="12" height="12" rx="3" fill="${styles.missed.bg}" stroke="${styles.missed.border}" />
        <text x="629" y="15.5" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="500">Missed Playoffs</text>

        ${years
          .map((item, idx) => {
            const col = idx % cols, row = Math.floor(idx / cols);
            const x = padL + col * (tileW + gap), y = padT + row * (tileH + gap);
            const st = styles[item.status];
            return `
              <g>
                <title>${item.tip}</title>
                <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="6" fill="${st.bg}" stroke="${st.border}" stroke-width="1" stroke-dasharray="${st.dash}" />
                <text x="${x + 8}" y="${y + 17}" fill="${st.fg}" font-family="${C.font}" font-size="10.5" font-weight="700">${item.shortYr || item.season}</text>
                <text x="${x + tileW - 8}" y="${y + 17}" text-anchor="end" fill="${st.fg}" font-family="${C.font}" font-size="9" font-weight="700" opacity="0.85">${item.badge || item.label}</text>
                <text x="${x + 8}" y="${y + 35}" fill="${st.fg}" font-family="${C.font}" font-size="10" opacity="0.82">${item.ptsPct ? item.ptsPct + " PTS%" : "Lockout"}</text>
              </g>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 14: Lifetime Hockey Travel & Miles Logged (Modeled Estimate)
  function renderTravelChart() {
    const allRows = CAREER_DATA.careerTravel || [];
    const rows = allRows.filter((r) => state.careerMode === "all" || r.scope === state.careerMode);
    const totalMiles = rows.reduce((acc, r) => acc + r.estMiles, 0);
    const playingMiles = rows.filter((r) => r.scope === "playing").reduce((acc, r) => acc + r.estMiles, 0);
    const broadcastMiles = rows.filter((r) => r.scope === "broadcast").reduce((acc, r) => acc + r.estMiles, 0);
    const earthOrbits = (totalMiles / 24901).toFixed(1);
    const moonTrips = (totalMiles / (238855 * 2)).toFixed(2);
    const transitHrs = Math.round(totalMiles / 465);
    const transitDays = Math.round(transitHrs / 24);

    const titleEl = document.getElementById("travel-title");
    if (titleEl) {
      titleEl.textContent =
        state.careerMode === "playing"
          ? "Playing Career Travel & Miles Logged (1979–1996 · Exact NHL + Non-NHL)"
          : state.careerMode === "broadcast"
          ? "Broadcast Career Travel & Miles Logged (1996–2026 · Exact Bruins Schedules)"
          : "Lifetime Hockey Travel & Miles Logged — Playing & Broadcast (1979–2026)";
    }

    const fmtMiles = (m) => (m >= 1000000 ? `${(m / 1000000).toFixed(2)}M mi` : `${Math.round(m / 1000).toLocaleString()}K mi`);
    const kpis =
      state.careerMode === "all"
        ? [
            { label: "Lifetime Hockey Miles", val: fmtMiles(totalMiles), sub: `${fmtMiles(playingMiles)} Playing · ${fmtMiles(broadcastMiles)} Broadcast` },
            { label: "Around the Earth", val: `${earthOrbits}×`, sub: "1,199,051 exact NHL Haversine mi (84%)" },
            { label: "Moon Round-Trips", val: `${moonTrips}×`, sub: `${(totalMiles / 238855).toFixed(1)}× one-way distance to the Moon` },
            { label: "Est. In-Transit Time", val: `~${transitHrs.toLocaleString()} hrs`, sub: `~${transitDays} full 24-hour days on planes & buses` },
          ]
        : [
            { label: state.careerMode === "playing" ? "Playing Career Miles" : "Broadcast Career Miles", val: fmtMiles(totalMiles), sub: `${totalMiles.toLocaleString()} miles across ${rows.length} eras` },
            { label: "Around the Earth", val: `${earthOrbits}×`, sub: "Earth circumference = 24,901 mi" },
            { label: "Distance to the Moon", val: `${(totalMiles / 238855).toFixed(1)}×`, sub: `${moonTrips}× round-trips (238,855 mi one-way)` },
            { label: "Est. In-Transit Time", val: `~${transitHrs.toLocaleString()} hrs`, sub: `~${transitDays} full 24-hour days in transit` },
          ];

    const kpiStrip = document.getElementById("travel-kpi-strip");
    if (kpiStrip) {
      kpiStrip.innerHTML = kpis
        .map(
          (k) => `<div class="travel-kpi">
            <div class="travel-kpi-label">${k.label}</div>
            <div class="travel-kpi-val">${k.val}</div>
            <div class="travel-kpi-sub">${k.sub}</div>
          </div>`
        )
        .join("");
    }

    const sorted = [...rows].sort((a, b) => b.estMiles - a.estMiles);
    const w = 1080, rowH = 30, padL = 306, padR = 148, padT = 26, padB = 26;
    const h = padT + sorted.length * rowH + padB, innerW = w - padL - padR;
    const maxM = Math.max(...sorted.map((r) => r.estMiles), 100000);
    const tickStep = maxM > 400000 ? 150000 : maxM > 150000 ? 50000 : 25000;
    const ticks = [];
    for (let t = 0; t <= maxM + tickStep * 0.25; t += tickStep) ticks.push(t);
    const axisMax = Math.max(maxM, ticks[ticks.length - 1]);

    document.getElementById("svg-travel-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        <rect x="${w - 238}" y="5" width="10" height="10" rx="2" fill="${C.goldFill}" />
        <text x="${w - 224}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="10" font-weight="500">Broadcast Career</text>
        <rect x="${w - 122}" y="5" width="10" height="10" rx="2" fill="${C.barDark}" />
        <text x="${w - 108}" y="13.5" fill="${C.subInk}" font-family="${C.font}" font-size="10" font-weight="500">Playing Career</text>
        ${ticks
          .map((v) => {
            const gx = padL + (v / axisMax) * innerW;
            return `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${h - padB}" stroke="${v === 0 ? C.axis : C.grid}" stroke-dasharray="${v === 0 ? "none" : "2,3"}" />
                    <text x="${gx}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${v === 0 ? "0" : Math.round(v / 1000) + "K mi"}</text>`;
          })
          .join("")}
        ${sorted
          .map((r, i) => {
            const y = padT + i * rowH;
            const bw = Math.max((r.estMiles / axisMax) * innerW, 5);
            const isBc = r.scope === "broadcast";
            const isExact = r.era.includes("(Exact)");
            const fill = isBc ? C.goldFill : r.id === "tr-nhl-east" ? C.barDark : C.blue;
            const prefix = isExact ? "" : "~";
            return `
              <text x="${padL - 12}" y="${y + 19}" text-anchor="end" fill="${C.ink}" font-family="${C.font}" font-size="11" font-weight="${r.estMiles >= 100000 ? "600" : "500"}">${r.era}</text>
              <rect x="${padL}" y="${y + 7}" width="${bw}" height="16" rx="3" fill="${fill}">
                <title>${r.era} (${r.years} · ${r.mode}): ${prefix}${r.estMiles.toLocaleString()} miles. ${r.methodology}</title>
              </rect>
              <text x="${padL + bw + 9}" y="${y + 19}" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="600">${prefix}${r.estMiles.toLocaleString()} mi (${r.years})</text>`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 7: 30-Season Bruins Points % Timeline
  function renderBruinsTimeline() {
    const data = CAREER_DATA.bruinsBoothRecord;
    const w = 1080, h = 232, padL = 44, padR = 22, padT = 28, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB, minY = 0.30, maxY = 0.88;
    const xOf = (i) => padL + (i / (data.length - 1)) * innerW;
    const yOf = (v) => padT + innerH - ((v - minY) / (maxY - minY)) * innerH;

    const bands = [
      { label: "WBZ / UPN 38", start: 0, end: 3.5, fill: "rgba(148, 163, 184, 0.08)" },
      { label: "NESN · Dale Arnold", start: 3.5, end: 7.5, fill: C.blueTint },
      { label: "NESN · Jack Edwards (19 Seasons · .627 PTS%)", start: 7.5, end: 26.5, fill: C.goldTint },
      { label: "Judd Sirott", start: 26.5, end: 28, fill: "rgba(148, 163, 184, 0.08)" },
    ];
    const line = "M " + data.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.ptsPct).toFixed(1)}`).join(" L ");

    document.getElementById("svg-bruins-timeline").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${bands
          .map((b) => {
            const x1 = xOf(Math.max(0, b.start)), x2 = xOf(Math.min(data.length - 1, b.end));
            return `<rect x="${x1}" y="${padT}" width="${x2 - x1}" height="${innerH}" fill="${b.fill}" />
                    <text x="${(x1 + x2) / 2}" y="${padT - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="10.5" font-weight="700">${b.label}</text>`;
          })
          .join("")}
        ${[0.4, 0.5, 0.6, 0.7, 0.8]
          .map((g) => `<line x1="${padL}" y1="${yOf(g)}" x2="${w - padR}" y2="${yOf(g)}" stroke="${g === 0.5 ? C.muted : C.grid}" stroke-dasharray="${g === 0.5 ? "4,3" : "2,3"}" />
                       <text x="${padL - 7}" y="${yOf(g) + 3.5}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">.${Math.round(g * 1000)}</text>`)
          .join("")}
        <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="${C.axis}" />
        <path d="${line}" fill="none" stroke="${C.barDark}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
        ${data
          .map((d, i) => {
            const cx = xOf(i), cy = yOf(d.ptsPct);
            const isHi = d.season === "2010–11" || d.season === "2013–14" || d.season === "2022–23";
            return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isHi ? 5.2 : 3.5}" fill="${isHi ? C.goldFill : d.madePlayoffs ? C.barDark : "#ffffff"}" stroke="${isHi ? C.ink : d.madePlayoffs ? "#ffffff" : C.barDark}" stroke-width="1.4">
                      <title>${d.season} (${d.partner}): ${d.w}-${d.l}-${d.t ? d.t + "T" : d.otl} (${d.ptsPct.toFixed(3)})</title>
                    </circle>
                    ${d.season === "2010–11" ? `<text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="10" font-weight="700">'11 CUP</text>` : ""}
                    ${d.season === "2022–23" ? `<text x="${cx - 14}" y="${cy - 10}" text-anchor="middle" fill="${C.ink}" font-family="${C.font}" font-size="10" font-weight="700">65W (.823)</text>` : ""}
                    ${i % 3 === 0 || i === data.length - 1 ? `<text x="${cx}" y="${h - 9}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${d.season.slice(0, 4)}</text>` : ""}`;
          })
          .join("")}
      </svg>`;
  }

  // FIGURE 8: Cumulative Trajectory
  function renderTimeSeries() {
    const w = 1080, h = 205, padL = 48, padR = 24, padT = 18, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    let series = [], strokeColor = C.barDark, fillTint = C.goldTint, unit = "PTS";

    if (state.tsMode === "playing") {
      document.getElementById("ts-title").textContent = "Cumulative Recorded Points Trajectory (1979–1996)";
      const byYear = new Map();
      CAREER_DATA.playingRecords.forEach((r) => { if (typeof r.pts === "number") byYear.set(r.season, (byYear.get(r.season) || 0) + r.pts); });
      let cum = 0;
      series = [...byYear.entries()].map(([season, pts]) => ({ label: season, val: (cum += pts), inc: pts }));
    } else {
      document.getElementById("ts-title").textContent = "Cumulative Estimated Broadcast Games (1996–2026)";
      strokeColor = C.blue; fillTint = C.blueTint; unit = "GMS";
      series = CAREER_DATA.broadcastSeasons.filter((b) => b.cumGames !== null).map((b) => ({ label: b.season, val: b.cumGames, inc: b.estGames }));
    }

    const maxV = Math.max(...series.map((s) => s.val), 1);
    const coords = series.map((s, i) => ({ ...s, x: padL + (i / Math.max(series.length - 1, 1)) * innerW, y: padT + innerH - (s.val / maxV) * innerH }));
    const line = "M " + coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" L ");
    const area = line + ` L ${coords[coords.length - 1].x.toFixed(1)},${padT + innerH} L ${padL},${padT + innerH} Z`;
    const step = Math.max(1, Math.floor(coords.length / 8));

    document.getElementById("svg-timeseries-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${[0, 0.25, 0.5, 0.75, 1]
          .map((g) => {
            const gy = padT + innerH - g * innerH;
            return `<line x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" stroke="${g === 0 ? C.axis : C.grid}" stroke-dasharray="${g === 0 ? "none" : "2,3"}" />
                    <text x="${padL - 8}" y="${gy + 3.5}" text-anchor="end" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${Math.round(g * maxV).toLocaleString()}</text>`;
          })
          .join("")}
        <path d="${area}" fill="${fillTint}" />
        <path d="${line}" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
        ${coords
          .map((c, i) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.6" fill="${strokeColor}" stroke="#ffffff" stroke-width="1.3"><title>${c.label}: +${c.inc} ${unit} (${c.val.toLocaleString()} total)</title></circle>
                          ${i % step === 0 || i === coords.length - 1 ? `<text x="${c.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${c.label}</text>` : ""}`)
          .join("")}
      </svg>`;
  }

  // 5-Decade Timeline Gantt (dynamically scoped to careerMode)
  function renderGantt() {
    const allTracks = [
      { scope: "playing", label: "Amateur & NCAA", start: 1974, end: 1982, text: "Melrose High → UNH Wildcats (All-American)", color: C.blue, darkText: false },
      { scope: "playing", label: "NHL Playing", start: 1982, end: 1994, text: "PHI · PIT (Lemieux) · NJD · BOS (Bourque/Neely) · WPG (Selänne)", color: C.barDark, darkText: false },
      { scope: "playing", label: "AHL / IHL Pro", start: 1982, end: 1996, text: "Mariners · Hawks · Denver/Utah Grizzlies (2× Turner Cup)", color: "#5b7a9e", darkText: false },
      { scope: "broadcast", label: "WBZ / UPN 38", start: 1996, end: 2000, text: "Bruins Radio & Regional TV", color: C.muted, darkText: false },
      { scope: "broadcast", label: "NESN & NBC Booth", start: 2000, end: 2026, text: "26+ Seasons Lead Color Analyst · 2011 Cup · 2018 Emmy", color: C.goldFill, darkText: true },
    ];
    const tracks = allTracks.filter((t) => state.careerMode === "all" || t.scope === state.careerMode);
    const minYr = state.careerMode === "broadcast" ? 1996 : 1974;
    const maxYr = state.careerMode === "playing" ? 1996 : 2026;
    const ticks = state.careerMode === "playing"
      ? [1974, 1976, 1978, 1980, 1982, 1984, 1986, 1988, 1990, 1992, 1994, 1996]
      : state.careerMode === "broadcast"
      ? [1996, 2000, 2004, 2008, 2012, 2016, 2020, 2024, 2026]
      : [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025];

    const w = 1080, padL = 138, padR = 24, padT = 12, rowH = 34, padB = 26;
    const h = padT + tracks.length * rowH + padB, innerW = w - padL - padR;
    const xOf = (yr) => padL + ((yr - minYr) / (maxYr - minYr)) * innerW;

    document.getElementById("svg-gantt-chart").innerHTML = `
      <svg viewBox="0 0 ${w} ${h}">
        ${ticks
          .map((yr) => `<line x1="${xOf(yr)}" y1="${padT}" x2="${xOf(yr)}" y2="${h - padB}" stroke="${C.grid}" stroke-dasharray="2,3" />
                        <text x="${xOf(yr)}" y="${h - 8}" text-anchor="middle" fill="${C.subInk}" font-family="${C.font}" font-size="9.5">${yr}</text>`)
          .join("")}
        ${tracks
          .map((t, i) => {
            const y = padT + i * rowH, x1 = xOf(t.start), x2 = xOf(t.end), barW = x2 - x1;
            const inside = barW > 340;
            const textFill = inside ? (t.darkText ? C.ink : "#ffffff") : C.subInk;
            return `<text x="${padL - 10}" y="${y + 21}" text-anchor="end" fill="${C.ink}" font-family="${C.font}" font-size="11" font-weight="600">${t.label}</text>
                    <rect class="chart-item" x="${x1}" y="${y + 6}" width="${barW}" height="21" rx="6" fill="${t.color}" data-tip-title="${t.label} (${t.start}–${t.end})" data-tip-body="${t.text}" />
                    <text x="${inside ? x1 + 10 : x2 + 10}" y="${y + 20}" fill="${textFill}" font-family="${C.font}" font-size="10.5" font-weight="${inside && t.darkText ? "700" : "500"}">${t.text}</text>`;
          })
          .join("")}
        <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="${C.axis}" />
      </svg>`;
  }

  // Interactive Ledger Engine
  function populateTeams() {
    const select = document.getElementById("team-filter");
    [...new Set(CAREER_DATA.playingRecords.map((r) => r.team))].sort().forEach((t) => {
      const opt = document.createElement("option"); opt.value = t; opt.textContent = t; select.appendChild(opt);
    });
  }

  function sumPlaying(rows) {
    return rows.reduce((acc, r) => {
      if (typeof r.gp === "number") acc.gp += r.gp;
      if (typeof r.g === "number") acc.g += r.g;
      if (typeof r.a === "number") acc.a += r.a;
      if (typeof r.pts === "number") acc.pts += r.pts;
      if (typeof r.pim === "number") acc.pim += r.pim;
      return acc;
    }, { gp: 0, g: 0, a: 0, pts: 0, pim: 0 });
  }

  function getActiveRows() {
    const q = state.search.trim().toLowerCase();
    if (state.view === "playing") {
      return CAREER_DATA.playingRecords
        .filter((r) => {
          if (state.competition !== "ALL" && r.competition !== state.competition) return false;
          if (state.league !== "ALL") {
            if (state.league === "INTL") { if (r.league !== "WJC" && r.league !== "IIHF WC") return false; }
            else if (r.league !== state.league) return false;
          }
          if (state.team !== "ALL" && r.team !== state.team) return false;
          if (state.minPpg > 0 && (r.ppg === null || r.ppg < state.minPpg)) return false;
          if (q && !`${r.season} ${r.team} ${r.teamShort} ${r.league} ${r.competition} ${r.milestone}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .sort((a, b) => {
          const dir = state.sortDir === "asc" ? 1 : -1;
          const va = a[state.sortKey] ?? -1, vb = b[state.sortKey] ?? -1;
          return typeof va === "string" ? va.localeCompare(vb) * dir : (va - vb) * dir;
        });
    }
    if (state.view === "broadcast") return CAREER_DATA.broadcastSeasons.filter((b) => !q || `${b.season} ${b.network} ${b.medium} ${b.role} ${b.partner} ${b.notes}`.toLowerCase().includes(q));
    if (state.view === "bruins-record") return CAREER_DATA.bruinsBoothRecord.filter((b) => !q || `${b.season} ${b.eraGroup} ${b.partner} ${b.note}`.toLowerCase().includes(q));
    if (state.view === "alltime-210") return CAREER_DATA.draft210AllTime.filter((c) => !q || `${c.year} ${c.player} ${c.team} ${c.note}`.toLowerCase().includes(q));
    if (state.view === "final-pick") return CAREER_DATA.finalPickAllTime.filter((c) => !q || `${c.year} ${c.player} ${c.team} ${c.note}`.toLowerCase().includes(q));
    if (state.view === "cohort-210") return CAREER_DATA.draft210Cohort.filter((c) => !q || `${c.year} ${c.player} ${c.team} ${c.note}`.toLowerCase().includes(q));
    if (state.view === "franchise-view") {
      const map = new Map();
      CAREER_DATA.playingRecords.forEach((r) => {
        const key = `${r.team}|${r.league}`;
        if (!map.has(key)) map.set(key, { team: r.team, league: r.league, rows: [] });
        map.get(key).rows.push(r);
      });
      return [...map.values()].map((e) => { const t = sumPlaying(e.rows); return { team: e.team, league: e.league, records: e.rows.length, gp: t.gp, g: t.g, a: t.a, pts: t.pts, ppg: t.gp ? t.pts / t.gp : null }; }).filter((r) => !q || `${r.team} ${r.league}`.toLowerCase().includes(q)).sort((a, b) => b.pts - a.pts);
    }
    const groups = [
      { league: "NHL", competition: "Regular Season", f: (r) => r.league === "NHL" && r.competition === "Regular Season" },
      { league: "NHL", competition: "Playoffs", f: (r) => r.league === "NHL" && r.competition === "Playoffs" },
      { league: "AHL", competition: "Regular Season", f: (r) => r.league === "AHL" && r.competition === "Regular Season" },
      { league: "AHL", competition: "Playoffs", f: (r) => r.league === "AHL" && r.competition === "Playoffs" },
      { league: "IHL", competition: "Regular Season", f: (r) => r.league === "IHL" && r.competition === "Regular Season" },
      { league: "IHL", competition: "Playoffs", f: (r) => r.league === "IHL" && r.competition === "Playoffs" },
      { league: "NCAA", competition: "Regular Season", f: (r) => r.league === "NCAA" },
      { league: "WJC / IIHF", competition: "International", f: (r) => r.competition === "International" },
    ];
    return groups.map((g) => { const sub = CAREER_DATA.playingRecords.filter(g.f); const t = sumPlaying(sub); return { league: g.league, competition: g.competition, seasons: sub.length, gp: t.gp, g: t.g, a: t.a, pts: t.pts, ppg: t.gp ? t.pts / t.gp : null, pim: t.pim }; });
  }

  function renderWorkbench() {
    const thead = document.getElementById("wb-thead"), tbody = document.getElementById("wb-tbody"), tfoot = document.getElementById("wb-tfoot");
    const sqlEl = document.getElementById("sql-preview"), totalsEl = document.getElementById("query-summary-pills");
    const isPlaying = state.view === "playing";
    ["comp-wrap", "league-wrap", "team-wrap"].forEach((id) => (document.getElementById(id).style.display = isPlaying ? "inline" : "none"));

    const rows = getActiveRows();

    if (state.view === "playing") {
      const clauses = [];
      if (state.competition !== "ALL") clauses.push(`competition='${state.competition}'`);
      if (state.league !== "ALL") clauses.push(state.league === "INTL" ? `league IN ('WJC','IIHF WC')` : `league='${state.league}'`);
      if (state.team !== "ALL") clauses.push(`team='${state.team}'`);
      if (state.minPpg > 0) clauses.push(`ppg >= ${state.minPpg.toFixed(2)}`);
      if (state.search.trim()) clauses.push(`text LIKE '%${state.search.trim()}%'`);
      sqlEl.textContent = `SELECT * FROM playing_seasons${clauses.length ? " WHERE " + clauses.join(" AND ") : ""} ORDER BY ${state.sortKey} ${state.sortDir.toUpperCase()};`;

      const t = sumPlaying(rows);
      totalsEl.innerHTML = `<span>Rows: <strong>${rows.length}</strong></span><span>GP: <strong>${t.gp}</strong></span><span>G: <strong>${t.g}</strong></span><span>A: <strong>${t.a}</strong></span><span>PTS: <strong>${t.pts}</strong></span><span>P/GP: <strong>${t.gp ? (t.pts / t.gp).toFixed(3) : "—"}</strong></span>`;

      thead.innerHTML = `<tr>
        <th data-sort="startYear" class="sortable">Season</th><th data-sort="age" class="num sortable">Age</th>
        <th>Team</th><th>Lg</th><th>Type</th>
        <th data-sort="gp" class="num sortable">GP</th><th data-sort="g" class="num sortable">G</th>
        <th data-sort="a" class="num sortable">A</th><th data-sort="pts" class="num sortable">PTS</th>
        <th data-sort="ppg" class="num sortable">P/GP</th><th data-sort="pace82" class="num sortable">82-Pace</th>
        <th data-sort="eraAdjPts" class="num sortable">Era-Adj</th><th data-sort="pim" class="num sortable">PIM</th>
        <th class="notes-col">Milestone</th>
      </tr>`;

      tbody.innerHTML = rows.length
        ? rows.map((r) => `<tr>
            <td>${r.season}</td><td class="num">${r.age}</td><td><strong>${r.team}</strong></td><td>${r.league}</td>
            <td>${r.competition === "Playoffs" ? '<span class="po-tag">PO</span>' : r.competition === "International" ? "Intl" : "Reg"}</td>
            <td class="num">${fmtNum(r.gp)}</td><td class="num">${fmtNum(r.g)}</td><td class="num">${fmtNum(r.a)}</td>
            <td class="num pts-bold">${fmtNum(r.pts)}</td><td class="num">${fmtRate(r.ppg, 3)}</td>
            <td class="num">${r.pace82 !== null ? r.pace82.toFixed(1) : "—"}</td>
            <td class="num">${r.eraAdjPts !== null ? r.eraAdjPts.toFixed(1) : "—"}</td>
            <td class="num">${fmtNum(r.pim)}</td><td class="notes-col">${r.milestone || ""}</td>
          </tr>`).join("")
        : `<tr><td colspan="14" style="text-align:center;padding:14px;">No matching rows.</td></tr>`;

      tfoot.innerHTML = rows.length
        ? `<tr><td colspan="5">Totals (${rows.length} rows)</td><td class="num">${t.gp}</td><td class="num">${t.g}</td><td class="num">${t.a}</td><td class="num">${t.pts}</td><td class="num">${t.gp ? (t.pts / t.gp).toFixed(3) : "—"}</td><td class="num">—</td><td class="num">—</td><td class="num">${t.pim}</td><td></td></tr>`
        : "";

      thead.querySelectorAll("th.sortable").forEach((th) => {
        if (th.dataset.sort === state.sortKey) th.classList.add("sorted");
        th.addEventListener("click", () => {
          const k = th.dataset.sort;
          if (state.sortKey === k) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
          else { state.sortKey = k; state.sortDir = k === "startYear" || k === "age" ? "asc" : "desc"; }
          renderWorkbench();
        });
      });
    } else if (state.view === "broadcast") {
      const g = rows.reduce((s, r) => s + r.estGames, 0), hrs = rows.reduce((s, r) => s + r.estHours, 0);
      sqlEl.textContent = `SELECT * FROM broadcast_seasons ORDER BY start_year ASC;`;
      totalsEl.innerHTML = `<span>Seasons: <strong>${rows.length}</strong></span><span>Est. Games: <strong>${g.toLocaleString()}</strong></span><span>Est. Hours: <strong>${hrs.toLocaleString()}</strong></span>`;
      thead.innerHTML = `<tr><th>Season</th><th>Network</th><th>Medium</th><th>Role</th><th>Partner</th><th class="num">Est. G</th><th class="num">Est. Hrs</th><th class="notes-col">Notes</th></tr>`;
      tbody.innerHTML = rows.map((b) => `<tr><td>${b.season}</td><td><strong>${b.network}</strong></td><td>${b.medium}</td><td>${b.role}</td><td>${b.partner}</td><td class="num">${b.estGames}</td><td class="num">${b.estHours.toFixed(1)}</td><td class="notes-col">${b.notes}</td></tr>`).join("");
      tfoot.innerHTML = `<tr><td colspan="5">Totals (${rows.length} rows)</td><td class="num">${g.toLocaleString()}</td><td class="num">${hrs.toLocaleString()}</td><td></td></tr>`;
    } else if (state.view === "bruins-record") {
      const gp = rows.reduce((s, r) => s + r.gp, 0), w = rows.reduce((s, r) => s + r.w, 0), l = rows.reduce((s, r) => s + r.l, 0), t = rows.reduce((s, r) => s + r.t, 0), otl = rows.reduce((s, r) => s + r.otl, 0), pts = rows.reduce((s, r) => s + r.pts, 0), po = rows.filter((r) => r.madePlayoffs).length;
      sqlEl.textContent = `SELECT * FROM bruins_booth_record ORDER BY start_year ASC;`;
      totalsEl.innerHTML = `<span>Seasons: <strong>${rows.length}</strong></span><span>Record: <strong>${w}-${l}-${t ? t + "T-" : ""}${otl}</strong></span><span>PTS%: <strong>${gp ? (pts / (gp * 2)).toFixed(3) : "—"}</strong></span><span>Playoffs: <strong>${po}</strong></span>`;
      thead.innerHTML = `<tr><th>Season</th><th>Era</th><th>Partner</th><th class="num">GP</th><th class="num">W</th><th class="num">L</th><th class="num">T</th><th class="num">OTL</th><th class="num">PTS</th><th class="num">PTS%</th><th class="notes-col">Note</th></tr>`;
      tbody.innerHTML = rows.map((r) => `<tr><td>${r.season}</td><td>${r.eraGroup}</td><td><strong>${r.partner}</strong></td><td class="num">${r.gp}</td><td class="num">${r.w}</td><td class="num">${r.l}</td><td class="num">${r.t || "—"}</td><td class="num">${r.otl || "—"}</td><td class="num pts-bold">${r.pts}</td><td class="num">${r.ptsPct.toFixed(3)}</td><td class="notes-col">${r.note || (r.madePlayoffs ? "Playoffs" : "")}</td></tr>`).join("");
      tfoot.innerHTML = `<tr><td colspan="3">Totals (${rows.length} seasons · ${po} playoffs)</td><td class="num">${gp}</td><td class="num">${w}</td><td class="num">${l}</td><td class="num">${t}</td><td class="num">${otl}</td><td class="num">${pts}</td><td class="num">${gp ? (pts / (gp * 2)).toFixed(3) : "—"}</td><td></td></tr>`;
    } else if (state.view === "alltime-210") {
      sqlEl.textContent = `SELECT * FROM draft_210_all_time ORDER BY rank_pts ASC;`;
      totalsEl.innerHTML = `<span>All-Time #210 Leaders: <strong>${rows.length}</strong></span><span>Brickley: <strong>#3 PTS / #4 GP</strong></span>`;
      thead.innerHTML = `<tr><th class="num">Rk</th><th>Year</th><th>Player</th><th>Pos</th><th>Team</th><th>Final Pick</th><th class="num">GP</th><th class="num">PTS</th><th class="notes-col">Notes</th></tr>`;
      tbody.innerHTML = rows.map((c) => `<tr><td class="num pts-bold">${c.rank}</td><td>${c.year}</td><td><strong>${c.player}</strong></td><td>${c.pos}</td><td>${c.team}</td><td>${c.isFinalPick ? '<span class="po-tag">Yes</span>' : "No"}</td><td class="num">${c.nhlGp.toLocaleString()}</td><td class="num pts-bold">${c.nhlPts.toLocaleString()}</td><td class="notes-col">${c.note}</td></tr>`).join("");
      tfoot.innerHTML = "";
    } else if (state.view === "final-pick") {
      sqlEl.textContent = `SELECT * FROM final_pick_all_time ORDER BY rank_pts ASC;`;
      totalsEl.innerHTML = `<span>All-Time Final Pick Leaders: <strong>${rows.length}</strong></span><span>Brickley: <strong>#1 U.S.-Born · #3 Modern Era (1979+)</strong></span>`;
      thead.innerHTML = `<tr><th class="num">Rk</th><th>Year</th><th class="num">Pick</th><th>Player</th><th>Pos</th><th>Team</th><th class="num">GP</th><th class="num">PTS</th><th class="notes-col">Notes</th></tr>`;
      tbody.innerHTML = rows.map((c) => `<tr><td class="num pts-bold">${c.rank}</td><td>${c.year}</td><td class="num">#${c.pick}</td><td><strong>${c.player}</strong></td><td>${c.pos}</td><td>${c.team}</td><td class="num">${c.nhlGp.toLocaleString()}</td><td class="num pts-bold">${c.nhlPts.toLocaleString()}</td><td class="notes-col">${c.note}</td></tr>`).join("");
      tfoot.innerHTML = "";
    } else if (state.view === "cohort-210") {
      const gp = rows.reduce((s, r) => s + r.nhlGp, 0);
      sqlEl.textContent = `SELECT * FROM draft_210_cohort ORDER BY draft_year ASC;`;
      totalsEl.innerHTML = `<span>1980s #210 Picks: <strong>${rows.length}</strong></span><span>Total GP: <strong>${gp}</strong></span><span>Brickley Share: <strong>59.9%</strong></span>`;
      thead.innerHTML = `<tr><th>Year</th><th class="num">Rd</th><th class="num">Pick</th><th>Player</th><th>Pos</th><th>Team</th><th class="num">NHL GP</th><th class="notes-col">Note</th></tr>`;
      tbody.innerHTML = rows.map((c) => `<tr><td>${c.year}</td><td class="num">${c.round}</td><td class="num">${c.pick}</td><td>${c.nhlGp > 0 ? "<strong>" + c.player + "</strong>" : c.player}</td><td>${c.pos}</td><td>${c.team}</td><td class="num pts-bold">${c.nhlGp}</td><td class="notes-col">${c.note}</td></tr>`).join("");
      tfoot.innerHTML = `<tr><td colspan="6">1980s Totals (8 of 10 = 0 NHL GP)</td><td class="num">${gp}</td><td></td></tr>`;
    } else if (state.view === "franchise-view") {
      sqlEl.textContent = `SELECT * FROM v_franchise_splits ORDER BY pts DESC;`;
      totalsEl.innerHTML = `<span>Franchises: <strong>${rows.length}</strong></span>`;
      thead.innerHTML = `<tr><th>Team</th><th>Lg</th><th class="num">Rec</th><th class="num">GP</th><th class="num">G</th><th class="num">A</th><th class="num">PTS</th><th class="num">P/GP</th></tr>`;
      tbody.innerHTML = rows.map((r) => `<tr><td><strong>${r.team}</strong></td><td>${r.league}</td><td class="num">${r.records}</td><td class="num">${r.gp || "—"}</td><td class="num">${r.gp ? r.g : "—"}</td><td class="num">${r.gp ? r.a : "—"}</td><td class="num pts-bold">${r.gp ? r.pts : "—"}</td><td class="num">${fmtRate(r.ppg, 3)}</td></tr>`).join("");
      tfoot.innerHTML = "";
    } else {
      sqlEl.textContent = `SELECT * FROM v_league_splits ORDER BY pts DESC;`;
      totalsEl.innerHTML = `<span>Splits: <strong>${rows.length}</strong></span>`;
      thead.innerHTML = `<tr><th>Lg</th><th>Competition</th><th class="num">Rec</th><th class="num">GP</th><th class="num">G</th><th class="num">A</th><th class="num">PTS</th><th class="num">P/GP</th><th class="num">PIM</th></tr>`;
      tbody.innerHTML = rows.map((r) => `<tr><td><strong>${r.league}</strong></td><td>${r.competition}</td><td class="num">${r.seasons}</td><td class="num">${r.gp}</td><td class="num">${r.g}</td><td class="num">${r.a}</td><td class="num pts-bold">${r.pts}</td><td class="num">${fmtRate(r.ppg, 3)}</td><td class="num">${r.pim || "—"}</td></tr>`).join("");
      tfoot.innerHTML = "";
    }
  }

  function renderReferenceTables() {
    document.getElementById("mr-irrelevant-tbody").innerHTML = CAREER_DATA.finalPickAllTime
      .map((c) => {
        const isBrick = c.player === "Andy Brickley";
        return `<tr class="${isBrick ? "row-highlight" : ""}">
          <td class="num pts-bold">${c.rank}</td>
          <td><strong>${c.player}</strong></td>
          <td>${c.year} (#${c.pick})</td>
          <td class="num">${c.nhlGp.toLocaleString()}</td>
          <td class="num pts-bold">${c.nhlPts.toLocaleString()}</td>
          <td class="notes-col">${c.note}</td>
        </tr>`;
      })
      .join("");
    document.getElementById("media-tbody").innerHTML = CAREER_DATA.mediaCredits
      .map((m) => `<tr><td><strong>${m.years}</strong></td><td><strong>${m.program}</strong></td><td>${m.network}</td><td>${m.role}</td><td>${m.recognition}</td><td class="notes-col">${m.details}</td></tr>`)
      .join("");
    const oc = CAREER_DATA.onCourseGuests;
    const totTitles = oc.reduce((s, g) => s + g.majorTitles, 0);
    document.getElementById("oncourse-tbody").innerHTML = oc
      .map((g) => `<tr><td><strong>${g.guest}</strong></td><td>${g.sport}</td><td>${g.affiliation}</td><td class="num pts-bold">${g.majorTitles || "—"}</td><td class="notes-col">${g.accolades}</td></tr>`)
      .join("");
    document.getElementById("oncourse-tfoot").innerHTML = `<tr><td colspan="3">Documented Playing Partners (${oc.length} verified · 2018 New England Emmy)</td><td class="num">${totTitles}</td><td class="notes-col">Per-hole scores &amp; handicaps unarchived in public NESN logs (pending host verification).</td></tr>`;
    document.getElementById("lexicon-tbody").innerHTML = CAREER_DATA.broadcastLexicon
      .map((l) => `<tr><td><strong>“${l.phrase}”</strong></td><td>${l.theme}</td><td>${l.situation}</td><td class="notes-col">${l.meaning}</td></tr>`)
      .join("");
    const honors = CAREER_DATA.honors.filter((h) => {
      if (state.careerMode === "playing") return h.category !== "Broadcasting";
      if (state.careerMode === "broadcast") return h.category === "Broadcasting";
      return true;
    });
    document.getElementById("honors-tbody").innerHTML = honors
      .map((h) => `<tr><td><strong>${h.year}</strong></td><td>${h.category}</td><td><strong>${h.title}</strong></td><td>${h.organization}</td><td class="notes-col">${h.details}</td></tr>`)
      .join("");
    document.getElementById("roots-tbody").innerHTML = CAREER_DATA.amateurRoots
      .map((r) => `<tr><td><strong>${r.years}</strong></td><td>${r.level}</td><td><strong>${r.organization}</strong></td><td>${r.location}</td><td class="notes-col">${r.details}</td></tr>`)
      .join("");
    const eras = CAREER_DATA.notableEras.filter((e) => {
      if (state.careerMode === "playing") return e.id !== "era-nesn";
      if (state.careerMode === "broadcast") return e.id === "era-nesn";
      return true;
    });
    document.getElementById("eras-tbody").innerHTML = eras
      .map((e) => `<tr><td><strong>${e.years}</strong></td><td>${e.team}</td><td><strong>${e.headline}</strong></td><td>${e.legends}</td><td class="notes-col">${e.context}</td></tr>`)
      .join("");
    document.getElementById("tx-tbody").innerHTML = CAREER_DATA.transactions
      .map((t) => `<tr><td><strong>${t.date}</strong></td><td>${t.type}</td><td><strong>${t.team}</strong></td><td class="notes-col">${t.details}</td></tr>`)
      .join("");
    document.getElementById("family-tbody").innerHTML = CAREER_DATA.familyLineage
      .map((f) => `<tr><td><strong>${f.name}</strong></td><td>${f.relation}</td><td>${f.sport}</td><td>${f.era}</td><td class="notes-col">${f.highlights}</td></tr>`)
      .join("");
    document.getElementById("prov-tbody").innerHTML = CAREER_DATA.dataProvenance
      .map((p) => `<tr><td><code>${p.table}</code></td><td><strong>${p.status}</strong></td><td>${p.sources}</td><td class="notes-col">${p.methodology}</td></tr>`)
      .join("");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  function exportCSV() {
    const rows = getActiveRows();
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => { const v = r[k] ?? ""; return typeof v === "string" ? `"${v.replace(/"/g, '""')}"` : v; }).join(","))].join("\n");
    downloadFile(`andy-brickley-${state.view}.csv`, csv, "text/csv;charset=utf-8;");
  }

  function exportJSON() {
    downloadFile("andy-brickley-database.json", JSON.stringify(CAREER_DATA, null, 2), "application/json;charset=utf-8;");
  }

  function resetFilters() {
    state.competition = "ALL"; state.league = "ALL"; state.team = "ALL"; state.minPpg = 0; state.search = "";
    document.getElementById("db-search").value = "";
    document.getElementById("comp-select").value = "ALL";
    document.getElementById("league-select").value = "ALL";
    document.getElementById("team-filter").value = "ALL";
  }

  function bindEvents() {
    document.getElementById("career-mode-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".career-tab");
      if (!btn) return;
      applyCareerMode(btn.dataset.mode);
    });

    const accTabs = document.getElementById("accuracy-mode-tabs");
    if (accTabs) {
      accTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".owid-tab");
        if (!btn) return;
        accTabs.querySelectorAll(".owid-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.accuracyMode = btn.dataset.mode;
        renderAccuracyChart();
      });
    }

    document.getElementById("cohort-mode-tabs").addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      document.querySelectorAll("#cohort-mode-tabs a").forEach((el) => el.classList.remove("active"));
      a.classList.add("active");
      state.cohortMode = a.dataset.mode;
      renderCohortChart();
    });

    document.getElementById("ts-mode-tabs").addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      document.querySelectorAll("#ts-mode-tabs a").forEach((el) => el.classList.remove("active"));
      a.classList.add("active");
      state.tsMode = a.dataset.mode;
      renderTimeSeries();
    });

    document.getElementById("preset-links").addEventListener("click", (e) => {
      const a = e.target.closest("a.preset-tab");
      if (!a) return;
      e.preventDefault();
      document.querySelectorAll("#preset-links a.preset-tab").forEach((el) => el.classList.remove("active"));
      a.classList.add("active");
      const p = a.dataset.preset;
      resetFilters();
      if (p === "all-playing") state.view = "playing";
      else if (p === "bruins") { state.view = "playing"; state.team = "Boston Bruins"; document.getElementById("team-filter").value = "Boston Bruins"; }
      else if (p === "playoffs") { state.view = "playing"; state.competition = "Playoffs"; document.getElementById("comp-select").value = "Playoffs"; }
      else if (p === "unh") { state.view = "playing"; state.league = "NCAA"; document.getElementById("league-select").value = "NCAA"; }
      else if (p === "ppg1") { state.view = "playing"; state.minPpg = 1.0; state.sortKey = "ppg"; state.sortDir = "desc"; }
      else state.view = p;
      renderWorkbench();
    });

    document.getElementById("db-search").addEventListener("input", (e) => { state.search = e.target.value; renderWorkbench(); });
    document.getElementById("comp-select").addEventListener("change", (e) => { state.competition = e.target.value; state.minPpg = 0; renderWorkbench(); });
    document.getElementById("league-select").addEventListener("change", (e) => { state.league = e.target.value; state.minPpg = 0; renderWorkbench(); });
    document.getElementById("team-filter").addEventListener("change", (e) => { state.team = e.target.value; state.minPpg = 0; renderWorkbench(); });

    document.getElementById("export-csv-btn").addEventListener("click", exportCSV);
    document.getElementById("top-export-csv").addEventListener("click", (e) => { e.preventDefault(); exportCSV(); });
    document.getElementById("export-json-btn").addEventListener("click", exportJSON);
    document.getElementById("hero-export-json").addEventListener("click", (e) => { e.preventDefault(); exportJSON(); });
    // Auto-open collapsible archive rows when deep-linked (#sec-playing, #sec-honors, etc.)
    const openDetailsFromHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return;
      const target = document.getElementById(id);
      if (target && target.tagName && target.tagName.toLowerCase() === "details") {
        target.open = true;
      }
    };
    window.addEventListener("hashchange", openDetailsFromHash);
    const jumpRaw = document.getElementById("jump-raw-data");
    if (jumpRaw) {
      jumpRaw.addEventListener("click", () => {
        const det = document.getElementById("sec-playing");
        if (det) det.open = true;
      });
    }
    openDetailsFromHash();
  }

  renderSummaryBox();
  renderNotes();
  renderAccuracyChart();
  renderCohortChart();
  renderPaceChart();
  renderAgingChart();
  renderSplitsChart();
  renderEraChart();
  renderPartnerChart();
  renderPlaymakerChart();
  renderSweaterChart();
  renderDisciplineChart();
  renderShootingChart();
  renderLongevityChart();
  renderHeatmapChart();
  renderBruinsTimeline();
  renderTimeSeries();
  renderGantt();
  populateTeams();
  applyCareerMode("playing");
  bindEvents();
  bindOwidTooltips();
})();
