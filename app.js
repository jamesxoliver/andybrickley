// Andy Brickley Career Archive | Stripe × Boston Interactive ECharts & SQL Workbench Engine

(function () {
  const state = {
    careerMode: "playing", // 'playing' | 'broadcast'
    accuracyMode: "bellcurve", // 'bellcurve' | 'seasons' | 'splits'
    compareStar: "",
    cohortMode: "finalpick", // 'finalpick' | 'alltime' | '1980s'
    bcCalMode: "day", // 'day' | 'month'
    plCalMode: "day", // 'day' | 'month'
    winSwingMode: "swing", // 'swing' | 'clutch'
    restRevMode: "rest", // 'rest' | 'revenge'
    bcScorersMode: "goals", // 'goals' | 'goalies'
    view: "playing",
    search: "",
    competition: "ALL",
    league: "ALL",
    team: "ALL",
    minPpg: 0,
    sortKey: "startYear",
    sortDir: "asc",
  };

  const T = {
    ink: "#1d1d1f",
    body: "#48515e",
    muted: "#6e7785",
    darkBody: "#adbdcc",
    darkMuted: "#7c8ca1",
    gold: "#ffb81c",
    amber: "#b87c00",
    blue: "#475569",
    blueBright: "#94a3b8",
    gridLight: "rgba(15, 23, 42, 0.05)",
    gridDark: "rgba(255, 255, 255, 0.09)",
    font: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif',
  };

  function makeGlassGradient(color, isHoriz) {
    if (typeof color !== "string" || typeof echarts === "undefined") return null;
    const c = color.toLowerCase();
    const x2 = isHoriz ? 1 : 0;
    const y2 = isHoriz ? 0 : 1;
    if (c === "#ffb81c" || c === "#f59e0b") {
      return {
        color: new echarts.graphic.LinearGradient(0, 0, x2, y2, isHoriz
          ? [{ offset: 0, color: "rgba(255, 184, 28, 0.62)" }, { offset: 1, color: "rgba(255, 196, 54, 0.96)" }]
          : [{ offset: 0, color: "rgba(255, 196, 54, 0.96)" }, { offset: 1, color: "rgba(255, 184, 28, 0.56)" }]
        ),
        borderColor: "rgba(217, 148, 0, 0.55)",
        borderWidth: 1,
      };
    }
    if (c === "#0d131a" || c === "#1d1d1f" || c === "#111827") {
      return {
        color: new echarts.graphic.LinearGradient(0, 0, x2, y2, isHoriz
          ? [{ offset: 0, color: "rgba(29, 29, 31, 0.62)" }, { offset: 1, color: "rgba(29, 29, 31, 0.90)" }]
          : [{ offset: 0, color: "rgba(29, 29, 31, 0.90)" }, { offset: 1, color: "rgba(29, 29, 31, 0.58)" }]
        ),
        borderColor: "rgba(29, 29, 31, 0.22)",
        borderWidth: 1,
      };
    }
    if (c === "#475569" || c === "#64748b") {
      return {
        color: new echarts.graphic.LinearGradient(0, 0, x2, y2, isHoriz
          ? [{ offset: 0, color: "rgba(71, 85, 105, 0.48)" }, { offset: 1, color: "rgba(71, 85, 105, 0.80)" }]
          : [{ offset: 0, color: "rgba(71, 85, 105, 0.80)" }, { offset: 1, color: "rgba(71, 85, 105, 0.45)" }]
        ),
        borderColor: "rgba(71, 85, 105, 0.24)",
        borderWidth: 1,
      };
    }
    if (c === "#94a3b8" || c.startsWith("rgba(13, 19, 26, 0.2") || c.startsWith("rgba(148, 163, 184")) {
      return {
        color: new echarts.graphic.LinearGradient(0, 0, x2, y2, isHoriz
          ? [{ offset: 0, color: "rgba(148, 163, 184, 0.26)" }, { offset: 1, color: "rgba(148, 163, 184, 0.54)" }]
          : [{ offset: 0, color: "rgba(148, 163, 184, 0.54)" }, { offset: 1, color: "rgba(148, 163, 184, 0.24)" }]
        ),
        borderColor: "rgba(148, 163, 184, 0.35)",
        borderWidth: 1,
      };
    }
    return null;
  }

  function applyLiquidGlassOption(opt) {
    if (!opt || !Array.isArray(opt.series)) return opt;
    const yAx = Array.isArray(opt.yAxis) ? opt.yAxis[0] : opt.yAxis;
    const isHoriz = !!(yAx && yAx.type === "category");

    opt.series.forEach((s) => {
      if (!s) return;
      if (s.type === "bar") {
        if (s.itemStyle && typeof s.itemStyle.color === "string") {
          const g = makeGlassGradient(s.itemStyle.color, isHoriz);
          if (g) Object.assign(s.itemStyle, g);
        }
        if (Array.isArray(s.data)) {
          s.data.forEach((d) => {
            if (d && typeof d === "object" && d.itemStyle && typeof d.itemStyle.color === "string") {
              const g = makeGlassGradient(d.itemStyle.color, isHoriz);
              if (g) Object.assign(d.itemStyle, g);
            }
          });
        }
      } else if (s.type === "line" && s.smooth && !s.areaStyle && typeof echarts !== "undefined") {
        s.areaStyle = {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(29, 29, 31, 0.08)" },
            { offset: 1, color: "rgba(29, 29, 31, 0.00)" },
          ]),
        };
      }
    });
    return opt;
  }

  const fmtNum = (n) => (n === null || n === undefined ? "-" : n.toLocaleString());
  const fmtRate = (n, d = 3) => (n === null || n === undefined ? "-" : Number(n).toFixed(d));
  const isMobile = () => window.innerWidth < 680;

  // ECharts instance registry with automatic ResizeObserver
  const chartMap = new Map();
  const resizeObs = typeof ResizeObserver !== "undefined"
    ? new ResizeObserver((entries) => {
        entries.forEach((entry) => {
          const inst = chartMap.get(entry.target.id);
          if (inst && entry.contentRect.width > 0) inst.resize();
        });
      })
    : null;

  function getChart(id) {
    const el = document.getElementById(id);
    if (!el || typeof echarts === "undefined") return null;
    if (el.closest("[hidden]") || el.offsetWidth === 0) return null;
    if (chartMap.has(id)) return chartMap.get(id);
    const inst = echarts.init(el, null, { renderer: "svg" });
    const origSetOption = inst.setOption.bind(inst);
    inst.setOption = (option, ...rest) => origSetOption(applyLiquidGlassOption(option), ...rest);
    chartMap.set(id, inst);
    if (resizeObs) resizeObs.observe(el);
    return inst;
  }

  function resizeVisibleCharts() {
    requestAnimationFrame(() => {
      chartMap.forEach((inst, id) => {
        const el = document.getElementById(id);
        if (el && el.offsetWidth > 0) inst.resize();
      });
    });
  }

  function stripeTooltip(dark = false) {
    return {
      confine: true,
      backgroundColor: dark ? "rgba(29, 29, 31, 0.92)" : "rgba(255, 255, 255, 0.92)",
      borderColor: dark ? "rgba(255, 255, 255, 0.16)" : "rgba(15, 23, 42, 0.09)",
      borderWidth: 1,
      padding: [10, 14],
      extraCssText: dark
        ? "border-radius: 16px; backdrop-filter: blur(22px) saturate(180%); -webkit-backdrop-filter: blur(22px) saturate(180%); box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 14px 34px rgba(0,0,0,0.34);"
        : "border-radius: 16px; backdrop-filter: blur(22px) saturate(185%); -webkit-backdrop-filter: blur(22px) saturate(185%); box-shadow: inset 0 1px 0 rgba(255,255,255,0.98), 0 14px 34px -8px rgba(15,23,42,0.18);",
      textStyle: {
        color: dark ? "#ffffff" : T.ink,
        fontFamily: T.font,
        fontSize: 12.5,
      },
    };
  }

  // 1. HERO RAIL KPIs (4 Crisp Single-Line Metrics with 2px Gold Ticks)
  function renderHeroKpis() {
    const el = document.getElementById("hero-rail-kpis");
    if (!el) return;
    const allTotals = sumPlaying(CAREER_DATA.playingRecords);
    const bb = CAREER_DATA.splits.allBruinsBooth;
    const je = CAREER_DATA.partnerSplits.find((p) => p.eraGroup.includes("Jack Edwards"));

    const items =
      state.careerMode === "playing"
        ? [
            { label: "NHL Shooting Percentile", val: "95th", note: "17% S% (#83 of 1,635 forwards)" },
            { label: "NHL Career Points", val: "222", note: "385 GP · 82G · 140A (+17 PO GP)" },
            { label: "All-Levels Career Points", val: allTotals.pts.toLocaleString(), note: `${allTotals.gp} GP · ${(allTotals.pts / allTotals.gp).toFixed(3)} P/GP` },
            { label: "Peak 82-Game Pace", val: "96.3", note: "1991–92 BOS (27 PTS in 23 GP)" },
          ]
        : [
            { label: "Bruins Booth Seasons", val: "30", note: "Longest-tenured Bruins TV analyst" },
            { label: "Jack Edwards Era PTS%", val: `.${Math.round(je.ptsPct * 1000)}`, note: `${je.w}-${je.l}-${je.otl} across 19 seasons` },
            { label: "Bruins Franchise Share", val: `~${CAREER_DATA.splits.bruinsHistoryPct}%`, note: "2,182+ games played or called" },
            { label: "Playoff Appearances", val: `${bb.playoffAppearances}`, note: "2011 Cup · 3 Finals · 3 Pres. Trophies" },
          ];

    el.innerHTML = items
      .map(
        (k) => `<div class="rail-kpi">
          <div class="kpi-tick-label">${k.label}</div>
          <div class="kpi-num">${k.val}</div>
          <div class="kpi-note">${k.note}</div>
        </div>`
      )
      .join("");
  }

  // 2. HERO LIVE SCRUBBABLE PREVIEW WINDOW
  function renderHeroPreview() {
    const chart = getChart("chart-hero-preview");
    if (!chart) return;

    const lbl = document.getElementById("hero-win-label");
    const rk = document.getElementById("hero-readout-k");
    const rv = document.getElementById("hero-readout-v");
    const rb = document.getElementById("hero-readout-badge");
    const foot = document.getElementById("hero-win-foot");

    chart.off("updateAxisPointer");
    chart.off("globalout");

    // Broadcast Hero Live Preview: 30-Season Bruins PTS%
    const data = CAREER_DATA.bruinsBoothRecord;
    const defaultBc = () => {
      if (lbl) lbl.textContent = "Boston Bruins 30-Season PTS% by Broadcast Era";
      if (rk) rk.textContent = "Jack Edwards Era (19 Seasons)";
      if (rv) rv.textContent = ".627";
      if (rb) rb.textContent = "840–464–182 (2011 Cup)";
      if (foot) foot.textContent = "Scrub any season from 1996–97 to 2025–26. Dashed line marks .500; vertical dividers mark broadcast partner eras.";
    };
    defaultBc();

    chart.setOption({
      animationDuration: 550,
      grid: { left: 16, right: 16, top: 28, bottom: 26 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: T.gold, width: 1.5, type: "dashed" } },
        showContent: false,
      },
      xAxis: {
        type: "category",
        data: data.map((d) => d.season.slice(0, 4)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: T.muted, fontSize: 10, interval: 5, fontFamily: T.font },
      },
      yAxis: { type: "value", min: 0.35, max: 0.86, show: false },
      series: [
        {
          type: "line",
          smooth: 0.3,
          symbol: "circle",
          symbolSize: 5,
          showSymbol: false,
          data: data.map((d) => d.ptsPct),
          lineStyle: { color: T.ink, width: 2.2 },
          itemStyle: { color: T.gold, borderColor: T.ink, borderWidth: 1.5 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(255, 184, 28, 0.32)" },
              { offset: 1, color: "rgba(255, 184, 28, 0.02)" },
            ]),
          },
          markArea: {
            silent: true,
            label: { color: T.muted, fontSize: 9.5, fontWeight: 600, position: "insideTop", distance: 4 },
            data: [
              [{ name: "WBZ", xAxis: "1996", itemStyle: { color: "rgba(13,19,26,0.02)" } }, { xAxis: "2000" }],
              [{ name: "Arnold", xAxis: "2000", itemStyle: { color: "rgba(13,19,26,0.04)" } }, { xAxis: "2005" }],
              [{ name: "Jack Edwards Era", xAxis: "2005", itemStyle: { color: "rgba(255,184,28,0.07)" }, label: { color: T.amber } }, { xAxis: "2024" }],
              [{ name: "Sirott", xAxis: "2024", itemStyle: { color: "rgba(13,19,26,0.02)" } }, { xAxis: "2025" }],
            ],
          },
          markLine: {
            symbol: "none",
            silent: true,
            data: [
              {
                yAxis: 0.500,
                lineStyle: { color: "rgba(13,19,26,0.35)", width: 1.2, type: "dashed" },
                label: { formatter: ".500", color: T.ink, fontSize: 9.5, fontWeight: 700, position: "insideEndTop", backgroundColor: "rgba(255,255,255,0.88)", padding: [1, 4], borderRadius: 4 },
              },
              { xAxis: "2000", lineStyle: { color: "rgba(13,19,26,0.16)", width: 1, type: "solid" }, label: { show: false } },
              { xAxis: "2005", lineStyle: { color: "rgba(181,122,0,0.45)", width: 1.2, type: "solid" }, label: { show: false } },
              { xAxis: "2024", lineStyle: { color: "rgba(13,19,26,0.16)", width: 1, type: "solid" }, label: { show: false } },
            ],
          },
        },
      ],
    }, true);

    chart.on("updateAxisPointer", (evt) => {
      const info = evt.axesInfo && evt.axesInfo[0];
      if (!info) return;
      const d = data[info.value];
      if (!d) return;
      const rec = d.t > 0 ? `${d.w}-${d.l}-${d.t}T` : `${d.w}-${d.l}-${d.otl}`;
      rk.textContent = `${d.season} (${d.partner})`;
      rv.textContent = d.ptsPct.toFixed(3);
      rb.textContent = `${rec} (${d.pts} PTS)`;
    });
    chart.on("globalout", defaultBc);
  }

  // 3. LEAD PLAYING CHART: Shooting Accuracy Precision Lab (Bell Curve / By Season / Splits)
  const STAR_BENCHMARKS = {
    "David Pastrnak": { sPct: 14, g: 431, shots: 3172 },
    "Patrice Bergeron": { sPct: 11, g: 427, shots: 3974 },
    "Brad Marchand": { sPct: 15, g: 453, shots: 2979 },
    "Connor McDavid": { sPct: 15, g: 433, shots: 2816 },
    "Auston Matthews": { sPct: 15, g: 444, shots: 2872 },
    "Nathan MacKinnon": { sPct: 11, g: 430, shots: 3913 },
    "Alex Ovechkin": { sPct: 13, g: 932, shots: 7157 },
    "Sidney Crosby": { sPct: 15, g: 665, shots: 4537 },
    "Brett Hull": { sPct: 15, g: 741, shots: 4876 },
    "Wayne Gretzky": { sPct: 18, g: 894, shots: 5088 },
    "Mario Lemieux": { sPct: 19, g: 690, shots: 3633 },
  };

  function getSelectedStar() {
    return state.compareStar && STAR_BENCHMARKS[state.compareStar]
      ? { name: state.compareStar, ...STAR_BENCHMARKS[state.compareStar] }
      : null;
  }

  function updateStarCompareReadout() {
    const cmpOut = document.getElementById("star-compare-readout");
    if (!cmpOut) return;
    const selStar = getSelectedStar();
    if (!selStar) {
      cmpOut.textContent = "";
      return;
    }
    const diff = 17 - selStar.sPct;
    const verdict = diff > 0
      ? `<em>Brickley +${diff}% higher</em> (17% vs. ${selStar.sPct}%)`
      : diff < 0
        ? `<em>Within ${Math.abs(diff)}% of ${selStar.name.split(" ").slice(-1)[0]}</em> (17% vs. ${selStar.sPct}%)`
        : `<em>Tied at 17%</em>`;
    cmpOut.innerHTML = `${verdict}, ${selStar.g}G on ${selStar.shots.toLocaleString()} SOG`;
  }

  function buildBellMarkLines() {
    const selStar = getSelectedStar();
    const lines = [
      {
        xAxis: "12%",
        lineStyle: { color: T.muted, width: 1.2, type: "dashed" },
        label: { formatter: "Median 12%", color: T.muted, fontSize: 10, fontWeight: 600, position: "end", distance: 6 },
      },
      {
        xAxis: "17%",
        lineStyle: { color: T.amber, width: 2.2, type: "solid" },
        label: {
          formatter: isMobile() ? "Brickley 17%\n95th percentile" : "Andy Brickley (17%)\n95th percentile (Top 5%)",
          color: T.ink,
          backgroundColor: "rgba(255, 184, 28, 0.24)",
          borderColor: T.gold,
          borderWidth: 1,
          borderRadius: 6,
          padding: isMobile() ? [3, 6] : [4, 8],
          fontWeight: 700,
          fontSize: isMobile() ? 10 : 11,
          position: "end",
        },
      },
    ];

    if (selStar) {
      lines.push({
        xAxis: `${selStar.sPct}%`,
        lineStyle: { color: T.blue, width: 2.2, type: "solid" },
        label: {
          formatter: `${selStar.name.split(" ").slice(-1)[0]} (${selStar.sPct}%)`,
          color: "#ffffff",
          backgroundColor: T.blue,
          borderRadius: 6,
          padding: [4, 8],
          fontWeight: 700,
          fontSize: 10.5,
          position: "end",
          distance: selStar.sPct === 18 ? 30 : 8,
        },
      });
    } else if (!isMobile()) {
      lines.push(
        {
          xAxis: "13%",
          lineStyle: { color: "rgba(100,116,139,0.28)", width: 1, type: "dotted" },
          label: { formatter: "Ovechkin 13%", color: "#64748b", fontSize: 10, position: "insideMiddleTop" },
        },
        {
          xAxis: "15%",
          lineStyle: { color: "rgba(100,116,139,0.28)", width: 1, type: "dotted" },
          label: { formatter: "Hull 15%", color: "#64748b", fontSize: 10, position: "insideMiddleTop" },
        },
        {
          xAxis: "18%",
          lineStyle: { color: T.blue, width: 1.2, type: "dotted" },
          label: { formatter: "Gretzky 18%", color: T.blue, fontSize: 10.5, fontWeight: 600, position: "insideMiddleTop" },
        }
      );
    }
    return lines;
  }

  function renderAccuracyChart() {
    const chart = getChart("chart-accuracy");
    const acc = CAREER_DATA.shootingAccuracy;
    if (!chart || !acc) return;

    const titleEl = document.getElementById("acc-card-title");
    const subEl = document.getElementById("acc-card-sub");
    const cmpBar = document.getElementById("star-compare-bar");
    if (cmpBar) cmpBar.style.display = state.accuracyMode === "bellcurve" ? "flex" : "none";

    if (state.accuracyMode === "bellcurve") {
      titleEl.textContent = "All-Time NHL Forward Shooting Percentage Distribution";
      subEl.textContent = "Real 1%-bin histogram and smoothed bell curve across all 1,635 NHL forwards (≥400 SOG). Gold right tail marks the top 5%.";
      updateStarCompareReadout();

      let cum = 0;
      const topShare = acc.bins.map((b) => {
        const t = Math.round(100 - (cum / acc.cohortN) * 100);
        cum += b.count;
        return t;
      });
      const pdf = (x) => (acc.cohortN / (acc.std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - acc.mean) / acc.std, 2));

      chart.setOption({
        animationDuration: 550,
        grid: { left: 46, right: 24, top: 44, bottom: 38 },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "line", lineStyle: { color: T.blue, width: 1.4, type: "dashed" } },
          formatter: (params) => {
            const idx = params[0].dataIndex;
            const b = acc.bins[idx];
            return `<div style="font-weight:700;margin-bottom:3px;">${b.bin}.0% – ${b.bin}.9% Shooting Accuracy</div>
                    <div><strong>${b.count}</strong> NHL forwards (≥400 SOG)</div>
                    <div style="color:${T.muted};margin-top:2px;">Top <strong>${topShare[idx]}%</strong> of all-time NHL forwards</div>`;
          },
        },
        xAxis: {
          type: "category",
          data: acc.bins.map((b) => `${b.bin}%`),
          axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
          axisTick: { show: false },
          axisLabel: { color: T.muted, fontSize: 11, fontFamily: T.font },
        },
        yAxis: {
          type: "value",
          name: "NHL Forwards",
          nameTextStyle: { color: T.muted, fontSize: 11, padding: [0, 0, 4, 16] },
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
          axisLabel: { color: T.muted, fontSize: 11, fontFamily: T.font },
        },
        series: [
          {
            name: "Forwards in Bin",
            type: "bar",
            barWidth: "74%",
            data: acc.bins.map((b) => ({
              value: b.count,
              itemStyle: {
                color: b.bin >= 17 ? "rgba(255, 184, 28, 0.55)" : "rgba(2, 132, 199, 0.16)",
                borderRadius: [5, 5, 0, 0],
              },
            })),
            emphasis: {
              focus: "none",
              itemStyle: { color: T.gold },
            },
          },
          {
            name: "Bell Curve",
            type: "line",
            smooth: 0.45,
            symbol: "none",
            data: acc.bins.map((b) => Math.round(pdf(b.bin + 0.5))),
            lineStyle: { color: T.ink, width: 2.5 },
            markLine: {
              symbol: "none",
              silent: true,
              animationDuration: 240,
              data: buildBellMarkLines(),
            },
          },
        ],
      }, true);
      return;
    }

    if (state.accuracyMode === "seasons") {
      titleEl.textContent = "Season-by-Season NHL Shooting Accuracy (1982–1993)";
      subEl.textContent = "Three 20%+ seasons in Bruins Gold, peaking at 36% (10 goals on 28 shots) with Boston in 1991–92.";

      chart.setOption({
        animationDuration: 550,
        grid: { left: 46, right: 24, top: 38, bottom: 42 },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (params) => {
            const r = acc.bySeason[params[0].dataIndex];
            return `<div style="font-weight:700;margin-bottom:3px;">${r.season} · ${r.team}</div>
                    <div><strong>${Math.round(r.sPct)}%</strong> Shooting Percentage</div>
                    <div style="color:${T.muted};margin-top:2px;">${r.g} goals on ${r.shots} shots in ${r.gp} GP</div>`;
          },
        },
        xAxis: {
          type: "category",
          data: acc.bySeason.map((r) => `${r.season}\n${r.team}`),
          axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
          axisTick: { show: false },
          axisLabel: { color: T.body, fontSize: 11, fontFamily: T.font },
        },
        yAxis: {
          type: "value",
          max: 40,
          axisLabel: { formatter: "{value}%", color: T.muted, fontSize: 11 },
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
        },
        series: [
          {
            type: "bar",
            barWidth: "54%",
            data: acc.bySeason.map((r) => ({
              value: r.sPct,
              itemStyle: {
                color: r.sPct >= 20 ? T.gold : r.sPct >= 14 ? T.ink : "#94a3b8",
                borderRadius: [6, 6, 0, 0],
              },
            })),
            label: { show: true, position: "top", formatter: (p) => `${Math.round(p.value)}%`, fontSize: 11, fontWeight: 700, color: T.ink },
            markLine: {
              symbol: "none",
              silent: true,
              lineStyle: { color: T.blue, width: 1.4, type: "dashed" },
              label: { formatter: "NHL Median 12%", color: T.blue, fontWeight: 600, fontSize: 10.5, position: "insideEndTop", backgroundColor: "rgba(255,255,255,0.92)", padding: [2, 5], borderRadius: 4 },
              data: [{ yAxis: 11.95 }],
            },
          },
        ],
      }, true);
      return;
    }

    // Mode 3: By Franchise & Home vs. Road
    titleEl.textContent = "Shooting Accuracy by NHL Franchise & Home vs. Road";
    subEl.textContent = "Even sharper away from home (18% Road S% vs. 16% Home S%) and above 16% for PIT, BOS, and NJD.";
    const splits = [
      { name: "All-Time NHL Median", val: 11.95, sub: "1,635 forwards (≥400 SOG)", color: "#cbd5e1" },
      { name: "NHL Home Games", val: 16.02, sub: "41G / 256 SOG (191 GP · 101 PTS)", color: T.blue },
      { name: "New Jersey Devils", val: 16.38, sub: "19G / 116 SOG (96 GP)", color: T.blue },
      { name: "Boston Bruins", val: 16.59, sub: "37G / 223 SOG (177 GP)", color: T.gold },
      { name: "NHL Road Games", val: 17.98, sub: "41G / 228 SOG (194 GP · 121 PTS)", color: T.gold },
      { name: "Pittsburgh Penguins", val: 18.80, sub: "25G / 133 SOG (95 GP)", color: T.ink },
    ];
    chart.setOption({
      animationDuration: 550,
      grid: { left: 10, right: 48, top: 20, bottom: 28, containLabel: true },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p) => {
          const s = splits[p[0].dataIndex];
          return `<div style="font-weight:700;">${s.name}</div><div><strong>${Math.round(s.val)}%</strong> S%</div><div style="color:${T.muted};">${s.sub}</div>`;
        },
      },
      xAxis: {
        type: "value",
        max: 21,
        axisLabel: { formatter: "{value}%", color: T.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: splits.map((s) => s.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: T.ink, fontSize: 12, fontWeight: 600, fontFamily: T.font },
      },
      series: [
        {
          type: "bar",
          barWidth: 20,
          data: splits.map((s) => ({ value: s.val, itemStyle: { color: s.color, borderRadius: [0, 6, 6, 0] } })),
          label: { show: true, position: "right", formatter: (p) => `${Math.round(p.value)}%`, fontSize: 11.5, fontWeight: 700, color: T.ink },
        },
      ],
    }, true);
  }

  // 4. LEAD BROADCAST CHART: 30-Season Bruins Booth Calendar Heatmap
  function renderHeatmapChart() {
    const chart = getChart("chart-heatmap");
    const el = document.getElementById("chart-heatmap");
    if (!chart || !el) return;
    const isNarrow = el.clientWidth > 0 && el.clientWidth < 680;
    const cols = isNarrow ? 5 : 10;
    const rows = isNarrow ? 6 : 3;

    const map = new Map(CAREER_DATA.bruinsBoothRecord.map((r) => [r.startYear, r]));
    const data = [];
    for (let i = 0; i < 30; i++) {
      const yr = 1996 + i;
      const col = i % cols;
      const row = (rows - 1) - Math.floor(i / cols);
      if (yr === 2004) {
        data.push({
          value: [col, row, 0],
          shortYr: "'04–05",
          badge: "",
          ptsLabel: "Lockout",
          tip: "<strong>2004–05</strong><br/>NHL Lockout (Season Cancelled)",
          itemStyle: { color: "#f1f5f9", borderColor: "#ffffff", borderWidth: 5, borderRadius: 10 },
          label: { color: "#64748b" },
        });
        continue;
      }
      const r = map.get(yr);
      let code = r.madePlayoffs ? 2 : 1;
      let badge = "";
      let bg = r.madePlayoffs ? "#0d131a" : "#eef2f6";
      let fg = r.madePlayoffs ? "#ffffff" : "#425263";
      if (r.season === "2010–11") { code = 5; badge = "CUP"; bg = T.gold; fg = T.ink; }
      else if (r.season === "2012–13" || r.season === "2018–19") { code = 4; badge = "SCF"; bg = "#fde68a"; fg = T.ink; }
      else if (r.season === "2013–14" || r.season === "2019–20" || r.season === "2022–23") { code = 3; badge = "PRES"; bg = "#dbeafe"; fg = "#0c4a6e"; }

      const rec = r.t > 0 ? `${r.w}-${r.l}-${r.t}T` : `${r.w}-${r.l}-${r.otl}`;
      const ptsStr = r.ptsPct.toFixed(3).replace(/^0/, "");
      data.push({
        value: [col, row, code],
        shortYr: `'${String(yr).slice(2)}–${String(yr + 1).slice(2)}`,
        badge,
        ptsLabel: badge ? `${badge} ${ptsStr}` : ptsStr,
        tip: `<div style="font-weight:700;">${r.season} · ${r.partner}</div><div><strong>${rec}</strong> (${r.pts} PTS · ${ptsStr})</div>${r.note ? `<div style="color:${T.amber};margin-top:2px;">${r.note}</div>` : ""}`,
        itemStyle: { color: bg, borderRadius: 10, borderColor: "#ffffff", borderWidth: 5 },
        label: { color: fg },
      });
    }

    chart.setOption({
      animationDuration: 450,
      grid: { left: 4, right: 4, top: 6, bottom: 6 },
      tooltip: {
        ...stripeTooltip(false),
        formatter: (p) => p.data.tip,
      },
      xAxis: { type: "category", data: Array.from({ length: cols }, (_, k) => k), show: false },
      yAxis: { type: "category", data: Array.from({ length: rows }, (_, k) => k), show: false },
      series: [
        {
          type: "heatmap",
          data,
          label: {
            show: true,
            formatter: (p) => `${p.data.shortYr}\n${p.data.ptsLabel}`,
            fontFamily: T.font,
            fontSize: isNarrow ? 10.5 : 11,
            fontWeight: 600,
            lineHeight: 16,
          },
          emphasis: {
            itemStyle: { shadowBlur: 12, shadowColor: "rgba(13, 19, 26, 0.22)" },
          },
        },
      ],
    }, true);
  }

  // 5. OBSIDIAN PLAYING CHART: Mr. Irrelevant / #210 Cohort (Dark Theme)
  function renderCohortChart() {
    const chart = getChart("chart-cohort");
    if (!chart) return;

    const titleEl = document.getElementById("cohort-card-title");
    const subEl = document.getElementById("cohort-card-sub");

    let items = [];
    let unit = "PTS";
    if (state.cohortMode === "finalpick") {
      titleEl.textContent = "All-Time NHL Final Draft Picks: Career Points";
      subEl.textContent = "Only 4 final-overall picks since 1963 have reached 200 NHL points. Brickley is #1 all-time among Americans.";
      items = [...CAREER_DATA.finalPickAllTime].reverse().map((d) => ({
        name: `${d.player} ('${String(d.year).slice(2)})`,
        val: d.nhlPts,
        isBrick: d.player === "Andy Brickley",
        tip: `<div style="font-weight:700;">#${d.rank} ${d.player} (${d.year} #${d.pick} ${d.team})</div><div><strong>${d.nhlPts} PTS</strong> in ${d.nhlGp} GP</div><div style="color:${T.darkBody};">${d.note || ""}</div>`,
      }));
    } else if (state.cohortMode === "alltime") {
      titleEl.textContent = "All-Time NHL #210 Draft Picks: Career Points";
      subEl.textContent = "Over 80% of 210th overall picks never played an NHL game. Brickley ranks #3 all-time behind Taylor & Zetterberg.";
      items = [...CAREER_DATA.draft210AllTime].reverse().map((d) => ({
        name: `${d.player} ('${String(d.year).slice(2)})`,
        val: d.nhlPts,
        isBrick: d.player === "Andy Brickley",
        isBeers: d.player === "Bob Beers",
        tip: `<div style="font-weight:700;">#${d.rank} ${d.player} (${d.year} ${d.team})</div><div><strong>${d.nhlPts.toLocaleString()} PTS</strong> in ${d.nhlGp} GP</div>`,
      }));
    } else {
      titleEl.textContent = "1980s Pick #210 Peer Cohort: Career NHL Games";
      subEl.textContent = "8 of 10 players drafted 210th in the 1980s played 0 NHL games. The only two who made it (Brickley & Bob Beers) both became Bruins broadcasters.";
      unit = "GP";
      items = [...CAREER_DATA.draft210Cohort]
        .sort((a, b) => a.nhlGp - b.nhlGp || b.year - a.year)
        .map((d) => ({
          name: `${d.year} ${d.player}`,
          val: d.nhlGp,
          isBrick: d.player === "Andy Brickley",
          isBeers: d.player === "Bob Beers",
          tip: `<div style="font-weight:700;">${d.year} #210 · ${d.player} (${d.team})</div><div><strong>${d.nhlGp} NHL GP</strong></div>`,
        }));
    }

    chart.setOption({
      animationDuration: 500,
      grid: { left: 10, right: 56, top: 10, bottom: 26, containLabel: true },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p) => items[p[0].dataIndex].tip,
      },
      xAxis: {
        type: "value",
        splitNumber: isMobile() ? 3 : 5,
        splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
        axisLabel: { color: T.muted, fontSize: 10.5 },
      },
      yAxis: {
        type: "category",
        data: items.map((d) => d.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: T.ink, fontSize: 11, fontWeight: 500, fontFamily: T.font },
      },
      series: [
        {
          type: "bar",
          barWidth: items.length > 8 ? 14 : 20,
          data: items.map((d) => ({
            value: d.val,
            itemStyle: {
              color: d.isBrick ? T.gold : d.isBeers ? T.blue : T.ink,
              borderRadius: [0, 6, 6, 0],
            },
          })),
          label: {
            show: true,
            position: "right",
            formatter: (p) => `${p.value.toLocaleString()} ${unit}`,
            color: T.ink,
            fontSize: 11,
            fontWeight: 700,
          },
        },
      ],
    }, true);
  }

  // 6. OBSIDIAN BROADCAST CHART: 30-Season Bruins Points % Timeline (Dark Theme)
  function renderBruinsTimeline() {
    const chart = getChart("chart-bruins-timeline");
    if (!chart) return;
    const data = CAREER_DATA.bruinsBoothRecord;

    chart.setOption({
      animationDuration: 600,
      grid: { left: 48, right: 24, top: 44, bottom: 32 },
      tooltip: {
        ...stripeTooltip(true),
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: T.gold, width: 1.5, type: "dashed" } },
        formatter: (p) => {
          const d = data[p[0].dataIndex];
          const rec = d.t > 0 ? `${d.w}-${d.l}-${d.t}T` : `${d.w}-${d.l}-${d.otl}`;
          return `<div style="font-weight:700;">${d.season} · ${d.partner}</div>
                  <div><strong>${d.ptsPct.toFixed(3)} PTS%</strong> (${rec}, ${d.pts} PTS)</div>
                  ${d.note ? `<div style="color:${T.gold};margin-top:2px;">${d.note}</div>` : ""}`;
        },
      },
      xAxis: {
        type: "category",
        data: data.map((d) => d.season.slice(0, 4)),
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.16)" } },
        axisTick: { show: false },
        axisLabel: { color: T.darkMuted, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        min: 0.30,
        max: 0.88,
        axisLabel: { formatter: (v) => `.${Math.round(v * 1000)}`, color: T.darkMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: T.gridDark, type: "dashed" } },
      },
      series: [
        {
          type: "line",
          smooth: 0.25,
          symbol: "circle",
          symbolSize: 7,
          data: data.map((d) => {
            const hi = d.season === "2010–11" || d.season === "2013–14" || d.season === "2022–23";
            return {
              value: d.ptsPct,
              symbolSize: hi ? 10 : 6,
              itemStyle: { color: hi ? T.gold : d.madePlayoffs ? T.blueBright : "#64748b", borderColor: "#0b0f17", borderWidth: 1.5 },
            };
          }),
          lineStyle: { color: T.gold, width: 2.6 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(255, 184, 28, 0.25)" },
              { offset: 1, color: "rgba(255, 184, 28, 0.01)" },
            ]),
          },
          markArea: {
            silent: true,
            label: { color: "#adbdcc", fontSize: 10.5, fontWeight: 600, position: "insideTop", distance: 6 },
            data: [
              [{ name: "WBZ / UPN", xAxis: "1996", itemStyle: { color: "rgba(255,255,255,0.025)" } }, { xAxis: "2000" }],
              [{ name: "Dale Arnold", xAxis: "2000", itemStyle: { color: "rgba(148,163,184,0.06)" } }, { xAxis: "2005" }],
              [{ name: "Jack Edwards Era (.627)", xAxis: "2005", itemStyle: { color: "rgba(255,184,28,0.07)" }, label: { color: T.gold } }, { xAxis: "2024" }],
              [{ name: "Sirott", xAxis: "2024", itemStyle: { color: "rgba(255,255,255,0.03)" } }, { xAxis: "2025" }],
            ],
          },
          markLine: {
            symbol: "none",
            silent: true,
            data: [
              {
                yAxis: 0.500,
                lineStyle: { color: "rgba(255,255,255,0.58)", width: 1.5, type: "dashed" },
                label: { formatter: ".500", color: "#ffffff", fontSize: 10.5, fontWeight: 700, position: "insideEndTop" },
              },
              { xAxis: "2000", lineStyle: { color: "rgba(255,255,255,0.22)", width: 1.2, type: "solid" }, label: { show: false } },
              { xAxis: "2005", lineStyle: { color: "rgba(255,184,28,0.45)", width: 1.4, type: "solid" }, label: { show: false } },
              { xAxis: "2024", lineStyle: { color: "rgba(255,255,255,0.25)", width: 1.2, type: "solid" }, label: { show: false } },
            ],
          },
          markPoint: {
            symbol: "pin",
            symbolSize: 38,
            label: { color: T.ink, fontSize: 9.5, fontWeight: 700 },
            itemStyle: { color: T.gold },
            data: [
              { name: "Cup", coord: ["2010", 0.628], value: "'11" },
              { name: "65W", coord: ["2022", 0.823], value: "65W" },
            ],
          },
        },
      ],
    }, true);
  }

  // 7. BENTO CHARTS (Playing & Broadcast)
  function renderPaceChart() {
    const chart = getChart("chart-pace");
    if (!chart) return;
    const rows = CAREER_DATA.playingRecords.filter((r) => r.league === "NHL" && r.competition === "Regular Season" && r.pace82 !== null);

    chart.setOption({
      animationDuration: 550,
      grid: { left: 38, right: 16, top: 34, bottom: 38 },
      legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 11 } },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        formatter: (p) => {
          const r = rows[p[0].dataIndex];
          return `<div style="font-weight:700;">${r.season} · ${r.team} (${r.gp} GP)</div>
                  <div>Actual: <strong>${r.pts} PTS</strong></div>
                  <div>82-Game Pace: <strong style="color:${T.amber};">${r.pace82} PTS</strong></div>`;
        },
      },
      xAxis: {
        type: "category",
        data: rows.map((r) => `${r.season.slice(2, 4)}–${r.season.slice(5, 7)}\n${r.teamShort}`),
        axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
        axisTick: { show: false },
        axisLabel: { color: T.body, fontSize: 10 },
      },
      yAxis: {
        type: "value",
        max: 105,
        splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
        axisLabel: { color: T.muted, fontSize: 10.5 },
      },
      series: [
        {
          name: "Actual PTS",
          type: "bar",
          barWidth: "46%",
          data: rows.map((r) => ({
            value: r.pts,
            itemStyle: { color: r.teamShort === "BOS" ? T.ink : T.blue, borderRadius: [5, 5, 0, 0] },
          })),
        },
        {
          name: "82-GP Pace",
          type: "line",
          smooth: 0.25,
          symbol: "circle",
          symbolSize: 8,
          data: rows.map((r) => r.pace82),
          lineStyle: { color: T.gold, width: 2.2, type: "dashed" },
          itemStyle: { color: T.gold, borderColor: T.ink, borderWidth: 1.5 },
        },
      ],
    }, true);
  }

  function renderShootingChart() {
    const chart = getChart("chart-shooting");
    if (!chart) return;
    const bars = [
      { label: "NHL Forward Avg", sub: "Historical baseline", val: 11.0, color: "#cbd5e1" },
      { label: "Alex Ovechkin", sub: "Career NHL S%", val: 12.9, color: T.blue },
      { label: "Sidney Crosby", sub: "Career NHL S%", val: 14.6, color: T.blue },
      { label: "Brett Hull", sub: "Career NHL S%", val: 15.2, color: T.blue },
      { label: "Andy Brickley", sub: "82 G / 484 SOG (95th percentile)", val: 16.94, color: T.gold },
      { label: "Wayne Gretzky", sub: "894 G / 5,088 SOG", val: 17.57, color: T.ink },
    ];
    chart.setOption({
      animationDuration: 550,
      grid: { left: 10, right: 46, top: 14, bottom: 26, containLabel: true },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p) => {
          const b = bars[p[0].dataIndex];
          return `<div style="font-weight:700;">${b.label}</div><div><strong>${Math.round(b.val)}%</strong> Career S%</div><div style="color:${T.muted};">${b.sub}</div>`;
        },
      },
      xAxis: { type: "value", max: 20, axisLabel: { formatter: "{value}%", color: T.muted, fontSize: 10.5 }, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } } },
      yAxis: { type: "category", data: bars.map((b) => b.label), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11.5, fontWeight: 500 } },
      series: [{
        type: "bar",
        barWidth: 18,
        data: bars.map((b) => ({ value: b.val, itemStyle: { color: b.color, borderRadius: [0, 6, 6, 0] } })),
        label: { show: true, position: "right", formatter: (p) => `${Math.round(p.value)}%`, color: T.ink, fontSize: 11, fontWeight: 700 },
      }],
    }, true);
  }

  function renderSweaterChart() {
    const chart = getChart("chart-sweater");
    if (!chart) return;
    const sweaters = [
      { label: "#9/#10 Winnipeg", gp: 14, pts: 2, color: "#cbd5e1" },
      { label: "#21 Philadelphia", gp: 3, pts: 2, color: "#94a3b8" },
      { label: "#4 New Jersey", gp: 96, pts: 45, color: T.blue },
      { label: "#2 Pittsburgh", gp: 95, pts: 60, color: T.ink },
      { label: "#25 Boston Bruins", gp: 177, pts: 113, color: T.gold },
    ];
    chart.setOption({
      animationDuration: 550,
      grid: { left: 10, right: 56, top: 14, bottom: 26, containLabel: true },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p) => {
          const s = sweaters[p[0].dataIndex];
          return `<div style="font-weight:700;">${s.label}</div><div><strong>${s.pts} NHL PTS</strong> in ${s.gp} GP (${Math.round((s.pts / 222) * 100)}% of career)</div>`;
        },
      },
      xAxis: { type: "value", max: 125, axisLabel: { color: T.muted, fontSize: 10.5 }, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } } },
      yAxis: { type: "category", data: sweaters.map((s) => s.label), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11.5, fontWeight: 500 } },
      series: [{
        type: "bar",
        barWidth: 20,
        data: sweaters.map((s) => ({ value: s.pts, itemStyle: { color: s.color, borderRadius: [0, 6, 6, 0] } })),
        label: { show: true, position: "right", formatter: "{c} PTS", color: T.ink, fontSize: 11, fontWeight: 700 },
      }],
    }, true);
  }

  function renderAgingChart() {
    const chart = getChart("chart-aging");
    if (!chart) return;
    const data = CAREER_DATA.agingSeries;
    chart.setOption({
      animationDuration: 550,
      grid: { left: 40, right: 18, top: 34, bottom: 28 },
      legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 11 } },
      tooltip: { ...stripeTooltip(false), trigger: "axis" },
      xAxis: { type: "category", data: data.map((d) => `Age ${d.age}`), axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } }, axisTick: { show: false }, axisLabel: { color: T.muted, fontSize: 10, interval: 2 } },
      yAxis: { type: "value", max: 1.6, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5 } },
      series: [
        { name: "NHL P/GP", type: "line", smooth: 0.3, connectNulls: true, data: data.map((d) => d.nhlPpg), lineStyle: { color: T.ink, width: 2.5 }, itemStyle: { color: T.gold, borderColor: T.ink, borderWidth: 1.5 }, symbolSize: 7 },
        { name: "All Levels", type: "line", smooth: 0.3, connectNulls: true, data: data.map((d) => d.allPpg), lineStyle: { color: T.blue, width: 1.8 }, showSymbol: false },
        { name: "Avg Winger", type: "line", smooth: 0.35, data: data.map((d) => d.nhlBenchmark), lineStyle: { color: "#94a3b8", width: 1.5, type: "dashed" }, showSymbol: false },
      ],
    }, true);
  }

  function renderPartnerChart() {
    const chart = getChart("chart-partner");
    if (!chart) return;
    const data = [...CAREER_DATA.partnerSplits].reverse();
    chart.setOption({
      animationDuration: 550,
      grid: { left: 12, right: 56, top: 26, bottom: 26, containLabel: true },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p) => {
          const d = data[p[0].dataIndex];
          const rec = d.t > 0 ? `${d.w}-${d.l}-${d.t}T` : `${d.w}-${d.l}-${d.otl}`;
          return `<div style="font-weight:700;">${d.eraGroup}</div><div><strong>${d.ptsPct.toFixed(3)} PTS%</strong> (${rec})</div><div style="color:${T.muted};">${d.seasons} seasons · ${d.playoffSeasons} playoffs</div>`;
        },
      },
      xAxis: { type: "value", max: 0.75, splitNumber: isMobile() ? 3 : 5, axisLabel: { formatter: (v) => `.${Math.round(v * 1000)}`, color: T.muted, fontSize: 10.5 }, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } } },
      yAxis: { type: "category", data: data.map((d) => d.eraGroup), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11, fontWeight: 500, interval: 0 } },
      series: [{
        type: "bar",
        z: 5,
        barWidth: 22,
        data: data.map((d) => ({ value: d.ptsPct, itemStyle: { color: d.eraGroup.includes("Jack Edwards") ? T.gold : T.blue, borderRadius: [0, 6, 6, 0] } })),
        label: { show: true, position: "right", formatter: (p) => p.value.toFixed(3), color: T.ink, fontSize: 11.5, fontWeight: 700, backgroundColor: "#ffffff", padding: [1, 3] },
        markLine: {
          symbol: "none",
          silent: true,
          z: 1,
          lineStyle: { color: T.ink, width: 1.4, type: "dashed" },
          label: { formatter: ".500", color: T.ink, fontSize: 10.5, fontWeight: 700, position: "end", distance: 4 },
          data: [{ xAxis: 0.500 }],
        },
      }],
    }, true);
  }

  function renderLongevityChart() {
    const chart = getChart("chart-longevity");
    if (!chart) return;
    const data = [...CAREER_DATA.bruinsBroadcasters].reverse();
    chart.setOption({
      animationDuration: 550,
      grid: { left: 12, right: 56, top: 14, bottom: 26, containLabel: true },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p) => {
          const d = data[p[0].dataIndex];
          return `<div style="font-weight:700;">${d.name} (${d.years})</div><div><strong>${d.seasons} seasons</strong> · ${d.role}</div><div style="color:${T.muted};">${d.note}</div>`;
        },
      },
      xAxis: { type: "value", max: 50, splitNumber: isMobile() ? 3 : 5, axisLabel: { formatter: (v) => (isMobile() ? `${v}` : `${v} yrs`), color: T.muted, fontSize: 10.5 }, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } } },
      yAxis: {
        type: "category",
        data: data.map((d) => `${d.name} (${d.role.includes("Color") ? "Color" : "PBP"})`),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: T.ink, fontSize: 11.5, fontWeight: 600, fontFamily: T.font },
      },
      series: [{
        type: "bar",
        barWidth: 20,
        data: data.map((d) => ({
          value: d.seasons,
          itemStyle: { color: d.name === "Andy Brickley" ? T.gold : d.role.includes("Color") ? T.ink : "#94a3b8", borderRadius: [0, 6, 6, 0] },
        })),
        label: { show: true, position: "right", formatter: "{c} yrs", color: T.ink, fontSize: 11.5, fontWeight: 700 },
      }],
    }, true);
  }

  function renderPlayingDeepCutsCharts() {
    const dc = CAREER_DATA.playingDeepCuts;
    if (!dc) return;

    // 1. Most Productive NHL Linemates (Stacked Shared Goals)
    const cLm = getChart("chart-linemates");
    if (cLm) {
      const fullNames = {
        "D. Shedden": "Doug Shedden", "M. Bullard": "Mike Bullard", "R. Bourque": "Ray Bourque (HOF)",
        "G. Galley": "Garry Galley", "M. Taylor": "Mark Taylor", "G. Wesley": "Glen Wesley",
        "C. Neely": "Cam Neely (HOF)", "V. Ruzicka": "Vladimir Ruzicka", "K. Linseman": "Ken Linseman",
        "C. Janney": "Craig Janney",
      };
      const top = dc.topLinemates.slice(0, 10).reverse();
      cLm.setOption({
        animationDuration: 550,
        grid: { left: 10, right: 20, top: isMobile() ? 46 : 34, bottom: 24, containLabel: true },
        legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 10 } },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = top[p[0].dataIndex];
            return `<div style="font-weight:700;">${fullNames[d.name] || d.name} (${d.shared} shared goals)</div>
                    <div>Brickley assisted teammate: <strong>${d.brickAssisted}</strong></div>
                    <div>Teammate assisted Brickley: <strong>${d.assistedBrick}</strong></div>
                    <div style="color:${T.muted};">Both assisted on same goal: ${d.bothAssisted}</div>`;
          },
        },
        xAxis: { type: "value", splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        yAxis: { type: "category", data: top.map((d) => fullNames[d.name] || d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 10.5, fontWeight: 500 } },
        series: [
          { name: "Brickley Assisted", type: "bar", stack: "s", barWidth: 16, data: top.map((d) => d.brickAssisted), itemStyle: { color: T.gold } },
          { name: "Assisted Brickley", type: "bar", stack: "s", barWidth: 16, data: top.map((d) => d.assistedBrick), itemStyle: { color: T.ink } },
          { name: "Both Assisted", type: "bar", stack: "s", barWidth: 16, data: top.map((d) => d.bothAssisted), itemStyle: { color: "#94a3b8", borderRadius: [0, 4, 4, 0] } },
        ],
      }, true);
    }

    // 2. Goalies Torched Most
    const cGl = getChart("chart-goalies");
    if (cGl) {
      const gNames = {
        "K. McLean": "Kirk McLean", "J. Vanbiesbrouck": "John Vanbiesbrouck", "S. Weeks": "Steve Weeks",
        "C. Terreri": "Chris Terreri", "B. Smith": "Billy Smith (HOF)", "D. Edwards": "Don Edwards",
        "G. Fuhr": "Grant Fuhr (HOF)", "T. Barrasso": "Tom Barrasso (HOF)", "R. Hextall": "Ron Hextall",
        "K. Hrudey": "Kelly Hrudey",
      };
      const pick = dc.topGoalies.filter((g) => gNames[g.name]).slice(0, 10).reverse();
      cGl.setOption({
        animationDuration: 550,
        grid: { left: 10, right: 40, top: 14, bottom: 24, containLabel: true },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const g = pick[p[0].dataIndex];
            return `<div style="font-weight:700;">${gNames[g.name] || g.name}</div>
                    <div><strong>${g.goals} NHL goals</strong> across ${g.games} single-goalie games</div>`;
          },
        },
        xAxis: { type: "value", max: 6, minInterval: 1, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        yAxis: { type: "category", data: pick.map((g) => gNames[g.name] || g.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 10.5, fontWeight: 500 } },
        series: [{
          type: "bar",
          barWidth: 16,
          data: pick.map((g) => ({
            value: g.goals,
            itemStyle: { color: g.goals >= 4 ? T.gold : (gNames[g.name] || "").includes("HOF") ? T.ink : "#64748b", borderRadius: [0, 5, 5, 0] },
          })),
          label: { show: true, position: "right", formatter: "{c} G", color: T.ink, fontSize: 10.5, fontWeight: 700 },
        }],
      }, true);
    }

    // 3. Favorite NHL Opponents to Torch
    const cOpp = getChart("chart-opponents");
    if (cOpp) {
      const oNames = {
        NYR: "NY Rangers", VAN: "Vancouver", CGY: "Calgary", QUE: "Quebec Nordiques",
        NJD: "New Jersey", HFD: "Hartford Whalers", TOR: "Toronto", PIT: "Pittsburgh",
        WSH: "Washington", BUF: "Buffalo",
      };
      const top = dc.topOpponents.slice(0, 10).reverse();
      const activeLogoCodes = new Set(["NYR", "VAN", "CGY", "NJD", "TOR", "PIT", "WSH", "BUF", "PHI", "MTL", "BOS", "CHI", "DET", "LAK", "STL", "EDM", "NYI", "WPG"]);
      const oppRich = { nm: { color: T.ink, fontSize: 10.5, fontWeight: 500, fontFamily: T.font } };
      top.forEach((d) => {
        if (activeLogoCodes.has(d.opp)) {
          oppRich[d.opp] = {
            height: 17,
            width: 17,
            align: "center",
            backgroundColor: { image: `https://assets.nhle.com/logos/nhl/svg/${d.opp}_light.svg` },
          };
        }
      });
      cOpp.setOption({
        animationDuration: 550,
        grid: { left: 10, right: 50, top: 14, bottom: 24, containLabel: true },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = top[p[0].dataIndex];
            return `<div style="font-weight:700;">vs. ${oNames[d.opp] || d.opp} (${d.gp} GP)</div>
                    <div><strong>${d.pts} PTS</strong> (${d.g}G, ${d.a}A, ${d.ppg.toFixed(3)} P/GP)</div>
                    <div style="color:${T.muted};">Shooting %: <strong>${Math.round(d.sPct)}%</strong> (${d.g}G / ${d.shots} SOG)</div>`;
          },
        },
        xAxis: { type: "value", max: 20, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        yAxis: {
          type: "category",
          data: top.map((d) => d.opp),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            interval: 0,
            formatter: (code) => {
              const label = oNames[code] || code;
              return activeLogoCodes.has(code) ? `{${code}|}  {nm|${label}}` : `{nm|${label}}`;
            },
            rich: oppRich,
          },
        },
        series: [{
          type: "bar",
          barWidth: 16,
          data: top.map((d) => ({
            value: d.pts,
            itemStyle: { color: d.ppg >= 0.80 ? T.gold : d.ppg >= 0.70 ? T.ink : "#64748b", borderRadius: [0, 5, 5, 0] },
          })),
          label: { show: true, position: "right", formatter: "{c} PTS", color: T.ink, fontSize: 10.5, fontWeight: 700 },
        }],
      }, true);
    }

    // 4. Playing Scoring by Day of Week / By Month
    const cPlCal = getChart("chart-pl-cal");
    if (cPlCal) {
      const isDay = state.plCalMode === "day";
      const rows = isDay ? dc.byDay : dc.byMonth.filter((m) => m.gp >= 10);
      const tEl = document.getElementById("pl-cal-title");
      const sEl = document.getElementById("pl-cal-sub");
      if (tEl) tEl.textContent = isDay ? "NHL Scoring Rate by Day of the Week" : "NHL Scoring Rate by Month (Mr. February)";
      if (sEl) sEl.textContent = isDay
        ? "Friday was Brickley's #1 best NHL day (0.697 P/GP, 21% S%), and on Mondays he shot 32%."
        : "In February, Brickley surged to 0.849 P/GP and 22% S% (45 PTS in 53 GP), more than double January (0.397).";

      cPlCal.setOption({
        animationDuration: 500,
        grid: { left: 42, right: 16, top: 28, bottom: 30 },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = rows[p[0].dataIndex];
            return `<div style="font-weight:700;">${isDay ? d.day : d.month} (${d.gp} GP)</div>
                    <div><strong>${d.ppg.toFixed(3)} P/GP</strong> (${d.g}G, ${d.a}A, ${d.pts} PTS)</div>
                    <div style="color:${T.muted};">Shooting %: <strong>${Math.round(d.sPct)}%</strong></div>`;
          },
        },
        xAxis: { type: "category", data: rows.map((d) => (isDay ? d.day : d.month)), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600 } },
        yAxis: { type: "value", max: isDay ? 0.80 : 0.95, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        series: [{
          type: "bar",
          barWidth: "54%",
          data: rows.map((d) => {
            const isPeak = (isDay && (d.day === "Fri" || d.day === "Tue")) || (!isDay && d.month === "Feb");
            return { value: d.ppg, itemStyle: { color: isPeak ? T.gold : T.ink, borderRadius: [6, 6, 0, 0] } };
          }),
          label: { show: true, position: "top", formatter: (p) => p.value.toFixed(3), fontSize: 10.5, fontWeight: 700, color: T.ink },
        }],
      }, true);
    }
  }

  function renderBroadcastSplitsCharts() {
    const sp = CAREER_DATA.bruinsBroadcastSplits;
    if (!sp) return;

    // 1. TD Garden Home vs. Road
    const cHR = getChart("chart-bc-homeroad");
    if (cHR) {
      const h = sp.home, r = sp.road;
      cHR.setOption({
        animationDuration: 550,
        grid: { left: 48, right: 20, top: 28, bottom: 38 },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const isH = p[0].dataIndex === 0;
            const d = isH ? h : r;
            return `<div style="font-weight:700;">${isH ? "TD Garden (Home)" : "On the Road"} (${d.gp.toLocaleString()} GP)</div>
                    <div><strong>${d.ptsPct.toFixed(3)} PTS%</strong> (${d.w}-${d.l}-${d.t}T-${d.otl}OTL)</div>
                    <div style="color:${T.muted};margin-top:2px;">Goals: ${d.gf.toLocaleString()} GF / ${d.ga.toLocaleString()} GA (<strong>+${d.diff}</strong>)</div>`;
          },
        },
        xAxis: {
          type: "category",
          data: [`TD Garden Home\n(${h.gp.toLocaleString()} GP · +${h.diff})`, `On the Road\n(${r.gp.toLocaleString()} GP · +${r.diff})`],
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600 },
        },
        yAxis: {
          type: "value",
          min: 0.40,
          max: 0.70,
          axisLabel: { formatter: (v) => `.${Math.round(v * 1000)}`, color: T.muted, fontSize: 10.5 },
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
        },
        series: [{
          type: "bar",
          barWidth: 64,
          data: [
            { value: h.ptsPct, itemStyle: { color: T.gold, borderRadius: [8, 8, 0, 0] } },
            { value: r.ptsPct, itemStyle: { color: T.ink, borderRadius: [8, 8, 0, 0] } },
          ],
          label: { show: true, position: "top", formatter: (p) => p.value.toFixed(3), fontSize: 13, fontWeight: 700, color: T.ink },
          markLine: {
            symbol: "none",
            silent: true,
            lineStyle: { color: T.muted, width: 1.3, type: "dashed" },
            label: { formatter: ".500", color: T.muted, fontSize: 10.5, fontWeight: 700, position: "insideEndTop" },
            data: [{ yAxis: 0.500 }],
          },
        }],
      }, true);
    }

    // 2. Day of Week / Month Split
    const cCal = getChart("chart-bc-cal");
    if (cCal) {
      const isDay = state.bcCalMode === "day";
      const rows = isDay ? sp.byDay : sp.byMonth;
      const tEl = document.getElementById("bc-cal-title");
      const sEl = document.getElementById("bc-cal-sub");
      if (tEl) tEl.textContent = isDay ? "Bruins PTS% by Day of the Week" : "Bruins PTS% by Month of the Season";
      if (sEl) sEl.textContent = isDay
        ? "Saturday is Boston's strongest day (.632 PTS%, +258 diff); Friday is the only day with a negative goal differential (-18)."
        : "November is the Bruins' peak month during Brickley's tenure (.639 PTS%, 201-103-16T-33OTL, +132 diff).";

      cCal.setOption({
        animationDuration: 500,
        grid: { left: 46, right: 16, top: 28, bottom: 32 },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = rows[p[0].dataIndex];
            const sign = d.diff >= 0 ? `+${d.diff}` : `${d.diff}`;
            return `<div style="font-weight:700;">${isDay ? d.day : d.month} (${d.gp} GP)</div>
                    <div><strong>${d.ptsPct.toFixed(3)} PTS%</strong> (${d.w}-${d.l}-${d.t}T-${d.otl}OTL)</div>
                    <div style="color:${T.muted};margin-top:2px;">Goal Diff: <strong>${sign}</strong> (${d.gf} GF / ${d.ga} GA)</div>`;
          },
        },
        xAxis: {
          type: "category",
          data: rows.map((d) => (isDay ? d.day : d.month)),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600 },
        },
        yAxis: {
          type: "value",
          min: 0.45,
          max: 0.68,
          axisLabel: { formatter: (v) => `.${Math.round(v * 1000)}`, color: T.muted, fontSize: 10.5 },
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
        },
        series: [{
          type: "bar",
          barWidth: "54%",
          data: rows.map((d) => {
            const isPeak = (isDay && d.day === "Sat") || (!isDay && d.month === "Nov");
            const isLow = d.diff < 0;
            return {
              value: d.ptsPct,
              itemStyle: { color: isPeak ? T.gold : isLow ? "#94a3b8" : T.ink, borderRadius: [6, 6, 0, 0] },
            };
          }),
          label: { show: true, position: "top", formatter: (p) => p.value.toFixed(3), fontSize: 10.5, fontWeight: 700, color: T.ink },
          markLine: {
            symbol: "none",
            silent: true,
            lineStyle: { color: T.muted, width: 1.3, type: "dashed" },
            label: { formatter: ".500", color: T.muted, fontSize: 10, fontWeight: 700, position: "insideEndTop" },
            data: [{ yAxis: 0.500 }],
          },
        }],
      }, true);
    }

    // 3. Top 12 Most-Faced Rivals (Light Centerpiece Theme)
    const cRiv = getChart("chart-bc-rivals");
    if (cRiv) {
      const names = {
        TBL: "Tampa Bay Lightning", PHI: "Philadelphia Flyers", PIT: "Pittsburgh Penguins",
        NJD: "New Jersey Devils", TOR: "Toronto Maple Leafs", FLA: "Florida Panthers",
        NYI: "New York Islanders", BUF: "Buffalo Sabres", OTT: "Ottawa Senators",
        WSH: "Washington Capitals", MTL: "Montreal Canadiens", NYR: "New York Rangers",
      };
      const sorted = [...sp.topRivals].sort((a, b) => a.ptsPct - b.ptsPct);
      const rivRich = { nm: { color: T.ink, fontSize: 10.5, fontWeight: 500, fontFamily: T.font } };
      sorted.forEach((d) => {
        rivRich[d.opp] = {
          height: 17,
          width: 17,
          align: "center",
          backgroundColor: { image: `https://assets.nhle.com/logos/nhl/svg/${d.opp}_light.svg` },
        };
      });
      cRiv.setOption({
        animationDuration: 550,
        grid: { left: 12, right: 54, top: 26, bottom: 28, containLabel: true },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = sorted[p[0].dataIndex];
            const sign = d.diff >= 0 ? `+${d.diff}` : `${d.diff}`;
            return `<div style="font-weight:700;">vs. ${names[d.opp] || d.opp} (${d.gp} GP)</div>
                    <div><strong>${d.ptsPct.toFixed(3)} PTS%</strong> (${d.w}-${d.l}-${d.t}T-${d.otl}OTL)</div>
                    <div style="color:${T.muted};margin-top:2px;">Goal Diff: <strong>${sign}</strong> (${d.gf} GF / ${d.ga} GA)</div>`;
          },
        },
        xAxis: {
          type: "value",
          min: 0.45,
          max: 0.70,
          splitNumber: isMobile() ? 3 : 5,
          axisLabel: { formatter: (v) => `.${Math.round(v * 1000)}`, color: T.muted, fontSize: 10.5 },
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
        },
        yAxis: {
          type: "category",
          data: sorted.map((d) => d.opp),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            interval: 0,
            formatter: (code) => {
              const row = sorted.find((x) => x.opp === code);
              const nm = isMobile() ? code : (names[code] || code);
              return `{${code}|}  {nm|${nm} (${row ? row.gp : ""})}`;
            },
            rich: rivRich,
          },
        },
        series: [{
          type: "bar",
          z: 5,
          barWidth: 16,
          data: sorted.map((d) => ({
            value: d.ptsPct,
            itemStyle: {
              color: d.ptsPct >= 0.62 ? T.gold : d.diff < 0 ? "#94a3b8" : T.ink,
              borderRadius: [0, 5, 5, 0],
            },
          })),
          label: { show: true, position: "right", formatter: (p) => p.value.toFixed(3), color: T.ink, fontSize: 11, fontWeight: 700, backgroundColor: "#ffffff", padding: [1, 3] },
          markLine: {
            symbol: "none",
            silent: true,
            z: 1,
            lineStyle: { color: T.ink, width: 1.4, type: "dashed" },
            label: { formatter: ".500", color: T.ink, fontSize: 10.5, fontWeight: 700, position: "end", distance: 4 },
            data: [{ xAxis: 0.500 }],
          },
        }],
      }, true);
    }
  }

  function renderPlayingSuperCutsCharts() {
    const sc = CAREER_DATA.playingSuperCuts;
    const ex = CAREER_DATA.playingExtras;
    if (!sc || !ex) return;

    // 1. Win% Swing & Clutch / Primary Assists
    const cSwing = getChart("chart-win-swing");
    if (cSwing) {
      const titleEl = document.getElementById("win-swing-title");
      const subEl = document.getElementById("win-swing-sub");
      if (state.winSwingMode === "swing") {
        if (titleEl) titleEl.textContent = "Team Record Swing When Brickley Produced";
        if (subEl) subEl.textContent = "Dead-even .500 career record (174-174-37) swung from .430 when pointless to .595 with a point and .656 in multi-point games.";
        const r = sc.teamRecords;
        const rows = [
          { label: "Pointless\n(222 GP)", val: r.whenPointless.ptsPct, rec: `${r.whenPointless.w}-${r.whenPointless.l}-${r.whenPointless.t}`, color: "#94a3b8" },
          { label: "All Games\n(385 GP)", val: r.allGames.ptsPct, rec: `${r.allGames.w}-${r.allGames.l}-${r.allGames.t}`, color: T.blue },
          { label: "Goal\n(71 GP)", val: r.whenScoredGoal.ptsPct, rec: `${r.whenScoredGoal.w}-${r.whenScoredGoal.l}-${r.whenScoredGoal.t}`, color: T.ink },
          { label: "Point\n(163 GP)", val: r.whenRecordedPoint.ptsPct, rec: `${r.whenRecordedPoint.w}-${r.whenRecordedPoint.l}-${r.whenRecordedPoint.t}`, color: T.gold },
          { label: "Multi-Pt\n(45 GP)", val: r.whenMultiPoint.ptsPct, rec: `${r.whenMultiPoint.w}-${r.whenMultiPoint.l}-${r.whenMultiPoint.t}`, color: T.gold },
        ];
        cSwing.setOption({
          animationDuration: 550,
          grid: { left: 42, right: 16, top: 28, bottom: 44 },
          tooltip: {
            ...stripeTooltip(false),
            trigger: "axis",
            axisPointer: { type: "shadow" },
            formatter: (p) => {
              const d = rows[p[0].dataIndex];
              return `<div style="font-weight:700;">${d.label.replace("\n", " ")}</div><div><strong>${d.val.toFixed(3)} PTS%</strong> (${d.rec})</div>`;
            },
          },
          xAxis: {
            type: "category",
            data: rows.map((d) => d.label),
            axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
            axisTick: { show: false },
            axisLabel: { color: T.ink, fontSize: 10, fontWeight: 600, interval: 0 },
          },
          yAxis: {
            type: "value",
            min: 0.35,
            max: 0.75,
            splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
            axisLabel: { color: T.muted, fontSize: 10.5, formatter: (v) => v.toFixed(2) },
          },
          series: [{
            type: "bar",
            z: 5,
            barWidth: "52%",
            data: rows.map((d) => ({ value: d.val, itemStyle: { color: d.color, borderRadius: [6, 6, 0, 0] } })),
            label: { show: true, position: "top", formatter: (p) => p.value.toFixed(3), fontSize: 11, fontWeight: 700, color: T.ink },
            markLine: {
              symbol: "none",
              silent: true,
              z: 1,
              lineStyle: { color: T.ink, width: 1.2, type: "dashed" },
              label: { formatter: ".500", color: T.ink, fontSize: 10, fontWeight: 700, position: "insideStartTop", backgroundColor: "rgba(255,255,255,0.92)", padding: [1, 4], borderRadius: 4 },
              data: [{ yAxis: 0.500 }],
            },
          }],
        }, true);
      } else {
        if (titleEl) titleEl.textContent = "Clutch Scoring & Primary Playmaking Profile";
        if (subEl) subEl.textContent = "63% of his 140 assists were primary setups, the 3rd period was his top scoring period (78 PTS), and 80 of 82 goals beat a goalie (only 2 empty-netters).";
        const p = sc.periods;
        const rows = [
          { label: "1st Period", g: p.P1.goals, a: p.P1.assists, pts: p.P1.pts },
          { label: "2nd Period", g: p.P2.goals, a: p.P2.assists, pts: p.P2.pts },
          { label: "3rd Period", g: p.P3.goals, a: p.P3.assists, pts: p.P3.pts },
          { label: "Overtime", g: p.OT.goals, a: p.OT.assists, pts: p.OT.pts },
        ];
        cSwing.setOption({
          animationDuration: 550,
          grid: { left: 40, right: 16, top: 34, bottom: 32 },
          legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 11 } },
          tooltip: {
            ...stripeTooltip(false),
            trigger: "axis",
            axisPointer: { type: "shadow" },
            formatter: (pr) => {
              const d = rows[pr[0].dataIndex];
              return `<div style="font-weight:700;">${d.label}</div><div><strong>${d.pts} PTS</strong> (${d.g}G, ${d.a}A)</div>`;
            },
          },
          xAxis: {
            type: "category",
            data: rows.map((d) => (isMobile() ? d.label.replace(" Period", "").replace("Overtime", "OT") : d.label)),
            axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
            axisTick: { show: false },
            axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600, interval: 0 },
          },
          yAxis: {
            type: "value",
            max: 90,
            splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
            axisLabel: { color: T.muted, fontSize: 10.5 },
          },
          series: [
            { name: "Goals", type: "bar", stack: "tot", barWidth: "46%", data: rows.map((d) => d.g), itemStyle: { color: T.gold } },
            {
              name: "Assists",
              type: "bar",
              stack: "tot",
              barWidth: "46%",
              data: rows.map((d) => d.a),
              itemStyle: { color: T.ink, borderRadius: [6, 6, 0, 0] },
              label: { show: true, position: "top", formatter: (pr) => `${rows[pr.dataIndex].pts} PTS`, fontSize: 11, fontWeight: 700, color: T.ink },
            },
          ],
        }, true);
      }
    }

    // 2. Rest Splits (2-Days-Rest 31% S% Superpower) & Revenge Games
    const cRest = getChart("chart-rest-revenge");
    if (cRest) {
      const titleEl = document.getElementById("rest-rev-title");
      const subEl = document.getElementById("rest-rev-sub");
      if (state.restRevMode === "rest") {
        if (titleEl) titleEl.textContent = "The 2-Days-Rest Superpower (31% Shooting)";
        if (subEl) subEl.textContent = "On exactly 2 days rest (71 GP), Brickley erupted for 31 goals on 100 shots (31% S%, 0.775 P/GP), over 3x his back-to-back rate (9%).";
        const rows = ex.restSplits;
        cRest.setOption({
          animationDuration: 550,
          grid: { left: 42, right: 44, top: 34, bottom: 38 },
          legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 11 } },
          tooltip: {
            ...stripeTooltip(false),
            trigger: "axis",
            formatter: (p) => {
              const d = rows[p[0].dataIndex];
              return `<div style="font-weight:700;">${d.label} (${d.gp} GP)</div>
                      <div>Shooting %: <strong style="color:${T.amber};">${Math.round(d.sPct)}%</strong> (${d.g}G / ${d.shots} SOG)</div>
                      <div>Scoring Rate: <strong>${d.ppg.toFixed(3)} P/GP</strong> (${d.pts} PTS)</div>`;
            },
          },
          xAxis: {
            type: "category",
            data: rows.map((d) => d.label.replace(" (0 days)", "\n(0 days)")),
            axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
            axisTick: { show: false },
            axisLabel: { color: T.ink, fontSize: 10.5, fontWeight: 600 },
          },
          yAxis: [
            { type: "value", max: 36, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5, formatter: "{value}%" } },
            { type: "value", max: 0.9, splitLine: { show: false }, axisLabel: { color: T.muted, fontSize: 10, formatter: (v) => v.toFixed(2) } },
          ],
          series: [
            {
              name: "Shooting %",
              type: "bar",
              barWidth: "48%",
              data: rows.map((d) => ({
                value: d.sPct,
                itemStyle: { color: d.sPct >= 25 ? T.gold : "rgba(13, 19, 26, 0.22)", borderRadius: [6, 6, 0, 0] },
              })),
              label: { show: true, position: "top", formatter: (p) => `${Math.round(p.value)}%`, fontSize: 11, fontWeight: 700, color: T.ink },
            },
            {
              name: "P/GP",
              type: "line",
              yAxisIndex: 1,
              smooth: 0.25,
              symbol: "circle",
              symbolSize: 8,
              data: rows.map((d) => d.ppg),
              lineStyle: { color: T.ink, width: 2.2 },
              itemStyle: { color: T.gold, borderColor: T.ink, borderWidth: 1.5 },
            },
          ],
        }, true);
      } else {
        if (titleEl) titleEl.textContent = "Revenge Games Against Former NHL Teams";
        if (subEl) subEl.textContent = "Torched New Jersey (0.833 P/GP, 31% S%) and Pittsburgh (0.750 P/GP, 20% S%) after leaving both clubs.";
        const rev = ex.revengeGames;
        const rows = [
          { label: "All Non-Revenge\n(342 GP)", ppg: rev.nonRevenge.ppg, sPct: rev.nonRevenge.sPct, pts: rev.nonRevenge.pts, gp: rev.nonRevenge.gp, color: "#94a3b8" },
          ...rev.byTeam.map((t) => ({
            label: `vs. ${t.team}\n(${t.gp} GP)`,
            ppg: t.ppg,
            sPct: t.sPct,
            pts: t.pts,
            gp: t.gp,
            color: t.ppg >= 0.7 ? T.gold : T.blue,
          })),
        ];
        cRest.setOption({
          animationDuration: 550,
          grid: { left: 42, right: 16, top: 28, bottom: 40 },
          tooltip: {
            ...stripeTooltip(false),
            trigger: "axis",
            axisPointer: { type: "shadow" },
            formatter: (p) => {
              const d = rows[p[0].dataIndex];
              return `<div style="font-weight:700;">${d.label.replace("\n", " ")}</div>
                      <div><strong>${d.ppg.toFixed(3)} P/GP</strong> (${d.pts} PTS in ${d.gp} GP)</div>
                      <div style="color:${T.muted};">Shooting %: <strong>${Math.round(d.sPct)}%</strong></div>`;
            },
          },
          xAxis: {
            type: "category",
            data: rows.map((d) => (isMobile() ? d.label.replace("All Non-Revenge", "Non-Rev") : d.label)),
            axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
            axisTick: { show: false },
            axisLabel: { color: T.ink, fontSize: 10.5, fontWeight: 600, interval: 0 },
          },
          yAxis: {
            type: "value",
            max: 1.0,
            splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
            axisLabel: { color: T.muted, fontSize: 10.5 },
          },
          series: [{
            type: "bar",
            barWidth: "50%",
            data: rows.map((d) => ({ value: d.ppg, itemStyle: { color: d.color, borderRadius: [6, 6, 0, 0] } })),
            label: { show: true, position: "top", formatter: (p) => p.value.toFixed(3), fontSize: 11, fontWeight: 700, color: T.ink },
          }],
        }, true);
      }
    }

    // 3. Historic NHL Barns Owned (Visiting Arenas + Civic Arena)
    const cBarns = getChart("chart-barns");
    if (cBarns) {
      const rows = [...sc.topVisitingVenuesByPpg.slice(0, 8)].reverse();
      cBarns.setOption({
        animationDuration: 550,
        grid: { left: 12, right: 54, top: 12, bottom: 26, containLabel: true },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = rows[p[0].dataIndex];
            return `<div style="font-weight:700;">${d.venue} (${d.gp} GP)</div>
                    <div><strong>${d.ppg.toFixed(3)} P/GP</strong> (${d.g}G, ${d.a}A, ${d.pts} PTS)</div>
                    <div style="color:${T.muted};">Shooting %: <strong>${Math.round(d.sPct)}%</strong> · Record: ${d.w}-${d.l}-${d.t}</div>`;
          },
        },
        xAxis: { type: "value", max: 1.5, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5 } },
        yAxis: { type: "category", data: rows.map((d) => d.venue), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 10.5, fontWeight: 600 } },
        series: [{
          type: "bar",
          barWidth: 16,
          data: rows.map((d) => ({
            value: d.ppg,
            itemStyle: { color: d.ppg >= 0.85 ? T.gold : T.ink, borderRadius: [0, 6, 6, 0] },
          })),
          label: { show: true, position: "right", formatter: (p) => p.value.toFixed(3), color: T.ink, fontSize: 11, fontWeight: 700 },
        }],
      }, true);
    }

    // 4. Ice-to-Booth Crossover: Bruins Teammates Later Called on TV
    const cCross = getChart("chart-crossover");
    if (cCross) {
      const rows = [...ex.iceToBoothBruins].reverse();
      cCross.setOption({
        animationDuration: 550,
        grid: { left: 12, right: 56, top: 12, bottom: 26, containLabel: true },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = rows[p[0].dataIndex];
            return `<div style="font-weight:700;">${d.name}</div>
                    <div>Called by Brick on TV: <strong>${d.gpCalledByBrick} GP</strong> (${d.ptsCalledByBrick} PTS)</div>
                    <div style="color:${T.muted};">Bruins teammate (1988–92)</div>`;
          },
        },
        xAxis: { type: "value", max: 600, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5 } },
        yAxis: { type: "category", data: rows.map((d) => d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600 } },
        series: [{
          type: "bar",
          barWidth: 15,
          data: rows.map((d) => ({
            value: d.gpCalledByBrick,
            itemStyle: { color: ["Don Sweeney", "Glen Murray", "Ray Bourque"].includes(d.name) ? T.gold : T.ink, borderRadius: [0, 6, 6, 0] },
          })),
          label: { show: true, position: "right", formatter: "{c} GP", color: T.ink, fontSize: 11, fontWeight: 700 },
        }],
      }, true);
    }
  }

  function renderBroadcastLoreCharts() {
    const lore = CAREER_DATA.broadcastLore;
    if (!lore) return;

    // 1. Most-Witnessed Bruins Scorers / Goalies
    const cSc = getChart("chart-bc-scorers");
    if (cSc) {
      const titleEl = document.getElementById("bc-scorers-title");
      const subEl = document.getElementById("bc-scorers-sub");
      if (state.bcScorersMode === "goals") {
        if (titleEl) titleEl.textContent = "Most-Witnessed Bruins Goal Scorers (1996–2026)";
        if (subEl) subEl.textContent = "Patrice Bergeron (427G), Brad Marchand (422G), and David Pastrnak (420G) headline the Brickley booth era.";
        const rows = [...lore.topBruinsGoals.slice(0, 10)].reverse();
        cSc.setOption({
          animationDuration: 550,
          grid: { left: 12, right: 56, top: 10, bottom: 24, containLabel: true },
          tooltip: {
            ...stripeTooltip(false),
            trigger: "axis",
            axisPointer: { type: "shadow" },
            formatter: (p) => {
              const d = rows[p[0].dataIndex];
              return `<div style="font-weight:700;">${d.name} (${d.gp} GP)</div>
                      <div><strong>${d.g} Goals</strong> · ${d.a}A · ${d.pts} PTS</div>
                      <div style="color:${T.muted};">${d.gwg} Game-Winning Goals</div>`;
            },
          },
          xAxis: { type: "value", max: 500, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5 } },
          yAxis: { type: "category", data: rows.map((d) => d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600 } },
          series: [{
            type: "bar",
            barWidth: 15,
            data: rows.map((d) => ({
              value: d.g,
              itemStyle: { color: d.g >= 400 ? T.gold : T.ink, borderRadius: [0, 6, 6, 0] },
            })),
            label: { show: true, position: "right", formatter: "{c} G", color: T.ink, fontSize: 11, fontWeight: 700 },
          }],
        }, true);
      } else {
        if (titleEl) titleEl.textContent = "Most-Witnessed Bruins Goalies by Wins (1996–2026)";
        if (subEl) subEl.textContent = "Tuukka Rask (308W, 52 SO) and Tim Thomas (196W, 2011 Conn Smythe) lead Brickley's 30 seasons in the booth.";
        const rows = [...lore.topBruinsGoalies].reverse();
        cSc.setOption({
          animationDuration: 550,
          grid: { left: 124, right: 56, top: 10, bottom: 24 },
          tooltip: {
            ...stripeTooltip(false),
            trigger: "axis",
            axisPointer: { type: "shadow" },
            formatter: (p) => {
              const d = rows[p[0].dataIndex];
              return `<div style="font-weight:700;">${d.name} (${d.gp} GP)</div>
                      <div><strong>${d.w} Wins</strong> (${d.so} Shutouts)</div>
                      <div style="color:${T.muted};">${d.svPct}% SV% · ${d.gaa} GAA</div>`;
            },
          },
          xAxis: { type: "value", max: 350, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5 } },
          yAxis: { type: "category", data: rows.map((d) => d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600 } },
          series: [{
            type: "bar",
            barWidth: 16,
            data: rows.map((d) => ({
              value: d.w,
              itemStyle: { color: d.w >= 190 ? T.gold : T.ink, borderRadius: [0, 6, 6, 0] },
            })),
            label: { show: true, position: "right", formatter: "{c} W", color: T.ink, fontSize: 11, fontWeight: 700 },
          }],
        }, true);
      }
    }

    // 2. 12 Bruins Head Coaches Covered (1996-2026)
    const cCoach = getChart("chart-bc-coaches");
    if (cCoach) {
      const rows = [...lore.coaches].sort((a, b) => a.ptsPct - b.ptsPct);
      cCoach.setOption({
        animationDuration: 550,
        grid: { left: 12, right: 54, top: 26, bottom: 24, containLabel: true },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = rows[p[0].dataIndex];
            const rec = d.t > 0 ? `${d.w}-${d.l}-${d.t}T-${d.otl}OTL` : `${d.w}-${d.l}-${d.otl}`;
            return `<div style="font-weight:700;">${d.name} (${d.years})</div>
                    <div><strong>${d.ptsPct.toFixed(3)} PTS%</strong> (${rec})</div>
                    <div style="color:${T.muted};">${d.gp} Regular-Season Games</div>`;
          },
        },
        xAxis: { type: "value", min: 0.3, max: 0.8, splitNumber: isMobile() ? 3 : 5, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10.5 } },
        yAxis: { type: "category", data: rows.map((d) => d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 10.5, fontWeight: 600, interval: 0 } },
        series: [{
          type: "bar",
          z: 5,
          barWidth: 14,
          data: rows.map((d) => ({
            value: d.ptsPct,
            itemStyle: { color: d.ptsPct >= 0.61 ? T.gold : d.ptsPct < 0.5 ? "#94a3b8" : T.ink, borderRadius: [0, 6, 6, 0] },
          })),
          label: { show: true, position: "right", formatter: (p) => p.value.toFixed(3), color: T.ink, fontSize: 10.5, fontWeight: 700, backgroundColor: "#ffffff", padding: [1, 3] },
          markLine: {
            symbol: "none",
            silent: true,
            z: 1,
            lineStyle: { color: T.ink, width: 1.2, type: "dashed" },
            label: { formatter: ".500", color: T.ink, fontSize: 10.5, fontWeight: 700, position: "end", distance: 4 },
            data: [{ xAxis: 0.500 }],
          },
        }],
      }, true);
    }

    // 3. 16 Playoff Game 7s (Goal Differential Timeline)
    const cG7 = getChart("chart-bc-game7");
    if (cG7) {
      const g7El = document.getElementById("chart-bc-game7");
      const narrow = g7El && g7El.clientWidth > 0 && g7El.clientWidth < 680;
      const rows = lore.playoffGame7s.games;
      cG7.setOption({
        animationDuration: 550,
        grid: { left: 40, right: 14, top: 28, bottom: 48 },
        tooltip: {
          ...stripeTooltip(false),
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (p) => {
            const d = rows[p[0].dataIndex];
            const res = d.win ? "WIN" : "LOSS";
            const loc = d.homeRoad === "H" ? "Home" : "Road";
            return `<div style="font-weight:700;">${d.season} Game 7 vs. ${d.opp} (${loc})</div>
                    <div><strong style="color:${d.win ? T.amber : T.ink};">${res} ${d.gf}-${d.ga}</strong> · ${d.date}</div>`;
          },
        },
        xAxis: {
          type: "category",
          data: rows.map((d) => (narrow ? `'${d.date.slice(2, 4)}\n${d.opp}` : `${d.date.slice(0, 4)}\n${d.opp}`)),
          axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } },
          axisTick: { show: false },
          axisLabel: { color: T.ink, fontSize: narrow ? 8.5 : 10, fontWeight: 600, interval: narrow ? 1 : 0 },
        },
        yAxis: {
          type: "value",
          min: -6,
          max: 5,
          name: "Goal Diff",
          nameTextStyle: { color: T.muted, fontSize: 10.5 },
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
          axisLabel: { color: T.muted, fontSize: 10.5, formatter: (v) => (v > 0 ? `+${v}` : `${v}`) },
        },
        series: [{
          type: "bar",
          barWidth: "56%",
          data: rows.map((d) => {
            const diff = d.gf - d.ga;
            return {
              value: diff,
              itemStyle: {
                color: d.win ? T.gold : "rgba(13, 19, 26, 0.25)",
                borderRadius: diff >= 0 ? [5, 5, 0, 0] : [0, 0, 5, 5],
              },
              label: {
                show: !narrow,
                position: diff >= 0 ? "top" : "bottom",
                formatter: `${d.gf}-${d.ga}`,
                fontSize: 9.5,
                fontWeight: 700,
                color: T.ink,
              },
            };
          }),
        }],
      }, true);
    }
  }

  function renderExtraCharts() {
    // Splits
    const cSplits = getChart("chart-splits");
    if (cSplits) {
      const s = CAREER_DATA.splits;
      const bars = [
        { name: "Other NHL\n(208 GP)", val: s.nonBosPpg, color: T.blue },
        { name: "Boston BOS\n(177 GP)", val: s.bosPpg, color: T.ink },
        { name: "Minor Reg.\n(380 GP)", val: s.minorRegPpg, color: T.blue },
        { name: "Minor PO\n(51 GP)", val: s.minorPoPpg, color: T.gold },
      ];
      cSplits.setOption({
        grid: { left: 40, right: 16, top: 24, bottom: 38 },
        tooltip: { ...stripeTooltip(false), trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: { type: "category", data: bars.map((b) => b.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 10.5 } },
        yAxis: { type: "value", max: 1.5, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        series: [{ type: "bar", barWidth: 42, data: bars.map((b) => ({ value: b.val, itemStyle: { color: b.color, borderRadius: [6, 6, 0, 0] } })), label: { show: true, position: "top", formatter: (p) => p.value.toFixed(3), fontWeight: 700, color: T.ink, fontSize: 11 } }],
      }, true);
    }

    // Era-Adjusted
    const cEra = getChart("chart-era");
    if (cEra) {
      const rows = CAREER_DATA.playingRecords.filter((r) => r.league === "NHL" && r.competition === "Regular Season" && r.pts > 0);
      cEra.setOption({
        grid: { left: 36, right: 16, top: 32, bottom: 28 },
        legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 10.5 } },
        tooltip: { ...stripeTooltip(false), trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: { type: "category", data: rows.map((r) => `${r.season.slice(2, 4)}–${r.season.slice(5, 7)}`), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.muted, fontSize: 10 } },
        yAxis: { type: "value", max: 44, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        series: [
          { name: "Actual (222)", type: "bar", data: rows.map((r) => r.pts), itemStyle: { color: T.ink, borderRadius: [4, 4, 0, 0] } },
          { name: "2024–25 Adj (179.9)", type: "bar", data: rows.map((r) => r.eraAdjPts), itemStyle: { color: T.gold, borderRadius: [4, 4, 0, 0] } },
        ],
      }, true);
    }

    // Playmaker Evolution
    const cPlay = getChart("chart-playmaker");
    if (cPlay) {
      const stops = [
        { label: "IHL Playoffs", g: 11, a: 38 },
        { label: "IHL Reg.", g: 27, a: 69 },
        { label: "Boston (NHL)", g: 37, a: 76 },
        { label: "AHL Reg.", g: 105, a: 198 },
        { label: "New Jersey", g: 19, a: 26 },
        { label: "Pittsburgh", g: 25, a: 35 },
        { label: "UNH (NCAA)", g: 68, a: 69 },
      ];
      cPlay.setOption({
        grid: { left: 10, right: 16, top: 30, bottom: 22, containLabel: true },
        legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 10.5 } },
        tooltip: { ...stripeTooltip(false), trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: { type: "value", max: 100, axisLabel: { formatter: "{value}%", color: T.muted, fontSize: 10 }, splitLine: { show: false } },
        yAxis: { type: "category", data: stops.map((s) => s.label), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 10.5 } },
        series: [
          { name: "Goals %", type: "bar", stack: "tot", barWidth: 16, data: stops.map((s) => Math.round((s.g / (s.g + s.a)) * 100)), itemStyle: { color: T.ink, borderRadius: [4, 0, 0, 4] } },
          { name: "Assists %", type: "bar", stack: "tot", barWidth: 16, data: stops.map((s) => Math.round((s.a / (s.g + s.a)) * 100)), itemStyle: { color: T.gold, borderRadius: [0, 4, 4, 0] } },
        ],
      }, true);
    }

    // Discipline
    const cDisc = getChart("chart-discipline");
    if (cDisc) {
      const bars = [
        { label: "1980s NHL Avg", val: 0.80, color: "#cbd5e1" },
        { label: "Other NHL Stops", val: 2.53, color: T.blue },
        { label: "NHL Career", val: 2.74, color: T.ink },
        { label: "Boston Bruins", val: 2.97, color: T.gold },
      ];
      cDisc.setOption({
        grid: { left: 10, right: 42, top: 14, bottom: 24, containLabel: true },
        tooltip: { ...stripeTooltip(false), trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: { type: "value", max: 3.3, splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        yAxis: { type: "category", data: bars.map((b) => b.label), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11 } },
        series: [{ type: "bar", barWidth: 20, data: bars.map((b) => ({ value: b.val, itemStyle: { color: b.color, borderRadius: [0, 6, 6, 0] } })), label: { show: true, position: "right", formatter: (p) => p.value.toFixed(2), fontWeight: 700, color: T.ink, fontSize: 11 } }],
      }, true);
    }

    // Cumulative Trajectory
    const cTs = getChart("chart-timeseries");
    if (cTs) {
      let series = [];
      let title = "Cumulative Recorded Points Trajectory (1979–1996)";
      let unit = "PTS";
      let color = T.ink;
      if (state.careerMode === "playing") {
        const byYear = new Map();
        CAREER_DATA.playingRecords.forEach((r) => { if (typeof r.pts === "number") byYear.set(r.season, (byYear.get(r.season) || 0) + r.pts); });
        let cum = 0;
        series = [...byYear.entries()].map(([season, pts]) => ({ label: season, val: (cum += pts) }));
      } else {
        title = "Cumulative Estimated Broadcast Games (1996–2026)";
        unit = "Games";
        color = T.blue;
        series = CAREER_DATA.broadcastSeasons.filter((b) => b.cumGames !== null).map((b) => ({ label: b.season, val: b.cumGames }));
      }
      document.getElementById("ts-title").textContent = title;
      cTs.setOption({
        grid: { left: 52, right: 20, top: 20, bottom: 28 },
        tooltip: { ...stripeTooltip(false), trigger: "axis", formatter: (p) => `<strong>${p[0].name}</strong><br/>${p[0].value.toLocaleString()} cumulative ${unit}` },
        xAxis: { type: "category", data: series.map((s) => s.label), axisLine: { lineStyle: { color: "rgba(13,19,26,0.16)" } }, axisTick: { show: false }, axisLabel: { color: T.muted, fontSize: 10 } },
        yAxis: { type: "value", splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } }, axisLabel: { color: T.muted, fontSize: 10 } },
        series: [{
          type: "line",
          smooth: 0.25,
          data: series.map((s) => s.val),
          lineStyle: { color, width: 2.5 },
          itemStyle: { color: T.gold, borderColor: color, borderWidth: 1.5 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: state.careerMode === "playing" ? "rgba(255, 184, 28, 0.28)" : "rgba(2, 132, 199, 0.22)" },
              { offset: 1, color: "rgba(255, 255, 255, 0)" },
            ]),
          },
        }],
      }, true);
    }
  }

  // 8. CAREER MODE CONTROLLER (Strict Playing vs. Broadcast Separation)
  function applyCareerMode(mode) {
    state.careerMode = mode;

    document.querySelectorAll("#career-mode-tabs .mode-btn, #dock-mode-tabs .dock-btn").forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    document.querySelectorAll("[data-scope]").forEach((el) => {
      el.classList.toggle("scope-hidden", el.dataset.scope !== mode);
    });

    document.querySelectorAll("[data-preset-scope]").forEach((el) => {
      el.classList.toggle("scope-hidden", el.dataset.presetScope !== mode);
    });
    const midSep = document.querySelector("[data-preset-sep='mid']");
    if (midSep) midSep.style.display = "none";

    const navCenter = document.getElementById("nav-centerpiece");
    const bentoEye = document.getElementById("bento-eyebrow");
    const bentoHead = document.getElementById("bento-heading");
    const moreSum = document.getElementById("more-charts-summary");
    const ledgerHead = document.getElementById("ledger-heading");

    if (mode === "playing") {
      if (navCenter) navCenter.textContent = "Mr. Irrelevant";
      if (bentoEye) bentoEye.textContent = "Performance analytics";
      if (bentoHead) bentoHead.textContent = "Deep-cut playing splits & benchmarks.";
      if (moreSum) moreSum.textContent = "More Playing Analytics (Conditional Splits, Era-Adjusted Points, Playmaker Evolution & Discipline)";
      if (ledgerHead) ledgerHead.textContent = "Interactive Playing Stats Explorer (34 rows: Filter, Sort, SQL & Export)";
      state.view = "playing";
    } else {
      if (navCenter) navCenter.textContent = "30-Year Legacy";
      if (bentoEye) bentoEye.textContent = "Broadcast analytics";
      if (bentoHead) bentoHead.textContent = "Partner splits & all-time Bruins booth longevity.";
      if (moreSum) moreSum.textContent = "Cumulative Broadcast Games Trajectory (1996–2026)";
      if (ledgerHead) ledgerHead.textContent = "Interactive Bruins Broadcast Ledger (29 seasons: Filter, Sort, SQL & Export)";
      state.view = "bruins-record";
    }

    resetFilters();
    const targetPreset = mode === "broadcast" ? "bruins-record" : "all-playing";
    document.querySelectorAll("#preset-links a.preset-tab").forEach((el) => {
      el.classList.toggle("active", el.dataset.preset === targetPreset);
    });

    const heroGrid = document.getElementById("hero-grid");
    if (heroGrid) heroGrid.classList.add("hero-single");

    renderHeroKpis();
    if (mode === "playing") {
      renderAccuracyChart();
      renderCohortChart();
      renderPaceChart();
      renderShootingChart();
      renderSweaterChart();
      renderAgingChart();
      renderPlayingDeepCutsCharts();
      renderPlayingSuperCutsCharts();
    } else {
      renderHeroPreview();
      renderHeatmapChart();
      renderBruinsTimeline();
      renderPartnerChart();
      renderLongevityChart();
      renderBroadcastSplitsCharts();
      renderBroadcastLoreCharts();
    }
    renderExtraCharts();
    renderWorkbench();
    resizeVisibleCharts();
    requestAnimationFrame(() => {
      syncAllSliders();
      refreshAppleReveals();
    });
  }

  // APPLE 2026 LIQUID GLASS INTERACTION ENGINE
  // 1. Physical Sliding Liquid Glass Pill Indicator
  function ensureSlider(container, darkStyle) {
    if (!container) return null;
    let slider = container.querySelector(":scope > .glass-slider");
    if (!slider) {
      slider = document.createElement("span");
      slider.className = `glass-slider ${darkStyle ? "glass-slider-dark" : "glass-slider-light"}`;
      slider.setAttribute("aria-hidden", "true");
      container.prepend(slider);
      container.classList.add("has-slider");
    }
    return slider;
  }

  function positionSlider(container, darkStyle, instant = false) {
    if (!container) return;
    const active = container.querySelector(".active");
    if (!active || container.offsetParent === null) return;
    const isNew = !container.querySelector(":scope > .glass-slider");
    const slider = ensureSlider(container, darkStyle);
    if (!slider) return;
    const w = active.offsetWidth;
    const x = active.offsetLeft;
    if (w > 0) {
      if (isNew || instant) {
        slider.style.transition = "none";
        slider.style.width = `${w}px`;
        slider.style.transform = `translateX(${x}px)`;
        void slider.offsetWidth;
        slider.style.transition = "";
      } else {
        slider.style.width = `${w}px`;
        slider.style.transform = `translateX(${x}px)`;
      }
    }
  }

  function syncAllSliders() {
    positionSlider(document.getElementById("career-mode-tabs"), true);
    positionSlider(document.getElementById("dock-mode-tabs"), true);
    document.querySelectorAll(".seg-tabs").forEach((el) => positionSlider(el, false));
  }

  // 2. Floating Bottom Liquid Glass Dock
  function initFloatingDock() {
    const dock = document.getElementById("floating-dock");
    const heroTabs = document.getElementById("career-mode-tabs");
    const dockTabs = document.getElementById("dock-mode-tabs");
    if (!dock || !heroTabs || !dockTabs) return;

    dockTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".dock-btn");
      if (!btn) return;
      applyCareerMode(btn.dataset.mode);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          const heroVisible = entries[0].isIntersecting;
          dock.classList.toggle("is-visible", !heroVisible);
          if (!heroVisible) {
            requestAnimationFrame(() => positionSlider(dockTabs, true));
          }
        },
        { threshold: 0 }
      );
      io.observe(heroTabs);
    }
  }

  // 4. Apple-Choreographed Scroll Reveals
  let revealObserver = null;
  function initAppleReveals() {
    const targets = document.querySelectorAll(".monument-stat, .dash-card, .section-intro");
    targets.forEach((el) => el.classList.add("apple-reveal"));

    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -24px 0px" }
    );

    targets.forEach((el) => revealObserver.observe(el));
  }

  function refreshAppleReveals() {
    if (!revealObserver) return;
    document.querySelectorAll(".apple-reveal:not(.is-visible)").forEach((el) => {
      if (el.offsetParent !== null) {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
          el.classList.add("is-visible");
          revealObserver.unobserve(el);
        } else {
          revealObserver.observe(el);
        }
      }
    });
  }

  // 9. INTERACTIVE RAW DATA WORKBENCH & REFERENCE TABLES
  function populateTeams() {
    const select = document.getElementById("team-filter");
    if (!select) return;
    [...new Set(CAREER_DATA.playingRecords.map((r) => r.team))].sort().forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      select.appendChild(opt);
    });
  }

  function sumPlaying(rows) {
    return rows.reduce(
      (acc, r) => {
        if (typeof r.gp === "number") acc.gp += r.gp;
        if (typeof r.g === "number") acc.g += r.g;
        if (typeof r.a === "number") acc.a += r.a;
        if (typeof r.pts === "number") acc.pts += r.pts;
        if (typeof r.pim === "number") acc.pim += r.pim;
        return acc;
      },
      { gp: 0, g: 0, a: 0, pts: 0, pim: 0 }
    );
  }

  function getActiveRows() {
    const q = state.search.trim().toLowerCase();
    if (state.view === "playing") {
      return CAREER_DATA.playingRecords.filter((r) => {
        if (state.competition !== "ALL" && r.competition !== state.competition) return false;
        if (state.league !== "ALL" && r.league !== state.league) return false;
        if (state.team !== "ALL" && r.team !== state.team) return false;
        if (state.minPpg > 0 && (r.ppg === null || r.ppg < state.minPpg)) return false;
        if (q && !`${r.season} ${r.team} ${r.league} ${r.competition} ${r.note || ""}`.toLowerCase().includes(q)) return false;
        return true;
      });
    }
    if (state.view === "bruins-record") return CAREER_DATA.bruinsBoothRecord.filter((r) => !q || `${r.season} ${r.partner} ${r.note || ""}`.toLowerCase().includes(q));
    if (state.view === "broadcast") return CAREER_DATA.broadcastSeasons.filter((r) => !q || `${r.season} ${r.network} ${r.role} ${r.partners} ${r.note || ""}`.toLowerCase().includes(q));
    if (state.view === "cohort-210") return CAREER_DATA.draft210Cohort.filter((r) => !q || `${r.year} ${r.player} ${r.team} ${r.note || ""}`.toLowerCase().includes(q));
    if (state.view === "alltime-210") return CAREER_DATA.draft210AllTime.filter((r) => !q || `${r.year} ${r.player} ${r.team} ${r.note || ""}`.toLowerCase().includes(q));
    if (state.view === "final-pick") return CAREER_DATA.finalPickAllTime.filter((r) => !q || `${r.year} ${r.player} ${r.team} ${r.note || ""}`.toLowerCase().includes(q));
    if (state.view === "franchise-view" || state.view === "league-view") {
      const keyField = state.view === "franchise-view" ? "team" : "league";
      const map = new Map();
      CAREER_DATA.playingRecords.forEach((r) => {
        const k = r[keyField];
        if (!map.has(k)) map.set(k, { key: k, seasons: 0, gp: 0, g: 0, a: 0, pts: 0, pim: 0 });
        const b = map.get(k);
        b.seasons += 1;
        if (typeof r.gp === "number") b.gp += r.gp;
        if (typeof r.g === "number") b.g += r.g;
        if (typeof r.a === "number") b.a += r.a;
        if (typeof r.pts === "number") b.pts += r.pts;
        if (typeof r.pim === "number") b.pim += r.pim;
      });
      return [...map.values()]
        .map((b) => ({ ...b, ppg: b.gp > 0 ? +(b.pts / b.gp).toFixed(3) : 0 }))
        .filter((r) => !q || r.key.toLowerCase().includes(q));
    }
    return [];
  }

  function sortRows(rows) {
    const key = state.sortKey;
    const dir = state.sortDir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = a[key], bv = b[key];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }

  function buildSqlPreview() {
    if (state.view === "bruins-record") return "SELECT season, partner, gp, w, l, t, otl, pts, pts_pct FROM bruins_booth_record ORDER BY start_year ASC;";
    if (state.view === "broadcast") return "SELECT season, network, role, partners, est_games FROM broadcast_seasons ORDER BY start_year ASC;";
    if (state.view === "cohort-210") return "SELECT draft_year, player, position, team, nhl_gp FROM draft_210_cohort ORDER BY nhl_gp DESC;";
    if (state.view === "alltime-210") return "SELECT rank_pts, draft_year, player, team, nhl_gp, nhl_pts FROM draft_210_all_time ORDER BY rank_pts ASC;";
    if (state.view === "final-pick") return "SELECT rank_pts, draft_year, overall_pick, player, team, nhl_gp, nhl_pts FROM final_pick_all_time ORDER BY rank_pts ASC;";
    if (state.view === "franchise-view") return "SELECT team, COUNT(*) AS stints, SUM(gp), SUM(g), SUM(a), SUM(pts) FROM playing_seasons GROUP BY team ORDER BY SUM(pts) DESC;";
    if (state.view === "league-view") return "SELECT league, COUNT(*) AS stints, SUM(gp), SUM(g), SUM(a), SUM(pts) FROM playing_seasons GROUP BY league ORDER BY SUM(pts) DESC;";
    const conds = [];
    if (state.competition !== "ALL") conds.push(`competition = '${state.competition}'`);
    if (state.league !== "ALL") conds.push(`league = '${state.league}'`);
    if (state.team !== "ALL") conds.push(`team = '${state.team}'`);
    if (state.minPpg > 0) conds.push(`ppg >= ${state.minPpg.toFixed(2)}`);
    if (state.search.trim()) conds.push(`row LIKE '%${state.search.trim()}%'`);
    const where = conds.length ? ` WHERE ${conds.join(" AND ")}` : "";
    return `SELECT * FROM playing_seasons${where} ORDER BY ${state.sortKey} ${state.sortDir.toUpperCase()};`;
  }

  function renderWorkbench() {
    if (!document.getElementById("wb-tbody")) return;
    const rows = sortRows(getActiveRows());
    document.getElementById("sql-preview").textContent = buildSqlPreview();
    const isPlaying = state.view === "playing";
    ["comp-wrap", "league-wrap", "team-wrap"].forEach((id) => {
      document.getElementById(id).style.display = isPlaying ? "inline-flex" : "none";
    });

    const thead = document.getElementById("wb-thead");
    const tbody = document.getElementById("wb-tbody");
    const tfoot = document.getElementById("wb-tfoot");
    const summaryEl = document.getElementById("query-summary-pills");
    const arrow = (k) => (state.sortKey === k ? (state.sortDir === "asc" ? " ▲" : " ▼") : "");

    if (isPlaying) {
      const tot = sumPlaying(rows);
      const ppg = tot.gp > 0 ? (tot.pts / tot.gp).toFixed(3) : "-";
      summaryEl.textContent = `${rows.length} rows · ${tot.gp} GP · ${tot.g} G · ${tot.a} A · ${tot.pts} PTS (${ppg} P/GP)`;
      thead.innerHTML = `<tr>
        <th data-sort="startYear">Season${arrow("startYear")}</th>
        <th data-sort="age" class="num">Age${arrow("age")}</th>
        <th data-sort="team">Team${arrow("team")}</th>
        <th data-sort="league">Lg${arrow("league")}</th>
        <th data-sort="competition">Type${arrow("competition")}</th>
        <th data-sort="gp" class="num">GP${arrow("gp")}</th>
        <th data-sort="g" class="num">G${arrow("g")}</th>
        <th data-sort="a" class="num">A${arrow("a")}</th>
        <th data-sort="pts" class="num">PTS${arrow("pts")}</th>
        <th data-sort="pim" class="num">PIM${arrow("pim")}</th>
        <th data-sort="ppg" class="num">P/GP${arrow("ppg")}</th>
        <th data-sort="pace82" class="num">82-Pace${arrow("pace82")}</th>
        <th data-sort="eraAdjPts" class="num">Era-Adj${arrow("eraAdjPts")}</th>
        <th class="notes-col">Milestone</th>
      </tr>`;
      const nhlLogos = {
        "Philadelphia Flyers": "PHI",
        "Pittsburgh Penguins": "PIT",
        "New Jersey Devils": "NJD",
        "Boston Bruins": "BOS",
        "Winnipeg Jets": "WPG",
      };
      const teamLogo = (team) => {
        const c = nhlLogos[team];
        return c ? `<img class="tbl-logo" src="https://assets.nhle.com/logos/nhl/svg/${c}_light.svg" alt="" loading="lazy" />` : "";
      };
      tbody.innerHTML = rows
        .map((r) => `<tr class="${r.competition === "Playoffs" && r.pts >= 15 ? "row-highlight" : ""}">
          <td>${r.season}</td>
          <td class="num">${r.age}</td>
          <td>${teamLogo(r.team)}<strong>${r.team}</strong></td>
          <td>${r.league}</td>
          <td>${r.competition === "Playoffs" ? '<span class="po-tag">Playoffs</span>' : r.competition}</td>
          <td class="num">${fmtNum(r.gp)}</td>
          <td class="num">${fmtNum(r.g)}</td>
          <td class="num">${fmtNum(r.a)}</td>
          <td class="num pts-bold">${fmtNum(r.pts)}</td>
          <td class="num">${fmtNum(r.pim)}</td>
          <td class="num">${fmtRate(r.ppg, 3)}</td>
          <td class="num">${r.pace82 !== null ? r.pace82.toFixed(1) : "-"}</td>
          <td class="num">${r.eraAdjPts !== null ? r.eraAdjPts.toFixed(1) : "-"}</td>
          <td class="notes-col">${r.note || ""}</td>
        </tr>`)
        .join("");
      tfoot.innerHTML = `<tr>
        <td colspan="5">Filtered Total (${rows.length} rows)</td>
        <td class="num">${tot.gp}</td><td class="num">${tot.g}</td><td class="num">${tot.a}</td>
        <td class="num">${tot.pts}</td><td class="num">${tot.pim}</td><td class="num">${ppg}</td>
        <td colspan="3"></td>
      </tr>`;
    } else if (state.view === "bruins-record") {
      const gp = rows.reduce((a, r) => a + r.gp, 0), w = rows.reduce((a, r) => a + r.w, 0);
      const l = rows.reduce((a, r) => a + r.l, 0), t = rows.reduce((a, r) => a + r.t, 0);
      const otl = rows.reduce((a, r) => a + r.otl, 0), pts = rows.reduce((a, r) => a + r.pts, 0);
      const po = rows.reduce((a, r) => a + (r.madePlayoffs ? 1 : 0), 0);
      const pct = gp > 0 ? (pts / (gp * 2)).toFixed(3) : "-";
      summaryEl.textContent = `${rows.length} seasons · ${w}-${l}-${t}T-${otl}OTL · ${pct} PTS% · ${po} Playoffs`;
      thead.innerHTML = `<tr>
        <th data-sort="startYear">Season${arrow("startYear")}</th>
        <th data-sort="partner">Partner${arrow("partner")}</th>
        <th data-sort="gp" class="num">GP${arrow("gp")}</th>
        <th data-sort="w" class="num">W${arrow("w")}</th>
        <th data-sort="l" class="num">L${arrow("l")}</th>
        <th data-sort="t" class="num">T${arrow("t")}</th>
        <th data-sort="otl" class="num">OTL${arrow("otl")}</th>
        <th data-sort="pts" class="num">PTS${arrow("pts")}</th>
        <th data-sort="ptsPct" class="num">PTS%${arrow("ptsPct")}</th>
        <th>Playoffs</th>
        <th class="notes-col">Milestone</th>
      </tr>`;
      tbody.innerHTML = rows
        .map((r) => `<tr class="${r.season === "2010–11" || r.season === "2022–23" ? "row-highlight" : ""}">
          <td>${r.season}</td><td>${r.partner}</td>
          <td class="num">${r.gp}</td><td class="num pts-bold">${r.w}</td><td class="num">${r.l}</td>
          <td class="num">${r.t}</td><td class="num">${r.otl}</td><td class="num pts-bold">${r.pts}</td>
          <td class="num">${r.ptsPct.toFixed(3)}</td>
          <td>${r.madePlayoffs ? '<span class="po-tag">Yes</span>' : "No"}</td>
          <td class="notes-col">${r.note || ""}</td>
        </tr>`)
        .join("");
      tfoot.innerHTML = `<tr><td colspan="2">Total (${rows.length} Active Seasons)</td><td class="num">${gp}</td><td class="num">${w}</td><td class="num">${l}</td><td class="num">${t}</td><td class="num">${otl}</td><td class="num">${pts}</td><td class="num">${pct}</td><td colspan="2">${po} Playoffs</td></tr>`;
    } else if (state.view === "broadcast") {
      const gms = rows.reduce((a, r) => a + (r.estGames || 0), 0);
      const hrs = rows.reduce((a, r) => a + (r.estHours || 0), 0);
      summaryEl.textContent = `${rows.length} rows · ~${gms.toLocaleString()} est. games · ~${Math.round(hrs).toLocaleString()} hrs`;
      thead.innerHTML = `<tr><th data-sort="startYear">Season${arrow("startYear")}</th><th data-sort="network">Network${arrow("network")}</th><th>Role</th><th>Partners</th><th data-sort="estGames" class="num">Est. Games${arrow("estGames")}</th><th data-sort="estHours" class="num">Est. Hrs${arrow("estHours")}</th><th class="notes-col">Notes</th></tr>`;
      tbody.innerHTML = rows
        .map((r) => `<tr><td>${r.season}</td><td><strong>${r.network}</strong></td><td>${r.role}</td><td>${r.partners}</td><td class="num pts-bold">${fmtNum(r.estGames)}</td><td class="num">${fmtNum(r.estHours)}</td><td class="notes-col">${r.note || ""}</td></tr>`)
        .join("");
      tfoot.innerHTML = `<tr><td colspan="4">Broadcast Total (${rows.length} rows)</td><td class="num">${gms.toLocaleString()}</td><td class="num">${Math.round(hrs).toLocaleString()}</td><td></td></tr>`;
    } else if (state.view === "alltime-210" || state.view === "final-pick") {
      const isFinal = state.view === "final-pick";
      summaryEl.textContent = `${rows.length} ${isFinal ? "final-overall picks" : "all-time #210 picks"}`;
      thead.innerHTML = `<tr><th class="num">Rk</th><th>Year</th><th>Player</th><th>Pos</th><th>Drafted By</th><th class="num">NHL GP</th><th class="num">NHL PTS</th><th class="notes-col">Notes</th></tr>`;
      tbody.innerHTML = rows
        .map((r) => `<tr class="${r.player === "Andy Brickley" ? "row-highlight" : ""}">
          <td class="num pts-bold">#${r.rank}</td><td>${r.year}</td><td><strong>${r.player}</strong></td><td>${r.position}</td><td>${r.team}</td>
          <td class="num">${r.nhlGp}</td><td class="num pts-bold">${r.nhlPts.toLocaleString()}</td><td class="notes-col">${r.note || ""}</td>
        </tr>`)
        .join("");
      tfoot.innerHTML = "";
    } else if (state.view === "cohort-210") {
      const totGp = rows.reduce((a, r) => a + r.nhlGp, 0);
      summaryEl.textContent = `10 picks (1980–89) · ${totGp} combined NHL GP`;
      thead.innerHTML = `<tr><th>Year</th><th>Player</th><th>Pos</th><th>Team</th><th class="num">NHL GP</th><th class="notes-col">Notes</th></tr>`;
      tbody.innerHTML = rows
        .map((r) => `<tr class="${r.player === "Andy Brickley" ? "row-highlight" : ""}"><td>${r.year}</td><td><strong>${r.player}</strong></td><td>${r.position}</td><td>${r.team}</td><td class="num pts-bold">${r.nhlGp}</td><td class="notes-col">${r.note || ""}</td></tr>`)
        .join("");
      tfoot.innerHTML = `<tr><td colspan="4">1980s Pick #210 Total</td><td class="num">${totGp}</td><td>Brickley + Beers = 100% of NHL games</td></tr>`;
    } else {
      const label = state.view === "franchise-view" ? "Team / Organization" : "League";
      const tot = sumPlaying(rows);
      summaryEl.textContent = `${rows.length} groups · ${tot.gp} GP · ${tot.pts} PTS`;
      thead.innerHTML = `<tr><th>${label}</th><th class="num">Stints</th><th class="num">GP</th><th class="num">G</th><th class="num">A</th><th class="num">PTS</th><th class="num">PIM</th><th class="num">P/GP</th></tr>`;
      tbody.innerHTML = rows
        .map((r) => `<tr class="${r.key === "Boston Bruins" || r.key === "NHL" ? "row-highlight" : ""}"><td><strong>${r.key}</strong></td><td class="num">${r.seasons}</td><td class="num">${r.gp}</td><td class="num">${r.g}</td><td class="num">${r.a}</td><td class="num pts-bold">${r.pts}</td><td class="num">${r.pim}</td><td class="num">${r.ppg.toFixed(3)}</td></tr>`)
        .join("");
      tfoot.innerHTML = `<tr><td>Total</td><td class="num">${rows.reduce((a, r) => a + r.seasons, 0)}</td><td class="num">${tot.gp}</td><td class="num">${tot.g}</td><td class="num">${tot.a}</td><td class="num">${tot.pts}</td><td class="num">${tot.pim}</td><td class="num">${(tot.pts / tot.gp).toFixed(3)}</td></tr>`;
    }

    thead.querySelectorAll("th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        else { state.sortKey = key; state.sortDir = ["gp","g","a","pts","pim","ppg","pace82","eraAdjPts","w","ptsPct","nhlGp","nhlPts"].includes(key) ? "desc" : "asc"; }
        renderWorkbench();
      });
    });
  }

  function renderReferenceTables() {
    const mrBody = document.getElementById("mr-irrelevant-tbody");
    if (mrBody && CAREER_DATA.finalPickAllTime) {
      mrBody.innerHTML = CAREER_DATA.finalPickAllTime
        .map((r) => `<tr class="${r.player === "Andy Brickley" ? "row-highlight" : ""}">
          <td class="num pts-bold">${r.rank}</td><td><strong>${r.player}</strong></td><td>${r.year} (#${r.pick})</td>
          <td class="num">${r.nhlGp}</td><td class="num pts-bold">${r.nhlPts}</td><td class="notes-col">${r.note}</td>
        </tr>`).join("");
    }
    if (!document.getElementById("honors-tbody")) return;
    document.getElementById("honors-tbody").innerHTML = CAREER_DATA.honors
      .map((h) => `<tr><td><strong>${h.year}</strong></td><td>${h.category}</td><td><strong>${h.title}</strong></td><td>${h.organization}</td><td class="notes-col">${h.details}</td></tr>`).join("");
    document.getElementById("amateur-tbody").innerHTML = CAREER_DATA.amateurRoots
      .map((a) => `<tr><td>${a.years}</td><td>${a.level}</td><td><strong>${a.organization}</strong></td><td>${a.location}</td><td class="notes-col">${a.details}</td></tr>`).join("");
    document.getElementById("lineage-tbody").innerHTML = CAREER_DATA.familyLineage
      .map((f) => `<tr class="${f.name === "Andy Brickley" ? "row-highlight" : ""}"><td><strong>${f.name}</strong></td><td>${f.relation}</td><td>${f.sport}</td><td>${f.era}</td><td class="notes-col">${f.highlights}</td></tr>`).join("");
    document.getElementById("jerseys-tbody").innerHTML = CAREER_DATA.jerseyNumbers
      .map((j) => `<tr class="${j.team === "Boston Bruins" ? "row-highlight" : ""}"><td><strong>${j.team}</strong></td><td>${j.league}</td><td>${j.seasons}</td><td class="num pts-bold">${j.number}</td></tr>`).join("");
    document.getElementById("tx-tbody").innerHTML = CAREER_DATA.transactions
      .map((t) => `<tr><td>${t.date}</td><td><strong>${t.type}</strong></td><td>${t.team}</td><td class="notes-col">${t.details}</td></tr>`).join("");
    document.getElementById("eras-tbody").innerHTML = CAREER_DATA.notableEras
      .map((e) => `<tr><td>${e.years}</td><td><strong>${e.team}</strong></td><td><strong>${e.headline}</strong></td><td class="notes-col">${e.legends}</td><td class="notes-col">${e.context}</td></tr>`).join("");
    document.getElementById("media-tbody").innerHTML = CAREER_DATA.mediaCredits
      .map((m) => `<tr class="${m.program.includes("On Course") ? "row-highlight" : ""}"><td>${m.years}</td><td><strong>${m.program}</strong></td><td>${m.network}</td><td>${m.role}</td><td>${m.recognition}</td><td class="notes-col">${m.details}</td></tr>`).join("");
    document.getElementById("oncourse-tbody").innerHTML = CAREER_DATA.onCourseGuests
      .map((g) => `<tr><td><strong>${g.guest}</strong></td><td>${g.sport}</td><td>${g.affiliation}</td><td class="num pts-bold">${g.majorTitles || "-"}</td><td class="notes-col">${g.accolades}</td></tr>`).join("");
    document.getElementById("lexicon-tbody").innerHTML = CAREER_DATA.broadcastLexicon
      .map((l) => `<tr><td><strong>“${l.phrase}”</strong></td><td>${l.theme}</td><td class="notes-col">${l.situation}</td><td class="notes-col">${l.meaning}</td></tr>`).join("");
    document.getElementById("prov-tbody").innerHTML = CAREER_DATA.dataProvenance
      .map((p) => `<tr><td><code>${p.table}</code></td><td><span class="prov-badge ${p.status.includes("Modeled") ? "modeled" : ""}">${p.status}</span></td><td class="notes-col">${p.sources}</td><td class="notes-col">${p.methodology}</td></tr>`).join("");
  }

  function resetFilters() {
    state.search = ""; state.competition = "ALL"; state.league = "ALL"; state.team = "ALL"; state.minPpg = 0;
    document.getElementById("db-search").value = "";
    document.getElementById("comp-select").value = "ALL";
    document.getElementById("league-select").value = "ALL";
    document.getElementById("team-filter").value = "ALL";
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  function exportCSV() {
    const rows = sortRows(getActiveRows());
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    downloadFile(csv, `andy-brickley-${state.view}.csv`, "text/csv;charset=utf-8;");
  }

  function exportJSON() {
    downloadFile(JSON.stringify(CAREER_DATA, null, 2), "andy-brickley-database.json", "application/json");
  }

  function bindEvents() {
    const careerTabs = document.getElementById("career-mode-tabs");
    if (careerTabs) {
      careerTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".mode-btn");
        if (btn) applyCareerMode(btn.dataset.mode);
      });
    }

    const accTabs = document.getElementById("accuracy-mode-tabs");
    if (accTabs) {
      accTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        document.querySelectorAll("#accuracy-mode-tabs .seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.accuracyMode = btn.dataset.mode;
        renderAccuracyChart();
      });
    }

    const cohTabs = document.getElementById("cohort-mode-tabs");
    if (cohTabs) {
      cohTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        document.querySelectorAll("#cohort-mode-tabs .seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.cohortMode = btn.dataset.mode;
        renderCohortChart();
      });
    }

    const bcCalTabs = document.getElementById("bc-cal-tabs");
    if (bcCalTabs) {
      bcCalTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        bcCalTabs.querySelectorAll(".seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.bcCalMode = btn.dataset.mode;
        renderBroadcastSplitsCharts();
      });
    }

    const plCalTabs = document.getElementById("pl-cal-tabs");
    if (plCalTabs) {
      plCalTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        plCalTabs.querySelectorAll(".seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.plCalMode = btn.dataset.mode;
        renderPlayingDeepCutsCharts();
      });
    }

    const winSwingTabs = document.getElementById("win-swing-tabs");
    if (winSwingTabs) {
      winSwingTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        winSwingTabs.querySelectorAll(".seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.winSwingMode = btn.dataset.mode;
        renderPlayingSuperCutsCharts();
      });
    }

    const restRevTabs = document.getElementById("rest-rev-tabs");
    if (restRevTabs) {
      restRevTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        restRevTabs.querySelectorAll(".seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.restRevMode = btn.dataset.mode;
        renderPlayingSuperCutsCharts();
      });
    }

    const bcScorersTabs = document.getElementById("bc-scorers-tabs");
    if (bcScorersTabs) {
      bcScorersTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-tab");
        if (!btn) return;
        bcScorersTabs.querySelectorAll(".seg-tab").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.bcScorersMode = btn.dataset.mode;
        renderBroadcastLoreCharts();
      });
    }

    const moreDet = document.getElementById("sec-more-charts");
    if (moreDet) moreDet.addEventListener("toggle", () => { if (moreDet.open) { renderExtraCharts(); resizeVisibleCharts(); } });

    const presetLinks = document.getElementById("preset-links");
    if (presetLinks) {
      presetLinks.addEventListener("click", (e) => {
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
    }

    const dbSearch = document.getElementById("db-search");
    if (dbSearch) dbSearch.addEventListener("input", (e) => { state.search = e.target.value; renderWorkbench(); });
    const compSel = document.getElementById("comp-select");
    if (compSel) compSel.addEventListener("change", (e) => { state.competition = e.target.value; state.minPpg = 0; renderWorkbench(); });
    const leagueSel = document.getElementById("league-select");
    if (leagueSel) leagueSel.addEventListener("change", (e) => { state.league = e.target.value; state.minPpg = 0; renderWorkbench(); });
    const teamFilt = document.getElementById("team-filter");
    if (teamFilt) teamFilt.addEventListener("change", (e) => { state.team = e.target.value; state.minPpg = 0; renderWorkbench(); });

    const expCsv = document.getElementById("export-csv-btn");
    if (expCsv) expCsv.addEventListener("click", exportCSV);
    const expJson = document.getElementById("export-json-btn");
    if (expJson) expJson.addEventListener("click", exportJSON);

    // Deep-link auto-open for collapsible raw data & reference archive
    const openDetailsFromHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return;
      const target = document.getElementById(id);
      if (target && target.tagName && target.tagName.toLowerCase() === "details") target.open = true;
    };
    window.addEventListener("hashchange", openDetailsFromHash);
    const jumpRaw = document.getElementById("jump-raw-data");
    if (jumpRaw) jumpRaw.addEventListener("click", () => { const det = document.getElementById("sec-playing"); if (det) det.open = true; });
    const starSelect = document.getElementById("star-compare-select");
    if (starSelect) {
      starSelect.addEventListener("change", (e) => {
        state.compareStar = e.target.value;
        updateStarCompareReadout();
        const chart = getChart("chart-accuracy");
        if (chart && state.accuracyMode === "bellcurve") {
          chart.setOption({ series: [{}, { markLine: { data: buildBellMarkLines() } }] });
        } else {
          renderAccuracyChart();
        }
      });
    }

    openDetailsFromHash();

    window.addEventListener("resize", () => {
      requestAnimationFrame(() => {
        if (window.TimelineEngine) window.TimelineEngine.syncAllSliders();
        const hm = document.getElementById("chart-heatmap");
        if (hm && window.echarts && window.echarts.getInstanceByDom(hm)) renderHeatmapChart();
      });
    });
  }

  // 5. Interactive Hero Journey Timeline Drawer
  function initJourneyTimeline() {
    const list = document.getElementById("journey-timeline");
    const detail = document.getElementById("journey-detail");
    const closeBtn = document.getElementById("jd-close");
    if (!list || !detail) return;

    const ERAS = {
      unh: {
        img: "img/brick-unh.jpg?v=3",
        alt: "Andy Brickley at UNH",
        year: "1979–1982",
        title: "UNH Walk-On to First-Team All-American",
        text: "Melrose High kid who walked onto Charlie Holt's roster at the University of New Hampshire, earned First-Team All-American and Hobey Baker finalist honors, and led the Wildcats to the 1982 NCAA Frozen Four.",
        stats: [
          { num: "137", label: "Points in 93 GP (68G, 69A)" },
          { num: "1982", label: "First-Team All-American" },
          { num: "1998", label: "UNH Athletics Hall of Fame" },
        ],
      },
      draft: {
        img: "img/brick-flyers.jpg?v=3",
        alt: "Andy Brickley drafted by Philadelphia Flyers",
        year: "June 11, 1980",
        title: "Pick #210 of 210: The Greatest American Mr. Irrelevant",
        text: "Selected dead last by the Philadelphia Flyers in Montreal. Eight of the ten players taken 210th overall in the 1980s never played an NHL game. Brickley became the first American last-overall pick to reach the NHL.",
        stats: [
          { num: "#210", label: "Final Pick of 1980 Draft (PHI)" },
          { num: "1st", label: "U.S. Final Pick to Play in NHL" },
          { num: "222", label: "#1 U.S. Final-Pick NHL Points" },
        ],
      },
      nhl: {
        img: "img/brick-bruins.jpg?v=3",
        alt: "Andy Brickley with the Boston Bruins",
        year: "1982–1994",
        title: "11 NHL Seasons, 95th-Percentile Sharpshooter",
        text: "Skated across five franchises (PHI, PIT, NJD, BOS, WPG) and finished #83 all-time among NHL forwards in shooting accuracy. Wearing #25 at Boston Garden, he peaked at age 30 with a 96.3-point 82-game pace.",
        stats: [
          { num: "385", label: "NHL Games (82G, 140A)" },
          { num: "17%", label: "Career Shooting (95th Percentile)" },
          { num: "113", label: "NHL Points in Boston #25" },
        ],
      },
      nesn: {
        img: "img/brick-nesn.jpg?v=3",
        alt: "Andy Brickley NESN Bruins broadcaster",
        year: "1996–Present",
        title: "30 Seasons Calling the Boston Bruins",
        text: "The longest-tenured color analyst in Boston Bruins history (29 seasons on TV, 2,000+ broadcasts). Called 21 playoff runs, 3 Stanley Cup Finals, 16 Game 7s, and won a 2018 Emmy hosting On Course with Andy Brickley.",
        stats: [
          { num: "#1", label: "All-Time Bruins Color Analyst" },
          { num: "29%", label: "of Bruins History Played or Called" },
          { num: "2011", label: "Stanley Cup Championship Called" },
        ],
      },
    };

    const imgEl = document.getElementById("jd-img");
    const yrEl = document.getElementById("jd-year");
    const tEl = document.getElementById("jd-title");
    const txtEl = document.getElementById("jd-text");
    const stEl = document.getElementById("jd-stats");
    let activeKey = null;

    const closeDrawer = () => {
      activeKey = null;
      detail.hidden = true;
      list.querySelectorAll(".journey-btn").forEach((b) => {
        b.classList.remove("is-active");
        b.setAttribute("aria-expanded", "false");
      });
    };

    list.addEventListener("click", (e) => {
      const btn = e.target.closest(".journey-btn");
      if (!btn) return;
      const key = btn.dataset.era;
      if (!key || !ERAS[key]) return;
      if (activeKey === key) {
        closeDrawer();
        return;
      }
      activeKey = key;
      const d = ERAS[key];
      if (imgEl) { imgEl.src = d.img; imgEl.alt = d.alt; }
      if (yrEl) yrEl.textContent = d.year;
      tEl.textContent = d.title;
      txtEl.textContent = d.text;
      stEl.innerHTML = d.stats
        .map((s) => `<div class="jd-metric"><strong>${s.num}</strong><span>${s.label}</span></div>`)
        .join("");

      list.querySelectorAll(".journey-btn").forEach((b) => {
        const isAct = b.dataset.era === key;
        b.classList.toggle("is-active", isAct);
        b.setAttribute("aria-expanded", isAct ? "true" : "false");
      });
      detail.hidden = false;
      detail.classList.remove("is-anim");
      void detail.offsetWidth;
      detail.classList.add("is-anim");
    });

    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  }

  populateTeams();
  renderReferenceTables();
  bindEvents();
  renderWorkbench();

  function renderUnhChart() {
    const chart = getChart("chart-unh");
    if (!chart) return;
    const rows = [
      { season: "1979–80\nFreshman", gp: 27, g: 15, a: 17, pts: 32, ppg: 1.19, note: "Walk-on freshman season" },
      { season: "1980–81\nSophomore", gp: 31, g: 27, a: 25, pts: 52, ppg: 1.68, note: "27-goal breakout (1.68 P/GP)" },
      { season: "1981–82\nJunior", gp: 35, g: 26, a: 27, pts: 53, ppg: 1.51, note: "First-Team All-American, Hobey Baker Finalist, Frozen Four" },
    ];
    chart.setOption({
      animationDuration: 600,
      grid: { left: 40, right: 44, top: 34, bottom: 44 },
      legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 11, fontFamily: T.font } },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        formatter: (params) => {
          const d = rows[params[0].dataIndex];
          return `<div style="font-weight:700;margin-bottom:4px;">${d.season.replace("\n", " ")} (${d.gp} GP)</div>
                  <div><strong>${d.pts} PTS</strong> (${d.g}G, ${d.a}A)</div>
                  <div>Scoring Rate: <strong style="color:${T.amber};">${d.ppg.toFixed(2)} P/GP</strong></div>
                  <div style="color:${T.muted};margin-top:3px;">${d.note}</div>`;
        },
      },
      xAxis: {
        type: "category",
        data: rows.map((r) => r.season),
        axisLine: { lineStyle: { color: "rgba(15,23,42,0.12)" } },
        axisTick: { show: false },
        axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600, interval: 0, fontFamily: T.font },
      },
      yAxis: [
        {
          type: "value",
          max: 64,
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
          axisLabel: { color: T.muted, fontSize: 10.5, fontFamily: T.font },
        },
        {
          type: "value",
          min: 0,
          max: 2.0,
          splitLine: { show: false },
          axisLabel: { color: T.muted, fontSize: 10, formatter: (v) => v.toFixed(1), fontFamily: T.font },
        },
      ],
      series: [
        {
          name: "Goals",
          type: "bar",
          stack: "unh",
          barWidth: "42%",
          data: rows.map((r) => r.g),
          itemStyle: { color: T.gold },
        },
        {
          name: "Assists",
          type: "bar",
          stack: "unh",
          barWidth: "42%",
          data: rows.map((r) => r.a),
          itemStyle: { color: T.ink, borderRadius: [7, 7, 0, 0] },
          label: {
            show: true,
            position: "top",
            formatter: (p) => `${rows[p.dataIndex].pts} PTS`,
            fontSize: 11.5,
            fontWeight: 700,
            color: T.ink,
          },
        },
        {
          name: "P/GP",
          type: "line",
          yAxisIndex: 1,
          smooth: 0.25,
          symbol: "circle",
          symbolSize: 8,
          data: rows.map((r) => r.ppg),
          lineStyle: { color: T.amber, width: 2.2 },
          itemStyle: { color: T.gold, borderColor: T.ink, borderWidth: 1.5 },
        },
      ],
    }, true);
  }

  function renderNjdChart() {
    const chart = getChart("chart-njd");
    if (!chart) return;
    const rows = [
      { season: "1985–86\nMaine (AHL)", gp: 60, g: 26, a: 34, pts: 60, ppg: 1.0, note: "Club-record 17 power-play goals (NJD affiliate)" },
      { season: "1986–87\nDevils (NHL)", gp: 51, g: 11, a: 12, pts: 23, ppg: 0.45, note: "First full NHL season in New Jersey" },
      { season: "1987–88\nDevils (NHL)", gp: 45, g: 8, a: 14, pts: 22, ppg: 0.49, note: "100th NHL point (Feb. 19, 1988 vs. NYR) & 1988 Playoffs" },
    ];
    chart.setOption({
      animationDuration: 600,
      grid: { left: 40, right: 44, top: 34, bottom: 44 },
      legend: { top: 0, right: 0, textStyle: { color: T.muted, fontSize: 11, fontFamily: T.font } },
      tooltip: {
        ...stripeTooltip(false),
        trigger: "axis",
        formatter: (params) => {
          const d = rows[params[0].dataIndex];
          return `<div style="font-weight:700;margin-bottom:4px;">${d.season.replace("\n", " ")} (${d.gp} GP)</div>
                  <div><strong>${d.pts} PTS</strong> (${d.g}G, ${d.a}A)</div>
                  <div>Scoring Rate: <strong style="color:${T.amber};">${d.ppg.toFixed(2)} P/GP</strong></div>
                  <div style="color:${T.muted};margin-top:3px;">${d.note}</div>`;
        },
      },
      xAxis: {
        type: "category",
        data: rows.map((r) => r.season),
        axisLine: { lineStyle: { color: "rgba(15,23,42,0.12)" } },
        axisTick: { show: false },
        axisLabel: { color: T.ink, fontSize: 11, fontWeight: 600, interval: 0, fontFamily: T.font },
      },
      yAxis: [
        {
          type: "value",
          max: 72,
          splitLine: { lineStyle: { color: T.gridLight, type: "dashed" } },
          axisLabel: { color: T.muted, fontSize: 10.5, fontFamily: T.font },
        },
        {
          type: "value",
          min: 0,
          max: 1.2,
          splitLine: { show: false },
          axisLabel: { color: T.muted, fontSize: 10, formatter: (v) => v.toFixed(1), fontFamily: T.font },
        },
      ],
      series: [
        {
          name: "Goals",
          type: "bar",
          stack: "njd",
          barWidth: "42%",
          data: rows.map((r) => r.g),
          itemStyle: { color: T.gold },
        },
        {
          name: "Assists",
          type: "bar",
          stack: "njd",
          barWidth: "42%",
          data: rows.map((r) => r.a),
          itemStyle: { color: T.ink, borderRadius: [7, 7, 0, 0] },
          label: {
            show: true,
            position: "top",
            formatter: (p) => `${rows[p.dataIndex].pts} PTS`,
            fontSize: 11.5,
            fontWeight: 700,
            color: T.ink,
          },
        },
        {
          name: "P/GP",
          type: "line",
          yAxisIndex: 1,
          smooth: 0.25,
          symbol: "circle",
          symbolSize: 8,
          data: rows.map((r) => r.ppg),
          lineStyle: { color: T.amber, width: 2.2 },
          itemStyle: { color: T.gold, borderColor: T.ink, borderWidth: 1.5 },
        },
      ],
    }, true);
  }

  if (window.TimelineEngine) {
    // Register every chapter chart lazily with the universal Life-Timeline Engine
    window.TimelineEngine.registerChart("chart-unh", renderUnhChart);
    window.TimelineEngine.registerChart("chart-cohort", renderCohortChart);
    window.TimelineEngine.registerChart("chart-njd", renderNjdChart);
    window.TimelineEngine.registerChart("chart-accuracy", renderAccuracyChart);
    window.TimelineEngine.registerChart("chart-win-swing", renderPlayingSuperCutsCharts);
    window.TimelineEngine.registerChart("chart-pace", renderPaceChart);
    window.TimelineEngine.registerChart("chart-barns", renderPlayingSuperCutsCharts);
    window.TimelineEngine.registerChart("chart-linemates", renderPlayingDeepCutsCharts);
    window.TimelineEngine.registerChart("chart-opponents", renderPlayingDeepCutsCharts);
    window.TimelineEngine.registerChart("chart-longevity", renderLongevityChart);
    window.TimelineEngine.registerChart("chart-heatmap", renderHeatmapChart);
    window.TimelineEngine.registerChart("chart-hero-preview", renderHeroPreview);
    window.TimelineEngine.registerChart("chart-bc-coaches", renderBroadcastLoreCharts);
    window.TimelineEngine.registerChart("chart-bc-game7", renderBroadcastLoreCharts);
    window.TimelineEngine.registerChart("chart-bc-scorers", renderBroadcastLoreCharts);
    window.TimelineEngine.registerChart("chart-bc-rivals", renderBroadcastSplitsCharts);
    window.TimelineEngine.registerChart("chart-crossover", renderPlayingSuperCutsCharts);
    window.TimelineEngine.registerChart("chart-partner", renderPartnerChart);
    window.TimelineEngine.init();
  }
})();
