window.HorizonRoads = (() => {
  "use strict";

  function smooth01(t) {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  function evalGoldenBayH(x) {
    if (x <= 320 || x >= 960) return 0;
    const t = THREE.MathUtils.clamp((x - 320) / 640, 0, 1);
    return 24.0 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 1.6);
  }

  const ISLAND_TRENCH_HOLES = {
    metro: [{ minX: 155.6, maxX: 174.4, minZ: -168, maxZ: 214 }],
    palm: [{ minX: 1520.2, maxX: 1539.8, minZ: -380, maxZ: -298 }],
    solara: [{ minX: 1520.2, maxX: 1539.8, minZ: -830, maxZ: -780 }],
  };

  // Exact merge openings for world.js skyways & Golden Bay Bridge
  const MERGE_WINDOWS = [
    { minX: -286, maxX: -195, minZ: 60, maxZ: 74, minY: 9, maxY: 14, side: 1 },
    { minX: -86, maxX: -72, minZ: 266, maxZ: 359, minY: 19, maxY: 25, side: -1 },
    { minX: -72, maxX: -58, minZ: 434, maxZ: 524, minY: 19, maxY: 25, side: 1 },
    { minX: -72, maxX: -58, minZ: 684, maxZ: 774, minY: 19, maxY: 25, side: 1 },
    { minX: 854, maxX: 938, minZ: -16, maxZ: 0, minY: -0.5, maxY: 10, side: -1 },
    { minX: 1138, maxX: 1222, minZ: -1158, maxZ: -1115, minY: 8, maxY: 16, side: 1 },
  ];

  function isMergeOpening(x, z, y, side = 0) {
    for (let i = 0; i < MERGE_WINDOWS.length; i++) {
      const m = MERGE_WINDOWS[i];
      if (
        x >= m.minX && x <= m.maxX &&
        z >= m.minZ && z <= m.maxZ &&
        y >= m.minY && y <= m.maxY &&
        (side === 0 || m.side === side)
      ) {
        return true;
      }
    }
    return false;
  }

  // All 13 complex corridors — flush outer-edge skyway merges & perpendicular 90-deg grid junctions
  const CORRIDOR_DEFS = [
    {
      id: "metro_spiral",
      zone: "METRO STACK SPIRAL FLYOVER",
      kind: "viaduct",
      matKey: "ramp",
      halfW: 4.8,
      segs: 64,
      barriers: true,
      neonIdx: 0,
      piers: true,
      startMerge: { side: -1, taperLen: 50, parallelLen: 30, axis: "x", edgeCoord: 69.2, dir: 1 },
      endMerge: { side: -1, taperLen: 50, parallelLen: 30, axis: "z", edgeCoord: -81.2, dir: 1 },
      analyticDist(d, total) {
        if (d <= 116) return 11.5;
        if (d >= total - 98) return 22.0;
        return 11.5 + 10.5 * smooth01((d - 116) / (total - 214));
      },
      pts: [
        [-285, 11.5, 74.0],
        [-235, 11.5, 74.0],
        [-210, 11.5, 74.0],
        [-198, 11.5, 75.5],
        [-172, 11.5, 89.0],
        [-146, 14.8, 130.0],
        [-132, 18.4, 184.0],
        [-114, 21.0, 232.0],
        [-89.5, 22.0, 266.0],
        [-86.0, 22.0, 278.0],
        [-86.0, 22.0, 308.0],
        [-86.0, 22.0, 358.0],
      ],
      gpsConnectStart: "sky_ew_e",
      gpsConnectEnd: "sky_ns_m",
    },
    {
      id: "transbay_overpass",
      zone: "TRANS-BAY LEVEL-4 OVERPASS",
      kind: "bridge",
      matKey: "ramp",
      halfW: 5.2,
      endFlareHalfW: 8.0,
      endFlareLen: 46,
      minBarrierY: 0.45,
      segs: 86,
      barriers: true,
      neonIdx: 3,
      piers: true,
      startMerge: { side: 1, taperLen: 48, parallelLen: 30, axis: "z", edgeCoord: -62.8, dir: 1 },
      analyticDist(d, total) {
        if (d <= 118) return 22.0;
        if (d < 285) return 22.0 + 11.0 * smooth01((d - 118) / 167);
        if (d <= 760) return 33.0;
        if (d < total - 62) return 33.0 * (1 - smooth01((d - 760) / (total - 822)));
        return 0.0;
      },
      pts: [
        [-57.6, 22.0, 435],
        [-57.6, 22.0, 483],
        [-57.6, 22.0, 508],
        [-56.0, 22.0, 520],
        [-38.0, 22.0, 552],
        [8.0, 26.5, 578],
        [85.0, 31.8, 582],
        [350.0, 33.0, 518],
        [650.0, 33.0, 425],
        [890.0, 17.0, 322],
        [985.0, 4.5, 268],
        [1036.0, 0.0, 260],
        [1080.0, 0.0, 260],
      ],
      gpsConnectStart: "sky_ns_m",
      gpsConnectEnd: "p_1080_s",
    },
    {
      id: "gp_diversion",
      zone: "APEXIA GP EXPRESS DIVERSION",
      kind: "viaduct",
      matKey: "ramp",
      halfW: 5.0,
      endFlareHalfW: 7.4,
      endFlareLen: 32,
      minBarrierY: 0.45,
      segs: 68,
      barriers: true,
      neonIdx: 1,
      piers: true,
      startMerge: { side: 1, taperLen: 48, parallelLen: 30, axis: "z", edgeCoord: -62.8, dir: 1 },
      analyticDist(d, total) {
        if (d <= 118) return 22.0;
        if (d < 375) return 22.0 - 13.0 * smooth01((d - 118) / 257);
        if (d >= total - 20) return 0.0;
        return 9.0 * (1 - smooth01((d - 375) / (total - 395)));
      },
      pts: [
        [-57.8, 22.0, 685],
        [-57.8, 22.0, 733],
        [-57.8, 22.0, 758],
        [-56.2, 22.0, 770],
        [-38.0, 22.0, 804],
        [35.0, 18.5, 858],
        [140.0, 12.0, 860],
        [195.0, 9.0, 862],
        [242.0, 4.8, 878],
        [258.0, 1.4, 910],
        [260.0, 0.0, 932],
        [260.0, 0.0, 950],
      ],
      gpsConnectStart: "sky_ns_m",
      gpsConnectEnd: "a_e2_950",
    },
    {
      id: "palm_diversion",
      zone: "PALM RESORT DIVERSION RAMP",
      kind: "bridge",
      matKey: "ramp",
      halfW: 4.8,
      minBarrierY: 0.45,
      segs: 46,
      barriers: true,
      neonIdx: 4,
      piers: true,
      startMerge: { side: 1, taperLen: 45, parallelLen: 28, axis: "x", edgeCoord: -11.0, dir: 1 },
      analyticXZ(x) {
        return x < 960 ? evalGoldenBayH(x) : 0.0;
      },
      pts: [
        [855, 6.5, -15.8],
        [900, 3.2, -15.8],
        [923, 1.4, -15.8],
        [934, 0.9, -17.2],
        [960, 0.0, -34.0],
        [988, 0.0, -96.0],
        [1014, 0.0, -138.0],
        [1048, 0.0, -140.0],
      ],
      gpsConnectStart: "br_palm_div",
      gpsConnectEnd: "cr_palm_roundabout_20",
    },
    {
      id: "metro_underway",
      zone: "METRO BAY CENTRAL UNDERWAY",
      kind: "underpass",
      matKey: "highway",
      halfW: 8.6,
      segs: 96,
      barriers: false,
      underpassWalls: true,
      overpassCrossings: [
        { z: 0, halfW: 11.4, addDeck: true },
        { z: 60, halfW: 11.5, addDeck: false },
        { z: 120, halfW: 8.4, addDeck: true },
      ],
      analyticY(z) {
        if (z <= -166 || z >= 212) return 0.0;
        if (z < -74) return -6.5 * smooth01((z + 166) / 92);
        if (z <= 132) return -6.5;
        return -6.5 + 6.5 * smooth01((z - 132) / 80);
      },
      pts: [
        [165, 0.0, -240],
        [165, 0.0, -166],
        [165, -6.5, -74],
        [165, -6.5, 132],
        [165, 0.0, 212],
        [165, 0.0, 260],
      ],
      gpsConnectStart: "m_e_240n",
      gpsConnectEnd: "m_e_260",
    },
    {
      id: "subsea_tunnel",
      zone: "PALM-SOLARA SUBSEA BAY TUNNEL",
      kind: "tunnel",
      matKey: "highway",
      halfW: 9.2,
      segs: 100,
      barriers: false,
      underpassWalls: true,
      isTubeTunnel: true,
      tubeMinZ: -780,
      tubeMaxZ: -380,
      analyticY(z) {
        if (z >= -300 || z <= -828) return 0.0;
        if (z > -395) return -9.5 * smooth01((-300 - z) / 95);
        if (z >= -755) return -9.5;
        return -9.5 + 9.5 * smooth01((-755 - z) / 73);
      },
      pts: [
        [1540, 0.0, -280],
        [1530, 0.0, -298],
        [1530, -9.5, -395],
        [1530, -9.5, -580],
        [1530, -9.5, -755],
        [1530, 0.0, -830],
        [1520, 0.0, -844],
      ],
      gpsConnectStart: "p_1540_n",
      gpsConnectEnd: "s_m_s",
    },
    {
      id: "pinecrest_touge",
      zone: "PINECREST ALPINE TOUGE",
      kind: "city",
      matKey: "city",
      halfW: 7.4,
      segs: 90,
      barriers: true,
      lowGuardrail: true,
      piers: true,
      minPierY: 1.5,
      pts: [
        [-300, 0.0, -1020],
        [-332, 0.0, -1020],
        [-374, 0.8, -1064],
        [-346, 2.2, -1152],
        [-390, 3.8, -1244],
        [-342, 4.6, -1332],
        [-384, 4.4, -1398],
        [-286, 3.0, -1418],
        [-118, 1.6, -1390],
        [82, 3.2, -1416],
        [258, 1.8, -1396],
        [334, 0.6, -1382],
        [340, 0.0, -1366],
        [340, 0.0, -1340],
      ],
      gpsConnectStart: "pc_w_1020",
      gpsConnectEnd: "pc_e_1340",
    },
    {
      id: "palm_roundabout",
      zone: "PALM ISLAND ROUNDABOUT",
      kind: "city",
      matKey: "city",
      groundRibbonY: 0.042,
      halfW: 7.2,
      segs: 40,
      closed: true,
      barriers: false,
      pts: Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return [1080 + Math.cos(a) * 32, 0.0, -140 + Math.sin(a) * 32];
      }),
      gpsExtraLinks: [
        ["cr_palm_roundabout_10", "p_1080_0"],
        ["cr_palm_roundabout_30", "p_1080_n"],
      ],
    },
    {
      id: "palm_diagonal",
      zone: "PALM MARINA BOULEVARD",
      kind: "city",
      matKey: "city",
      halfW: 7.2,
      segs: 32,
      barriers: false,
      pts: [
        [1106, 0.0, -162],
        [1146, 0.0, -196],
        [1184, 0.0, -238],
        [1190, 0.0, -262],
        [1190, 0.0, -280],
      ],
      gpsConnectStart: "cr_palm_roundabout_35",
      gpsConnectEnd: "p_1190_n",
    },
    {
      id: "palm_corniche",
      zone: "PALM BEACHFRONT CORNICHE",
      kind: "city",
      matKey: "city",
      groundRibbonY: 0.018,
      halfW: 7.8,
      segs: 80,
      barriers: true,
      barrierSides: [1],
      barrierSkipStartM: 38,
      lowGuardrail: true,
      pts: [
        [1080, 0.0, 260],
        [1080, 0.0, 286],
        [1106, 0.0, 316],
        [1170, 0.0, 330],
        [1340, 0.0, 330],
        [1530, 0.0, 328],
        [1616, 0.0, 294],
        [1628, 0.0, 198],
        [1618, 0.0, 92],
        [1584, 0.0, 44],
        [1540, 0.0, 26],
        [1540, 0.0, 0],
      ],
      gpsConnectStart: "p_1080_s",
      gpsConnectEnd: "p_1540_0",
    },
    {
      id: "kuroshio_uturn",
      zone: "KUROSHIO NEON U-TURN LOOP",
      kind: "viaduct",
      matKey: "city",
      halfW: 7.2,
      segs: 72,
      barriers: true,
      lowGuardrail: true,
      neonIdx: 2,
      piers: true,
      minPierY: 3.4,
      pts: [
        [-1080, 0.0, 520],
        [-1106, 0.0, 520],
        [-1128, 0.0, 468],
        [-1128, 0.0, 345],
        [-1114, 0.0, 195],
        [-1130, 1.6, 28],
        [-1120, 4.2, -84],
        [-1020, 4.6, -118],
        [-912, 3.0, -114],
        [-864, 0.8, -94],
        [-860, 0.0, -82],
        [-860, 0.0, -60],
      ],
      gpsConnectStart: "k_w_520",
      gpsConnectEnd: "k_m_n",
    },
    {
      id: "solara_ring",
      zone: "SOLARA CLIFFSIDE RING",
      kind: "city",
      matKey: "city",
      halfW: 7.2,
      segs: 60,
      barriers: true,
      lowGuardrail: true,
      pts: [
        [1520, 0.0, -1380],
        [1520, 0.0, -1404],
        [1560, 0.0, -1425],
        [1685, 0.0, -1425],
        [1814, 0.0, -1392],
        [1846, 0.0, -1235],
        [1836, 0.0, -1035],
        [1832, 0.0, -882],
        [1808, 0.0, -844],
        [1786, 0.0, -840],
        [1760, 0.0, -840],
      ],
      gpsConnectStart: "s_m_n",
      gpsConnectEnd: "s_e_s",
    },
    {
      id: "metro_uturn",
      zone: "METRO BAY U-TURN BAY",
      kind: "city",
      matKey: "city",
      halfW: 6.4,
      segs: 24,
      barriers: false,
      pts: [
        [11, 0.0, 284],
        [38, 0.0, 304],
        [48, 0.0, 332],
        [26, 0.0, 352],
        [11, 0.0, 344],
      ],
      gpsConnectStart: "m_0_260",
      gpsConnectEnd: "m_0_s",
    },
    {
      id: "redrock_rally",
      zone: "REDROCK CANYON DIRT STAGE",
      kind: "dirt",
      matKey: "dirt",
      surfaceType: "DIRT",
      halfW: 7.4,
      segs: 72,
      barriers: false,
      pts: [
        [3240, 0.0, -1360],
        [3295, 0.0, -1355],
        [3335, 0.0, -1180],
        [3305, 0.0, -960],
        [3342, 0.0, -720],
        [3308, 0.0, -420],
        [3344, 0.0, -80],
        [3312, 0.0, 240],
        [3338, 0.0, 560],
        [3302, 0.0, 675],
        [3240, 0.0, 685],
      ],
      gpsConnectStart: "rr_e_n",
      gpsConnectEnd: "rr_e_685",
    },
    {
      id: "glacier_switchback",
      zone: "GLACIER ICE PASS",
      kind: "snow",
      matKey: "snow",
      surfaceType: "SNOW",
      halfW: 7.2,
      segs: 64,
      barriers: true,
      lowGuardrail: true,
      piers: true,
      minPierY: 1.5,
      pts: [
        [-620, 0.0, -2780],
        [-620, 0.0, -2814],
        [-540, 1.4, -2868],
        [-380, 3.2, -2846],
        [-210, 4.4, -2874],
        [-20, 3.6, -2842],
        [160, 4.2, -2872],
        [345, 1.4, -2858],
        [400, 0.0, -2814],
        [400, 0.0, -2780],
      ],
      gpsConnectStart: "gl_k_n",
      gpsConnectEnd: "gl_p_n",
    },
    {
      id: "emerald_corniche",
      zone: "EMERALD HEADLAND COBBLESTONE DRIVE",
      kind: "cobble",
      matKey: "cobble",
      surfaceType: "COBBLE",
      halfW: 7.4,
      segs: 72,
      barriers: true,
      lowGuardrail: true,
      piers: true,
      minPierY: 1.5,
      pts: [
        [4340, 0.0, 1860],
        [4345, 0.0, 1900],
        [4435, 0.8, 2060],
        [4472, 1.8, 2380],
        [4430, 1.4, 2740],
        [4470, 2.0, 3120],
        [4428, 1.0, 3480],
        [4335, 0.2, 3648],
        [4220, 0.0, 3660],
      ],
      gpsConnectStart: "em_e_n",
      gpsConnectEnd: "em_e_s",
    },
    {
      id: "obsidian_rally",
      zone: "OBSIDIAN VOLCANIC RALLY STAGE",
      kind: "dirt",
      matKey: "dirt",
      surfaceType: "DIRT",
      halfW: 7.8,
      segs: 76,
      barriers: false,
      piers: true,
      minPierY: 1.5,
      pts: [
        [-3620, 0.0, 1960],
        [-3720, 0.0, 1978],
        [-3845, 0.6, 2180],
        [-3882, 1.6, 2520],
        [-3818, 1.2, 2880],
        [-3886, 1.8, 3260],
        [-3825, 0.8, 3640],
        [-3735, 0.2, 3826],
        [-3620, 0.0, 3840],
      ],
      gpsConnectStart: "ob_w_n",
      gpsConnectEnd: "ob_w_s",
    },
    // =========================================================================
    // 1:64 HONG KONG REAL-WORLD CURVED, DIAGONAL & ELEVATED TRUNK ROUTES
    // =========================================================================
    {
      id: "hk_nathan_rd",
      zone: "NATHAN ROAD · MONG KOK (彌敦道)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.068,
      halfW: 11.2,
      segs: 60,
      barriers: false,
      piers: false,
      pts: [
        [7680.1, 0.0, 180],
        [7700.4, 0.0, 340],
        [7730.9, 0.0, 580],
        [7766.4, 0.0, 860],
        [7799.4, 0.0, 1120],
        [7824.8, 0.0, 1320],
      ],
      gpsConnectStart: "hk_kln_n_n",
      gpsConnectEnd: "hk_kln_n_s",
    },
    {
      id: "hk_prince_edward_w",
      zone: "PRINCE EDWARD RD WEST (太子道西)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.060,
      halfW: 8.4,
      segs: 48,
      barriers: false,
      piers: false,
      pts: [
        [7623.0, 0.0, 374],
        [7703.5, 0.0, 365],
        [8020.0, 0.0, 332],
        [8380.0, 0.0, 294],
        [8720.0, 0.0, 260],
      ],
      gpsConnectEnd: "hk_kln_e_n",
    },
    {
      id: "hk_laichikok_rd",
      zone: "LAI CHI KOK ROAD (荔枝角道)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.052,
      halfW: 8.4,
      segs: 44,
      barriers: false,
      piers: false,
      pts: [
        [7360.0, 0.0, 180],
        [7495.0, 0.0, 286],
        [7623.0, 0.0, 374],
        [7716.2, 0.0, 465],
      ],
      gpsConnectStart: "hk_kln_w_n",
    },
    {
      id: "hk_shanghai_st",
      zone: "SHANGHAI ST · CANTON RD (上海街)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.044,
      halfW: 6.4,
      segs: 44,
      barriers: false,
      piers: false,
      pts: [
        [7595.0, 0.0, 180],
        [7632.0, 0.0, 430],
        [7668.0, 0.0, 680],
        [7702.0, 0.0, 920],
        [7731.3, 0.0, 1120],
      ],
      gpsConnectStart: "hk_kln_w_n",
      gpsConnectEnd: "hk_kln_w_h",
    },
    {
      id: "hk_sai_yeung_choi",
      zone: "SAI YEUNG CHOI ST · LADIES' MARKET (西洋菜南街)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.044,
      halfW: 6.4,
      segs: 44,
      barriers: false,
      piers: false,
      pts: [
        [7760.0, 0.0, 180],
        [7798.0, 0.0, 430],
        [7834.0, 0.0, 680],
        [7868.0, 0.0, 920],
        [7895.3, 0.0, 1120],
      ],
      gpsConnectStart: "hk_kln_n_n",
      gpsConnectEnd: "hk_kln_m_h",
    },
    {
      id: "hk_waterloo_rd",
      zone: "WATERLOO ROAD · HO MAN TIN (窩打老道)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.052,
      halfW: 9.0,
      segs: 56,
      barriers: false,
      piers: false,
      pts: [
        [7800.0, 0.0, 1120],
        [7945.0, 0.0, 985],
        [8115.0, 0.0, 815],
        [8265.0, 0.0, 610],
        [8375.0, 0.0, 395],
        [8465.0, 0.0, 180],
      ],
      gpsConnectStart: "hk_kln_n_h",
      gpsConnectEnd: "hk_kln_t_n",
    },
    {
      id: "hk_argyle_st",
      zone: "ARGYLE STREET · MONG KOK (亞皆老街)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.060,
      halfW: 9.0,
      segs: 56,
      barriers: false,
      piers: false,
      pts: [
        [7665.0, 0.0, 656],
        [7739.1, 0.0, 645],
        [7960.0, 0.0, 618],
        [8220.0, 0.0, 565],
        [8510.0, 0.0, 468],
        [8720.0, 0.0, 390],
      ],
      gpsConnectEnd: "hk_kln_e_n",
    },
    {
      id: "hk_west_kln_corridor",
      zone: "WEST KOWLOON CORRIDOR · ROUTE 5 (西九龍走廊)",
      kind: "viaduct",
      matKey: "hk",
      groundRibbonY: 0.044,
      minBarrierY: 0.45,
      halfW: 8.4,
      segs: 72,
      barriers: true,
      neonIdx: 3,
      piers: true,
      analyticDist(d, total) {
        if (d <= 22) return 0.0;
        if (d < 142) return 11.2 * smooth01((d - 22) / 120);
        if (d >= total - 22) return 0.0;
        if (d > total - 142) return 11.2 * smooth01((total - 22 - d) / 120);
        return 11.2;
      },
      pts: [
        [7275, 0.0, 180],
        [7275, 0.0, 204],
        [7340, 8.5, 360],
        [7395, 11.2, 620],
        [7420, 11.2, 880],
        [7425, 11.2, 1120],
        [7425, 0.0, 1296],
        [7425, 0.0, 1320],
      ],
      gpsConnectStart: "hk_kln_w_n",
      gpsConnectEnd: "hk_kln_w_s",
    },
    {
      id: "hk_princess_margaret",
      zone: "PRINCESS MARGARET RD · ROUTE 1 (公主道)",
      kind: "viaduct",
      matKey: "hk",
      groundRibbonY: 0.044,
      minBarrierY: 0.45,
      halfW: 8.6,
      segs: 72,
      barriers: true,
      neonIdx: 4,
      piers: true,
      analyticDist(d, total) {
        if (d <= 22) return 0.0;
        if (d < 142) return 10.2 * smooth01((d - 22) / 120);
        if (d >= total - 22) return 0.0;
        if (d > total - 142) return 10.2 * smooth01((total - 22 - d) / 120);
        return 10.2;
      },
      pts: [
        [8520, 0.0, 180],
        [8520, 0.0, 200],
        [8465, 10.2, 420],
        [8385, 10.2, 720],
        [8230, 10.2, 1000],
        [8110, 10.2, 1120],
        [8110, 0.0, 1296],
        [8110, 0.0, 1320],
      ],
      gpsConnectStart: "hk_kln_t_n",
      gpsConnectEnd: "hk_kln_m_s",
    },
    {
      id: "hk_island_eastern",
      zone: "ISLAND EASTERN CORRIDOR · ROUTE 4 (東區走廊)",
      kind: "viaduct",
      matKey: "hk",
      groundRibbonY: 0.044,
      minBarrierY: 0.45,
      halfW: 9.6,
      segs: 68,
      barriers: true,
      neonIdx: 0,
      piers: true,
      analyticDist(d, total) {
        if (d <= 20) return 0.0;
        if (d < 150) return 9.6 * smooth01((d - 20) / 130);
        if (d >= total - 20) return 0.0;
        if (d > total - 150) return 9.6 * smooth01((total - 20 - d) / 130);
        return 9.6;
      },
      pts: [
        [8100, 0.0, 1960],
        [8122, 0.0, 1960],
        [8380, 9.6, 1968],
        [8680, 9.6, 2035],
        [8920, 4.5, 2145],
        [8960, 0.0, 2258],
        [8960, 0.0, 2280],
      ],
      gpsConnectStart: "hk_isl_m_n",
      gpsConnectEnd: "hk_isl_e_m",
    },
    {
      id: "hk_peak_road",
      zone: "VICTORIA PEAK & STUBBS ROAD (山頂道)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.044,
      minBarrierY: 0.45,
      halfW: 6.8,
      segs: 128,
      barriers: true,
      lowGuardrail: true,
      piers: true,
      minPierY: 3.5,
      pts: [
        [7535, 0.0, 2280],
        [7535, 0.0, 2310],
        [7535, 8.0, 2460],
        [7545, 19.0, 2630],
        [7575, 31.0, 2745],
        [7650, 42.0, 2790],
        [7785, 40.0, 2805],
        [7905, 31.0, 2755],
        [7965, 19.0, 2635],
        [7970, 8.0, 2465],
        [7970, 0.0, 2310],
        [7970, 0.0, 2280],
      ],
      gpsConnectStart: "hk_isl_w_m",
      gpsConnectEnd: "hk_isl_m_m",
    },
    {
      id: "hk_tolo_hwy",
      zone: "TOLO HARBOUR HIGHWAY · ROUTE 9 (吐露港公路)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.044,
      halfW: 10.2,
      segs: 112,
      barriers: false,
      piers: false,
      pts: [
        [7240, 0.0, -840],
        [7440, 0.0, -990],
        [7820, 0.0, -1180],
        [8240, 0.0, -1240],
        [8640, 0.0, -1115],
        [8880, 0.0, -840],
      ],
      gpsConnectStart: "hk_nt_w_s",
      gpsConnectEnd: "hk_nt_e_s",
    },
    {
      id: "hk_north_lantau",
      zone: "NORTH LANTAU HIGHWAY · ROUTE 8 (北大嶼山公路)",
      kind: "hk",
      matKey: "hk",
      surfaceType: "ROAD",
      groundRibbonY: 0.044,
      halfW: 10.2,
      segs: 96,
      barriers: false,
      piers: false,
      pts: [
        [5240, 0.0, 1860],
        [5560, 0.0, 1580],
        [5940, 0.0, 1340],
        [6160, 0.0, 1215],
        [6320, 0.0, 1120],
      ],
      gpsConnectStart: "hk_lan_w_s",
      gpsConnectEnd: "hk_lan_e_n",
    },
  ];

  const PRE_SAMPLED = CORRIDOR_DEFS.map((cfg) => {
    const vecPts = cfg.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(vecPts, Boolean(cfg.closed), "centripetal", 0.5);
    const rawPts = [];
    const dists = [0];

    for (let i = 0; i <= cfg.segs; i++) {
      const u = cfg.closed ? (i % cfg.segs) / cfg.segs : i / cfg.segs;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u).normalize();
      rawPts.push({ p, t, u });
      if (i > 0) {
        const prev = rawPts[i - 1].p;
        dists.push(dists[i - 1] + Math.hypot(p.x - prev.x, p.z - prev.z));
      }
    }

    const totalHorizDist = dists[dists.length - 1] || 1;
    const samples = [];

    for (let i = 0; i <= cfg.segs; i++) {
      const { p, t, u } = rawPts[i];
      const d = dists[i];
      const horizL = Math.hypot(t.x, t.z) || 1;
      let px = p.x;
      let pz = p.z;
      let tx = t.x / horizL;
      let tz = t.z / horizL;
      if (cfg.isTubeTunnel && pz <= -298 && pz >= -830) {
        px = 1530;
        tx = 0;
        tz = -1;
      }

      if (cfg.startMerge && d <= cfg.startMerge.taperLen + cfg.startMerge.parallelLen) {
        const sm = cfg.startMerge;
        if (sm.axis === "x") {
          pz = cfg.pts[0][2];
          tx = sm.dir;
          tz = 0;
        } else {
          px = cfg.pts[0][0];
          tx = 0;
          tz = sm.dir;
        }
      } else if (cfg.endMerge && d >= totalHorizDist - (cfg.endMerge.taperLen + cfg.endMerge.parallelLen)) {
        const em = cfg.endMerge;
        if (em.axis === "x") {
          pz = cfg.pts[cfg.pts.length - 1][2];
          tx = em.dir;
          tz = 0;
        } else {
          px = cfg.pts[cfg.pts.length - 1][0];
          tx = 0;
          tz = em.dir;
        }
      }

      let yVal = p.y;
      let slope = t.y / horizL;

      if (cfg.kind !== "tunnel" && !cfg.analyticY && !cfg.analyticDist && !cfg.analyticXZ && yVal < 0) {
        yVal = 0;
        slope = Math.max(0, slope);
      }
      if (cfg.analyticY) {
        yVal = cfg.analyticY(pz);
        const eps = 0.5;
        slope = ((cfg.analyticY(pz + eps) - cfg.analyticY(pz - eps)) / (2 * eps)) * tz;
      } else if (cfg.analyticDist) {
        yVal = cfg.analyticDist(d, totalHorizDist);
        const eps = 0.5;
        const d0 = Math.max(0, d - eps);
        const d1 = Math.min(totalHorizDist, d + eps);
        slope = (cfg.analyticDist(d1, totalHorizDist) - cfg.analyticDist(d0, totalHorizDist)) / Math.max(0.01, d1 - d0);
      } else if (cfg.analyticXZ) {
        yVal = cfg.analyticXZ(px, pz);
        const eps = 0.5;
        slope = ((cfg.analyticXZ(px + eps, pz) - cfg.analyticXZ(px - eps, pz)) / (2 * eps)) * tx;
      }

      let leftOff = cfg.halfW;
      let rightOff = cfg.halfW;
      let taperSide = 0;
      let openSide = 0;

      if (cfg.startMerge) {
        const sm = cfg.startMerge;
        if (d < sm.taperLen) {
          const frac = THREE.MathUtils.clamp(d / sm.taperLen, 0, 1);
          const outerOff = -cfg.halfW + 0.08 + (cfg.halfW * 2 - 0.08) * frac;
          if (sm.side === -1) rightOff = outerOff;
          else leftOff = outerOff;
          taperSide = sm.side;
        }
        if (d <= sm.taperLen + sm.parallelLen + 11) {
          openSide = sm.side;
        }
      }

      if (cfg.endMerge) {
        const em = cfg.endMerge;
        const dEnd = totalHorizDist - d;
        if (dEnd < em.taperLen) {
          const frac = THREE.MathUtils.clamp(dEnd / em.taperLen, 0, 1);
          const outerOff = -cfg.halfW + 0.08 + (cfg.halfW * 2 - 0.08) * frac;
          if (em.side === -1) rightOff = outerOff;
          else leftOff = outerOff;
          taperSide = em.side;
        }
        if (dEnd <= em.taperLen + em.parallelLen + 11) {
          openSide = em.side;
        }
      }

      // Smoothly flare ramp width to match the city street at ground-level touchdowns
      if (cfg.endFlareHalfW && cfg.endFlareLen) {
        const dEnd = totalHorizDist - d;
        if (dEnd < cfg.endFlareLen) {
          const f = smooth01(1 - dEnd / cfg.endFlareLen);
          const flared = THREE.MathUtils.lerp(cfg.halfW, cfg.endFlareHalfW, f);
          leftOff = flared;
          rightOff = flared;
        }
      }

      const rx = -tz;
      const rz = tx;
      const nLen = Math.hypot(slope, 1);

      samples.push({
        x: px,
        y: yVal,
        z: pz,
        tx,
        tz,
        rx,
        rz,
        nx: (-slope * tx) / nLen,
        ny: 1 / nLen,
        nz: (-slope * tz) / nLen,
        leftOff,
        rightOff,
        taperSide,
        openSide,
        dist: d,
        u,
      });
    }

    return { cfg, samples, totalHorizDist };
  });

  function isPointInCorridorSpline(entry, x, y, z, pad = 0.65, yTol = 2.2) {
    const samples = entry.samples;
    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i];
      const b = samples[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz || 1;
      const hLen = Math.sqrt(lenSq);
      const ux = dx / hLen;
      const uz = dz / hLen;
      const along = (x - a.x) * ux + (z - a.z) * uz;
      if (along < -pad || along > hLen + pad) continue;
      const t = THREE.MathUtils.clamp(along / hLen, 0, 1);
      const px = a.x + dx * t;
      const pz = a.z + dz * t;
      const signedRight = -(x - px) * uz + (z - pz) * ux;
      const lOff = THREE.MathUtils.lerp(a.leftOff, b.leftOff, t);
      const rOff = THREE.MathUtils.lerp(a.rightOff, b.rightOff, t);
      if (signedRight < -(lOff + pad) || signedRight > rOff + pad) continue;
      const py = a.y + (b.y - a.y) * t;
      if (Math.abs(y - py) <= yTol) return true;
    }
    return false;
  }

  function isInsideOtherCorridor3D(excludeId, x, y, z, pad = 0.65) {
    for (let i = 0; i < PRE_SAMPLED.length; i++) {
      const entry = PRE_SAMPLED[i];
      if (entry.cfg.id === excludeId) continue;
      if (isPointInCorridorSpline(entry, x, y, z, pad, 2.2)) return true;
    }
    return false;
  }

  function createMergeLineMaterial() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#303743";
    ctx.fillRect(0, 0, 64, 256);
    ctx.fillStyle = "rgba(241, 245, 249, 0.94)";
    ctx.fillRect(22, 22, 20, 118);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return new THREE.MeshBasicMaterial({
      map: tex,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }

  function createGoreChevronMaterial() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#303743";
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(248, 250, 252, 0.94)";
    ctx.lineWidth = 14;
    for (let y = -128; y < 384; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + 84);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(248, 250, 252, 0.96)";
    ctx.fillRect(0, 0, 14, 256);
    ctx.fillRect(242, 0, 14, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  // Upward-facing (+Y) ribbon: ground ends sit at y=0.024 (tucked cleanly under flat streets & intersections)
  function buildSplineRibbon(samples, halfW, mat, tileLen = 20.0, groundRibbonY = 0.024, elevRibbonY = 0.04) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const count = samples.length;
    const fullW = halfW * 2;

    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const lx = s.x - s.rx * s.leftOff;
      const lz = s.z - s.rz * s.leftOff;
      const rx = s.x + s.rx * s.rightOff;
      const rz = s.z + s.rz * s.rightOff;

      const elevBlend = s.y >= 0 ? smooth01(s.y / 0.5) : (cfg.kind === "tunnel" ? smooth01(-s.y / 0.5) : 0);
      const yOff = THREE.MathUtils.lerp(groundRibbonY, elevRibbonY, elevBlend);

      const curW = Math.max(0.05, s.leftOff + s.rightOff);
      const ratio = THREE.MathUtils.clamp(curW / fullW, 0.01, 1.0);
      let uL = 0.0;
      let uR = 1.0;
      if (s.taperSide === -1) {
        uL = 1.0 - ratio;
        uR = 1.0;
      } else if (s.taperSide === 1) {
        uL = 0.0;
        uR = ratio;
      } else if (s.openSide === -1) {
        uL = 0.08;
        uR = 1.0;
      } else if (s.openSide === 1) {
        uL = 0.0;
        uR = 0.92;
      }

      positions.push(lx, s.y + yOff, lz, rx, s.y + yOff, rz);
      normals.push(s.nx, s.ny, s.nz, s.nx, s.ny, s.nz);
      uvs.push(uL, s.dist / tileLen, uR, s.dist / tileLen);

      if (i < count - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return new THREE.Mesh(geo, mat);
  }

  function buildContinuousWallMesh(samples, side, innerOff, outerOff, topYs, mat) {
    const positions = [];
    const indices = [];

    function pushQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
      const base = positions.length / 3;
      positions.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    for (let i = 0; i < samples.length - 1; i++) {
      const tA = topYs[i];
      const tB = topYs[i + 1];
      if (tA === null || tB === null) continue;

      const a = samples[i];
      const b = samples[i + 1];

      const aIx = a.x + a.rx * side * innerOff;
      const aIz = a.z + a.rz * side * innerOff;
      const bIx = b.x + b.rx * side * innerOff;
      const bIz = b.z + b.rz * side * innerOff;

      const aOx = a.x + a.rx * side * outerOff;
      const aOz = a.z + a.rz * side * outerOff;
      const bOx = b.x + b.rx * side * outerOff;
      const bOz = b.z + b.rz * side * outerOff;

      const aBot = a.y - 2.4;
      const bBot = b.y - 2.4;

      pushQuad(aIx, aBot, aIz, bIx, bBot, bIz, bIx, tB, bIz, aIx, tA, aIz);
      pushQuad(aIx, tA, aIz, bIx, tB, bIz, bOx, tB, bOz, aOx, tA, aOz);
      pushQuad(aOx, tA, aOz, bOx, tB, bOz, bOx, Math.min(-0.8, bBot), bOz, aOx, Math.min(-0.8, aBot), aOz);
    }

    if (!positions.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildComplexNetwork(ctx) {
    const {
      scene,
      roadGroup,
      roadShadowGroup,
      bridgeUndersideGroup,
      roadMatCity,
      roadMatHighway,
      roadMatBridge,
      roadMatRamp,
      roadMatCobble,
      roadMatDirt,
      roadMatSnow,
      roadMatConcrete,
      roadMatBoardwalk,
      roadMatHK,
      roadShadowMat,
      bridgeDeckUndersideMat,
      jerseyBarrierMat,
      steelRailMat,
      pierMat,
      neonMaterials,
      roadSegments,
      addOBB,
      addCircleCollider,
      addGpsNode,
      linkGps,
      isOnFlatRoad,
      isInsideMainRoad3D,
    } = ctx;

    const matLookup = {
      city: roadMatCity,
      highway: roadMatHighway,
      bridge: roadMatBridge,
      ramp: roadMatRamp || roadMatBridge,
      cobble: roadMatCobble || roadMatCity,
      dirt: roadMatDirt || roadMatCity,
      snow: roadMatSnow || roadMatCity,
      concrete: roadMatConcrete || roadMatHighway,
      boardwalk: roadMatBoardwalk || roadMatCity,
      hk: roadMatHK || roadMatCity,
    };

    const mergeLineMat = createMergeLineMaterial();
    const goreChevronMat = createGoreChevronMaterial();
    const goreCushionMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.2 });
    const goreQuads = [];

    function buildMergeMarkings(samples, totalDist, mergeCfg, isStart) {
      const mSide = mergeCfg.side;
      const mergeSpan = mergeCfg.taperLen + mergeCfg.parallelLen;

      const linePos = [];
      const lineUvs = [];
      const lineIdx = [];
      let linePts = 0;

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const dFromTip = isStart ? s.dist : totalDist - s.dist;
        if (dFromTip > mergeSpan + 1.5) continue;

        const ex = s.x + s.rx * mSide * mergeCfg.halfWRef;
        const ez = s.z + s.rz * mSide * mergeCfg.halfWRef;
        const w = 0.42;
        linePos.push(
          ex - s.rx * w, s.y + 0.052, ez - s.rz * w,
          ex + s.rx * w, s.y + 0.052, ez + s.rz * w
        );
        lineUvs.push(0, s.dist / 8.0, 1, s.dist / 8.0);
        if (linePts > 0) {
          const b = (linePts - 1) * 2;
          lineIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
        linePts++;
      }

      if (lineIdx.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(lineUvs, 2));
        geo.setIndex(lineIdx);
        geo.computeVertexNormals();
        roadGroup.add(new THREE.Mesh(geo, mergeLineMat));
      }

      const ordered = isStart ? samples : [...samples].reverse();
      const goreSlices = [];

      for (let i = 0; i < ordered.length; i++) {
        const s = ordered[i];
        const dFromTip = isStart ? s.dist : totalDist - s.dist;
        if (dFromTip < mergeSpan - 2) continue;

        const ix = s.x + s.rx * mSide * mergeCfg.halfWRef;
        const iz = s.z + s.rz * mSide * mergeCfg.halfWRef;
        const hx = mergeCfg.axis === "x" ? ix : mergeCfg.edgeCoord;
        const hz = mergeCfg.axis === "z" ? iz : mergeCfg.edgeCoord;
        const gap = Math.hypot(ix - hx, iz - hz);

        goreSlices.push({ s, dFromTip, hx, hz, ix, iz, gap });

        if (dFromTip >= mergeSpan + 11.2 && gap >= 1.1) break;
        if (gap > 4.6) break;
      }

      if (goreSlices.length >= 2) {
        const gorePos = [];
        const goreUvs = [];
        const goreIdx = [];
        const deckPos = [];
        const deckIdx = [];
        const slabDepth = 1.65;

        function pushOutwardQuad(ia, ib, ic, id, outX, outY, outZ) {
          const ax = deckPos[ia * 3], ay = deckPos[ia * 3 + 1], az = deckPos[ia * 3 + 2];
          const bx = deckPos[ib * 3], by = deckPos[ib * 3 + 1], bz = deckPos[ib * 3 + 2];
          const cx = deckPos[ic * 3], cy = deckPos[ic * 3 + 1], cz = deckPos[ic * 3 + 2];
          const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
          const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
          const nx = e1y * e2z - e1z * e2y;
          const ny = e1z * e2x - e1x * e2z;
          const nz = e1x * e2y - e1y * e2x;
          if (nx * outX + ny * outY + nz * outZ >= 0) {
            deckIdx.push(ia, ib, ic, ia, ic, id);
          } else {
            deckIdx.push(ia, ic, ib, ia, id, ic);
          }
        }

        for (let i = 0; i < goreSlices.length; i++) {
          const g = goreSlices[i];
          gorePos.push(g.hx, g.s.y + 0.048, g.hz, g.ix, g.s.y + 0.048, g.iz);
          goreUvs.push(0, g.dFromTip / 6.0, Math.min(1, g.gap / 3.8), g.dFromTip / 6.0);

          const botY = g.s.y - slabDepth;
          const topY = g.s.y - 0.03;
          deckPos.push(
            g.hx, topY, g.hz,
            g.ix, topY, g.iz,
            g.hx, botY, g.hz,
            g.ix, botY, g.iz
          );

          if (i > 0) {
            const p = goreSlices[i - 1];
            const b = (i - 1) * 2;
            goreIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);

            const db = (i - 1) * 4;
            const dn = i * 4;
            const midHIx = (p.ix + g.ix - p.hx - g.hx) * 0.5;
            const midHIz = (p.iz + g.iz - p.hz - g.hz) * 0.5;
            // Bottom face (-Y)
            pushOutwardQuad(db + 2, dn + 2, dn + 3, db + 3, 0, -1, 0);
            // H-side wall (faces away from I)
            pushOutwardQuad(db + 0, dn + 0, dn + 2, db + 2, -midHIx, 0, -midHIz);
            // I-side wall (faces away from H)
            pushOutwardQuad(db + 1, db + 3, dn + 3, dn + 1, midHIx, 0, midHIz);

            goreQuads.push({
              ax: p.hx, az: p.hz,
              bx: g.hx, bz: g.hz,
              cx: g.ix, cz: g.iz,
              dx: p.ix, dz: p.iz,
              y: (p.s.y + g.s.y) * 0.5,
              minX: Math.min(p.hx, g.hx, g.ix, p.ix) - 0.8,
              maxX: Math.max(p.hx, g.hx, g.ix, p.ix) + 0.8,
              minZ: Math.min(p.hz, g.hz, g.iz, p.iz) - 0.8,
              maxZ: Math.max(p.hz, g.hz, g.iz, p.iz) + 0.8,
              zone: mergeCfg.zone || "HIGHWAY MERGE",
            });
          }
        }

        const lastIdx = goreSlices.length - 1;
        const lastD = lastIdx * 4;
        const prevS = goreSlices[lastIdx - 1];
        const lastS = goreSlices[lastIdx];
        const endOutX = (lastS.hx + lastS.ix - prevS.hx - prevS.ix) * 0.5;
        const endOutZ = (lastS.hz + lastS.iz - prevS.hz - prevS.iz) * 0.5;
        pushOutwardQuad(lastD + 0, lastD + 1, lastD + 3, lastD + 2, endOutX, 0, endOutZ);

        const gGeo = new THREE.BufferGeometry();
        gGeo.setAttribute("position", new THREE.Float32BufferAttribute(gorePos, 3));
        gGeo.setAttribute("uv", new THREE.Float32BufferAttribute(goreUvs, 2));
        gGeo.setIndex(goreIdx);
        gGeo.computeVertexNormals();
        roadGroup.add(new THREE.Mesh(gGeo, goreChevronMat));

        const dGeo = new THREE.BufferGeometry();
        dGeo.setAttribute("position", new THREE.Float32BufferAttribute(deckPos, 3));
        dGeo.setIndex(deckIdx);
        dGeo.computeVertexNormals();
        bridgeUndersideGroup.add(new THREE.Mesh(dGeo, bridgeDeckUndersideMat));

        const nose = goreSlices[goreSlices.length - 1];
        const outSign = Math.sign(mergeCfg.axis === "x" ? nose.iz - nose.hz : nose.ix - nose.hx) || 1;
        const hwX = mergeCfg.axis === "z" ? mergeCfg.edgeCoord + outSign * 0.48 : nose.hx;
        const hwZ = mergeCfg.axis === "x" ? mergeCfg.edgeCoord + outSign * 0.48 : nose.hz;
        const iwX = nose.s.x + nose.s.rx * mSide * (mergeCfg.halfWRef + 0.48);
        const iwZ = nose.s.z + nose.s.rz * mSide * (mergeCfg.halfWRef + 0.48);

        const capDx = iwX - hwX;
        const capDz = iwZ - hwZ;
        const capLen = Math.hypot(capDx, capDz);
        if (capLen > 0.25) {
          const capMx = (hwX + iwX) * 0.5;
          const capMz = (hwZ + iwZ) * 0.5;
          const capYaw = Math.atan2(capDx, capDz);
          barrierBatch.push({ x: capMx, y: nose.s.y + 0.52, z: capMz, sx: 0.72, sy: 1.04, sz: capLen + 0.65, rx: 0, ry: capYaw, rz: 0 });
          railBatch.push({ x: capMx, y: nose.s.y + 1.24, z: capMz, sx: 0.2, sy: 0.2, sz: capLen + 0.65, rx: 0, ry: capYaw, rz: 0 });
          addOBB(capMx, capMz, 0.45, capLen * 0.5 + 0.3, capYaw, nose.s.y - 1.5, nose.s.y + 3.2);

          const awayDir = isStart ? mergeCfg.dir : -mergeCfg.dir;
          const cushX = capMx - (mergeCfg.axis === "x" ? awayDir * 0.75 : 0);
          const cushZ = capMz - (mergeCfg.axis === "z" ? awayDir * 0.75 : 0);
          const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 1.06, 12), goreCushionMat);
          cushion.position.set(cushX, nose.s.y + 0.53, cushZ);
          scene.add(cushion);
          addCircleCollider(cushX, cushZ, 0.72, nose.s.y - 1.0, nose.s.y + 2.5, false);
        }

        const awayDir = isStart ? mergeCfg.dir : -mergeCfg.dir;
        const fillLen = 10.5;
        const fEndX = hwX + (mergeCfg.axis === "x" ? awayDir * fillLen : 0);
        const fEndZ = hwZ + (mergeCfg.axis === "z" ? awayDir * fillLen : 0);
        const fEndY = mergeCfg.axis === "x" && mergeCfg.edgeCoord === -11.0 ? evalGoldenBayH(fEndX) : nose.s.y;
        const fDx = fEndX - hwX;
        const fDy = fEndY - nose.s.y;
        const fDz = fEndZ - hwZ;
        const fHoriz = Math.hypot(fDx, fDz) || 1;
        const fLen3D = Math.hypot(fHoriz, fDy);
        const fYaw = Math.atan2(fDx, fDz);
        const fPitch = -Math.atan2(fDy, fHoriz);
        const fMx = (hwX + fEndX) * 0.5;
        const fMy = (nose.s.y + fEndY) * 0.5;
        const fMz = (hwZ + fEndZ) * 0.5;

        barrierBatch.push({ x: fMx, y: fMy + 0.52, z: fMz, sx: 0.7, sy: 1.04, sz: fLen3D + 0.3, rx: fPitch, ry: fYaw, rz: 0 });
        railBatch.push({ x: fMx, y: fMy + 1.24, z: fMz, sx: 0.18, sy: 0.18, sz: fLen3D + 0.3, rx: fPitch, ry: fYaw, rz: 0 });
        addOBB(fMx, fMz, 0.42, fLen3D * 0.5 + 0.15, fYaw, Math.min(nose.s.y, fEndY) - 1.5, Math.max(nose.s.y, fEndY) + 3.2);
      }
    }

    const rbtCurb = new THREE.Mesh(new THREE.CylinderGeometry(23.5, 24.2, 0.45, 28), jerseyBarrierMat);
    rbtCurb.position.set(1080, 0.22, -140);
    rbtCurb.receiveShadow = true;
    scene.add(rbtCurb);
    const rbtTurf = new THREE.Mesh(
      new THREE.CylinderGeometry(22.6, 22.6, 0.5, 28),
      new THREE.MeshStandardMaterial({ color: 0x3b6e32, roughness: 0.9 })
    );
    rbtTurf.position.set(1080, 0.24, -140);
    scene.add(rbtTurf);
    addCircleCollider(1080, -140, 24.2, -1, 3.0, false);

    const girderBatch = [];
    const barrierBatch = [];
    const railBatch = [];
    const pierBatch = [];
    const ceilingStripBatch = [];
    const wallStripBatch = [];
    const neonBatches = new Map();
    const pendingGpsLinks = [];

    const allSegments = [];
    const segGrid = new Map();
    const SEG_CELL = 64;

    function indexSegment(seg) {
      allSegments.push(seg);
      const pad = Math.max(seg.leftA, seg.rightA, seg.leftB, seg.rightB) + 3.0;
      const minCX = Math.floor((Math.min(seg.x1, seg.x2) - pad) / SEG_CELL);
      const maxCX = Math.floor((Math.max(seg.x1, seg.x2) + pad) / SEG_CELL);
      const minCZ = Math.floor((Math.min(seg.z1, seg.z2) - pad) / SEG_CELL);
      const maxCZ = Math.floor((Math.max(seg.z1, seg.z2) + pad) / SEG_CELL);
      for (let gx = minCX; gx <= maxCX; gx++) {
        for (let gz = minCZ; gz <= maxCZ; gz++) {
          const key = `${gx},${gz}`;
          if (!segGrid.has(key)) segGrid.set(key, []);
          segGrid.get(key).push(seg);
        }
      }
    }

    function overlapsAnyRoad(excludeId, x, y, z, pad = 0.85) {
      if (isInsideMainRoad3D && isInsideMainRoad3D(x, y, z, pad)) return true;
      if (isInsideOtherCorridor3D(excludeId, x, y, z, pad)) return true;
      return false;
    }

    function segmentOverlapsAnyRoad(excludeId, ax, ay, az, bx, by, bz, pad = 1.4) {
      for (let f = 0; f <= 1.001; f += 0.25) {
        const sx = ax + (bx - ax) * f;
        const sy = ay + (by - ay) * f;
        const sz = az + (bz - az) * f;
        if (overlapsAnyRoad(excludeId, sx, sy, sz, pad)) return true;
      }
      return false;
    }
    const tubeArchMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x0f1f36,
      emissiveIntensity: 0.55,
      roughness: 0.72,
      metalness: 0.32,
      side: THREE.DoubleSide,
    });
    const underWallMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x1e293b,
      emissiveIntensity: 0.32,
      roughness: 0.82,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const underLightMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0x38bdf8, emissiveIntensity: 3.0 });
    const wallLedMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 2.2 });

    PRE_SAMPLED.forEach(({ cfg, samples, totalHorizDist }) => {
      const roadMat = matLookup[cfg.matKey] || roadMatCity;
      const gY = cfg.groundRibbonY !== undefined ? cfg.groundRibbonY : 0.024;
      const ribbon = buildSplineRibbon(samples, cfg.halfW, roadMat, 20.0, gY, 0.04);
      ribbon.updateMatrix();
      ribbon.matrixAutoUpdate = false;
      roadGroup.add(ribbon);

      if (!cfg.startMerge && !cfg.endMerge && cfg.kind !== "bridge" && cfg.kind !== "viaduct") {
        const shadowRibbon = buildSplineRibbon(samples, cfg.halfW, roadShadowMat, 20.0, 0.098, 0.106);
        shadowRibbon.receiveShadow = true;
        shadowRibbon.updateMatrix();
        shadowRibbon.matrixAutoUpdate = false;
        roadShadowGroup.add(shadowRibbon);
      }

      if (cfg.startMerge) {
        buildMergeMarkings(samples, totalHorizDist, { ...cfg.startMerge, halfWRef: cfg.halfW, zone: cfg.zone }, true);
      }
      if (cfg.endMerge) {
        buildMergeMarkings(samples, totalHorizDist, { ...cfg.endMerge, halfWRef: cfg.halfW, zone: cfg.zone }, false);
      }

      const wallTops = cfg.underpassWalls ? new Array(samples.length).fill(null) : null;
      if (wallTops) {
        for (let i = 0; i < samples.length; i++) {
          const s = samples[i];
          if (s.y >= -0.02) {
            wallTops[i] = null;
            continue;
          }
          let underCrossing = false;
          let underElevatedRamp = false;
          if (cfg.overpassCrossings) {
            for (let k = 0; k < cfg.overpassCrossings.length; k++) {
              const ov = cfg.overpassCrossings[k];
              if (Math.abs(s.z - ov.z) <= ov.halfW + 0.4) {
                if (ov.addDeck) underCrossing = true;
                else underElevatedRamp = true;
                break;
              }
            }
          }
          if (cfg.isTubeTunnel) {
            const rampFade = smooth01((-s.y - 0.02) / 1.4);
            const approachTop = 0.04 + 0.54 * rampFade;
            const tubeBlend = Math.min(
              smooth01((cfg.tubeMaxZ + 16 - s.z) / 16),
              smooth01((s.z - (cfg.tubeMinZ - 16)) / 16)
            );
            wallTops[i] = THREE.MathUtils.lerp(approachTop, Math.min(s.y + 1.9, -5.9), tubeBlend);
          } else if (underCrossing) {
            wallTops[i] = -0.58;
          } else if (underElevatedRamp) {
            wallTops[i] = 0.02;
          } else {
            const rampFade = smooth01((-s.y - 0.02) / 1.4);
            wallTops[i] = 0.04 + 0.54 * rampFade;
          }
        }
        [-1, 1].forEach((side) => {
          const wallMesh = buildContinuousWallMesh(samples, side, cfg.halfW - 0.1, cfg.halfW + 1.25, wallTops, underWallMat);
          if (wallMesh) scene.add(wallMesh);
        });
      }

      const mapStep = cfg.segs > 50 ? 2 : 1;
      const activeBarrierSides = cfg.barrierSides || [-1, 1];
      const skipStartM = cfg.barrierSkipStartM || 0;
      const minBarY = cfg.minBarrierY !== undefined ? cfg.minBarrierY : -999;

      for (let i = 0; i < cfg.segs; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const horizLen = Math.hypot(dx, dz) || 0.001;
        const segLen3D = Math.hypot(dx, dy, dz);
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, horizLen);
        const distMid = (a.dist + b.dist) * 0.5;

        let hasOverpassAbove = false;
        let overlapsGroundCrossing = false;
        if (cfg.overpassCrossings) {
          const segMinZ = Math.min(a.z, b.z) - 0.25;
          const segMaxZ = Math.max(a.z, b.z) + 0.25;
          for (let k = 0; k < cfg.overpassCrossings.length; k++) {
            const ov = cfg.overpassCrossings[k];
            if (Math.abs(mz - ov.z) <= ov.halfW) {
              hasOverpassAbove = true;
            }
            if (ov.addDeck && segMaxZ >= ov.z - ov.halfW - 0.3 && segMinZ <= ov.z + ov.halfW + 0.3) {
              overlapsGroundCrossing = true;
            }
          }
        }

        indexSegment({
          x1: a.x, y1: a.y, z1: a.z,
          x2: b.x, y2: b.y, z2: b.z,
          dx, dy, dz,
          lenSqXZ: dx * dx + dz * dz || 1,
          horizLen,
          halfW: cfg.halfW,
          leftA: a.leftOff,
          rightA: a.rightOff,
          leftB: b.leftOff,
          rightB: b.rightOff,
          kind: cfg.kind,
          surfaceType: cfg.surfaceType || null,
          zone: cfg.zone,
          hasOverpassAbove,
          overpassCrossings: cfg.overpassCrossings || null,
          isTubeTunnel: Boolean(cfg.isTubeTunnel),
          tubeMinZ: cfg.tubeMinZ || 0,
          tubeMaxZ: cfg.tubeMaxZ || 0,
        });

        if (i % mapStep === 0) {
          const bMap = samples[Math.min(cfg.segs, i + mapStep)];
          roadSegments.push({ x1: a.x, z1: a.z, x2: bMap.x, z2: bMap.z, w: cfg.halfW * 2, kind: cfg.kind });
        }

        const leftMid = (a.leftOff + b.leftOff) * 0.5;
        const rightMid = (a.rightOff + b.rightOff) * 0.5;
        const actualW = leftMid + rightMid;
        const centerShift = (rightMid - leftMid) * 0.5;
        const midRx = (a.rx + b.rx) * 0.5;
        const midRz = (a.rz + b.rz) * 0.5;
        const gx = mx + midRx * centerShift;
        const gz = mz + midRz * centerShift;

        if ((my > 1.35 || (cfg.kind === "bridge" && my > 0.15)) && actualW > 0.75) {
          girderBatch.push({
            x: gx,
            y: my - 1.15,
            z: gz,
            sx: actualW + 0.6,
            sy: 1.65,
            sz: segLen3D + 0.3,
            rx: pitch,
            ry: yaw,
            rz: 0,
          });

          if (cfg.neonIdx !== undefined && my > 4.0) {
            const matIdx = ((cfg.neonIdx % neonMaterials.length) + neonMaterials.length) % neonMaterials.length;
            if (!neonBatches.has(matIdx)) neonBatches.set(matIdx, []);
            const bucket = neonBatches.get(matIdx);
            [-1, 1].forEach((side) => {
              if (a.openSide === side || b.openSide === side) return;
              const offA = (side === -1 ? a.leftOff : a.rightOff) + 0.65;
              const offB = (side === -1 ? b.leftOff : b.rightOff) + 0.65;
              const axN = a.x + a.rx * side * offA, azN = a.z + a.rz * side * offA;
              const bxN = b.x + b.rx * side * offB, bzN = b.z + b.rz * side * offB;
              if (segmentOverlapsAnyRoad(cfg.id, axN, a.y, azN, bxN, b.y, bzN, 1.0)) return;
              const nx = (axN + bxN) * 0.5, nz = (azN + bzN) * 0.5;
              const eDx = bxN - axN, eDz = bzN - azN;
              const eH = Math.hypot(eDx, eDz) || 0.001;
              bucket.push({
                x: nx,
                y: my - 0.65,
                z: nz,
                sx: 0.22,
                sy: 0.26,
                sz: Math.hypot(eDx, dy, eDz) + 0.2,
                rx: -Math.atan2(dy, eH),
                ry: Math.atan2(eDx, eDz),
                rz: 0,
              });
            });
          }

          if (cfg.piers && my > (cfg.minPierY !== undefined ? cfg.minPierY : 5.2) && actualW > cfg.halfW * 1.5 && i % 5 === 2) {
            const pierTop = Math.min(a.y, b.y) - 1.35;
            const pierBot = -4.0;
            const blockedBelow =
              overlapsAnyRoad(cfg.id, gx, 0, gz, 2.4) ||
              overlapsAnyRoad(cfg.id, gx, pierTop * 0.5, gz, 2.4);
            if (!blockedBelow && pierTop > pierBot + 1.0) {
              pierBatch.push({ x: gx, y: (pierTop + pierBot) * 0.5, z: gz, sx: 1.5, sy: pierTop - pierBot, sz: 1.5, rx: 0, ry: 0, rz: 0 });
              addCircleCollider(gx, gz, 1.45, -2, pierTop, false);
            }
          }
        }

        if (cfg.barriers && distMid >= skipStartM && my >= minBarY) {
          const bh = cfg.lowGuardrail ? 0.82 : 1.04;
          activeBarrierSides.forEach((side) => {
            if (a.openSide === side || b.openSide === side) return;
            const offA = (side === -1 ? a.leftOff : a.rightOff) + 0.48;
            const offB = (side === -1 ? b.leftOff : b.rightOff) + 0.48;
            const axB = a.x + a.rx * side * offA;
            const azB = a.z + a.rz * side * offA;
            const bxB = b.x + b.rx * side * offB;
            const bzB = b.z + b.rz * side * offB;

            if (segmentOverlapsAnyRoad(cfg.id, axB, a.y, azB, bxB, b.y, bzB, 2.0)) return;

            const mxB = (axB + bxB) * 0.5;
            const mzB = (azB + bzB) * 0.5;
            const eDx = bxB - axB;
            const eDz = bzB - azB;
            const eH = Math.hypot(eDx, eDz) || 0.001;
            const eLen3D = Math.hypot(eDx, dy, eDz);
            const eYaw = Math.atan2(eDx, eDz);
            const ePitch = -Math.atan2(dy, eH);

            barrierBatch.push({ x: mxB, y: my + bh * 0.5, z: mzB, sx: 0.68, sy: bh, sz: eLen3D + 0.25, rx: ePitch, ry: eYaw, rz: 0 });
            railBatch.push({ x: mxB, y: my + bh + 0.22, z: mzB, sx: 0.2, sy: 0.2, sz: eLen3D + 0.25, rx: ePitch, ry: eYaw, rz: 0 });
            addOBB(mxB, mzB, 0.42, eLen3D * 0.5 + 0.12, eYaw, my - 1.5, my + 3.2);
          });
        }

        if (wallTops && wallTops[i] !== null && wallTops[i + 1] !== null) {
          const topAvg = (wallTops[i] + wallTops[i + 1]) * 0.5;
          const inSubseaTube = Boolean(cfg.isTubeTunnel && mz >= cfg.tubeMinZ && mz <= cfg.tubeMaxZ);
          const colMaxY = overlapsGroundCrossing ? -0.6 : hasOverpassAbove ? 0.05 : inSubseaTube ? my + 4.5 : topAvg + 1.0;

          [-1, 1].forEach((side) => {
            const wx = mx + a.rx * side * (cfg.halfW + 0.48);
            const wz = mz + a.rz * side * (cfg.halfW + 0.48);
            addOBB(wx, wz, 0.58, segLen3D * 0.5 + 0.15, yaw, my - 1.5, colMaxY);

            if (i % 4 === 1 && my < -1.4) {
              wallStripBatch.push({
                x: mx + a.rx * side * (cfg.halfW - 0.04),
                y: my + 0.95,
                z: mz + a.rz * side * (cfg.halfW - 0.04),
                sx: 0.12,
                sy: 0.22,
                sz: 1.8,
                rx: pitch,
                ry: yaw,
                rz: 0,
              });
            }
          });

          if (inSubseaTube && i % 4 === 1) {
            ceilingStripBatch.push({ x: mx, y: -3.15, z: mz, sx: 4.4, sy: 0.24, sz: 3.2, rx: 0, ry: yaw, rz: 0 });
          }
        }
      }

      if (cfg.overpassCrossings) {
        cfg.overpassCrossings.forEach((ov) => {
          if (!ov.addDeck) return;
          const spanX = cfg.halfW * 2 + 4.6;
          const deck = new THREE.Mesh(new THREE.BoxGeometry(spanX, 0.56, ov.halfW * 2), underWallMat);
          deck.position.set(165, -0.34, ov.z);
          bridgeUndersideGroup.add(deck);

          [-ov.halfW * 0.52, 0, ov.halfW * 0.52].forEach((zOff) => {
            ceilingStripBatch.push({ x: 165, y: -0.64, z: ov.z + zOff, sx: 8.2, sy: 0.16, sz: 1.1, rx: 0, ry: 0, rz: 0 });
          });

          [-1, 1].forEach((side) => {
            const gz = ov.z + side * (ov.halfW + 0.12);
            barrierBatch.push({ x: 165, y: 0.48, z: gz, sx: spanX, sy: 0.96, sz: 0.72, rx: 0, ry: 0, rz: 0 });
            railBatch.push({ x: 165, y: 1.18, z: gz, sx: spanX, sy: 0.18, sz: 0.22, rx: 0, ry: 0, rz: 0 });
            addOBB(165, gz, spanX * 0.5, 0.45, 0, -0.5, 2.6);
          });
        });
      }

      if (cfg.isTubeTunnel) {
        const len = cfg.tubeMaxZ - cfg.tubeMinZ;
        const midZ = (cfg.tubeMaxZ + cfg.tubeMinZ) * 0.5;
        const archR = cfg.halfW + 1.65;
        const archScaleY = 0.90;
        const archGeo = new THREE.CylinderGeometry(archR, archR, len, 28, 1, true, -Math.PI / 2, Math.PI);
        archGeo.rotateX(-Math.PI / 2);
        const tube = new THREE.Mesh(archGeo, tubeArchMat);
        tube.position.set(1530, -9.5, midZ);
        tube.scale.set(1.0, archScaleY, 1.0);
        scene.add(tube);

        const archTopY = -9.5 + archR * archScaleY;
        [cfg.tubeMinZ, cfg.tubeMaxZ].forEach((pz) => {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(cfg.halfW * 2 + 5.2, 2.2, 3.2), underWallMat);
          cap.position.set(1530, archTopY + 0.1, pz);
          scene.add(cap);
        });
      }

      if (addGpsNode && linkGps) {
        const step = Math.max(4, Math.floor(cfg.segs / 7));
        const startIdx = cfg.closed ? 0 : step;
        let firstKey = null;
        let prevKey = null;
        for (let i = startIdx; i < cfg.segs; i += step) {
          const s = samples[i];
          const k = `cr_${cfg.id}_${i}`;
          addGpsNode(k, s.x, s.z);
          if (!firstKey) firstKey = k;
          if (prevKey) pendingGpsLinks.push([prevKey, k]);
          prevKey = k;
        }
        if (cfg.closed && firstKey && prevKey && firstKey !== prevKey) {
          pendingGpsLinks.push([prevKey, firstKey]);
        }
        if (firstKey && cfg.gpsConnectStart) pendingGpsLinks.push([cfg.gpsConnectStart, firstKey]);
        if (prevKey && cfg.gpsConnectEnd) pendingGpsLinks.push([prevKey, cfg.gpsConnectEnd]);
        if (cfg.gpsExtraLinks) {
          cfg.gpsExtraLinks.forEach(([aKey, bKey]) => pendingGpsLinks.push([aKey, bKey]));
        }
      }
    });

    if (linkGps) {
      for (let i = 0; i < pendingGpsLinks.length; i++) {
        linkGps(pendingGpsLinks[i][0], pendingGpsLinks[i][1]);
      }
    }

    const dummy = new THREE.Object3D();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const cylGeo = new THREE.CylinderGeometry(0.85, 1.0, 1, 8);

    function flushInst(geo, mat, list, targetParent, castShadow = false) {
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.frustumCulled = false;
      inst.castShadow = castShadow;
      inst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz, "YXZ");
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.updateMatrix();
      inst.matrixAutoUpdate = false;
      targetParent.add(inst);
    }

    flushInst(boxGeo, bridgeDeckUndersideMat, girderBatch, bridgeUndersideGroup, false);
    flushInst(boxGeo, jerseyBarrierMat, barrierBatch, scene, false);
    flushInst(boxGeo, steelRailMat, railBatch, scene, false);
    flushInst(cylGeo, pierMat, pierBatch, scene, true);
    flushInst(boxGeo, underLightMat, ceilingStripBatch, scene, false);
    flushInst(boxGeo, wallLedMat, wallStripBatch, scene, false);
    neonBatches.forEach((list, matIdx) => {
      flushInst(boxGeo, neonMaterials[matIdx] || neonMaterials[3], list, scene, false);
    });

    function querySegmentsNear(x, z) {
      const gx = Math.floor(x / SEG_CELL);
      const gz = Math.floor(z / SEG_CELL);
      return segGrid.get(`${gx},${gz}`) || null;
    }

    function querySegmentsInRadius(x, z, radius) {
      const minCX = Math.floor((x - radius) / SEG_CELL);
      const maxCX = Math.floor((x + radius) / SEG_CELL);
      const minCZ = Math.floor((z - radius) / SEG_CELL);
      const maxCZ = Math.floor((z + radius) / SEG_CELL);
      if (minCX === maxCX && minCZ === maxCZ) {
        return segGrid.get(`${minCX},${minCZ}`) || null;
      }
      const out = [];
      const seen = new Set();
      for (let gx = minCX; gx <= maxCX; gx++) {
        for (let gz = minCZ; gz <= maxCZ; gz++) {
          const list = segGrid.get(`${gx},${gz}`);
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const s = list[i];
            if (!seen.has(s)) {
              seen.add(s);
              out.push(s);
            }
          }
        }
      }
      return out.length ? out : null;
    }

    function pointInTri2D(px, pz, ax, az, bx, bz, cx, cz) {
      const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz);
      const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz);
      const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
      const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
      const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
      return !(hasNeg && hasPos);
    }

    function sampleSurface(x, z, currentY, heading) {
      const list = querySegmentsNear(x, z) || [];

      const carFX = -Math.sin(heading);
      const carFZ = -Math.cos(heading);
      let best = null;
      let bestInBounds = false;
      let bestHeight = -Infinity;
      let bestAlongOff = Infinity;

      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const ux = s.dx / s.horizLen;
        const uz = s.dz / s.horizLen;
        const relX = x - s.x1;
        const relZ = z - s.z1;

        const along = relX * ux + relZ * uz;
        if (along < -0.65 || along > s.horizLen + 0.65) continue;

        const t = THREE.MathUtils.clamp(along / s.horizLen, 0, 1);
        const signedRight = -relX * uz + relZ * ux;
        const lOff = THREE.MathUtils.lerp(s.leftA, s.leftB, t);
        const rOff = THREE.MathUtils.lerp(s.rightA, s.rightB, t);
        if (signedRight < -(lOff + 0.65) || signedRight > rOff + 0.65) continue;

        const h = s.y1 + s.dy * t;
        if (currentY < h - 1.8) continue;

        if (h < -1.0 && currentY > -1.2) {
          if (s.isTubeTunnel && z >= s.tubeMinZ && z <= s.tubeMaxZ) continue;
          if (s.overpassCrossings) {
            let underOverpass = false;
            for (let k = 0; k < s.overpassCrossings.length; k++) {
              const ov = s.overpassCrossings[k];
              if (Math.abs(z - ov.z) <= ov.halfW + 1.0) {
                underOverpass = true;
                break;
              }
            }
            if (underOverpass) continue;
          }
        }

        const inBounds = along >= 0 && along <= s.horizLen;
        const alongOff = Math.max(0, -along, along - s.horizLen);

        let better = false;
        if (!best) {
          better = true;
        } else if (inBounds !== bestInBounds) {
          better = inBounds;
        } else if (inBounds) {
          better = h > bestHeight;
        } else {
          better = alongOff < bestAlongOff - 0.05 || (Math.abs(alongOff - bestAlongOff) <= 0.05 && h > bestHeight);
        }

        if (better) {
          bestInBounds = inBounds;
          bestHeight = h;
          bestAlongOff = alongOff;

          const slopeAlong = (s.dy / s.horizLen) * (ux * carFX + uz * carFZ);
          const inTube = s.isTubeTunnel && z >= s.tubeMinZ && z <= s.tubeMaxZ;
          best = {
            height: h + 0.03,
            slopePitch: Math.atan(slopeAlong),
            surfaceType: inTube ? "TUNNEL" : s.surfaceType ? s.surfaceType : h > 1.2 ? "BRIDGE" : "ROAD",
            onRoad: true,
            overWater: false,
            inTunnel: inTube,
            hitWall: false,
            isJumpRamp: false,
            zone: s.zone,
          };
        }
      }

      if (!best) {
        for (let i = 0; i < goreQuads.length; i++) {
          const g = goreQuads[i];
          if (x < g.minX || x > g.maxX || z < g.minZ || z > g.maxZ) continue;
          if (currentY < g.y - 1.8) continue;
          if (
            pointInTri2D(x, z, g.ax, g.az, g.bx, g.bz, g.cx, g.cz) ||
            pointInTri2D(x, z, g.ax, g.az, g.cx, g.cz, g.dx, g.dz)
          ) {
            return {
              height: g.y + 0.03,
              slopePitch: 0,
              surfaceType: g.y > 1.2 ? "BRIDGE" : "ROAD",
              onRoad: true,
              overWater: false,
              inTunnel: false,
              hitWall: false,
              isJumpRamp: false,
              zone: g.zone,
            };
          }
        }
      }
      return best;
    }

    function isPointOnRoad(x, z, pad = 1.4, maxHeight = 3.2) {
      const list = querySegmentsInRadius(x, z, pad + 12);
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const t = THREE.MathUtils.clamp(((x - s.x1) * s.dx + (z - s.z1) * s.dz) / s.lenSqXZ, 0, 1);
        const h = s.y1 + s.dy * t;
        if (h > maxHeight) continue;
        const px = s.x1 + s.dx * t;
        const pz = s.z1 + s.dz * t;
        const segHalfW = Math.max(
          s.halfW,
          THREE.MathUtils.lerp(s.leftA, s.leftB, t),
          THREE.MathUtils.lerp(s.rightA, s.rightB, t)
        );
        const lim = segHalfW + pad;
        if ((x - px) * (x - px) + (z - pz) * (z - pz) <= lim * lim) return true;
      }
      return false;
    }

    function isNearAnyCorridor(x, z, pad = 6.0) {
      const list = querySegmentsInRadius(x, z, pad + 12);
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const t = THREE.MathUtils.clamp(((x - s.x1) * s.dx + (z - s.z1) * s.dz) / s.lenSqXZ, 0, 1);
        const px = s.x1 + s.dx * t;
        const pz = s.z1 + s.dz * t;
        const segHalfW = Math.max(
          s.halfW,
          THREE.MathUtils.lerp(s.leftA, s.leftB, t),
          THREE.MathUtils.lerp(s.rightA, s.rightB, t)
        );
        const lim = segHalfW + pad;
        if ((x - px) * (x - px) + (z - pz) * (z - pz) <= lim * lim) return true;
      }
      return false;
    }

    function isInSubseaTunnel(x, z, y = 0) {
      return y < -2.0 && x >= 1515 && x <= 1545 && z >= -780 && z <= -380;
    }

    return {
      sampleSurface,
      isPointOnRoad,
      isNearAnyCorridor,
      isInSubseaTunnel,
    };
  }

  return {
    ISLAND_TRENCH_HOLES,
    isMergeOpening,
    buildComplexNetwork,
  };
})();