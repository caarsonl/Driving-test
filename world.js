window.HorizonWorld = (() => {
  "use strict";
  const isMobileClient = typeof window !== "undefined" && ("ontouchstart" in window || (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches));

  // =========================================================================
  // 1. 6-CITY ARCHIPELAGO, MULTI-LEVEL SKYWAYS, PRESETS & FAST TRAVEL
  // =========================================================================
  const CONFIG = {
    WORLD_BOUNDS: { minX: -4300, maxX: 9800, minZ: -3600, maxZ: 5200 },
    ROAD_WIDTH: 16,
    HIGHWAY_WIDTH: 22,

    ISLANDS: [
      { id: "metro", name: "METRO BAY CITY", minX: -420, maxX: 320, minZ: -340, maxZ: 380 },
      {
        id: "palm",
        name: "PALM ISLAND MARINA",
        minX: 960,
        maxX: 1660,
        minZ: -380,
        maxZ: 360,
        hole: { minX: 1340, maxX: 1600, minZ: 60, maxZ: 290 },
      },
      { id: "pinecrest", name: "PINECREST ALPINE", minX: -420, maxX: 460, minZ: -1440, maxZ: -880 },
      { id: "apexia", name: "APEXIA METROPOLIS", minX: -420, maxX: 1620, minZ: 640, maxZ: 1480 },
      { id: "kuroshio", name: "KUROSHIO NEON DISTRICT", minX: -1160, maxX: -540, minZ: -140, maxZ: 780 },
      { id: "solara", name: "SOLARA MESA TECH CITY", minX: 1220, maxX: 1880, minZ: -1460, maxZ: -780 },
      { id: "aeroport", name: "HORIZON INTL AIRPORT", minX: -1200, maxX: 1620, minZ: 2040, maxZ: 2880 },
      { id: "redrock", name: "REDROCK DESERT BASIN", minX: 2260, maxX: 3380, minZ: -1460, maxZ: 960 },
      { id: "portwest", name: "WESTPORT MEGA-HARBOR", minX: -2560, maxX: -1680, minZ: -640, maxZ: 960 },
      { id: "glacier", name: "GLACIER SUMMIT HIGHLANDS", minX: -1160, maxX: 1580, minZ: -2920, maxZ: -2020 },
      { id: "emerald", name: "EMERALD COAST & OLD TOWN", minX: 2260, maxX: 4540, minZ: 1580, maxZ: 3980 },
      { id: "obsidian", name: "OBSIDIAN VOLCANIC ISLAND", minX: -3960, maxX: -1960, minZ: 1620, maxZ: 4160 },
      { id: "hk_lantau", name: "HK LANTAU & CHEK LAP KOK (1:64)", minX: 5000, maxX: 6500, minZ: 400, maxZ: 2400 },
      { id: "hk_kowloon", name: "HK KOWLOON PENINSULA (1:64)", minX: 7180, maxX: 8960, minZ: -200, maxZ: 1420 },
      { id: "hk_island", name: "HONG KONG ISLAND (1:64)", minX: 7180, maxX: 9120, minZ: 1860, maxZ: 3420 },
      { id: "hk_nt", name: "HK NEW TERRITORIES (1:64)", minX: 6940, maxX: 9120, minZ: -2240, maxZ: -620 },
    ],

    EXTRA_BRIDGES: [
      { id: "br_apex_air", name: "APEXIA–AIRPORT EXPRESS BRIDGE", axis: "z", coord: 0, start: 1480, end: 2040, halfW: 11.0, peakH: 22.0 },
      { id: "br_kuro_air", name: "KUROSHIO–AIRPORT BAY EXPRESSWAY", axis: "z", coord: -860, start: 780, end: 2040, halfW: 11.0, peakH: 26.0 },
      { id: "br_palm_red", name: "PALM–REDROCK DESERT CAUSEWAY", axis: "x", coord: 0, start: 1660, end: 2260, halfW: 11.0, peakH: 22.0 },
      { id: "br_sol_red",  name: "SOLARA–REDROCK MESA BRIDGE", axis: "x", coord: -960, start: 1880, end: 2260, halfW: 11.0, peakH: 18.0 },
      { id: "br_apex_red", name: "APEXIA–REDROCK CANYON BRIDGE", axis: "x", coord: 685, start: 1620, end: 2260, halfW: 11.0, peakH: 20.0 },
      { id: "br_wp_n",     name: "WESTPORT HARBOR BRIDGE", axis: "x", coord: 280, start: -1680, end: -1160, halfW: 11.0, peakH: 20.0 },
      { id: "br_wp_s",     name: "WESTPORT SOUTH SPAN", axis: "x", coord: 720, start: -1680, end: -1160, halfW: 10.0, peakH: 18.0 },
      { id: "br_kuro_glac", name: "NORTH BAY COASTAL EXPRESSWAY", axis: "z", coord: -620, start: -2020, end: -140, halfW: 11.0, peakH: 28.0 },
      { id: "br_pine_glac", name: "PINECREST–GLACIER SKYBRIDGE", axis: "z", coord: 400, start: -2020, end: -1440, halfW: 11.0, peakH: 24.0 },
      { id: "br_sol_glac",  name: "SOLARA–GLACIER HIGHLAND BRIDGE", axis: "z", coord: 1280, start: -2020, end: -1460, halfW: 11.0, peakH: 22.0 },
      { id: "br_red_eme",   name: "REDROCK–EMERALD BAY BRIDGE", axis: "z", coord: 2860, start: 960, end: 1580, halfW: 11.0, peakH: 24.0 },
      { id: "br_air_eme",   name: "AIRPORT–EMERALD COAST CAUSEWAY", axis: "x", coord: 2460, start: 1620, end: 2260, halfW: 11.0, peakH: 22.0 },
      { id: "br_wp_obs",    name: "WESTPORT–OBSIDIAN STRAIT BRIDGE", axis: "z", coord: -2080, start: 960, end: 1620, halfW: 11.0, peakH: 24.0 },
      { id: "br_obs_air",   name: "OBSIDIAN–AIRPORT EXPRESS CAUSEWAY", axis: "x", coord: 2460, start: -1960, end: -1200, halfW: 11.0, peakH: 24.0 },
      { id: "br_hzmb",      name: "HONG KONG–ZHUHAI–MACAU MEGA BRIDGE", axis: "x", coord: 1860, start: 4540, end: 5000, halfW: 12.0, peakH: 26.0 },
      { id: "br_tsingma",   name: "TSING MA SUSPENSION BRIDGE", axis: "x", coord: 1120, start: 6500, end: 7180, halfW: 12.0, peakH: 34.0 },
      { id: "br_hk_west",   name: "WESTERN HARBOUR CROSSING", axis: "z", coord: 7480, start: 1420, end: 1860, halfW: 11.0, peakH: 24.0 },
      { id: "br_hk_cross",  name: "VICTORIA CROSS-HARBOUR BRIDGE", axis: "z", coord: 8040, start: 1420, end: 1860, halfW: 12.0, peakH: 26.0 },
      { id: "br_hk_east",   name: "EASTERN HARBOUR CROSSING", axis: "z", coord: 8720, start: 1420, end: 1860, halfW: 11.0, peakH: 24.0 },
      { id: "br_lionrock",  name: "LION ROCK EXPRESSWAY BRIDGE", axis: "z", coord: 7760, start: -620, end: -200, halfW: 11.0, peakH: 24.0 },
      { id: "br_tate",      name: "TATE'S CAIRN EXPRESS BRIDGE", axis: "z", coord: 8520, start: -620, end: -200, halfW: 11.0, peakH: 24.0 },
    ],

    BRIDGE: { startX: 320, endX: 960, z: 0, halfW: 11.0, peakH: 24.0 },
    SOUTH_WEST_BRIDGE: { x: 0, startZ: 380, endZ: 640, halfW: 11.0, peakH: 13.5 },
    SOUTH_EAST_BRIDGE: { x: 1280, startZ: 360, endZ: 640, halfW: 11.0, peakH: 14.5 },
    WEST_APEXIA_BRIDGE: { z: 720, startX: -540, endX: -420, halfW: 10.0, peakH: 9.5 },
    TUNNEL: { x: 0, startZ: -340, endZ: -880, halfW: 11.0, height: 11.6 },
    VIADUCT: {
      eastStartX: 460,
      eastRampEndX: 580,
      curveCX: 1140,
      curveCZ: -1000,
      curveR: 140,
      southRampStartZ: -500,
      southEndZ: -380,
      deckH: 12.0,
      halfW: 11.0,
    },

    SKYWAY_EW: {
      axis: "x",
      coord: 60,
      rampUpStart: -960,
      rampUpEnd: -820,
      rampDownStart: 60,
      rampDownEnd: 200,
      deckH: 11.5,
      halfW: 9.2,
    },
    SKYWAY_NS: {
      axis: "z",
      coord: -72,
      rampUpStart: -225,
      rampUpEnd: -85,
      rampDownStart: 1040,
      rampDownEnd: 1185,
      deckH: 22.0,
      halfW: 9.2,
    },
    SKYWAY_SOLARA: {
      axis: "x",
      coord: -1140,
      rampUpStart: 1140,
      rampUpEnd: 1140,
      rampDownStart: 1600,
      rampDownEnd: 1745,
      deckH: 12.04,
      halfW: 9.8,
    },
  };

  const WARP_POINTS = [
    { name: "METRO BAY", x: 0, y: 0.2, z: 45, heading: 0 },
    { name: "SKYWAY STACK", x: -72, y: 22.2, z: 180, heading: 0 },
    { name: "LEVEL-4 OVERPASS", x: 85, y: 31.8, z: 582, heading: -Math.PI / 2 },
    { name: "METRO UNDERWAY", x: 165, y: 0.2, z: -215, heading: Math.PI },
    { name: "SUBSEA TUNNEL", x: 1540, y: 0.2, z: -285, heading: 0 },
    { name: "PINECREST TOUGE", x: -305, y: 0.2, z: -1025, heading: Math.PI / 2 },
    { name: "KUROSHIO NEON", x: -860, y: 0.2, z: 280, heading: 0 },
    { name: "APEXIA GP CIRCUIT", x: 460, y: 0.2, z: 915, heading: Math.PI },
    { name: "APEXIA SKYLINE", x: 0, y: 0.2, z: 820, heading: Math.PI },
    { name: "SOLARA MESA", x: 1520, y: 0.2, z: -960, heading: -Math.PI / 2 },
    { name: "SUSPENSION BRIDGE", x: 252, y: 0.2, z: 4.8, heading: -Math.PI / 2 },
    { name: "PALM ISLAND", x: 1030, y: 0.2, z: 0, heading: -Math.PI / 2 },
    { name: "SPIRAL GARAGE", x: -189.5, y: 0.2, z: -252, heading: 0 },
    { name: "METRO CAR WASH", x: 85, y: 0.2, z: -256, heading: 0 },
    { name: "ALPINE TUNNEL", x: 0, y: 0.2, z: -295, heading: 0 },
    { name: "PINECREST", x: 0, y: 0.2, z: -960, heading: 0 },
    { name: "AIRPORT RUNWAY", x: -1020, y: 0.2, z: 2460, heading: -Math.PI / 2 },
    { name: "REDROCK DESERT", x: 2860, y: 0.2, z: 0, heading: 0 },
    { name: "WESTPORT HARBOR", x: -2080, y: 0.2, z: 280, heading: Math.PI },
    { name: "HK CENTRAL", x: 7760, y: 0.2, z: 1960, heading: -Math.PI / 2 },
    { name: "HK MONG KOK · NATHAN RD", x: 7759.3, y: 0.2, z: 804, heading: 0.126 },
    { name: "HK TSING MA BRIDGE", x: 6460, y: 0.2, z: 1120, heading: -Math.PI / 2 },
    { name: "HKG AIRPORT RUNWAY", x: 5240, y: 0.2, z: 660, heading: -Math.PI / 2 },
    { name: "HK VICTORIA PEAK", x: 7650, y: 42.2, z: 2790, heading: -1.5 },
    { name: "HK SHA TIN", x: 8220, y: 0.2, z: -1360, heading: 0 },
    { name: "GLACIER SUMMIT", x: 0, y: 0.2, z: -2460, heading: -Math.PI / 2 },
    { name: "GLACIER ICE PASS", x: -540, y: 1.6, z: -2868, heading: -Math.PI / 2 },
    { name: "NORTH BAY BRIDGE", x: -620, y: 0.2, z: -120, heading: 0 },
    { name: "REDROCK DIRT STAGE", x: 3335, y: 0.2, z: -1160, heading: Math.PI },
    { name: "EMERALD OLD TOWN", x: 3420, y: 0.2, z: 2960, heading: -Math.PI / 2 },
    { name: "EMERALD BOARDWALK", x: 3640, y: 0.2, z: 3880, heading: -Math.PI / 2 },
    { name: "OBSIDIAN AUTOBAHN", x: -2080, y: 0.2, z: 2460, heading: Math.PI / 2 },
    { name: "OBSIDIAN SPACEPORT", x: -3080, y: 0.2, z: 2760, heading: Math.PI },
    { name: "OBSIDIAN RALLY", x: -3845, y: 0.8, z: 2180, heading: Math.PI },
  ];

  const TIME_PRESETS = [
    {
      name: "SUNSET",
      skyTop: 0x16224a,
      skyHorizon: 0xf47b47,
      skyBottom: 0x3b1d2e,
      fog: 0xb65549,
      fogDensity: 0.00038,
      sunColor: 0xffa85c,
      sunIntensity: 1.65,
      sunPos: [-360, 102, -280],
      hemiSky: 0xfdba74,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.74,
      ambientRoad: 0x543e49,
      waterDeep: 0x061b36,
      waterShallow: 0x16647a,
      windowGlow: 0.92,
      neonGlow: 2.35,
      headlights: true,
      nightMix: 0.18,
      dryRate: 0.045,
      puddleDryRate: 0.011,
      exposure: 1.04,
    },
    {
      name: "NIGHT",
      skyTop: 0x020510,
      skyHorizon: 0x0d1b38,
      skyBottom: 0x040710,
      fog: 0x071024,
      fogDensity: 0.00046,
      sunColor: 0x7cb8ff,
      sunIntensity: 0.48,
      sunPos: [160, 310, -240],
      hemiSky: 0x22416b,
      hemiGround: 0x050811,
      hemiIntensity: 0.56,
      ambientRoad: 0x1f3152,
      waterDeep: 0x020a18,
      waterShallow: 0x0a2847,
      windowGlow: 1.68,
      neonGlow: 3.35,
      headlights: true,
      nightMix: 1.0,
      dryRate: 0.022,
      puddleDryRate: 0.0055,
      exposure: 1.10,
    },
    {
      name: "DAY",
      skyTop: 0x1a52d6,
      skyHorizon: 0xa2defd,
      skyBottom: 0x60a5fa,
      fog: 0x9cd4f7,
      fogDensity: 0.00030,
      sunColor: 0xfff7e8,
      sunIntensity: 1.72,
      sunPos: [280, 380, 220],
      hemiSky: 0xdbeafe,
      hemiGround: 0x3f6212,
      hemiIntensity: 0.86,
      ambientRoad: 0x6b7482,
      waterDeep: 0x04345c,
      waterShallow: 0x0d94b8,
      windowGlow: 0.08,
      neonGlow: 0.45,
      headlights: false,
      nightMix: 0.0,
      dryRate: 0.072,
      puddleDryRate: 0.017,
      exposure: 1.00,
    },
  ];

  const WEATHER_PRESETS = [
    {
      name: "CLEAR",
      rainCount: 0,
      splashCount: 0,
      rainSpeed: 0,
      rainTiltX: 0,
      rainIntensity: 0.0,
      cloudCover: 0.3,
      wetRate: 0.0,
      targetMoisture: 0.0,
      puddleFillRate: 0.0,
      targetPuddle: 0.0,
      waveStrength: 0.48,
      fogMult: 1.0,
      skyDarken: 1.0,
      sunMult: 1.0,
      forceHeadlights: false,
      lightning: false,
      rainAudio: 0.0,
    },
    {
      name: "RAIN",
      rainCount: 1350,
      splashCount: 95,
      rainSpeed: 46,
      rainTiltX: 3.8,
      rainIntensity: 0.75,
      cloudCover: 0.82,
      wetRate: 0.085,
      targetMoisture: 0.84,
      puddleFillRate: 0.052,
      targetPuddle: 0.82,
      waveStrength: 0.92,
      fogMult: 1.45,
      skyDarken: 0.68,
      sunMult: 0.58,
      forceHeadlights: true,
      lightning: false,
      rainAudio: 0.14,
    },
    {
      name: "STORM",
      rainCount: 2000,
      splashCount: 150,
      rainSpeed: 66,
      rainTiltX: 12.0,
      rainIntensity: 1.0,
      cloudCover: 0.96,
      wetRate: 0.145,
      targetMoisture: 1.0,
      puddleFillRate: 0.095,
      targetPuddle: 1.0,
      waveStrength: 1.55,
      fogMult: 1.9,
      skyDarken: 0.46,
      sunMult: 0.34,
      forceHeadlights: true,
      lightning: true,
      rainAudio: 0.26,
    },
    {
      name: "FOG",
      rainCount: 0,
      splashCount: 0,
      rainSpeed: 0,
      rainTiltX: 0,
      rainIntensity: 0.0,
      cloudCover: 0.7,
      wetRate: 0.018,
      targetMoisture: 0.24,
      puddleFillRate: 0.0,
      targetPuddle: 0.0,
      waveStrength: 0.3,
      fogMult: 3.3,
      skyDarken: 0.78,
      sunMult: 0.45,
      forceHeadlights: true,
      lightning: false,
      rainAudio: 0.0,
    },
  ];

  // =========================================================================
  // 2. SHARED NOISE, PUDDLE & ELEVATION MATH (MATCHED 1:1 BETWEEN JS & GLSL)
  // =========================================================================
  function fract(x) {
    return x - Math.floor(x);
  }

  function hash21JS(px, pz) {
    let x = fract(px * 123.34);
    let y = fract(pz * 456.21);
    const d = x * (y + 45.32) + y * (x + 45.32);
    x += d;
    y += d;
    return fract(x * y);
  }

  function noise2DJS(px, pz) {
    const ix = Math.floor(px);
    const iz = Math.floor(pz);
    let fx = px - ix;
    let fz = pz - iz;
    fx = fx * fx * (3.0 - 2.0 * fx);
    fz = fz * fz * (3.0 - 2.0 * fz);
    const a = hash21JS(ix, iz);
    const b = hash21JS(ix + 1, iz);
    const c = hash21JS(ix, iz + 1);
    const d = hash21JS(ix + 1, iz + 1);
    return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  function isPointInTunnel(x, z, y = 0) {
    const T = CONFIG.TUNNEL;
    if (y < T.height + 2.0 && Math.abs(x - T.x) <= T.halfW + 1.8 && z <= T.startZ && z >= T.endZ) return true;
    if (y < -2.0 && x >= 1515 && x <= 1545 && z >= -784 && z <= -374) return true;
    return false;
  }

  function samplePuddleAt(x, z, puddleLevel) {
    if (puddleLevel <= 0.02 || isPointInTunnel(x, z)) return 0.0;
    const p1 = noise2DJS(x * 0.032, z * 0.032);
    const p2 = noise2DJS(x * 0.075 + 11.3, z * 0.075 + 7.1);
    const p3 = noise2DJS(x * 0.17 + 3.7, z * 0.17 + 19.4);
    const raw = p1 * 0.56 + p2 * 0.30 + p3 * 0.14;
    const n = Math.max(0.0, Math.min(1.0, (raw - 0.24) / 0.52));
    const thresh = 0.84 - puddleLevel * 0.44;
    return smoothstep(thresh - 0.025, thresh + 0.025, n) * smoothstep(0.02, 0.22, puddleLevel);
  }

  function evalBridge(x) {
    const B = CONFIG.BRIDGE;
    const span = B.endX - B.startX;
    const t = THREE.MathUtils.clamp((x - B.startX) / span, 0, 1);
    const s = Math.sin(Math.PI * t);
    const h = B.peakH * Math.pow(Math.max(0, s), 1.6);
    const dhdx =
      s > 0.0001
        ? ((B.peakH * 1.6 * Math.PI) / span) * Math.pow(s, 0.6) * Math.cos(Math.PI * t)
        : 0;
    return { h, dhdx };
  }

  function evalSpanBridgeX(x, cfg) {
    const span = cfg.endX - cfg.startX;
    const t = THREE.MathUtils.clamp((x - cfg.startX) / span, 0, 1);
    const s = Math.sin(Math.PI * t);
    const h = cfg.peakH * Math.pow(Math.max(0, s), 1.5);
    const dhdx =
      s > 0.0001
        ? ((cfg.peakH * 1.5 * Math.PI) / span) * Math.pow(s, 0.5) * Math.cos(Math.PI * t)
        : 0;
    return { h, dhdx };
  }

  function evalSpanBridgeZ(z, cfg) {
    const span = cfg.endZ - cfg.startZ;
    const t = THREE.MathUtils.clamp((z - cfg.startZ) / span, 0, 1);
    const s = Math.sin(Math.PI * t);
    const h = cfg.peakH * Math.pow(Math.max(0, s), 1.55);
    const dhdz =
      s > 0.0001
        ? ((cfg.peakH * 1.55 * Math.PI) / span) * Math.pow(s, 0.55) * Math.cos(Math.PI * t)
        : 0;
    return { h, dhdz };
  }

  function evalExtraBridge(pos, cfg) {
    const span = cfg.end - cfg.start;
    const t = THREE.MathUtils.clamp((pos - cfg.start) / span, 0, 1);
    const s = Math.sin(Math.PI * t);
    const h = cfg.peakH * Math.pow(Math.max(0, s), 1.5);
    const slope =
      s > 0.0001
        ? ((cfg.peakH * 1.5 * Math.PI) / span) * Math.pow(s, 0.5) * Math.cos(Math.PI * t)
        : 0;
    return { h, slope };
  }

  function evalEastViaduct(x) {
    const V = CONFIG.VIADUCT;
    if (x <= V.eastStartX) return { h: 0, dhdx: 0 };
    if (x >= V.eastRampEndX) return { h: V.deckH, dhdx: 0 };
    const span = V.eastRampEndX - V.eastStartX;
    const t = (x - V.eastStartX) / span;
    const h = V.deckH * (3 * t * t - 2 * t * t * t);
    const dhdx = (V.deckH * (6 * t - 6 * t * t)) / span;
    return { h, dhdx };
  }

  function evalSouthViaduct(z) {
    const V = CONFIG.VIADUCT;
    if (z >= V.southEndZ) return { h: 0, dhdz: 0 };
    if (z <= V.southRampStartZ) return { h: V.deckH, dhdz: 0 };
    const span = V.southEndZ - V.southRampStartZ;
    const t = (V.southEndZ - z) / span;
    const h = V.deckH * (3 * t * t - 2 * t * t * t);
    const dhdz = -(V.deckH * (6 * t - 6 * t * t)) / span;
    return { h, dhdz };
  }

  function evalSkywayDeck(coord, cfg) {
    if (coord < cfg.rampUpStart || coord > cfg.rampDownEnd) return { h: 0, slope: 0 };
    if (coord >= cfg.rampUpEnd && coord <= cfg.rampDownStart) return { h: cfg.deckH, slope: 0 };
    if (coord < cfg.rampUpEnd && cfg.rampUpEnd > cfg.rampUpStart) {
      const span = cfg.rampUpEnd - cfg.rampUpStart;
      const t = (coord - cfg.rampUpStart) / span;
      return {
        h: cfg.deckH * (3 * t * t - 2 * t * t * t),
        slope: (cfg.deckH * (6 * t - 6 * t * t)) / span,
      };
    }
    const span = cfg.rampDownEnd - cfg.rampDownStart;
    if (span <= 0.001) return { h: cfg.deckH, slope: 0 };
    const t = (cfg.rampDownEnd - coord) / span;
    return {
      h: cfg.deckH * (3 * t * t - 2 * t * t * t),
      slope: -(cfg.deckH * (6 * t - 6 * t * t)) / span,
    };
  }

  // =========================================================================
  // 3. SOFT VOLUMETRIC HEADLIGHT BEAM SHADER
  // =========================================================================
  function createSoftBeamMaterial(colorHex = 0xfff5d6, opacity = 0.16) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: opacity },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          float edgeSoft = pow(clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0), 2.5);
          float lengthFade = smoothstep(0.0, 0.72, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
          float alpha = edgeSoft * lengthFade * uOpacity;
          gl_FragColor = vec4(uColor * alpha, alpha);
        }
      `,
    });
  }

  // =========================================================================
  // 4. HIGH-RES SMOOTH PROCEDURAL TEXTURES (ROADS, GP CIRCUIT & SKYSCRAPERS)
  // =========================================================================
  function configureSmoothTexture(tex, repeatX = 1, repeatY = 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = isMobileClient ? 4 : 16;
    tex.needsUpdate = true;
    return tex;
  }

  function periodicLatHash(ix, iy, seed) {
    const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function periodicSmoothValue(x, y, texSize, period, seed) {
    const scale = period / texSize;
    const fx = x * scale;
    const fy = y * scale;
    const ix0 = Math.floor(fx);
    const iy0 = Math.floor(fy);
    const tx = fx - ix0;
    const ty = fy - iy0;
    const ux = tx * tx * (3 - 2 * tx);
    const uy = ty * ty * (3 - 2 * ty);
    const x0 = ((ix0 % period) + period) % period;
    const y0 = ((iy0 % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const v00 = periodicLatHash(x0, y0, seed);
    const v10 = periodicLatHash(x1, y0, seed);
    const v01 = periodicLatHash(x0, y1, seed);
    const v11 = periodicLatHash(x1, y1, seed);
    const a = v00 + (v10 - v00) * ux;
    const b = v01 + (v11 - v01) * ux;
    return a + (b - a) * uy;
  }

  function buildPeriodicWorley(texSize, period, seed) {
    const ox = new Float32Array(period * period);
    const oy = new Float32Array(period * period);
    for (let cy = 0; cy < period; cy++) {
      for (let cx = 0; cx < period; cx++) {
        const idx = cy * period + cx;
        ox[idx] = 0.14 + 0.72 * periodicLatHash(cx, cy, seed);
        oy[idx] = 0.14 + 0.72 * periodicLatHash(cx, cy, seed + 19.3);
      }
    }
    const out = new Float32Array(texSize * texSize);
    const scale = period / texSize;
    for (let y = 0; y < texSize; y++) {
      const gy = y * scale;
      const cy0 = Math.floor(gy);
      for (let x = 0; x < texSize; x++) {
        const gx = x * scale;
        const cx0 = Math.floor(gx);
        let minD2 = 9.0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = (((cy0 + dy) % period) + period) % period;
          const row = ny * period;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = (((cx0 + dx) % period) + period) % period;
            const px = cx0 + dx + ox[row + nx];
            const py = cy0 + dy + oy[row + nx];
            const ddx = px - gx;
            const ddy = py - gy;
            const d2 = ddx * ddx + ddy * ddy;
            if (d2 < minD2) minD2 = d2;
          }
        }
        out[y * texSize + x] = Math.sqrt(minD2);
      }
    }
    return out;
  }

  let _sharedNoiseTex = null;
  function getSharedNoiseTexture() {
    if (_sharedNoiseTex) return _sharedNoiseTex;
    const S = 256;
    const data = new Uint8Array(S * S * 4);
    const worley16 = buildPeriodicWorley(S, 16, 41.7);

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x;
        const r = periodicSmoothValue(x, y, S, 16, 1.3);
        const g = periodicSmoothValue(x, y, S, 32, 11.7);
        const b = periodicSmoothValue(x, y, S, 64, 23.9) * 0.65 + periodicSmoothValue(x, y, S, 128, 37.1) * 0.35;
        const a = Math.max(0, Math.min(1, 1.0 - worley16[idx] * 1.45));
        const p = idx * 4;
        data[p] = Math.round(r * 255);
        data[p + 1] = Math.round(g * 255);
        data[p + 2] = Math.round(b * 255);
        data[p + 3] = Math.round(a * 255);
      }
    }

    const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = isMobileClient ? 4 : 8;
    tex.needsUpdate = true;
    _sharedNoiseTex = tex;
    return tex;
  }

  let _cloudNoiseTex = null;
  function getCloudNoiseTexture() {
    if (_cloudNoiseTex) return _cloudNoiseTex;
    const S = 256;
    const data = new Uint8Array(S * S * 4);
    const w8 = buildPeriodicWorley(S, 8, 53.2);
    const w16 = buildPeriodicWorley(S, 16, 97.6);

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x;
        const cov =
          periodicSmoothValue(x, y, S, 4, 3.1) * 0.52 +
          periodicSmoothValue(x, y, S, 8, 17.5) * 0.32 +
          periodicSmoothValue(x, y, S, 16, 29.4) * 0.16;
        const billow8 = Math.max(0, Math.min(1, 1.0 - w8[idx] * 1.25));
        const billow16 = Math.max(0, Math.min(1, 1.0 - w16[idx] * 1.25));
        const gVal = billow8 * 0.65 + billow16 * 0.35;
        const erode =
          periodicSmoothValue(x, y, S, 16, 61.8) * 0.60 +
          periodicSmoothValue(x, y, S, 32, 83.2) * 0.40;
        const p = idx * 4;
        data[p] = Math.round(cov * 255);
        data[p + 1] = Math.round(gVal * 255);
        data[p + 2] = Math.round(erode * 255);
      }
    }

    for (let y = 0; y < S; y++) {
      const sy = (y + 151) & 255;
      for (let x = 0; x < S; x++) {
        const sx = (x + 97) & 255;
        data[(y * S + x) * 4 + 3] = data[(sy * S + sx) * 4 + 1];
      }
    }

    const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    _cloudNoiseTex = tex;
    return tex;
  }

  function paintSmoothAsphaltBase(ctx, w, h, baseHex) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle longitudinal paving machine seam & lane shade variation
    const seamGrad = ctx.createLinearGradient(w * 0.48, 0, w * 0.52, 0);
    seamGrad.addColorStop(0, "rgba(15, 20, 28, 0.0)");
    seamGrad.addColorStop(0.5, "rgba(10, 14, 20, 0.22)");
    seamGrad.addColorStop(1, "rgba(15, 20, 28, 0.0)");
    ctx.fillStyle = seamGrad;
    ctx.fillRect(w * 0.48, 0, w * 0.04, h);

    for (let i = 0; i < 280; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const rad = 14 + Math.random() * 68;
      const v = 34 + Math.floor(Math.random() * 44);
      const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
      grad.addColorStop(0, `rgba(${v},${v + 2},${v + 6},0.13)`);
      grad.addColorStop(1, `rgba(${v},${v + 2},${v + 6},0.0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine + coarse mineral aggregate grain
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const fine = (Math.random() - 0.5) * 18;
      const pebble = Math.random() > 0.965 ? (Math.random() > 0.5 ? 24 : -18) : 0;
      const n = fine + pebble;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n + 1));
    }
    ctx.putImageData(img, 0, 0);
  }

  function paintSoftWearBand(ctx, centerX, halfW, h, alpha = 0.22) {
    const grad = ctx.createLinearGradient(centerX - halfW, 0, centerX + halfW, 0);
    grad.addColorStop(0.0, "rgba(12, 16, 22, 0.0)");
    grad.addColorStop(0.24, `rgba(12, 16, 22, ${alpha})`);
    grad.addColorStop(0.5, `rgba(18, 22, 28, ${alpha * 0.72})`);
    grad.addColorStop(0.76, `rgba(12, 16, 22, ${alpha})`);
    grad.addColorStop(1.0, "rgba(12, 16, 22, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(centerX - halfW, 0, halfW * 2, h);
  }

  function paintWornPaintRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    // Subtle thermoplastic micro-scuffing so lines look grounded in real asphalt
    ctx.fillStyle = "rgba(42, 48, 56, 0.22)";
    for (let i = 0; i < Math.max(6, Math.floor((w * h) / 420)); i++) {
      const sx = x + Math.random() * Math.max(1, w - 3);
      const sy = y + Math.random() * Math.max(1, h - 6);
      ctx.fillRect(sx, sy, 2 + Math.random() * 3, 4 + Math.random() * 8);
    }
  }

  function createRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    paintSmoothAsphaltBase(ctx, 1024, 1024, "#353c46");

    // Concrete curb gutters & storm drain grates
    const leftEdge = ctx.createLinearGradient(0, 0, 52, 0);
    leftEdge.addColorStop(0, "rgba(165, 178, 196, 0.44)");
    leftEdge.addColorStop(0.45, "rgba(100, 116, 139, 0.18)");
    leftEdge.addColorStop(1, "rgba(54, 61, 71, 0.0)");
    ctx.fillStyle = leftEdge;
    ctx.fillRect(0, 0, 52, 1024);

    const rightEdge = ctx.createLinearGradient(972, 0, 1024, 0);
    rightEdge.addColorStop(0, "rgba(54, 61, 71, 0.0)");
    rightEdge.addColorStop(0.55, "rgba(100, 116, 139, 0.18)");
    rightEdge.addColorStop(1, "rgba(165, 178, 196, 0.44)");
    ctx.fillStyle = rightEdge;
    ctx.fillRect(972, 0, 52, 1024);

    // Subtle patched bitumen repair strips & tar cracks
    ctx.fillStyle = "rgba(22, 26, 33, 0.28)";
    ctx.fillRect(140, 220, 185, 110);
    ctx.strokeStyle = "rgba(10, 14, 20, 0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 220, 185, 110);

    ctx.strokeStyle = "rgba(14, 18, 25, 0.44)";
    ctx.lineWidth = 2.0;
    for (let k = 0; k < 8; k++) {
      let cx = 80 + ((k * 167) % 860);
      let cy = (k * 139) % 900;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += Math.sin(k * 3.7 + s * 2.1) * 26;
        cy += 14 + ((k + s) % 3) * 14;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Cast-iron manhole cover & side storm grates
    ctx.fillStyle = "#2b323d";
    ctx.beginPath();
    ctx.arc(320, 740, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let gy = 180; gy < 920; gy += 512) {
      [14, 982].forEach((gx) => {
        ctx.fillStyle = "#1b222c";
        ctx.fillRect(gx, gy, 28, 48);
        ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
        for (let sl = gy + 6; sl < gy + 44; sl += 8) ctx.fillRect(gx + 3, sl, 22, 3);
      });
    }

    paintSoftWearBand(ctx, 275, 120, 1024, 0.24);
    paintSoftWearBand(ctx, 749, 120, 1024, 0.24);

    paintWornPaintRect(ctx, 48, 0, 16, 1024, "rgba(235, 241, 248, 0.92)");
    paintWornPaintRect(ctx, 960, 0, 16, 1024, "rgba(235, 241, 248, 0.92)");

    for (let y = 70; y < 1024; y += 512) {
      paintWornPaintRect(ctx, 500, y, 24, 340, "rgba(246, 200, 32, 0.94)");
    }

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createHighwayTexture(isBridge = false) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    paintSmoothAsphaltBase(ctx, 1024, 1024, isBridge ? "#2f3642" : "#2c323d");

    ctx.fillStyle = "rgba(148, 163, 184, 0.11)";
    ctx.fillRect(0, 0, 74, 1024);
    ctx.fillRect(950, 0, 74, 1024);

    // Milled highway shoulder rumble strips
    ctx.fillStyle = "rgba(15, 20, 28, 0.34)";
    for (let y = 12; y < 1024; y += 28) {
      ctx.fillRect(30, y, 26, 9);
      ctx.fillRect(968, y, 26, 9);
    }

    [182, 388, 636, 842].forEach((cx) => paintSoftWearBand(ctx, cx, 74, 1024, 0.22));

    // Realistic tar-sealed asphalt cracks & lane aggregate variation
    ctx.strokeStyle = "rgba(12, 16, 22, 0.46)";
    ctx.lineWidth = 2.6;
    for (let cIdx = 0; cIdx < 12; cIdx++) {
      let cx = 90 + ((cIdx * 173) % 840);
      let cy = (cIdx * 117) % 920;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += Math.sin(cIdx * 4.1 + s * 2.3) * 28;
        cy += 18 + ((cIdx + s) % 3) * 14;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    if (isBridge) {
      // Metallic bridge deck finger-joint expansion plates + concrete seam shading
      [0, 512].forEach((jy) => {
        const jointGrad = ctx.createLinearGradient(0, jy, 0, jy + 30);
        jointGrad.addColorStop(0, "rgba(10, 15, 26, 0.78)");
        jointGrad.addColorStop(0.26, "rgba(165, 180, 198, 0.44)");
        jointGrad.addColorStop(0.54, "rgba(15, 23, 42, 0.72)");
        jointGrad.addColorStop(1, "rgba(15, 23, 42, 0.0)");
        ctx.fillStyle = jointGrad;
        ctx.fillRect(0, jy, 1024, 30);
        ctx.fillStyle = "rgba(226, 232, 240, 0.28)";
        for (let fx = 16; fx < 1012; fx += 24) ctx.fillRect(fx, jy + 6, 10, 12);
      });
    }

    paintWornPaintRect(ctx, 72, 0, 13, 1024, "rgba(241, 245, 249, 0.94)");
    paintWornPaintRect(ctx, 939, 0, 13, 1024, "rgba(241, 245, 249, 0.94)");
    paintWornPaintRect(ctx, 492, 0, 13, 1024, "rgba(246, 200, 32, 0.94)");
    paintWornPaintRect(ctx, 519, 0, 13, 1024, "rgba(246, 200, 32, 0.94)");

    for (let y = 52; y < 1024; y += 256) {
      paintWornPaintRect(ctx, 282, y, 11, 136, "rgba(226, 232, 240, 0.9)");
      paintWornPaintRect(ctx, 731, y, 11, 136, "rgba(226, 232, 240, 0.9)");
    }

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createCircuitTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    paintSmoothAsphaltBase(ctx, 1024, 1024, "#242a35");

    paintSoftWearBand(ctx, 512, 300, 1024, 0.34);
    paintSoftWearBand(ctx, 300, 105, 1024, 0.20);
    paintSoftWearBand(ctx, 724, 105, 1024, 0.20);

    // Subtle FIA tire marbles off-line
    ctx.fillStyle = "rgba(10, 12, 16, 0.42)";
    for (let i = 0; i < 180; i++) {
      const mx = Math.random() > 0.5 ? 78 + Math.random() * 110 : 836 + Math.random() * 110;
      const my = Math.random() * 1024;
      ctx.fillRect(mx, my, 3 + Math.random() * 4, 3 + Math.random() * 5);
    }

    ctx.fillStyle = "rgba(148, 163, 184, 0.09)";
    ctx.fillRect(0, 0, 56, 1024);
    ctx.fillRect(968, 0, 56, 1024);

    paintWornPaintRect(ctx, 56, 0, 18, 1024, "rgba(248, 250, 252, 0.96)");
    paintWornPaintRect(ctx, 950, 0, 18, 1024, "rgba(248, 250, 252, 0.96)");

    ctx.fillStyle = "rgba(226, 232, 240, 0.22)";
    for (let y = 80; y < 1024; y += 512) {
      ctx.fillRect(508, y, 8, 220);
    }

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createCobbleTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    // Dark recessed mortar bed
    ctx.fillStyle = "#3a3531";
    ctx.fillRect(0, 0, 1024, 1024);

    const rowH = 32;
    const colW = 64;
    const stonePalette = ["#7d756d", "#8d8276", "#6f6963", "#9b8c7d", "#78726e", "#877c72"];
    for (let r = 0; r < 1024 / rowH; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let col = -1; col < 1024 / colW + 1; col++) {
        const sx = col * colW + offset;
        const sy = r * rowH;
        const h = Math.abs(Math.sin(r * 19.7 + col * 43.1) * 43758.5453) % 1;
        ctx.fillStyle = stonePalette[Math.floor(h * stonePalette.length)];
        ctx.fillRect(sx + 3, sy + 3, colW - 6, rowH - 6);
        // Top-left stone bevel highlight & bottom shadow
        ctx.fillStyle = "rgba(255, 248, 238, 0.14)";
        ctx.fillRect(sx + 3, sy + 3, colW - 6, 4);
        ctx.fillStyle = "rgba(18, 14, 10, 0.26)";
        ctx.fillRect(sx + 3, sy + rowH - 7, colW - 6, 4);
      }
    }

    // Granite curb borders + subtle wheel polish tracks
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(0, 0, 56, 1024);
    ctx.fillRect(968, 0, 56, 1024);
    ctx.strokeStyle = "rgba(30, 35, 42, 0.45)";
    ctx.lineWidth = 4;
    for (let y = 0; y < 1024; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(56, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(968, y); ctx.lineTo(1024, y); ctx.stroke();
    }
    paintSoftWearBand(ctx, 290, 105, 1024, 0.14);
    paintSoftWearBand(ctx, 734, 105, 1024, 0.14);

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createDirtRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#8a5a3a";
    ctx.fillRect(0, 0, 1024, 1024);

    // Earth tone patches & dusty shoulder berm
    for (let i = 0; i < 320; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const rad = 20 + Math.random() * 75;
      const warm = Math.random() > 0.45;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
      grad.addColorStop(0, warm ? "rgba(168, 112, 70, 0.18)" : "rgba(92, 54, 30, 0.20)");
      grad.addColorStop(1, "rgba(138, 90, 58, 0.0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual compacted tire ruts + center gravel ridge
    [250, 390, 634, 774].forEach((rx) => {
      const g = ctx.createLinearGradient(rx - 44, 0, rx + 44, 0);
      g.addColorStop(0, "rgba(74, 42, 22, 0.0)");
      g.addColorStop(0.5, "rgba(68, 38, 20, 0.36)");
      g.addColorStop(1, "rgba(74, 42, 22, 0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(rx - 44, 0, 88, 1024);
    });

    // Gravel pebbles & dusty edge blend
    const img = ctx.getImageData(0, 0, 1024, 1024);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 26 + (Math.random() > 0.96 ? 28 : 0);
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.88));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.72));
    }
    ctx.putImageData(img, 0, 0);

    // Dusty edge berm shading
    const lBerm = ctx.createLinearGradient(0, 0, 96, 0);
    lBerm.addColorStop(0, "rgba(176, 132, 92, 0.52)");
    lBerm.addColorStop(1, "rgba(176, 132, 92, 0.0)");
    ctx.fillStyle = lBerm;
    ctx.fillRect(0, 0, 96, 1024);
    const rBerm = ctx.createLinearGradient(928, 0, 1024, 0);
    rBerm.addColorStop(0, "rgba(176, 132, 92, 0.0)");
    rBerm.addColorStop(1, "rgba(176, 132, 92, 0.52)");
    ctx.fillStyle = rBerm;
    ctx.fillRect(928, 0, 96, 1024);

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createSnowRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    paintSmoothAsphaltBase(ctx, 1024, 1024, "#54657a");

    // Frosted snow-packed drift overlay
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const rad = 28 + Math.random() * 92;
      const grad = ctx.createRadialGradient(x, y, 4, x, y, rad);
      grad.addColorStop(0, "rgba(226, 239, 252, 0.34)");
      grad.addColorStop(1, "rgba(226, 239, 252, 0.0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Plowed snowbanks along both shoulders
    const lSnow = ctx.createLinearGradient(0, 0, 150, 0);
    lSnow.addColorStop(0, "rgba(241, 248, 255, 0.94)");
    lSnow.addColorStop(0.55, "rgba(218, 234, 250, 0.62)");
    lSnow.addColorStop(1, "rgba(218, 234, 250, 0.0)");
    ctx.fillStyle = lSnow;
    ctx.fillRect(0, 0, 150, 1024);
    const rSnow = ctx.createLinearGradient(874, 0, 1024, 0);
    rSnow.addColorStop(0, "rgba(218, 234, 250, 0.0)");
    rSnow.addColorStop(0.45, "rgba(218, 234, 250, 0.62)");
    rSnow.addColorStop(1, "rgba(241, 248, 255, 0.94)");
    ctx.fillStyle = rSnow;
    ctx.fillRect(874, 0, 150, 1024);

    // Darker wet tire slush ruts
    [275, 749].forEach((cx) => paintSoftWearBand(ctx, cx, 95, 1024, 0.28));

    // High-visibility alpine yellow center dashes
    for (let y = 70; y < 1024; y += 512) {
      paintWornPaintRect(ctx, 500, y, 24, 320, "rgba(250, 204, 21, 0.85)");
    }

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createConcreteHighwayTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    paintSmoothAsphaltBase(ctx, 1024, 1024, "#747d88");

    // Concrete slab expansion joints (transverse + longitudinal)
    ctx.strokeStyle = "rgba(32, 38, 46, 0.45)";
    ctx.lineWidth = 4;
    for (let y = 0; y < 1024; y += 256) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
      ctx.fillStyle = "rgba(226, 232, 240, 0.14)";
      ctx.fillRect(0, y + 3, 1024, 4);
    }
    [340, 512, 684].forEach((x) => {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
    });

    // Subtle rubber wear tracks in all 6 Autobahn lanes
    [135, 260, 395, 629, 764, 889].forEach((cx) => paintSoftWearBand(ctx, cx, 46, 1024, 0.16));

    // Bold European Autobahn white shoulder lines + double median + dashed lanes
    paintWornPaintRect(ctx, 48, 0, 16, 1024, "rgba(248, 250, 252, 0.96)");
    paintWornPaintRect(ctx, 960, 0, 16, 1024, "rgba(248, 250, 252, 0.96)");
    paintWornPaintRect(ctx, 494, 0, 14, 1024, "rgba(248, 250, 252, 0.95)");
    paintWornPaintRect(ctx, 516, 0, 14, 1024, "rgba(248, 250, 252, 0.95)");
    for (let y = 40; y < 1024; y += 256) {
      [205, 340, 684, 819].forEach((lx) => paintWornPaintRect(ctx, lx - 5, y, 10, 128, "rgba(241, 245, 249, 0.90)"));
    }

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createHKRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    // Authentic Hong Kong dark weathered granite asphalt
    paintSmoothAsphaltBase(ctx, 1024, 1024, "#30363f");
    [195, 390, 634, 829].forEach((cx) => paintSoftWearBand(ctx, cx, 58, 1024, 0.22));

    // Iconic HK Double-Yellow No-Stopping Curb Lines (雙黃線) on both edges
    paintWornPaintRect(ctx, 26, 0, 11, 1024, "rgba(250, 204, 21, 0.94)");
    paintWornPaintRect(ctx, 44, 0, 11, 1024, "rgba(250, 204, 21, 0.94)");
    paintWornPaintRect(ctx, 969, 0, 11, 1024, "rgba(250, 204, 21, 0.94)");
    paintWornPaintRect(ctx, 987, 0, 11, 1024, "rgba(250, 204, 21, 0.94)");

    // British/Hong Kong crisp WHITE center double lines + dashed white lane dividers (NO US yellow center!)
    paintWornPaintRect(ctx, 496, 0, 10, 1024, "rgba(248, 250, 252, 0.94)");
    paintWornPaintRect(ctx, 518, 0, 10, 1024, "rgba(248, 250, 252, 0.94)");
    for (let y = 36; y < 1024; y += 256) {
      paintWornPaintRect(ctx, 286, y, 10, 132, "rgba(241, 245, 249, 0.88)");
      paintWornPaintRect(ctx, 728, y, 10, 132, "rgba(241, 245, 249, 0.88)");
    }

    // Subtle HK white road marking "慢駛 SLOW"
    ctx.save();
    ctx.fillStyle = "rgba(241, 245, 249, 0.62)";
    ctx.font = "bold 44px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SLOW", 200, 520);
    ctx.fillText("慢駛", 200, 576);
    ctx.translate(824, 520);
    ctx.rotate(Math.PI);
    ctx.fillText("SLOW", 0, 0);
    ctx.fillText("慢駛", 0, 56);
    ctx.restore();

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createBoardwalkTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#523824";
    ctx.fillRect(0, 0, 1024, 1024);

    // Transverse weathered coastal teak timber planks
    const plankH = 32;
    const tones = ["#8f6544", "#9c704d", "#825b3d", "#a67954", "#7b5539"];
    for (let r = 0; r < 1024 / plankH; r++) {
      const y = r * plankH;
      const tone = tones[(r * 7 + (r % 3)) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(40, y + 2, 944, plankH - 4);
      // Wood grain streaks
      ctx.fillStyle = "rgba(48, 28, 14, 0.14)";
      ctx.fillRect(40, y + 8 + (r % 3) * 4, 944, 3);
      ctx.fillStyle = "rgba(255, 232, 200, 0.10)";
      ctx.fillRect(40, y + 4, 944, 2);
      // Nail heads along stringer beams
      ctx.fillStyle = "rgba(30, 24, 20, 0.55)";
      [88, 340, 684, 936].forEach((nx) => {
        ctx.fillRect(nx, y + 7, 5, 5);
        ctx.fillRect(nx, y + plankH - 12, 5, 5);
      });
    }

    // Heavy timber side curb rails
    ctx.fillStyle = "#b08962";
    ctx.fillRect(0, 0, 44, 1024);
    ctx.fillRect(980, 0, 44, 1024);
    ctx.fillStyle = "rgba(30, 20, 12, 0.35)";
    ctx.fillRect(42, 0, 5, 1024);
    ctx.fillRect(977, 0, 5, 1024);

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  function createGantrySignTexture(title, subtitle, arrow = "↑") {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 320;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, 320);
    bg.addColorStop(0, "#047857");
    bg.addColorStop(1, "#064e3b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 320);

    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 984, 280);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 74px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 512, 136);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 52px Segoe UI, sans-serif";
    ctx.fillText(`${arrow}  ${subtitle}  ${arrow}`, 512, 238);

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  let _activeEmissiveCtx = null;
  let _activeRoughCtx = null;
  let _activeHeightCtx = null;

  // Fast tangent-space Sobel normal map generator from 2D height canvas (true 3D window/mullion relief)
  function heightCanvasToNormalMap(heightCanvas, strength = 2.6) {
    const w = heightCanvas.width;
    const h = heightCanvas.height;
    const srcCtx = heightCanvas.getContext("2d");
    const srcData = srcCtx.getImageData(0, 0, w, h).data;
    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext("2d");
    const outImg = outCtx.createImageData(w, h);
    const dst = outImg.data;
    const sampleH = (px, py) => {
      const wx = ((px % w) + w) % w;
      const wy = ((py % h) + h) % h;
      return srcData[(wy * w + wx) * 4] / 255.0;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = sampleH(x - 1, y - 1), tc = sampleH(x, y - 1), tr = sampleH(x + 1, y - 1);
        const ml = sampleH(x - 1, y),                             mr = sampleH(x + 1, y);
        const bl = sampleH(x - 1, y + 1), bc = sampleH(x, y + 1), br = sampleH(x + 1, y + 1);
        const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
        const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
        const dz = 1.0;
        const invL = 1.0 / Math.hypot(dx, dy, dz);
        const i = (y * w + x) * 4;
        dst[i] = Math.round((-dx * invL * 0.5 + 0.5) * 255);
        dst[i + 1] = Math.round((dy * invL * 0.5 + 0.5) * 255);
        dst[i + 2] = Math.round((dz * invL * 0.5 + 0.5) * 255);
        dst[i + 3] = 255;
      }
    }
    outCtx.putImageData(outImg, 0, 0);
    return configureSmoothTexture(new THREE.CanvasTexture(outCanvas));
  }

  function drawDetailedWindow(ctx, x, y, w, h, lit, warmHex, darkHex, mullion = true) {
    if (lit && _activeEmissiveCtx) {
      _activeEmissiveCtx.fillStyle = warmHex;
      _activeEmissiveCtx.fillRect(x + 2, y + 2, Math.max(2, w - 4), Math.max(2, h - 4));
    }
    if (_activeRoughCtx) {
      _activeRoughCtx.fillStyle = "#1e1e1e";
      _activeRoughCtx.fillRect(x, y, w, h);
      _activeRoughCtx.strokeStyle = "#a8a8a8";
      _activeRoughCtx.lineWidth = 2.5;
      _activeRoughCtx.strokeRect(x, y, w, h);
      if (mullion) {
        _activeRoughCtx.beginPath();
        _activeRoughCtx.moveTo(x + w * 0.5, y);
        _activeRoughCtx.lineTo(x + w * 0.5, y + h);
        _activeRoughCtx.stroke();
      }
      _activeRoughCtx.fillStyle = "#cccccc";
      _activeRoughCtx.fillRect(x - 4, y + h + 1, w + 8, 5);
    }
    if (_activeHeightCtx) {
      // Deeply recessed window cavity (dark), raised outer casing & mullion (bright), protruding sill (max)
      _activeHeightCtx.fillStyle = "#3a3a3a";
      _activeHeightCtx.fillRect(x - 2, y - 2, w + 4, h + 4);
      _activeHeightCtx.fillStyle = "#242424";
      _activeHeightCtx.fillRect(x, y, w, h);
      _activeHeightCtx.strokeStyle = "#e8e8e8";
      _activeHeightCtx.lineWidth = 3.0;
      _activeHeightCtx.strokeRect(x - 1, y - 1, w + 2, h + 2);
      if (mullion) {
        _activeHeightCtx.fillStyle = "#e6e6e6";
        _activeHeightCtx.fillRect(x + w * 0.5 - 1.5, y, 3, h);
      }
      // Projecting architectural sill lip & drop shadow groove underneath
      _activeHeightCtx.fillStyle = "#ffffff";
      _activeHeightCtx.fillRect(x - 4, y + h + 1, w + 8, 4.5);
      _activeHeightCtx.fillStyle = "#555555";
      _activeHeightCtx.fillRect(x - 3, y + h + 5.5, w + 6, 3.0);
    }
    ctx.fillStyle = "rgba(8, 12, 18, 0.45)";
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);

    const g = ctx.createLinearGradient(x, y, x, y + h);
    if (lit) {
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.18, warmHex);
      g.addColorStop(0.68, warmHex);
      g.addColorStop(1, "rgba(150, 105, 58, 0.88)");
    } else {
      g.addColorStop(0, darkHex);
      g.addColorStop(0.55, "#0d1624");
      g.addColorStop(1, "#223650");
    }
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    // Interior ceiling light bar or horizontal venetian blinds for architectural depth
    if (lit) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
      ctx.fillRect(x + w * 0.14, y + 2, w * 0.72, Math.max(2, h * 0.12));
      ctx.fillStyle = "rgba(20, 14, 8, 0.18)";
      ctx.fillRect(x, y + h * 0.68, w, h * 0.32);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.fillRect(x, y, w, h * 0.28);
      if (h >= 24) {
        ctx.fillStyle = "rgba(8, 12, 20, 0.25)";
        ctx.fillRect(x + 2, y + h * 0.52, w - 4, 2);
      }
    }

    // Crisp sky diagonal glass specular reflection
    ctx.fillStyle = "rgba(255, 255, 255, 0.13)";
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, y);
    ctx.lineTo(x + w * 0.44, y);
    ctx.lineTo(x + w * 0.20, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(215, 224, 235, 0.42)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
    if (mullion) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, y);
      ctx.lineTo(x + w * 0.5, y + h);
      ctx.stroke();
    }

    // Window sill + subtle drop-shadow AO beneath sill
    ctx.fillStyle = "rgba(226, 232, 240, 0.32)";
    ctx.fillRect(x - 4, y + h + 1, w + 8, 4);
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.fillRect(x - 3, y + h + 5, w + 6, 3);
  }

  function createFacadeTexture(style) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext("2d");

    const ec = document.createElement("canvas");
    ec.width = 512;
    ec.height = 1024;
    const eCtx = ec.getContext("2d");
    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, 0, 512, 1024);
    _activeEmissiveCtx = eCtx;

    const rc = document.createElement("canvas");
    rc.width = 256;
    rc.height = 512;
    const rCtx = rc.getContext("2d");
    rCtx.scale(0.5, 0.5);
    rCtx.fillStyle =
      style === "glass" ? "#4e4e4e"
        : style === "cyber" ? "#444444"
        : style === "obsidian" ? "#5a5a5a"
        : style === "solara" ? "#9a9a9a"
        : style === "artdeco" ? "#b6b6b6"
        : style === "resort" ? "#c6c6c6"
        : style === "mediterranean" ? "#d4d4d4"
        : style === "brick" ? "#dadada"
        : style === "brutalist" ? "#d0d0d0"
        : style === "alpine" ? "#dcdcdc"
        : "#c2c2c2";
    rCtx.fillRect(0, 0, 512, 1024);
    _activeRoughCtx = rCtx;

    const hc = document.createElement("canvas");
    hc.width = 256;
    hc.height = 512;
    const hCtx = hc.getContext("2d");
    hCtx.scale(0.5, 0.5);
    hCtx.fillStyle = "#b8b8b8";
    hCtx.fillRect(0, 0, 512, 1024);
    // Subtle crisp horizontal floor slab bands & vertical seam ribs so bare wall panels read as 3D
    hCtx.fillStyle = "#d8d8d8";
    const bandStep = style === "glass" || style === "hk_commercial" ? 42 : style === "artdeco" ? 64 : 48;
    for (let by = 0; by < 1024; by += bandStep) {
      hCtx.fillRect(0, by, 512, 6);
    }
    hCtx.fillStyle = "#989898";
    for (let by = 6; by < 1024; by += bandStep) {
      hCtx.fillRect(0, by, 512, 2);
    }
    _activeHeightCtx = hCtx;

    if (style === "glass") {
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#1c334f");
      bg.addColorStop(1, "#0e1b2c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      for (let r = 0; r < 24; r++) {
        const y = r * 42.6;
        ctx.fillStyle = "#0b1422";
        ctx.fillRect(0, y, 512, 8);
        ctx.fillStyle = "rgba(148, 163, 184, 0.18)";
        ctx.fillRect(0, y + 8, 512, 2);
        for (let col = 0; col < 8; col++) {
          const lit = Math.random() > 0.44;
          drawDetailedWindow(
            ctx,
            col * 64 + 6,
            y + 11,
            52,
            26,
            lit,
            Math.random() > 0.35 ? "#93c5fd" : "#fef08a",
            "#1a324e",
            false
          );
        }
      }
    } else if (style === "solara") {
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#e2e8f0");
      bg.addColorStop(1, "#94a3b8");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      for (let r = 0; r < 18; r++) {
        const y = r * 56.8;
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, y, 512, 12);
        ctx.fillStyle = "rgba(245, 158, 11, 0.25)";
        ctx.fillRect(0, y + 12, 512, 3);
        for (let col = 0; col < 5; col++) {
          const lit = Math.random() > 0.42;
          drawDetailedWindow(ctx, col * 102 + 10, y + 16, 82, 34, lit, "#fde68a", "#0f334a", false);
        }
      }
    } else if (style === "artdeco") {
      const bg = ctx.createLinearGradient(0, 0, 512, 0);
      bg.addColorStop(0, "#4b4843");
      bg.addColorStop(0.5, "#5c5851");
      bg.addColorStop(1, "#4b4843");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      for (let col = 0; col < 6; col++) {
        const px = col * 85.3;
        const pilaster = ctx.createLinearGradient(px, 0, px + 18, 0);
        pilaster.addColorStop(0, "#767168");
        pilaster.addColorStop(1, "#4f4c46");
        ctx.fillStyle = pilaster;
        ctx.fillRect(px, 0, 18, 1024);

        for (let r = 0; r < 16; r++) {
          const lit = Math.random() > 0.38;
          drawDetailedWindow(ctx, px + 23, r * 64 + 12, 54, 40, lit, "#fde68a", "#171c26", true);
        }
      }
    } else if (style === "resort") {
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#e7e5e4");
      bg.addColorStop(1, "#cbd5e1");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      for (let r = 0; r < 14; r++) {
        const y = r * 73.1;
        ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
        ctx.fillRect(0, y + 66, 512, 7);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, y + 52, 512, 14);
        ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
        ctx.fillRect(0, y + 36, 512, 16);

        for (let col = 0; col < 4; col++) {
          const lit = Math.random() > 0.38;
          drawDetailedWindow(ctx, col * 128 + 16, y + 8, 96, 42, lit, "#fef3c7", "#0f4c64", true);
        }
      }
    } else if (style === "alpine") {
      const woodGrad = ctx.createLinearGradient(0, 0, 0, 760);
      woodGrad.addColorStop(0, "#75523b");
      woodGrad.addColorStop(1, "#5c3e2b");
      ctx.fillStyle = woodGrad;
      ctx.fillRect(0, 0, 512, 760);

      for (let y = 0; y < 760; y += 22) {
        ctx.fillStyle = "rgba(24, 14, 8, 0.16)";
        ctx.fillRect(0, y, 512, 2);
        ctx.fillStyle = "rgba(255, 232, 210, 0.05)";
        ctx.fillRect(0, y + 2, 512, 2);
      }

      const stoneGrad = ctx.createLinearGradient(0, 760, 0, 1024);
      stoneGrad.addColorStop(0, "#5e5a55");
      stoneGrad.addColorStop(1, "#44413d");
      ctx.fillStyle = stoneGrad;
      ctx.fillRect(0, 760, 512, 264);

      ctx.strokeStyle = "rgba(20, 20, 22, 0.24)";
      ctx.lineWidth = 2;
      for (let sy = 760; sy < 1024; sy += 33) {
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(512, sy);
        ctx.stroke();
        const off = ((sy - 760) / 33) % 2 === 0 ? 0 : 32;
        for (let sx = off; sx < 512; sx += 64) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + 33);
          ctx.stroke();
        }
      }

      ctx.fillStyle = "#8a847c";
      ctx.fillRect(0, 754, 512, 10);

      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 4; col++) {
          const wx = col * 128 + 28;
          const wy = r * 118 + 26;
          const lit = Math.random() > 0.32;
          ctx.fillStyle = "#3f2b1e";
          ctx.fillRect(wx - 12, wy, 10, 54);
          ctx.fillRect(wx + 74, wy, 10, 54);
          drawDetailedWindow(ctx, wx, wy, 72, 54, lit, "#fed7aa", "#181d24", true);
        }
      }
    } else if (style === "warehouse") {
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#525c6b");
      bg.addColorStop(1, "#3b434f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      for (let x = 0; x < 512; x += 16) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
        ctx.fillRect(x, 0, 5, 1024);
        ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
        ctx.fillRect(x + 8, 0, 4, 1024);
      }

      for (let col = 0; col < 6; col++) {
        drawDetailedWindow(ctx, col * 84 + 12, 92, 60, 72, true, "#fef08a", "#1e293b", true);
      }

      [48, 296].forEach((bx) => {
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(bx, 680, 168, 344);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, 680, 168, 344);
        for (let by = 710; by < 1024; by += 28) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
          ctx.fillRect(bx + 4, by, 160, 3);
        }
      });
    } else if (style === "brick") {
      // Heritage Masonry Brick with Mortar Courses, Limestone Lintels & Warm Apartment Windows
      ctx.fillStyle = "#8a4232";
      ctx.fillRect(0, 0, 512, 1024);
      const brickTones = ["#964836", "#7e3a2b", "#a3533e", "#874233", "#6f3326"];
      for (let by = 0; by < 1024; by += 14) {
        const off = ((by / 14) % 2) * 16;
        for (let bx = -16; bx < 512; bx += 32) {
          ctx.fillStyle = brickTones[Math.floor(((bx * 13 + by * 7) & 255) % brickTones.length)];
          ctx.fillRect(bx + off + 1, by + 1, 30, 12);
        }
      }
      // Stone cornice bands
      for (let cy = 0; cy < 1024; cy += 256) {
        ctx.fillStyle = "#c8bfb2";
        ctx.fillRect(0, cy, 512, 12);
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(0, cy + 12, 512, 5);
      }
      for (let r = 0; r < 14; r++) {
        const y = r * 73.1;
        for (let col = 0; col < 5; col++) {
          const wx = col * 102 + 22;
          const lit = Math.random() > 0.36;
          // Limestone lintel above window
          ctx.fillStyle = "#d4cbbd";
          ctx.fillRect(wx - 6, y + 6, 70, 9);
          drawDetailedWindow(ctx, wx, y + 16, 58, 44, lit, "#fde68a", "#171f2e", true);
        }
      }
    } else if (style === "mediterranean") {
      // Sun-Baked Coastal Terracotta / Cream Stucco with Turquoise Shutters & Wrought-Iron Balconies
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#f2dfc4");
      bg.addColorStop(0.55, "#e6c9a2");
      bg.addColorStop(1, "#d9b384");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      // Warm plaster texture specks
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,248,235,0.14)" : "rgba(130,86,44,0.10)";
        ctx.fillRect(Math.random() * 512, Math.random() * 1024, 6 + Math.random() * 16, 4 + Math.random() * 10);
      }
      for (let r = 0; r < 12; r++) {
        const y = r * 85.3;
        ctx.fillStyle = "#c98b5b";
        ctx.fillRect(0, y + 76, 512, 6);
        for (let col = 0; col < 4; col++) {
          const wx = col * 128 + 30;
          const lit = Math.random() > 0.38;
          // Turquoise coastal wooden shutters
          ctx.fillStyle = "#0e7490";
          ctx.fillRect(wx - 15, y + 16, 13, 48);
          ctx.fillRect(wx + 70, y + 16, 13, 48);
          drawDetailedWindow(ctx, wx, y + 16, 68, 48, lit, "#fef3c7", "#123447", true);
          // Wrought-iron Juliet balcony rail
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(wx - 8, y + 52, 84, 3);
          for (let rx = wx - 6; rx <= wx + 74; rx += 10) ctx.fillRect(rx, y + 52, 2, 14);
        }
      }
    } else if (style === "brutalist") {
      // Monumental Ribbed Architectural Concrete with Deep Ribbon Windows & Formwork Seams
      const bg = ctx.createLinearGradient(0, 0, 512, 0);
      bg.addColorStop(0, "#7c828a");
      bg.addColorStop(0.5, "#949aa3");
      bg.addColorStop(1, "#747b84");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      // Vertical concrete ribs + formwork tie-holes
      for (let x = 0; x < 512; x += 32) {
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(x, 0, 5, 1024);
        ctx.fillStyle = "rgba(18,22,28,0.18)";
        ctx.fillRect(x + 26, 0, 6, 1024);
      }
      for (let r = 0; r < 16; r++) {
        const y = r * 64;
        ctx.fillStyle = "#525861";
        ctx.fillRect(0, y + 44, 512, 16);
        ctx.fillStyle = "rgba(0,0,0,0.34)";
        ctx.fillRect(0, y + 12, 512, 6);
        for (let col = 0; col < 4; col++) {
          const lit = Math.random() > 0.42;
          drawDetailedWindow(ctx, col * 128 + 10, y + 16, 108, 26, lit, "#e0f2fe", "#0f172a", false);
        }
      }
    } else if (style === "obsidian") {
      // Volcanic Basalt & Titanium Research Complex Cladding with Molten Amber & Cyan Slits
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#23252c");
      bg.addColorStop(1, "#121318");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = "rgba(255,255,255,0.04)";
        ctx.fillRect(x, 0, 2, 1024);
      }
      for (let r = 0; r < 18; r++) {
        const y = r * 56.8;
        ctx.fillStyle = "#2d3039";
        ctx.fillRect(0, y, 512, 10);
        if (r % 4 === 0) {
          ctx.fillStyle = "rgba(249, 115, 22, 0.55)";
          ctx.fillRect(0, y + 10, 512, 3);
          eCtx.fillStyle = "#f97316";
          eCtx.fillRect(0, y + 10, 512, 3);
        }
        for (let col = 0; col < 4; col++) {
          const lit = Math.random() > 0.38;
          drawDetailedWindow(
            ctx,
            col * 128 + 14,
            y + 18,
            100,
            26,
            lit,
            Math.random() > 0.45 ? "#fb923c" : "#38bdf8",
            "#0b0f17",
            false
          );
        }
      }
    } else if (style === "tonglau_mint" || style === "tonglau_ochre" || style === "tonglau_rose" || style === "tonglau_slate") {
      // Authentic Hong Kong Tong Lau (唐樓) tenement — 4 distinct weathered subtropical stucco palettes!
      const pal = style === "tonglau_mint"
        ? { top: "#78a69a", mid: "#638c82", bot: "#4d6e66", ledge: "#acc9bf", shop: ["#14532d", "#991b1b", "#1e3a8a"] }
        : style === "tonglau_ochre"
        ? { top: "#cbb795", mid: "#b49e78", bot: "#8f7b5b", ledge: "#e5d7be", shop: ["#92400e", "#7f1d1d", "#0f766e"] }
        : style === "tonglau_rose"
        ? { top: "#c2938d", mid: "#a87a74", bot: "#825d58", ledge: "#deb8b3", shop: ["#881337", "#1e40af", "#854d0e"] }
        : { top: "#9da8b3", mid: "#85909c", bot: "#646f7a", ledge: "#c3ccd4", shop: ["#334155", "#065f46", "#9a3412"] };
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, pal.top);
      bg.addColorStop(0.75, pal.mid);
      bg.addColorStop(1, pal.bot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      // Subtropical monsoon rain streaks & subtle tile grout grid
      for (let sx = 10; sx < 512; sx += 18) {
        ctx.fillStyle = "rgba(18, 24, 28, 0.08)";
        ctx.fillRect(sx, 0, 4, 860);
      }
      for (let sy = 0; sy < 860; sy += 26) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
        ctx.fillRect(0, sy, 512, 1);
      }

      // Upper 7 tenement floors with projecting concrete floor ledges, deep recessed verandahs, grilles & AC units
      for (let r = 0; r < 7; r++) {
        const y = r * 116 + 18;
        ctx.fillStyle = pal.ledge;
        ctx.fillRect(0, y - 7, 512, 11);
        ctx.fillStyle = "rgba(12, 18, 24, 0.42)";
        ctx.fillRect(0, y + 4, 512, 10);
        // Vertical concrete verandah pillars
        for (let col = 0; col < 4; col++) {
          const wx = col * 124 + 14;
          ctx.fillStyle = "#192226";
          ctx.fillRect(wx, y + 14, 98, 78);
          const lit = Math.random() > 0.46;
          drawDetailedWindow(ctx, wx + 8, y + 20, 82, 50, lit, "#fde68a", "#213038", true);
          // Iron burglary window cage bars
          ctx.strokeStyle = "rgba(203, 213, 225, 0.42)";
          ctx.lineWidth = 2;
          for (let gx = wx + 18; gx < wx + 88; gx += 16) {
            ctx.beginPath(); ctx.moveTo(gx, y + 20); ctx.lineTo(gx, y + 72); ctx.stroke();
          }
          // Window AC box + drip stain
          ctx.fillStyle = "#cbd5e1";
          ctx.fillRect(wx + 66, y + 66, 24, 15);
          ctx.fillStyle = "#334155";
          ctx.fillRect(wx + 69, y + 69, 12, 9);
          ctx.fillStyle = "rgba(15, 23, 28, 0.22)";
          ctx.fillRect(wx + 74, y + 81, 6, 16);
        }
      }
      // Realistic weathered HK street-level shopfronts (fascia boards, recessed bright shop bays & corrugated shutters)
      ctx.fillStyle = "#1a2029";
      ctx.fillRect(0, 840, 512, 184);
      ctx.fillStyle = "#475569";
      ctx.fillRect(0, 840, 512, 10);
      const shopWidths = [164, 172, 164];
      let sx = 6;
      for (let s = 0; s < 3; s++) {
        const sw = shopWidths[s];
        const fasciaCol = pal.shop[s % pal.shop.length];
        ctx.fillStyle = fasciaCol;
        ctx.fillRect(sx, 856, sw - 8, 34);
        eCtx.fillStyle = fasciaCol;
        eCtx.fillRect(sx + 4, 860, sw - 16, 26);
        // Warm illuminated shop interior or metallic roller shutter
        if (s !== 2 || style === "tonglau_mint") {
          ctx.fillStyle = "#e8dcc4";
          ctx.fillRect(sx + 6, 896, sw - 20, 114);
          ctx.fillStyle = "#334155";
          ctx.fillRect(sx + 6, 896, sw - 20, 12);
          eCtx.fillStyle = "#f6d899";
          eCtx.fillRect(sx + 10, 912, sw - 28, 84);
        } else {
          // Corrugated steel HK shop roller shutter
          ctx.fillStyle = "#64748b";
          ctx.fillRect(sx + 6, 896, sw - 20, 114);
          ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
          for (let ry = 904; ry < 1008; ry += 10) ctx.fillRect(sx + 6, ry, sw - 20, 3);
        }
        sx += sw;
      }
    } else if (style === "hk_housing") {
      // Iconic Hong Kong Public Housing Estate (公屋 Harmony / Cruciform Tower) — cream/coral/sky concrete
      ctx.fillStyle = "#dfd8cc";
      ctx.fillRect(0, 0, 512, 1024);
      ctx.fillStyle = "#d18771";
      ctx.fillRect(0, 0, 512, 92);
      ctx.fillStyle = "#729cb3";
      ctx.fillRect(0, 480, 512, 34);
      ctx.fillStyle = "#95b59f";
      ctx.fillRect(0, 910, 512, 38);
      for (let r = 0; r < 22; r++) {
        const y = r * 46 + 10;
        ctx.fillStyle = "rgba(30, 41, 59, 0.18)";
        ctx.fillRect(0, y, 512, 5);
        for (let col = 0; col < 6; col++) {
          const lit = Math.random() > 0.44;
          drawDetailedWindow(ctx, col * 84 + 10, y + 8, 62, 28, lit, "#fef08a", "#334155", true);
        }
      }
    } else if (style === "hk_pencil") {
      // Slender Hong Kong Pencil Residential Tower (單幢樓) — champagne/terracotta mosaic tile & bay windows
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#d2c5b8");
      bg.addColorStop(1, "#9e9287");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      for (let r = 0; r < 20; r++) {
        const y = r * 50 + 8;
        ctx.fillStyle = "#efe5da";
        ctx.fillRect(0, y, 512, 8);
        for (let col = 0; col < 4; col++) {
          const wx = col * 126 + 14;
          const lit = Math.random() > 0.38;
          ctx.fillStyle = "#e0d6cc";
          ctx.fillRect(wx - 4, y + 10, 102, 34);
          drawDetailedWindow(ctx, wx, y + 13, 94, 28, lit, "#fde68a", "#2b3f52", false);
        }
      }
    } else if (style === "cottage_cream") {
      // Warm suburban cottage / Mediterranean villa stucco with timber trim & shuttered windows
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#f5ecd8");
      bg.addColorStop(0.7, "#ebdcc2");
      bg.addColorStop(1, "#cbb89d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      // Stone wainscot base
      ctx.fillStyle = "#9c8d7a";
      ctx.fillRect(0, 860, 512, 164);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 846, 512, 16);
      for (let r = 0; r < 6; r++) {
        const y = 38 + r * 136;
        ctx.fillStyle = "#e2d1b3";
        ctx.fillRect(0, y - 10, 512, 6);
        for (let col = 0; col < 4; col++) {
          const wx = col * 128 + 26;
          const lit = Math.random() > 0.35;
          // Decorative blue/green shutters + white window frame
          ctx.fillStyle = r % 2 === 0 ? "#4a6fa5" : "#4b7b5a";
          ctx.fillRect(wx - 14, y, 12, 74);
          ctx.fillRect(wx + 78, y, 12, 74);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(wx - 4, y - 4, 84, 82);
          drawDetailedWindow(ctx, wx + 2, y + 2, 72, 70, lit, "#fde68a", "#2b3d52", true);
          // Flower box under sill
          ctx.fillStyle = "#8a5a3b";
          ctx.fillRect(wx - 2, y + 76, 80, 10);
        }
      }
    } else if (style === "townhome_terracotta") {
      // European brick & sandstone townhome with stone cornices, wrought-iron balconies & café base
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#c87453");
      bg.addColorStop(0.55, "#b66144");
      bg.addColorStop(1, "#9a4e36");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      // Subtle brick courses
      ctx.fillStyle = "rgba(65, 25, 14, 0.16)";
      for (let by = 0; by < 1024; by += 16) ctx.fillRect(0, by, 512, 2);
      // Cream stone ground-floor retail base
      ctx.fillStyle = "#e8dfd2";
      ctx.fillRect(0, 820, 512, 204);
      for (let col = 0; col < 3; col++) {
        drawDetailedWindow(ctx, col * 170 + 16, 846, 138, 132, true, "#fef3c7", "#334155", false);
      }
      for (let r = 0; r < 8; r++) {
        const y = 24 + r * 98;
        ctx.fillStyle = "#e6d8c5";
        ctx.fillRect(0, y - 8, 512, 10);
        for (let col = 0; col < 4; col++) {
          const wx = col * 128 + 24;
          const lit = Math.random() > 0.36;
          ctx.fillStyle = "#e8dccb";
          ctx.fillRect(wx - 6, y + 6, 88, 66);
          drawDetailedWindow(ctx, wx, y + 12, 76, 54, lit, "#fde68a", "#1e293b", true);
          // Wrought-iron balcony rail
          ctx.fillStyle = "#1f2937";
          ctx.fillRect(wx - 8, y + 54, 92, 5);
          for (let b = 0; b < 7; b++) ctx.fillRect(wx - 4 + b * 14, y + 54, 3, 18);
        }
      }
    } else if (style === "modern_terrace") {
      // Bright contemporary white concrete & aqua-glass terraced condo with warm timber balconies
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#eef4f8");
      bg.addColorStop(1, "#cfdce6");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      for (let r = 0; r < 14; r++) {
        const y = r * 73;
        // White slab edge + warm wood soffit underside
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, y, 512, 12);
        ctx.fillStyle = "#b88a5a";
        ctx.fillRect(0, y + 12, 512, 5);
        for (let col = 0; col < 4; col++) {
          const wx = col * 128 + 10;
          const lit = Math.random() > 0.42;
          drawDetailedWindow(ctx, wx, y + 18, 108, 48, lit, "#fef08a", "#327a9c", false);
          // Glass balcony balustrade tint
          ctx.fillStyle = "rgba(186, 230, 253, 0.34)";
          ctx.fillRect(wx - 2, y + 48, 112, 20);
        }
      }
    } else if (style === "factory_brick") {
      // Industrial weathered red-brown factory brick with tall steel-mullioned loft windows
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#7c4738");
      bg.addColorStop(0.6, "#65382c");
      bg.addColorStop(1, "#4d2b22");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      ctx.fillStyle = "#52525b";
      ctx.fillRect(0, 860, 512, 164);
      for (let r = 0; r < 6; r++) {
        const y = 34 + r * 138;
        ctx.fillStyle = "#a1a1aa";
        ctx.fillRect(0, y - 10, 512, 8);
        for (let col = 0; col < 4; col++) {
          const wx = col * 128 + 16;
          const lit = Math.random() > 0.45;
          ctx.fillStyle = "#27272a";
          ctx.fillRect(wx - 4, y, 104, 96);
          drawDetailedWindow(ctx, wx + 2, y + 6, 92, 84, lit, "#fbbf24", "#18181b", false);
          ctx.fillStyle = "#3f3f46";
          ctx.fillRect(wx + 46, y, 4, 96);
          ctx.fillRect(wx, y + 44, 96, 4);
        }
      }
    } else if (style === "futurist_white") {
      // Sleek pearl-white architectural composite cladding & panoramic sky-blue ribbon glass
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#f1f5f9");
      bg.addColorStop(0.5, "#dbe7f2");
      bg.addColorStop(1, "#b8cadc");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      for (let r = 0; r < 22; r++) {
        const y = r * 46.5;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, y, 512, 12);
        for (let col = 0; col < 6; col++) {
          const lit = Math.random() > 0.46;
          drawDetailedWindow(ctx, col * 85 + 4, y + 13, 77, 30, lit, "#bae6fd", "#1d5b82", false);
        }
      }
    } else if (style === "hk_commercial") {
      // Bright Central / Wan Chai Grade-A Silver-Teal Curtain Wall Skyscraper
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#5c8fad");
      bg.addColorStop(0.5, "#3b6987");
      bg.addColorStop(1, "#25465e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);
      for (let r = 0; r < 26; r++) {
        const y = r * 39;
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(0, y, 512, 5);
        for (let col = 0; col < 8; col++) {
          const lit = Math.random() > 0.48;
          drawDetailedWindow(ctx, col * 64 + 4, y + 6, 56, 28, lit, "#e0f2fe", "#335d7a", false);
        }
      }
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, 1024);
      bg.addColorStop(0, "#151b2b");
      bg.addColorStop(1, "#0b0f1a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 1024);

      for (let r = 0; r < 20; r++) {
        const y = r * 51.2;
        ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
        ctx.fillRect(0, y, 512, 3);
        for (let col = 0; col < 5; col++) {
          const lit = Math.random() > 0.34;
          drawDetailedWindow(
            ctx,
            col * 102 + 14,
            y + 12,
            74,
            26,
            lit,
            Math.random() > 0.5 ? "#38bdf8" : "#f472b6",
            "#0b1120",
            false
          );
        }
      }
    }

    _activeEmissiveCtx = null;
    _activeRoughCtx = null;
    _activeHeightCtx = null;
    const isGlassStyle = style === "glass" || style === "cyber" || style === "obsidian" || style === "futurist_white" || style === "hk_commercial";
    return {
      map: configureSmoothTexture(new THREE.CanvasTexture(c)),
      emissiveMap: configureSmoothTexture(new THREE.CanvasTexture(ec)),
      roughnessMap: configureSmoothTexture(new THREE.CanvasTexture(rc)),
      normalMap: heightCanvasToNormalMap(hc, isGlassStyle ? 2.4 : 3.2),
    };
  }

  function createRampTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let y = 80; y < 480; y += 128) {
      ctx.beginPath();
      ctx.moveTo(44, y + 52);
      ctx.lineTo(128, y);
      ctx.lineTo(212, y + 52);
      ctx.stroke();
    }

    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, 18, 512);
    ctx.fillRect(238, 0, 18, 512);

    return configureSmoothTexture(new THREE.CanvasTexture(c));
  }

  // =========================================================================
  // 5A. ENHANCED PROCEDURAL GRASS SHADER (FIBROUS TURF, WIND WAVES & DEW)
  // =========================================================================
  function createRealisticGrassMaterial(lushHex, warmHex, soilHex, isUrbanPaving = false) {
    return new THREE.ShaderMaterial({
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 4,
      uniforms: {
        uLushColor: { value: new THREE.Color(lushHex) },
        uWarmColor: { value: new THREE.Color(warmHex) },
        uSoilColor: { value: new THREE.Color(soilHex) },
        uNoiseTex: { value: getSharedNoiseTexture() },
        uTime: { value: 0.0 },
        uRoadMoisture: { value: 0.0 },
        uIsPaving: { value: isUrbanPaving ? 1.0 : 0.0 },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.3, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xffa45b) },
        uAmbientColor: { value: new THREE.Color(0x523c46) },
        uFogColor: { value: new THREE.Color(0xb85247) },
        uFogDensity: { value: 0.0006 },
        uCarPos: { value: new THREE.Vector3(0, 0, 45) },
        uCarForward: { value: new THREE.Vector3(0, 0, -1) },
        uCarHalfW: { value: 1.15 },
        uCarHalfL: { value: 2.35 },
        uHeadlightsOn: { value: 1.0 },
        uSparkPos: { value: new THREE.Vector3(0, -100, 0) },
        uSparkIntensity: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uLushColor;
        uniform vec3 uWarmColor;
        uniform vec3 uSoilColor;
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uRoadMoisture;
        uniform float uIsPaving;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uAmbientColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform float uCarHalfW;
        uniform float uCarHalfL;
        uniform float uHeadlightsOn;
        uniform vec3 uSparkPos;
        uniform float uSparkIntensity;

        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 toCam = cameraPosition - vWorldPos;
          float camDist = length(toCam);
          vec3 V = toCam / max(camDist, 0.0001);
          vec3 L = normalize(uSunDir);

          vec3 nLow = texture2D(uNoiseTex, vWorldPos.xz * 0.0018).rgb;
          vec3 nMid = texture2D(uNoiseTex, vWorldPos.xz * 0.0085 + vec2(0.17, 0.31)).rgb;
          float macro = nLow.r;
          float med = nLow.g;
          float tuftMacro = nMid.b;

          float grassAmt = 1.0 - uIsPaving;
          float windWave = sin(vWorldPos.x * 0.08 + vWorldPos.z * 0.055 - uTime * 1.9 + macro * 3.5) * grassAmt;
          float windSheen = smoothstep(-0.15, 0.9, windWave) * (0.45 + 0.55 * med) * grassAmt;

          float nearMask = 1.0 - smoothstep(22.0, 165.0, camDist);
          vec2 pXZ = vWorldPos.xz - (V.xz / max(V.y, 0.35)) * (tuftMacro * 0.08 * nearMask);

          float b0 = 0.5;
          vec2 grassSlope = vec2(0.0);
          if (nearMask > 0.01) {
            vec2 bUv = pXZ * 0.068 + vec2(windWave * 0.003, 0.0);
            b0 = texture2D(uNoiseTex, bUv).b;
            float eUv = 0.007;
            float bX = texture2D(uNoiseTex, bUv + vec2(eUv, 0.0)).b;
            float bZ = texture2D(uNoiseTex, bUv + vec2(0.0, eUv)).b;
            grassSlope = vec2(b0 - bX, b0 - bZ) * 2.6 * nearMask;
          }

          vec3 baseCol = mix(uLushColor, uWarmColor, smoothstep(0.24, 0.78, macro * 0.62 + med * 0.38));
          baseCol = mix(baseCol, uSoilColor, smoothstep(0.68, 0.94, (1.0 - macro) * 0.52 + (1.0 - tuftMacro) * 0.48) * 0.42);
          baseCol *= 0.80 + b0 * 0.44 + windSheen * 0.11;

          float inCircuitPark = step(420.0, vWorldPos.x) * step(vWorldPos.x, 1595.0) * step(720.0, vWorldPos.z) * step(vWorldPos.z, 1455.0);
          if (inCircuitPark > 0.5) {
            float mowStripe = 0.5 + 0.5 * sin(vWorldPos.x * 0.30);
            baseCol *= 0.92 + mowStripe * 0.14;
          } else if (uIsPaving > 0.5) {
            vec2 tileUv = fract(vWorldPos.xz * 0.18);
            float seam = 1.0 - smoothstep(0.0, 0.045, min(min(tileUv.x, 1.0 - tileUv.x), min(tileUv.y, 1.0 - tileUv.y)));
            baseCol *= 1.0 - seam * 0.16 * nearMask;
          } else if (nearMask > 0.05) {
            float fl = hash21(floor(vWorldPos.xz * 2.4));
            float flMask = smoothstep(0.986, 0.998, fl) * nearMask * smoothstep(0.35, 0.75, med);
            vec3 flCol = fl > 0.993 ? vec3(0.98, 0.96, 0.84) : vec3(0.96, 0.82, 0.24);
            baseCol = mix(baseCol, flCol, flMask * 0.65);
          }

          baseCol *= 1.0 - uRoadMoisture * 0.20;

          vec3 N = normalize(vec3(
            grassSlope.x * mix(0.28, 1.0, grassAmt) + windWave * 0.11,
            1.0,
            grassSlope.y * mix(0.28, 1.0, grassAmt) - windWave * 0.08
          ));

          float NdotL = max(dot(N, L), 0.0);
          vec3 H = normalize(L + V);
          float rimVelvet = pow(1.0 - max(dot(N, V), 0.0), 2.8) * (0.22 + uRoadMoisture * 0.26) * mix(0.18, 1.0, grassAmt);
          float dewSpec = pow(max(dot(N, H), 0.0), mix(24.0, 78.0, uRoadMoisture)) * (0.09 + uRoadMoisture * 0.42) * mix(0.18, 1.0, grassAmt);

          vec3 ambBounce = max(uAmbientColor * 1.38, vec3(0.14, 0.18, 0.16));
          vec3 color = baseCol * (ambBounce + uSunColor * (NdotL * 1.05 + rimVelvet))
                     + uSunColor * (dewSpec + windSheen * 0.06);

          vec3 toFrag = vWorldPos - uCarPos;
          float carDist = length(toFrag.xz);
          if (carDist < 5.5 && toFrag.y < 0.8 && toFrag.y > -4.5) {
            vec2 carF = normalize(uCarForward.xz + vec2(0.0001));
            vec2 carR = vec2(-carF.y, carF.x);
            float lx = abs(dot(toFrag.xz, carR)) / max(0.8, uCarHalfW * 1.15);
            float lz = abs(dot(toFrag.xz, carF)) / max(1.6, uCarHalfL * 1.1);
            float footprint = (1.0 - smoothstep(0.62, 1.18, max(lx, lz))) * (1.0 - smoothstep(0.7, 1.38, length(vec2(lx, lz))));
            float heightFade = 1.0 - smoothstep(0.0, 3.2, max(0.0, uCarPos.y - vWorldPos.y));
            color *= 1.0 - footprint * heightFade * 0.68;
          }

          if (uHeadlightsOn > 0.5 && carDist < 72.0 && abs(toFrag.y) < 6.0) {
            vec2 dir2 = normalize(toFrag.xz + vec2(0.0001));
            float cone = dot(dir2, normalize(uCarForward.xz));
            float beam = smoothstep(0.62, 0.96, cone) * (1.0 - smoothstep(2.5, 72.0, carDist));
            color += vec3(1.0, 0.94, 0.82) * beam * (0.30 + b0 * 0.18);
          }

          if (uSparkIntensity > 0.02) {
            float sDist = length(vWorldPos - uSparkPos);
            if (sDist < 12.0) {
              float sFall = 1.0 - smoothstep(0.4, 12.0, sDist);
              color += vec3(1.0, 0.58, 0.14) * sFall * sFall * uSparkIntensity * 0.6;
            }
          }

          float sunScatter = pow(max(dot(-V, L), 0.0), 4.0);
          vec3 aerialFog = mix(uFogColor, mix(uFogColor, uSunColor, 0.50), sunScatter * 0.38);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          color = mix(color, aerialFog, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
        }
      `,
    });
  }

  // =========================================================================
  // 5B. OPTIMIZED 3D PUDDLE ROAD SHADER (SMOOTH BRIDGE RT FADE + FAST PATH)
  // =========================================================================
  function createRealisticRoadMaterial(roadTex, reflTexture, resolution, isIntersection) {
    const emptyTrailPos = Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, 0, -999));
    const emptyTrailMeta = Array.from({ length: 14 }, () => new THREE.Vector4(1.0, 1.4, 0, 0));

    return new THREE.ShaderMaterial({
      uniforms: {
        uRoadMap: { value: roadTex },
        uReflMap: { value: reflTexture },
        uNoiseTex: { value: getSharedNoiseTexture() },
        uResolution: { value: resolution.clone() },
        uIsIntersection: { value: isIntersection ? 1.0 : 0.0 },
        uTime: { value: 0.0 },
        uRTEnabled: { value: 1.0 },
        uReflBoost: { value: 1.25 },
        uRoadMoisture: { value: 0.0 },
        uPuddleLevel: { value: 0.0 },
        uRainIntensity: { value: 0.0 },
        uHasTrails: { value: 0.0 },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.3, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xffa45b) },
        uAmbientColor: { value: new THREE.Color(0x523c46) },
        uFogColor: { value: new THREE.Color(0xb85247) },
        uFogDensity: { value: 0.0006 },
        uCarPos: { value: new THREE.Vector3(0, 0, 45) },
        uCarForward: { value: new THREE.Vector3(0, 0, -1) },
        uCarHalfW: { value: 1.15 },
        uCarHalfL: { value: 2.35 },
        uHeadlightsOn: { value: 1.0 },
        uBrakeIntensity: { value: 0.45 },
        uNitroActive: { value: 0.0 },
        uSparkPos: { value: new THREE.Vector3(0, -100, 0) },
        uSparkIntensity: { value: 0.0 },
        uTrailPos: { value: emptyTrailPos },
        uTrailMeta: { value: emptyTrailMeta },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vec4 localPos = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            localPos = instanceMatrix * localPos;
          #endif
          vec4 wp = modelMatrix * localPos;
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uRoadMap;
        uniform sampler2D uReflMap;
        uniform sampler2D uNoiseTex;
        uniform vec2 uResolution;
        uniform float uIsIntersection;
        uniform float uTime;
        uniform float uRTEnabled;
        uniform float uReflBoost;
        uniform float uRoadMoisture;
        uniform float uPuddleLevel;
        uniform float uRainIntensity;
        uniform float uHasTrails;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uAmbientColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform float uCarHalfW;
        uniform float uCarHalfL;
        uniform float uHeadlightsOn;
        uniform float uBrakeIntensity;
        uniform float uNitroActive;
        uniform vec3 uSparkPos;
        uniform float uSparkIntensity;
        uniform vec4 uTrailPos[14];
        uniform vec4 uTrailMeta[14];

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float puddleField(vec2 p) {
          float p1 = noise2D(p * 0.032);
          float p2 = noise2D(p * 0.075 + vec2(11.3, 7.1));
          float p3 = noise2D(p * 0.17 + vec2(3.7, 19.4));
          return clamp((p1 * 0.56 + p2 * 0.30 + p3 * 0.14 - 0.24) / 0.52, 0.0, 1.0);
        }

        vec3 rainWaveNormalLayer(vec2 pos, float t, float speed) {
          vec2 cell = floor(pos);
          vec2 local = fract(pos) - 0.5;
          float rnd = hash21(cell);
          float phase = fract(t * speed + rnd * 13.71);
          vec2 center = (vec2(hash21(cell + 7.1), hash21(cell + 19.3)) - 0.5) * 0.40;
          vec2 diff = local - center;
          float dist = length(diff);

          float radius = phase * 0.44;
          float delta = dist - radius;
          float radialMask = 1.0 - smoothstep(0.04, 0.46, dist);
          float env = exp(-delta * delta * 34.0) * radialMask * (1.0 - phase) * smoothstep(0.0, 0.07, phase);
          float slope = cos(delta * 34.0) * env;

          float delta2 = dist - radius * 0.60;
          float env2 = exp(-delta2 * delta2 * 44.0) * radialMask * (1.0 - phase) * 0.58;
          slope += cos(delta2 * 42.0) * env2;

          float centerPinpoint = exp(-dist * dist * 360.0) * (1.0 - smoothstep(0.0, 0.16, phase));
          vec2 dir = diff / max(dist, 0.001);
          return vec3(dir * slope, centerPinpoint);
        }

        vec3 sampleGlossyRT(vec2 uv, float blurRadius) {
          if (blurRadius < 0.0022) return texture2D(uReflMap, uv).rgb;
          vec3 c = texture2D(uReflMap, uv).rgb * 0.36;
          vec2 o1 = vec2(blurRadius, blurRadius * 0.55);
          vec2 o2 = vec2(-blurRadius, blurRadius * 0.55);
          vec2 o3 = vec2(blurRadius * 0.55, -blurRadius);
          vec2 o4 = vec2(-blurRadius * 0.55, -blurRadius);
          c += texture2D(uReflMap, clamp(uv + o1, vec2(0.002), vec2(0.998))).rgb * 0.16;
          c += texture2D(uReflMap, clamp(uv + o2, vec2(0.002), vec2(0.998))).rgb * 0.16;
          c += texture2D(uReflMap, clamp(uv + o3, vec2(0.002), vec2(0.998))).rgb * 0.16;
          c += texture2D(uReflMap, clamp(uv + o4, vec2(0.002), vec2(0.998))).rgb * 0.16;
          return c;
        }

        void main() {
          float inAlpineTun = step(-880.0, vWorldPos.z) * step(vWorldPos.z, -340.0) * step(abs(vWorldPos.x), 13.5);
          float inSubseaTun = step(-784.0, vWorldPos.z) * step(vWorldPos.z, -374.0) * step(1515.0, vWorldPos.x) * step(vWorldPos.x, 1545.0) * step(vWorldPos.y, -2.0);
          float inTunnel = max(inAlpineTun, inSubseaTun);
          float baseMoisture = uRoadMoisture * (1.0 - inTunnel);
          float basePuddleLvl = uPuddleLevel * (1.0 - inTunnel);
          float activeRain = uRainIntensity * (1.0 - inTunnel);

          vec3 toCam = cameraPosition - vWorldPos;
          float camDist = length(toCam);
          vec3 V = toCam / max(camDist, 0.0001);
          vec3 L = normalize(uSunDir);

          float puddle = 0.0;
          float puddleDepth = 0.0;
          float puddleRim = 0.0;
          float rimBand = 0.0;
          float edgeCrease = 0.0;
          vec2 meniscusSlope = vec2(0.0);

          if (basePuddleLvl > 0.02) {
            float drainFactor = 1.0 - smoothstep(2.0, 12.0, abs(vWorldPos.y)) * 0.42;
            float pNoise = puddleField(vWorldPos.xz);
            float thresh = 0.84 - basePuddleLvl * 0.44;
            float puddleVis = smoothstep(0.02, 0.22, basePuddleLvl) * drainFactor;

            puddle = smoothstep(thresh - 0.025, thresh + 0.025, pNoise) * puddleVis;
            puddleDepth = smoothstep(thresh - 0.01, thresh + 0.18, pNoise) * puddleVis;
            puddleRim = smoothstep(thresh - 0.15, thresh - 0.005, pNoise) * puddleVis;

            rimBand = smoothstep(0.02, 0.45, puddle) * (1.0 - smoothstep(0.45, 0.98, puddle));
            edgeCrease = smoothstep(thresh - 0.04, thresh, pNoise) * (1.0 - smoothstep(thresh, thresh + 0.03, pNoise)) * puddleVis;

            if (rimBand > 0.01) {
              float eps = 0.18;
              float pX = puddleField(vWorldPos.xz + vec2(eps, 0.0));
              float pZ = puddleField(vWorldPos.xz + vec2(0.0, eps));
              vec2 gradP = vec2(pX - pNoise, pZ - pNoise) / eps;
              vec2 edgeDir = gradP / (length(gradP) + 0.015);
              meniscusSlope = -edgeDir * rimBand * 0.82;
            }
          }

          vec2 wakeGrad = vec2(0.0);
          float wakeRidge = 0.0;
          float puddlePart = 0.0;
          float wetTrack = 0.0;

          vec3 toFrag = vWorldPos - uCarPos;
          float carDist = length(toFrag.xz);

          if (uHasTrails > 0.5 && carDist < 56.0 && abs(toFrag.y) < 4.0) {
            for (int i = 0; i < 14; i++) {
              vec4 tp = uTrailPos[i];
              float age = uTime - tp.w;
              if (age < 0.0 || age > 8.5) continue;

              vec2 rel = vWorldPos.xz - tp.xy;
              if (dot(rel, rel) > 28.0) continue;

              vec4 tm = uTrailMeta[i];
              float cH = cos(tp.z);
              float sH = sin(tp.z);
              float lr = rel.x * cH - rel.y * sH;
              float lf = -rel.x * sH - rel.y * cH;

              float df = max(0.0, abs(lf) - tm.y);
              float sideDiff = abs(lr) - tm.x;
              float dtire = length(vec2(sideDiff, df));

              if (tm.w > 0.01) {
                float trackFade = 1.0 - smoothstep(0.0, 8.0, age);
                float trackBand = (1.0 - smoothstep(0.09, 0.34, dtire)) * trackFade * tm.w;
                wetTrack = max(wetTrack, trackBand);
              }

              if (tm.z > 0.01 && age < 3.6) {
                float wakeFade = exp(-age * 0.95) * tm.z;
                puddlePart = max(puddlePart, (1.0 - smoothstep(0.08, 0.44, dtire)) * exp(-age * 0.85) * tm.z * 0.52);

                float waveR = 0.28 + age * 1.65;
                float env = exp(-abs(dtire - waveR) * 2.2) * (1.0 - smoothstep(0.2, 3.6, dtire));
                float ringSlope = sin((dtire - waveR) * 6.5) * env * wakeFade;

                vec2 worldRight = vec2(cH, -sH);
                vec2 outDir = worldRight * (lr >= 0.0 ? 1.0 : -1.0) * (sideDiff >= 0.0 ? 1.0 : -1.0);
                wakeGrad += outDir * ringSlope * 0.28;
                wakeRidge += max(0.0, ringSlope) * 0.08 * wakeFade;
              }
            }
          }

          float localMoisture = clamp(max(max(baseMoisture, puddleRim * 0.78), wetTrack * 0.90), 0.0, 1.0);
          float effectivePuddle = clamp(puddle * (1.0 - puddlePart), 0.0, 1.0);
          float effectiveDepth = clamp(puddleDepth * (1.0 - puddlePart * 0.82), 0.0, 1.0);

          vec2 waterWaveSlope = wakeGrad * clamp(puddle * 1.4, 0.0, 1.0) + meniscusSlope;
          if (effectivePuddle > 0.05) {
            float windShimmer = cos(vWorldPos.x * 1.7 + vWorldPos.z * 1.2 + uTime * 2.6) * 0.045;
            waterWaveSlope += vec2(windShimmer, -windShimmer * 0.7) * effectivePuddle;
          }

          float centerGlint = 0.0;
          if (activeRain > 0.03 && camDist < 115.0) {
            float ripFade = 1.0 - smoothstep(14.0, 115.0, camDist);
            vec3 r1 = rainWaveNormalLayer(vWorldPos.xz * 0.72, uTime, 1.45);
            vec3 r2 = rainWaveNormalLayer(vWorldPos.xz * 1.32 + vec2(11.4, 5.7), uTime + 0.37, 1.95);
            float waterPresence = clamp(effectivePuddle * 1.35 + localMoisture * 0.16, 0.0, 1.0);
            waterWaveSlope += (r1.xy * 0.95 + r2.xy * 0.65) * activeRain * ripFade * waterPresence;
            centerGlint = (r1.z + r2.z) * activeRain * ripFade * effectivePuddle;
          }

          vec2 parallaxShift = (V.xz / max(V.y, 0.28)) * (effectiveDepth * 0.24);
          vec2 refractUV = (waterWaveSlope * 0.020 + meniscusSlope * 0.008) * effectivePuddle;
          vec3 rawAlbedo = uIsIntersection > 0.5
            ? vec3(0.158, 0.178, 0.212)
            : texture2D(uRoadMap, vUv + refractUV).rgb;

          vec2 parallaxXZ = vWorldPos.xz - parallaxShift;
          vec4 nMacro = texture2D(uNoiseTex, parallaxXZ * 0.0085);
          float macroWear = nMacro.r;
          float softGrain = nMacro.g * 0.55 + nMacro.b * 0.45;

          // Distance-filtered bump & normal attenuation stops far-road shimmering & sawtooth aliasing
          float farMicroFade = 1.0 - smoothstep(16.0, 95.0, camDist);
          float farMacroFade = 1.0 - smoothstep(45.0, 260.0, camDist);

          vec2 macroSlope = vec2(0.0);
          if (farMacroFade > 0.01) {
            vec2 mUv = vWorldPos.xz * 0.024;
            float m0 = texture2D(uNoiseTex, mUv).r;
            float eM = 0.016;
            float mX = texture2D(uNoiseTex, mUv + vec2(eM, 0.0)).r;
            float mZ = texture2D(uNoiseTex, mUv + vec2(0.0, eM)).r;
            macroSlope = vec2(m0 - mX, m0 - mZ) * (2.6 * farMacroFade);
          }

          float g0 = 0.5;
          vec2 microSlope = vec2(0.0);
          if (farMicroFade > 0.01) {
            vec2 gUv = vWorldPos.xz * 0.14;
            g0 = texture2D(uNoiseTex, gUv).b;
            float eA = 0.012;
            float gX = texture2D(uNoiseTex, gUv + vec2(eA, 0.0)).b;
            float gZ = texture2D(uNoiseTex, gUv + vec2(0.0, eA)).b;
            microSlope = vec2(g0 - gX, g0 - gZ) * (3.2 * farMicroFade);
          }

          // Distance-filtered concrete expansion joints every 6m (zero shimmering or sawtooth aliasing)
          float concreteSeam = 0.0;
          vec2 seamSlope = vec2(0.0);
          if (camDist < 50.0) {
            vec2 slabF = fract(vWorldPos.xz / 6.0);
            float seamW = mix(0.014, 0.036, clamp(camDist / 55.0, 0.0, 1.0));
            float seamX = 1.0 - smoothstep(0.0, seamW, min(slabF.x, 1.0 - slabF.x));
            float seamZ = 1.0 - smoothstep(0.0, seamW, min(slabF.y, 1.0 - slabF.y));
            concreteSeam = max(seamX, seamZ) * (1.0 - smoothstep(10.0, 48.0, camDist)) * (1.0 - effectivePuddle * 0.85);
            seamSlope = vec2(
              (slabF.x < 0.02 ? 1.0 : (slabF.x > 0.98 ? -1.0 : 0.0)) * seamX,
              (slabF.y < 0.02 ? 1.0 : (slabF.y > 0.98 ? -1.0 : 0.0)) * seamZ
            ) * 0.32;
          }

          vec2 asphaltBump = macroSlope + microSlope + seamSlope * farMicroFade;
          float roughAmt = mix(1.0, 0.62, localMoisture) * (1.0 - effectivePuddle * 0.97);

          vec3 N = normalize(
            normalize(vWorldNormal)
            + vec3(asphaltBump.x * roughAmt + waterWaveSlope.x * 0.45 * farMacroFade, 0.0, asphaltBump.y * roughAmt + waterWaveSlope.y * 0.45 * farMacroFade)
          );

          // Micro cavity AO inside concrete pores & expansion joints gives crisp 3D depth
          float cavityAO = (0.88 + 0.16 * g0) * (1.0 - concreteSeam * 0.24);
          float isMarking = smoothstep(0.48, 0.65, max(rawAlbedo.r, rawAlbedo.g));
          vec3 dryTex = rawAlbedo * (0.90 + softGrain * 0.14 + (macroWear - 0.5) * 0.08) * cavityAO;
          float darkenAmt = mix(localMoisture * 0.36 + effectivePuddle * 0.22, localMoisture * 0.12 + effectivePuddle * 0.14, isMarking);
          vec3 albedo = dryTex * (1.0 - clamp(darkenAmt, 0.0, 0.60));

          vec3 deepWaterTint = albedo * vec3(0.36, 0.46, 0.56);
          albedo = mix(albedo, deepWaterTint, effectiveDepth * 0.68);
          albedo *= 1.0 - edgeCrease * 0.30;

          float NdotL = max(dot(N, L), 0.0) * (1.0 - inTunnel);
          vec3 H = normalize(L + V);
          float NdotH = max(dot(N, H), 0.0);
          float specPow = mix(mix(26.0, 72.0, localMoisture), 260.0, effectivePuddle);
          float specStr = mix(mix(0.05, 0.18, localMoisture), 0.95, effectivePuddle) * (1.0 - inTunnel);
          float rawSpec = pow(NdotH, specPow) * specStr;
          float spec = rawSpec / (1.0 + rawSpec * 0.65);
          float bitumenSparkle = farMicroFade > 0.05 ? pow(g0, 6.0) * spec * 0.65 * farMicroFade : 0.0;

          float rawRim = (pow(NdotH, 64.0) * 0.52 + max(dot(N, normalize(vec3(L.x, 0.6, L.z))), 0.0) * 0.14) * rimBand * (1.0 - inTunnel);
          float meniscusRimGlow = rawRim / (1.0 + rawRim * 0.6);
          float rippleRelief = clamp(dot(waterWaveSlope, normalize(L.xz + V.xz * 0.5 + vec2(0.001))), -0.6, 0.8);

          vec3 lampGlow = vec3(0.0);
          if (inTunnel > 0.5 || vWorldPos.y < -1.5) {
            float lampCycle = 0.5 + 0.5 * cos((vWorldPos.z + 340.0) * (6.28318 / 28.0));
            vec3 tunTint = inSubseaTun > 0.5 ? vec3(0.30, 0.48, 0.58) : vec3(0.48, 0.38, 0.26);
            lampGlow = tunTint * (0.58 + 0.42 * pow(lampCycle, 2.0));
          } else if (uHeadlightsOn > 0.5 && vWorldPos.y > 1.0) {
            float spanCoord = abs(vWorldPos.z) < 25.0 || abs(vWorldPos.z - 60.0) < 25.0 || abs(vWorldPos.z + 1140.0) < 25.0 ? vWorldPos.x : vWorldPos.z;
            float pool = 0.5 + 0.5 * cos(spanCoord * (6.28318 / 48.0));
            lampGlow = vec3(0.38, 0.3, 0.2) * pow(pool, 3.0) * (0.55 + localMoisture * 0.7);
          }

          vec3 color = albedo * (uAmbientColor * (1.0 - inTunnel * 0.65) + lampGlow + uSunColor * NdotL * 0.94)
                     + uSunColor * (spec * 0.85 + bitumenSparkle + meniscusRimGlow);

          float contactAO = 1.0;
          if (carDist < 5.5 && toFrag.y < 0.8 && toFrag.y > -4.5) {
            vec2 carF = normalize(uCarForward.xz + vec2(0.0001));
            vec2 carR = vec2(-carF.y, carF.x);
            float lx = abs(dot(toFrag.xz, carR)) / max(0.8, uCarHalfW * 1.12);
            float lz = abs(dot(toFrag.xz, carF)) / max(1.6, uCarHalfL * 1.08);
            float footprint = (1.0 - smoothstep(0.62, 1.18, max(lx, lz))) * (1.0 - smoothstep(0.7, 1.38, length(vec2(lx, lz))));
            float heightFade = 1.0 - smoothstep(0.0, 3.2, max(0.0, uCarPos.y - vWorldPos.y));
            contactAO = 1.0 - footprint * heightFade * 0.68;
          }
          color *= contactAO;

          if ((uHeadlightsOn > 0.5 || inTunnel > 0.5 || vWorldPos.y < -1.5) && carDist < 76.0 && abs(toFrag.y) < 6.0) {
            vec2 carF = normalize(uCarForward.xz + vec2(0.0001));
            vec2 carR = vec2(-carF.y, carF.x);
            vec2 toL = toFrag.xz + carR * 0.68;
            vec2 toR = toFrag.xz - carR * 0.68;
            float dL = length(toL);
            float dR = length(toR);
            float coneL = dot(toL / max(dL, 0.001), carF);
            float coneR = dot(toR / max(dR, 0.001), carF);
            float beamL = (smoothstep(0.68, 0.94, coneL) * 0.72 + smoothstep(0.92, 0.992, coneL) * 0.55) * (1.0 - smoothstep(2.0, 72.0, dL));
            float beamR = (smoothstep(0.68, 0.94, coneR) * 0.72 + smoothstep(0.92, 0.992, coneR) * 0.55) * (1.0 - smoothstep(2.0, 72.0, dR));
            float headlightFactor = clamp(max(beamL, beamR) + min(beamL, beamR) * 0.35, 0.0, 1.35);
            vec3 headL = normalize(vec3(uCarPos.x - vWorldPos.x, 0.95, uCarPos.z - vWorldPos.z));
            vec3 headH = normalize(headL + V);
            float headSpec = pow(max(dot(N, headH), 0.0), mix(36.0, 160.0, effectivePuddle));
            // Physically illuminate asphalt albedo (no flat milky white haze over dry roads & crosswalks)
            vec3 headDiffuse = albedo * vec3(1.0, 0.95, 0.84) * mix(0.85, 1.25, localMoisture);
            vec3 headGloss = vec3(1.0, 0.94, 0.82) * (headSpec * mix(0.06, 1.25, effectivePuddle) + rimBand * 0.22);
            color += (headDiffuse + headGloss) * headlightFactor;
          }

          color += (uSunColor * 0.4 + vec3(0.55, 0.72, 0.88)) * (centerGlint * 0.45 + wakeRidge * effectivePuddle * 0.42);

          vec3 rearPos = uCarPos - uCarForward * (uCarHalfL + 0.1);
          float rearDist = length(vWorldPos.xz - rearPos.xz);
          if (rearDist < 6.8 && abs(toFrag.y) < 4.0) {
            vec2 rearDir = (vWorldPos.xz - rearPos.xz) / max(rearDist, 0.001);
            float rearCone = smoothstep(0.05, 0.65, dot(rearDir, -normalize(uCarForward.xz + vec2(0.0001))));
            float tailFalloff = (1.0 - smoothstep(0.5, 6.8, rearDist)) * rearCone;
            color += vec3(1.0, 0.1, 0.08) * tailFalloff * uBrakeIntensity * mix(0.022, 0.16, max(localMoisture * 0.45, effectivePuddle)) * (0.25 + 0.75 * uHeadlightsOn);
            if (uNitroActive > 0.5) {
              color += vec3(0.15, 0.82, 1.0) * tailFalloff * mix(0.3, 1.1, max(localMoisture * 0.45, effectivePuddle));
            }
          }

          if (uSparkIntensity > 0.02) {
            float sDist = length(vWorldPos - uSparkPos);
            if (sDist < 14.0) {
              float sFall = 1.0 - smoothstep(0.4, 14.0, sDist);
              color += vec3(1.0, 0.58, 0.14) * sFall * sFall * uSparkIntensity * mix(0.65, 1.5, max(localMoisture * 0.5, effectivePuddle));
            }
          }

          if (uRTEnabled > 0.5) {
            float NdotV = max(dot(N, V), 0.0);
            float f0 = mix(0.03, 0.02, effectivePuddle);
            float fresnel = f0 + (1.0 - f0) * pow(1.0 - NdotV, 4.6);
            float flatRoadMask = 1.0 - smoothstep(0.14, 1.35, abs(vWorldPos.y));

            vec3 Rdir = reflect(-V, N);
            float sunRefl = pow(max(dot(Rdir, L), 0.0), mix(36.0, 140.0, effectivePuddle)) * (1.0 - inTunnel);
            vec3 skyFallback = mix(uAmbientColor * 0.92, uFogColor * 0.98, clamp(Rdir.y * 1.8 + 0.25, 0.0, 1.0))
                             + uSunColor * min(0.50, sunRefl * mix(0.24, 0.70, effectivePuddle));

            // Only sample planar RT reflections when the road is actually damp or has puddles (keeps dry asphalt crisp!)
            if (flatRoadMask > 0.01 && (localMoisture > 0.04 || effectivePuddle > 0.015)) {
              vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
              vec2 reflUv = vec2(screenUv.x, 1.0 - screenUv.y);

              vec2 normalBend = vec2(N.x * mix(0.024, 0.016, effectivePuddle), N.z * mix(0.048, 0.032, effectivePuddle));
              vec2 rawReflUv = reflUv + normalBend;
              vec2 edgeDist = min(rawReflUv, 1.0 - rawReflUv);
              float edgeMask = smoothstep(0.0, 0.08, min(edgeDist.x, edgeDist.y));
              reflUv = clamp(rawReflUv, vec2(0.002), vec2(0.998));

              // Tighter blur radius prevents 5-tap double-image ghosting on damp asphalt
              float blurRad = camDist > 110.0 ? 0.0 : mix(0.0032, 0.0005, effectivePuddle);
              vec3 rtTex = sampleGlossyRT(reflUv, blurRad);
              vec3 reflSample = mix(skyFallback, min(rtTex, vec3(1.12)), edgeMask);
              reflSample *= (1.0 + rippleRelief * effectivePuddle * 0.22) * mix(vec3(0.92), vec3(0.86, 0.91, 0.96), effectivePuddle * 0.45);

              float boost = clamp(uReflBoost, 0.0, 1.3);
              float dampRefl = smoothstep(0.04, 0.35, localMoisture) * (0.10 + fresnel * 0.48) * boost;
              float puddleRefl = effectivePuddle * (0.24 + fresnel * 0.66) * min(1.18, boost);
              float reflFactor = clamp(max(dampRefl, puddleRefl), 0.0, 0.86)
                               * (1.0 - isMarking * (0.36 - effectivePuddle * 0.22))
                               * flatRoadMask;
              color = mix(color, reflSample * mix(0.30, 0.94, contactAO), reflFactor);
            } else if (flatRoadMask > 0.01 && inTunnel < 0.5) {
              // Subtle crisp grazing-angle sky sheen on dry asphalt without blurry RT ghosting
              float dryRim = fresnel * 0.045 * min(1.2, uReflBoost);
              color = mix(color, skyFallback * mix(0.35, 0.92, contactAO), dryRim);
            }
            if (flatRoadMask < 0.99 && (localMoisture > 0.04 || effectivePuddle > 0.015)) {
              float boost = clamp(uReflBoost, 0.0, 1.25);
              float deckSheen = clamp((localMoisture * 0.22 + effectivePuddle * 0.48) * (0.24 + fresnel * 0.74) * boost, 0.0, 0.58) * (1.0 - flatRoadMask);
              color = mix(color, min(skyFallback + lampGlow * 0.65, vec3(1.06)) * mix(0.35, 0.94, contactAO), deckSheen);
            }
          }

          float sunScatter = pow(max(dot(-V, L), 0.0), 4.0) * (1.0 - inTunnel);
          vec3 aerialFog = mix(uFogColor, mix(uFogColor, uSunColor, 0.55), sunScatter * 0.42);
          float fogFactor = (1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist)) * (1.0 - inTunnel * 0.78);
          color = mix(color, aerialFog, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
        }
      `,
    });
  }

  // =========================================================================
  // 5C. TRUE 3D GERSTNER OCEAN SHADER (6-ISLAND HARD CLIP + LIVE WAVE SIM)
  // =========================================================================
  function createWaterMaterial(reflTexture, resolution) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uReflMap: { value: reflTexture },
        uNoiseTex: { value: getSharedNoiseTexture() },
        uWaveSimMap: { value: null },
        uSimOrigin: { value: new THREE.Vector2(0, 0) },
        uSimSize: { value: 35.84 },
        uSimActive: { value: 0.0 },
        uResolution: { value: resolution.clone() },
        uPatchCenter: { value: new THREE.Vector2(0, 0) },
        uTime: { value: 0.0 },
        uRTEnabled: { value: 1.0 },
        uReflBoost: { value: 1.25 },
        uWaveStrength: { value: 0.48 },
        uRainIntensity: { value: 0.0 },
        uDeepColor: { value: new THREE.Color(0x071e38) },
        uShallowColor: { value: new THREE.Color(0x185c72) },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.3, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xffa85c) },
        uFogColor: { value: new THREE.Color(0xb65549) },
        uFogDensity: { value: 0.0006 },
        uCarPos: { value: new THREE.Vector3(0, 0, 45) },
        uCarForward: { value: new THREE.Vector3(0, 0, -1) },
        uHeadlightsOn: { value: 1.0 },
        uNitroActive: { value: 0.0 },
      },
      vertexShader: `
        uniform sampler2D uWaveSimMap;
        uniform vec2 uSimOrigin;
        uniform float uSimSize;
        uniform float uSimActive;
        uniform vec2 uPatchCenter;
        uniform float uTime;
        uniform float uWaveStrength;

        varying vec3 vWorldPos;
        varying vec3 vGeoNormal;
        varying float vWaveCrest;
        varying float vSimFoam;

        float decode16(vec2 p) {
          float v = floor(p.x * 255.0 + 0.5) * 256.0 + floor(p.y * 255.0 + 0.5);
          return (v / 65534.0) * 2.0 - 1.0;
        }

        float sampleSimH(vec2 uv) {
          vec2 texel = uv * 128.0 - 0.5;
          vec2 i0 = floor(texel);
          vec2 f = fract(texel);
          float h00 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h10 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h01 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          float h11 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
        }

        float boxDist2D(vec2 p, vec2 bmin, vec2 bmax) {
          vec2 c = (bmin + bmax) * 0.5;
          vec2 ext = (bmax - bmin) * 0.5;
          vec2 d = abs(p - c) - ext;
          return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
        }

        float signedWaterDist(vec2 p) {
          if (p.x < -4120.0 || p.x > 9400.0 || p.y < -3100.0 || p.y > 4320.0) return 80.0;
          float dMetro = boxDist2D(p, vec2(-420.0, -340.0), vec2(320.0, 380.0));
          float dPalmOuter = boxDist2D(p, vec2(960.0, -380.0), vec2(1660.0, 360.0));
          float dLagoon = boxDist2D(p, vec2(1340.0, 60.0), vec2(1600.0, 290.0));
          float dPalm = max(dPalmOuter, -dLagoon);
          float dPine = boxDist2D(p, vec2(-420.0, -1440.0), vec2(460.0, -880.0));
          float dApexia = boxDist2D(p, vec2(-420.0, 640.0), vec2(1620.0, 1480.0));
          float dKuro = boxDist2D(p, vec2(-1160.0, -140.0), vec2(-540.0, 780.0));
          float dSolara = boxDist2D(p, vec2(1220.0, -1460.0), vec2(1880.0, -780.0));
          float dTunnelRidge = boxDist2D(p, vec2(-15.0, -882.0), vec2(15.0, -338.0));
          float dAero = boxDist2D(p, vec2(-1200.0, 2040.0), vec2(1620.0, 2880.0));
          float dRed = boxDist2D(p, vec2(2260.0, -1460.0), vec2(3380.0, 960.0));
          float dWest = boxDist2D(p, vec2(-2560.0, -640.0), vec2(-1680.0, 960.0));
          float dGlac = boxDist2D(p, vec2(-1160.0, -2920.0), vec2(1580.0, -2020.0));
          float dEmerald = boxDist2D(p, vec2(2260.0, 1580.0), vec2(4540.0, 3980.0));
          float dObsidian = boxDist2D(p, vec2(-3960.0, 1620.0), vec2(-1960.0, 4160.0));
          float dHKLantau = boxDist2D(p, vec2(5000.0, 400.0), vec2(6500.0, 2400.0));
          float dHKKowloon = boxDist2D(p, vec2(7180.0, -200.0), vec2(8960.0, 1420.0));
          float dHKIsland = boxDist2D(p, vec2(7180.0, 1860.0), vec2(9120.0, 3420.0));
          float dHKNT = boxDist2D(p, vec2(6940.0, -2240.0), vec2(9120.0, -620.0));
          float dA = min(min(dMetro, dPalm), min(dPine, dApexia));
          float dB = min(min(dKuro, dSolara), dTunnelRidge);
          float dC = min(min(dAero, dRed), min(dWest, dGlac));
          float dD = min(dEmerald, dObsidian);
          float dHK = min(min(dHKLantau, dHKKowloon), min(dHKIsland, dHKNT));
          return min(min(min(dA, dB), min(dC, dD)), dHK);
        }

        void addGerstner(vec2 p, vec2 dir, float freq, float amp, float speed, float steep,
                         inout vec3 disp, inout vec3 tangentX, inout vec3 tangentZ) {
          vec2 d = normalize(dir);
          float ph = dot(d, p) * freq + uTime * speed;
          float c = cos(ph);
          float s = sin(ph);
          float qa = steep * amp;

          disp.x += d.x * qa * c;
          disp.z += d.y * qa * c;
          disp.y += amp * s;

          float wa = freq * amp;
          tangentX += vec3(-d.x * d.x * steep * wa * s, d.x * wa * c, -d.x * d.y * steep * wa * s);
          tangentZ += vec3(-d.x * d.y * steep * wa * s, d.y * wa * c, -d.y * d.y * steep * wa * s);
        }

        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);

          vec2 relPatch = abs(wp.xz - uPatchCenter);
          float patchFade = 1.0 - smoothstep(150.0, 206.0, max(relPatch.x, relPatch.y));

          float landDist = signedWaterDist(wp.xz);
          float openWaterMask = smoothstep(0.0, 6.0, landDist);
          float shoreCalm = smoothstep(8.0, 54.0, landDist);

          float ampScale = uWaveStrength * patchFade * shoreCalm;
          vec3 disp = vec3(0.0);
          vec3 tX = vec3(1.0, 0.0, 0.0);
          vec3 tZ = vec3(0.0, 0.0, 1.0);

          // 6 non-collinear ocean swells with natural deep-water dispersion (zero geometric grid)
          if (ampScale > 0.002) {
            addGerstner(wp.xz, vec2( 0.89,  0.45), 0.056, 0.34 * ampScale,  1.18, 0.62, disp, tX, tZ);
            addGerstner(wp.xz, vec2( 0.42,  0.91), 0.089, 0.24 * ampScale,  1.48, 0.58, disp, tX, tZ);
            addGerstner(wp.xz, vec2(-0.74,  0.67), 0.138, 0.16 * ampScale,  1.86, 0.52, disp, tX, tZ);
            addGerstner(wp.xz, vec2( 0.28, -0.96), 0.215, 0.10 * ampScale, -2.30, 0.46, disp, tX, tZ);
            addGerstner(wp.xz, vec2(-0.95, -0.31), 0.320, 0.055 * ampScale, 2.82, 0.40, disp, tX, tZ);
            addGerstner(wp.xz, vec2(-0.18,  0.98), 0.465, 0.032 * ampScale, 3.45, 0.34, disp, tX, tZ);
          }

          float simFoam = 0.0;
          if (uSimActive > 0.5 && openWaterMask > 0.05) {
            vec2 simUv = (wp.xz - uSimOrigin) / uSimSize + 0.5;
            if (simUv.x > 0.04 && simUv.x < 0.96 && simUv.y > 0.04 && simUv.y < 0.96) {
              float simEdge = smoothstep(0.04, 0.14, simUv.x) * (1.0 - smoothstep(0.86, 0.96, simUv.x))
                            * smoothstep(0.04, 0.14, simUv.y) * (1.0 - smoothstep(0.86, 0.96, simUv.y));
              float sh = sampleSimH(simUv) * simEdge * openWaterMask;
              float epsUv = 1.0 / 128.0;
              float shX = sampleSimH(simUv + vec2(epsUv, 0.0)) * simEdge * openWaterMask;
              float shZ = sampleSimH(simUv + vec2(0.0, epsUv)) * simEdge * openWaterMask;
              disp.y += sh * 0.65;
              tX.y += (shX - sh) * 2.4;
              tZ.y += (shZ - sh) * 2.4;
              simFoam = clamp(abs(sh) * 1.6 + max(0.0, sh) * 0.95, 0.0, 0.85);
            }
          }

          disp.y = clamp(disp.y, -0.62, 0.56);
          wp.xyz += disp;
          vWorldPos = wp.xyz;
          vGeoNormal = normalize(cross(tZ, tX));
          vWaveCrest = disp.y / max(0.28, uWaveStrength * 0.72);
          vSimFoam = simFoam;

          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uReflMap;
        uniform sampler2D uNoiseTex;
        uniform sampler2D uWaveSimMap;
        uniform vec2 uSimOrigin;
        uniform float uSimSize;
        uniform float uSimActive;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform float uRTEnabled;
        uniform float uReflBoost;
        uniform float uWaveStrength;
        uniform float uRainIntensity;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform float uHeadlightsOn;
        uniform float uNitroActive;

        varying vec3 vWorldPos;
        varying vec3 vGeoNormal;
        varying float vWaveCrest;
        varying float vSimFoam;

        float decode16(vec2 p) {
          float v = floor(p.x * 255.0 + 0.5) * 256.0 + floor(p.y * 255.0 + 0.5);
          return (v / 65534.0) * 2.0 - 1.0;
        }

        float sampleSimH(vec2 uv) {
          vec2 texel = uv * 128.0 - 0.5;
          vec2 i0 = floor(texel);
          vec2 f = fract(texel);
          float h00 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h10 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h01 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          float h11 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
        }

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        // Multi-scale texture-backed organic ocean ripples (mipmapped anti-aliased chop, fast 2D fetches)
        vec3 organicWaveDetail(vec2 p, float t, float detailFade) {
          mat2 r1 = mat2( 0.84, -0.54, 0.54,  0.84);
          mat2 r2 = mat2(-0.42,  0.91, -0.91, -0.42);

          vec2 uv1 = r1 * (p * 0.011) + vec2(t * 0.028, t * 0.016);
          vec3 w1 = texture2D(uNoiseTex, uv1).rgb;
          float eps1 = 0.011;
          float h1X = texture2D(uNoiseTex, uv1 + vec2(eps1, 0.0)).r;
          float h1Z = texture2D(uNoiseTex, uv1 + vec2(0.0, eps1)).r;
          vec2 g1 = (vec2(h1X - w1.r, h1Z - w1.r) * r1) * 18.0;

          vec2 uv2 = r2 * (p * 0.025 + vec2(w1.r, w1.g) * 0.065) + vec2(-t * 0.042, t * 0.032);
          float h2 = texture2D(uNoiseTex, uv2).g;
          float eps2 = 0.014;
          float h2X = texture2D(uNoiseTex, uv2 + vec2(eps2, 0.0)).g;
          float h2Z = texture2D(uNoiseTex, uv2 + vec2(0.0, eps2)).g;
          vec2 g2 = (vec2(h2X - h2, h2Z - h2) * r2) * 16.0;

          float h = w1.r * 0.55 + h2 * 0.32;
          vec2 grad = g1 * 1.15 + g2 * 0.65;

          if (detailFade > 0.04) {
            vec2 uv3 = p * 0.062 + vec2(t * 0.068, -t * 0.052);
            float h3 = texture2D(uNoiseTex, uv3).b;
            float eps3 = 0.016;
            float h3X = texture2D(uNoiseTex, uv3 + vec2(eps3, 0.0)).b;
            float h3Z = texture2D(uNoiseTex, uv3 + vec2(0.0, eps3)).b;
            h += h3 * 0.13 * detailFade;
            grad += vec2(h3X - h3, h3Z - h3) * (10.0 * detailFade);
          }

          return vec3(h, grad);
        }

        vec2 waterRainSlope(vec2 pos, float t) {
          vec2 cell = floor(pos);
          vec2 local = fract(pos) - 0.5;
          float rnd = hash21(cell);
          float phase = fract(t * 1.45 + rnd * 6.2831);
          vec2 center = (vec2(hash21(cell + 4.3), hash21(cell + 19.1)) - 0.5) * 0.46;
          vec2 diff = local - center;
          float dist = length(diff);
          float delta = dist - phase * 0.44;
          float env = exp(-delta * delta * 34.0) * (1.0 - smoothstep(0.04, 0.46, dist)) * (1.0 - phase);
          return (diff / max(dist, 0.001)) * cos(delta * 32.0) * env;
        }

        vec3 sampleWaterRT(vec2 uv, float spread) {
          if (spread <= 0.0001) return texture2D(uReflMap, uv).rgb;
          vec3 c = texture2D(uReflMap, uv).rgb * 0.40;
          c += texture2D(uReflMap, clamp(uv + vec2(spread, spread * 0.4), vec2(0.002), vec2(0.998))).rgb * 0.15;
          c += texture2D(uReflMap, clamp(uv + vec2(-spread, spread * 0.4), vec2(0.002), vec2(0.998))).rgb * 0.15;
          c += texture2D(uReflMap, clamp(uv + vec2(spread * 0.4, -spread), vec2(0.002), vec2(0.998))).rgb * 0.15;
          c += texture2D(uReflMap, clamp(uv + vec2(-spread * 0.4, -spread), vec2(0.002), vec2(0.998))).rgb * 0.15;
          return c;
        }

        float boxDist2D(vec2 p, vec2 bmin, vec2 bmax) {
          vec2 c = (bmin + bmax) * 0.5;
          vec2 ext = (bmax - bmin) * 0.5;
          vec2 d = abs(p - c) - ext;
          return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
        }

        float signedWaterDist(vec2 p) {
          if (p.x < -4120.0 || p.x > 9400.0 || p.y < -3100.0 || p.y > 4320.0) return 80.0;
          float dMetro = boxDist2D(p, vec2(-420.0, -340.0), vec2(320.0, 380.0));
          float dPalmOuter = boxDist2D(p, vec2(960.0, -380.0), vec2(1660.0, 360.0));
          float dLagoon = boxDist2D(p, vec2(1340.0, 60.0), vec2(1600.0, 290.0));
          float dPalm = max(dPalmOuter, -dLagoon);
          float dPine = boxDist2D(p, vec2(-420.0, -1440.0), vec2(460.0, -880.0));
          float dApexia = boxDist2D(p, vec2(-420.0, 640.0), vec2(1620.0, 1480.0));
          float dKuro = boxDist2D(p, vec2(-1160.0, -140.0), vec2(-540.0, 780.0));
          float dSolara = boxDist2D(p, vec2(1220.0, -1460.0), vec2(1880.0, -780.0));
          float dTunnelRidge = boxDist2D(p, vec2(-15.0, -882.0), vec2(15.0, -338.0));
          float dAero = boxDist2D(p, vec2(-1200.0, 2040.0), vec2(1620.0, 2880.0));
          float dRed = boxDist2D(p, vec2(2260.0, -1460.0), vec2(3380.0, 960.0));
          float dWest = boxDist2D(p, vec2(-2560.0, -640.0), vec2(-1680.0, 960.0));
          float dGlac = boxDist2D(p, vec2(-1160.0, -2920.0), vec2(1580.0, -2020.0));
          float dEmerald = boxDist2D(p, vec2(2260.0, 1580.0), vec2(4540.0, 3980.0));
          float dObsidian = boxDist2D(p, vec2(-3960.0, 1620.0), vec2(-1960.0, 4160.0));
          float dHKLantau = boxDist2D(p, vec2(5000.0, 400.0), vec2(6500.0, 2400.0));
          float dHKKowloon = boxDist2D(p, vec2(7180.0, -200.0), vec2(8960.0, 1420.0));
          float dHKIsland = boxDist2D(p, vec2(7180.0, 1860.0), vec2(9120.0, 3420.0));
          float dHKNT = boxDist2D(p, vec2(6940.0, -2240.0), vec2(9120.0, -620.0));
          float dA = min(min(dMetro, dPalm), min(dPine, dApexia));
          float dB = min(min(dKuro, dSolara), dTunnelRidge);
          float dC = min(min(dAero, dRed), min(dWest, dGlac));
          float dD = min(dEmerald, dObsidian);
          float dHK = min(min(dHKLantau, dHKKowloon), min(dHKIsland, dHKNT));
          return min(min(min(dA, dB), min(dC, dD)), dHK);
        }

        void main() {
          float rawLandDist = signedWaterDist(vWorldPos.xz);
          if (rawLandDist < -0.95) discard;

          vec3 toCam = cameraPosition - vWorldPos;
          float camDist = length(toCam);
          vec3 V = toCam / max(camDist, 0.0001);
          vec3 L = normalize(uSunDir);

          float distAtten = 1.0 - smoothstep(28.0, 720.0, camDist);
          float microFade = 1.0 - smoothstep(18.0, 240.0, camDist);

          vec3 detail = organicWaveDetail(vWorldPos.xz, uTime, microFade);
          vec2 fineG = detail.yz * (0.48 + uWaveStrength * 0.56) * (0.24 + 0.76 * distAtten);

          vec2 simSlope = vec2(0.0);
          if (uSimActive > 0.5) {
            vec2 simUv = (vWorldPos.xz - uSimOrigin) / uSimSize + 0.5;
            if (simUv.x > 0.04 && simUv.x < 0.96 && simUv.y > 0.04 && simUv.y < 0.96) {
              float e = 1.0 / 128.0;
              float hL = sampleSimH(simUv - vec2(e, 0.0));
              float hR = sampleSimH(simUv + vec2(e, 0.0));
              float hD = sampleSimH(simUv - vec2(0.0, e));
              float hU = sampleSimH(simUv + vec2(0.0, e));
              simSlope = vec2(hL - hR, hD - hU) * 1.75;
            }
          }

          vec2 rainG = uRainIntensity > 0.05 && microFade > 0.05
            ? waterRainSlope(vWorldPos.xz * 0.55, uTime) * uRainIntensity * microFade * 0.34
            : vec2(0.0);

          float farWaveDamp = mix(0.24, 1.0, distAtten);
          vec3 baseGeoN = normalize(vec3(vGeoNormal.x * farWaveDamp, max(vGeoNormal.y, 0.42), vGeoNormal.z * farWaveDamp));
          vec3 N = normalize(baseGeoN + vec3((fineG.x + rainG.x + simSlope.x) * farWaveDamp, 0.0, (fineG.y + rainG.y + simSlope.y) * farWaveDamp));
          float edgeDist = max(0.0, rawLandDist);

          // Physically-based Beer-Lambert water color absorption (translucent shallows -> rich deep indigo)
          float depthEst = edgeDist * 0.11;
          vec3 absorption = exp(-depthEst * vec3(0.46, 0.14, 0.07));
          vec3 waterBase = mix(uDeepColor, uShallowColor, clamp(absorption.g * 0.85, 0.0, 1.0));

          // Animated refracted seabed Worley caustics in shallow coastal water
          if (edgeDist < 38.0 && microFade > 0.02) {
            float shallowMask = (1.0 - smoothstep(1.5, 38.0, edgeDist)) * microFade;
            vec2 caustXZ = vWorldPos.xz - (V.xz / max(V.y, 0.35)) * 0.75 + N.xz * 1.25;
            float cA = texture2D(uNoiseTex, caustXZ * 0.028 + vec2(uTime * 0.026, uTime * 0.016)).a;
            float cB = texture2D(uNoiseTex, caustXZ * 0.041 - vec2(uTime * 0.020, -uTime * 0.023)).a;
            float caustics = pow(max(cA * cB * 1.45, 0.0), 2.2);
            waterBase += mix(uShallowColor, vec3(0.22, 0.92, 0.88), 0.35) * caustics * shallowMask * 0.95;
          }

          // Sunlit emerald-turquoise subsurface scattering glowing through lifted wave crests
          float NdotL = max(dot(N, L), 0.0);
          float crestHeight = clamp(vWaveCrest * 0.65 + (detail.x - 0.5) * 0.55, -0.5, 1.0);
          float troughShade = clamp(0.74 + crestHeight * 0.28 + NdotL * 0.34, 0.54, 1.28);
          waterBase *= troughShade;

          float backScatter = pow(max(dot(V, -L + N * 0.35), 0.0), 3.2);
          float sss = smoothstep(-0.08, 0.78, crestHeight) * (0.24 + 0.76 * backScatter);
          waterBase += mix(uShallowColor, vec3(0.08, 0.78, 0.72), 0.55) * sss * (0.55 + 0.45 * max(uSunColor.r, 0.2));

          // Distance/strength-gated shore-break foam + laced open-ocean whitecaps
          float shoreFoam = 0.0;
          float whitecap = 0.0;
          if (edgeDist < 14.0 || (uWaveStrength > 0.40 && distAtten > 0.02)) {
            float foamCell = texture2D(uNoiseTex, vWorldPos.xz * 0.032 + N.xz * 0.08 + vec2(uTime * 0.018, -uTime * 0.014)).a;
            float foamFine = texture2D(uNoiseTex, vWorldPos.xz * 0.092 - vec2(uTime * 0.026, uTime * 0.018)).b;
            float foamLace = smoothstep(0.28, 0.72, foamCell * 0.62 + foamFine * 0.38);

            if (edgeDist < 14.0) {
              float breakerWave = pow(0.5 + 0.5 * sin(edgeDist * 1.15 - uTime * 2.4 + foamCell * 2.6), 2.0);
              float shoreEdge = 1.0 - smoothstep(0.1, 4.8, edgeDist);
              float breakerBand = (1.0 - smoothstep(0.8, 12.0, edgeDist)) * breakerWave * 0.55;
              shoreFoam = clamp((shoreEdge + breakerBand) * foamLace * 1.35, 0.0, 0.88);
            }

            if (uWaveStrength > 0.40 && distAtten > 0.02) {
              whitecap = smoothstep(0.36, 0.82, crestHeight * (0.72 + uWaveStrength * 0.35) + foamLace * 0.32)
                       * smoothstep(0.42, 1.25, uWaveStrength) * distAtten * foamLace * 0.62;
            }
          }
          vec3 toFrag = vWorldPos - uCarPos;
          float carDist = length(toFrag.xz);

          vec3 color;
          vec3 Rdir = reflect(-V, N);
          vec3 marineSkyLow = mix(uDeepColor * 1.85, uFogColor * 0.72, 0.55);
          vec3 marineSkyHigh = mix(uFogColor * 0.94, uFogColor * 0.98 + uSunColor * 0.16, 0.65);
          vec3 skyFallback = mix(marineSkyLow, marineSkyHigh, clamp(Rdir.y * 1.5 + 0.30, 0.0, 1.0));
          float NdotV = max(dot(N, V), 0.0);
          float fresnel = 0.04 + 0.84 * pow(1.0 - clamp(NdotV, 0.10, 1.0), 3.6);

          if (uRTEnabled > 0.5) {
            vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
            vec2 rawReflUv = vec2(screenUv.x, 1.0 - screenUv.y)
              + vec2(N.x * 0.048, N.z * 0.092) * (0.45 + uWaveStrength * 0.42) * (0.28 + 0.72 * distAtten);
            vec2 edgeUV = min(rawReflUv, 1.0 - rawReflUv);
            float edgeMask = smoothstep(0.0, 0.08, min(edgeUV.x, edgeUV.y));
            vec2 reflUv = clamp(rawReflUv, vec2(0.002), vec2(0.998));

            float reflBlur = distAtten < 0.08 ? 0.0 : (0.0016 + (1.0 - distAtten) * 0.0022 + uWaveStrength * 0.0009);
            vec3 rtSample = min(sampleWaterRT(reflUv, reflBlur), vec3(1.12));
            vec3 reflColor = mix(skyFallback, rtSample, edgeMask);

            float boost = clamp(uReflBoost, 0.0, 1.25);
            color = mix(waterBase, reflColor * 0.94, clamp(fresnel * (0.86 + 0.14 * boost), 0.12, 0.90));

            vec3 H = normalize(L + V);
            float NdotH = max(dot(N, H), 0.0);
            float glitterExp = mix(140.0, 520.0, microFade);
            float sunLane = pow(max(dot(Rdir, L), 0.0), 48.0) * 0.45;
            float rawGlitter = pow(NdotH, glitterExp) * (0.85 + 1.85 * microFade) + pow(NdotH, 68.0) * 0.34 + pow(NdotH, 16.0) * 0.08 + sunLane;
            color += uSunColor * (rawGlitter / (1.0 + rawGlitter * 0.58));

            if (uHeadlightsOn > 0.5 && carDist < 72.0 && abs(toFrag.y) < 12.0) {
              vec2 dir2 = normalize(toFrag.xz + vec2(0.0001));
              float cone = dot(dir2, normalize(uCarForward.xz));
              float beam = smoothstep(0.62, 0.95, cone) * (1.0 - smoothstep(2.0, 72.0, carDist));
              color += vec3(1.0, 0.94, 0.82) * beam * 0.7;
            }
            if (uNitroActive > 0.5 && carDist < 18.0 && abs(toFrag.y) < 8.0) {
              color += vec3(0.15, 0.8, 1.0) * (1.0 - smoothstep(1.0, 18.0, carDist)) * 0.75;
            }
          } else {
            vec3 H = normalize(L + V);
            float NdotH = max(dot(N, H), 0.0);
            vec3 litWater = waterBase * (0.76 + NdotL * 0.62);
            color = mix(litWater, skyFallback, fresnel * 0.68) + uSunColor * (pow(NdotH, 240.0) * 1.85 + pow(NdotH, 32.0) * 0.30);
          }

          float totalFoam = clamp(shoreFoam + whitecap + vSimFoam * 0.68, 0.0, 0.88);
          vec3 foamLit = vec3(0.88, 0.94, 0.99) * (0.42 + 0.58 * max(uSunColor.r, 0.35));
          color = mix(color, foamLit, totalFoam);

          float sunScatter = pow(max(dot(-V, L), 0.0), 4.0);
          vec3 aerialFog = mix(uFogColor, mix(uFogColor, uSunColor, 0.52), sunScatter * 0.45);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          float horizonEase = smoothstep(950.0, 3400.0, camDist);
          color = mix(color, aerialFog, clamp(max(fogFactor, horizonEase), 0.0, 1.0));

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
        }
      `,
    });
  }

  // =========================================================================
  // 6. WORLD BUILDER (6 TRENCH-CUT ISLANDS, GRASS, OCEAN & GROUND ROADS)
  // =========================================================================
  function buildWorld(scene, reflTarget, drawingBufferSize) {
    const {
      ISLANDS,
      EXTRA_BRIDGES,
      BRIDGE,
      SOUTH_WEST_BRIDGE,
      SOUTH_EAST_BRIDGE,
      WEST_APEXIA_BRIDGE,
      TUNNEL,
      VIADUCT,
      SKYWAY_EW,
      SKYWAY_NS,
      SKYWAY_SOLARA,
      ROAD_WIDTH,
      HIGHWAY_WIDTH,
    } = CONFIG;

    const skyUniforms = {
      uTopColor: { value: new THREE.Color(0x16224a) },
      uHorizonColor: { value: new THREE.Color(0xf47b47) },
      uBottomColor: { value: new THREE.Color(0x3b1d2e) },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.22, -0.5).normalize() },
      uSunColor: { value: new THREE.Color(0xffa85c) },
      uCloudTex: { value: getCloudNoiseTexture() },
      uTime: { value: 0.0 },
      uNightMix: { value: 0.18 },
      uCloudCover: { value: 0.3 },
      uCloudSteps: { value: 6.0 },
      uFlash: { value: 0.0 },
    };

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(3800, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: true,
        depthFunc: THREE.LessEqualDepth,
        fog: false,
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = clipPos.xyww;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uBottomColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform sampler2D uCloudTex;
          uniform float uTime;
          uniform float uNightMix;
          uniform float uCloudCover;
          uniform float uCloudSteps;
          uniform float uFlash;
          varying vec3 vDir;

          float hash21(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.5);
            return fract(p.x * p.y);
          }

          float ignNoise(vec2 xy) {
            return fract(52.9829189 * fract(dot(xy, vec2(0.06711056, 0.00583715))));
          }

          float hgPhase(float cosTheta, float g) {
            float g2 = g * g;
            return (1.0 - g2) / (4.0 * 3.14159 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.001), 1.5));
          }

          float sampleCloudDensity(vec3 pos, float hFrac) {
            vec2 wind = vec2(uTime * 18.0, uTime * 7.5);
            vec2 uv = (pos.xz + wind) * 0.00014;
            vec4 t0 = texture2D(uCloudTex, uv);
            float cov = clamp(t0.r + (uCloudCover - 0.48) * 1.15, 0.0, 1.0);

            float hGrad = smoothstep(0.0, 0.18, hFrac) * smoothstep(1.0, 0.34 + 0.36 * cov, hFrac);
            if (hGrad <= 0.005) return 0.0;

            float billow = mix(t0.g, t0.a, hFrac * 0.72);
            float thresh = mix(0.62, 0.24, cov);
            float d = smoothstep(thresh, thresh + 0.28, billow) * hGrad;

            if (d > 0.01) {
              float detail = texture2D(uCloudTex, uv * 2.65 - vec2(uTime * 0.0022, 0.0)).b;
              d = clamp(d - (1.0 - d) * detail * 0.34, 0.0, 1.0);
            }
            return d;
          }

          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 sDir = normalize(uSunDir);
            float sunDot = max(dot(d, sDir), 0.0);

            // 1) Atmospheric Rayleigh + Mie Sky Gradient
            float zenithMix = pow(clamp(max(h, 0.0), 0.0, 1.0), 0.44);
            vec3 col = h >= 0.0
              ? mix(uHorizonColor, uTopColor, zenithMix)
              : mix(uHorizonColor, uBottomColor, pow(clamp(-h, 0.0, 1.0), 0.52));

            float horizonBand = exp(-abs(h) * 5.8);
            float sunAz = pow(max(dot(normalize(vec2(d.x, d.z) + vec2(0.0001)), normalize(vec2(sDir.x, sDir.z) + vec2(0.0001))), 0.0), 2.5);
            float clearFactor = 1.0 - uCloudCover * 0.62;
            col += uSunColor * horizonBand * (0.14 + 0.44 * sunAz) * (1.0 - uNightMix * 0.86) * (0.42 + 0.58 * clearFactor);

            // 2) Luminous Multi-Ring Sun Corona + Limb-Darkened Solar Disc (or Moon)
            float mieGlow = pow(sunDot, 4.0) * 0.28 + pow(sunDot, 28.0) * 0.58 + pow(sunDot, 240.0) * 1.55;
            col += uSunColor * mieGlow * (0.35 + 0.65 * clearFactor) * (1.0 - uNightMix * 0.72);

            float discVis = smoothstep(-0.02, 0.035, h) * (1.0 - smoothstep(0.72, 0.96, uCloudCover));
            if (uNightMix < 0.75) {
              float sunDisc = smoothstep(0.9985, 0.99945, sunDot);
              float limb = mix(0.8, 1.55, smoothstep(0.9988, 0.99975, sunDot));
              col += mix(uSunColor, vec3(1.0, 0.98, 0.92), 0.62) * sunDisc * limb * 3.0 * discVis * (1.0 - uNightMix);
            } else {
              float moonDisc = smoothstep(0.9990, 0.9995, sunDot);
              col += vec3(0.88, 0.95, 1.0) * moonDisc * 1.55 * discVis;
            }

            // 3) Enriched Night Sky (Dual-Scale Stars + Subtle Milky Way Band)
            if (uNightMix > 0.08 && h > 0.04) {
              float starVis = smoothstep(0.04, 0.28, h) * uNightMix * (1.0 - uCloudCover * 0.88);
              vec2 starUv1 = floor(d.xz / (h + 0.32) * 178.0);
              float sVal1 = hash21(starUv1);
              if (sVal1 > 0.991) {
                float twinkle = 0.55 + 0.45 * sin(uTime * 3.2 + sVal1 * 95.0);
                col += vec3(0.86, 0.93, 1.0) * twinkle * starVis * 1.25;
              }
              vec2 starUv2 = floor(d.xz / (h + 0.28) * 320.0 + vec2(17.3, 41.9));
              float sVal2 = hash21(starUv2);
              if (sVal2 > 0.994) {
                col += vec3(0.75, 0.84, 1.0) * starVis * 0.55;
              }
              if (uNightMix > 0.25) {
                float galacticBand = exp(-pow((d.x * 0.55 + d.z * 0.45 - d.y * 0.35) * 3.6, 2.0));
                float milkyNoise = texture2D(uCloudTex, d.xz / (h + 0.55) * 0.35).r;
                float milkyMask = galacticBand * smoothstep(0.28, 0.85, milkyNoise) * starVis;
                col += vec3(0.09, 0.13, 0.24) * milkyMask;
              }
            }

            // 4) Texture-Backed Clouds — Analytical Path (OFF/LOW/MAX/RT Passes) vs Volumetric Shell (MEDIUM–ULTRA)
            if (h > 0.008) {
              float horizonFade = smoothstep(0.008, 0.12, h);

              // High-altitude cirrus streaks
              vec2 cirUv = (d.xz / (h + 0.14)) * vec2(0.09, 0.22) + vec2(uTime * 0.0012, uTime * 0.0005);
              float cirSample = texture2D(uCloudTex, cirUv).b * 0.65 + texture2D(uCloudTex, cirUv * 2.1 + 0.37).b * 0.35;
              float cir = smoothstep(0.54, 0.84, cirSample) * horizonFade * (1.0 - uCloudCover * 0.45) * 0.34;
              vec3 cirCol = mix(uHorizonColor * 1.1, uSunColor * 1.35, 0.45 + 0.4 * pow(sunDot, 3.0)) * (1.0 - uNightMix * 0.68);
              col = mix(col, cirCol, cir);

              vec3 sunLitCol = mix(vec3(1.0, 0.98, 0.95), uSunColor * 1.45, mix(0.28, 0.86, 1.0 - clamp(sDir.y * 1.9, 0.0, 1.0)));
              sunLitCol *= (1.0 - uNightMix * 0.78);
              vec3 ambBot = mix(uTopColor * 0.48 + uHorizonColor * 0.46, uTopColor * 0.38, uCloudCover);
              vec3 ambTop = mix(uHorizonColor * 0.55 + vec3(0.45, 0.52, 0.65) * (1.0 - uNightMix), uTopColor * 0.75, uCloudCover * 0.55);

              if (uCloudSteps < 5.5) {
                // Fast silky texture clouds for RT OFF / LOW / MAX / Reflection passes
                vec2 wind = vec2(uTime * 0.0024, uTime * 0.0010);
                vec2 cUv = (d.xz / (h + 0.14)) * 0.16 + wind;
                vec3 cSample = texture2D(uCloudTex, cUv).rgb;
                float warp = (cSample.r - 0.5) * 0.06;
                float c1 = texture2D(uCloudTex, cUv + vec2(warp, -warp * 0.6)).g * 0.72 + cSample.b * 0.28;
                float thresh = mix(0.62, 0.26, uCloudCover);
                float dens = smoothstep(thresh, thresh + 0.28, c1);
                if (dens > 0.005) {
                  vec2 sStep = normalize(sDir.xz + vec2(0.0001)) * 0.032;
                  float sDens = smoothstep(thresh - 0.04, thresh + 0.30, texture2D(uCloudTex, cUv + vec2(warp, -warp * 0.6) + sStep).g);
                  float lit = exp(-sDens * mix(1.2, 2.1, uCloudCover));
                  float rim = clamp(hgPhase(sunDot, 0.68) * 0.95, 0.0, 1.9) * (1.0 - dens * 0.45);
                  vec3 cCol = mix(ambBot, sunLitCol, clamp(lit * 0.84 + 0.16, 0.0, 1.0)) + uSunColor * rim * 0.45 * (1.0 - uNightMix * 0.8);
                  cCol += vec3(0.75, 0.88, 1.0) * uFlash * 0.9;
                  cCol = mix(uHorizonColor, cCol, smoothstep(0.008, 0.22, h));
                  col = mix(col, cCol, clamp(dens * horizonFade * 0.94, 0.0, 0.95));
                }
              } else {
                // Fast Texture-Backed 3D Volumetric Cloud Raymarch (6–14 steps)
                const float R_EARTH = 62000.0;
                const float H_BOT = 1220.0;
                const float H_TOP = 2720.0;
                float rY = R_EARTH * h;
                float tStart = sqrt(rY * rY + 2.0 * R_EARTH * H_BOT + H_BOT * H_BOT) - rY;
                float tEnd = sqrt(rY * rY + 2.0 * R_EARTH * H_TOP + H_TOP * H_TOP) - rY;

                float steps = clamp(uCloudSteps, 6.0, 14.0);
                float stepLen = (tEnd - tStart) / steps;
                float jitter = 0.5 + (ignNoise(gl_FragCoord.xy) - 0.5) * 0.34;

                float phase = mix(hgPhase(sunDot, 0.74), hgPhase(sunDot, -0.24), 0.25);
                float silverPhase = clamp(phase * 1.32, 0.08, 2.8);

                float transmittance = 1.0;
                vec3 accumLight = vec3(0.0);

                for (int i = 0; i < 14; i++) {
                  if (float(i) >= steps || transmittance < 0.02) break;
                  float frac = (float(i) + jitter) / steps;
                  float dist = tStart + frac * (tEnd - tStart);
                  vec3 p = d * dist;
                  p.y = H_BOT + frac * (H_TOP - H_BOT);

                  float dens = sampleCloudDensity(p, frac);
                  if (dens > 0.006) {
                    float s1 = sampleCloudDensity(p + sDir * 240.0, clamp(frac + 0.18, 0.0, 1.0));
                    float s2 = sampleCloudDensity(p + sDir * 620.0, clamp(frac + 0.44, 0.0, 1.0));
                    float lightDepth = (s1 * 0.68 + s2 * 0.92) * mix(1.35, 2.15, uCloudCover);

                    float beer = exp(-lightDepth * 1.72);
                    float powder = 1.0 - exp(-dens * 3.2);
                    float direct = mix(beer, max(beer, exp(-lightDepth * 0.46) * 0.64), 0.38) * (0.45 + 0.55 * powder);

                    vec3 warmBounce = uHorizonColor * (1.0 - frac) * 0.22 * (1.0 - uNightMix);
                    vec3 amb = mix(ambBot, ambTop, frac) * (0.72 + 0.28 * (1.0 - dens)) + warmBounce;
                    vec3 sunTerm = sunLitCol * direct * (0.58 + silverPhase * 0.78);
                    vec3 stepCol = amb + sunTerm + vec3(0.75, 0.88, 1.0) * uFlash * 0.9;

                    float sigma = dens * mix(1.6, 2.4, uCloudCover) * (stepLen / 1100.0);
                    float stepTrans = exp(-sigma);
                    accumLight += transmittance * stepCol * (1.0 - stepTrans);
                    transmittance *= stepTrans;
                  }
                }

                float cloudAlpha = (1.0 - transmittance) * horizonFade;
                vec3 finalCloud = accumLight / max(1.0 - transmittance, 0.0001);
                float aerialMix = smoothstep(0.008, 0.22, h);
                finalCloud = mix(mix(uHorizonColor, uSunColor * 1.15, sunAz * 0.38 * (1.0 - uNightMix)), finalCloud, aerialMix);
                col = mix(col, finalCloud, clamp(cloudAlpha, 0.0, 0.97));
              }
            }

            col += vec3(0.75, 0.88, 1.0) * uFlash * 0.7;
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
          }
        `,
      })
    );
    skyDome.frustumCulled = false;
    skyDome.renderOrder = 10;
    scene.add(skyDome);
        

    const colliders = [];
    const minimapBuildings = [];
    const _bldgHash = new Map();
    const _BLDG_CELL = 80;

    function registerBuildingFootprint(c) {
      minimapBuildings.push(c);
      const minX = c.minX !== undefined ? c.minX : c.x - (c.w || 0) * 0.5;
      const maxX = c.maxX !== undefined ? c.maxX : minX + (c.w || 0);
      const minZ = c.minZ !== undefined ? c.minZ : c.z - (c.d || 0) * 0.5;
      const maxZ = c.maxZ !== undefined ? c.maxZ : minZ + (c.d || 0);
      const gx0 = Math.floor(minX / _BLDG_CELL);
      const gx1 = Math.floor(maxX / _BLDG_CELL);
      const gz0 = Math.floor(minZ / _BLDG_CELL);
      const gz1 = Math.floor(maxZ / _BLDG_CELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const key = gx * 73856093 ^ gz * 19349663;
          let arr = _bldgHash.get(key);
          if (!arr) { arr = []; _bldgHash.set(key, arr); }
          arr.push(c);
        }
      }
    }

    function overlapsExistingBuilding(cx, cz, hw, hd, gap = 2.0) {
      const minX = cx - hw - gap, maxX = cx + hw + gap;
      const minZ = cz - hd - gap, maxZ = cz + hd + gap;
      const gx0 = Math.floor(minX / _BLDG_CELL);
      const gx1 = Math.floor(maxX / _BLDG_CELL);
      const gz0 = Math.floor(minZ / _BLDG_CELL);
      const gz1 = Math.floor(maxZ / _BLDG_CELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const arr = _bldgHash.get(gx * 73856093 ^ gz * 19349663);
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const b = arr[i];
            const bMinX = b.minX !== undefined ? b.minX : b.x - (b.w || 0) * 0.5;
            const bMaxX = b.maxX !== undefined ? b.maxX : bMinX + (b.w || 0);
            const bMinZ = b.minZ !== undefined ? b.minZ : b.z - (b.d || 0) * 0.5;
            const bMaxZ = b.maxZ !== undefined ? b.maxZ : bMinZ + (b.d || 0);
            if (maxX > bMinX && minX < bMaxX && maxZ > bMinZ && minZ < bMaxZ) return true;
          }
        }
      }
      return false;
    }

    function addAABB(minX, maxX, minZ, maxZ, minY = -2, maxY = 200, isBuilding = false) {
      const c = {
        type: "aabb",
        minX,
        maxX,
        minZ,
        maxZ,
        minY,
        maxY,
        isBuilding,
        x: (minX + maxX) * 0.5,
        z: (minZ + maxZ) * 0.5,
        w: maxX - minX,
        d: maxZ - minZ,
      };
      colliders.push(c);
      if (isBuilding) registerBuildingFootprint(c);
    }

    function addCircleCollider(x, z, r, minY = -2, maxY = 200, isBuilding = false) {
      const c = {
        type: "circle",
        x,
        z,
        r,
        minX: x - r,
        maxX: x + r,
        minZ: z - r,
        maxZ: z + r,
        minY,
        maxY,
        isBuilding,
        w: r * 2,
        d: r * 2,
      };
      colliders.push(c);
      if (isBuilding) registerBuildingFootprint(c);
    }

    function addOBB(cx, cz, hx, hz, angleY, minY = -2, maxY = 200) {
      const cosA = Math.cos(angleY);
      const sinA = Math.sin(angleY);
      const boundX = Math.abs(hx * cosA) + Math.abs(hz * sinA);
      const boundZ = Math.abs(hx * sinA) + Math.abs(hz * cosA);
      colliders.push({
        type: "obb",
        cx,
        cz,
        hx,
        hz,
        cosA,
        sinA,
        minX: cx - boundX,
        maxX: cx + boundX,
        minZ: cz - boundZ,
        maxZ: cz + boundZ,
        minY,
        maxY,
      });
    }

    const groundGroup = new THREE.Group();
    const roadGroup = new THREE.Group();
    const roadShadowGroup = new THREE.Group();
    const bridgeUndersideGroup = new THREE.Group();
    scene.add(groundGroup);
    scene.add(roadGroup);
    scene.add(roadShadowGroup);
    scene.add(bridgeUndersideGroup);

    const seawallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
    const roadShadowMat = new THREE.ShadowMaterial({ opacity: 0.36 });

    const islandMaterials = {
      metro: createRealisticGrassMaterial(0x2a5724, 0x437631, 0x3b3d26),
      palm: createRealisticGrassMaterial(0x3a6a2e, 0x628c3b, 0x6c6541),
      pinecrest: createRealisticGrassMaterial(0x1f4725, 0x346234, 0x363628),
      apexia: createRealisticGrassMaterial(0x265429, 0x3f7537, 0x363c29),
      kuroshio: createRealisticGrassMaterial(0x204d2c, 0x326a3b, 0x2c3630),
      solara: createRealisticGrassMaterial(0x47682e, 0x738e3d, 0x705d3c),
      aeroport: createRealisticGrassMaterial(0x2c522d, 0x436a38, 0x3a3e30),
      redrock: createRealisticGrassMaterial(0x9a5330, 0xc27a48, 0x6e3b22),
      portwest: createRealisticGrassMaterial(0x284b31, 0x3d6041, 0x3a403d),
      glacier: createRealisticGrassMaterial(0xb4cae0, 0xdcebf7, 0x64748b),
      emerald: createRealisticGrassMaterial(0x2d6b38, 0x5d8d45, 0x8c7a52),
      obsidian: createRealisticGrassMaterial(0x2d2b30, 0x454147, 0x5c3a28),
      hk_lantau: createRealisticGrassMaterial(0x2a6134, 0x4b8744, 0x625a3c),
      hk_kowloon: createRealisticGrassMaterial(0x5c636b, 0x6a727a, 0x4d535c, true),
      hk_island: createRealisticGrassMaterial(0x3a5a44, 0x4b6b52, 0x4c5560),
      hk_nt: createRealisticGrassMaterial(0x245d2c, 0x45843c, 0x505638),
    };
    const allGrassMats = Object.values(islandMaterials);

    function addSeawallBox(x, z, w, d, h = 3.4) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), seawallMat);
      m.position.set(x, -h / 2 - 0.02, z);
      m.receiveShadow = true;
      groundGroup.add(m);
    }

    ISLANDS.forEach((isl) => {
      const shape = new THREE.Shape();
      shape.moveTo(isl.minX, -isl.maxZ);
      shape.lineTo(isl.maxX, -isl.maxZ);
      shape.lineTo(isl.maxX, -isl.minZ);
      shape.lineTo(isl.minX, -isl.minZ);
      shape.closePath();

      if (isl.hole) {
        const hole = new THREE.Path();
        hole.moveTo(isl.hole.minX, -isl.hole.maxZ);
        hole.lineTo(isl.hole.minX, -isl.hole.minZ);
        hole.lineTo(isl.hole.maxX, -isl.hole.minZ);
        hole.lineTo(isl.hole.maxX, -isl.hole.maxZ);
        hole.closePath();
        shape.holes.push(hole);

        const lw = isl.hole.maxX - isl.hole.minX;
        const ld = isl.hole.maxZ - isl.hole.minZ;
        const lcx = (isl.hole.minX + isl.hole.maxX) * 0.5;
        const lcz = (isl.hole.minZ + isl.hole.maxZ) * 0.5;
        addSeawallBox(lcx, isl.hole.minZ, lw + 2, 2.2);
        addSeawallBox(lcx, isl.hole.maxZ, lw + 2, 2.2);
        addSeawallBox(isl.hole.minX, lcz, 2.2, ld + 2);
        addSeawallBox(isl.hole.maxX, lcz, 2.2, ld + 2);
      }

      const trenchHoles = window.HorizonRoads && window.HorizonRoads.ISLAND_TRENCH_HOLES[isl.id];
      if (trenchHoles) {
        trenchHoles.forEach((th) => {
          const hole = new THREE.Path();
          hole.moveTo(th.minX, -th.maxZ);
          hole.lineTo(th.minX, -th.minZ);
          hole.lineTo(th.maxX, -th.minZ);
          hole.lineTo(th.maxX, -th.maxZ);
          hole.closePath();
          shape.holes.push(hole);
        });
      }

      const islandGeo = new THREE.ShapeGeometry(shape);
      const mesh = new THREE.Mesh(islandGeo, islandMaterials[isl.id]);
      mesh.rotation.x = -Math.PI / 2;
      groundGroup.add(mesh);

      const grassShadow = new THREE.Mesh(islandGeo, roadShadowMat);
      grassShadow.rotation.x = -Math.PI / 2;
      grassShadow.position.y = 0.012;
      grassShadow.receiveShadow = true;
      roadShadowGroup.add(grassShadow);

      const iw = isl.maxX - isl.minX;
      const id = isl.maxZ - isl.minZ;
      const icx = (isl.minX + isl.maxX) * 0.5;
      const icz = (isl.minZ + isl.maxZ) * 0.5;
      const addSeawallXWithGap = (zEdge, gapMinX, gapMaxX) => {
        const w1 = gapMinX - (isl.minX - 1.2);
        const w2 = (isl.maxX + 1.2) - gapMaxX;
        if (w1 > 0.5) addSeawallBox((isl.minX - 1.2 + gapMinX) * 0.5, zEdge, w1, 2.6);
        if (w2 > 0.5) addSeawallBox((gapMaxX + isl.maxX + 1.2) * 0.5, zEdge, w2, 2.6);
      };
      if (isl.id === "palm") addSeawallXWithGap(isl.minZ, 1518, 1542);
      else addSeawallBox(icx, isl.minZ, iw + 2.4, 2.6);
      if (isl.id === "solara") addSeawallXWithGap(isl.maxZ, 1518, 1542);
      else addSeawallBox(icx, isl.maxZ, iw + 2.4, 2.6);
      addSeawallBox(isl.minX, icz, 2.6, id + 2.4);
      addSeawallBox(isl.maxX, icz, 2.6, id + 2.4);
    });

    const beachStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(660, 56),
      new THREE.MeshStandardMaterial({ color: 0xd6b57c, roughness: 0.96 })
    );
    beachStrip.rotation.x = -Math.PI / 2;
    beachStrip.position.set(1310, 0.018, 328);
    beachStrip.receiveShadow = true;
    groundGroup.add(beachStrip);

    // 2-Tier 3D Gerstner Ocean Surface (104x104 optimized near patch)
    const waterMat = createWaterMaterial(reflTarget.texture, drawingBufferSize);
    const waterGroup = new THREE.Group();
    const WATER_NEAR_SIZE = 420;
    const WATER_NEAR_SEGS = 64;
    const WATER_GRID_STEP = WATER_NEAR_SIZE / WATER_NEAR_SEGS;

    const waterNearGeo = new THREE.PlaneGeometry(WATER_NEAR_SIZE, WATER_NEAR_SIZE, WATER_NEAR_SEGS, WATER_NEAR_SEGS);
    waterNearGeo.rotateX(-Math.PI / 2);
    const waterNearMesh = new THREE.Mesh(waterNearGeo, waterMat);
    waterNearMesh.position.set(0, -0.82, 0);
    waterNearMesh.frustumCulled = false;
    waterGroup.add(waterNearMesh);

    const farOuter = 19500;
    const farHole = WATER_NEAR_SIZE * 0.5 - 0.5;
    const farShape = new THREE.Shape();
    farShape.moveTo(-farOuter, -farOuter);
    farShape.lineTo(farOuter, -farOuter);
    farShape.lineTo(farOuter, farOuter);
    farShape.lineTo(-farOuter, farOuter);
    farShape.closePath();

    const farCutout = new THREE.Path();
    farCutout.moveTo(-farHole, -farHole);
    farCutout.lineTo(-farHole, farHole);
    farCutout.lineTo(farHole, farHole);
    farCutout.lineTo(farHole, -farHole);
    farCutout.closePath();
    farShape.holes.push(farCutout);

    const waterFarGeo = new THREE.ShapeGeometry(farShape);
    waterFarGeo.rotateX(-Math.PI / 2);
    const waterFarMesh = new THREE.Mesh(waterFarGeo, waterMat);
    waterFarMesh.position.set(0, -0.82, 0);
    waterFarMesh.frustumCulled = false;
    waterGroup.add(waterFarMesh);
    scene.add(waterGroup);

    function syncOceanPatch(camX, camZ) {
      const snapX = Math.round(camX / WATER_GRID_STEP) * WATER_GRID_STEP;
      const snapZ = Math.round(camZ / WATER_GRID_STEP) * WATER_GRID_STEP;
      waterNearMesh.position.set(snapX, -0.82, snapZ);
      waterFarMesh.position.set(snapX, -0.82, snapZ);
      waterMat.uniforms.uPatchCenter.value.set(snapX, snapZ);
    }

    function createRampRoadTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 1024;
      const ctx = c.getContext("2d");
      paintSmoothAsphaltBase(ctx, 512, 1024, "#303743");
      paintSoftWearBand(ctx, 160, 70, 1024, 0.18);
      paintSoftWearBand(ctx, 352, 70, 1024, 0.18);
      ctx.fillStyle = "rgba(241, 245, 249, 0.94)";
      ctx.fillRect(28, 0, 11, 1024);
      ctx.fillRect(473, 0, 11, 1024);
      ctx.fillStyle = "rgba(226, 232, 240, 0.88)";
      for (let y = 52; y < 1024; y += 256) {
        ctx.fillRect(251, y, 10, 136);
      }
      return configureSmoothTexture(new THREE.CanvasTexture(c));
    }

    const roadTexCity = createRoadTexture();
    const roadTexHighway = createHighwayTexture(false);
    const roadTexBridge = createHighwayTexture(true);
    const roadTexRamp = createRampRoadTexture();
    const roadTexCircuit = createCircuitTexture();
    const roadTexCobble = createCobbleTexture();
    const roadTexDirt = createDirtRoadTexture();
    const roadTexSnow = createSnowRoadTexture();
    const roadTexConcrete = createConcreteHighwayTexture();
    const roadTexBoardwalk = createBoardwalkTexture();
    const roadTexHK = createHKRoadTexture();

    const roadMatCity = createRealisticRoadMaterial(roadTexCity, reflTarget.texture, drawingBufferSize, false);
    const roadMatHighway = createRealisticRoadMaterial(roadTexHighway, reflTarget.texture, drawingBufferSize, false);
    const roadMatBridge = createRealisticRoadMaterial(roadTexBridge, reflTarget.texture, drawingBufferSize, false);
    const roadMatRamp = createRealisticRoadMaterial(roadTexRamp, reflTarget.texture, drawingBufferSize, false);
    const roadMatCircuit = createRealisticRoadMaterial(roadTexCircuit, reflTarget.texture, drawingBufferSize, false);
    const roadMatCobble = createRealisticRoadMaterial(roadTexCobble, reflTarget.texture, drawingBufferSize, false);
    const roadMatDirt = createRealisticRoadMaterial(roadTexDirt, reflTarget.texture, drawingBufferSize, false);
    const roadMatSnow = createRealisticRoadMaterial(roadTexSnow, reflTarget.texture, drawingBufferSize, false);
    const roadMatConcrete = createRealisticRoadMaterial(roadTexConcrete, reflTarget.texture, drawingBufferSize, false);
    const roadMatBoardwalk = createRealisticRoadMaterial(roadTexBoardwalk, reflTarget.texture, drawingBufferSize, false);
    const roadMatHK = createRealisticRoadMaterial(roadTexHK, reflTarget.texture, drawingBufferSize, false);
    const roadMatInter = createRealisticRoadMaterial(roadTexCity, reflTarget.texture, drawingBufferSize, true);
    roadMatInter.polygonOffset = true;
    roadMatInter.polygonOffsetFactor = -2;
    roadMatInter.polygonOffsetUnits = -4;

    const flatRoadRects = [];
    const flatRoadMeshes = [];
    const intersectionsList = [];
    const sidewalkRects = [];
    const roadSegments = [];
    const dummy = new THREE.Object3D();

    function getFlatRoadAt(x, z) {
      for (let i = 0; i < flatRoadRects.length; i++) {
        const r = flatRoadRects[i];
        if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r;
      }
      return null;
    }

    function isOnFlatRoad(x, z) {
      return getFlatRoadAt(x, z) !== null;
    }

    function addFlatRoad(axis, coord, minP, maxP, width = ROAD_WIDTH, y = 0.035, isHighway = false, roadType = null) {
      const len = maxP - minP;
      const mid = (minP + maxP) * 0.5;
      const rKind = roadType || (isHighway ? "highway" : "city");
      const tileLen = rKind === "highway" || rKind === "concrete" ? 24.0 : rKind === "cobble" || rKind === "boardwalk" ? 12.0 : 16.0;
      const segW = len >= 30 ? 6 : 1;
      const segL = len >= 30 ? Math.max(2, Math.min(44, Math.round(len / 13))) : 1;
      const geo = new THREE.PlaneGeometry(width, len, segW, segL);
      const uvAttr = geo.attributes.uv;
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setY(i, uvAttr.getY(i) * (len / tileLen));
      }
      uvAttr.needsUpdate = true;

      const mat =
        rKind === "cobble" ? roadMatCobble
          : rKind === "dirt" ? roadMatDirt
          : rKind === "snow" ? roadMatSnow
          : rKind === "concrete" ? roadMatConcrete
          : rKind === "boardwalk" ? roadMatBoardwalk
          : rKind === "hk" ? roadMatHK
          : rKind === "highway" ? roadMatHighway
          : roadMatCity;
      const surfTag =
        rKind === "cobble" ? "COBBLE"
          : rKind === "dirt" ? "DIRT"
          : rKind === "snow" ? "SNOW"
          : rKind === "concrete" ? "CONCRETE"
          : rKind === "boardwalk" ? "BOARDWALK"
          : "ROAD";
      const mesh = new THREE.Mesh(geo, mat);
      const shadow = new THREE.Mesh(geo, roadShadowMat);
      mesh.rotation.x = -Math.PI / 2;
      shadow.rotation.x = -Math.PI / 2;

      if (axis === "z") {
        mesh.position.set(coord, y, mid);
        shadow.position.set(coord, Math.max(0.064, y + 0.026), mid);
        flatRoadRects.push({ minX: coord - width * 0.5, maxX: coord + width * 0.5, minZ: minP, maxZ: maxP, surfaceType: surfTag });
        roadSegments.push({ x1: coord, z1: minP, x2: coord, z2: maxP, w: width, kind: rKind });
      } else {
        mesh.rotation.z = Math.PI / 2;
        shadow.rotation.z = Math.PI / 2;
        mesh.position.set(mid, y + 0.008, coord);
        shadow.position.set(mid, Math.max(0.066, y + 0.030), coord);
        flatRoadRects.push({ minX: minP, maxX: maxP, minZ: coord - width * 0.5, maxZ: coord + width * 0.5, surfaceType: surfTag });
        roadSegments.push({ x1: minP, z1: coord, x2: maxP, z2: coord, w: width, kind: rKind });
      }
      if (segW > 1) {
        flatRoadMeshes.push({ geo, axis, coord, minP, maxP, mid, width });
      }
      shadow.receiveShadow = true;
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      shadow.updateMatrix();
      shadow.matrixAutoUpdate = false;
      roadGroup.add(mesh);
      roadShadowGroup.add(shadow);
    }

    function addIntersection(x, z, size = HIGHWAY_WIDTH + 0.6) {
      let wX = 0;
      let wZ = 0;
      for (let i = 0; i < flatRoadRects.length; i++) {
        const r = flatRoadRects[i];
        if (x >= r.minX - 2 && x <= r.maxX + 2 && z >= r.minZ - 2 && z <= r.maxZ + 2) {
          const rw = r.maxX - r.minX;
          const rd = r.maxZ - r.minZ;
          if (rd > rw) wX = Math.max(wX, rw);
          else wZ = Math.max(wZ, rd);
        }
      }
      const patchW = wX > 0 ? wX + 0.4 : size;
      const patchD = wZ > 0 ? wZ + 0.4 : size;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(patchW, patchD), roadMatInter);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.054, z);
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      roadGroup.add(mesh);
      intersectionsList.push({ x, z, patchW, patchD });
    }

    // 1) Metro Bay City Streets + Skyway Ramp Connectors
    addFlatRoad("z", 0, -340, 380, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 0, -260, 320, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -260, -240, 260, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 220, -240, 260, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", -240, -260, 220, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 260, -260, 220, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", -130, -240, 120, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 120, -260, 220, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 60, 195, 226, 18.4, 0.034, true);
    addFlatRoad("z", -72, -244, -220, 18.4, 0.034, true);

    [
      [0, 0, HIGHWAY_WIDTH + 0.8], [0, -240, HIGHWAY_WIDTH + 0.6], [0, 120, HIGHWAY_WIDTH + 0.6], [0, 260, HIGHWAY_WIDTH + 0.6],
      [-260, -240, ROAD_WIDTH + 0.8], [-260, 0, HIGHWAY_WIDTH + 0.6], [-260, 120, ROAD_WIDTH + 0.8], [-260, 260, ROAD_WIDTH + 0.8],
      [220, -240, ROAD_WIDTH + 0.8], [220, 0, HIGHWAY_WIDTH + 0.6], [220, 60, 19.2], [220, 120, ROAD_WIDTH + 0.8], [220, 260, ROAD_WIDTH + 0.8],
      [-130, -240, ROAD_WIDTH + 0.8], [-130, 0, HIGHWAY_WIDTH + 0.6], [-130, 120, ROAD_WIDTH + 0.8], [-72, -240, 19.2],
      [165, -240, 19.2], [165, 260, 19.2],
    ].forEach(([ix, iz, sz]) => addIntersection(ix, iz, sz));

    // 2) Palm Island Marina Streets (split at Palm Roundabout center 1080, -140)
    addFlatRoad("x", 0, 960, 1540, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 1080, -280, -172, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 1080, -108, 260, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 1280, -380, 360, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 1540, -280, 0, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", -280, 1080, 1540, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 260, 1080, 1280, ROAD_WIDTH, 0.032, false);

    [
      [1080, 0, HIGHWAY_WIDTH + 0.6], [1080, -280, ROAD_WIDTH + 0.8], [1080, 260, ROAD_WIDTH + 0.8],
      [1280, 0, HIGHWAY_WIDTH + 0.8], [1280, -280, HIGHWAY_WIDTH + 0.6], [1280, 260, HIGHWAY_WIDTH + 0.6],
      [1280, 330, HIGHWAY_WIDTH + 0.6],
      [1540, 0, HIGHWAY_WIDTH + 0.6], [1540, -280, ROAD_WIDTH + 0.8], [1190, -280, ROAD_WIDTH + 0.6],
    ].forEach(([ix, iz, sz]) => addIntersection(ix, iz, sz));

    // 3) Pinecrest Alpine Streets
    addFlatRoad("z", 0, -1340, -880, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -1020, -300, 340, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", -1140, 0, 460, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -1340, -300, 340, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", -300, -1340, -1020, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 340, -1340, -1020, ROAD_WIDTH, 0.032, false);

    [
      [0, -1020, HIGHWAY_WIDTH + 0.6], [0, -1140, HIGHWAY_WIDTH + 0.8], [0, -1340, HIGHWAY_WIDTH + 0.6],
      [-300, -1020, ROAD_WIDTH + 0.8], [-300, -1340, ROAD_WIDTH + 0.8],
      [340, -1020, ROAD_WIDTH + 0.8], [340, -1140, HIGHWAY_WIDTH + 0.6], [340, -1340, ROAD_WIDTH + 0.8],
    ].forEach(([ix, iz, sz]) => addIntersection(ix, iz, sz));

    // 4) Apexia Metropolis Skyscraper District Streets + Skyway & Circuit Connectors
    addFlatRoad("z", 0, 640, 1400, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 720, -420, 340, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 950, -320, 452, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 1200, -320, 340, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 1400, -320, 340, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", -320, 720, 1400, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", -160, 720, 1400, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 180, 720, 1400, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 340, 720, 1400, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 1280, 640, 685, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -72, 1180, 1204, 18.4, 0.034, true);

    [
      [0, 720, HIGHWAY_WIDTH + 0.6], [0, 950, HIGHWAY_WIDTH + 0.8], [0, 1200, HIGHWAY_WIDTH + 0.6], [0, 1400, HIGHWAY_WIDTH + 0.6],
      [-320, 720, HIGHWAY_WIDTH + 0.6], [-320, 950, HIGHWAY_WIDTH + 0.6], [-320, 1200, ROAD_WIDTH + 0.8], [-320, 1400, ROAD_WIDTH + 0.8],
      [-160, 720, HIGHWAY_WIDTH + 0.6], [-160, 950, HIGHWAY_WIDTH + 0.6], [-160, 1200, ROAD_WIDTH + 0.8], [-160, 1400, ROAD_WIDTH + 0.8],
      [180, 720, HIGHWAY_WIDTH + 0.6], [180, 950, HIGHWAY_WIDTH + 0.6], [180, 1200, ROAD_WIDTH + 0.8], [180, 1400, ROAD_WIDTH + 0.8],
      [340, 720, HIGHWAY_WIDTH + 0.6], [340, 950, HIGHWAY_WIDTH + 0.6], [340, 1200, ROAD_WIDTH + 0.8], [340, 1400, ROAD_WIDTH + 0.8],
      [-72, 1200, 19.2], [260, 950, HIGHWAY_WIDTH + 0.6],
    ].forEach(([ix, iz, sz]) => addIntersection(ix, iz, sz));

    // 5) Kuroshio Neon District Streets
    addFlatRoad("x", -60, -1080, -620, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 60, -1080, -955, 18.4, 0.034, true);
    addFlatRoad("x", 280, -1080, -620, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 520, -1080, -620, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", 720, -1080, -540, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -1080, -60, 720, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", -860, -60, 720, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -620, -60, 720, ROAD_WIDTH, 0.032, false);

    [
      [-1080, -60, ROAD_WIDTH + 0.8], [-1080, 60, 19.2], [-1080, 280, HIGHWAY_WIDTH + 0.6], [-1080, 520, ROAD_WIDTH + 0.8], [-1080, 720, HIGHWAY_WIDTH + 0.6],
      [-860, -60, HIGHWAY_WIDTH + 0.6], [-860, 280, HIGHWAY_WIDTH + 0.8], [-860, 520, HIGHWAY_WIDTH + 0.6], [-860, 720, HIGHWAY_WIDTH + 0.8],
      [-620, -60, ROAD_WIDTH + 0.8], [-620, 280, HIGHWAY_WIDTH + 0.6], [-620, 520, ROAD_WIDTH + 0.8], [-620, 720, HIGHWAY_WIDTH + 0.6],
    ].forEach(([ix, iz, sz]) => addIntersection(ix, iz, sz));

    // 6) Solara Mesa Tech City Streets
    addFlatRoad("x", -1380, 1280, 1760, ROAD_WIDTH, 0.032, false);
    addFlatRoad("x", -960, 1280, 1760, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -840, 1280, 1760, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 1280, -1380, -840, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 1520, -1380, -840, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 1760, -1380, -840, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -1140, 1740, 1768, 19.6, 0.036, true);

    [
      [1280, -1380, ROAD_WIDTH + 0.8], [1280, -960, HIGHWAY_WIDTH + 0.6], [1280, -840, ROAD_WIDTH + 0.8],
      [1520, -1380, HIGHWAY_WIDTH + 0.6], [1520, -960, HIGHWAY_WIDTH + 0.8], [1520, -840, HIGHWAY_WIDTH + 0.6],
      [1760, -1380, HIGHWAY_WIDTH + 0.6], [1760, -1140, HIGHWAY_WIDTH + 0.6], [1760, -960, HIGHWAY_WIDTH + 0.8], [1760, -840, HIGHWAY_WIDTH + 0.6],
    ].forEach(([ix, iz, sz]) => addIntersection(ix, iz, sz));

    // 7) Sheltered 4-Lane Alpine Tunnel Expressway Floor
    addFlatRoad("z", 0, TUNNEL.endZ, TUNNEL.startZ, HIGHWAY_WIDTH, 0.042, true);

    // 7B) Bridge Landing Extensions on Existing Islands
    addFlatRoad("z", 0, 1400, 1480, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -860, 720, 780, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -620, -140, -60, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 280, -1160, -1080, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 720, -1160, -1080, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 0, 1540, 1660, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -960, 1760, 1880, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 685, 1280, 1620, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 400, -1440, -1140, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 1280, -1460, -1380, HIGHWAY_WIDTH, 0.038, true);
    addIntersection(400, -1140, HIGHWAY_WIDTH + 0.8);

    // 8) Horizon International Airport (2.56 km Main Runway + Heavy Concrete Taxiway + Bridge Links)
    addFlatRoad("x", 2460, -1200, 1620, 36, 0.038, true); // 2.82 km Vmax Runway + Causeway Links!
    addFlatRoad("x", 2220, -1080, 1480, HIGHWAY_WIDTH, 0.036, true, "concrete");
    addFlatRoad("x", 2720, -1080, 1480, ROAD_WIDTH, 0.032, false, "concrete");
    addFlatRoad("z", -1080, 2220, 2720, ROAD_WIDTH, 0.032, false, "concrete");
    addFlatRoad("z", -860, 2040, 2720, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 0, 2040, 2720, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 740, 2220, 2720, ROAD_WIDTH, 0.032, false, "concrete");
    addFlatRoad("z", 1480, 2220, 2720, ROAD_WIDTH, 0.032, false, "concrete");
    [
      [-1080, 2220], [-1080, 2720],
      [-860, 2220], [-860, 2720],
      [0, 2220], [0, 2720],
      [740, 2220], [740, 2720],
      [1480, 2220], [1480, 2720],
    ].forEach(([ix, iz]) => addIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 9) Redrock Desert Highways + Compacted Dirt Canyon Roads + South Bridge Approach
    addFlatRoad("z", 2440, -1360, 840, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 2860, -1360, 960, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 3240, -1360, 840, ROAD_WIDTH, 0.032, false, "dirt");
    addFlatRoad("x", -1360, 2440, 3240, ROAD_WIDTH, 0.032, false, "dirt");
    addFlatRoad("x", -960, 2260, 3240, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -460, 2440, 3240, ROAD_WIDTH, 0.032, false, "dirt");
    addFlatRoad("x", 0, 2260, 3240, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 685, 2260, 3240, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 840, 2440, 3240, ROAD_WIDTH, 0.032, false, "dirt");
    [
      [2440, -1360], [2860, -1360], [3240, -1360],
      [2440, -960], [2860, -960], [3240, -960],
      [2440, -460], [2860, -460], [3240, -460],
      [2440, 0], [2860, 0], [3240, 0],
      [2440, 685], [2860, 685], [3240, 685],
      [2440, 840], [2860, 840], [3240, 840],
    ].forEach(([ix, iz]) => addIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 10) Westport Mega-Harbor Concrete Docks & Expressways + South Bridge Approach
    addFlatRoad("z", -2420, -520, 860, ROAD_WIDTH, 0.032, false, "concrete");
    addFlatRoad("z", -2080, -520, 960, HIGHWAY_WIDTH, 0.038, true, "concrete");
    addFlatRoad("z", -1820, -520, 860, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", -520, -2420, -1820, ROAD_WIDTH, 0.032, false, "concrete");
    addFlatRoad("x", -100, -2420, -1820, ROAD_WIDTH, 0.032, false, "concrete");
    addFlatRoad("x", 280, -2420, -1680, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 720, -2420, -1680, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 860, -2420, -1820, ROAD_WIDTH, 0.032, false, "concrete");
    [
      [-2420, -520], [-2080, -520], [-1820, -520],
      [-2420, -100], [-2080, -100], [-1820, -100],
      [-2420, 280], [-2080, 280], [-1820, 280],
      [-2420, 720], [-2080, 720], [-1820, 720],
      [-2420, 860], [-2080, 860], [-1820, 860],
    ].forEach(([ix, iz]) => addIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 11) Glacier Summit Highlands Snow-Packed Expressways
    addFlatRoad("x", -2780, -1020, 1440, HIGHWAY_WIDTH, 0.038, true, "snow");
    addFlatRoad("x", -2460, -1020, 1440, HIGHWAY_WIDTH, 0.038, true, "snow");
    addFlatRoad("x", -2160, -1020, 1440, HIGHWAY_WIDTH, 0.038, true, "snow");
    addFlatRoad("z", -1020, -2780, -2160, ROAD_WIDTH, 0.032, false, "snow");
    addFlatRoad("z", -620, -2780, -2020, HIGHWAY_WIDTH, 0.038, true, "snow");
    addFlatRoad("z", 0, -2780, -2160, ROAD_WIDTH, 0.032, false, "snow");
    addFlatRoad("z", 400, -2780, -2020, HIGHWAY_WIDTH, 0.038, true, "snow");
    addFlatRoad("z", 1280, -2780, -2020, HIGHWAY_WIDTH, 0.038, true, "snow");
    addFlatRoad("z", 1440, -2780, -2160, ROAD_WIDTH, 0.032, false, "snow");
    [
      [-1020, -2780], [-620, -2780], [0, -2780], [400, -2780], [1280, -2780], [1440, -2780],
      [-1020, -2460], [-620, -2460], [0, -2460], [400, -2460], [1280, -2460], [1440, -2460],
      [-1020, -2160], [-620, -2160], [0, -2160], [400, -2160], [1280, -2160], [1440, -2160],
    ].forEach(([ix, iz]) => addIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 12) Emerald Coast & Historic Old Town (Cobblestone Streets + Coastal Highways + Timber Boardwalk)
    addFlatRoad("x", 1860, 2440, 4220, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 2460, 2260, 4220, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 2960, 2440, 4220, ROAD_WIDTH, 0.034, false, "cobble");
    addFlatRoad("x", 3360, 2440, 4220, ROAD_WIDTH, 0.034, false, "cobble");
    addFlatRoad("x", 3660, 2440, 4220, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("x", 3880, 2560, 4040, ROAD_WIDTH, 0.042, false, "boardwalk");
    addFlatRoad("z", 2440, 1860, 3660, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 2860, 1580, 3880, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 3420, 1860, 3880, ROAD_WIDTH, 0.034, false, "cobble");
    addFlatRoad("z", 3860, 1860, 3880, ROAD_WIDTH, 0.034, false, "cobble");
    addFlatRoad("z", 4220, 1860, 3660, HIGHWAY_WIDTH, 0.038, true);
    [
      [2440, 1860], [2860, 1860], [3420, 1860], [3860, 1860], [4220, 1860],
      [2440, 2460], [2860, 2460], [3420, 2460], [3860, 2460], [4220, 2460],
      [2440, 2960], [2860, 2960], [3420, 2960], [3860, 2960], [4220, 2960],
      [2440, 3360], [2860, 3360], [3420, 3360], [3860, 3360], [4220, 3360],
      [2440, 3660], [2860, 3660], [3420, 3660], [3860, 3660], [4220, 3660],
      [2860, 3880], [3420, 3880], [3860, 3880],
    ].forEach(([ix, iz]) => addIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 13) Obsidian Volcanic Island (6-Lane Concrete Autobahn + Volcanic Dirt Rally Roads + Spaceport Access)
    addFlatRoad("x", 1960, -3620, -2080, 28, 0.038, true, "concrete");
    addFlatRoad("x", 2460, -3620, -1960, 28, 0.038, true, "concrete");
    addFlatRoad("x", 3060, -3620, -2080, 26, 0.038, true, "concrete");
    addFlatRoad("x", 3520, -3620, -2080, ROAD_WIDTH, 0.034, false, "dirt");
    addFlatRoad("x", 3840, -3620, -2080, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -3620, 1960, 3840, 26, 0.038, true, "concrete");
    addFlatRoad("z", -3080, 1960, 3840, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", -2560, 1960, 3840, ROAD_WIDTH, 0.034, false, "dirt");
    addFlatRoad("z", -2080, 1620, 3840, 28, 0.038, true, "concrete");
    [
      [-3620, 1960], [-3080, 1960], [-2560, 1960], [-2080, 1960],
      [-3620, 2460], [-3080, 2460], [-2560, 2460], [-2080, 2460],
      [-3620, 3060], [-3080, 3060], [-2560, 3060], [-2080, 3060],
      [-3620, 3520], [-3080, 3520], [-2560, 3520], [-2080, 3520],
      [-3620, 3840], [-3080, 3840], [-2560, 3840], [-2080, 3840],
    ].forEach(([ix, iz]) => addIntersection(ix, iz, 28.4));

    // 14) 1:64 HONG KONG TERRITORY ROADS (LANTAU + KOWLOON + HONG KONG ISLAND + NEW TERRITORIES)
    // Link Emerald Coast x=4220 -> HZMB Bridge start x=4540
    addFlatRoad("x", 1860, 4220, 4540, HIGHWAY_WIDTH, 0.038, true);

    // 14A) Lantau Island & Chek Lap Kok HKG Airport (elevated cleanly to 0.068/0.072+0.008=0.080 so zero terrain depth-fight at x=5000..9000)
    addFlatRoad("x", 660, 5140, 6360, 46, 0.074, true, "concrete");       // HKG Airport 1.2km Runway (z = 637..683)
    addFlatRoad("x", 1120, 5180, 6500, HIGHWAY_WIDTH, 0.072, true, "hk"); // North Lantau Highway -> Tsing Ma
    addFlatRoad("x", 1860, 5000, 6360, HIGHWAY_WIDTH, 0.072, true, "hk"); // HZMB -> Lantau South Expressway
    addFlatRoad("x", 2240, 5240, 6320, ROAD_WIDTH, 0.072, false, "hk");   // South Lantau Coastal Road
    addFlatRoad("z", 5240, 683, 2240, HIGHWAY_WIDTH, 0.068, true, "hk");  // Airport West Link
    addFlatRoad("z", 5760, 683, 2240, ROAD_WIDTH, 0.068, false, "hk");    // Ngong Ping / Tung Chung Road
    addFlatRoad("z", 6320, 683, 2240, HIGHWAY_WIDTH, 0.068, true, "hk");  // Tsing Ma Approach Link
    const addHKIntersection = (ix, iz, sz = HIGHWAY_WIDTH + 0.6) => {
      addIntersection(ix, iz, sz);
      roadGroup.children[roadGroup.children.length - 1].position.y = 0.088;
      roadGroup.children[roadGroup.children.length - 1].updateMatrix();
    };
    [
      [5240, 1120], [5760, 1120], [6320, 1120],
      [5240, 1860], [5760, 1860], [6320, 1860],
      [5240, 2240], [5760, 2240], [6320, 2240],
    ].forEach(([ix, iz]) => addHKIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 14B) Kowloon Peninsula
    addFlatRoad("x", 180, 7260, 8820, HIGHWAY_WIDTH, 0.072, true, "hk");  // Lung Cheung / Boundary St (y=0.080)
    addFlatRoad("x", 1120, 7180, 8820, HIGHWAY_WIDTH, 0.072, true, "hk"); // West Kowloon / Jordan Rd (y=0.080)
    addFlatRoad("x", 1320, 7340, 8820, ROAD_WIDTH, 0.072, false, "hk");   // Salisbury Rd / TST Waterfront (y=0.080)
    addFlatRoad("z", 7480, 1120, 1420, HIGHWAY_WIDTH, 0.068, true, "hk"); // Western Harbour Portal Link
    addFlatRoad("z", 7760, -200, 180, HIGHWAY_WIDTH, 0.068, true, "hk");  // Lion Rock Approach Link
    addFlatRoad("z", 8040, 1120, 1420, HIGHWAY_WIDTH, 0.068, true, "hk"); // Hung Hom Cross-Harbour Portal Link
    addFlatRoad("z", 8520, -200, 180, HIGHWAY_WIDTH, 0.068, true, "hk");  // Tate's Cairn Approach Link
    addFlatRoad("z", 8720, 180, 1420, HIGHWAY_WIDTH, 0.068, true, "hk");  // Kwun Tong / Kai Tak -> Eastern Harbour
    [
      [7480, 1120], [7480, 1320], [7760, 180], [8040, 1120], [8040, 1320],
      [8520, 180], [8720, 180], [8720, 1120], [8720, 1320],
    ].forEach(([ix, iz]) => addHKIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // Compact asphalt junction patches strictly inside crossing road widths (never protruding onto sidewalks!)
    [
      [7703.5, 365, 22.0, 17.0, 0.126], [7716.2, 465, 22.0, 17.0, 0.126], [7739.1, 645, 22.0, 18.0, 0.126],
      [7623.0, 374, 16.5, 16.5, 0.12],  [7787.0, 356, 13.0, 16.8, 0.12],  [7828.0, 634, 13.0, 18.0, 0.12],
      [7885.0, 1044, 13.0, 18.0, 0.12], [8302.0, 548, 18.0, 18.0, 0.35],  [8415.0, 291, 18.0, 17.0, 0.35],
    ].forEach(([jx, jz, jw, jd, jrot]) => {
      const jm = new THREE.Mesh(new THREE.PlaneGeometry(jw, jd), roadMatInter);
      jm.rotation.order = "YXZ";
      jm.rotation.set(-Math.PI / 2, jrot, 0);
      jm.position.set(jx, 0.088, jz);
      jm.updateMatrix();
      jm.matrixAutoUpdate = false;
      roadGroup.add(jm);
    });

    // 14C) Hong Kong Island
    addFlatRoad("x", 1960, 7340, 8100, HIGHWAY_WIDTH, 0.072, true, "hk"); // Connaught Rd Central / Gloucester Rd
    addFlatRoad("x", 2280, 7340, 8960, ROAD_WIDTH, 0.072, false, "hk");   // Queen's Rd Central / Hennessy Rd / King's Rd
    addFlatRoad("x", 3180, 7340, 8960, HIGHWAY_WIDTH, 0.072, true, "hk"); // Repulse Bay / Deep Water Bay Coastal Rd
    addFlatRoad("z", 7480, 1860, 3180, HIGHWAY_WIDTH, 0.068, true, "hk"); // Pok Fu Lam Rd -> Western Harbour
    addFlatRoad("z", 8040, 1860, 3180, HIGHWAY_WIDTH, 0.068, true, "hk"); // Canal Rd / Aberdeen Tunnel Corridor
    addFlatRoad("z", 8720, 1860, 3180, HIGHWAY_WIDTH, 0.068, true, "hk"); // Chai Wan / Eastern Harbour Corridor
    [
      [7480, 1960], [7480, 2280], [7480, 3180],
      [8040, 1960], [8040, 2280], [8040, 3180],
      [8720, 2280], [8720, 3180],
    ].forEach(([ix, iz]) => addHKIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // 14D) New Territories (Tuen Mun, Sha Tin, Tai Po, Tolo Harbour Highway)
    addFlatRoad("x", -840, 7180, 8920, HIGHWAY_WIDTH, 0.072, true, "hk");  // Tolo Harbour Highway
    addFlatRoad("x", -1360, 7180, 8920, HIGHWAY_WIDTH, 0.072, true, "hk"); // Sha Tin / Tsuen Wan Rd
    addFlatRoad("x", -1940, 7180, 8920, HIGHWAY_WIDTH, 0.072, true, "hk"); // Fanling / Yuen Long Highway
    addFlatRoad("z", 7240, -1940, -840, HIGHWAY_WIDTH, 0.068, true, "hk"); // Tuen Mun Road
    addFlatRoad("z", 7760, -1940, -620, HIGHWAY_WIDTH, 0.068, true, "hk"); // Lion Rock -> Sha Tin Hwy
    addFlatRoad("z", 8220, -1940, -840, ROAD_WIDTH, 0.068, false, "hk");   // Sha Tin Racecourse Ave
    addFlatRoad("z", 8520, -1940, -620, HIGHWAY_WIDTH, 0.068, true, "hk"); // Tate's Cairn -> Ma On Shan
    addFlatRoad("z", 8880, -1940, -840, ROAD_WIDTH, 0.068, false, "hk");   // Sai Kung Coastal Link
    [
      [7240, -840], [7760, -840], [8220, -840], [8520, -840], [8880, -840],
      [7240, -1360], [7760, -1360], [8220, -1360], [8520, -1360], [8880, -1360],
      [7240, -1940], [7760, -1940], [8220, -1940], [8520, -1940], [8880, -1940],
    ].forEach(([ix, iz]) => addHKIntersection(ix, iz, HIGHWAY_WIDTH + 0.6));

    // Sculpt subtle real-world 3D road crown, gentle concrete slab level variations & worn wheel ruts
    // (fades cleanly to 0 at every intersection, road end, and outer curb so zero seams appear)
    function sculptRoad3DMicroRelief(corridorApi) {
      for (let i = 0; i < flatRoadMeshes.length; i++) {
        const rm = flatRoadMeshes[i];
        const pos = rm.geo.attributes.position;
        const halfW = rm.width * 0.5;
        const halfL = (rm.maxP - rm.minP) * 0.5;

        for (let v = 0; v < pos.count; v++) {
          const lx = pos.getX(v);
          const ly = pos.getY(v);
          const wx = rm.axis === "z" ? rm.coord + lx : rm.mid - ly;
          const wz = rm.axis === "z" ? rm.mid - ly : rm.coord - lx;

          const acrossNorm = Math.min(1.0, Math.abs(lx) / Math.max(0.1, halfW));
          const curbFade = Math.cos(acrossNorm * Math.PI * 0.5);
          const endDist = halfL - Math.abs(ly);
          let mask = curbFade * smoothstep(2.0, 16.0, endDist);

          if (mask > 0.005) {
            for (let k = 0; k < intersectionsList.length; k++) {
              const it = intersectionsList[k];
              const d = Math.hypot(wx - it.x, wz - it.z);
              if (d < 22.0) {
                mask *= smoothstep(11.5, 22.0, d);
                if (mask < 0.005) break;
              }
            }
          }

          if (mask > 0.005 && corridorApi && corridorApi.isPointOnRoad(wx, wz, 4.0, 2.0)) {
            mask = 0;
          }

          if (mask > 0.005) {
            const crown = 0.014 * curbFade;
            const rutDip = -0.0065 * Math.exp(-Math.pow((acrossNorm - 0.48) / 0.18, 2.0));
            const slabWave = (noise2DJS(wx * 0.042, wz * 0.042) - 0.5) * 0.022
                           + (noise2DJS(wx * 0.14 + 5.1, wz * 0.14 - 3.2) - 0.5) * 0.008;
            const dz = THREE.MathUtils.clamp((crown + rutDip + slabWave) * mask, -0.011, 0.016);
            pos.setZ(v, dz);
          }
        }

        pos.needsUpdate = true;
        rm.geo.computeVertexNormals();
      }
    }

    // Counter-Clockwise (+Y Upward) Winding so Circuit Tarmac, Skyways & ALL Bridge Decks render face-up
    function buildElevatedRibbon(samples, halfW, mat) {
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      let accumDist = 0;

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        if (i > 0) {
          const p = samples[i - 1];
          accumDist += Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z);
        }
        const lx = s.x - s.rx * halfW;
        const lz = s.z - s.rz * halfW;
        const rx = s.x + s.rx * halfW;
        const rz = s.z + s.rz * halfW;

        positions.push(lx, s.y + 0.04, lz, rx, s.y + 0.04, rz);
        normals.push(s.nx, s.ny, s.nz, s.nx, s.ny, s.nz);
        uvs.push(0, accumDist / 24.0, 1, accumDist / 24.0);

        if (i < samples.length - 1) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo, mat);
      if (mat !== roadShadowMat && mat !== roadMatCircuit) {
        const sh = new THREE.Mesh(geo, roadShadowMat);
        sh.position.y = 0.018;
        sh.receiveShadow = true;
        roadShadowGroup.add(sh);
      }
      return mesh;
    }

    // === END OF PART 1/2 — PASTE PART 2A DIRECTLY BELOW THIS LINE ===
    // =========================================================================
    // 7. BRIDGES, MULTI-LEVEL URBAN SKYWAYS & INSTANCED DECK BATCHING
    // =========================================================================
    const bridgeSteelRed = new THREE.MeshStandardMaterial({ color: 0xc22222, metalness: 0.62, roughness: 0.28 });
    const bridgeDeckUndersideMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.48 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.22 });
    const jerseyBarrierMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.76, metalness: 0.16 });
    const steelRailMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.25 });
    const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.34 });
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const apexiaPylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.28 });

    // North Apexia Coastal Connector linking SE Bridge (1280, 685) -> Apexia Skyline (340, 685) & GP North Gate
    addFlatRoad("x", 685, 340, 1280, HIGHWAY_WIDTH, 0.038, true);
    addFlatRoad("z", 340, 685, 720, ROAD_WIDTH, 0.032, false);
    addFlatRoad("z", 1280, 685, 755, ROAD_WIDTH, 0.036, false);
    addIntersection(340, 685, HIGHWAY_WIDTH + 0.6);
    addIntersection(1280, 685, HIGHWAY_WIDTH + 0.8);

    const neonMaterials = [];
    [0x38bdf8, 0xf43f5e, 0xa855f7, 0x22d3ee, 0xfbbf24].forEach((hex) => {
      neonMaterials.push(
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 2.35,
          roughness: 0.18,
        })
      );
    });

    const girderBatch = [];
    const barrierBatch = [];
    const railBatch = [];
    const pierBatch = [];
    const skywayNeonBatch = [];
    const catsEyeAmberBatch = [];
    const catsEyeWhiteBatch = [];
    const highwayLampBatch = [];
    const gantrySignMaterials = [];

    function pushOriented(list, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
      list.push({ x, y, z, sx, sy, sz, rx, ry, rz });
    }

    function isMergeOpen(x, z, y, side = 0) {
      return Boolean(window.HorizonRoads && window.HorizonRoads.isMergeOpening(x, z, y, side));
    }

    function addHighwayGantry(x, z, rotY, title, subtitle, arrow = "↑", yBase = 0, spanHalf = 13.0) {
      const g = new THREE.Group();

      [-spanHalf, spanHalf].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.45, 11.2, 8), gantrySteelMat);
        leg.position.set(lx, 5.6, 0);
        g.add(leg);
      });

      const beam = new THREE.Mesh(new THREE.BoxGeometry(spanHalf * 2 + 1.0, 0.62, 0.46), gantrySteelMat);
      beam.position.set(0, 10.4, 0);
      g.add(beam);

      const signTex = createGantrySignTexture(title, subtitle, arrow);
      const signMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color(0xd1fae5),
        emissiveIntensity: 0.72,
        roughness: 0.34,
      });
      gantrySignMaterials.push(signMat);

      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(14.8, 4.2, 0.76), [
        gantrySteelMat, gantrySteelMat, gantrySteelMat, gantrySteelMat, signMat, signMat,
      ]);
      signBoard.position.set(0, 10.4, 0);
      g.add(signBoard);

      g.position.set(x, yBase, z);
      g.rotation.y = rotY;
      scene.add(g);

      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      [-spanHalf, spanHalf].forEach((lx) => {
        const wx = x + lx * cosR;
        const wz = z - lx * sinR;
        addCircleCollider(wx, wz, 0.65, yBase - 2, yBase + 12, false);
      });
    }

    addHighwayGantry(264, 0, Math.PI / 2, "GOLDEN BAY BRIDGE", "PALM ISLAND MARINA");
    addHighwayGantry(988, 0, -Math.PI / 2, "GOLDEN BAY BRIDGE", "METRO BAY CITY");
    addHighwayGantry(0, -315, 0, "ALPINE RIDGE TUNNEL", "PINECREST VALLEY");
    addHighwayGantry(0, -905, Math.PI, "ALPINE RIDGE TUNNEL", "METRO BAY CITY");
    addHighwayGantry(435, -1140, Math.PI / 2, "COASTAL VIADUCT", "SOLARA MESA · PALM");
    addHighwayGantry(1280, -355, 0, "COASTAL VIADUCT", "PINECREST · SOLARA");
    addHighwayGantry(0, 368, Math.PI, "APEXIA SKYWAY BRIDGE", "APEXIA METROPOLIS & GP");
    addHighwayGantry(1280, 356, Math.PI, "GRAND PRIX BRIDGE", "APEXIA GP CIRCUIT");
    addHighwayGantry(-565, 720, Math.PI / 2, "KUROSHIO HARBOR LINK", "APEXIA METROPOLIS");
    addHighwayGantry(-395, 720, -Math.PI / 2, "KUROSHIO HARBOR LINK", "KUROSHIO NEON DISTRICT");
    addHighwayGantry(-72, 185, 0, "METRO-APEXIA SKYWAY", "UPPER LEVEL +22M", "↑", 22.0, 9.6);
    addHighwayGantry(-310, 60, -Math.PI / 2, "KUROSHIO SKYWAY", "NEON EXPRESSWAY", "↑", 11.5, 9.6);
    addHighwayGantry(1350, -1140, Math.PI / 2, "SOLARA SKYWAY", "TECH TERRACE CITY", "↑", 12.04, 10.2);
    // 7A) Golden Bay Suspension Bridge (X = 320 -> 960, Z = 0)
    const bridgeSegs = 48;
    const bridgeSamples = [];
    for (let i = 0; i <= bridgeSegs; i++) {
      const x = BRIDGE.startX + (i / bridgeSegs) * (BRIDGE.endX - BRIDGE.startX);
      const { h, dhdx } = evalBridge(x);
      const nLen = Math.hypot(dhdx, 1);
      bridgeSamples.push({ x, y: h, z: 0, rx: 0, rz: 1, nx: -dhdx / nLen, ny: 1 / nLen, nz: 0 });
    }
    roadGroup.add(buildElevatedRibbon(bridgeSamples, BRIDGE.halfW, roadMatBridge));
    roadSegments.push({ x1: BRIDGE.startX, z1: 0, x2: BRIDGE.endX, z2: 0, w: HIGHWAY_WIDTH, kind: "bridge" });

    for (let i = 0; i < bridgeSegs; i++) {
      const a = bridgeSamples[i];
      const b = bridgeSamples[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const pitch = Math.atan2(b.y - a.y, b.x - a.x);

      pushOriented(girderBatch, mx, my - 1.42, 0, segLen + 0.4, 2.3, HIGHWAY_WIDTH + 2.2, 0, 0, pitch);

      catsEyeAmberBatch.push({ x: mx, y: my + 0.08, z: 0 });
      catsEyeWhiteBatch.push({ x: mx, y: my + 0.08, z: -(BRIDGE.halfW - 0.8) });
      catsEyeWhiteBatch.push({ x: mx, y: my + 0.08, z: BRIDGE.halfW - 0.8 });

      if (i % 3 === 1) {
        if (!isMergeOpen(mx, -(BRIDGE.halfW + 0.85), my, -1)) {
          highwayLampBatch.push({ x: mx, y: my, z: -(BRIDGE.halfW + 0.85), rotY: 0 });
        }
        if (!isMergeOpen(mx, BRIDGE.halfW + 0.85, my, 1)) {
          highwayLampBatch.push({ x: mx, y: my, z: BRIDGE.halfW + 0.85, rotY: Math.PI });
        }
      }

      [-1, 1].forEach((side) => {
        const rz = side * (BRIDGE.halfW + 0.55);
        if (isMergeOpen(mx, rz, my, side)) return;
        pushOriented(barrierBatch, mx, my + 0.52, rz, segLen + 0.25, 1.05, 0.85, 0, 0, pitch);
        pushOriented(railBatch, mx, my + 1.32, rz, segLen + 0.25, 0.22, 0.24, 0, 0, pitch);
        addAABB(Math.min(a.x, b.x), Math.max(a.x, b.x), rz - 0.5, rz + 0.5, Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
      });
    }

    const towerXs = [500, 780];
    const towerTopY = 92;
    towerXs.forEach((tx) => {
      const deckY = evalBridge(tx).h;
      [-13.8, 13.8].forEach((tz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4.4, towerTopY + 12, 4.4), bridgeSteelRed);
        leg.position.set(tx, (towerTopY - 12) * 0.5, tz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        scene.add(leg);

        // Stepped Art-Deco vertical steel flanges & concrete water-line pier pedestal
        const flangeA = new THREE.Mesh(new THREE.BoxGeometry(5.5, towerTopY * 0.72, 2.2), bridgeSteelRed);
        flangeA.position.set(tx, towerTopY * 0.36 - 4, tz);
        flangeA.castShadow = true;
        scene.add(flangeA);

        const flangeB = new THREE.Mesh(new THREE.BoxGeometry(2.2, towerTopY * 0.85, 5.5), bridgeSteelRed);
        flangeB.position.set(tx, towerTopY * 0.425 - 4, tz);
        flangeB.castShadow = true;
        scene.add(flangeB);

        const basePed = new THREE.Mesh(new THREE.BoxGeometry(7.2, 7.0, 7.2), pierMat);
        basePed.position.set(tx, 0.5, tz);
        scene.add(basePed);

        const capTrim = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 5.2), steelRailMat);
        capTrim.position.set(tx, towerTopY, tz);
        scene.add(capTrim);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 8), neonMaterials[1]);
        beacon.position.set(tx, towerTopY + 1.4, tz);
        scene.add(beacon);

        addAABB(tx - 2.5, tx + 2.5, tz - 2.5, tz + 2.5, -4, towerTopY, false);
      });

      [deckY + 24, deckY + 48, towerTopY - 6].forEach((cy) => {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 27.6), bridgeSteelRed);
        brace.position.set(tx, cy, 0);
        brace.castShadow = true;
        scene.add(brace);

        const braceRib = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.65, 26.8), steelRailMat);
        braceRib.position.set(tx, cy + 1.7, 0);
        scene.add(braceRib);
      });
    });

    function evalCableY(x) {
      if (x <= 500) {
        const u = (x - 320) / 180;
        return 8 + (towerTopY - 8) * Math.pow(u, 1.55);
      } else if (x <= 780) {
        const u = (x - 640) / 140;
        return 30 + (towerTopY - 30) * (u * u);
      } else {
        const u = (960 - x) / 180;
        return 8 + (towerTopY - 8) * Math.pow(u, 1.55);
      }
    }

    [-13.4, 13.4].forEach((cz) => {
      const pts = [];
      for (let x = 320; x <= 960; x += 10) pts.push(new THREE.Vector3(x, evalCableY(x), cz));
      const curve = new THREE.CatmullRomCurve3(pts);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.64, 8, false), cableMat));

      for (let x = 340; x <= 940; x += 20) {
        if (Math.abs(x - 500) < 6 || Math.abs(x - 780) < 6) continue;
        const cy = evalCableY(x);
        const dy = evalBridge(x).h;
        const h = cy - dy;
        if (h > 1.5) {
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, h, 6), cableMat);
          rod.position.set(x, dy + h * 0.5, cz);
          scene.add(rod);
        }
      }
    });

    // 7B) Twin Southern Cable-Stayed Bridges + Kuroshio-Apexia West Bridge
    function buildSouthSpanBridge(cfg) {
      const segs = 22;
      const samples = [];
      for (let i = 0; i <= segs; i++) {
        const z = cfg.startZ + (i / segs) * (cfg.endZ - cfg.startZ);
        const { h, dhdz } = evalSpanBridgeZ(z, cfg);
        const nLen = Math.hypot(dhdz, 1);
        samples.push({ x: cfg.x, y: h, z, rx: -1, rz: 0, nx: 0, ny: 1 / nLen, nz: -dhdz / nLen });
      }
      roadGroup.add(buildElevatedRibbon(samples, cfg.halfW, roadMatBridge));
      roadSegments.push({ x1: cfg.x, z1: cfg.startZ, x2: cfg.x, z2: cfg.endZ, w: cfg.halfW * 2, kind: "bridge" });

      for (let i = 0; i < segs; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const mz = (a.z + b.z) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const segLen = Math.hypot(b.z - a.z, b.y - a.y);
        const pitch = -Math.atan2(b.y - a.y, b.z - a.z);

        pushOriented(girderBatch, cfg.x, my - 1.24, mz, cfg.halfW * 2 + 1.8, 1.9, segLen + 0.4, pitch, 0, 0);

        catsEyeAmberBatch.push({ x: cfg.x, y: my + 0.08, z: mz });
        catsEyeWhiteBatch.push({ x: cfg.x - (cfg.halfW - 0.8), y: my + 0.08, z: mz });
        catsEyeWhiteBatch.push({ x: cfg.x + (cfg.halfW - 0.8), y: my + 0.08, z: mz });

        if (i % 3 === 1) {
          const pierTop = Math.min(a.y, b.y) - 1.35;
          if (pierTop > 1.0) {
            pushOriented(pierBatch, cfg.x, (pierTop - 4) * 0.5, mz, 2.2, pierTop + 4, 2.2);
            addCircleCollider(cfg.x, mz, 1.4, -2, pierTop, false);
          }
          highwayLampBatch.push({ x: cfg.x + (cfg.halfW + 0.85), y: my, z: mz, rotY: -Math.PI / 2 });
          highwayLampBatch.push({ x: cfg.x - (cfg.halfW + 0.85), y: my, z: mz, rotY: Math.PI / 2 });
        }

        [-1, 1].forEach((side) => {
          const rx = cfg.x + side * (cfg.halfW + 0.52);
          pushOriented(barrierBatch, rx, my + 0.52, mz, 0.82, 1.05, segLen + 0.25, pitch, 0, 0);
          pushOriented(railBatch, rx, my + 1.28, mz, 0.22, 0.22, segLen + 0.25, pitch, 0, 0);
          addAABB(rx - 0.45, rx + 0.45, Math.min(a.z, b.z), Math.max(a.z, b.z), Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
        });
      }

      const midZ = (cfg.startZ + cfg.endZ) * 0.5;
      const pylonH = 58;
      [-13.4, 13.4].forEach((ox) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.6, pylonH, 3.2), apexiaPylonMat);
        leg.position.set(cfg.x + ox, pylonH * 0.5 - 4, midZ);
        leg.castShadow = true;
        scene.add(leg);
        addAABB(cfg.x + ox - 1.4, cfg.x + ox + 1.4, midZ - 1.7, midZ + 1.7, -4, pylonH, false);

        for (let k = -3; k <= 3; k++) {
          if (k === 0) continue;
          const tz = midZ + k * 28;
          const deckH = evalSpanBridgeZ(tz, cfg).h + 1.0;
          const pTop = new THREE.Vector3(cfg.x + ox, pylonH - 6, midZ);
          const pBot = new THREE.Vector3(cfg.x + ox * 0.92, deckH, tz);
          const len = pTop.distanceTo(pBot);
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 6), cableMat);
          cable.position.copy(pTop).add(pBot).multiplyScalar(0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pBot.clone().sub(pTop).normalize());
          scene.add(cable);
        }
      });

      const archTop = new THREE.Mesh(new THREE.BoxGeometry(29.4, 2.4, 2.6), apexiaPylonMat);
      archTop.position.set(cfg.x, pylonH - 5, midZ);
      scene.add(archTop);
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.7, 0.7), neonMaterials[0]);
      neonBar.position.set(cfg.x, pylonH - 3.3, midZ);
      scene.add(neonBar);
    }

    buildSouthSpanBridge(SOUTH_WEST_BRIDGE);
    buildSouthSpanBridge(SOUTH_EAST_BRIDGE);

    (function buildWestApexiaBridge() {
      const cfg = WEST_APEXIA_BRIDGE;
      const segs = 14;
      const samples = [];
      for (let i = 0; i <= segs; i++) {
        const x = cfg.startX + (i / segs) * (cfg.endX - cfg.startX);
        const { h, dhdx } = evalSpanBridgeX(x, cfg);
        const nLen = Math.hypot(dhdx, 1);
        samples.push({ x, y: h, z: cfg.z, rx: 0, rz: 1, nx: -dhdx / nLen, ny: 1 / nLen, nz: 0 });
      }
      roadGroup.add(buildElevatedRibbon(samples, cfg.halfW, roadMatBridge));
      roadSegments.push({ x1: cfg.startX, z1: cfg.z, x2: cfg.endX, z2: cfg.z, w: cfg.halfW * 2, kind: "bridge" });

      for (let i = 0; i < segs; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const segLen = Math.hypot(b.x - a.x, b.y - a.y);
        const pitch = Math.atan2(b.y - a.y, b.x - a.x);

        pushOriented(girderBatch, mx, my - 1.18, cfg.z, segLen + 0.35, 1.8, cfg.halfW * 2 + 1.8, 0, 0, pitch);
        const wPierTop = Math.min(a.y, b.y) - 1.35;
        if (i % 4 === 2 && wPierTop > 1.0) {
          pushOriented(pierBatch, mx, (wPierTop - 4) * 0.5, cfg.z, 2.0, wPierTop + 4, 2.0);
          addCircleCollider(mx, cfg.z, 1.3, -2, wPierTop, false);
        }
        if (i % 3 === 1) {
          highwayLampBatch.push({ x: mx, y: my, z: cfg.z - (cfg.halfW + 0.8), rotY: 0 });
          highwayLampBatch.push({ x: mx, y: my, z: cfg.z + (cfg.halfW + 0.8), rotY: Math.PI });
        }
        [-1, 1].forEach((side) => {
          const rz = cfg.z + side * (cfg.halfW + 0.5);
          pushOriented(barrierBatch, mx, my + 0.52, rz, segLen + 0.25, 1.05, 0.8, 0, 0, pitch);
          pushOriented(railBatch, mx, my + 1.28, rz, segLen + 0.25, 0.2, 0.22, 0, 0, pitch);
          addAABB(Math.min(a.x, b.x), Math.max(a.x, b.x), rz - 0.45, rz + 0.45, Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
        });
      }
    })();

    // 7B-EXTRA) Build All 14 Outer-Island Trans-Oceanic Mega-Bridges (Batched Instanced Pylons & Cables)
    const extraBridgePylonMatrices = [];
    const extraBridgeNeonMatrices = [];
    const extraBridgeCableMatrices = [];
    const _cbUp = new THREE.Vector3(0, 1, 0);
    const _cbDir = new THREE.Vector3();
    const _cbQuat = new THREE.Quaternion();
    const _cbScale = new THREE.Vector3();
    const _cbPos = new THREE.Vector3();
    const _cbMat4 = new THREE.Matrix4();

    EXTRA_BRIDGES.forEach((cfg) => {
      const span = cfg.end - cfg.start;
      const segs = Math.max(18, Math.min(72, Math.round(span / 26)));
      const samples = [];

      for (let i = 0; i <= segs; i++) {
        const pos = cfg.start + (i / segs) * span;
        const { h, slope } = evalExtraBridge(pos, cfg);
        const nLen = Math.hypot(slope, 1);
        if (cfg.axis === "x") {
          samples.push({ x: pos, y: h, z: cfg.coord, rx: 0, rz: 1, nx: -slope / nLen, ny: 1 / nLen, nz: 0 });
        } else {
          samples.push({ x: cfg.coord, y: h, z: pos, rx: -1, rz: 0, nx: 0, ny: 1 / nLen, nz: -slope / nLen });
        }
      }

      roadGroup.add(buildElevatedRibbon(samples, cfg.halfW, roadMatBridge));
      if (cfg.axis === "x") {
        roadSegments.push({ x1: cfg.start, z1: cfg.coord, x2: cfg.end, z2: cfg.coord, w: cfg.halfW * 2, kind: "bridge" });
      } else {
        roadSegments.push({ x1: cfg.coord, z1: cfg.start, x2: cfg.coord, z2: cfg.end, w: cfg.halfW * 2, kind: "bridge" });
      }

      for (let i = 0; i < segs; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        const pierTop = Math.min(a.y, b.y) - 1.35;

        if (cfg.axis === "x") {
          const segLen = Math.hypot(b.x - a.x, b.y - a.y);
          const pitch = Math.atan2(b.y - a.y, b.x - a.x);
          pushOriented(girderBatch, mx, my - 1.24, cfg.coord, segLen + 0.4, 1.9, cfg.halfW * 2 + 1.8, 0, 0, pitch);
          catsEyeAmberBatch.push({ x: mx, y: my + 0.08, z: cfg.coord });
          if (i % 3 === 1) {
            if (pierTop > 1.0) {
              pushOriented(pierBatch, mx, (pierTop - 4) * 0.5, cfg.coord, 2.3, pierTop + 4, 2.3);
              addCircleCollider(mx, cfg.coord, 1.4, -2, pierTop, false);
            }
            highwayLampBatch.push({ x: mx, y: my, z: cfg.coord - (cfg.halfW + 0.85), rotY: 0 });
            highwayLampBatch.push({ x: mx, y: my, z: cfg.coord + (cfg.halfW + 0.85), rotY: Math.PI });
          }
          [-1, 1].forEach((side) => {
            const rz = cfg.coord + side * (cfg.halfW + 0.52);
            pushOriented(barrierBatch, mx, my + 0.52, rz, segLen + 0.25, 1.05, 0.82, 0, 0, pitch);
            pushOriented(railBatch, mx, my + 1.28, rz, segLen + 0.25, 0.22, 0.22, 0, 0, pitch);
            addAABB(Math.min(a.x, b.x), Math.max(a.x, b.x), rz - 0.45, rz + 0.45, Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
          });
        } else {
          const segLen = Math.hypot(b.z - a.z, b.y - a.y);
          const pitch = -Math.atan2(b.y - a.y, b.z - a.z);
          pushOriented(girderBatch, cfg.coord, my - 1.24, mz, cfg.halfW * 2 + 1.8, 1.9, segLen + 0.4, pitch, 0, 0);
          catsEyeAmberBatch.push({ x: cfg.coord, y: my + 0.08, z: mz });
          if (i % 3 === 1) {
            if (pierTop > 1.0) {
              pushOriented(pierBatch, cfg.coord, (pierTop - 4) * 0.5, mz, 2.3, pierTop + 4, 2.3);
              addCircleCollider(cfg.coord, mz, 1.4, -2, pierTop, false);
            }
            highwayLampBatch.push({ x: cfg.coord + (cfg.halfW + 0.85), y: my, z: mz, rotY: -Math.PI / 2 });
            highwayLampBatch.push({ x: cfg.coord - (cfg.halfW + 0.85), y: my, z: mz, rotY: Math.PI / 2 });
          }
          [-1, 1].forEach((side) => {
            const rx = cfg.coord + side * (cfg.halfW + 0.52);
            pushOriented(barrierBatch, rx, my + 0.52, mz, 0.82, 1.05, segLen + 0.25, pitch, 0, 0);
            pushOriented(railBatch, rx, my + 1.28, mz, 0.22, 0.22, segLen + 0.25, pitch, 0, 0);
            addAABB(rx - 0.45, rx + 0.45, Math.min(a.z, b.z), Math.max(a.z, b.z), Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
          });
        }
      }

      // Iconic Cable-Stayed Pylon Towers along each Mega-Bridge (batched into InstancedMeshes)
      const towerFracs = span >= 900 ? [0.32, 0.68] : [0.5];
      const pylonH = span >= 900 ? 78 : 62;
      towerFracs.forEach((f) => {
        const tp = cfg.start + span * f;
        [-13.4, 13.4].forEach((off) => {
          const lx = cfg.axis === "x" ? tp : cfg.coord + off;
          const lz = cfg.axis === "x" ? cfg.coord + off : tp;
          _cbMat4.compose(_cbPos.set(lx, pylonH * 0.5 - 4, lz), _cbQuat.identity(), _cbScale.set(2.8, pylonH, 3.2));
          extraBridgePylonMatrices.push(_cbMat4.clone());
          addAABB(lx - 1.5, lx + 1.5, lz - 1.7, lz + 1.7, -4, pylonH, false);

          for (let k = -3; k <= 3; k++) {
            if (k === 0) continue;
            const cPos = THREE.MathUtils.clamp(tp + k * 34, cfg.start + 15, cfg.end - 15);
            const deckH = evalExtraBridge(cPos, cfg).h + 1.0;
            const bx = cfg.axis === "x" ? cPos : cfg.coord + off * 0.92;
            const bz = cfg.axis === "x" ? cfg.coord + off * 0.92 : cPos;
            _cbDir.set(bx - lx, deckH - (pylonH - 6), bz - lz);
            const len = _cbDir.length();
            _cbDir.divideScalar(len || 1);
            _cbQuat.setFromUnitVectors(_cbUp, _cbDir);
            _cbPos.set((lx + bx) * 0.5, (pylonH - 6 + deckH) * 0.5, (lz + bz) * 0.5);
            _cbMat4.compose(_cbPos, _cbQuat, _cbScale.set(1, len, 1));
            extraBridgeCableMatrices.push(_cbMat4.clone());
          }
        });

        const cx = cfg.axis === "x" ? tp : cfg.coord;
        const cz = cfg.axis === "x" ? cfg.coord : tp;
        _cbMat4.compose(
          _cbPos.set(cx, pylonH - 5, cz),
          _cbQuat.identity(),
          cfg.axis === "x" ? _cbScale.set(2.6, 2.5, 29.4) : _cbScale.set(29.4, 2.5, 2.6)
        );
        extraBridgePylonMatrices.push(_cbMat4.clone());

        _cbMat4.compose(
          _cbPos.set(cx, pylonH - 3.3, cz),
          _cbQuat.identity(),
          cfg.axis === "x" ? _cbScale.set(0.7, 0.7, 27.0) : _cbScale.set(27.0, 0.7, 0.7)
        );
        extraBridgeNeonMatrices.push(_cbMat4.clone());
      });
    });

    if (extraBridgePylonMatrices.length) {
      const pInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), apexiaPylonMat, extraBridgePylonMatrices.length);
      extraBridgePylonMatrices.forEach((m, i) => pInst.setMatrixAt(i, m));
      pInst.instanceMatrix.needsUpdate = true;
      pInst.updateMatrix();
      pInst.matrixAutoUpdate = false;
      scene.add(pInst);
    }
    if (extraBridgeNeonMatrices.length) {
      const nInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), neonMaterials[3], extraBridgeNeonMatrices.length);
      extraBridgeNeonMatrices.forEach((m, i) => nInst.setMatrixAt(i, m));
      nInst.instanceMatrix.needsUpdate = true;
      nInst.updateMatrix();
      nInst.matrixAutoUpdate = false;
      scene.add(nInst);
    }
    if (extraBridgeCableMatrices.length) {
      const cInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 6), cableMat, extraBridgeCableMatrices.length);
      extraBridgeCableMatrices.forEach((m, i) => cInst.setMatrixAt(i, m));
      cInst.instanceMatrix.needsUpdate = true;
      cInst.updateMatrix();
      cInst.matrixAutoUpdate = false;
      scene.add(cInst);
    }

    // =========================================================================
    // 7C. MULTI-LEVEL URBAN SKYWAYS (WITH CLEAN MERGE OPENINGS FOR DIVERSIONS)
    // =========================================================================
    function buildUrbanSkyway(cfg) {
      const totalSpan = cfg.rampDownEnd - cfg.rampUpStart;
      const segs = Math.max(40, Math.round(totalSpan / 9));
      const samples = [];

      for (let i = 0; i <= segs; i++) {
        const c = cfg.rampUpStart + (i / segs) * totalSpan;
        const { h, slope } = evalSkywayDeck(c, cfg);
        const nLen = Math.hypot(slope, 1);
        if (cfg.axis === "x") {
          samples.push({ x: c, y: h, z: cfg.coord, rx: 0, rz: 1, nx: -slope / nLen, ny: 1 / nLen, nz: 0 });
        } else {
          samples.push({ x: cfg.coord, y: h, z: c, rx: -1, rz: 0, nx: 0, ny: 1 / nLen, nz: -slope / nLen });
        }
      }

      roadGroup.add(buildElevatedRibbon(samples, cfg.halfW, roadMatBridge));
      if (cfg.axis === "x") {
        roadSegments.push({ x1: cfg.rampUpStart, z1: cfg.coord, x2: cfg.rampDownEnd, z2: cfg.coord, w: cfg.halfW * 2, kind: "viaduct" });
      } else {
        roadSegments.push({ x1: cfg.coord, z1: cfg.rampUpStart, x2: cfg.coord, z2: cfg.rampDownEnd, w: cfg.halfW * 2, kind: "viaduct" });
      }

      for (let i = 0; i < segs; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        const pierTop = Math.min(a.y, b.y) - 1.35;

        if (cfg.axis === "x") {
          const segLen = Math.hypot(b.x - a.x, b.y - a.y);
          const pitch = Math.atan2(b.y - a.y, b.x - a.x);

          pushOriented(girderBatch, mx, my - 1.12, cfg.coord, segLen + 0.35, 1.7, cfg.halfW * 2 + 1.6, 0, 0, pitch);
          if (my > 5.0) {
            [-1, 1].forEach((side) => {
              const nz = cfg.coord + side * (cfg.halfW + 0.9);
              if (!isMergeOpen(mx, nz, my, side)) {
                pushOriented(skywayNeonBatch, mx, my - 0.65, nz, segLen + 0.2, 0.28, 0.22, 0, 0, pitch);
              }
            });
          }

          if (i % 2 === 0) catsEyeAmberBatch.push({ x: mx, y: my + 0.08, z: cfg.coord });
          if (i % 6 === 2) {
            const lampZ = cfg.coord - (cfg.halfW + 0.78);
            if (!isMergeOpen(mx, lampZ, my, 0)) {
              highwayLampBatch.push({ x: mx, y: my, z: lampZ, rotY: 0 });
            }
            if (pierTop > 4.0) {
              [-1, 1].forEach((side) => {
                const pz = cfg.coord + side * (cfg.halfW + 0.85);
                if (isMergeOpen(mx, pz, my, 0) || isOnFlatRoad(mx, pz)) return;
                pushOriented(pierBatch, mx, (pierTop - 3.0) * 0.5, pz, 1.1, pierTop + 3.0, 1.1);
                addCircleCollider(mx, pz, 0.7, -2, pierTop, false);
              });
            }
          }

          [-1, 1].forEach((side) => {
            const rz = cfg.coord + side * (cfg.halfW + 0.48);
            if (isMergeOpen(mx, rz, my, side)) return;
            pushOriented(barrierBatch, mx, my + 0.52, rz, segLen + 0.25, 1.04, 0.78, 0, 0, pitch);
            pushOriented(railBatch, mx, my + 1.24, rz, segLen + 0.25, 0.2, 0.2, 0, 0, pitch);
            addAABB(Math.min(a.x, b.x), Math.max(a.x, b.x), rz - 0.45, rz + 0.45, Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.4, false);
          });
        } else {
          const segLen = Math.hypot(b.z - a.z, b.y - a.y);
          const pitch = -Math.atan2(b.y - a.y, b.z - a.z);

          pushOriented(girderBatch, cfg.coord, my - 1.12, mz, cfg.halfW * 2 + 1.6, 1.7, segLen + 0.35, pitch, 0, 0);
          if (my > 5.0) {
            [-1, 1].forEach((side) => {
              const nx = cfg.coord + side * (cfg.halfW + 0.9);
              if (!isMergeOpen(nx, mz, my, side)) {
                pushOriented(skywayNeonBatch, nx, my - 0.65, mz, 0.22, 0.28, segLen + 0.2, pitch, 0, 0);
              }
            });
          }

          if (i % 2 === 0) catsEyeAmberBatch.push({ x: cfg.coord, y: my + 0.08, z: mz });
          if (i % 6 === 2) {
            const lampX = cfg.coord + (cfg.halfW + 0.78);
            if (!isMergeOpen(lampX, mz, my, 0)) {
              highwayLampBatch.push({ x: lampX, y: my, z: mz, rotY: -Math.PI / 2 });
            }
            if (pierTop > 4.0 && Math.abs(mz - SKYWAY_EW.coord) > 18) {
              [-1, 1].forEach((side) => {
                const px = cfg.coord + side * (cfg.halfW + 0.85);
                if (isMergeOpen(px, mz, my, 0) || isOnFlatRoad(px, mz)) return;
                pushOriented(pierBatch, px, (pierTop - 3.0) * 0.5, mz, 1.1, pierTop + 3.0, 1.1);
                addCircleCollider(px, mz, 0.7, -2, pierTop, false);
              });
            }
          }

          [-1, 1].forEach((side) => {
            const rx = cfg.coord + side * (cfg.halfW + 0.48);
            if (isMergeOpen(rx, mz, my, side)) return;
            pushOriented(barrierBatch, rx, my + 0.52, mz, 0.78, 1.04, segLen + 0.25, pitch, 0, 0);
            pushOriented(railBatch, rx, my + 1.24, mz, 0.2, 0.2, segLen + 0.25, pitch, 0, 0);
            addAABB(rx - 0.45, rx + 0.45, Math.min(a.z, b.z), Math.max(a.z, b.z), Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.4, false);
          });
        }
      }
    }

    buildUrbanSkyway(SKYWAY_EW);
    buildUrbanSkyway(SKYWAY_NS);
    buildUrbanSkyway(SKYWAY_SOLARA);

    // =========================================================================
    // 8. ALPINE RIDGE MOUNTAIN TUNNEL (4-LANE BORE, 100% CLEAR OVERHEAD ARCH)
    // =========================================================================
    const tunnelConcreteMat = new THREE.MeshStandardMaterial({
      color: 0x454d59,
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const tunnelRibMat = new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.82, metalness: 0.15 });
    const tunnelPortalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
    const tunnelStripMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xfdba74, emissiveIntensity: 3.2 });
    const tunnelSignMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 2.6 });
    const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.4 });

    const tunnelLen = TUNNEL.startZ - TUNNEL.endZ;
    const tunnelMidZ = (TUNNEL.startZ + TUNNEL.endZ) * 0.5;

    const archGeo = new THREE.CylinderGeometry(12.6, 12.6, tunnelLen, 26, 1, true, -Math.PI / 2, Math.PI);
    archGeo.rotateX(-Math.PI / 2);
    const tunnelShell = new THREE.Mesh(archGeo, tunnelConcreteMat);
    tunnelShell.position.set(0, 0, tunnelMidZ);
    scene.add(tunnelShell);

    const ribCount = Math.floor(tunnelLen / 28);
    const ribInst = new THREE.InstancedMesh(new THREE.TorusGeometry(12.3, 0.3, 6, 22, Math.PI), tunnelRibMat, ribCount);
    const stripInst = new THREE.InstancedMesh(new THREE.BoxGeometry(5.0, 0.34, 3.8), tunnelStripMat, ribCount);
    const reflInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.45, 0.9), reflectorMat, ribCount * 2);

    for (let i = 0; i < ribCount; i++) {
      const rz = TUNNEL.startZ - 16 - i * 28;
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);

      dummy.position.set(0, 0, rz);
      dummy.updateMatrix();
      ribInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, 11.85, rz);
      dummy.updateMatrix();
      stripInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(-11.15, 1.35, rz);
      dummy.updateMatrix();
      reflInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(11.15, 1.35, rz);
      dummy.updateMatrix();
      reflInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      catsEyeAmberBatch.push({ x: 0, y: 0.08, z: rz });
    }
    ribInst.instanceMatrix.needsUpdate = true;
    stripInst.instanceMatrix.needsUpdate = true;
    reflInst.instanceMatrix.needsUpdate = true;
    scene.add(ribInst);
    scene.add(stripInst);
    scene.add(reflInst);

    [-11.85, 11.85].forEach((wx) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, tunnelLen), tunnelPortalMat);
      curb.position.set(wx, 0.75, tunnelMidZ);
      scene.add(curb);
      addAABB(wx - 0.6, wx + 0.6, TUNNEL.endZ, TUNNEL.startZ, -2, 14, false);
    });

    [TUNNEL.startZ, TUNNEL.endZ].forEach((pz) => {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(48, 9.2, 4.6), tunnelPortalMat);
      lintel.position.set(0, 17.1, pz);
      scene.add(lintel);

      [-18.0, 18.0].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 21.8, 5.6), tunnelPortalMat);
        pillar.position.set(px, 10.9, pz);
        scene.add(pillar);
        addAABB(px - 5.4, px + 5.4, pz - 2.8, pz + 2.8, -2, 22, false);
      });

      const sign = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.3, 0.45), tunnelSignMat);
      sign.position.set(0, 12.9, pz + (pz === TUNNEL.startZ ? 2.4 : -2.4));
      scene.add(sign);
    });

    const sculptedMountainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: false,
    });

    function createSculptedMountainMesh(rad, height, seedX, seedZ, hasSnow = true) {
      const geo = new THREE.ConeGeometry(rad, height, 28, 12, false);
      geo.translate(0, height * 0.5, 0);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cLow = new THREE.Color(0x283e2c);
      const cRock = new THREE.Color(0x474f5c);
      const cSlate = new THREE.Color(0x2e3540);
      const cSnow = new THREE.Color(0xeef4fa);
      const cTmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const hNorm = THREE.MathUtils.clamp(vy / Math.max(1, height), 0, 1);
        const ang = Math.atan2(vz, vx);
        const rCur = Math.hypot(vx, vz);

        if (rCur > 0.05) {
          // Multi-frequency rocky ridges & eroded gullies (tapers cleanly at peak & base)
          const n1 = noise2DJS((vx + seedX) * 0.016, (vz + seedZ) * 0.016);
          const n2 = noise2DJS((vx - seedZ) * 0.042 + 7.1, (vz + seedX) * 0.042 - 3.4);
          const ridge = 1.0 - Math.abs(n1 * 2.0 - 1.0);
          const gully = Math.sin(ang * 5.0 + hNorm * 3.8 + seedX * 0.05) * 0.14
                      + Math.cos(ang * 9.0 - hNorm * 5.2 + seedZ * 0.04) * 0.07;
          const profileEnv = Math.sin(hNorm * Math.PI * 0.92);
          const rScale = 1.0 + (ridge * 0.34 - 0.14 + (n2 - 0.5) * 0.22 + gully) * profileEnv;
          vx *= rScale;
          vz *= rScale;
          vy += (ridge - 0.5) * height * 0.09 * Math.sin(hNorm * Math.PI);
          pos.setXYZ(i, vx, Math.max(0, vy), vz);
        }

        // Organic altitude + noise-modulated snowline, slate cliffs & alpine pine foothills
        const snowNoise = (noise2DJS((vx + seedX) * 0.028, (vz + seedZ) * 0.028) - 0.5) * 0.22;
        const rockMix = smoothstep(0.08, 0.34, hNorm + snowNoise * 0.5);
        cTmp.copy(cLow).lerp(cRock, rockMix);
        const strata = noise2DJS(vy * 0.06 + seedX * 0.01, ang * 2.5);
        cTmp.lerp(cSlate, strata * 0.38);

        if (hasSnow) {
          const snowBlend = smoothstep(0.56, 0.80, hNorm + snowNoise);
          cTmp.lerp(cSnow, snowBlend);
        }
        colors[i * 3] = cTmp.r;
        colors[i * 3 + 1] = cTmp.g;
        colors[i * 3 + 2] = cTmp.b;
      }

      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, sculptedMountainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    // Keep solid mountain flank colliders beside the Alpine Tunnel (no ugly flat rock boxes!)
    [-74.5, 74.5].forEach((cx) => {
      addAABB(cx - 60, cx + 60, TUNNEL.endZ + 3, TUNNEL.startZ - 3, -2, 46, false);
    });

    // Solid sculpted rocky mountain embankment sealing both tunnel flanks & over-tunnel ridge saddle
    (() => {
      const rockRidgeMat = new THREE.MeshStandardMaterial({ color: 0x323b46, roughness: 0.94, metalness: 0.04, flatShading: true });
      const ridgeLen = TUNNEL.startZ - TUNNEL.endZ - 5.2;
      const ridgeMidZ = (TUNNEL.startZ + TUNNEL.endZ) * 0.5;
      [-1, 1].forEach((side) => {
        const flankGeo = new THREE.BoxGeometry(108, 34, ridgeLen, 10, 6, 28);
        const fp = flankGeo.attributes.position;
        for (let i = 0; i < fp.count; i++) {
          let lx = fp.getX(i);
          let ly = fp.getY(i);
          let lz = fp.getZ(i);
          const hT = THREE.MathUtils.clamp((ly + 17) / 34, 0, 1);
          const outerT = THREE.MathUtils.clamp((lx * side + 54) / 108, 0, 1);
          const endT = THREE.MathUtils.clamp(Math.abs(lz) / (ridgeLen * 0.5), 0, 1);
          const n = noise2DJS((lx + side * 68) * 0.035, (lz + ridgeMidZ) * 0.028);
          // Natural angled cliff slope tapering inward with height and sloping gently at portals & outer shoreline
          if (hT > 0.08) {
            const slopeBack = Math.pow(endT, 2.2) * (1.0 - (1.0 - outerT) * 0.55);
            lz *= 1.0 - hT * 0.055 * (1.0 - (1.0 - outerT) * 0.6);
            lx -= side * outerT * hT * 26.0;
            const targetH = 34.0 * (1.0 - outerT * 0.74) * (1.0 - slopeBack * 0.58) + (n - 0.5) * 8.5 * (1.0 - endT * 0.5);
            ly = -17.0 + hT * Math.max(4.0, targetH);
          }
          fp.setXYZ(i, lx, ly, lz);
        }
        flankGeo.computeVertexNormals();
        const flank = new THREE.Mesh(flankGeo, rockRidgeMat);
        flank.position.set(side * (13.4 + 54), 10.5, ridgeMidZ);
        scene.add(flank);
      });
      // Solid rock saddle roof over the tunnel arch (y = 13.0..28.5, x = -24..+24)
      const capGeo = new THREE.BoxGeometry(46, 15.5, ridgeLen, 6, 3, 24);
      const cp = capGeo.attributes.position;
      for (let i = 0; i < cp.count; i++) {
        let lx = cp.getX(i);
        let ly = cp.getY(i);
        let lz = cp.getZ(i);
        const endT = THREE.MathUtils.clamp(Math.abs(lz) / (ridgeLen * 0.5), 0, 1);
        if (ly > 0) {
          const archDrop = 1.0 - Math.pow(Math.abs(lx) / 23, 2) * 0.45;
          const n = noise2DJS(lx * 0.04, (lz + ridgeMidZ) * 0.022);
          ly = ly * archDrop * (1.0 - Math.pow(endT, 4) * 0.35) + (n - 0.5) * 5.0 * (1.0 - endT * 0.8);
        }
        cp.setXYZ(i, lx, ly, lz);
      }
      capGeo.computeVertexNormals();
      const cap = new THREE.Mesh(capGeo, rockRidgeMat);
      cap.position.set(0, 20.6, ridgeMidZ);
      scene.add(cap);
    })();

    const peakData = [
      { x: -135, z: -470, r: 84, h: 128 },
      { x: 138, z: -475, r: 84, h: 136 },
      { x: -178, z: -585, r: 108, h: 174 },
      { x: 182, z: -595, r: 108, h: 182 },
      { x: -134, z: -745, r: 84, h: 130 },
      { x: 138, z: -740, r: 84, h: 138 },
      // Center peaks sit cleanly on top of the solid ridge saddle (no overhang past tunnel portals!)
      { x: 0, z: -495, r: 78, h: 118, yBase: 14.5 },
      { x: 0, z: -610, r: 92, h: 158, yBase: 14.5 },
      { x: 0, z: -725, r: 78, h: 122, yBase: 14.5 },
      { x: -260, z: -555, r: 104, h: 124 },
      { x: 264, z: -565, r: 104, h: 130 },
      { x: -248, z: -710, r: 98, h: 114 },
      { x: 252, z: -705, r: 98, h: 118 },
      { x: -82, z: -435, r: 46, h: 58, noSnow: true },
      { x: 84, z: -435, r: 46, h: 60, noSnow: true },
      { x: -82, z: -785, r: 46, h: 56, noSnow: true },
      { x: 84, z: -785, r: 46, h: 58, noSnow: true },
    ];

    peakData.forEach((pk) => {
      const yBase = pk.yBase !== undefined ? pk.yBase : -5.5;
      const mtn = createSculptedMountainMesh(pk.r, pk.h, pk.x, pk.z, !pk.noSnow && pk.h > 105);
      mtn.position.set(pk.x, yBase, pk.z);
      scene.add(mtn);

      if (!pk.yBase && Math.abs(pk.x) > 55) {
        addCircleCollider(pk.x, pk.z, Math.min(pk.r * 0.68, Math.abs(pk.x) - 20), -2, 160, false);
      }
    });

    // =========================================================================
    // 9. NE COASTAL VIADUCT HIGHWAY (CLEAN OPEN Y-SPLIT INTO SOLARA SKYWAY)
    // =========================================================================
    const eastSegs = 28;
    const eastSamples = [];
    for (let i = 0; i <= eastSegs; i++) {
      const x = VIADUCT.eastStartX + (i / eastSegs) * (VIADUCT.curveCX - VIADUCT.eastStartX);
      const { h, dhdx } = evalEastViaduct(x);
      const nLen = Math.hypot(dhdx, 1);
      eastSamples.push({ x, y: h, z: -1140, rx: 0, rz: 1, nx: -dhdx / nLen, ny: 1 / nLen, nz: 0 });
    }
    roadGroup.add(buildElevatedRibbon(eastSamples, VIADUCT.halfW, roadMatBridge));
    roadSegments.push({ x1: VIADUCT.eastStartX, z1: -1140, x2: VIADUCT.curveCX, z2: -1140, w: HIGHWAY_WIDTH, kind: "viaduct" });

    for (let i = 0; i < eastSegs; i++) {
      const a = eastSamples[i];
      const b = eastSamples[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const pitch = Math.atan2(b.y - a.y, b.x - a.x);

      pushOriented(girderBatch, mx, my - 1.2, -1140, segLen + 0.4, 1.8, HIGHWAY_WIDTH + 1.8, 0, 0, pitch);
      catsEyeAmberBatch.push({ x: mx, y: my + 0.08, z: -1140 });
      catsEyeWhiteBatch.push({ x: mx, y: my + 0.08, z: -1140 - (VIADUCT.halfW - 0.8) });
      catsEyeWhiteBatch.push({ x: mx, y: my + 0.08, z: -1140 + (VIADUCT.halfW - 0.8) });

      if (i % 3 === 1) {
        const ePierTop = Math.min(a.y, b.y) - 1.35;
        if (ePierTop > 1.5) {
          pushOriented(pierBatch, mx, (ePierTop - 4) * 0.5, -1140, 2.4, ePierTop + 4, 2.4);
          addCircleCollider(mx, -1140, 1.5, -2, ePierTop, false);
        }
        highwayLampBatch.push({ x: mx, y: my, z: -1140 - (VIADUCT.halfW + 0.8), rotY: 0 });
      }

      [-1, 1].forEach((side) => {
        const rz = -1140 + side * (VIADUCT.halfW + 0.5);
        pushOriented(barrierBatch, mx, my + 0.52, rz, segLen + 0.25, 1.05, 0.8, 0, 0, pitch);
        pushOriented(railBatch, mx, my + 1.28, rz, segLen + 0.25, 0.2, 0.22, 0, 0, pitch);
        addAABB(Math.min(a.x, b.x), Math.max(a.x, b.x), rz - 0.45, rz + 0.45, Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
      });
    }

    const curveSegs = 22;
    const curveSamples = [];
    for (let i = 0; i <= curveSegs; i++) {
      const ang = -Math.PI * 0.5 + (i / curveSegs) * (Math.PI * 0.5);
      const x = VIADUCT.curveCX + Math.cos(ang) * VIADUCT.curveR;
      const z = VIADUCT.curveCZ + Math.sin(ang) * VIADUCT.curveR;
      curveSamples.push({ x, y: VIADUCT.deckH, z, rx: -Math.cos(ang), rz: -Math.sin(ang), nx: 0, ny: 1, nz: 0 });
    }
    roadGroup.add(buildElevatedRibbon(curveSamples, VIADUCT.halfW, roadMatBridge));

    for (let i = 0; i < curveSegs; i++) {
      const a = curveSamples[i];
      const b = curveSamples[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const segLen = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);

      roadSegments.push({ x1: a.x, z1: a.z, x2: b.x, z2: b.z, w: HIGHWAY_WIDTH, kind: "viaduct" });
      pushOriented(girderBatch, mx, VIADUCT.deckH - 1.2, mz, HIGHWAY_WIDTH + 1.8, 1.8, segLen + 0.8, 0, yaw, 0);

      const midAng = -Math.PI * 0.5 + ((i + 0.5) / curveSegs) * (Math.PI * 0.5);
      catsEyeAmberBatch.push({ x: mx, y: VIADUCT.deckH + 0.08, z: mz });
      catsEyeWhiteBatch.push({
        x: VIADUCT.curveCX + Math.cos(midAng) * (VIADUCT.curveR + VIADUCT.halfW - 0.8),
        y: VIADUCT.deckH + 0.08,
        z: VIADUCT.curveCZ + Math.sin(midAng) * (VIADUCT.curveR + VIADUCT.halfW - 0.8),
      });

      if (i % 3 === 1) {
        const cPierTop = VIADUCT.deckH - 1.35;
        if (isOnFlatRoad(mx, mz) || Math.abs(mx - 1280) < 16) {
          [-1, 1].forEach((side) => {
            const sr = VIADUCT.curveR + side * (VIADUCT.halfW + 1.35);
            const sx = VIADUCT.curveCX + Math.cos(midAng) * sr;
            const sz = VIADUCT.curveCZ + Math.sin(midAng) * sr;
            if (isOnFlatRoad(sx, sz)) return;
            pushOriented(pierBatch, sx, (cPierTop - 3) * 0.5, sz, 1.2, cPierTop + 3, 1.2);
            addCircleCollider(sx, sz, 0.85, -2, cPierTop, false);
          });
        } else {
          pushOriented(pierBatch, mx, (cPierTop - 4) * 0.5, mz, 2.4, cPierTop + 4, 2.4);
          addCircleCollider(mx, mz, 1.5, -2, cPierTop, false);
        }
        if (i >= 7) {
          const outerR = VIADUCT.curveR + VIADUCT.halfW + 0.8;
          highwayLampBatch.push({
            x: VIADUCT.curveCX + Math.cos(midAng) * outerR,
            y: VIADUCT.deckH,
            z: VIADUCT.curveCZ + Math.sin(midAng) * outerR,
            rotY: -midAng - Math.PI * 0.5,
          });
        }
      }

      [-1, 1].forEach((side) => {
        if (side === 1 && i < 9) return;
        const rr = VIADUCT.curveR + side * (VIADUCT.halfW + 0.5);
        const gx = VIADUCT.curveCX + Math.cos(midAng) * rr;
        const gz = VIADUCT.curveCZ + Math.sin(midAng) * rr;
        const railLen = (rr / VIADUCT.curveR) * segLen + 0.35;

        pushOriented(barrierBatch, gx, VIADUCT.deckH + 0.52, gz, 0.8, 1.05, railLen, 0, yaw, 0);
        pushOriented(railBatch, gx, VIADUCT.deckH + 1.28, gz, 0.22, 0.2, railLen, 0, yaw, 0);
        addOBB(gx, gz, 0.5, railLen * 0.5, yaw, VIADUCT.deckH - 1.5, VIADUCT.deckH + 3.5);
      });
    }

    const southSegs = 26;
    const southSamples = [];
    for (let i = 0; i <= southSegs; i++) {
      const z = VIADUCT.curveCZ + (i / southSegs) * (VIADUCT.southEndZ - VIADUCT.curveCZ);
      const { h, dhdz } = evalSouthViaduct(z);
      const nLen = Math.hypot(dhdz, 1);
      southSamples.push({ x: 1280, y: h, z, rx: -1, rz: 0, nx: 0, ny: 1 / nLen, nz: -dhdz / nLen });
    }
    roadGroup.add(buildElevatedRibbon(southSamples, VIADUCT.halfW, roadMatBridge));
    roadSegments.push({ x1: 1280, z1: VIADUCT.curveCZ, x2: 1280, z2: VIADUCT.southEndZ, w: HIGHWAY_WIDTH, kind: "viaduct" });

    for (let i = 0; i < southSegs; i++) {
      const a = southSamples[i];
      const b = southSamples[i + 1];
      const mz = (a.z + b.z) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const segLen = Math.hypot(b.z - a.z, b.y - a.y);
      const pitch = -Math.atan2(b.y - a.y, b.z - a.z);

      pushOriented(girderBatch, 1280, my - 1.2, mz, HIGHWAY_WIDTH + 1.8, 1.8, segLen + 0.4, pitch, 0, 0);
      catsEyeAmberBatch.push({ x: 1280, y: my + 0.08, z: mz });
      catsEyeWhiteBatch.push({ x: 1280 - (VIADUCT.halfW - 0.8), y: my + 0.08, z: mz });
      catsEyeWhiteBatch.push({ x: 1280 + (VIADUCT.halfW - 0.8), y: my + 0.08, z: mz });

      if (i % 3 === 1) {
        const sPierTop = Math.min(a.y, b.y) - 1.35;
        const inSolaraCross = Math.abs(mz + 960) < 16 || Math.abs(mz + 840) < 13;
        if (sPierTop > 1.5 && mz < -780 && !inSolaraCross) {
          [-1, 1].forEach((side) => {
            const px = 1280 + side * (VIADUCT.halfW + 1.35);
            pushOriented(pierBatch, px, (sPierTop - 3) * 0.5, mz, 1.2, sPierTop + 3, 1.2);
            addCircleCollider(px, mz, 0.85, -2, sPierTop, false);
          });
        } else if (sPierTop > 1.5 && mz >= -780) {
          pushOriented(pierBatch, 1280, (sPierTop - 4) * 0.5, mz, 2.4, sPierTop + 4, 2.4);
          addCircleCollider(1280, mz, 1.5, -2, sPierTop, false);
        }
        highwayLampBatch.push({ x: 1280 + (VIADUCT.halfW + 0.8), y: my, z: mz, rotY: -Math.PI / 2 });
      }

      [-1, 1].forEach((side) => {
        const rx = 1280 + side * (VIADUCT.halfW + 0.5);
        pushOriented(barrierBatch, rx, my + 0.52, mz, 0.8, 1.05, segLen + 0.25, pitch, 0, 0);
        pushOriented(railBatch, rx, my + 1.28, mz, 0.22, 0.2, segLen + 0.25, pitch, 0, 0);
        addAABB(rx - 0.45, rx + 0.45, Math.min(a.z, b.z), Math.max(a.z, b.z), Math.min(a.y, b.y) - 1.5, Math.max(a.y, b.y) + 3.5, false);
      });
    }

    const structBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const structCylGeo = new THREE.CylinderGeometry(0.85, 1.0, 1, 8);

    function flushOrientedInst(geo, mat, list, targetParent, castShadow = false) {
      if (!list.length) return null;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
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
      targetParent.add(inst);
      return inst;
    }

    flushOrientedInst(structBoxGeo, bridgeDeckUndersideMat, girderBatch, bridgeUndersideGroup, false);
    flushOrientedInst(structBoxGeo, jerseyBarrierMat, barrierBatch, scene, false);
    flushOrientedInst(structBoxGeo, steelRailMat, railBatch, scene, false);
    flushOrientedInst(structCylGeo, pierMat, pierBatch, scene, true);
    flushOrientedInst(structBoxGeo, neonMaterials[0], skywayNeonBatch, scene, false);

    // =========================================================================
    // 9B. APEXIA GRAND PRIX CIRCUIT (GRADE 1 TRACK, KERBS, PITS & GRANDSTANDS)
    // =========================================================================
    const CIRCUIT_HALF_W = 9.2;
    const circuitCtrlPts = [
      new THREE.Vector3(460, 0, 830),
      new THREE.Vector3(460, 0, 980),
      new THREE.Vector3(460, 0, 1150),
      new THREE.Vector3(460, 0, 1315),
      new THREE.Vector3(520, 0, 1405),
      new THREE.Vector3(655, 0, 1418),
      new THREE.Vector3(805, 0, 1398),
      new THREE.Vector3(915, 0, 1318),
      new THREE.Vector3(1045, 0, 1388),
      new THREE.Vector3(1195, 0, 1322),
      new THREE.Vector3(1345, 0, 1406),
      new THREE.Vector3(1495, 0, 1372),
      new THREE.Vector3(1545, 0, 1235),
      new THREE.Vector3(1460, 0, 1125),
      new THREE.Vector3(1275, 0, 1142),
      new THREE.Vector3(1135, 0, 1055),
      new THREE.Vector3(1245, 0, 965),
      new THREE.Vector3(1445, 0, 948),
      new THREE.Vector3(1532, 0, 855),
      new THREE.Vector3(1430, 0, 755),
      new THREE.Vector3(1180, 0, 755),
      new THREE.Vector3(880, 0, 755),
      new THREE.Vector3(605, 0, 755),
      new THREE.Vector3(492, 0, 770),
    ];

    const circuitCurve = new THREE.CatmullRomCurve3(circuitCtrlPts, true, "centripetal", 0.5);
    const CIRCUIT_SEGS = 280;
    const circuitSamples = [];
    let circuitTotalLen = 0;

    for (let i = 0; i <= CIRCUIT_SEGS; i++) {
      const u = (i % CIRCUIT_SEGS) / CIRCUIT_SEGS;
      const pt = circuitCurve.getPointAt(u);
      const tan = circuitCurve.getTangentAt(u).normalize();
      if (i > 0) {
        const prev = circuitSamples[i - 1];
        circuitTotalLen += Math.hypot(pt.x - prev.x, pt.z - prev.z);
      }
      const rx = -tan.z;
      const rz = tan.x;
      circuitSamples.push({
        x: pt.x, y: 0.02, z: pt.z,
        tx: tan.x, tz: tan.z,
        rx, rz,
        nx: 0, ny: 1, nz: 0,
        dist: circuitTotalLen,
      });
    }

    roadGroup.add(buildElevatedRibbon(circuitSamples, CIRCUIT_HALF_W, roadMatCircuit));
    const circuitShadowMesh = buildElevatedRibbon(circuitSamples, CIRCUIT_HALF_W, roadShadowMat);
    circuitShadowMesh.position.y = 0.022;
    circuitShadowMesh.receiveShadow = true;
    roadShadowGroup.add(circuitShadowMesh);

    for (let i = 0; i < CIRCUIT_SEGS; i += 2) {
      const a = circuitSamples[i];
      const b = circuitSamples[Math.min(CIRCUIT_SEGS, i + 2)];
      roadSegments.push({ x1: a.x, z1: a.z, x2: b.x, z2: b.z, w: CIRCUIT_HALF_W * 2, kind: "circuit" });
    }

    const kerbRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52 });
    const kerbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
    const barrierRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 });
    const barrierWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 });

    const kerbRedBatch = [];
    const kerbWhiteBatch = [];
    const barRedBatch = [];
    const barWhiteBatch = [];

    for (let i = 0; i < CIRCUIT_SEGS; i++) {
      const a = circuitSamples[i];
      const b = circuitSamples[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      const isRed = i % 2 === 0;

      [-1, 1].forEach((side) => {
        const kx = mx + a.rx * side * (CIRCUIT_HALF_W + 0.85);
        const kz = mz + a.rz * side * (CIRCUIT_HALF_W + 0.85);
        const inWestGate = kx < 458 && kz > 922 && kz < 978;
        const inNorthGate = kz < 752 && kx > 1254 && kx < 1306;

        if (!inWestGate && !inNorthGate) {
          (isRed ? kerbRedBatch : kerbWhiteBatch).push({
            x: kx, y: 0.075, z: kz, sx: 1.75, sy: 0.11, sz: segLen + 0.35, ry: yaw,
          });
        }

        const bx = mx + a.rx * side * (CIRCUIT_HALF_W + 5.6);
        const bz = mz + a.rz * side * (CIRCUIT_HALF_W + 5.6);
        const barInWestGate = bx < 458 && bz > 916 && bz < 984;
        const barInNorthGate = bz < 754 && bx > 1250 && bx < 1310;

        if (!barInWestGate && !barInNorthGate) {
          (isRed ? barRedBatch : barWhiteBatch).push({
            x: bx, y: 0.62, z: bz, sx: 0.9, sy: 1.24, sz: segLen + 0.55, ry: yaw,
          });
          addOBB(bx, bz, 0.55, segLen * 0.5 + 0.25, yaw, -1, 3.0);
        }
      });
    }

    const gpUnitBox = new THREE.BoxGeometry(1, 1, 1);
    function addSimpleInst(geo, mat, list, castShadow = false) {
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.castShadow = castShadow;
      inst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
    }

    addSimpleInst(gpUnitBox, kerbRedMat, kerbRedBatch, false);
    addSimpleInst(gpUnitBox, kerbWhiteMat, kerbWhiteBatch, false);
    addSimpleInst(gpUnitBox, barrierRedMat, barRedBatch, true);
    addSimpleInst(gpUnitBox, barrierWhiteMat, barWhiteBatch, true);

    let startIdx = 0;
    let bestStartD = Infinity;
    for (let i = 0; i < CIRCUIT_SEGS; i++) {
      const d = Math.hypot(circuitSamples[i].x - 460, circuitSamples[i].z - 980);
      if (d < bestStartD) {
        bestStartD = d;
        startIdx = i;
      }
    }
    const startDist = circuitSamples[startIdx].dist;
    const s1Dist = (startDist + circuitTotalLen * 0.34) % circuitTotalLen;
    const s2Dist = (startDist + circuitTotalLen * 0.67) % circuitTotalLen;

    function getCircuitSampleAtDist(targetDist) {
      const d = ((targetDist % circuitTotalLen) + circuitTotalLen) % circuitTotalLen;
      for (let i = 0; i < CIRCUIT_SEGS; i++) {
        if (circuitSamples[i].dist >= d) return circuitSamples[i];
      }
      return circuitSamples[0];
    }

    const checkCanvas = document.createElement("canvas");
    checkCanvas.width = 512;
    checkCanvas.height = 128;
    const cctx = checkCanvas.getContext("2d");
    for (let cy = 0; cy < 4; cy++) {
      for (let cx = 0; cx < 16; cx++) {
        cctx.fillStyle = (cx + cy) % 2 === 0 ? "#f8fafc" : "#0f172a";
        cctx.fillRect(cx * 32, cy * 32, 32, 32);
      }
    }
    const checkMat = new THREE.MeshStandardMaterial({ map: configureSmoothTexture(new THREE.CanvasTexture(checkCanvas)), roughness: 0.45 });
    const sfStrip = new THREE.Mesh(new THREE.PlaneGeometry(CIRCUIT_HALF_W * 2 - 1.2, 3.8), checkMat);
    sfStrip.rotation.x = -Math.PI / 2;
    sfStrip.position.set(460, 0.085, 980);
    scene.add(sfStrip);

    const gridLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let g = 0; g < 12; g++) {
      const gz = 966 - g * 8.5;
      const gx = 460 + (g % 2 === 0 ? -3.4 : 3.4);
      const boxF = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), gridLineMat);
      boxF.rotation.x = -Math.PI / 2;
      boxF.position.set(gx, 0.085, gz);
      scene.add(boxF);
    }

    const tlHousingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.35 });

    function buildCircuitArch(sample, title, accentHex, isStartGantry = false) {
      const arch = new THREE.Group();
      const span = CIRCUIT_HALF_W + 3.6;
      const yaw = Math.atan2(sample.tx, sample.tz);

      [-span, span].forEach((lx) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.6, 1.4), gantrySteelMat);
        col.position.set(lx, 5.3, 0);
        arch.add(col);
      });

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 1.4, 2.5, 1.8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 }));
      bridge.position.set(0, 9.6, 0);
      arch.add(bridge);

      const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 3.0 });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 1.5, 0.34, 1.9), accentMat);
      strip.position.set(0, 10.9, 0);
      arch.add(strip);

      const sc = document.createElement("canvas");
      sc.width = 512;
      sc.height = 96;
      const sctx = sc.getContext("2d");
      sctx.fillStyle = "#0b1120";
      sctx.fillRect(0, 0, 512, 96);
      sctx.fillStyle = "#ffffff";
      sctx.font = "bold 40px Segoe UI, sans-serif";
      sctx.textAlign = "center";
      sctx.fillText(title, 256, 62);
      const sTex = configureSmoothTexture(new THREE.CanvasTexture(sc));
      const sMat = new THREE.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.8 });
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.8, 2.0), sMat);
      banner.position.set(0, 9.6, -0.92);
      banner.rotation.y = Math.PI;
      arch.add(banner);
      const bannerBack = banner.clone();
      bannerBack.position.z = 0.92;
      bannerBack.rotation.y = 0;
      arch.add(bannerBack);

      if (isStartGantry) {
        const podGlow = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 3.6 });
        for (let p = -2; p <= 2; p++) {
          const pod = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.4), tlHousingMat);
          pod.position.set(p * 2.2, 7.6, 0);
          arch.add(pod);
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), podGlow);
          lamp.position.set(p * 2.2, 7.6, -0.22);
          arch.add(lamp);
        }
      }

      arch.position.set(sample.x, 0, sample.z);
      arch.rotation.y = yaw;
      scene.add(arch);

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      [-span, span].forEach((lx) => {
        const wx = sample.x + lx * cosY;
        const wz = sample.z - lx * sinY;
        addCircleCollider(wx, wz, 0.85, -2, 11, false);
      });
    }

    buildCircuitArch(circuitSamples[startIdx], "APEXIA GRAND PRIX", 0xef4444, true);
    buildCircuitArch(getCircuitSampleAtDist(s1Dist), "SECTOR 1 · TIMING", 0x38bdf8, false);
    buildCircuitArch(getCircuitSampleAtDist(s2Dist), "SECTOR 2 · TIMING", 0xf59e0b, false);

    const pitWallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.45 });
    const pitGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.14, metalness: 0.85 });
    const standRoofMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.3 });

    const pitBldg = new THREE.Mesh(new THREE.BoxGeometry(24, 15, 165), pitWallMat);
    pitBldg.position.set(496, 7.5, 1020);
    pitBldg.castShadow = true;
    scene.add(pitBldg);
    const pitSuiteGlass = new THREE.Mesh(new THREE.BoxGeometry(24.5, 4.2, 158), pitGlassMat);
    pitSuiteGlass.position.set(496, 10.8, 1020);
    scene.add(pitSuiteGlass);
    const pitNeon = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.7, 165.4), neonMaterials[1]);
    pitNeon.position.set(496, 15.2, 1020);
    scene.add(pitNeon);
    addAABB(484, 508, 937, 1103, -2, 16, true);

    const ctrlTower = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 5.5, 36, 12), pitWallMat);
    ctrlTower.position.set(500, 18, 1126);
    ctrlTower.castShadow = true;
    scene.add(ctrlTower);
    const ctrlDeck = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 9.2, 5.5, 12), pitGlassMat);
    ctrlDeck.position.set(500, 34, 1126);
    scene.add(ctrlDeck);
    const ctrlRing = new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.45, 8, 20), neonMaterials[0]);
    ctrlRing.rotation.x = Math.PI / 2;
    ctrlRing.position.set(500, 36.8, 1126);
    scene.add(ctrlRing);
    addCircleCollider(500, 1126, 8.2, -2, 38, true);

    function addGrandstand(x, z, len, rotY) {
      const gs = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, len), pitWallMat);
      base.position.set(0, 0.7, 0);
      base.castShadow = true;
      gs.add(base);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 11.2, len), pitWallMat);
      backWall.position.set(7.2, 5.6, 0);
      backWall.castShadow = true;
      gs.add(backWall);

      const tierCols = [0xef4444, 0xf8fafc, 0x38bdf8, 0xf59e0b];
      for (let t = 0; t < 4; t++) {
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 1.5, len - 2),
          new THREE.MeshStandardMaterial({ color: tierCols[t], roughness: 0.7 })
        );
        tier.position.set(-5.8 + t * 3.6, 2.2 + t * 2.2, 0);
        gs.add(tier);
      }

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.8, len + 2), standRoofMat);
      canopy.position.set(-1.5, 14.5, 0);
      canopy.rotation.z = 0.14;
      gs.add(canopy);

      gs.position.set(x, 0, z);
      gs.rotation.y = rotY;
      scene.add(gs);
      addOBB(x, z, 8.2, len * 0.5, rotY, -2, 16);
    }

    addGrandstand(424, 1130, 175, Math.PI);
    addGrandstand(1070, 1055, 110, Math.PI);
    addGrandstand(615, 718, 115, Math.PI / 2);

    const floodBulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 3.4 });
    [
      [434, 860], [434, 1265], [640, 1445], [960, 1422], [1345, 1435],
      [1570, 1235], [1485, 1060], [1165, 920], [1560, 845], [1220, 725], [840, 725],
    ].forEach(([fx, fz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 26, 6), gantrySteelMat);
      pole.position.set(fx, 13, fz);
      scene.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.1, 0.7), floodBulbMat);
      bank.position.set(fx, 25.5, fz);
      bank.lookAt(980, 0, 1060);
      scene.add(bank);
      addCircleCollider(fx, fz, 0.7, -2, 26, false);
    });

    function getTrackProgress(x, z) {
      if (x < 425 || x > 1585 || z < 720 || z > 1455) {
        return { onTrack: false, onTarmac: false, dist: 0, distToCenter: 999 };
      }
      let bestCoarse = 0;
      let bestCoarseSq = Infinity;
      for (let i = 0; i < CIRCUIT_SEGS; i += 7) {
        const s = circuitSamples[i];
        const dSq = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z);
        if (dSq < bestCoarseSq) {
          bestCoarseSq = dSq;
          bestCoarse = i;
        }
      }

      let bestDistSq = Infinity;
      let bestS = 0;
      for (let off = -9; off <= 9; off++) {
        const idx = (bestCoarse + off + CIRCUIT_SEGS) % CIRCUIT_SEGS;
        const a = circuitSamples[idx];
        const b = circuitSamples[idx + 1];
        const abx = b.x - a.x;
        const abz = b.z - a.z;
        const lenSq = abx * abx + abz * abz || 1;
        const t = THREE.MathUtils.clamp(((x - a.x) * abx + (z - a.z) * abz) / lenSq, 0, 1);
        const px = a.x + abx * t;
        const pz = a.z + abz * t;
        const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestS = a.dist + t * Math.sqrt(lenSq);
        }
      }
      const d = Math.sqrt(bestDistSq);
      return {
        onTrack: d <= CIRCUIT_HALF_W + 6.5,
        onTarmac: d <= CIRCUIT_HALF_W + 1.4,
        dist: bestS % circuitTotalLen,
        distToCenter: d,
      };
    }

    const circuitData = {
      name: "APEXIA GRAND PRIX CIRCUIT",
      samples: circuitSamples,
      totalLength: circuitTotalLen,
      startDist,
      s1Dist,
      s2Dist,
      getTrackProgress,
    };

    // =========================================================================
    // 9C. 6-CITY A* GPS GRAPH + HORIZONROADS COMPLEX NETWORK (4 LAYERS, CURVES, U-TURNS)
    // =========================================================================
    const gpsNodes = [];
    const gpsAdj = new Map();
    const gpsNodeIndex = new Map();

    let gpsLayersResolved = false;
    function ensureGpsNodeLayers() {
      if (gpsLayersResolved) return;
      gpsLayersResolved = true;
      for (let i = 0; i < gpsNodes.length; i++) {
        const n = gpsNodes[i];
        if (n.key.startsWith("sky_")) { n.y = 14; n.layer = "elevated"; continue; }
        if (n.key === "tun_mid") { n.y = -7; n.layer = "tunnel"; continue; }
        if (n.key.startsWith("br_")) { n.y = 6; n.layer = "bridge"; continue; }
        const s = sampleSurface(n.x, n.z, 2.5);
        n.y = s.onRoad ? s.height : 0;
        n.layer = n.y > 4.5 ? "elevated" : n.y < -3 ? "tunnel" : "ground";
      }
    }

    function addGpsNode(key, x, z) {
      if (gpsNodeIndex.has(key)) return gpsNodeIndex.get(key);
      const id = gpsNodes.length;
      const layer = key.startsWith("sky_") ? "elevated" : key === "tun_mid" ? "tunnel" : key.startsWith("br_") ? "bridge" : "ground";
      const y = layer === "elevated" ? 14 : layer === "tunnel" ? -7 : layer === "bridge" ? 6 : 0;
      gpsNodes.push({ id, key, x, z, y, layer });
      gpsAdj.set(id, []);
      gpsNodeIndex.set(key, id);
      return id;
    }

    function linkGps(k1, k2) {
      const a = gpsNodeIndex.get(k1);
      const b = gpsNodeIndex.get(k2);
      if (a === undefined || b === undefined || a === b) return;
      const dist = Math.hypot(gpsNodes[a].x - gpsNodes[b].x, gpsNodes[a].z - gpsNodes[b].z);
      gpsAdj.get(a).push({ to: b, cost: dist });
      gpsAdj.get(b).push({ to: a, cost: dist });
    }

    const navCoords = {
      m_0_n: [0, -340], m_0_240n: [0, -240], m_0_0: [0, 0], m_0_120: [0, 120], m_0_260: [0, 260], m_0_s: [0, 380],
      m_w_240n: [-260, -240], m_w_0: [-260, 0], m_w_120: [-260, 120], m_w_260: [-260, 260],
      m_mw_240n: [-130, -240], m_mw_0: [-130, 0], m_mw_120: [-130, 120],
      m_e_240n: [220, -240], m_e_0: [220, 0], m_e_60: [220, 60], m_e_120: [220, 120], m_e_260: [220, 260],
      m_ns_n: [-72, -240],
      br_w: [320, 0], br_mid: [640, 0], br_palm_div: [855, 0], br_e: [960, 0],
      p_1080_0: [1080, 0], p_1280_0: [1280, 0], p_1540_0: [1540, 0],
      p_1080_n: [1080, -280], p_1190_n: [1190, -280], p_1280_n: [1280, -280], p_1540_n: [1540, -280],
      p_1080_s: [1080, 260], p_1280_s: [1280, 260], p_1280_se: [1280, 360], p_1280_v: [1280, -380],
      tun_mid: [0, -610], pc_0_s: [0, -880], pc_0_1020: [0, -1020], pc_0_1140: [0, -1140], pc_0_1340: [0, -1340],
      pc_w_1020: [-300, -1020], pc_w_1340: [-300, -1340],
      pc_e_1020: [340, -1020], pc_e_1140: [340, -1140], pc_e_1340: [340, -1340],
      v_1: [460, -1140], v_2: [850, -1140], v_3: [1140, -1140], v_4: [1239, -1099], v_5: [1280, -1000], v_6: [1280, -690],
      sw_mid: [0, 510], se_mid: [1280, 500],
      a_0_n: [0, 640], a_0_720: [0, 720], a_0_950: [0, 950], a_0_1200: [0, 1200], a_0_1400: [0, 1400],
      a_w2_720: [-320, 720], a_w2_950: [-320, 950], a_w2_1200: [-320, 1200], a_w2_1400: [-320, 1400],
      a_w1_720: [-160, 720], a_w1_950: [-160, 950], a_w1_1200: [-160, 1200], a_w1_1400: [-160, 1400],
      a_ns_s: [-72, 1200],
      a_e1_720: [180, 720], a_e1_950: [180, 950], a_e1_1200: [180, 1200], a_e1_1400: [180, 1400],
      a_e2_685: [340, 685], a_e2_720: [340, 720], a_e2_950: [340, 950], a_e2_1200: [340, 1200], a_e2_1400: [340, 1400],
      a_n_mid: [820, 685], a_se_640: [1280, 640], a_se_685: [1280, 685],
      gp_grid: [460, 950], gp_t1: [480, 1365], gp_s_mid: [850, 1380], gp_se: [1485, 1360],
      gp_hairpin: [1155, 1055], gp_ne: [1500, 825], gp_back_e: [1280, 755], gp_back_w: [610, 755],
      k_w_n: [-1080, -60], k_w_60: [-1080, 60], k_w_280: [-1080, 280], k_w_520: [-1080, 520], k_w_720: [-1080, 720],
      k_m_n: [-860, -60], k_m_280: [-860, 280], k_m_520: [-860, 520], k_m_720: [-860, 720],
      k_e_n: [-620, -60], k_e_280: [-620, 280], k_e_520: [-620, 520], k_e_720: [-620, 720],
      wa_mid: [-480, 720],
      sky_ew_w: [-700, 60], sky_ew_e: [-220, 60],
      sky_ns_m: [-72, 420],
      s_w_n: [1280, -1380], s_w_960: [1280, -960], s_w_s: [1280, -840],
      s_m_n: [1520, -1380], s_m_960: [1520, -960], s_m_s: [1520, -840],
      s_e_n: [1760, -1380], s_e_1140: [1760, -1140], s_e_960: [1760, -960], s_e_s: [1760, -840],
      sky_sol_mid: [1480, -1140],
      // Horizon International Airport
      air_w_n: [-1080, 2220], air_w_r: [-1080, 2460], air_w_s: [-1080, 2720],
      air_k_n: [-860, 2220],  air_k_r: [-860, 2460],  air_k_s: [-860, 2720],
      air_0_n: [0, 2220],     air_0_r: [0, 2460],     air_0_s: [0, 2720],
      air_m_n: [740, 2220],   air_m_r: [740, 2460],   air_m_s: [740, 2720],
      air_e_n: [1480, 2220],  air_e_r: [1480, 2460],  air_e_s: [1480, 2720],
      // Redrock Desert Basin
      rr_w_n: [2440, -1360], rr_m_n: [2860, -1360], rr_e_n: [3240, -1360],
      rr_w_960: [2440, -960], rr_m_960: [2860, -960], rr_e_960: [3240, -960],
      rr_w_0: [2440, 0],     rr_m_0: [2860, 0],     rr_e_0: [3240, 0],
      rr_w_685: [2440, 685], rr_m_685: [2860, 685], rr_e_685: [3240, 685],
      // Westport Mega-Harbor
      wp_w_n: [-2420, -520], wp_m_n: [-2080, -520], wp_e_n: [-1820, -520],
      wp_w_280: [-2420, 280], wp_m_280: [-2080, 280], wp_e_280: [-1820, 280],
      wp_w_720: [-2420, 720], wp_m_720: [-2080, 720], wp_e_720: [-1820, 720],
      // Glacier Summit Highlands
      gl_w_n: [-1020, -2780], gl_k_n: [-620, -2780], gl_0_n: [0, -2780], gl_p_n: [400, -2780], gl_s_n: [1280, -2780],
      gl_w_m: [-1020, -2460], gl_k_m: [-620, -2460], gl_0_m: [0, -2460], gl_p_m: [400, -2460], gl_s_m: [1280, -2460],
      gl_w_s: [-1020, -2160], gl_k_s: [-620, -2160], gl_0_s: [0, -2160], gl_p_s: [400, -2160], gl_s_s: [1280, -2160],
      pc_400_1140: [400, -1140],
      // Emerald Coast & Old Town
      em_w_n: [2440, 1860], em_b_n: [2860, 1860], em_c_n: [3420, 1860], em_r_n: [3860, 1860], em_e_n: [4220, 1860],
      em_w_m: [2440, 2460], em_b_m: [2860, 2460], em_c_m: [3420, 2460], em_r_m: [3860, 2460], em_e_m: [4220, 2460],
      em_w_o: [2440, 2960], em_b_o: [2860, 2960], em_c_o: [3420, 2960], em_r_o: [3860, 2960], em_e_o: [4220, 2960],
      em_w_s: [2440, 3660], em_b_s: [2860, 3660], em_c_s: [3420, 3660], em_r_s: [3860, 3660], em_e_s: [4220, 3660],
      em_b_bw: [2860, 3880], em_c_bw: [3420, 3880], em_r_bw: [3860, 3880],
      // Obsidian Volcanic Island
      ob_w_n: [-3620, 1960], ob_s_n: [-3080, 1960], ob_d_n: [-2560, 1960], ob_e_n: [-2080, 1960],
      ob_w_m: [-3620, 2460], ob_s_m: [-3080, 2460], ob_d_m: [-2560, 2460], ob_e_m: [-2080, 2460],
      ob_w_c: [-3620, 3060], ob_s_c: [-3080, 3060], ob_d_c: [-2560, 3060], ob_e_c: [-2080, 3060],
      ob_w_s: [-3620, 3840], ob_s_s: [-3080, 3840], ob_d_s: [-2560, 3840], ob_e_s: [-2080, 3840],
      // 1:64 Hong Kong Territory
      hk_lan_air: [5240, 660], hk_lan_air_e: [6320, 660],
      hk_lan_w_n: [5240, 1120], hk_lan_m_n: [5760, 1120], hk_lan_e_n: [6320, 1120],
      hk_lan_w_s: [5240, 1860], hk_lan_m_s: [5760, 1860], hk_lan_e_s: [6320, 1860],
      hk_kln_w_n: [7480, 180], hk_kln_n_n: [7760, 180], hk_kln_m_n: [8040, 180], hk_kln_t_n: [8520, 180], hk_kln_e_n: [8720, 180],
      hk_kln_n_m: [7760, 620], hk_kln_e_m: [8720, 620],
      hk_kln_w_h: [7480, 1120], hk_kln_n_h: [7760, 1120], hk_kln_m_h: [8040, 1120], hk_kln_t_h: [8520, 1120], hk_kln_e_h: [8720, 1120],
      hk_kln_w_s: [7480, 1320], hk_kln_n_s: [7760, 1320], hk_kln_m_s: [8040, 1320], hk_kln_t_s: [8520, 1320], hk_kln_e_s: [8720, 1320],
      hk_isl_w_n: [7480, 1960], hk_isl_m_n: [8040, 1960], hk_isl_e_n: [8720, 1960],
      hk_isl_w_m: [7480, 2280], hk_isl_m_m: [8040, 2280], hk_isl_e_m: [8720, 2280],
      hk_isl_w_s: [7480, 3180], hk_isl_m_s: [8040, 3180], hk_isl_e_s: [8720, 3180],
      hk_nt_w_s: [7240, -840], hk_nt_n_s: [7760, -840], hk_nt_c_s: [8220, -840], hk_nt_t_s: [8520, -840], hk_nt_e_s: [8880, -840],
      hk_nt_w_m: [7240, -1360], hk_nt_n_m: [7760, -1360], hk_nt_c_m: [8220, -1360], hk_nt_t_m: [8520, -1360], hk_nt_e_m: [8880, -1360],
      hk_nt_w_n: [7240, -1940], hk_nt_n_n: [7760, -1940], hk_nt_c_n: [8220, -1940], hk_nt_t_n: [8520, -1940], hk_nt_e_n: [8880, -1940],
    };

    Object.entries(navCoords).forEach(([k, [nx, nz]]) => addGpsNode(k, nx, nz));

    [
      ["m_0_n", "m_0_240n"], ["m_0_240n", "m_0_0"], ["m_0_0", "m_0_120"], ["m_0_120", "m_0_260"], ["m_0_260", "m_0_s"],
      ["m_w_240n", "m_mw_240n"], ["m_mw_240n", "m_ns_n"], ["m_ns_n", "m_0_240n"], ["m_0_240n", "m_e_240n"],
      ["m_w_0", "m_mw_0"], ["m_mw_0", "m_0_0"], ["m_0_0", "m_e_0"], ["m_e_0", "br_w"],
      ["m_w_120", "m_mw_120"], ["m_mw_120", "m_0_120"], ["m_0_120", "m_e_120"],
      ["m_w_260", "m_0_260"], ["m_0_260", "m_e_260"],
      ["m_w_240n", "m_w_0"], ["m_w_0", "m_w_120"], ["m_w_120", "m_w_260"],
      ["m_mw_240n", "m_mw_0"], ["m_mw_0", "m_mw_120"],
      ["m_e_240n", "m_e_0"], ["m_e_0", "m_e_60"], ["m_e_60", "m_e_120"], ["m_e_120", "m_e_260"],
      ["br_w", "br_mid"], ["br_mid", "br_palm_div"], ["br_palm_div", "br_e"], ["br_e", "p_1080_0"],
      ["p_1080_0", "p_1280_0"], ["p_1280_0", "p_1540_0"],
      ["p_1080_n", "p_1190_n"], ["p_1190_n", "p_1280_n"], ["p_1280_n", "p_1540_n"], ["p_1080_s", "p_1280_s"],
      ["p_1080_0", "p_1080_s"],
      ["p_1280_v", "p_1280_n"], ["p_1280_n", "p_1280_0"], ["p_1280_0", "p_1280_s"], ["p_1280_s", "p_1280_se"],
      ["p_1540_n", "p_1540_0"],
      ["m_0_n", "tun_mid"], ["tun_mid", "pc_0_s"],
      ["pc_0_s", "pc_0_1020"], ["pc_0_1020", "pc_0_1140"], ["pc_0_1140", "pc_0_1340"],
      ["pc_w_1020", "pc_0_1020"], ["pc_0_1020", "pc_e_1020"],
      ["pc_0_1140", "pc_e_1140"], ["pc_e_1140", "v_1"],
      ["pc_w_1340", "pc_0_1340"], ["pc_0_1340", "pc_e_1340"],
      ["pc_w_1020", "pc_w_1340"], ["pc_e_1020", "pc_e_1140"], ["pc_e_1140", "pc_e_1340"],
      ["v_1", "v_2"], ["v_2", "v_3"], ["v_3", "v_4"], ["v_4", "v_5"], ["v_5", "v_6"], ["v_6", "p_1280_v"],
      ["m_0_s", "sw_mid"], ["sw_mid", "a_0_n"], ["a_0_n", "a_0_720"],
      ["p_1280_se", "se_mid"], ["se_mid", "a_se_640"], ["a_se_640", "a_se_685"],
      ["a_w2_720", "a_w1_720"], ["a_w1_720", "a_0_720"], ["a_0_720", "a_e1_720"], ["a_e1_720", "a_e2_720"],
      ["a_w2_950", "a_w1_950"], ["a_w1_950", "a_0_950"], ["a_0_950", "a_e1_950"], ["a_e1_950", "a_e2_950"],
      ["a_w2_1200", "a_w1_1200"], ["a_w1_1200", "a_ns_s"], ["a_ns_s", "a_0_1200"], ["a_0_1200", "a_e1_1200"], ["a_e1_1200", "a_e2_1200"],
      ["a_w2_1400", "a_w1_1400"], ["a_w1_1400", "a_0_1400"], ["a_0_1400", "a_e1_1400"], ["a_e1_1400", "a_e2_1400"],
      ["a_w2_720", "a_w2_950"], ["a_w2_950", "a_w2_1200"], ["a_w2_1200", "a_w2_1400"],
      ["a_w1_720", "a_w1_950"], ["a_w1_950", "a_w1_1200"], ["a_w1_1200", "a_w1_1400"],
      ["a_0_720", "a_0_950"], ["a_0_950", "a_0_1200"], ["a_0_1200", "a_0_1400"],
      ["a_e1_720", "a_e1_950"], ["a_e1_950", "a_e1_1200"], ["a_e1_1200", "a_e1_1400"],
      ["a_e2_685", "a_e2_720"], ["a_e2_720", "a_e2_950"], ["a_e2_950", "a_e2_1200"], ["a_e2_1200", "a_e2_1400"],
      ["a_e2_685", "a_n_mid"], ["a_n_mid", "a_se_685"],
      ["a_e2_950", "gp_grid"], ["a_se_685", "gp_back_e"],
      ["gp_grid", "gp_t1"], ["gp_t1", "gp_s_mid"], ["gp_s_mid", "gp_se"], ["gp_se", "gp_hairpin"],
      ["gp_hairpin", "gp_ne"], ["gp_ne", "gp_back_e"], ["gp_back_e", "gp_back_w"], ["gp_back_w", "gp_grid"],
      ["k_w_n", "k_m_n"], ["k_m_n", "k_e_n"],
      ["k_w_280", "k_m_280"], ["k_m_280", "k_e_280"],
      ["k_w_520", "k_m_520"], ["k_m_520", "k_e_520"],
      ["k_w_720", "k_m_720"], ["k_m_720", "k_e_720"], ["k_e_720", "wa_mid"], ["wa_mid", "a_w2_720"],
      ["k_w_n", "k_w_60"], ["k_w_60", "k_w_280"], ["k_w_280", "k_w_520"], ["k_w_520", "k_w_720"],
      ["k_m_n", "k_m_280"], ["k_m_280", "k_m_520"], ["k_m_520", "k_m_720"],
      ["k_e_n", "k_e_280"], ["k_e_280", "k_e_520"], ["k_e_520", "k_e_720"],
      ["k_w_60", "sky_ew_w"], ["sky_ew_w", "sky_ew_e"], ["sky_ew_e", "m_e_60"],
      ["m_ns_n", "sky_ns_m"], ["sky_ns_m", "a_ns_s"],
      ["v_3", "sky_sol_mid"], ["sky_sol_mid", "s_e_1140"],
      ["s_w_n", "s_m_n"], ["s_m_n", "s_e_n"],
      ["s_w_960", "s_m_960"], ["s_m_960", "s_e_960"],
      ["s_w_s", "s_m_s"], ["s_m_s", "s_e_s"],
      ["s_w_n", "s_w_960"], ["s_w_960", "s_w_s"],
      ["s_m_n", "s_m_960"], ["s_m_960", "s_m_s"],
      ["s_e_n", "s_e_1140"], ["s_e_1140", "s_e_960"], ["s_e_960", "s_e_s"],
      // Horizon Airport Links & Bridges
      ["a_0_1400", "air_0_n"], ["k_m_720", "air_k_n"],
      ["air_w_n", "air_k_n"], ["air_k_n", "air_0_n"], ["air_0_n", "air_m_n"], ["air_m_n", "air_e_n"],
      ["air_w_r", "air_k_r"], ["air_k_r", "air_0_r"], ["air_0_r", "air_m_r"], ["air_m_r", "air_e_r"],
      ["air_w_s", "air_k_s"], ["air_k_s", "air_0_s"], ["air_0_s", "air_m_s"], ["air_m_s", "air_e_s"],
      ["air_w_n", "air_w_r"], ["air_w_r", "air_w_s"],
      ["air_k_n", "air_k_r"], ["air_k_r", "air_k_s"],
      ["air_0_n", "air_0_r"], ["air_0_r", "air_0_s"],
      ["air_m_n", "air_m_r"], ["air_m_r", "air_m_s"],
      ["air_e_n", "air_e_r"], ["air_e_r", "air_e_s"],
      // Redrock Desert Links & Bridges
      ["p_1540_0", "rr_w_0"], ["s_e_960", "rr_w_960"], ["a_se_685", "rr_w_685"],
      ["rr_w_n", "rr_m_n"], ["rr_m_n", "rr_e_n"],
      ["rr_w_960", "rr_m_960"], ["rr_m_960", "rr_e_960"],
      ["rr_w_0", "rr_m_0"], ["rr_m_0", "rr_e_0"],
      ["rr_w_685", "rr_m_685"], ["rr_m_685", "rr_e_685"],
      ["rr_w_n", "rr_w_960"], ["rr_w_960", "rr_w_0"], ["rr_w_0", "rr_w_685"],
      ["rr_m_n", "rr_m_960"], ["rr_m_960", "rr_m_0"], ["rr_m_0", "rr_m_685"],
      ["rr_e_n", "rr_e_960"], ["rr_e_960", "rr_e_0"], ["rr_e_0", "rr_e_685"],
      // Westport Harbor Links & Bridges
      ["k_w_280", "wp_e_280"], ["k_w_720", "wp_e_720"],
      ["wp_w_n", "wp_m_n"], ["wp_m_n", "wp_e_n"],
      ["wp_w_280", "wp_m_280"], ["wp_m_280", "wp_e_280"],
      ["wp_w_720", "wp_m_720"], ["wp_m_720", "wp_e_720"],
      ["wp_w_n", "wp_w_280"], ["wp_w_280", "wp_w_720"],
      ["wp_m_n", "wp_m_280"], ["wp_m_280", "wp_m_720"],
      ["wp_e_n", "wp_e_280"], ["wp_e_280", "wp_e_720"],
      // Glacier Summit Links & Bridges
      ["k_e_n", "gl_k_s"], ["pc_e_1140", "pc_400_1140"], ["pc_400_1140", "gl_p_s"], ["s_w_n", "gl_s_s"],
      ["gl_w_n", "gl_k_n"], ["gl_k_n", "gl_0_n"], ["gl_0_n", "gl_p_n"], ["gl_p_n", "gl_s_n"],
      ["gl_w_m", "gl_k_m"], ["gl_k_m", "gl_0_m"], ["gl_0_m", "gl_p_m"], ["gl_p_m", "gl_s_m"],
      ["gl_w_s", "gl_k_s"], ["gl_k_s", "gl_0_s"], ["gl_0_s", "gl_p_s"], ["gl_p_s", "gl_s_s"],
      ["gl_w_n", "gl_w_m"], ["gl_w_m", "gl_w_s"],
      ["gl_k_n", "gl_k_m"], ["gl_k_m", "gl_k_s"],
      ["gl_0_n", "gl_0_m"], ["gl_0_m", "gl_0_s"],
      ["gl_p_n", "gl_p_m"], ["gl_p_m", "gl_p_s"],
      ["gl_s_n", "gl_s_m"], ["gl_s_m", "gl_s_s"],
      // Emerald Coast Links & Bridges
      ["rr_m_685", "em_b_n"], ["air_e_r", "em_w_m"],
      ["em_w_n", "em_b_n"], ["em_b_n", "em_c_n"], ["em_c_n", "em_r_n"], ["em_r_n", "em_e_n"],
      ["em_w_m", "em_b_m"], ["em_b_m", "em_c_m"], ["em_c_m", "em_r_m"], ["em_r_m", "em_e_m"],
      ["em_w_o", "em_b_o"], ["em_b_o", "em_c_o"], ["em_c_o", "em_r_o"], ["em_r_o", "em_e_o"],
      ["em_w_s", "em_b_s"], ["em_b_s", "em_c_s"], ["em_c_s", "em_r_s"], ["em_r_s", "em_e_s"],
      ["em_b_bw", "em_c_bw"], ["em_c_bw", "em_r_bw"],
      ["em_w_n", "em_w_m"], ["em_w_m", "em_w_o"], ["em_w_o", "em_w_s"],
      ["em_b_n", "em_b_m"], ["em_b_m", "em_b_o"], ["em_b_o", "em_b_s"], ["em_b_s", "em_b_bw"],
      ["em_c_n", "em_c_m"], ["em_c_m", "em_c_o"], ["em_c_o", "em_c_s"], ["em_c_s", "em_c_bw"],
      ["em_r_n", "em_r_m"], ["em_r_m", "em_r_o"], ["em_r_o", "em_r_s"], ["em_r_s", "em_r_bw"],
      ["em_e_n", "em_e_m"], ["em_e_m", "em_e_o"], ["em_e_o", "em_e_s"],
      // Obsidian Island Links & Bridges
      ["wp_m_720", "ob_e_n"], ["air_w_r", "ob_e_m"],
      ["ob_w_n", "ob_s_n"], ["ob_s_n", "ob_d_n"], ["ob_d_n", "ob_e_n"],
      ["ob_w_m", "ob_s_m"], ["ob_s_m", "ob_d_m"], ["ob_d_m", "ob_e_m"],
      ["ob_w_c", "ob_s_c"], ["ob_s_c", "ob_d_c"], ["ob_d_c", "ob_e_c"],
      ["ob_w_s", "ob_s_s"], ["ob_s_s", "ob_d_s"], ["ob_d_s", "ob_e_s"],
      ["ob_w_n", "ob_w_m"], ["ob_w_m", "ob_w_c"], ["ob_w_c", "ob_w_s"],
      ["ob_s_n", "ob_s_m"], ["ob_s_m", "ob_s_c"], ["ob_s_c", "ob_s_s"],
      ["ob_d_n", "ob_d_m"], ["ob_d_m", "ob_d_c"], ["ob_d_c", "ob_d_s"],
      ["ob_e_n", "ob_e_m"], ["ob_e_m", "ob_e_c"], ["ob_e_c", "ob_e_s"],
      // 1:64 Hong Kong Bridges & Road Graph
      ["em_e_n", "hk_lan_w_s"], // HZMB Mega Bridge
      ["hk_lan_air", "hk_lan_air_e"], ["hk_lan_air", "hk_lan_w_n"], ["hk_lan_air_e", "hk_lan_e_n"],
      ["hk_lan_w_n", "hk_lan_m_n"], ["hk_lan_m_n", "hk_lan_e_n"],
      ["hk_lan_w_s", "hk_lan_m_s"], ["hk_lan_m_s", "hk_lan_e_s"],
      ["hk_lan_w_n", "hk_lan_w_s"], ["hk_lan_m_n", "hk_lan_m_s"], ["hk_lan_e_n", "hk_lan_e_s"],
      ["hk_lan_e_n", "hk_kln_w_h"], // Tsing Ma Suspension Bridge
      ["hk_kln_w_n", "hk_kln_n_n"], ["hk_kln_n_n", "hk_kln_m_n"], ["hk_kln_m_n", "hk_kln_t_n"], ["hk_kln_t_n", "hk_kln_e_n"],
      ["hk_kln_w_h", "hk_kln_n_h"], ["hk_kln_n_h", "hk_kln_m_h"], ["hk_kln_m_h", "hk_kln_t_h"], ["hk_kln_t_h", "hk_kln_e_h"],
      ["hk_kln_w_s", "hk_kln_n_s"], ["hk_kln_n_s", "hk_kln_m_s"], ["hk_kln_m_s", "hk_kln_t_s"], ["hk_kln_t_s", "hk_kln_e_s"],
      ["hk_kln_n_n", "hk_kln_n_m"], ["hk_kln_n_m", "hk_kln_n_h"],
      ["hk_kln_w_h", "hk_kln_w_s"], ["hk_kln_m_h", "hk_kln_m_s"],
      ["hk_kln_e_n", "hk_kln_e_m"], ["hk_kln_e_m", "hk_kln_e_h"], ["hk_kln_e_h", "hk_kln_e_s"],
      ["hk_kln_w_s", "hk_isl_w_n"], ["hk_kln_m_s", "hk_isl_m_n"], ["hk_kln_e_s", "hk_isl_e_n"], // 3 Victoria Harbour Crossings
      ["hk_isl_w_n", "hk_isl_m_n"],
      ["hk_isl_w_m", "hk_isl_m_m"], ["hk_isl_m_m", "hk_isl_e_m"],
      ["hk_isl_w_s", "hk_isl_m_s"], ["hk_isl_m_s", "hk_isl_e_s"],
      ["hk_isl_w_n", "hk_isl_w_m"], ["hk_isl_w_m", "hk_isl_w_s"],
      ["hk_isl_m_n", "hk_isl_m_m"], ["hk_isl_m_m", "hk_isl_m_s"],
      ["hk_isl_e_n", "hk_isl_e_m"], ["hk_isl_e_m", "hk_isl_e_s"],
      ["hk_kln_n_n", "hk_nt_n_s"], ["hk_kln_t_n", "hk_nt_t_s"], // Lion Rock & Tate's Cairn Bridges
      ["hk_nt_w_s", "hk_nt_n_s"], ["hk_nt_n_s", "hk_nt_c_s"], ["hk_nt_c_s", "hk_nt_t_s"], ["hk_nt_t_s", "hk_nt_e_s"],
      ["hk_nt_w_m", "hk_nt_n_m"], ["hk_nt_n_m", "hk_nt_c_m"], ["hk_nt_c_m", "hk_nt_t_m"], ["hk_nt_t_m", "hk_nt_e_m"],
      ["hk_nt_w_n", "hk_nt_n_n"], ["hk_nt_n_n", "hk_nt_c_n"], ["hk_nt_c_n", "hk_nt_t_n"], ["hk_nt_t_n", "hk_nt_e_n"],
      ["hk_nt_w_n", "hk_nt_w_m"], ["hk_nt_w_m", "hk_nt_w_s"],
      ["hk_nt_n_n", "hk_nt_n_m"], ["hk_nt_n_m", "hk_nt_n_s"],
      ["hk_nt_c_n", "hk_nt_c_m"], ["hk_nt_c_m", "hk_nt_c_s"],
      ["hk_nt_t_n", "hk_nt_t_m"], ["hk_nt_t_m", "hk_nt_t_s"],
      ["hk_nt_e_n", "hk_nt_e_m"], ["hk_nt_e_m", "hk_nt_e_s"],
    ].forEach(([a, b]) => linkGps(a, b));

    // Build all 13 complex corridors (Level -1 Underway & Subsea Tunnel, Level 0 Touge/Roundabout/U-Turns,
    // Level 3 Spiral Flyover & Level 4 Trans-Bay Overpass) BEFORE cities so buildings stay 100% clear!
    function isInsideMainRoad3D(x, y, z, pad = 0.85) {
      if (y > -1.5 && y < 3.6) {
        for (let i = 0; i < flatRoadRects.length; i++) {
          const r = flatRoadRects[i];
          if (x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad) {
            return true;
          }
        }
      }
      if (z >= SKYWAY_NS.rampUpStart - 2 && z <= SKYWAY_NS.rampDownEnd + 2 && Math.abs(x - SKYWAY_NS.coord) <= SKYWAY_NS.halfW + pad) {
        if (Math.abs(y - evalSkywayDeck(z, SKYWAY_NS).h) < 4.2) return true;
      }
      if (x >= SKYWAY_EW.rampUpStart - 2 && x <= SKYWAY_EW.rampDownEnd + 2 && Math.abs(z - SKYWAY_EW.coord) <= SKYWAY_EW.halfW + pad) {
        if (Math.abs(y - evalSkywayDeck(x, SKYWAY_EW).h) < 4.2) return true;
      }
      if (x >= SKYWAY_SOLARA.rampUpStart - 2 && x <= SKYWAY_SOLARA.rampDownEnd + 2 && Math.abs(z - SKYWAY_SOLARA.coord) <= SKYWAY_SOLARA.halfW + pad) {
        if (Math.abs(y - evalSkywayDeck(x, SKYWAY_SOLARA).h) < 4.2) return true;
      }
      if (x >= BRIDGE.startX - 2 && x <= BRIDGE.endX + 2 && Math.abs(z - BRIDGE.z) <= BRIDGE.halfW + pad) {
        if (Math.abs(y - evalBridge(x).h) < 4.2) return true;
      }
      if (z >= SOUTH_WEST_BRIDGE.startZ - 2 && z <= SOUTH_WEST_BRIDGE.endZ + 2 && Math.abs(x - SOUTH_WEST_BRIDGE.x) <= SOUTH_WEST_BRIDGE.halfW + pad) {
        if (Math.abs(y - evalSpanBridgeZ(z, SOUTH_WEST_BRIDGE).h) < 4.2) return true;
      }
      if (z >= SOUTH_EAST_BRIDGE.startZ - 2 && z <= SOUTH_EAST_BRIDGE.endZ + 2 && Math.abs(x - SOUTH_EAST_BRIDGE.x) <= SOUTH_EAST_BRIDGE.halfW + pad) {
        if (Math.abs(y - evalSpanBridgeZ(z, SOUTH_EAST_BRIDGE).h) < 4.2) return true;
      }
      if (x >= WEST_APEXIA_BRIDGE.startX - 2 && x <= WEST_APEXIA_BRIDGE.endX + 2 && Math.abs(z - WEST_APEXIA_BRIDGE.z) <= WEST_APEXIA_BRIDGE.halfW + pad) {
        if (Math.abs(y - evalSpanBridgeX(x, WEST_APEXIA_BRIDGE).h) < 4.2) return true;
      }
      for (let i = 0; i < EXTRA_BRIDGES.length; i++) {
        const eb = EXTRA_BRIDGES[i];
        if (eb.axis === "x") {
          if (x >= eb.start - 2 && x <= eb.end + 2 && Math.abs(z - eb.coord) <= eb.halfW + pad) {
            if (Math.abs(y - evalExtraBridge(x, eb).h) < 4.2) return true;
          }
        } else {
          if (z >= eb.start - 2 && z <= eb.end + 2 && Math.abs(x - eb.coord) <= eb.halfW + pad) {
            if (Math.abs(y - evalExtraBridge(z, eb).h) < 4.2) return true;
          }
        }
      }
      if (x >= VIADUCT.eastStartX - 2 && x <= VIADUCT.curveCX + 2 && Math.abs(z + 1140) <= VIADUCT.halfW + pad) {
        if (Math.abs(y - evalEastViaduct(x).h) < 4.2) return true;
      }
      if (z >= VIADUCT.curveCZ - 2 && z <= VIADUCT.southEndZ + 2 && Math.abs(x - 1280) <= VIADUCT.halfW + pad) {
        if (Math.abs(y - evalSouthViaduct(z).h) < 4.2) return true;
      }
      if (x >= VIADUCT.curveCX - 2 && z <= VIADUCT.curveCZ + 2) {
        const rDist = Math.hypot(x - VIADUCT.curveCX, z - VIADUCT.curveCZ);
        if (Math.abs(rDist - VIADUCT.curveR) <= VIADUCT.halfW + pad && Math.abs(y - VIADUCT.deckH) < 4.2) return true;
      }
      if (isPointInTunnel(x, z, y)) return true;
      return false;
    }

    const customRoads = window.HorizonRoads
      ? window.HorizonRoads.buildComplexNetwork({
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
        })
      : null;
    sculptRoad3DMicroRelief(customRoads);
    // Instanced Highway Cat's-Eye Studs & Cobra-Head Streetlamps
    const studAmberMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.95, metalness: 0.55, roughness: 0.28 });
    const studWhiteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, emissive: 0xe2e8f0, emissiveIntensity: 0.75, metalness: 0.55, roughness: 0.28 });
    const studGeo = new THREE.BoxGeometry(0.15, 0.032, 0.15);

    if (catsEyeAmberBatch.length) {
      const instA = new THREE.InstancedMesh(studGeo, studAmberMat, catsEyeAmberBatch.length);
      catsEyeAmberBatch.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instA.setMatrixAt(i, dummy.matrix);
      });
      instA.instanceMatrix.needsUpdate = true;
      instA.updateMatrix();
      instA.matrixAutoUpdate = false;
      scene.add(instA);
    }

    if (catsEyeWhiteBatch.length) {
      const instW = new THREE.InstancedMesh(studGeo, studWhiteMat, catsEyeWhiteBatch.length);
      catsEyeWhiteBatch.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instW.setMatrixAt(i, dummy.matrix);
      });
      instW.instanceMatrix.needsUpdate = true;
      instW.updateMatrix();
      instW.matrixAutoUpdate = false;
      scene.add(instW);
    }

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.35 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 2.8 });

    if (highwayLampBatch.length) {
      const hPoleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 8.2, 5), poleMat, highwayLampBatch.length);
      const hArmInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.16, 2.8), poleMat, highwayLampBatch.length);
      const hHeadInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.16, 0.85), bulbMat, highwayLampBatch.length);

      highwayLampBatch.forEach((l, i) => {
        const cosR = Math.cos(l.rotY);
        const sinR = Math.sin(l.rotY);

        dummy.rotation.set(0, l.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(l.x, l.y + 4.1, l.z);
        dummy.updateMatrix();
        hPoleInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(l.x + sinR * 1.3, l.y + 8.15, l.z + cosR * 1.3);
        dummy.updateMatrix();
        hArmInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(l.x + sinR * 2.55, l.y + 8.05, l.z + cosR * 2.55);
        dummy.updateMatrix();
        hHeadInst.setMatrixAt(i, dummy.matrix);
      });
      [hPoleInst, hArmInst, hHeadInst].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        inst.updateMatrix();
        inst.matrixAutoUpdate = false;
        scene.add(inst);
      });
    }

    // =========================================================================
    // 10. WORKING 3D TRAFFIC LIGHTS (20 SIGNALIZED INTERSECTIONS ACROSS 6 CITIES)
    // =========================================================================
    const trafficLightsGroup = new THREE.Group();
    scene.add(trafficLightsGroup);
    const trafficLights = [];

    const signalPhases = [0, 7.5, 15.0].map((offset) => ({
      offset,
      nsState: "GREEN",
      ewState: "RED",
      nsRedMat: new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1e1e, emissiveIntensity: 0.08 }),
      nsYelMat: new THREE.MeshStandardMaterial({ color: 0x3d2e05, emissive: 0xfacc15, emissiveIntensity: 0.08 }),
      nsGrnMat: new THREE.MeshStandardMaterial({ color: 0x06381c, emissive: 0x22c55e, emissiveIntensity: 4.0 }),
      ewRedMat: new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1e1e, emissiveIntensity: 4.0 }),
      ewYelMat: new THREE.MeshStandardMaterial({ color: 0x3d2e05, emissive: 0xfacc15, emissiveIntensity: 0.08 }),
      ewGrnMat: new THREE.MeshStandardMaterial({ color: 0x06381c, emissive: 0x22c55e, emissiveIntensity: 0.08 }),
    }));

    const tlPoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.35 });
    const tlLensGeo = new THREE.SphereGeometry(0.25, 8, 8);
    const tlBoxGeo = new THREE.BoxGeometry(0.75, 2.05, 0.55);

    function createSignalHead(redMat, yelMat, grnMat) {
      const h = new THREE.Group();
      h.add(new THREE.Mesh(tlBoxGeo, tlHousingMat));

      [-0.27, 0.27].forEach((zOff) => {
        const r = new THREE.Mesh(tlLensGeo, redMat);
        r.position.set(0, 0.6, zOff);
        h.add(r);
        const y = new THREE.Mesh(tlLensGeo, yelMat);
        y.position.set(0, 0.0, zOff);
        h.add(y);
        const g = new THREE.Mesh(tlLensGeo, grnMat);
        g.position.set(0, -0.6, zOff);
        h.add(g);
      });
      return h;
    }

    const signalIntersections = [
      { x: 0, z: 0, halfW: 12.2, phaseIdx: 0 },
      { x: 0, z: -240, halfW: 12.2, phaseIdx: 1 },
      { x: 0, z: 120, halfW: 12.2, phaseIdx: 2 },
      { x: 0, z: 260, halfW: 12.2, phaseIdx: 1 },
      { x: -260, z: 0, halfW: 11.8, phaseIdx: 2 },
      { x: 220, z: 0, halfW: 11.8, phaseIdx: 1 },
      { x: 1080, z: 0, halfW: 11.8, phaseIdx: 0 },
      { x: 1280, z: 0, halfW: 12.2, phaseIdx: 2 },
      { x: 1280, z: -280, halfW: 11.8, phaseIdx: 1 },
      { x: 0, z: -1020, halfW: 11.8, phaseIdx: 0 },
      { x: 0, z: -1140, halfW: 12.2, phaseIdx: 2 },
      { x: 340, z: -1140, halfW: 11.8, phaseIdx: 1 },
      { x: 0, z: 720, halfW: 12.2, phaseIdx: 0 },
      { x: 0, z: 950, halfW: 12.2, phaseIdx: 1 },
      { x: 0, z: 1200, halfW: 12.2, phaseIdx: 2 },
      { x: 340, z: 950, halfW: 11.8, phaseIdx: 0, flipCorners: true },
      { x: -860, z: 280, halfW: 12.2, phaseIdx: 0 },
      { x: -860, z: 720, halfW: 12.2, phaseIdx: 1 },
      { x: 1520, z: -960, halfW: 12.2, phaseIdx: 2 },
      { x: 1760, z: -960, halfW: 12.2, phaseIdx: 0 },
    ];

    signalIntersections.forEach((cfg) => {
      const ph = signalPhases[cfg.phaseIdx];
      const g = new THREE.Group();
      g.position.set(cfg.x, 0, cfg.z);

      const d = cfg.halfW;
      const poleH = 8.4;

      const corners = cfg.flipCorners
        ? [
            { px: d, pz: -d, armDirX: -1, armDirZ: 1 },
            { px: -d, pz: d, armDirX: 1, armDirZ: -1 },
          ]
        : [
            { px: d, pz: d, armDirX: -1, armDirZ: -1 },
            { px: -d, pz: -d, armDirX: 1, armDirZ: 1 },
          ];

      corners.forEach(({ px, pz, armDirX, armDirZ }) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, poleH, 7), tlPoleMat);
        pole.position.set(px, poleH * 0.5, pz);
        g.add(pole);

        const armNS = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 0.22), tlPoleMat);
        armNS.position.set(px + armDirX * 3.6, poleH - 0.3, pz);
        g.add(armNS);

        const headNS = createSignalHead(ph.nsRedMat, ph.nsYelMat, ph.nsGrnMat);
        headNS.position.set(px + armDirX * 6.4, poleH - 1.35, pz);
        g.add(headNS);

        const armEW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 7.2), tlPoleMat);
        armEW.position.set(px, poleH - 0.3, pz + armDirZ * 3.6);
        g.add(armEW);

        const headEW = createSignalHead(ph.ewRedMat, ph.ewYelMat, ph.ewGrnMat);
        headEW.rotation.y = Math.PI / 2;
        headEW.position.set(px, poleH - 1.35, pz + armDirZ * 6.4);
        g.add(headEW);

        addCircleCollider(cfg.x + px, cfg.z + pz, 0.45, -2, poleH, false);
      });

      g.traverse((obj) => {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      });
      trafficLightsGroup.add(g);
      trafficLights.push({
        x: cfg.x,
        z: cfg.z,
        stopDist: cfg.halfW + 1.8,
        phase: ph,
        group: g,
        nsState: "GREEN",
        ewState: "RED",
      });
    });

    function updateTrafficLights(elapsed, playerCar = null) {
      const CYCLE = 22.0;
      for (let i = 0; i < signalPhases.length; i++) {
        const ph = signalPhases[i];
        const t = (elapsed + ph.offset) % CYCLE;

        let ns = "RED";
        let ew = "RED";
        if (t < 8.5) { ns = "GREEN"; ew = "RED"; }
        else if (t < 10.0) { ns = "YELLOW"; ew = "RED"; }
        else if (t < 11.0) { ns = "RED"; ew = "RED"; }
        else if (t < 19.5) { ns = "RED"; ew = "GREEN"; }
        else if (t < 21.0) { ns = "RED"; ew = "YELLOW"; }

        ph.nsState = ns;
        ph.ewState = ew;

        ph.nsRedMat.emissiveIntensity = ns === "RED" ? 4.0 : 0.06;
        ph.nsYelMat.emissiveIntensity = ns === "YELLOW" ? 4.0 : 0.06;
        ph.nsGrnMat.emissiveIntensity = ns === "GREEN" ? 4.0 : 0.06;

        ph.ewRedMat.emissiveIntensity = ew === "RED" ? 4.0 : 0.06;
        ph.ewYelMat.emissiveIntensity = ew === "YELLOW" ? 4.0 : 0.06;
        ph.ewGrnMat.emissiveIntensity = ew === "GREEN" ? 4.0 : 0.06;
      }

      for (let i = 0; i < trafficLights.length; i++) {
        const tl = trafficLights[i];
        tl.nsState = tl.phase.nsState;
        tl.ewState = tl.phase.ewState;
        if (playerCar && tl.group) {
          const dx = tl.x - playerCar.x;
          const dz = tl.z - playerCar.z;
          tl.group.visible = dx * dx + dz * dz < 115600;
        }
      }
    }

    // =========================================================================
    // 11. STUNT RAMPS (CLEAR OF ALL CURVED ROADS) & ICONIC LANDMARKS
    // =========================================================================
    const ramps = [];
    const rampMatShared = new THREE.MeshStandardMaterial({
      map: createRampTexture(),
      roughness: 0.45,
      metalness: 0.3,
    });

    function addRamp(x, z, width, height, length, angleY) {
      const shape = new THREE.Shape();
      shape.moveTo(-length / 2, 0);
      shape.lineTo(length / 2, 0);
      shape.lineTo(-length / 2, height);
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
      extrudeGeo.translate(0, 0, -width / 2);
      extrudeGeo.rotateY(-Math.PI / 2);

      const mesh = new THREE.Mesh(extrudeGeo, rampMatShared);
      mesh.position.set(x, 0, z);
      mesh.rotation.y = angleY;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      ramps.push({ x, z, width, height, length, angleY });
    }

    addRamp(-180, 315, 14, 5.2, 24, Math.PI / 2);
    addRamp(1215, 195, 15, 5.8, 26, -Math.PI / 2);
    addRamp(1595, -140, 14, 5.5, 24, 0);
    addRamp(-210, -945, 14, 5.5, 24, 0);
    addRamp(-365, 1080, 14, 5.8, 26, Math.PI);
    addRamp(-1010, 620, 14, 5.6, 25, 0);
    addRamp(1400, -885, 14, 5.6, 25, 0);

    const needleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.25 });
    const landmarkGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 6.5, 136, 12), needleMat);
    shaft.position.y = 68;
    shaft.castShadow = true;
    landmarkGroup.add(shaft);
    const obsDeck = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 10.5, 9, 16), needleMat);
    obsDeck.position.y = 118;
    landmarkGroup.add(obsDeck);
    const obsRing = new THREE.Mesh(new THREE.TorusGeometry(14.8, 0.65, 8, 24), neonMaterials[0]);
    obsRing.rotation.x = Math.PI / 2;
    obsRing.position.y = 118;
    landmarkGroup.add(obsRing);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 40, 8), needleMat);
    spire.position.y = 156;
    landmarkGroup.add(spire);
    const topOrb = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 10), neonMaterials[1]);
    topOrb.position.y = 176;
    landmarkGroup.add(topOrb);
    landmarkGroup.position.set(110, 0, -120);
    scene.add(landmarkGroup);
    addCircleCollider(110, -120, 7.2, -2, 180, true);

    // =========================================================================
    // 11B. 6-CITY PEDESTRIAN ROADS (RAISED PAVED SIDEWALKS, CURBS & CROSSWALKS)
    // =========================================================================
    function createSidewalkTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");

      ctx.fillStyle = "#949ba6";
      ctx.fillRect(0, 0, 512, 512);

      // Subtle concrete aggregate noise
      for (let i = 0; i < 900; i++) {
        const px = Math.random() * 512;
        const py = Math.random() * 512;
        const v = 128 + Math.floor(Math.random() * 48);
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.16)`;
        ctx.fillRect(px, py, 3, 3);
      }

      // Flagstone concrete paver grid with subtle staggered tile tinting
      for (let ty = 0; ty < 512; ty += 128) {
        for (let tx = 0; tx < 512; tx += 128) {
          const shade = ((tx + ty) / 128) % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.06)";
          ctx.fillStyle = shade;
          ctx.fillRect(tx + 3, ty + 3, 122, 122);
        }
      }
      ctx.strokeStyle = "rgba(40, 48, 62, 0.48)";
      ctx.lineWidth = 4;
      for (let x = 0; x <= 512; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
      }
      for (let y = 0; y <= 512; y += 128) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      }
      // Curb-edge tactile safety trim
      ctx.fillStyle = "rgba(218, 178, 64, 0.26)";
      ctx.fillRect(0, 0, 14, 512);

      // Subtle light bevel highlight beside each joint
      ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
      ctx.lineWidth = 2;
      for (let y = 4; y < 512; y += 128) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      }

      return configureSmoothTexture(new THREE.CanvasTexture(c));
    }

    function isOnSidewalk(x, z, pad = 0.0) {
      for (let i = 0; i < sidewalkRects.length; i++) {
        const r = sidewalkRects[i];
        if (x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad) {
          return true;
        }
      }
      return false;
    }

    const dynamicProps = [];
    const dynHydrantList = [];
    const dynBinList = [];
    const dynBollardList = [];
    const dynUmbrellaList = [];
    const dynMeshes = {
      hydrantBody: null,
      hydrantCap: null,
      binBody: null,
      binLid: null,
      bollardBody: null,
      bollardRing: null,
      umbPole: null,
      umbTop: null,
    };

    let sidewalkMatRef = null;
    const streetPropsGroup = new THREE.Group();
    scene.add(streetPropsGroup);
    (function buildPedestrianNetwork() {
      const SW_W = 3.2;
      const SW_H = 0.16;
      const TILE_LEN = 6.0;
      const swBatch = [];
      const curbBatch = [];
      const xwalkBatch = [];

      function canPlaceSidewalkCell(cx, cz, hw, hd, ignoreIdx) {
        // Must sit strictly on city island ground (never over water, tunnel, beach, or GP infield)
        if (!isOnIslandLand(cx, cz)) return false;
        if (!isOnIslandLand(cx - hw, cz - hd) || !isOnIslandLand(cx + hw, cz + hd)) return false;
        if (isPointInTunnel(cx, cz, 0)) return false;
        if (cx > 970 && cx < 1650 && cz > 292 && cz < 362) return false;
        if (cx > 410 && cx < 1595 && cz > 708 && cz < 1465) return false;
        if (cx > -1140 && cx < 1540 && cz > 2400 && cz < 2520) return false;

        // Clear all other flat roads (creates crisp 90-deg intersection corners)
        for (let k = 0; k < flatRoadRects.length; k++) {
          if (k === ignoreIdx) continue;
          const o = flatRoadRects[k];
          if (cx + hw + 0.15 > o.minX && cx - hw - 0.15 < o.maxX && cz + hd + 0.15 > o.minZ && cz - hd - 0.15 < o.maxZ) {
            return false;
          }
        }
        // Clear curved corridors, roundabouts, underways & low ramp aprons (up to 6.5m clearance)
        if (customRoads && customRoads.isPointOnRoad(cx, cz, Math.max(hw, hd) + 1.2, 6.5)) return false;
        // Clear low skyway ramps
        if (cx >= SKYWAY_EW.rampUpStart - 4 && cx <= SKYWAY_EW.rampDownEnd + 4 && Math.abs(cz - SKYWAY_EW.coord) <= SKYWAY_EW.halfW + hd + 1.8) {
          if (evalSkywayDeck(cx, SKYWAY_EW).h < 6.5) return false;
        }
        if (cz >= SKYWAY_NS.rampUpStart - 4 && cz <= SKYWAY_NS.rampDownEnd + 4 && Math.abs(cx - SKYWAY_NS.coord) <= SKYWAY_NS.halfW + hw + 1.8) {
          if (evalSkywayDeck(cz, SKYWAY_NS).h < 6.5) return false;
        }
        if (cx >= SKYWAY_SOLARA.rampUpStart - 4 && cx <= SKYWAY_SOLARA.rampDownEnd + 4 && Math.abs(cz - SKYWAY_SOLARA.coord) <= SKYWAY_SOLARA.halfW + hd + 1.8) {
          if (evalSkywayDeck(cx, SKYWAY_SOLARA).h < 6.5) return false;
        }
        // Clear Drive-In Landmark driveway entries (Spiral Garage, Car Washes, Toll Plaza & all 6 Tire Garages)
        if (cx + hw > -196 && cx - hw < -183 && cz + hd > -254 && cz - hd < -238) return false;
        if (cx + hw > 77 && cx - hw < 93 && cz + hd > -254 && cz - hd < -238) return false;
        if (cx + hw > 1172 && cx - hw < 1188 && cz + hd > -294 && cz - hd < -278) return false;
        if (cx + hw > 296 && cx - hw < 320 && cz + hd > -16 && cz - hd < 16) return false;
        if (cx + hw > -94 && cx - hw < -76 && cz + hd > -298 && cz - hd < -244) return false;
        if (cx + hw > 231 && cx - hw < 249 && cz + hd > 948 && cz - hd < 1007) return false;
        if (cx + hw > -749 && cx - hw < -731 && cz + hd > 278 && cz - hd < 337) return false;
        if (cx + hw > 1371 && cx - hw < 1389 && cz + hd > -338 && cz - hd < -278) return false;
        if (cx + hw > 8371 && cx - hw < 8389 && cz + hd > 2228 && cz - hd < 2282) return false;
        if (cx + hw > 7911 && cx - hw < 7929 && cz + hd > 568 && cz - hd < 626) return false;
        // Clear stunt ramps & existing sidewalks
        for (let r = 0; r < ramps.length; r++) {
          if (Math.abs(cx - ramps[r].x) < 15 && Math.abs(cz - ramps[r].z) < 15) return false;
        }
        if (isOnSidewalk(cx, cz, 0.1)) return false;
        return true;
      }

      // 1) Generate raised paved sidewalks & curb stones along both sides of every city street
      for (let i = 0; i < flatRoadRects.length; i++) {
        const r = flatRoadRects[i];
        if (r.surfaceType === "DIRT" || r.surfaceType === "SNOW" || r.surfaceType === "BOARDWALK") continue;
        if (r.minX > 4900) continue; // Hong Kong builds its own sidewalks & railings
        const rw = r.maxX - r.minX;
        const rd = r.maxZ - r.minZ;
        const isNS = rd >= rw;
        const len = isNS ? rd : rw;
        if (len < 28) continue;

        const steps = Math.max(1, Math.round(len / TILE_LEN));
        const stepLen = len / steps;

        [-1, 1].forEach((side) => {
          let runStart = null;
          let runEnd = null;
          const fixedCoord = isNS
            ? (side < 0 ? r.minX - SW_W * 0.5 : r.maxX + SW_W * 0.5)
            : (side < 0 ? r.minZ - SW_W * 0.5 : r.maxZ + SW_W * 0.5);
          const curbCoord = isNS
            ? (side < 0 ? r.minX - 0.18 : r.maxX + 0.18)
            : (side < 0 ? r.minZ - 0.18 : r.maxZ + 0.18);

          const flushRun = () => {
            if (runStart === null) return;
            if (isNS) {
              sidewalkRects.push({
                minX: fixedCoord - SW_W * 0.5,
                maxX: fixedCoord + SW_W * 0.5,
                minZ: runStart,
                maxZ: runEnd,
              });
            } else {
              sidewalkRects.push({
                minX: runStart,
                maxX: runEnd,
                minZ: fixedCoord - SW_W * 0.5,
                maxZ: fixedCoord + SW_W * 0.5,
              });
            }
            runStart = null;
            runEnd = null;
          };

          for (let s = 0; s < steps; s++) {
            const p0 = (isNS ? r.minZ : r.minX) + s * stepLen;
            const p1 = p0 + stepLen;
            const pMid = (p0 + p1) * 0.5;
            const cx = isNS ? fixedCoord : pMid;
            const cz = isNS ? pMid : fixedCoord;
            const hw = isNS ? SW_W * 0.5 : stepLen * 0.5;
            const hd = isNS ? stepLen * 0.5 : SW_W * 0.5;

            if (canPlaceSidewalkCell(cx, cz, hw, hd, i)) {
              if (runStart === null) runStart = p0;
              runEnd = p1;
              swBatch.push({
                x: cx,
                y: SW_H * 0.5,
                z: cz,
                sx: isNS ? SW_W : stepLen + 0.04,
                sy: SW_H,
                sz: isNS ? stepLen + 0.04 : SW_W,
              });
              curbBatch.push({
                x: isNS ? curbCoord : pMid,
                y: SW_H * 0.5 + 0.012,
                z: isNS ? pMid : curbCoord,
                sx: isNS ? 0.34 : stepLen + 0.04,
                sy: SW_H + 0.02,
                sz: isNS ? stepLen + 0.04 : 0.34,
              });
            } else {
              flushRun();
            }
          }
          flushRun();
        });
      }

      // 2) Painted white Zebra Crosswalks across all 4 arms of city intersections
      for (let i = 0; i < intersectionsList.length; i++) {
        const it = intersectionsList[i];
        if (!isOnIslandLand(it.x, it.z) || isPointInTunnel(it.x, it.z, 0)) continue;
        if (it.x > 4900 || Math.abs(it.z - 2460) < 24) continue; // HK uses yellow crossings; no crosswalks on airport runway
        const interRoad = getFlatRoadAt(it.x, it.z);
        if (interRoad && (interRoad.surfaceType === "DIRT" || interRoad.surfaceType === "SNOW" || interRoad.surfaceType === "BOARDWALK")) continue;

        const armOffX = it.patchW * 0.5 + 1.85;
        const armOffZ = it.patchD * 0.5 + 1.85;

        // North & South crosswalks (stripes oriented N-S across the road width)
        [-1, 1].forEach((dir) => {
          const cz = it.z + dir * armOffZ;
          if (!isOnFlatRoad(it.x, cz) || !isOnIslandLand(it.x, cz) || isPointInTunnel(it.x, cz, 0)) return;
          const span = Math.max(10, it.patchW - 2.6);
          const count = Math.floor(span / 1.45);
          const startX = it.x - ((count - 1) * 1.45) * 0.5;
          for (let k = 0; k < count; k++) {
            xwalkBatch.push({ x: startX + k * 1.45, y: 0.062, z: cz, sx: 0.62, sy: 0.01, sz: 2.75 });
          }
        });

        // East & West crosswalks (stripes oriented E-W across the road width)
        [-1, 1].forEach((dir) => {
          const cx = it.x + dir * armOffX;
          if (!isOnFlatRoad(cx, it.z) || !isOnIslandLand(cx, it.z) || isPointInTunnel(cx, it.z, 0)) return;
          const span = Math.max(10, it.patchD - 2.6);
          const count = Math.floor(span / 1.45);
          const startZ = it.z - ((count - 1) * 1.45) * 0.5;
          for (let k = 0; k < count; k++) {
            xwalkBatch.push({ x: cx, y: 0.062, z: startZ + k * 1.45, sx: 2.75, sy: 0.01, sz: 0.62 });
          }
        });
      }

      const swMat = new THREE.MeshStandardMaterial({
        map: createSidewalkTexture(),
        roughness: 0.86,
        metalness: 0.05,
      });
      const curbMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.78,
        metalness: 0.08,
      });
      const xwalkMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.62,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });

      const uBox = new THREE.BoxGeometry(1, 1, 1);
      const flushPed = (list, mat, parent) => {
        if (!list.length) return;
        const inst = new THREE.InstancedMesh(uBox, mat, list.length);
        inst.frustumCulled = false;
        inst.receiveShadow = true;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(b.sx, b.sy, b.sz);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.updateMatrix();
        inst.matrixAutoUpdate = false;
        parent.add(inst);
      };

      flushPed(swBatch, swMat, groundGroup);
      flushPed(curbBatch, curbMat, groundGroup);
      flushPed(xwalkBatch, xwalkMat, roadGroup);

      // 3) Daily-Life Urban Street Props (Benches, Bus Stops, Vending Machines, Hydrants, Bins,
      //    Mailboxes, Corner Bollards, Crossing Signs, Cafe Umbrellas & Street Tree Planters)
      const metalDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.34 });
      const metalSilverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.25 });
      const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.76 });
      const hydrantRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.38 });
      const mailBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.3, roughness: 0.42 });
      const yellowAccentMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, roughness: 0.4 });
      const shelterGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, roughness: 0.12, metalness: 0.2 });
      const vendingScreenMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.85, roughness: 0.2 });
      const adPanelMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.25 });
      const signBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.45, roughness: 0.35 });
      const planterConcMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
      const streetLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d7036, roughness: 0.82 });
      const streetTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });

      const darkBoxes = [], silverBoxes = [], woodBoxes = [], blueBoxes = [];
      const glassBoxes = [], vendingGlow = [], adGlow = [], signPlates = [];
      const planterBoxes = [], stTrunks = [], stCrowns = [];

      const pushProp = (arr, x, y, z, sx, sy, sz, ry = 0, colHex = null) => {
        arr.push({ x, y, z, sx, sy, sz, ry, colHex });
      };

      const isNearSignalOrRamp = (px, pz) => {
        for (let t = 0; t < trafficLights.length; t++) {
          if (Math.hypot(px - trafficLights[t].x, pz - trafficLights[t].z) < 16) return true;
        }
        // Prevent tall trees, bus stops, vending machines & signs from poking through ANY ramp or skyway
        if (customRoads && customRoads.isPointOnRoad(px, pz, 3.2, 11.5)) return true;
        if (px >= SKYWAY_EW.rampUpStart - 4 && px <= SKYWAY_EW.rampDownEnd + 4 && Math.abs(pz - SKYWAY_EW.coord) <= SKYWAY_EW.halfW + 3.2) {
          if (evalSkywayDeck(px, SKYWAY_EW).h < 10.5) return true;
        }
        if (pz >= SKYWAY_NS.rampUpStart - 4 && pz <= SKYWAY_NS.rampDownEnd + 4 && Math.abs(px - SKYWAY_NS.coord) <= SKYWAY_NS.halfW + 3.2) {
          if (evalSkywayDeck(pz, SKYWAY_NS).h < 10.5) return true;
        }
        if (px >= SKYWAY_SOLARA.rampUpStart - 4 && px <= SKYWAY_SOLARA.rampDownEnd + 4 && Math.abs(pz - SKYWAY_SOLARA.coord) <= SKYWAY_SOLARA.halfW + 3.2) {
          if (evalSkywayDeck(px, SKYWAY_SOLARA).h < 10.5) return true;
        }
        return false;
      };

      for (let i = 0; i < sidewalkRects.length; i++) {
        const sw = sidewalkRects[i];
        const w = sw.maxX - sw.minX;
        const d = sw.maxZ - sw.minZ;
        const isNS = d >= w;
        const len = isNS ? d : w;
        if (len < 16) continue;

        const cxBase = (sw.minX + sw.maxX) * 0.5;
        const czBase = (sw.minZ + sw.maxZ) * 0.5;

        // Detect which side faces the street so every bench, bus stop & vending machine faces traffic
        const streetNeg = isNS ? isOnFlatRoad(sw.minX - 2.0, czBase) : isOnFlatRoad(cxBase, sw.minZ - 2.0);
        const faceSign = streetNeg ? -1 : 1; // direction from sidewalk center toward street
        const rotY = isNS ? (faceSign > 0 ? Math.PI / 2 : -Math.PI / 2) : (faceSign > 0 ? 0 : Math.PI);
        const fx = Math.sin(rotY); // forward (toward street)
        const fz = Math.cos(rotY);
        const rx = Math.cos(rotY); // along sidewalk
        const rz = -Math.sin(rotY);

        const toWorld = (along, backOff) => {
          const bx = isNS ? cxBase - faceSign * backOff : sw.minX + along;
          const bz = isNS ? sw.minZ + along : czBase - faceSign * backOff;
          return [bx, bz];
        };

        function registerDynProp(kind, list, x, y, z, ry, extra = {}) {
          const idx = list.length;
          const entry = {
            kind,
            idx,
            homeX: x, homeY: y, homeZ: z, homeRy: ry,
            x, y, z,
            vx: 0, vy: 0, vz: 0,
            rx: 0, ry, rz: 0,
            avx: 0, avy: 0, avz: 0,
            knocked: false,
            active: false,
            geyserTimer: 0,
            rad: kind === "umbrella" ? 0.62 : 0.44,
            ...extra,
          };
          list.push(entry);
          dynamicProps.push(entry);
        }

        // A) Knockable Corner Safety Bollards & Pedestrian Crossing Signposts
        [2.2, len - 2.2].forEach((endPos, endIdx) => {
          const [bx, bz] = toWorld(endPos, -1.05);
          if (!isNearSignalOrRamp(bx, bz)) {
            registerDynProp("bollard", dynBollardList, bx, SW_H + 0.42, bz, rotY);
          }
          if (endIdx === 0 && len > 26) {
            const [sx, sz] = toWorld(4.2, 0.85);
            if (!isNearSignalOrRamp(sx, sz)) {
              pushProp(silverBoxes, sx, SW_H + 1.55, sz, 0.08, 3.1, 0.08, rotY);
              pushProp(signPlates, sx + fx * 0.06, SW_H + 2.75, sz + fz * 0.06, 0.72, 0.62, 0.07, rotY);
            }
          }
        });

        // B) Knockable Red Fire Hydrant (with Water Geyser!) or Street Mailbox
        if (len > 22) {
          const cornerRoll = hash21JS(cxBase * 0.13, czBase * 0.17);
          const [hx, hz] = toWorld(5.6, -0.75);
          if (!isNearSignalOrRamp(hx, hz)) {
            if (cornerRoll < 0.58) {
              registerDynProp("hydrant", dynHydrantList, hx, SW_H + 0.40, hz, rotY);
            } else {
              pushProp(blueBoxes, hx, SW_H + 0.58, hz, 0.52, 1.16, 0.48, rotY);
              pushProp(darkBoxes, hx + fx * 0.24, SW_H + 0.92, hz + fz * 0.24, 0.38, 0.10, 0.08, rotY);
            }
          }
        }

        // C) Place alternating daily-life street furnishings every 22m along the block
        const spacing = 22.0;
        for (let p = 13.0; p <= len - 13.0; p += spacing) {
          const [px, pz] = toWorld(p, 0.72);
          if (isNearSignalOrRamp(px, pz)) continue;

          const roll = hash21JS(px * 0.21 + 3.1, pz * 0.19 - 7.4);

          if (roll < 0.22 && len > 38) {
            // Bus Stop Shelter (glass roof + back panel + glowing ad board + bench)
            pushProp(darkBoxes, px - rx * 1.9, SW_H + 1.35, pz - rz * 1.9, 0.12, 2.7, 0.12, rotY);
            pushProp(darkBoxes, px + rx * 1.9, SW_H + 1.35, pz + rz * 1.9, 0.12, 2.7, 0.12, rotY);
            pushProp(darkBoxes, px + fx * 0.35, SW_H + 2.72, pz + fz * 0.35, 4.3, 0.14, 1.65, rotY);
            pushProp(glassBoxes, px - fx * 0.32, SW_H + 1.38, pz - fz * 0.32, 3.65, 2.35, 0.07, rotY);
            pushProp(adGlow, px + rx * 1.92, SW_H + 1.4, pz + rz * 1.92, 0.18, 1.95, 1.15, rotY);
            pushProp(woodBoxes, px, SW_H + 0.48, pz, 2.5, 0.1, 0.5, rotY);
            pushProp(darkBoxes, px - rx * 0.9, SW_H + 0.24, pz - rz * 0.9, 0.1, 0.48, 0.44, rotY);
            pushProp(darkBoxes, px + rx * 0.9, SW_H + 0.24, pz + rz * 0.9, 0.1, 0.48, 0.44, rotY);
            addOBB(px, pz, 2.1, 0.72, rotY, 0, 3.0);
          } else if (roll < 0.44) {
            // Park Bench + Urban Trash Bin beside it
            pushProp(woodBoxes, px, SW_H + 0.48, pz, 2.1, 0.1, 0.54, rotY);
            pushProp(woodBoxes, px - fx * 0.24, SW_H + 0.84, pz - fz * 0.24, 2.1, 0.44, 0.09, rotY);
            pushProp(darkBoxes, px - rx * 0.85, SW_H + 0.25, pz - rz * 0.85, 0.1, 0.5, 0.48, rotY);
            pushProp(darkBoxes, px + rx * 0.85, SW_H + 0.25, pz + rz * 0.85, 0.1, 0.5, 0.48, rotY);
            const binX = px + rx * 1.65, binZ = pz + rz * 1.65;
            registerDynProp("bin", dynBinList, binX, SW_H + 0.46, binZ, rotY, { lidColor: 0x15803d });
          } else if (roll < 0.62) {
            // Glowing Street Drink/Snack Vending Machine + Knockable Trash Bin
            pushProp(darkBoxes, px, SW_H + 1.05, pz, 1.15, 2.1, 0.82, rotY);
            pushProp(vendingGlow, px + fx * 0.42, SW_H + 1.24, pz + fz * 0.42, 0.88, 1.18, 0.05, rotY);
            pushProp(silverBoxes, px + fx * 0.42, SW_H + 0.42, pz + fz * 0.42, 0.82, 0.28, 0.06, rotY);
            const binX = px - rx * 0.98, binZ = pz - rz * 0.98;
            registerDynProp("bin", dynBinList, binX, SW_H + 0.46, binZ, rotY, { lidColor: 0x1d4ed8 });
            addOBB(px, pz, 0.62, 0.48, rotY, 0, 2.4);
          } else if (roll < 0.84) {
            // Raised Concrete Planter Box + Manicured Street Tree
            pushProp(planterBoxes, px, SW_H + 0.32, pz, 1.65, 0.64, 1.65, rotY);
            pushProp(stTrunks, px, SW_H + 1.9, pz, 0.22, 3.2, 0.22);
            pushProp(stCrowns, px, SW_H + 4.1, pz, 1.55, 1.65, 1.55);
            addCircleCollider(px, pz, 0.72, 0, 4.5, false);
          } else {
            // Sidewalk Cafe Bistro Table + Knockable Colorful Patio Umbrella
            const umbPalette = [0xe11d48, 0x0284c7, 0xd97706, 0x059669];
            const uCol = umbPalette[Math.floor(hash21JS(px, pz) * umbPalette.length)];
            pushProp(darkBoxes, px, SW_H + 0.78, pz, 1.05, 0.08, 1.05, rotY);
            registerDynProp("umbrella", dynUmbrellaList, px, SW_H + 1.25, pz, rotY, { colHex: uCol });
          }
        }
      }

      const propCylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
      const propCrownGeo = new THREE.DodecahedronGeometry(1, 1);

      const flushProp = (geo, mat, list, castShadow = true) => {
        if (!list.length) return;
        const inst = new THREE.InstancedMesh(geo, mat, list.length);
        inst.frustumCulled = false;
        inst.castShadow = castShadow;
        inst.receiveShadow = true;
        const c = new THREE.Color();
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          dummy.position.set(it.x, it.y, it.z);
          dummy.rotation.set(0, it.ry || 0, 0);
          dummy.scale.set(it.sx, it.sy, it.sz);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          if (it.colHex !== null && it.colHex !== undefined) {
            c.setHex(it.colHex);
            inst.setColorAt(i, c);
          }
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.updateMatrix();
        inst.matrixAutoUpdate = false;
        streetPropsGroup.add(inst);
      };

      flushProp(uBox, metalDarkMat, darkBoxes, false);
      flushProp(uBox, metalSilverMat, silverBoxes, false);
      flushProp(uBox, benchWoodMat, woodBoxes, false);
      flushProp(uBox, mailBlueMat, blueBoxes, false);
      flushProp(uBox, shelterGlassMat, glassBoxes, false);
      flushProp(uBox, vendingScreenMat, vendingGlow, false);
      flushProp(uBox, adPanelMat, adGlow, false);
      flushProp(uBox, signBlueMat, signPlates, false);
      flushProp(uBox, planterConcMat, planterBoxes, false);
      flushProp(propCylGeo, streetTrunkMat, stTrunks, true);
      flushProp(propCrownGeo, streetLeafMat, stCrowns, true);

      // Build InstancedMeshes for Knockable Street Props
      const dynBinLidMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52 });
      const _cTmp = new THREE.Color();

      if (dynHydrantList.length) {
        const hb = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.19, 0.80, 10), hydrantRedMat, dynHydrantList.length);
        const hc = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.13, 0.13), metalSilverMat, dynHydrantList.length);
        hb.frustumCulled = hc.frustumCulled = false;
        hb.castShadow = false;
        dynHydrantList.forEach((p, i) => {
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.ry, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          hb.setMatrixAt(i, dummy.matrix);
          dummy.position.set(p.x, p.y + 0.14, p.z);
          dummy.updateMatrix();
          hc.setMatrixAt(i, dummy.matrix);
        });
        hb.instanceMatrix.needsUpdate = hc.instanceMatrix.needsUpdate = true;
        hb.updateMatrix(); hb.matrixAutoUpdate = false;
        hc.updateMatrix(); hc.matrixAutoUpdate = false;
        streetPropsGroup.add(hb);
        streetPropsGroup.add(hc);
        dynMeshes.hydrantBody = hb;
        dynMeshes.hydrantCap = hc;
      }

      if (dynBinList.length) {
        const bb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.92, 0.52), metalDarkMat, dynBinList.length);
        const bl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.15, 0.56), dynBinLidMat, dynBinList.length);
        bb.frustumCulled = bl.frustumCulled = false;
        bb.castShadow = false;
        dynBinList.forEach((p, i) => {
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.ry, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bb.setMatrixAt(i, dummy.matrix);
          dummy.position.set(p.x, p.y + 0.50, p.z);
          dummy.updateMatrix();
          bl.setMatrixAt(i, dummy.matrix);
          _cTmp.setHex(p.lidColor || 0x15803d);
          bl.setColorAt(i, _cTmp);
        });
        bb.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = true;
        if (bl.instanceColor) bl.instanceColor.needsUpdate = true;
        bb.updateMatrix(); bb.matrixAutoUpdate = false;
        bl.updateMatrix(); bl.matrixAutoUpdate = false;
        streetPropsGroup.add(bb);
        streetPropsGroup.add(bl);
        dynMeshes.binBody = bb;
        dynMeshes.binLid = bl;
      }

      if (dynBollardList.length) {
        const pb = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.095, 0.84, 8), metalDarkMat, dynBollardList.length);
        const pr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.092, 0.092, 0.14, 8), yellowAccentMat, dynBollardList.length);
        pb.frustumCulled = pr.frustumCulled = false;
        pb.castShadow = false;
        dynBollardList.forEach((p, i) => {
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.ry, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pb.setMatrixAt(i, dummy.matrix);
          dummy.position.set(p.x, p.y + 0.30, p.z);
          dummy.updateMatrix();
          pr.setMatrixAt(i, dummy.matrix);
        });
        pb.instanceMatrix.needsUpdate = pr.instanceMatrix.needsUpdate = true;
        pb.updateMatrix(); pb.matrixAutoUpdate = false;
        pr.updateMatrix(); pr.matrixAutoUpdate = false;
        streetPropsGroup.add(pb);
        streetPropsGroup.add(pr);
        dynMeshes.bollardBody = pb;
        dynMeshes.bollardRing = pr;
      }

      if (dynUmbrellaList.length) {
        const up = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 2.5, 7), metalDarkMat, dynUmbrellaList.length);
        const ut = new THREE.InstancedMesh(new THREE.ConeGeometry(1.55, 0.58, 8), umbrellaMat, dynUmbrellaList.length);
        up.frustumCulled = ut.frustumCulled = false;
        ut.castShadow = true;
        dynUmbrellaList.forEach((p, i) => {
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.ry, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          up.setMatrixAt(i, dummy.matrix);
          dummy.position.set(p.x, p.y + 1.33, p.z);
          dummy.updateMatrix();
          ut.setMatrixAt(i, dummy.matrix);
          _cTmp.setHex(p.colHex || 0xe11d48);
          ut.setColorAt(i, _cTmp);
        });
        up.instanceMatrix.needsUpdate = ut.instanceMatrix.needsUpdate = true;
        if (ut.instanceColor) ut.instanceColor.needsUpdate = true;
        up.updateMatrix(); up.matrixAutoUpdate = false;
        ut.updateMatrix(); ut.matrixAutoUpdate = false;
        streetPropsGroup.add(up);
        streetPropsGroup.add(ut);
        dynMeshes.umbPole = up;
        dynMeshes.umbTop = ut;
      }

      sidewalkMatRef = swMat;
    })();

    // =========================================================================
    // 12. SIX ARCHITECTURAL CITIES (ZERO OVERLAP WITH ROADS, CURVES & SKYWAYS)
    // =========================================================================
    const _hkMtrKeepouts = [
      [7672, 332], [7708, 604], [7754, 985], [7794, 1282],
      [7740, 2256], [8068, 2256], [8244, -1334],
    ];
    // Reserved hero pads for photo-1.jpg 3D architectural landmark catalog
    const _photoHeroKeepouts = [
      [44, -52, 18], [-42, -52, 18], [44, -118, 18], [-42, -124, 18],
      [36, 40, 14], [76, 68, 20], [122, 68, 20], [-195, 62, 20], [122, -56, 18],
      [-160, 1080, 22], [1560, -1090, 22], [165, 1060, 22], [1380, -160, 20],
      [-735, 150, 22], [-210, -1260, 24], [-2380, -180, 26], [8120, 2060, 22],
      [2860, 2860, 22], [3160, 2840, 16],
    ];
    function isClearOfRoadsAndWater(cx, cz, hw, hd) {
      // Strictly inside island land with >= 4.5m seawall clearance (no buildings hanging over water!)
      const edgePad = 4.5;
      if (
        !isOnIslandLand(cx, cz) ||
        !isOnIslandLand(cx - hw - edgePad, cz - hd - edgePad) ||
        !isOnIslandLand(cx + hw + edgePad, cz - hd - edgePad) ||
        !isOnIslandLand(cx - hw - edgePad, cz + hd + edgePad) ||
        !isOnIslandLand(cx + hw + edgePad, cz + hd + edgePad)
      ) {
        return false;
      }
      // Guarantee ZERO building-vs-building overlaps anywhere in the world!
      if (overlapsExistingBuilding(cx, cz, hw, hd, 2.2)) return false;

      // Clear HK MTR stations, Westport cranes/containers, Emerald lighthouse & TST Clock Tower
      for (let m = 0; m < _hkMtrKeepouts.length; m++) {
        if (Math.hypot(cx - _hkMtrKeepouts[m][0], cz - _hkMtrKeepouts[m][1]) < Math.max(hw, hd) + 12.0) return false;
      }
      for (let hp = 0; hp < _photoHeroKeepouts.length; hp++) {
        const kp = _photoHeroKeepouts[hp];
        if (Math.hypot(cx - kp[0], cz - kp[1]) < Math.max(hw, hd) + kp[2]) return false;
      }
      if (cx + hw > -2315 && cx - hw < -2155 && cz + hd > 95 && cz - hd < 195) return false;  // Westport Cranes & Containers
      if (cx + hw > 4350 && cx - hw < 4410 && cz + hd > 3930 && cz - hd < 3990) return false; // Emerald Lighthouse
      if (cx + hw > 7658 && cx - hw < 7702 && cz + hd > 1342 && cz - hd < 1388) return false; // TST Clock Tower
      if (cx + hw > 4470 && cx - hw < 4525 && cz + hd > 2715 && cz - hd < 2765) return false; // Emerald Headland Lighthouse
      if (cx + hw > -2035 && cx - hw < -1985 && cz + hd > 3955 && cz - hd < 4005) return false; // Obsidian Cape Lighthouse
      if (cx + hw > -2542 && cx - hw < -2488 && (Math.abs(cz + 340) < hd + 24 || Math.abs(cz - 80) < hd + 24 || Math.abs(cz - 440) < hd + 24 || Math.abs(cz - 680) < hd + 24)) return false; // Westport 4 Quay Gantry Cranes

      const pad = 6.2;
      for (let i = 0; i < flatRoadRects.length; i++) {
        const r = flatRoadRects[i];
        if (cx + hw + pad > r.minX && cx - hw - pad < r.maxX && cz + hd + pad > r.minZ && cz - hd - pad < r.maxZ) {
          return false;
        }
      }
      if (customRoads && customRoads.isNearAnyCorridor(cx, cz, Math.max(hw, hd) + 5.5)) {
        return false;
      }
      if (cx + hw > 148 && cx - hw < 182 && cz + hd > -245 && cz - hd < 265) {
        return false;
      }
      if (cx + hw > SKYWAY_EW.rampUpStart - 10 && cx - hw < SKYWAY_EW.rampDownEnd + 10 && Math.abs(cz - SKYWAY_EW.coord) < SKYWAY_EW.halfW + hd + 3.2) {
        return false;
      }
      if (cz + hd > SKYWAY_NS.rampUpStart - 10 && cz - hd < SKYWAY_NS.rampDownEnd + 10 && Math.abs(cx - SKYWAY_NS.coord) < SKYWAY_NS.halfW + hw + 3.2) {
        return false;
      }
      if (cx + hw > SKYWAY_SOLARA.rampUpStart - 12 && cx - hw < SKYWAY_SOLARA.rampDownEnd + 10 && Math.abs(cz - SKYWAY_SOLARA.coord) < SKYWAY_SOLARA.halfW + hd + 3.2) {
        return false;
      }
      if (cx + hw > 1255 && cx - hw < 1305 && cz + hd > -1155 && cz - hd < -775) {
        return false;
      }

      const hole = ISLANDS[1].hole;
      if (cx + hw + 6 > hole.minX && cx - hw - 6 < hole.maxX && cz + hd + 6 > hole.minZ && cz - hd - 6 < hole.maxZ) {
        return false;
      }
      for (let i = 0; i < ramps.length; i++) {
        if (Math.hypot(cx - ramps[i].x, cz - ramps[i].z) < 28) return false;
      }
      if (Math.hypot(cx - 110, cz + 120) < 36) return false;
      if (Math.hypot(cx - 90, cz - 1075) < 42) return false;
      if (Math.hypot(cx - 1640, cz + 1260) < 42) return false;
      // Clear Drive-In Landmarks (Spiral Garage, Car Washes, Golden Bay Toll Plaza)
      if (cx + hw > -234 && cx - hw < -110 && cz + hd > -328 && cz - hd < -246) return false;
      if (cx + hw > 66 && cx - hw < 104 && cz + hd > -326 && cz - hd < -246) return false;
      if (cx + hw > 1160 && cx - hw < 1200 && cz + hd > -364 && cz - hd < -286) return false;
      if (cx + hw > 292 && cx - hw < 324 && cz + hd > -22 && cz - hd < 22) return false;
      // Clear New World Infrastructure Landmarks (Stadium, Observatory, Spaceport, Solar Farm, Gas/EV Hubs, Helipads)
      if (cx + hw > 2510 && cx - hw < 2790 && cz + hd > 2030 && cz - hd < 2290) return false; // Horizon Grand Stadium
      if (cx + hw > 3930 && cx - hw < 4150 && cz + hd > 2040 && cz - hd < 2280) return false; // Emerald Observatory
      if (cx + hw > -3520 && cx - hw < -3160 && cz + hd > 2580 && cz - hd < 2940) return false; // Obsidian Spaceport
      if (cx + hw > 2520 && cx - hw < 2800 && cz + hd > 100 && cz - hd < 560) return false; // Redrock Solar Farm
      if (cx + hw > -375 && cx - hw < -295 && cz + hd > -165 && cz - hd < -75) return false; // Metro EV/Gas Hub
      if (cx + hw > 2600 && cx - hw < 2700 && cz + hd > -730 && cz - hd < -630) return false; // Redrock EV/Gas Hub
      if (cx + hw > 3090 && cx - hw < 3190 && cz + hd > 2190 && cz - hd < 2290) return false; // Emerald EV/Gas Hub
      if (cx + hw > -2370 && cx - hw < -2270 && cz + hd > 2170 && cz - hd < 2270) return false; // Obsidian EV/Gas Hub
      if (cx + hw > -370 && cx - hw < -310 && cz + hd > 150 && cz - hd < 210) return false; // Metro Helipad
      if (cx + hw > 3560 && cx - hw < 3720 && cz + hd > 3895 && cz - hd < 3975) return false; // Ferris Pier
      if (cx + hw > -112 && cx - hw < -58 && cz + hd > -314 && cz - hd < -258) return false;
      if (cx + hw > 213 && cx - hw < 267 && cz + hd > 967 && cz - hd < 1023) return false;
      if (cx + hw > -767 && cx - hw < -713 && cz + hd > 297 && cz - hd < 353) return false;
      if (cx + hw > 1353 && cx - hw < 1407 && cz + hd > -354 && cz - hd < -298) return false;
      if (cx + hw > -1260 && cx - hw < 1680 && cz + hd > 2350 && cz - hd < 2570) return false;
      if (cx + hw > 410 && cx - hw < 1560 && cz + hd > 710 && cz - hd < 1430) return false;
      if (cx + hw > 5080 && cx - hw < 6420 && cz + hd > 440 && cz - hd < 780) return false; // HKG Airport Runway & Terminal
      if (cx + hw > 5880 && cx - hw < 6200 && cz + hd > 1890 && cz - hd < 2210) return false; // Lantau Big Buddha Peak
      if (cx + hw > 7540 && cx - hw < 7860 && cz + hd > 2760 && cz - hd < 3120) return false; // Victoria Peak
      if (cx + hw > 7540 && cx - hw < 8280 && cz + hd > 1860 && cz - hd < 2210) return false; // IFC Two, BoC Tower, HKCEC, Wheel
      if (cx + hw > 7280 && cx - hw < 7460 && cz + hd > 1080 && cz - hd < 1280) return false; // ICC West Kowloon
      if (cx + hw > 7300 && cx - hw < 7620 && cz + hd > -1820 && cz - hd < -1440) return false; // Tai Mo Shan
      if (cx + hw > 8240 && cx - hw < 8500 && cz + hd > -1280 && cz - hd < -920) return false; // Sha Tin Racecourse
      if (cx + hw > 8340 && cx - hw < 8420 && cz + hd > 2200 && cz - hd < 2280) return false; // HK Central Tire Garage
      if (cx + hw > 7880 && cx - hw < 7960 && cz + hd > 540 && cz - hd < 620) return false; // HK Kowloon Tire Garage
      // Clear Bespoke World Civic Hero Buildings (Hospitals, Fire/Police, Bank, Cinemas, Town Hall, Central Station, Pavilions, Water Towers)
      if (cx + hw > -226 && cx - hw < -164 && cz + hd > 162 && cz - hd < 218) return false;   // Metro Hospital
      if (cx + hw > 44 && cx - hw < 96 && cz + hd > 166 && cz - hd < 214) return false;       // Metro Fire Station
      if (cx + hw > -224 && cx - hw < -166 && cz + hd > -205 && cz - hd < -145) return false; // Metro Police HQ
      if (cx + hw > 40 && cx - hw < 96 && cz + hd > -218 && cz - hd < -162) return false;     // Metro Classical Bank
      if (cx + hw > -224 && cx - hw < -166 && cz + hd > -86 && cz - hd < -34) return false;   // Metro Art Deco Cinema
      if (cx + hw > 2618 && cx - hw < 2682 && cz + hd > 2680 && cz - hd < 2740) return false; // Emerald Clock-Tower Town Hall
      if (cx + hw > 3112 && cx - hw < 3168 && cz + hd > 2684 && cz - hd < 2736) return false; // Emerald Firehouse
      if (cx + hw > 3608 && cx - hw < 3672 && cz + hd > 2680 && cz - hd < 2740) return false; // Emerald Coastal Hospital
      if (cx + hw > 52 && cx - hw < 128 && cz + hd > 1268 && cz - hd < 1332) return false;    // Apexia Glass-Vault Central Station
      if (cx + hw > -272 && cx - hw < -208 && cz + hd > 800 && cz - hd < 860) return false;   // Apexia Medical Center
      if (cx + hw > 1364 && cx - hw < 1436 && cz + hd > -1292 && cz - hd < -1228) return false; // Solara Curved Aero Pavilion
      if (cx + hw > -2272 && cx - hw < -2228 && cz + hd > 68 && cz - hd < 112) return false;  // Westport Water Tower
      if (cx + hw > 2628 && cx - hw < 2672 && cz + hd > -262 && cz - hd < -218) return false; // Redrock Water Tower
      if (cx + hw > 218 && cx - hw < 262 && cz + hd > -1262 && cz - hd < -1218) return false; // Pinecrest Water Tower
      if (cx + hw > -998 && cx - hw < -942 && cz + hd > 84 && cz - hd < 136) return false;    // Kuroshio Neon Cinema
      if (cx + hw > 8218 && cx - hw < 8282 && cz + hd > 852 && cz - hd < 908) return false;   // HK Kowloon Medical Center
      return true;
    }

    const facadeStyles = [
      "glass", "solara", "artdeco", "resort", "alpine", "warehouse", "cyber",
      "brick", "mediterranean", "brutalist", "obsidian",
      "cottage_cream", "townhome_terracotta", "modern_terrace", "factory_brick", "futurist_white",
      "tonglau_mint", "tonglau_ochre", "tonglau_rose", "tonglau_slate", "hk_housing", "hk_pencil", "hk_commercial",
    ];
    const buildingMaterials = [];
    const facadeMats = {};
    facadeStyles.forEach((st) => {
      const { map, emissiveMap, roughnessMap, normalMap } = createFacadeTexture(st);
      const isGlass = st === "glass" || st === "cyber" || st === "solara" || st === "obsidian" || st === "futurist_white" || st === "modern_terrace" || st === "hk_commercial";
      const nScale = isGlass ? 1.85 : 2.35;
      const mat = new THREE.MeshStandardMaterial({
        map,
        emissiveMap,
        roughnessMap,
        normalMap,
        normalScale: new THREE.Vector2(nScale, nScale),
        emissive: new THREE.Color(isGlass ? 0xdbeafe : 0xfff3cf),
        emissiveIntensity: 0.92,
        roughness: 1.0,
        metalness: isGlass ? 0.42 : 0.12,
      });
      // World-space crisp UV projection (zero stretching/blurring on tall towers or wide blocks)
      const tileW = isGlass ? 26.0 : st === "warehouse" || st === "factory_brick" ? 28.0 : 20.0;
      const tileH = isGlass ? 48.0 : st === "cottage_cream" || st === "alpine" ? 28.0 : 38.0;
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
            varying float vBldWorldY;
            varying float vBldIsRoof;`
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            vec4 _bldPos = vec4( transformed, 1.0 );
            vec3 _bldNrm = objectNormal;
            #ifdef USE_INSTANCING
              _bldPos = instanceMatrix * _bldPos;
              _bldNrm = mat3( instanceMatrix ) * _bldNrm;
            #endif
            _bldPos = modelMatrix * _bldPos;
            _bldNrm = normalize( mat3( modelMatrix ) * _bldNrm );
            vBldWorldY = _bldPos.y;
            vBldIsRoof = abs( _bldNrm.y );
            if ( vBldIsRoof < 0.65 ) {
              vec2 _wsUv = abs( _bldNrm.x ) > abs( _bldNrm.z )
                ? vec2( _bldPos.z / ${tileW.toFixed(1)}, _bldPos.y / ${tileH.toFixed(1)} )
                : vec2( _bldPos.x / ${tileW.toFixed(1)}, _bldPos.y / ${tileH.toFixed(1)} );
              #ifdef USE_UV
                vUv = _wsUv;
              #endif
            }`
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            varying float vBldWorldY;
            varying float vBldIsRoof;`
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            // Subtle architectural ground contact AO & clean roof darkening for stronger 3D volume
            float _groundAO = mix( 0.72, 1.0, smoothstep( 0.0, 9.0, vBldWorldY ) );
            diffuseColor.rgb *= _groundAO;
            if ( vBldIsRoof > 0.65 ) {
              diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.22, 0.25, 0.30 ), 0.65 );
            }`
          );
      };
      mat.customProgramCacheKey = () => `bld3d_${tileW}_${tileH}`;
      facadeMats[st] = mat;
      buildingMaterials.push(mat);
    });

    // Iconic 260m Apexia Spire Landmark
    const apexSpireGrp = new THREE.Group();
    [
      { w: 34, h: 78, y: 39, mat: facadeMats.glass },
      { w: 26, h: 72, y: 114, mat: facadeMats.cyber },
      { w: 18, h: 58, y: 179, mat: facadeMats.glass },
    ].forEach((tr, idx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(tr.w, tr.h, tr.w), tr.mat);
      m.position.y = tr.y;
      m.rotation.y = idx * 0.25;
      m.castShadow = true;
      apexSpireGrp.add(m);
      const nRing = new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.8, 1.2, tr.w + 0.8), neonMaterials[idx % 2 === 0 ? 0 : 1]);
      nRing.position.y = tr.y + tr.h * 0.5;
      nRing.rotation.y = idx * 0.25;
      apexSpireGrp.add(nRing);
    });
    const spireNeedle = new THREE.Mesh(new THREE.ConeGeometry(2.6, 56, 8), needleMat);
    spireNeedle.position.y = 236;
    apexSpireGrp.add(spireNeedle);
    const spireBeacon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 10), neonMaterials[3]);
    spireBeacon.position.y = 264;
    apexSpireGrp.add(spireBeacon);
    apexSpireGrp.position.set(90, 0, 1075);
    scene.add(apexSpireGrp);
    addAABB(72.5, 107.5, 1057.5, 1092.5, -2, 265, true);

    // Solara Mesa Solar Halo Spire Landmark
    const solaraSpire = new THREE.Group();
    const sShaft = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 15.0, 175, 14), facadeMats.solara);
    sShaft.position.y = 87.5;
    sShaft.castShadow = true;
    solaraSpire.add(sShaft);
    const sHalo = new THREE.Mesh(new THREE.TorusGeometry(22.0, 2.2, 10, 28), neonMaterials[4]);
    sHalo.position.y = 185;
    solaraSpire.add(sHalo);
    solaraSpire.position.set(1640, 0, -1260);
    scene.add(solaraSpire);
    addCircleCollider(1640, -1260, 15.2, -2, 195, true);

    // Kuroshio Neon Twin-Tower Skybridge
    const kuroBridge = new THREE.Mesh(new THREE.BoxGeometry(58, 5.2, 8.5), facadeMats.cyber);
    kuroBridge.position.set(-860, 48, 400);
    scene.add(kuroBridge);
    const kuroBridgeNeon = new THREE.Mesh(new THREE.BoxGeometry(58.4, 0.9, 8.9), neonMaterials[2]);
    kuroBridgeNeon.position.set(-860, 45.2, 400);
    scene.add(kuroBridgeNeon);

    const roofDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const spireMetalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
    const pitchedRoofMat = new THREE.MeshStandardMaterial({ color: 0x6b3228, roughness: 0.85 });
    const gableRedMat = new THREE.MeshStandardMaterial({ color: 0xb54434, roughness: 0.82 });
    const gableBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.72, metalness: 0.12 });
    const gableSnowMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.78 });
    const gableSteelMat = new THREE.MeshStandardMaterial({ color: 0x526275, roughness: 0.52, metalness: 0.45 });
    const sawtoothMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.58, metalness: 0.42 });
    const domeGlassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.65, roughness: 0.16, emissive: 0x0c4a6e, emissiveIntensity: 0.22 });
    const domeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 0.36, metalness: 0.14 });
    const rooftopGardenMat = new THREE.MeshStandardMaterial({ color: 0x4d9a3d, roughness: 0.88 });
    const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.08 });
    const awningRedMat = new THREE.MeshStandardMaterial({ color: 0xdc3545, roughness: 0.62 });
    const awningBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.62 });
    const awningOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea7a26, roughness: 0.62 });
    const chimneyBrickMat = new THREE.MeshStandardMaterial({ color: 0x8f4635, roughness: 0.88 });
    const smokestackMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.68, metalness: 0.22 });
    const smokestackStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
    const siloMetalMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.65, roughness: 0.35 });
    const containerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.3 });

    const boxBatches = {
      glass: [], solara: [], artdeco: [], resort: [], alpine: [], warehouse: [], cyber: [],
      brick: [], mediterranean: [], brutalist: [], obsidian: [],
      cottage_cream: [], townhome_terracotta: [], modern_terrace: [], factory_brick: [], futurist_white: [],
      tonglau_mint: [], tonglau_ochre: [], tonglau_rose: [], tonglau_slate: [], hk_housing: [], hk_pencil: [], hk_commercial: [],
      roof: [], container: [],
    };
    const cylBatches = {
      glass: [], solara: [], cyber: [], resort: [], brutalist: [], obsidian: [], futurist_white: [],
      tonglau_mint: [], tonglau_ochre: [], tonglau_rose: [], tonglau_slate: [], hk_commercial: [], silo: [],
    };
    const twistedBatches = { glass: [], futurist_white: [], cyber: [], hk_commercial: [] };
    const slopedBatches = { glass: [], futurist_white: [], solara: [], obsidian: [], hk_commercial: [] };
    const gableBatches = { red: [], blue: [], snow: [], steel: [] };
    const sawtoothBatch = [];
    const domeGlassBatch = [];
    const domeWhiteBatch = [];
    const vaultGlassBatch = [];
    const rooftopGardenBatch = [];
    const whiteTrimBatch = [];
    const awningBatches = { red: [], blue: [], orange: [] };
    const chimneyBatch = [];
    const smokestackBatch = [];
    const smokestackStripeBatch = [];
    const spireBatch = [];
    const pitchedRoofBatch = [];
    const neonBatches = neonMaterials.map(() => []);
    const treeBatch = [];
    const lampBatch = [];

    function pushT(list, x, y, z, sx, sy, sz, ry = 0, colorHex = null) {
      list.push({ x, y, z, sx, sy, sz, ry, colorHex });
    }

    let seed = 8842;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // 1) Metro Bay City (Dense multi-style waterfront downtown)
    const metroZones = [
      [-248, -142, -226, -16], [-118, -16, -226, -16], [16, 208, -226, -16],
      [-248, -142, 16, 108], [-118, -16, 16, 108], [16, 208, 16, 108],
      [-248, -16, 134, 248], [16, 208, 134, 248],
      [-406, -274, -326, 366], [234, 308, -326, 366],
      [-256, 212, -326, -254], [-256, 212, 274, 366],
    ];

    metroZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 34));
      const rows = Math.max(1, Math.floor((z1 - z0) / 34));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 4;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 4;
          const w = Math.min(stepX - 6, 16 + rand() * 12);
          const d = Math.min(stepZ - 6, 16 + rand() * 12);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;

          const roll = rand();
          const rotQ = Math.floor(rand() * 4) * (Math.PI * 0.5);
          if (roll < 0.20) {
            // Classic Stepped Art Deco Spire Tower
            const h1 = 24 + rand() * 18;
            const h2 = 30 + rand() * 42;
            const h3 = 18 + rand() * 22;
            pushT(boxBatches.artdeco, px, h1 / 2, pz, w, h1, d);
            pushT(whiteTrimBatch, px, h1 + 0.4, pz, w + 0.8, 0.8, d + 0.8);
            pushT(boxBatches.artdeco, px, h1 + h2 / 2, pz, w * 0.68, h2, d * 0.68);
            pushT(boxBatches.artdeco, px, h1 + h2 + h3 / 2, pz, w * 0.42, h3, d * 0.42);
            pushT(spireBatch, px, h1 + h2 + h3 + 11, pz, 1.3, 22, 1.3);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2 + h3, true);
          } else if (roll < 0.40) {
            // Sleek Sloped-Crown Modern Glass / Pearl Skyscraper
            const h = 48 + rand() * 64;
            const st = rand() > 0.45 ? "futurist_white" : "glass";
            const swapXZ = Math.abs(Math.sin(rotQ)) > 0.5;
            const cw = swapXZ ? d : w, cd = swapXZ ? w : d;
            pushT(slopedBatches[st], px, h * 0.5, pz, cw * 0.92, h, cd * 0.92, rotQ);
            pushT(whiteTrimBatch, px, 2.6, pz, w * 1.02, 5.2, d * 1.02);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h, true);
          } else if (roll < 0.60) {
            // Terraced Sky-Garden Residential High-Rise with lush green setbacks
            const h1 = 16 + rand() * 12;
            const h2 = 14 + rand() * 14;
            const h3 = 12 + rand() * 12;
            pushT(boxBatches.modern_terrace, px, h1 * 0.5, pz, w, h1, d);
            pushT(whiteTrimBatch, px, h1 + 0.35, pz, w + 0.9, 0.7, d + 0.9);
            pushT(rooftopGardenBatch, px + w * 0.22, h1 + 1.1, pz + d * 0.22, w * 0.48, 1.4, d * 0.48);
            pushT(boxBatches.modern_terrace, px - w * 0.14, h1 + h2 * 0.5, pz - d * 0.14, w * 0.68, h2, d * 0.68);
            pushT(whiteTrimBatch, px - w * 0.14, h1 + h2 + 0.35, pz - d * 0.14, w * 0.72, 0.7, d * 0.72);
            pushT(rooftopGardenBatch, px - w * 0.14, h1 + h2 + 1.0, pz - d * 0.14, w * 0.58, 1.3, d * 0.58);
            pushT(boxBatches.modern_terrace, px - w * 0.22, h1 + h2 + h3 * 0.5, pz - d * 0.22, w * 0.46, h3, d * 0.46);
            pushT(rooftopGardenBatch, px - w * 0.22, h1 + h2 + h3 + 0.9, pz - d * 0.22, w * 0.40, 1.3, d * 0.40);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2 + h3, true);
          } else if (roll < 0.78) {
            // European Brick & Terracotta Walk-Up Townhome with cornice & striped cafe awning
            const h = 16 + rand() * 14;
            const st = rand() > 0.45 ? "townhome_terracotta" : "brick";
            pushT(boxBatches[st], px, h * 0.5, pz, w * 0.92, h, d * 0.92);
            pushT(whiteTrimBatch, px, h + 0.55, pz, w * 0.98, 1.1, d * 0.98);
            pushT(boxBatches.roof, px, h + 1.5, pz, w * 0.64, 1.8, d * 0.64);
            const awn = rand() > 0.5 ? awningBatches.red : awningBatches.blue;
            pushT(awn, px, 4.1, pz + d * 0.49, w * 0.78, 1.0, 2.2);
            pushT(awn, px, 4.1, pz - d * 0.49, w * 0.78, 1.0, 2.2);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 2, true);
          } else if (roll < 0.90) {
            // Cozy 2-Storey Corner Cafe / Bakery Shop with pitched roof & colorful awnings
            const h = 8.5 + rand() * 4.5;
            pushT(boxBatches.cottage_cream, px, h * 0.5, pz, w * 0.86, h, d * 0.86);
            pushT(whiteTrimBatch, px, h + 0.45, pz, w * 0.94, 0.9, d * 0.94);
            const awn = rand() > 0.66 ? awningBatches.orange : rand() > 0.33 ? awningBatches.red : awningBatches.blue;
            pushT(awn, px, 3.8, pz + d * 0.46, w * 0.74, 1.1, 2.4);
            pushT(awn, px + w * 0.46, 3.8, pz, 2.4, 1.1, d * 0.74);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 1, true);
          } else {
            for (let t = 0; t < 4; t++) {
              treeBatch.push({ x: px + (rand() - 0.5) * 20, z: pz + (rand() - 0.5) * 20, s: 0.9 + rand() * 0.5 });
            }
          }
        }
      }
    });

    // 2) Palm Island Marina (Dense beachfront resorts & coastal villas)
    const palmZones = [
      [1096, 1264, -266, -16], [1296, 1526, -266, -16], [1096, 1264, 16, 246],
      [1296, 1590, 16, 246], [974, 1066, -366, 346], [1556, 1646, -366, 30],
      [1074, 1546, -366, -294], [1074, 1264, 274, 346],
    ];

    palmZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 36));
      const rows = Math.max(1, Math.floor((z1 - z0) / 36));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 4;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 4;
          const w = Math.min(stepX - 6, 16 + rand() * 12);
          const d = Math.min(stepZ - 6, 16 + rand() * 12);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;

          const roll = rand();
          const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
          if (roll < 0.36) {
            // Terraced Coastal Sky-Garden Resort Condo with white slab decks & lush green roofs
            const h1 = 15 + rand() * 14;
            const h2 = 14 + rand() * 16;
            pushT(boxBatches.modern_terrace, px, h1 * 0.5, pz, w, h1, d);
            pushT(whiteTrimBatch, px, h1 + 0.4, pz, w + 1.0, 0.8, d + 1.0);
            pushT(rooftopGardenBatch, px + w * 0.2, h1 + 1.1, pz, w * 0.5, 1.4, d * 0.82);
            pushT(boxBatches.modern_terrace, px - w * 0.16, h1 + h2 * 0.5, pz, w * 0.64, h2, d * 0.82);
            pushT(whiteTrimBatch, px - w * 0.16, h1 + h2 + 0.4, pz, w * 0.68, 0.8, d * 0.86);
            pushT(rooftopGardenBatch, px - w * 0.16, h1 + h2 + 1.1, pz, w * 0.56, 1.4, d * 0.74);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2 + 1.5, true);
          } else if (roll < 0.58) {
            // Curved Glass-Vault Marina Pavilion / Boutique Beachfront Hotel
            const h = 14 + rand() * 16;
            pushT(boxBatches.futurist_white, px, h * 0.5, pz, w * 0.94, h, d * 0.94);
            pushT(whiteTrimBatch, px, h + 0.4, pz, w * 1.0, 0.8, d * 1.0);
            const _vs = Math.abs(Math.sin(rotQ)) > 0.5;
            pushT(vaultGlassBatch, px, h + 0.6, pz, (_vs ? d : w) * 0.88, 7.5 + rand() * 3.5, (_vs ? w : d) * 0.88, rotQ);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 8, true);
          } else if (roll < 0.82) {
            // Charming Coastal Villa Cottage with real Blue or Red Gable Roof & Striped Awning
            const h = 8.0 + rand() * 4.5;
            const roofH = 4.6 + rand() * 2.0;
            pushT(boxBatches.cottage_cream, px, h * 0.5, pz, w * 0.84, h, d * 0.84);
            const _gs = Math.abs(Math.sin(rotQ)) > 0.5;
            pushT(rand() > 0.42 ? gableBatches.blue : gableBatches.red, px, h + roofH * 0.5, pz, (_gs ? d : w) * 0.88, roofH, (_gs ? w : d) * 0.88, rotQ);
            pushT(chimneyBatch, px + w * 0.24, h + roofH * 0.75, pz - d * 0.18, 1.6, 3.6, 1.6);
            pushT(awningBatches.blue, px, 3.6, pz + d * 0.45, w * 0.56, 0.95, 2.0);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + roofH, true);
          } else {
            for (let t = 0; t < 4; t++) {
              treeBatch.push({ x: px + (rand() - 0.5) * 18, z: pz + (rand() - 0.5) * 18, s: 1.0 + rand() * 0.6 });
            }
          }
        }
      }
    });

    // 3) Pinecrest Alpine
    const containerPalette = [0xdc2626, 0x2563eb, 0xd97706, 0x059669, 0x7c3aed];
    const pineZones = [
      { rect: [-286, -16, -1326, -1034], mode: "alpine" },
      { rect: [16, 326, -1326, -1156], mode: "alpine" },
      { rect: [16, 326, -1124, -1034], mode: "industrial" },
      { rect: [-406, -314, -1426, -894], mode: "alpine" },
      { rect: [354, 446, -1426, -1156], mode: "industrial" },
      { rect: [-286, -16, -1006, -894], mode: "alpine" },
      { rect: [16, 446, -1006, -894], mode: "alpine" },
      { rect: [-306, 346, -1426, -1354], mode: "alpine" },
    ];

    pineZones.forEach(({ rect: [x0, x1, z0, z1], mode }) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 38));
      const rows = Math.max(1, Math.floor((z1 - z0) / 38));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 6;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 6;
          const w = Math.min(stepX - 10, 18 + rand() * 12);
          const d = Math.min(stepZ - 10, 18 + rand() * 12);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;

          if (mode === "forest") {
            for (let t = 0; t < 4; t++) {
              treeBatch.push({ x: px + (rand() - 0.5) * 26, z: pz + (rand() - 0.5) * 26, s: 1.1 + rand() * 0.8 });
            }
          } else if (mode === "industrial") {
            const pRoll = rand();
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            if (pRoll < 0.34) {
              // Brick Sawtooth-Roof Factory with Tall Red-and-White Striped Smokestacks!
              const h = 11 + rand() * 6;
              pushT(boxBatches.factory_brick, px, h * 0.5, pz, w, h, d);
              pushT(sawtoothBatch, px, h + 2.4, pz, w, 4.8, d, rotQ);
              for (let sk = 0; sk < 2; sk++) {
                const sx = px + (sk === 0 ? -w * 0.28 : -w * 0.08);
                const sz = pz - d * 0.26;
                const sh = h + 15 + sk * 4;
                pushT(smokestackBatch, sx, sh * 0.5, sz, 1.5, sh, 1.5);
                pushT(smokestackStripeBatch, sx, sh - 2.6, sz, 1.62, 2.2, 1.62);
                pushT(smokestackStripeBatch, sx, sh - 6.8, sz, 1.62, 2.2, 1.62);
              }
              addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 6, true);
            } else if (pRoll < 0.60) {
              // Blue Gable-Roof Logistics Warehouse with loading bay
              const h = 10 + rand() * 6;
              const roofH = 4.6;
              pushT(boxBatches.warehouse, px, h * 0.5, pz, w, h, d);
              pushT(gableBatches.blue, px, h + roofH * 0.5, pz, w * 1.02, roofH, d * 1.02, rotQ);
              addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + roofH, true);
            } else if (pRoll < 0.82) {
              const stacks = 2 + Math.floor(rand() * 2);
              for (let s = 0; s < stacks; s++) {
                const col = containerPalette[Math.floor(rand() * containerPalette.length)];
                pushT(boxBatches.container, px, 2.2 + s * 4.5, pz, 20, 4.4, 8.6, 0, col);
              }
              addAABB(px - 10, px + 10, pz - 4.3, pz + 4.3, -2, stacks * 4.5, true);
            } else {
              const r = 6.5 + rand() * 2.5;
              const h = 18 + rand() * 12;
              pushT(cylBatches.silo, px, h / 2, pz, r, h, r);
              addCircleCollider(px, pz, r + 0.2, -2, h, true);
            }
          } else {
            if (rand() < 0.30) {
              for (let t = 0; t < 3; t++) {
                treeBatch.push({ x: px + (rand() - 0.5) * 20, z: pz + (rand() - 0.5) * 20, s: 1.0 + rand() * 0.6 });
              }
              continue;
            }
            // Authentic Alpine Timber Chalet with True Gable Roof & Brick Chimney
            const h = 8.5 + rand() * 7.5;
            const roofH = 5.4 + rand() * 2.4;
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            pushT(rand() > 0.35 ? boxBatches.alpine : boxBatches.cottage_cream, px, h * 0.5, pz, w * 0.86, h, d * 0.86);
            pushT(rand() > 0.45 ? gableBatches.red : gableBatches.steel, px, h + roofH * 0.5, pz, w * 0.92, roofH, d * 0.92, rotQ);
            pushT(chimneyBatch, px + w * 0.22, h + roofH * 0.72, pz + d * 0.16, 1.7, 4.2, 1.7);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + roofH, true);
          }
        }
      }
    });

    // 4) Apexia Metropolis (Dense futuristic skyscraper skyline)
    const apexiaZones = [
      [-306, -174, 736, 934], [-146, -16, 736, 934], [16, 166, 736, 934], [194, 326, 736, 934],
      [-306, -174, 966, 1186], [-146, -16, 966, 1186], [16, 166, 966, 1186], [194, 326, 966, 1186],
      [-306, -174, 1214, 1386], [-146, -16, 1214, 1386], [16, 166, 1214, 1386], [194, 326, 1214, 1386],
      [-406, -334, 654, 1466], [-320, 346, 654, 706], [-320, 346, 1414, 1466],
      [354, 408, 706, 1466],
    ];

    apexiaZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 38));
      const rows = Math.max(1, Math.floor((z1 - z0) / 38));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 4;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 4;
          const w = Math.min(stepX - 6, 18 + rand() * 14);
          const d = Math.min(stepZ - 6, 18 + rand() * 14);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;

          const roll = rand();
          const rotQ = Math.floor(rand() * 4) * (Math.PI * 0.5);
          if (roll < 0.30) {
            // Iconic Twisted Spiral Glass / Pearl Skyscraper (image.jpeg top row!)
            const h = 86 + rand() * 92;
            const st = rand() > 0.42 ? "futurist_white" : "glass";
            pushT(whiteTrimBatch, px, 3.2, pz, w * 1.02, 6.4, d * 1.02);
            pushT(twistedBatches[st], px, h * 0.5, pz, w * 0.88, h, d * 0.88, rotQ);
            pushT(whiteTrimBatch, px, h + 0.8, pz, w * 0.72, 1.4, d * 0.72, rotQ - 1.02);
            pushT(spireBatch, px, h + 14, pz, 1.4, 26, 1.4);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 2, true);
          } else if (roll < 0.58) {
            // Sleek Sloped-Crown Wedge Skyscraper with glowing edge band
            const h = 74 + rand() * 88;
            const st = rand() > 0.45 ? "glass" : "futurist_white";
            pushT(slopedBatches[st], px, h * 0.5, pz, w * 0.92, h, d * 0.92, rotQ);
            pushT(neonBatches[0], px, h * 0.62, pz, w * 0.94, 0.9, d * 0.94, rotQ);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h, true);
          } else if (roll < 0.80) {
            // Futuristic Terraced Eco-Highrise with Sky-Gardens & Helipad Crown
            const h1 = 40 + rand() * 34;
            const h2 = 34 + rand() * 36;
            pushT(boxBatches.modern_terrace, px, h1 * 0.5, pz, w, h1, d);
            pushT(whiteTrimBatch, px, h1 + 0.5, pz, w + 1.0, 1.0, d + 1.0);
            pushT(rooftopGardenBatch, px + w * 0.2, h1 + 1.3, pz + d * 0.2, w * 0.52, 1.6, d * 0.52);
            pushT(boxBatches.futurist_white, px - w * 0.14, h1 + h2 * 0.5, pz - d * 0.14, w * 0.66, h2, d * 0.66);
            pushT(whiteTrimBatch, px - w * 0.14, h1 + h2 + 0.5, pz - d * 0.14, w * 0.70, 1.0, d * 0.70);
            pushT(rooftopGardenBatch, px - w * 0.14, h1 + h2 + 1.2, pz - d * 0.14, w * 0.54, 1.4, d * 0.54);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2, true);
          } else {
            // Modern Domed Futuristic Civic / Tech Atrium Hall
            const h = 18 + rand() * 14;
            const r = Math.min(w, d) * 0.48;
            pushT(boxBatches.futurist_white, px, h * 0.5, pz, w, h, d);
            pushT(whiteTrimBatch, px, h + 0.5, pz, w + 1.2, 1.0, d + 1.2);
            pushT(domeGlassBatch, px, h + 0.6, pz, r * 1.9, 13 + rand() * 6, r * 1.9);
            pushT(neonBatches[3], px, h - 0.6, pz, w + 0.8, 0.9, d + 0.8);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 14, true);
          }
        }
      }
    });

    // 5) Kuroshio Neon District (Dense cyberpunk skyline & neon arcades)
    const kuroshioZones = [
      [-1066, -876, -46, 264], [-844, -636, -46, 264],
      [-1066, -876, 296, 506], [-844, -636, 296, 506],
      [-1066, -876, 536, 704], [-844, -636, 536, 704],
      [-606, -552, -126, 766], [-1148, -1096, -126, 766],
      [-1086, -614, -126, -74], [-1086, -614, 736, 768],
    ];

    kuroshioZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 36));
      const rows = Math.max(1, Math.floor((z1 - z0) / 36));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 4;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 4;
          const w = Math.min(stepX - 6, 17 + rand() * 13);
          const d = Math.min(stepZ - 6, 17 + rand() * 13);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;

          const roll = rand();
          const rotQ = Math.floor(rand() * 4) * (Math.PI * 0.5);
          if (roll < 0.34) {
            // Twisted Cyberpunk Neon Spire
            const h = 70 + rand() * 84;
            pushT(twistedBatches.cyber, px, h * 0.5, pz, w * 0.88, h, d * 0.88, rotQ);
            pushT(neonBatches[1 + Math.floor(rand() * 3)], px, h * 0.45, pz, w * 0.92, 1.1, d * 0.92, rotQ - 0.46);
            pushT(neonBatches[2], px, h - 1.2, pz, w * 0.78, 1.2, d * 0.78, rotQ - 1.02);
            pushT(spireBatch, px, h + 14, pz, 1.2, 28, 1.2);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h, true);
          } else if (roll < 0.68) {
            // Stepped Neon-Trimmed Cyberpunk High-Rise with Billboard Crown
            const h1 = 44 + rand() * 46;
            const h2 = 34 + rand() * 48;
            pushT(boxBatches.cyber, px, h1 / 2, pz, w, h1, d);
            pushT(slopedBatches.glass, px, h1 + h2 / 2, pz, w * 0.74, h2, d * 0.74, rotQ);
            pushT(neonBatches[1 + Math.floor(rand() * 3)], px, h1 - 0.6, pz, w + 0.8, 1.1, d + 0.8);
            pushT(neonBatches[Math.floor(rand() * neonBatches.length)], px, h1 * 0.5, pz + d * 0.52, w * 0.42, 8.5, 0.8);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2, true);
          } else {
            // Low-Rise Neon Izakaya / Electronics Arcade Shophouse with Colorful Awnings
            const h = 16 + rand() * 16;
            pushT(boxBatches.cyber, px, h * 0.5, pz, w * 0.94, h, d * 0.94);
            pushT(awningBatches.red, px, 4.2, pz + d * 0.5, w * 0.82, 1.0, 2.2);
            pushT(neonBatches[1], px, h - 0.7, pz, w * 0.98, 1.1, d * 0.98);
            pushT(neonBatches[3], px, 7.2, pz + d * 0.5, w * 0.85, 0.9, 0.9);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h, true);
          }
        }
      }
    });

    // 6) Solara Mesa Tech City (Dense eco-futurist campus)
    const solaraZones = [
      [1296, 1504, -1366, -1156], [1536, 1744, -1366, -1156],
      [1296, 1504, -1124, -976], [1536, 1744, -1124, -976],
      [1296, 1504, -944, -854], [1536, 1744, -944, -854],
      [1776, 1868, -1446, -794], [1232, 1266, -1446, -794],
      [1274, 1770, -1446, -1394], [1274, 1770, -826, -794],
    ];

    solaraZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 38));
      const rows = Math.max(1, Math.floor((z1 - z0) / 38));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;

      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 4;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 4;
          const w = Math.min(stepX - 6, 18 + rand() * 12);
          const d = Math.min(stepZ - 6, 18 + rand() * 12);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;

          const roll = rand();
          const rotQ = Math.floor(rand() * 4) * (Math.PI * 0.5);
          if (roll < 0.28) {
            // Sloped Gold-and-White Solar Tech Tower
            const h = 54 + rand() * 62;
            pushT(slopedBatches.solara, px, h * 0.5, pz, w * 0.92, h, d * 0.92, rotQ);
            pushT(whiteTrimBatch, px, 2.8, pz, w * 1.02, 5.6, d * 1.02);
            pushT(neonBatches[4], px, h * 0.55, pz, w * 0.95, 0.85, d * 0.95, rotQ);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h, true);
          } else if (roll < 0.54) {
            // White Domed Eco-Tech Bio-Pavilion (image.jpeg row 2!)
            const h = 14 + rand() * 12;
            const r = Math.min(w, d) * 0.48;
            pushT(boxBatches.futurist_white, px, h * 0.5, pz, w, h, d);
            pushT(whiteTrimBatch, px, h + 0.45, pz, w + 1.0, 0.9, d + 1.0);
            pushT(rand() > 0.45 ? domeGlassBatch : domeWhiteBatch, px, h + 0.6, pz, r * 1.85, 11 + rand() * 5, r * 1.85);
            pushT(rooftopGardenBatch, px + w * 0.3, h + 1.1, pz + d * 0.3, w * 0.32, 1.2, d * 0.32);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 12, true);
          } else if (roll < 0.78) {
            // Barrel-Vault Solar Research Hall / Terraced Eco-Tower
            const h1 = 22 + rand() * 20;
            const h2 = 18 + rand() * 22;
            pushT(boxBatches.modern_terrace, px, h1 * 0.5, pz, w, h1, d);
            pushT(rooftopGardenBatch, px + w * 0.22, h1 + 1.1, pz, w * 0.46, 1.4, d * 0.84);
            pushT(boxBatches.futurist_white, px - w * 0.16, h1 + h2 * 0.5, pz, w * 0.62, h2, d * 0.84);
            pushT(vaultGlassBatch, px - w * 0.16, h1 + h2 + 0.2, pz, w * 0.58, 6.5, d * 0.82, rotQ);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2 + 7, true);
          } else {
            for (let t = 0; t < 4; t++) {
              treeBatch.push({ x: px + (rand() - 0.5) * 20, z: pz + (rand() - 0.5) * 20, s: 1.0 + rand() * 0.5 });
            }
          }
        }
      }
    });

    // 7) Horizon International Airport (Runway Markings, Terminal, Control Tower, Hangars & Parked Jets)
    (function buildAirportDistrict() {
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const rwyEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 3.0 });

      // Crisp Runway Centerline Dashes + Threshold Piano Keys
      const dashList = [];
      for (let rx = -1000; rx <= 1400; rx += 42) {
        dashList.push({ x: rx, y: 0.068, z: 2460, sx: 18, sy: 0.01, sz: 0.9 });
      }
      [-1052, 1452].forEach((tx) => {
        for (let tz = -13; tz <= 13; tz += 3.2) {
          dashList.push({ x: tx, y: 0.068, z: 2460 + tz, sx: 22, sy: 0.01, sz: 1.4 });
        }
      });
      const dashInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stripMat, dashList.length);
      dashInst.frustumCulled = false;
      dashList.forEach((d, i) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(d.sx, d.sy, d.sz);
        dummy.updateMatrix();
        dashInst.setMatrixAt(i, dummy.matrix);
      });
      dashInst.instanceMatrix.needsUpdate = true;
      roadGroup.add(dashInst);

      // Illuminated Runway Edge Lights
      const edgeL = [];
      for (let rx = -1060; rx <= 1460; rx += 60) {
        edgeL.push([rx, 2441.5], [rx, 2478.5]);
      }
      const edgeInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 6, 6), rwyEdgeMat, edgeL.length);
      edgeInst.frustumCulled = false;
      edgeL.forEach(([ex, ez], i) => {
        dummy.position.set(ex, 0.35, ez);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        edgeInst.setMatrixAt(i, dummy.matrix);
      });
      edgeInst.instanceMatrix.needsUpdate = true;
      scene.add(edgeInst);

      // Main Glass Airport Terminal + Concourse Wings (South of Z = 2720)
      const term = new THREE.Mesh(new THREE.BoxGeometry(280, 22, 54), facadeMats.glass);
      term.position.set(340, 11, 2810);
      term.castShadow = true;
      scene.add(term);
      const termTrim = new THREE.Mesh(new THREE.BoxGeometry(282, 1.4, 56), neonMaterials[0]);
      termTrim.position.set(340, 22.4, 2810);
      scene.add(termTrim);
      addAABB(200, 480, 2783, 2837, -2, 24, true);

      // Air Traffic Control Tower
      const atcShaft = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.2, 68, 12), facadeMats.solara);
      atcShaft.position.set(-140, 34, 2805);
      atcShaft.castShadow = true;
      scene.add(atcShaft);
      const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 8.5, 9.5, 14), facadeMats.cyber);
      atcCab.position.set(-140, 71, 2805);
      scene.add(atcCab);
      const atcRing = new THREE.Mesh(new THREE.TorusGeometry(12.6, 0.45, 8, 24), neonMaterials[3]);
      atcRing.rotation.x = Math.PI / 2;
      atcRing.position.set(-140, 76, 2805);
      scene.add(atcRing);
      addCircleCollider(-140, 2805, 8.8, -2, 78, true);

      // Jumbo Aircraft Hangars along North Apron (Z = 2115)
      [-520, -320, 260, 480, 1020, 1220].forEach((hx) => {
        pushT(boxBatches.warehouse, hx, 12, 2118, 72, 24, 52);
        pushT(boxBatches.roof, hx, 25, 2118, 68, 2.2, 48);
        addAABB(hx - 36, hx + 36, 2092, 2144, -2, 26, true);
      });

      // Parked Static Airliners at Terminal Gates
      const jMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.35 });
      const jTailMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      [-480, 180, 420, 960].forEach((px) => {
        const g = new THREE.Group();
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.1, 44, 10), jMat);
        fuse.rotation.x = Math.PI / 2;
        fuse.position.y = 4.2;
        g.add(fuse);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(42, 0.65, 6.2), jMat);
        wing.position.set(0, 3.6, -2);
        g.add(wing);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.2, 6.5), jTailMat);
        tail.position.set(0, 9.2, 18);
        g.add(tail);
        g.position.set(px, 0, 2605);
        scene.add(g);
        addAABB(px - 20, px + 20, 2583, 2627, -1, 14, true);
      });
    })();

    // 7B) Horizon International Airport Business Park & Cargo Logistics District
    [
      [-1150, -890, 2055, 2195], [-820, -500, 2055, 2195], [520, 1560, 2055, 2195],
      [-1150, -890, 2745, 2865], [-820, -30, 2745, 2865], [30, 710, 2745, 2865], [770, 1450, 2745, 2865],
    ].forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 54));
      const rows = Math.max(1, Math.floor((z1 - z0) / 54));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 5;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 5;
          const w = Math.min(stepX - 8, 22 + rand() * 14);
          const d = Math.min(stepZ - 8, 20 + rand() * 12);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5, d * 0.5)) continue;
          const r = rand();
          if (r < 0.42) {
            // Modern Glass Airport Hotel / Business Center
            const h = 16 + rand() * 18;
            pushT(boxBatches.futurist_white, px, h * 0.5, pz, w, h, d);
            pushT(whiteTrimBatch, px, h + 0.45, pz, w + 0.8, 0.9, d + 0.8);
            pushT(vaultGlassBatch, px, h + 0.5, pz, w * 0.86, 5.8, d * 0.86, 0);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 6, true);
          } else if (r < 0.78) {
            // Air Cargo Logistics Hangar with Blue Gable Roof
            const h = 10 + rand() * 6;
            const roofH = 4.8;
            pushT(boxBatches.warehouse, px, h * 0.5, pz, w, h, d);
            pushT(gableBatches.blue, px, h + roofH * 0.5, pz, w * 1.02, roofH, d * 1.02, 0);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + roofH, true);
          } else {
            // Airport Terraced Parking / Crew Hub
            const h = 12 + rand() * 10;
            pushT(boxBatches.modern_terrace, px, h * 0.5, pz, w, h, d);
            pushT(rooftopGardenBatch, px, h + 0.8, pz, w * 0.72, 1.2, d * 0.72);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 2, true);
          }
        }
      }
    });

    // 8) Redrock Desert Basin (Sandstone Buttes, Desert Outpost & Solar Farms)
    const redrockZones = [
      [2465, 2835, -1335, -985], [2885, 3215, -1335, -985],
      [2465, 2835, -935, -485],  [2885, 3215, -935, -485],
      [2465, 2835, -435, -25],   [2885, 3215, -435, -25],
      [2465, 2835, 25, 655],     [2885, 3215, 25, 655],
      [2275, 2415, -1435, 935],  [2465, 3355, 715, 935],
    ];
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0xa04d2c, roughness: 0.94, metalness: 0.02 });
    const mesaTopMat = new THREE.MeshStandardMaterial({ color: 0xc26e42, roughness: 0.92 });
    const mesaButteBatch = [];
    const mesaCapBatch = [];

    redrockZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 58));
      const rows = Math.max(1, Math.floor((z1 - z0) / 58));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 14;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 14;
          if (!isClearOfRoadsAndWater(px, pz, 26, 26)) continue;
          const roll = rand();
          if (roll < 0.48) {
            // Iconic Flat-Top Redrock Sandstone Mesa Butte (Instanced)
            const rTop = 12 + rand() * 14;
            const rBot = rTop * 1.48;
            if (overlapsExistingBuilding(px, pz, rBot * 0.94, rBot * 0.94, 2.2)) continue;
            const h = 24 + rand() * 52;
            const rotY = rand() * Math.PI;
            pushT(mesaButteBatch, px, h * 0.5 - 1, pz, rTop, h, rTop, rotY);
            pushT(mesaCapBatch, px, h - 0.8, pz, rTop, 2.6, rTop, rotY);
            addCircleCollider(px, pz, rBot * 0.88, -2, h, true);
          } else if (roll < 0.74) {
            // Terracotta Adobe Outpost / Roadside Diner with Striped Awning & Terrace Roof
            const h = 9 + rand() * 8;
            pushT(boxBatches.mediterranean, px, h * 0.5, pz, 24, h, 20);
            pushT(whiteTrimBatch, px, h + 0.5, pz, 24.8, 1.0, 20.8);
            pushT(awningBatches.orange, px, 3.8, pz + 10.6, 18, 1.0, 2.4);
            addAABB(px - 12, px + 12, pz - 10, pz + 10, -2, h + 1, true);
          } else {
            // Desert Sawtooth Refinery & Steel Workshop with Smokestack
            const h = 11 + rand() * 6;
            pushT(boxBatches.factory_brick, px, h * 0.5, pz, 26, h, 20);
            pushT(sawtoothBatch, px, h + 2.4, pz, 26, 4.8, 20, 0);
            pushT(smokestackBatch, px - 8, (h + 16) * 0.5, pz - 6, 1.5, h + 16, 1.5);
            pushT(smokestackStripeBatch, px - 8, h + 13, pz - 6, 1.64, 2.4, 1.64);
            addAABB(px - 13, px + 13, pz - 10, pz + 10, -2, h + 5, true);
          }
        }
      }
    });

    // 9) Westport Mega-Harbor (Dense Maritime Industrial Port)
    const westportZones = [
      [-2395, -2105, -495, -125], [-2055, -1845, -495, -125],
      [-2395, -2105, -75, 255],   [-2055, -1845, -75, 255],
      [-2395, -2105, 305, 695],   [-2055, -1845, 305, 695],
      [-2545, -2445, -615, 935],  [-2395, -1700, -615, -545],
      [-2395, -1700, 745, 935],   [-1795, -1695, -495, 695],
    ];
    westportZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 42));
      const rows = Math.max(1, Math.floor((z1 - z0) / 42));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 6;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 6;
          if (!isClearOfRoadsAndWater(px, pz, 16, 16)) continue;
          const roll = rand();
          if (roll < 0.42) {
            const stacks = 2 + Math.floor(rand() * 3);
            for (let s = 0; s < stacks; s++) {
              const col = containerPalette[Math.floor(rand() * containerPalette.length)];
              pushT(boxBatches.container, px, 2.2 + s * 4.5, pz, 22, 4.4, 9.0, 0, col);
            }
            addAABB(px - 11, px + 11, pz - 4.5, pz + 4.5, -2, stacks * 4.5, true);
          } else if (roll < 0.62) {
            // Blue / Steel Pitched-Roof Maritime Logistics Warehouse (image_2.jpeg!)
            const h = 11 + rand() * 7;
            const roofH = 5.2;
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            pushT(boxBatches.warehouse, px, h * 0.5, pz, 26, h, 22);
            pushT(rand() > 0.4 ? gableBatches.blue : gableBatches.steel, px, h + roofH * 0.5, pz, 26.8, roofH, 22.8, rotQ);
            addAABB(px - 13, px + 13, pz - 11, pz + 11, -2, h + roofH, true);
          } else if (roll < 0.82) {
            // Brick Sawtooth-Roof Harbor Factory with Twin Red-and-White Striped Smokestacks!
            const h = 12 + rand() * 7;
            pushT(boxBatches.factory_brick, px, h * 0.5, pz, 26, h, 22);
            pushT(sawtoothBatch, px, h + 2.5, pz, 26, 5.0, 22, 0);
            for (let sk = 0; sk < 2; sk++) {
              const sx = px - 7 + sk * 4.5;
              const sh = h + 18 + sk * 4;
              pushT(smokestackBatch, sx, sh * 0.5, pz - 6, 1.6, sh, 1.6);
              pushT(smokestackStripeBatch, sx, sh - 2.8, pz - 6, 1.74, 2.4, 1.74);
              pushT(smokestackStripeBatch, sx, sh - 7.4, pz - 6, 1.74, 2.4, 1.74);
            }
            addAABB(px - 13, px + 13, pz - 11, pz + 11, -2, h + 6, true);
          } else {
            const r = 8.0 + rand() * 3.0;
            const h = 24 + rand() * 20;
            pushT(cylBatches.silo, px, h * 0.5, pz, r, h, r);
            addCircleCollider(px, pz, r + 0.2, -2, h, true);
          }
        }
      }
    });

    // 10) Glacier Summit Highlands (Alpine Chalets, Dense Conifer Forest & Snow Peaks)
    const glacierZones = [
      [-1130, -650, -2750, -2490], [-590, -30, -2750, -2490], [30, 370, -2750, -2490], [430, 1545, -2750, -2490],
      [-1130, -650, -2430, -2045], [-590, -30, -2430, -2045], [30, 370, -2430, -2045], [430, 1545, -2430, -2045],
    ];
    glacierZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 52));
      const rows = Math.max(1, Math.floor((z1 - z0) / 52));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 10;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 10;
          if (!isClearOfRoadsAndWater(px, pz, 18, 18)) continue;
          const roll = rand();
          if (roll < 0.46) {
            // Nordic Snow-Capped Steep Gable Chalet with Warm Lit Windows & Stone Chimney
            const h = 9 + rand() * 8;
            const roofH = 6.6 + rand() * 2.4;
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            pushT(rand() > 0.35 ? boxBatches.alpine : boxBatches.cottage_cream, px, h * 0.5, pz, 20, h, 18);
            pushT(gableBatches.snow, px, h + roofH * 0.5, pz, 21, roofH, 19, rotQ);
            pushT(chimneyBatch, px + 4.8, h + roofH * 0.72, pz - 3.5, 1.8, 4.4, 1.8);
            addAABB(px - 10, px + 10, pz - 9, pz + 9, -2, h + roofH, true);
          } else {
            for (let t = 0; t < 3; t++) {
              treeBatch.push({ x: px + (rand() - 0.5) * 26, z: pz + (rand() - 0.5) * 26, s: 1.15 + rand() * 0.75 });
            }
          }
        }
      }
    });

    // Dramatic Snow-Capped Glacier Peaks along the Northern Rim (clear of Z = -2780 expressway)
    [-920, -420, 180, 780, 1340].forEach((gx, idx) => {
      const mtnR = 76 + (idx % 3) * 12;
      const mtnH = 155 + (idx % 3) * 35;
      const mtn = createSculptedMountainMesh(mtnR, mtnH, gx, -3060, true);
      mtn.position.set(gx, -4, -3060);
      scene.add(mtn);
      addCircleCollider(gx, -3060, mtnR * 0.85, -4, mtnH, false);
    });

    // 11) Emerald Coast & Historic Old Town (Dense European Old Town, Cottages & Coastal Resorts)
    const emeraldZones = [
      { rect: [2280, 4510, 1605, 1835], mode: "resort" },
      { rect: [2885, 3395, 1890, 2430], mode: "resort" },
      { rect: [3445, 4195, 1890, 2430], mode: "resort" },
      { rect: [2465, 2835, 2490, 2935], mode: "oldtown" },
      { rect: [2885, 3395, 2490, 2935], mode: "oldtown" },
      { rect: [3445, 3835, 2490, 2935], mode: "oldtown" },
      { rect: [3885, 4195, 2490, 2935], mode: "med" },
      { rect: [2465, 2835, 2985, 3335], mode: "oldtown" },
      { rect: [2885, 3395, 2985, 3335], mode: "med" },
      { rect: [3445, 3835, 2985, 3335], mode: "med" },
      { rect: [3885, 4195, 2985, 3335], mode: "med" },
      { rect: [2465, 2835, 3385, 3635], mode: "med" },
      { rect: [2885, 3395, 3385, 3635], mode: "resort" },
      { rect: [3445, 3835, 3385, 3635], mode: "resort" },
      { rect: [3885, 4195, 3385, 3635], mode: "med" },
      { rect: [2280, 2415, 1890, 3930], mode: "med" },
      { rect: [2465, 4340, 3685, 3845], mode: "resort" },
      { rect: [4245, 4510, 1890, 3635], mode: "med" },
    ];
    emeraldZones.forEach(({ rect: [x0, x1, z0, z1], mode }) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 44));
      const rows = Math.max(1, Math.floor((z1 - z0) / 44));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 8;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 8;
          const w = Math.min(stepX - 12, 20 + rand() * 14);
          const d = Math.min(stepZ - 12, 20 + rand() * 14);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5 + 2, d * 0.5 + 2)) continue;
          const roll = rand();
          if (roll < 0.24) {
            for (let t = 0; t < 3; t++) {
              treeBatch.push({ x: px + (rand() - 0.5) * 20, z: pz + (rand() - 0.5) * 20, s: 0.95 + rand() * 0.55 });
            }
          } else if (mode === "oldtown") {
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            if (roll < 0.62) {
              // Classic European Brick / Terracotta Walk-Up Townhome with Cornice & Striped Cafe Awning
              const h = 15 + rand() * 14;
              const st = rand() > 0.4 ? "townhome_terracotta" : "brick";
              pushT(boxBatches[st], px, h * 0.5, pz, w * 0.92, h, d * 0.92);
              pushT(whiteTrimBatch, px, h + 0.55, pz, w * 0.98, 1.1, d * 0.98);
              const awn = rand() > 0.5 ? awningBatches.red : awningBatches.orange;
              pushT(awn, px, 4.0, pz + d * 0.49, w * 0.76, 1.0, 2.2);
              pushT(chimneyBatch, px - w * 0.25, h + 2.2, pz, 1.6, 3.6, 1.6);
              addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 2, true);
            } else {
              // Charming Suburban Cottage with Red or Blue Gable Roof & Chimney (image_2.jpeg!)
              const h = 8.0 + rand() * 4.5;
              const roofH = 5.2 + rand() * 2.0;
              pushT(boxBatches.cottage_cream, px, h * 0.5, pz, w * 0.84, h, d * 0.84);
              pushT(rand() > 0.45 ? gableBatches.red : gableBatches.blue, px, h + roofH * 0.5, pz, w * 0.90, roofH, d * 0.90, rotQ);
              pushT(chimneyBatch, px + w * 0.22, h + roofH * 0.75, pz - d * 0.16, 1.5, 3.6, 1.5);
              addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + roofH, true);
            }
          } else if (mode === "med") {
            // Mediterranean Villa with Terracotta Gable Roof & Striped Awning
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            const h = 9.5 + rand() * 8.5;
            const roofH = 4.8 + rand() * 2.2;
            pushT(rand() > 0.4 ? boxBatches.mediterranean : boxBatches.cottage_cream, px, h * 0.5, pz, w * 0.86, h, d * 0.86);
            pushT(gableBatches.red, px, h + roofH * 0.5, pz, w * 0.92, roofH, d * 0.92, rotQ);
            pushT(awningBatches.orange, px, 3.8, pz + d * 0.46, w * 0.62, 0.95, 2.0);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + roofH, true);
          } else {
            // Terraced Coastal Seaside Sky-Garden Resort or Curved Glass Pavilion
            const rotQ = Math.floor(rand() * 2) * (Math.PI * 0.5);
            if (roll < 0.68) {
              const h1 = 16 + rand() * 14;
              const h2 = 14 + rand() * 16;
              pushT(boxBatches.modern_terrace, px, h1 * 0.5, pz, w, h1, d);
              pushT(whiteTrimBatch, px, h1 + 0.4, pz, w + 0.9, 0.8, d + 0.9);
              pushT(rooftopGardenBatch, px + w * 0.2, h1 + 1.1, pz, w * 0.5, 1.4, d * 0.8);
              pushT(boxBatches.modern_terrace, px - w * 0.16, h1 + h2 * 0.5, pz, w * 0.62, h2, d * 0.8);
              pushT(rooftopGardenBatch, px - w * 0.16, h1 + h2 + 1.0, pz, w * 0.54, 1.4, d * 0.72);
              addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2, true);
            } else {
              const h = 14 + rand() * 14;
              pushT(boxBatches.futurist_white, px, h * 0.5, pz, w, h, d);
              pushT(vaultGlassBatch, px, h + 0.4, pz, w * 0.9, 7.5, d * 0.9, rotQ);
              addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 8, true);
            }
          }
        }
      }
    });

    // 11B) 1:64 HONG KONG AUTHENTIC STREET CANYON & MULTI-STYLE ARCHITECTURE
    //      (Angled Nathan Rd Tong Lau Canyon, Cruciform Public Housing 公屋, Pencil Towers 單幢樓 & Central Skyscrapers)
    const hkTongLauStyles = ["tonglau_mint", "tonglau_ochre", "tonglau_rose", "tonglau_slate"];
    const nathanTheta = Math.atan2(153, 1205); // ~7.24° authentic NNW->SSE Nathan Road spine
    const nathanXAt = (z) => 7675 + ((z - 140) / 1205) * 153;
    const nathanCos = Math.cos(nathanTheta);
    const nathanSin = Math.sin(nathanTheta);
    // Keep cross-street mouths cleanly open along Nathan Road (Prince Edward, Lai Chi Kok, Argyle, Jordan, Salisbury)
    // In Section 11B-1 (Tong Lau street canyon)
    const nathanCrossGaps = [180, 365, 465, 645, 1120, 1140, 1320];

    // 11B-1) Dense Street-Front Tong Lau (唐樓) Tenements hugging BOTH sidewalks of angled Nathan Road!
    //        Creates the authentic Mong Kok / Sham Shui Po street canyon where neon signboards anchor into real walls!
    for (let side of [-1, 1]) {
      let curZ = 216;
      let bIdx = 0;
      while (curZ < 1280) {
        const bLen = 19 + rand() * 11;   // Varied frontage width along street (19m–30m)
        const bDep = 13.5 + rand() * 4.0; // Depth perpendicular to street
        const midZ = curZ + bLen * 0.5;
        curZ += bLen + 2.2;
        bIdx++;

        // Leave clean wide openings for crossing arteries (Argyle St, Prince Edward Rd W, Lai Chi Kok Rd, Jordan Rd)
        let nearCross = false;
        let isCorner = false;
        for (let g = 0; g < nathanCrossGaps.length; g++) {
          const dz = Math.abs(midZ - nathanCrossGaps[g]);
          if (dz < bLen * 0.5 + 15.5) { nearCross = true; break; }
          if (dz < bLen * 0.5 + 34) isCorner = true;
        }
        if (nearCross) continue;

        // Place building front facade flush at 15.8m from Nathan Rd centerline (right behind the 4.6m sidewalk!)
        const perpDist = 15.8 + bDep * 0.5;
        const bx = nathanXAt(midZ) + side * perpDist * nathanCos;
        const bz = midZ - side * perpDist * nathanSin;

        // Verify all 4 rotated OBB corners + center have zero overlap with flat roads, cross-corridors, or existing buildings
        const tlCorners = [
          [bx, bz],
          [bx - (bDep * 0.5) * nathanCos - (bLen * 0.5) * nathanSin, bz + (bDep * 0.5) * nathanSin - (bLen * 0.5) * nathanCos],
          [bx + (bDep * 0.5) * nathanCos - (bLen * 0.5) * nathanSin, bz - (bDep * 0.5) * nathanSin - (bLen * 0.5) * nathanCos],
          [bx - (bDep * 0.5) * nathanCos + (bLen * 0.5) * nathanSin, bz + (bDep * 0.5) * nathanSin + (bLen * 0.5) * nathanCos],
          [bx + (bDep * 0.5) * nathanCos + (bLen * 0.5) * nathanSin, bz - (bDep * 0.5) * nathanSin + (bLen * 0.5) * nathanCos],
        ];
        let tlBlocked = false;
        for (let ci = 0; ci < tlCorners.length; ci++) {
          const [txC, tzC] = tlCorners[ci];
          if (isOnFlatRoad(txC, tzC)) { tlBlocked = true; break; }
          if (customRoads && customRoads.isNearAnyCorridor(txC, tzC, 2.4)) { tlBlocked = true; break; }
        }
        const boundHW = Math.abs(bDep * 0.5 * nathanCos) + Math.abs(bLen * 0.5 * nathanSin);
        const boundHD = Math.abs(bDep * 0.5 * nathanSin) + Math.abs(bLen * 0.5 * nathanCos);
        if (tlBlocked || overlapsExistingBuilding(bx, bz, boundHW, boundHD, 1.4)) continue;

        const st = hkTongLauStyles[(bIdx + (side > 0 ? 2 : 0)) % hkTongLauStyles.length];
        const h = 16 + rand() * 17; // Authentic 5–10 storey varied Tong Lau height!
        pushT(boxBatches[st], bx, h * 0.5, bz, bDep, h, bLen, nathanTheta);

        // Iconic protruding street-level concrete shop canopy / awning facing Nathan Road
        const canX = nathanXAt(midZ) + side * 14.9 * nathanCos;
        const canZ = midZ - side * 14.9 * nathanSin;
        pushT(boxBatches.roof, canX, 4.3, canZ, 2.2, 0.42, bLen * 0.94, nathanTheta);

        // Iconic rounded curved-corner Tong Lau bay (弧形轉角唐樓, just like Mong Kok / Sham Shui Po!)
        if (isCorner || bIdx % 3 === 0) {
          const cDir = (bIdx % 2 === 0 ? 1 : -1);
          const cx = bx - side * (bDep * 0.44) * nathanCos + cDir * (bLen * 0.45) * nathanSin;
          const cz = bz + side * (bDep * 0.44) * nathanSin + cDir * (bLen * 0.45) * nathanCos;
          pushT(cylBatches[st], cx, h * 0.5, cz, 3.8, h, 3.8, nathanTheta);
        }

        // Rooftop stair bulkhead / water tank + occasional slender setback Pencil Tower rising right behind!
        pushT(boxBatches.roof, bx + side * 1.4, h + 1.8, bz, bDep * 0.42, 3.6, bLen * 0.36, nathanTheta);
        if (bIdx % 4 === 2 && h < 26) {
          // Classic HK "podium Tong Lau + tall slender pencil tower" layered skyline depth!
          const twH = 38 + rand() * 36;
          const tx = bx + side * (bDep * 0.16) * nathanCos;
          const tz = bz - side * (bDep * 0.16) * nathanSin;
          pushT(boxBatches.hk_pencil, tx, h + twH * 0.5, tz, bDep * 0.68, twH, bLen * 0.58, nathanTheta);
          pushT(boxBatches.roof, tx, h + twH + 2.0, tz, bDep * 0.34, 4.0, bLen * 0.30, nathanTheta);
        }
        addOBB(bx, bz, bDep * 0.5, bLen * 0.5, nathanTheta, -2, h + 4);
        registerBuildingFootprint({
          x: bx, z: bz, w: boundHW * 2, d: boundHD * 2,
          minX: bx - boundHW, maxX: bx + boundHW, minZ: bz - boundHD, maxZ: bz + boundHD,
        });
      }
    }

    // 11B-2) Dense 1:64 Hong Kong Multi-Architecture Neighborhoods (Kowloon, HK Island, New Territories & Lantau)
    const hkDistricts = [
      // Sham Shui Po / Cheung Sha Wan / Lai Chi Kok / West Kowloon — Dense Tong Lau & Pencil Towers
      { rect: [7200, 7575, 205, 1095], mode: "mk_mix" },
      // Mong Kok / Prince Edward / Yau Ma Tei — Dense Tong Lau & Slender Pencil Towers flanking Nathan Rd
      { rect: [7580, 7735, 205, 1095], mode: "mk_mix" },
      { rect: [7800, 8195, 205, 1095], mode: "mk_mix" },
      // Ho Man Tin / Kowloon City / Kwun Tong / Kai Tak — Cruciform "+" Public Housing Estates + Commercial
      { rect: [8205, 8695, 205, 1095], mode: "housing" },
      { rect: [8745, 8945, 205, 1395], mode: "central" },
      // Kowloon Tong / Wong Tai Sin / Diamond Hill (North of Boundary St)
      { rect: [7200, 7735, -180, 155], mode: "mk_mix" },
      { rect: [7785, 8495, -180, 155], mode: "housing" },
      { rect: [8545, 8945, -180, 155], mode: "housing" },
      // Tsim Sha Tsui / Jordan / Hung Hom Waterfront (South of Jordan Rd)
      { rect: [7505, 8015, 1145, 1395], mode: "wanchai" },
      { rect: [8065, 8695, 1145, 1395], mode: "central" },
      // Hong Kong Island: Kennedy Town / Sheung Wan / Central / Admiralty / Mid-Levels
      { rect: [7200, 7455, 1885, 3395], mode: "wanchai" },
      { rect: [7505, 8015, 2305, 2665], mode: "central" },
      { rect: [7505, 8015, 3205, 3395], mode: "pencil" },
      // Wan Chai / Causeway Bay / Happy Valley / North Point / Quarry Bay / Chai Wan
      { rect: [8065, 8695, 1995, 2695], mode: "wanchai" },
      { rect: [8065, 8695, 2705, 3395], mode: "housing" },
      { rect: [8745, 9095, 1885, 2695], mode: "pencil" },
      { rect: [8745, 9095, 2705, 3395], mode: "housing" },
      // New Territories: Tuen Mun, Tsuen Wan, Sha Tin, Tai Po, Fanling, Ma On Shan & Sai Kung
      { rect: [6965, 7215, -2215, -645], mode: "housing" },
      { rect: [7265, 7735, -1335, -865], mode: "housing" },
      { rect: [7785, 8195, -1335, -865], mode: "housing" },
      { rect: [8245, 8855, -1335, -865], mode: "housing" },
      { rect: [7265, 8855, -2215, -1385], mode: "housing" },
      { rect: [8905, 9095, -2215, -645], mode: "wanchai" },
      { rect: [7265, 8855, -815, -645], mode: "wanchai" },
      // Lantau Island: Tung Chung New Town & Discovery Bay Coastal Residences
      { rect: [5025, 6475, 1145, 1835], mode: "housing" },
      { rect: [5025, 6475, 1885, 2375], mode: "wanchai" },
    ];
    hkDistricts.forEach(({ rect: [x0, x1, z0, z1], mode }) => {
      const cell = mode === "mk_mix" ? 38 : mode === "housing" ? 58 : 42;
      const cols = Math.max(1, Math.floor((x1 - x0) / cell));
      const rows = Math.max(1, Math.floor((z1 - z0) / cell));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 6;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 6;
          // Keep clean buffer behind angled Nathan Rd street-front Tong Lau canyon
          if (pz > 160 && pz < 1340 && Math.abs(px - nathanXAt(pz)) < 42) continue;
          const w = Math.min(stepX - 9, 15 + rand() * 14);
          const d = Math.min(stepZ - 9, 15 + rand() * 14);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5 + 3.5, d * 0.5 + 3.5)) continue;
          const roll = rand();
          const bRot = (mode === "mk_mix" ? nathanTheta : 0);

          if ((mode === "mk_mix" && roll < 0.56) || (mode === "wanchai" && roll < 0.46)) {
            // Weathered pastel Tong Lau (唐樓) in 4 distinct palettes with varied heights & curved corners
            const h = 15 + rand() * 21;
            const st = hkTongLauStyles[Math.floor(rand() * hkTongLauStyles.length)];
            pushT(boxBatches[st], px, h * 0.5, pz, w, h, d, bRot);
            if (roll > 0.25) {
              pushT(cylBatches[st], px - w * 0.4, h * 0.5, pz - d * 0.4, 3.8, h, 3.8, bRot);
            }
            pushT(boxBatches.roof, px + w * 0.14, h + 1.8, pz - d * 0.1, w * 0.36, 3.6, d * 0.36, bRot);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 3.6, true);
          } else if (mode === "housing") {
            // Iconic Cruciform "+" Harmony HK Public Housing Tower (公屋)
            const h = 52 + rand() * 42;
            const span = Math.min(stepX - 12, 32 + rand() * 10);
            const armW = 10.5 + rand() * 2.5;
            if (!isClearOfRoadsAndWater(px, pz, span * 0.5 + 3.5, span * 0.5 + 3.5)) continue;
            pushT(boxBatches.hk_housing, px, h * 0.5, pz, span, h, armW);
            pushT(boxBatches.hk_housing, px, h * 0.5, pz, armW, h, span);
            pushT(boxBatches.roof, px, h + 2.4, pz, armW * 0.9, 4.8, armW * 0.9);
            addAABB(px - span / 2, px + span / 2, pz - span / 2, pz + span / 2, -2, h + 4.8, true);
          } else if (mode === "central") {
            // Central Grade-A Skyscrapers: Sloped Wedge Crown, Twisted Silver-Glass Spire, or Stepped Curtain Wall
            const h1 = 72 + rand() * 74;
            const h2 = 34 + rand() * 44;
            const rotQ = Math.floor(rand() * 4) * (Math.PI * 0.5);
            if (roll < 0.30) {
              pushT(slopedBatches.hk_commercial, px, (h1 + h2 * 0.5) * 0.5, pz, w * 0.92, h1 + h2 * 0.5, d * 0.92, rotQ);
              pushT(spireBatch, px, h1 + h2 * 0.5 + 11, pz, 1.5, 22, 1.5);
            } else if (roll < 0.54) {
              pushT(twistedBatches.hk_commercial, px, (h1 + h2 * 0.6) * 0.5, pz, w * 0.88, h1 + h2 * 0.6, d * 0.88, rotQ);
            } else {
              const st = roll < 0.80 ? "hk_commercial" : "solara";
              pushT(boxBatches[st], px, h1 * 0.5, pz, w, h1, d);
              pushT(boxBatches[st], px, h1 + h2 * 0.5, pz, w * 0.74, h2, d * 0.74);
              if (roll > 0.70) pushT(spireBatch, px, h1 + h2 + 12, pz, 1.8, 24, 1.8);
            }
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h1 + h2, true);
          } else {
            // Slender HK Pencil Residential Tower (單幢樓) on 3-storey commercial podium
            const podH = 11 + rand() * 4;
            const twH = 44 + rand() * 62;
            const podSt = hkTongLauStyles[Math.floor(rand() * hkTongLauStyles.length)];
            pushT(boxBatches[podSt], px, podH * 0.5, pz, w, podH, d, bRot);
            pushT(boxBatches.hk_pencil, px, podH + twH * 0.5, pz, w * 0.62, twH, d * 0.62, bRot);
            pushT(boxBatches.roof, px, podH + twH + 2.2, pz, w * 0.34, 4.4, d * 0.34, bRot);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, podH + twH, true);
          }
        }
      }
    });

    // 12) Obsidian Volcanic Island (Dense Basalt Research Towers, Geothermal Domes & Plants)
    const obsidianZones = [
      [-3935, -1985, 1645, 1935],
      [-3585, -3115, 1995, 2425], [-3045, -2595, 1995, 2425], [-2525, -2115, 1995, 2425],
      [-3045, -2595, 2495, 3025], [-2525, -2115, 2495, 3025],
      [-3585, -3115, 3095, 3490], [-3045, -2595, 3095, 3490], [-2525, -2115, 3095, 3490],
      [-3585, -3115, 3550, 3810], [-3045, -2595, 3550, 3810], [-2525, -2115, 3550, 3810],
      [-3935, -1985, 3865, 4135], [-2055, -1985, 1995, 3810],
    ];
    obsidianZones.forEach(([x0, x1, z0, z1]) => {
      const cols = Math.max(1, Math.floor((x1 - x0) / 54));
      const rows = Math.max(1, Math.floor((z1 - z0) / 54));
      const stepX = (x1 - x0) / cols;
      const stepZ = (z1 - z0) / rows;
      for (let ix = 0; ix < cols; ix++) {
        for (let iz = 0; iz < rows; iz++) {
          const px = x0 + (ix + 0.5) * stepX + (rand() - 0.5) * 10;
          const pz = z0 + (iz + 0.5) * stepZ + (rand() - 0.5) * 10;
          const w = Math.min(stepX - 14, 24 + rand() * 16);
          const d = Math.min(stepZ - 14, 24 + rand() * 16);
          if (!isClearOfRoadsAndWater(px, pz, w * 0.5 + 3, d * 0.5 + 3)) continue;
          const roll = rand();
          const rotQ = Math.floor(rand() * 4) * (Math.PI * 0.5);
          if (roll < 0.36) {
            // Angular Sloped Dark-Basalt Research Monolith with Amber Thermal Glow
            const h = 36 + rand() * 56;
            pushT(slopedBatches.obsidian, px, h * 0.5, pz, w * 0.92, h, d * 0.92, rotQ);
            pushT(neonBatches[4], px, h * 0.56, pz, w * 0.95, 0.9, d * 0.95, rotQ);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h, true);
          } else if (roll < 0.66) {
            // Geodesic Domed Geothermal Lab Facility
            const h = 14 + rand() * 14;
            const r = Math.min(w, d) * 0.46;
            pushT(boxBatches.brutalist, px, h * 0.5, pz, w, h, d);
            pushT(domeGlassBatch, px, h + 0.2, pz, r * 1.85, 11 + rand() * 4, r * 1.85);
            pushT(neonBatches[0], px, h - 0.5, pz, w + 0.6, 0.85, d + 0.6);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 12, true);
          } else {
            // Volcanic Geothermal Plant with Sawtooth Roof & Twin Smokestacks
            const h = 15 + rand() * 12;
            pushT(boxBatches.obsidian, px, h * 0.5, pz, w, h, d);
            pushT(sawtoothBatch, px, h + 2.6, pz, w, 5.2, d, rotQ);
            pushT(smokestackBatch, px - w * 0.28, (h + 22) * 0.5, pz - d * 0.25, 1.8, h + 22, 1.8);
            pushT(smokestackStripeBatch, px - w * 0.28, h + 18, pz - d * 0.25, 1.94, 2.5, 1.94);
            addAABB(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, -2, h + 6, true);
          }
        }
      }
    });

    [
      [-15, -180], [15, -180], [-15, -70], [15, -70], [-15, 70], [15, 70], [-15, 190], [15, 190],
      [-180, -15], [110, -15], [250, -15], [1020, -15], [1180, -15], [1410, -15],
      [1265, -140], [1265, 130], [-15, -950], [15, -1240], [-160, -1034], [180, -1156],
      [-15, 790], [15, 890], [-15, 1080], [15, 1290], [100, 935], [260, 935], [560, 670], [960, 670],
      [-845, 160], [-845, 420], [-845, 620], [-740, 265], [-980, 265],
      [1505, -1060], [1505, -1260], [1640, -945], [1745, -1240],
    ].forEach(([lx, lz]) => lampBatch.push({ x: lx, z: lz }));

    function buildInstanced(geo, mat, list, castShadow = true, receiveShadow = true) {
      if (!list.length) return null;
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.castShadow = castShadow;
      inst.receiveShadow = receiveShadow;
      const color = new THREE.Color();
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry || 0, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        if (it.colorHex !== null && it.colorHex !== undefined) {
          color.setHex(it.colorHex);
          inst.setColorAt(i, color);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.updateMatrix();
      inst.matrixAutoUpdate = false;
      scene.add(inst);
      return inst;
    }

    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
    const unitConeGeo = new THREE.ConeGeometry(1, 1, 4);
    const spireConeGeo = new THREE.ConeGeometry(1, 1, 6);

    // Sculpted Architectural Geometries (Twisted Towers, Sloped Crowns, True Gable Roofs, Sawtooth Roofs, Domes & Glass Vaults)
    function createTwistedTowerGeo() {
      const geo = new THREE.BoxGeometry(1, 1, 1, 4, 16, 4);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const t = y + 0.5;
        const taper = 1.0 - 0.14 * t;
        // Subtle chamfer toward rounded-square sleek skyscraper plan
        const r = Math.hypot(x, z);
        if (r > 0.001) {
          const blend = 0.22;
          const circX = (x / r) * 0.54;
          const circZ = (z / r) * 0.54;
          x = x * (1 - blend) + circX * blend;
          z = z * (1 - blend) + circZ * blend;
        }
        const ang = t * 1.02;
        const c = Math.cos(ang), s = Math.sin(ang);
        pos.setXYZ(i, (x * c - z * s) * taper, y, (x * s + z * c) * taper);
      }
      geo.computeVertexNormals();
      return geo;
    }

    function createSlopedTowerGeo() {
      const geo = new THREE.BoxGeometry(1, 1, 1, 2, 10, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (y > 0.22) {
          const frac = (y - 0.22) / 0.28;
          const roofTarget = 0.26 + (x + 0.5) * 0.24; // Slopes dramatically from 0.26 to 0.50 across X
          y = 0.22 + frac * (roofTarget - 0.22);
          z *= 1.0 - 0.10 * frac;
        }
        pos.setXYZ(i, x, y, z);
      }
      const crisp = geo.toNonIndexed();
      crisp.computeVertexNormals();
      return crisp;
    }

    function createGableRoofGeo() {
      const geo = new THREE.BoxGeometry(1.08, 1.0, 1.08, 2, 1, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        if (y > 0.0 && Math.abs(x) > 0.1) pos.setY(i, -0.5);
      }
      const crisp = geo.toNonIndexed();
      crisp.computeVertexNormals();
      return crisp;
    }

    function createSawtoothRoofGeo() {
      const geo = new THREE.BoxGeometry(1.02, 1.0, 1.02, 6, 1, 1);
      const pos = geo.attributes.position;
      // 3 crisp industrial sawtooth bays across X
      const peakXs = [-0.46, -0.12, 0.22];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        if (y > 0.0) {
          const idx = Math.round((x + 0.51) / (1.02 / 6));
          if (idx === 1 || idx === 3 || idx === 5) {
            pos.setX(i, peakXs[(idx - 1) >> 1]);
            pos.setY(i, 0.5);
          } else {
            pos.setY(i, -0.5);
          }
        }
      }
      const crisp = geo.toNonIndexed();
      crisp.computeVertexNormals();
      return crisp;
    }

    const twistedTowerGeo = createTwistedTowerGeo();
    const slopedTowerGeo = createSlopedTowerGeo();
    const gableRoofGeo = createGableRoofGeo();
    const sawtoothRoofGeo = createSawtoothRoofGeo();
    const domeGeo = new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const barrelVaultGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.0, 14, 1, false, 0, Math.PI);
    barrelVaultGeo.rotateZ(Math.PI / 2);
    barrelVaultGeo.rotateY(Math.PI / 2);

    buildInstanced(unitBoxGeo, facadeMats.glass, boxBatches.glass);
    buildInstanced(unitBoxGeo, facadeMats.solara, boxBatches.solara);
    buildInstanced(unitBoxGeo, facadeMats.artdeco, boxBatches.artdeco);
    buildInstanced(unitBoxGeo, facadeMats.resort, boxBatches.resort);
    buildInstanced(unitBoxGeo, facadeMats.alpine, boxBatches.alpine);
    buildInstanced(unitBoxGeo, facadeMats.warehouse, boxBatches.warehouse);
    buildInstanced(unitBoxGeo, facadeMats.cyber, boxBatches.cyber);
    buildInstanced(unitBoxGeo, facadeMats.brick, boxBatches.brick);
    buildInstanced(unitBoxGeo, facadeMats.mediterranean, boxBatches.mediterranean);
    buildInstanced(unitBoxGeo, facadeMats.brutalist, boxBatches.brutalist);
    buildInstanced(unitBoxGeo, facadeMats.obsidian, boxBatches.obsidian);
    buildInstanced(unitBoxGeo, facadeMats.cottage_cream, boxBatches.cottage_cream);
    buildInstanced(unitBoxGeo, facadeMats.townhome_terracotta, boxBatches.townhome_terracotta);
    buildInstanced(unitBoxGeo, facadeMats.modern_terrace, boxBatches.modern_terrace);
    buildInstanced(unitBoxGeo, facadeMats.factory_brick, boxBatches.factory_brick);
    buildInstanced(unitBoxGeo, facadeMats.futurist_white, boxBatches.futurist_white);
    buildInstanced(unitBoxGeo, facadeMats.tonglau_mint, boxBatches.tonglau_mint);
    buildInstanced(unitBoxGeo, facadeMats.tonglau_ochre, boxBatches.tonglau_ochre);
    buildInstanced(unitBoxGeo, facadeMats.tonglau_rose, boxBatches.tonglau_rose);
    buildInstanced(unitBoxGeo, facadeMats.tonglau_slate, boxBatches.tonglau_slate);
    buildInstanced(unitBoxGeo, facadeMats.hk_housing, boxBatches.hk_housing);
    buildInstanced(unitBoxGeo, facadeMats.hk_pencil, boxBatches.hk_pencil);
    buildInstanced(unitBoxGeo, facadeMats.hk_commercial, boxBatches.hk_commercial);
    buildInstanced(unitBoxGeo, roofDarkMat, boxBatches.roof);
    buildInstanced(unitBoxGeo, containerMat, boxBatches.container);

    buildInstanced(unitCylGeo, facadeMats.glass, cylBatches.glass);
    buildInstanced(unitCylGeo, facadeMats.solara, cylBatches.solara);
    buildInstanced(unitCylGeo, facadeMats.cyber, cylBatches.cyber);
    buildInstanced(unitCylGeo, facadeMats.resort, cylBatches.resort);
    buildInstanced(unitCylGeo, facadeMats.brutalist, cylBatches.brutalist);
    buildInstanced(unitCylGeo, facadeMats.obsidian, cylBatches.obsidian);
    buildInstanced(unitCylGeo, facadeMats.futurist_white, cylBatches.futurist_white);
    buildInstanced(unitCylGeo, facadeMats.tonglau_mint, cylBatches.tonglau_mint);
    buildInstanced(unitCylGeo, facadeMats.tonglau_ochre, cylBatches.tonglau_ochre);
    buildInstanced(unitCylGeo, facadeMats.tonglau_rose, cylBatches.tonglau_rose);
    buildInstanced(unitCylGeo, facadeMats.tonglau_slate, cylBatches.tonglau_slate);
    buildInstanced(unitCylGeo, facadeMats.hk_commercial, cylBatches.hk_commercial);
    buildInstanced(unitCylGeo, siloMetalMat, cylBatches.silo);

    buildInstanced(twistedTowerGeo, facadeMats.glass, twistedBatches.glass);
    buildInstanced(twistedTowerGeo, facadeMats.futurist_white, twistedBatches.futurist_white);
    buildInstanced(twistedTowerGeo, facadeMats.cyber, twistedBatches.cyber);
    buildInstanced(twistedTowerGeo, facadeMats.hk_commercial, twistedBatches.hk_commercial);

    buildInstanced(slopedTowerGeo, facadeMats.glass, slopedBatches.glass);
    buildInstanced(slopedTowerGeo, facadeMats.futurist_white, slopedBatches.futurist_white);
    buildInstanced(slopedTowerGeo, facadeMats.solara, slopedBatches.solara);
    buildInstanced(slopedTowerGeo, facadeMats.obsidian, slopedBatches.obsidian);
    buildInstanced(slopedTowerGeo, facadeMats.hk_commercial, slopedBatches.hk_commercial);

    buildInstanced(gableRoofGeo, gableRedMat, gableBatches.red);
    buildInstanced(gableRoofGeo, gableBlueMat, gableBatches.blue);
    buildInstanced(gableRoofGeo, gableSnowMat, gableBatches.snow);
    buildInstanced(gableRoofGeo, gableSteelMat, gableBatches.steel);
    buildInstanced(sawtoothRoofGeo, sawtoothMat, sawtoothBatch);
    buildInstanced(domeGeo, domeGlassMat, domeGlassBatch);
    buildInstanced(domeGeo, domeWhiteMat, domeWhiteBatch);
    buildInstanced(barrelVaultGeo, domeGlassMat, vaultGlassBatch);

    // Dense REAL 3D sculpted facade geometry across ALL 4 walls of city buildings:
    // (corner pilasters, vertical structural mullion fins, every-floor cantilevered slabs,
    //  3D balconies + translucent glass railings, deep parapet crowns & rooftop penthouses)
    const archPilasterBatch = [];
    const archFinBatch = [];
    const archLedgeBatch = [];
    const archDarkTrimBatch = [];
    const archBalconyRailBatch = [];
    const archRoofPentBatch = [];
    const reliefStyles = [
      "glass", "solara", "artdeco", "resort", "cyber", "brick", "brutalist", "obsidian",
      "mediterranean", "townhome_terracotta", "cottage_cream",
      "modern_terrace", "futurist_white", "tonglau_mint", "tonglau_ochre", "tonglau_rose", "tonglau_slate",
      "hk_housing", "hk_pencil", "hk_commercial",
    ];
    const balconyStyleSet = new Set([
      "resort", "modern_terrace", "brick", "mediterranean", "townhome_terracotta",
      "tonglau_mint", "tonglau_ochre", "tonglau_rose", "tonglau_slate", "hk_housing", "hk_pencil",
    ]);
    reliefStyles.forEach((st) => {
      const list = boxBatches[st];
      if (!list) return;
      const isGlass = st === "glass" || st === "cyber" || st === "solara" || st === "obsidian" || st === "futurist_white" || st === "hk_commercial";
      const hasBalconies = balconyStyleSet.has(st);
      const targetTrim = isGlass ? archDarkTrimBatch : archLedgeBatch;
      const finTarget = isGlass ? archFinBatch : archPilasterBatch;

      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.sx < 7 || b.sz < 7 || b.sy < 9) continue;

        const ry = b.ry || 0;
        const cR = Math.cos(ry);
        const sR = Math.sin(ry);
        const hw = b.sx * 0.5;
        const hd = b.sz * 0.5;
        const baseY = b.y - b.sy * 0.5;
        const topY = b.y + b.sy * 0.5;

        const pushLocal = (arr, lx, ly, lz, sx, sy, sz) => {
          arr.push({
            x: b.x + lx * cR + lz * sR,
            y: ly,
            z: b.z - lx * sR + lz * cR,
            sx,
            sy,
            sz,
            ry,
          });
        };

        // 1) Heavy overhanging 3D roof parapet crown + stepped recessed upper cornice
        targetTrim.push({ x: b.x, y: topY + 0.42, z: b.z, sx: b.sx + 1.25, sy: 0.92, sz: b.sz + 1.25, ry });
        if (b.sy >= 16) {
          targetTrim.push({ x: b.x, y: topY - 0.55, z: b.z, sx: b.sx + 0.78, sy: 0.48, sz: b.sz + 0.78, ry });
        }

        // 2) Full-height 3D corner pilasters protruding strongly from all 4 corners
        const pSize = Math.min(1.45, Math.max(0.75, Math.min(b.sx, b.sz) * 0.055));
        const corners = [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]];
        for (let ci = 0; ci < 4; ci++) {
          pushLocal(archPilasterBatch, corners[ci][0], b.y, corners[ci][1], pSize, b.sy + 0.65, pSize);
        }

        // 3) Dense 3D VERTICAL STRUCTURAL FINS / MULLIONS across all 4 wall faces (breaks flat walls!)
        const finProj = isGlass ? 0.92 : 0.78;
        const finThick = isGlass ? 0.46 : 0.68;
        const maxFins = isMobileClient ? 2 : 4;
        const nFx = Math.min(maxFins, Math.max(2, Math.floor(b.sx / (isMobileClient ? 7.5 : 5.5))));
        for (let fi = 1; fi < nFx; fi++) {
          const lx = -hw + (b.sx / nFx) * fi;
          pushLocal(finTarget, lx, b.y + 0.1, -hd, finThick, b.sy + 0.25, finProj);
          pushLocal(finTarget, lx, b.y + 0.1, hd, finThick, b.sy + 0.25, finProj);
        }
        const nFz = Math.min(maxFins, Math.max(2, Math.floor(b.sz / (isMobileClient ? 7.5 : 5.5))));
        for (let fi = 1; fi < nFz; fi++) {
          const lz = -hd + (b.sz / nFz) * fi;
          pushLocal(finTarget, -hw, b.y + 0.1, lz, finProj, b.sy + 0.25, finThick);
          pushLocal(finTarget, hw, b.y + 0.1, lz, finProj, b.sy + 0.25, finThick);
        }

        // 4) Dense 3D CANTILEVERED HORIZONTAL FLOOR SLABS / SUN-SHADE LOUVERS (every ~5.2m–7.8m!)
        const slabStep = (hasBalconies ? 5.6 : isGlass ? 7.2 : 6.4) * (isMobileClient ? 1.55 : 1.0);
        const startY = baseY + Math.min(5.2, slabStep);
        let floorIdx = 0;
        for (let ly = startY; ly < topY - 2.2; ly += slabStep) {
          const isBelt = floorIdx % 3 === 0;
          const overhang = isBelt ? 1.38 : 0.92;
          const thick = isBelt ? 0.76 : 0.46;
          targetTrim.push({ x: b.x, y: ly, z: b.z, sx: b.sx + overhang, sy: thick, sz: b.sz + overhang, ry });

          // 5) Real 3D PROJECTING BALCONIES + GLASS/STEEL RAILINGS on residential/resort/tong-lau buildings
          if (hasBalconies && floorIdx < (isMobileClient ? 3 : 8) && b.sx >= 10 && b.sz >= 10) {
            const balW = b.sx * 0.42;
            const balD = b.sz * 0.42;
            const balProj = 1.45;
            const altX = (floorIdx % 2 === 0 ? -1 : 1) * b.sx * 0.22;
            const altZ = (floorIdx % 2 === 0 ? 1 : -1) * b.sz * 0.22;
            // Front & back (+Z / -Z) balconies
            [-1, 1].forEach((side) => {
              const bz = side * (hd + balProj * 0.46);
              pushLocal(archLedgeBatch, altX, ly + 0.08, bz, balW, 0.36, balProj);
              pushLocal(archBalconyRailBatch, altX, ly + 0.72, side * (hd + balProj * 0.88), balW, 0.96, 0.16);
            });
            // Side (+X / -X) balconies
            [-1, 1].forEach((side) => {
              const bx = side * (hw + balProj * 0.46);
              pushLocal(archLedgeBatch, bx, ly + 0.08, altZ, balProj, 0.36, balD);
              pushLocal(archBalconyRailBatch, side * (hw + balProj * 0.88), ly + 0.72, altZ, 0.16, 0.96, balD);
            });
          }
          floorIdx++;
        }

        // 6) Deep street-level ground podium cornice frame
        if (b.sy >= 12) {
          archDarkTrimBatch.push({ x: b.x, y: baseY + 4.8, z: b.z, sx: b.sx + 1.45, sy: 0.78, sz: b.sz + 1.45, ry });
        }

        // 7) 3D rooftop mechanical penthouse + stepped cap
        if (b.sy >= 24 && i % 2 === 0) {
          const ph = 3.6 + ((i * 7) % 4) * 1.1;
          archRoofPentBatch.push({ x: b.x, y: topY + ph * 0.5 + 0.75, z: b.z, sx: b.sx * 0.52, sy: ph, sz: b.sz * 0.52, ry });
          targetTrim.push({ x: b.x, y: topY + ph + 0.85, z: b.z, sx: b.sx * 0.58, sy: 0.48, sz: b.sz * 0.58, ry });
        }
      }
    });
    const archPilasterMat = new THREE.MeshStandardMaterial({ color: 0xe8edf3, metalness: 0.38, roughness: 0.44 });
    const archFinMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.68, roughness: 0.28 });
    const archDarkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.64, roughness: 0.30 });
    const archBalconyRailMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.18, transparent: true, opacity: 0.68 });
    const archRoofPentMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.35, roughness: 0.58 });
    const archDetailGroup = new THREE.Group();
    const _archInsts = [
      buildInstanced(unitBoxGeo, archPilasterMat, archPilasterBatch, false, true),
      buildInstanced(unitBoxGeo, archFinMat, archFinBatch, false, true),
      buildInstanced(unitBoxGeo, whiteTrimMat, archLedgeBatch, false, true),
      buildInstanced(unitBoxGeo, archDarkTrimMat, archDarkTrimBatch, false, true),
      buildInstanced(unitBoxGeo, archBalconyRailMat, archBalconyRailBatch, false, true),
      buildInstanced(unitBoxGeo, archRoofPentMat, archRoofPentBatch, false, true),
    ];
    for (let ai = 0; ai < _archInsts.length; ai++) {
      if (_archInsts[ai]) archDetailGroup.add(_archInsts[ai]);
    }
    scene.add(archDetailGroup);

    buildInstanced(unitBoxGeo, rooftopGardenMat, rooftopGardenBatch, false, true);
    buildInstanced(unitBoxGeo, whiteTrimMat, whiteTrimBatch, false, true);
    buildInstanced(unitBoxGeo, awningRedMat, awningBatches.red, false, true);
    buildInstanced(unitBoxGeo, awningBlueMat, awningBatches.blue, false, true);
    buildInstanced(unitBoxGeo, awningOrangeMat, awningBatches.orange, false, true);
    buildInstanced(unitBoxGeo, chimneyBrickMat, chimneyBatch, false, true);
    buildInstanced(unitCylGeo, smokestackMat, smokestackBatch, true, true);
    buildInstanced(unitCylGeo, smokestackStripeMat, smokestackStripeBatch, false, true);

    buildInstanced(new THREE.CylinderGeometry(1.0, 1.48, 1.0, 9), mesaMat, mesaButteBatch, true, true);
    buildInstanced(new THREE.CylinderGeometry(0.96, 1.02, 1.0, 9), mesaTopMat, mesaCapBatch, false, true);

    buildInstanced(spireConeGeo, spireMetalMat, spireBatch, false, false);
    buildInstanced(unitConeGeo, pitchedRoofMat, pitchedRoofBatch);

    // =========================================================================
    // 12A-HERO. BESPOKE ICONIC CIVIC & INDUSTRIAL LANDMARKS ACROSS ALL ISLANDS
    //           (Hospitals w/ H Helipads, Fire Stations, Police HQ, Pillared Bank,
    //            Art Deco Cinemas, Clock-Tower Town Hall, Glass Train Station, Water Towers)
    // =========================================================================
    (function buildWorldCivicHeroBuildings() {
      const mWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42 });
      const mCream = new THREE.MeshStandardMaterial({ color: 0xefe3ce, roughness: 0.58 });
      const mRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.46 });
      const mRedGlow = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 });
      const mBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.44 });
      const mBlueLight = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85, roughness: 0.2 });
      const mGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9, metalness: 0.55, roughness: 0.25 });
      const mDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
      const mSteel = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 });
      const mGlass = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, metalness: 0.6, roughness: 0.14, transparent: true, opacity: 0.78 });
      const mBrick = new THREE.MeshStandardMaterial({ color: 0xb0483a, roughness: 0.78 });
      const mWood = new THREE.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.82 });

      function addHospital(x, z, rotY = 0) {
        const g = new THREE.Group();
        // L-shaped medical wings + white base plaza
        const plaza = new THREE.Mesh(new THREE.BoxGeometry(42, 0.5, 34), mDark);
        plaza.position.y = 0.25; g.add(plaza);
        const mainW = new THREE.Mesh(new THREE.BoxGeometry(34, 22, 16), facadeMats.modern_terrace);
        mainW.position.set(0, 11, -6); g.add(mainW);
        const sideW = new THREE.Mesh(new THREE.BoxGeometry(16, 15, 16), facadeMats.modern_terrace);
        sideW.position.set(-9, 7.5, 7); g.add(sideW);
        const trim2 = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.0, 16.8), mWhite);
        trim2.position.set(-9, 15.3, 7); g.add(trim2);
        const sideGarden = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.7, 13.2), rooftopGardenMat);
        sideGarden.position.set(-9, 15.9, 7); g.add(sideGarden);
        const trim1 = new THREE.Mesh(new THREE.BoxGeometry(35, 1.2, 17), mWhite);
        trim1.position.set(0, 22.4, -6); g.add(trim1);
        const redBand = new THREE.Mesh(new THREE.BoxGeometry(35.2, 0.9, 17.2), mRed);
        redBand.position.set(0, 20.6, -6); g.add(redBand);
        // Bright Red Cross Emblem on facade
        const cV = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 0.7), mRedGlow);
        cV.position.set(7, 13, 2.3); g.add(cV);
        const cH = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 0.7), mRedGlow);
        cH.position.set(7, 13, 2.3); g.add(cH);
        // Rooftop H Helipad
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.5, 20), mDark);
        pad.position.set(8, 23.2, -6); g.add(pad);
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.9, 20), mRedGlow);
        ring.rotation.x = -Math.PI / 2; ring.position.set(8, 23.5, -6); g.add(ring);
        const hL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 4.2), mWhite);
        hL.position.set(6.7, 23.5, -6); g.add(hL);
        const hR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 4.2), mWhite);
        hR.position.set(9.3, 23.5, -6); g.add(hR);
        const hM = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 0.9), mWhite);
        hM.position.set(8, 23.5, -6); g.add(hM);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        const _hc = Math.abs(Math.cos(rotY)), _hs = Math.abs(Math.sin(rotY));
        const _hw = 21 * _hc + 17 * _hs, _hd = 21 * _hs + 17 * _hc;
        addAABB(x - _hw, x + _hw, z - _hd, z + _hd, -2, 24, true);
      }

      function addFireStation(x, z, rotY = 0) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 20), mBrick);
        body.position.y = 6; g.add(body);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(27, 1.3, 21), mWhite);
        trim.position.y = 12.5; g.add(trim);
        const redRoof = new THREE.Mesh(new THREE.BoxGeometry(24, 1.2, 18), mRed);
        redRoof.position.y = 13.4; g.add(redRoof);
        // Twin fire engine bay doors
        [-5.8, 5.8].forEach((bx) => {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(8.6, 6.8, 0.9), mWhite);
          frame.position.set(bx, 3.4, 10.1); g.add(frame);
          const door = new THREE.Mesh(new THREE.BoxGeometry(7.6, 6.0, 1.1), mRed);
          door.position.set(bx, 3.1, 10.2); g.add(door);
        });
        // Hose drying tower + red beacon
        const twr = new THREE.Mesh(new THREE.BoxGeometry(6.2, 21, 6.2), mBrick);
        twr.position.set(-9.5, 10.5, -6.5); g.add(twr);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), mRedGlow);
        beacon.position.set(-9.5, 22, -6.5); g.add(beacon);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addAABB(x - 13.5, x + 13.5, z - 10.5, z + 10.5, -2, 22, true);
      }

      function addPoliceHQ(x, z, rotY = 0) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(28, 14, 22), mWhite);
        body.position.y = 7; g.add(body);
        const band1 = new THREE.Mesh(new THREE.BoxGeometry(28.6, 2.6, 22.6), mBlue);
        band1.position.y = 13.0; g.add(band1);
        const band2 = new THREE.Mesh(new THREE.BoxGeometry(28.6, 1.4, 22.6), mBlue);
        band2.position.y = 2.0; g.add(band2);
        const winRow = new THREE.Mesh(new THREE.BoxGeometry(26, 3.8, 22.3), mGlass);
        winRow.position.y = 8.4; g.add(winRow);
        // Rooftop glowing blue badge crest
        const badge = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.0, 4.2, 6), mGold);
        badge.rotation.x = Math.PI / 2;
        badge.position.set(0, 16.5, 9.2); g.add(badge);
        const lightBar = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.9, 1.2), mBlueLight);
        lightBar.position.set(0, 14.8, 10.2); g.add(lightBar);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addAABB(x - 14.5, x + 14.5, z - 11.5, z + 11.5, -2, 18, true);
      }

      function addClassicalBank(x, z, rotY = 0) {
        const g = new THREE.Group();
        const steps = new THREE.Mesh(new THREE.BoxGeometry(30, 1.8, 26), mCream);
        steps.position.y = 0.9; g.add(steps);
        const body = new THREE.Mesh(new THREE.BoxGeometry(26, 15, 20), facadeMats.cottage_cream);
        body.position.set(0, 9.3, -1.5); g.add(body);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(28.6, 2.2, 24.4), mWhite);
        cornice.position.y = 17.8; g.add(cornice);
        // 4 Grand Neoclassical Columns
        [-9.2, -3.2, 3.2, 9.2].forEach((cx) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 14.8, 12), mWhite);
          col.position.set(cx, 9.2, 10.0); g.add(col);
        });
        const pediment = new THREE.Mesh(gableRoofGeo, mCream);
        pediment.scale.set(27, 5.2, 23);
        pediment.position.set(0, 21.4, 0);
        g.add(pediment);
        const crest = new THREE.Mesh(new THREE.BoxGeometry(10, 1.8, 0.8), mGold);
        crest.position.set(0, 17.8, 12.4); g.add(crest);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addAABB(x - 15, x + 15, z - 13, z + 13, -2, 24, true);
      }

      function addArtDecoCinema(x, z, rotY = 0) {
        const g = new THREE.Group();
        const hall = new THREE.Mesh(new THREE.BoxGeometry(28, 15, 22), mRed);
        hall.position.y = 7.5; g.add(hall);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(29, 1.4, 23), mGold);
        trim.position.y = 15.4; g.add(trim);
        const crown = new THREE.Mesh(new THREE.BoxGeometry(14, 5.5, 3.2), mRed);
        crown.position.set(0, 18.2, 9.8); g.add(crown);
        const crownNeon = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.4, 3.6), mGold);
        crownNeon.position.set(0, 18.2, 9.8); g.add(crownNeon);
        // Glowing Marquee Canopy
        const marquee = new THREE.Mesh(new THREE.BoxGeometry(18, 2.8, 5.6), mGold);
        marquee.position.set(0, 6.2, 12.8); g.add(marquee);
        const marqFace = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.8, 5.9), mWhite);
        marqFace.position.set(0, 6.2, 12.8); g.add(marqFace);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addOBB(x, z, 14.5, 13.5, rotY, -2, 21, true);
      }

      function addTownHall(x, z, rotY = 0) {
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(32, 13, 22), facadeMats.cottage_cream);
        base.position.y = 6.5; g.add(base);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(33, 1.1, 23), mWhite);
        cornice.position.y = 13.0; g.add(cornice);
        const portico = new THREE.Mesh(new THREE.BoxGeometry(10, 8.5, 4.5), mCream);
        portico.position.set(0, 4.25, 12.2); g.add(portico);
        const door = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.6, 0.6), mWood);
        door.position.set(0, 2.8, 14.5); g.add(door);
        [-3.8, -1.6, 1.6, 3.8].forEach((px) => {
          const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 8.2, 8), mWhite);
          pCol.position.set(px, 4.1, 14.2); g.add(pCol);
        });
        const roof = new THREE.Mesh(gableRoofGeo, gableRedMat);
        roof.scale.set(32, 6.5, 22);
        roof.position.y = 16.2; g.add(roof);
        // Central Clock Tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(8.5, 25, 8.5), mCream);
        tower.position.set(0, 12.5, 2); g.add(tower);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(6.4, 8.5, 4), gableRedMat);
        spire.rotation.y = Math.PI / 4;
        spire.position.set(0, 29.2, 2); g.add(spire);
        [1, -1].forEach((side) => {
          const face = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 16), mWhite);
          face.rotation.x = Math.PI / 2;
          face.position.set(0, 21.5, 2 + side * 4.3); g.add(face);
        });
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addAABB(x - 16.5, x + 16.5, z - 11.5, z + 11.5, -2, 34, true);
      }

      function addGlassTrainStation(x, z, rotY = 0) {
        const g = new THREE.Group();
        const concourse = new THREE.Mesh(new THREE.BoxGeometry(52, 8.5, 36), mWhite);
        concourse.position.y = 4.25; g.add(concourse);
        [-12, 12].forEach((ox) => {
          const vault = new THREE.Mesh(barrelVaultGeo, mGlass);
          vault.scale.set(22, 15, 34);
          vault.position.set(ox, 8.2, 0); g.add(vault);
          for (let rz = -14; rz <= 14; rz += 7) {
            const rib = new THREE.Mesh(new THREE.TorusGeometry(11.1, 0.45, 6, 16, Math.PI), mSteel);
            rib.position.set(ox, 8.2, rz); g.add(rib);
          }
        });
        const signBand = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 1.2), mBlueLight);
        signBand.position.set(0, 9.5, 18.2); g.add(signBand);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addAABB(x - 26.5, x + 26.5, z - 18.5, z + 18.5, -2, 22, true);
      }

      function addAeroPavilion(x, z, rotY = 0) {
        const g = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(22, 23, 3.2, 24), mWhite);
        deck.position.y = 1.6; g.add(deck);
        const hall = new THREE.Mesh(new THREE.CylinderGeometry(18, 19.5, 9.5, 24), mGlass);
        hall.position.y = 7.8; g.add(hall);
        const roof = new THREE.Mesh(domeGeo, mWhite);
        roof.scale.set(38, 15, 38);
        roof.position.y = 12.2; g.add(roof);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(18.8, 0.55, 8, 28), mBlueLight);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 12.6; g.add(halo);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
        addCircleCollider(x, z, 23, -2, 26, true);
      }

      function addWaterTower(x, z) {
        const g = new THREE.Group();
        const pump = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 10), mCream);
        pump.position.y = 3.25; g.add(pump);
        [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 19, 8), mWood);
          leg.position.set(lx, 9.5, lz); g.add(leg);
        });
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.2, 8.8, 16), mBlue);
        tank.position.y = 22.8; g.add(tank);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(6.0, 4.2, 16), mBlue);
        cap.position.y = 29.2; g.add(cap);
        g.position.set(x, 0, z);
        scene.add(g);
        addCircleCollider(x, z, 7.5, -2, 32, true);
      }

      addHospital(-195, 190, 0);          // Metro Bay Central Hospital
      addFireStation(70, 190, 0);         // Metro Bay Fire Station #1
      addPoliceHQ(-195, -175, 0);         // Metro Bay Police HQ
      addClassicalBank(68, -190, 0);      // Metro Bay Reserve Bank
      addArtDecoCinema(-195, -60, 0);     // Metro Bay Grand Cinema
      addTownHall(2650, 2710, 0);         // Emerald Old Town Clock-Tower Town Hall
      addFireStation(3140, 2710, 0);      // Emerald Town Firehouse
      addHospital(3640, 2710, 0);         // Emerald Coastal Medical Center
      addGlassTrainStation(90, 1300, 0);  // Apexia Glass-Vault Central Station
      addHospital(-240, 830, 0);          // Apexia Medical Hub
      addAeroPavilion(1400, -1260, 0);    // Solara Curved Eco-Tech Pavilion
      addWaterTower(-2250, 90);           // Westport Harbor Water Tower
      addWaterTower(2650, -240);          // Redrock Desert Water Tower
      addWaterTower(240, -1240);          // Pinecrest Industrial Water Tower
      addArtDecoCinema(-970, 110, Math.PI / 2); // Kuroshio Neon Cinema
      addHospital(8250, 880, -Math.PI / 2);     // HK Kowloon Hospital

      // =====================================================================
      const freezeStatic = (obj) => { obj.updateMatrixWorld(true); obj.traverse((c) => { c.matrixAutoUpdate = false; }); };
      // PHOTO-1.JPG ARCHITECTURAL CATALOG: 11 BESPOKE SCULPTED 3D ARCHETYPES
      // =====================================================================
      const mEcoGreen = new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.85 });
      const mTealRoof = new THREE.MeshStandardMaterial({ color: 0x3f7b7d, metalness: 0.25, roughness: 0.55 });
      const mSlateGlass = new THREE.MeshStandardMaterial({ color: 0x385872, metalness: 0.72, roughness: 0.14, emissive: 0x0f2537, emissiveIntensity: 0.22 });
      const mWarmStone = new THREE.MeshStandardMaterial({ color: 0xd8cab4, roughness: 0.68 });
      const mAwningGreen = new THREE.MeshStandardMaterial({ color: 0x1e6f4f, roughness: 0.68 });
      const mSolar = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.68, roughness: 0.22 });
      const mConcrete = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
      const mYellowHeli = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, roughness: 0.5 });

      // Row 1 #1 — Diagrid Glass Skyscraper
      function addDiagridTower(x, z, rotY = 0, h = 82) {
        const g = new THREE.Group();
        const w = 22, d = 20;
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 5.5, d + 2), mDark);
        base.position.y = 2.75; g.add(base);
        const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mSlateGlass);
        core.position.y = h * 0.5; core.castShadow = true; g.add(core);
        // Vertical corner steel ribs
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(1.1, h + 1.5, 1.1), mSteel);
          rib.position.set(sx * w * 0.5, h * 0.5, sz * d * 0.5); g.add(rib);
        });
        // Real 3D diagonal steel X-brace diagrid lattice across all 4 walls
        const diagLen = Math.hypot(w, h * 0.32);
        const diagAng = Math.atan2(w, h * 0.32);
        for (let b = 0; b < 3; b++) {
          const by = 16 + b * (h * 0.28);
          [-1, 1].forEach((side) => {
            [-1, 1].forEach((dir) => {
              const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.55, diagLen, 0.72), mWhite);
              barZ.position.set(0, by, side * (d * 0.5 + 0.15));
              barZ.rotation.z = dir * diagAng;
              g.add(barZ);
              const barX = new THREE.Mesh(new THREE.BoxGeometry(0.72, diagLen, 0.55), mWhite);
              barX.position.set(side * (w * 0.5 + 0.15), by, 0);
              barX.rotation.x = dir * diagAng;
              g.add(barX);
            });
            // Horizontal belt frame
            const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.75, d + 1.2), mDark);
            belt.position.y = by; g.add(belt);
          });
        }
        // Crown parapet & stepped penthouse
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 1.6, d + 1.6), mSteel);
        crown.position.y = h + 0.8; g.add(crown);
        const pent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 6.2, d * 0.52), mDark);
        pent.position.y = h + 4.0; g.add(pent);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 14, 6), mSteel);
        mast.position.set(0, h + 13.5, 0); g.add(mast);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, w * 0.5 + 1, d * 0.5 + 1, rotY, -2, h + 8, true);
      }

      // Row 1 #3 — Twisted Eco-Green Skyscraper with Helical White Ribbons & Sky Garden
      function addTwistedEcoTower(x, z, rotY = 0, h = 68) {
        const g = new THREE.Group();
        const w = 18, d = 18;
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 3.5, 5.2, d + 3.5), mWarmStone);
        podium.position.y = 2.6; g.add(podium);
        const floors = Math.max(10, Math.floor(h / 4.2));
        for (let f = 0; f < floors; f++) {
          const t = f / (floors - 1);
          const taper = 1.0 - 0.14 * Math.sin(t * Math.PI);
          const ang = t * 1.15;
          const fh = h / floors;
          const fy = 4.6 + f * fh;
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w * taper, fh * 0.68, d * taper), mSlateGlass);
          slab.position.y = fy; slab.rotation.y = ang; slab.castShadow = f % 2 === 0; g.add(slab);
          const ribbon = new THREE.Mesh(new THREE.BoxGeometry(w * taper + 1.1, 0.65, d * taper + 1.1), mWhite);
          ribbon.position.y = fy + fh * 0.36; ribbon.rotation.y = ang; g.add(ribbon);
          // Lush green terrace garden strip protruding around edges
          if (f % 2 === 1) {
            const green = new THREE.Mesh(new THREE.BoxGeometry(w * taper + 0.55, 0.85, d * taper * 0.38), mEcoGreen);
            green.position.set(0, fy + fh * 0.52, d * taper * 0.32);
            green.rotation.y = ang;
            g.add(green);
          }
        }
        const roofGarden = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 1.4, d * 0.82), mEcoGreen);
        roofGarden.position.y = h + 4.0; roofGarden.rotation.y = 1.15; g.add(roofGarden);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addCircleCollider(x, z, 11.5, -2, h + 6, true);
      }

      // Row 1 #5 — Luxury Balcony Residential Tower with Rooftop Helipad
      function addHelipadBalconyTower(x, z, rotY = 0, h = 62) {
        const g = new THREE.Group();
        const w = 20, d = 18;
        const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 3.0, 7.2, d + 3.0), mWarmStone);
        podium.position.y = 3.6; g.add(podium);
        const core = new THREE.Mesh(new THREE.BoxGeometry(w - 1.4, h, d - 1.4), mCream);
        core.position.y = h * 0.5; core.castShadow = true; g.add(core);
        const step = 4.6;
        for (let ly = 9.5; ly < h - 1.5; ly += step) {
          // Wrap-around cantilevered 3D balcony slabs + dark glass railings
          const bal = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.42, d + 2.2), mWhite);
          bal.position.y = ly; g.add(bal);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 2.0, 0.95, d + 2.0), mGlass);
          rail.position.y = ly + 0.65; g.add(rail);
        }
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, h + 1.0, 1.4), mWarmStone);
          col.position.set(sx * (w * 0.5 + 0.4), h * 0.5, sz * (d * 0.5 + 0.4)); g.add(col);
        });
        // Rooftop H Helipad deck
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 2.0, 1.2, d + 2.0), mDark);
        roof.position.y = h + 0.6; g.add(roof);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.35, 6, 24), mYellowHeli);
        ring.rotation.x = Math.PI / 2; ring.position.y = h + 1.25; g.add(ring);
        [-2.0, 2.0].forEach((hx) => {
          const hb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 4.8), mYellowHeli);
          hb.position.set(hx, h + 1.26, 0); g.add(hb);
        });
        const hMid = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.65), mYellowHeli);
        hMid.position.set(0, h + 1.26, 0); g.add(hMid);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, w * 0.5 + 1.2, d * 0.5 + 1.2, rotY, -2, h + 3, true);
      }

      // Row 1 #7 — Futuristic Curved Wing Skyscraper (sweeping white sculptural fins cradling blue glass)
      function addCurvedWingTower(x, z, rotY = 0, h = 74) {
        const g = new THREE.Group();
        const w = 18, d = 16;
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 4.5, 4.2, d + 4.5), mDark);
        base.position.y = 2.1; g.add(base);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.52, h * 0.94, 16), mSlateGlass);
        core.position.y = h * 0.47; core.castShadow = true; g.add(core);
        // Sculptural vertical white wing fins sweeping outward & tapering to twin curved crown blades
        [-1, 1].forEach((side) => {
          const segs = 12;
          for (let s = 0; s < segs; s++) {
            const t = s / (segs - 1);
            const curveX = side * (w * 0.44 + Math.sin(t * Math.PI) * 3.4);
            const finH = (h * 1.10) / segs + 0.5;
            const fin = new THREE.Mesh(new THREE.BoxGeometry(2.2, finH, d * (1.0 - 0.36 * t)), mWhite);
            fin.position.set(curveX, 3.0 + t * h * 1.02, 0);
            fin.rotation.z = side * Math.cos(t * Math.PI) * -0.18;
            fin.castShadow = s % 2 === 0;
            g.add(fin);
          }
          // Glowing cyan edge rib inside each wing fin
          const glow = new THREE.Mesh(new THREE.BoxGeometry(0.42, h * 0.96, 0.95), mBlueLight);
          glow.position.set(side * (w * 0.48), h * 0.50, d * 0.38); g.add(glow);
        });
        // Horizontal glass-ribbon floors inside core
        for (let fy = 9; fy < h - 4; fy += 8) {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.47, w * 0.47, 0.55, 16), mWhite);
          band.position.y = fy; g.add(band);
        }
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addCircleCollider(x, z, 12.2, -2, h + 10, true);
      }

      // Row 2 #2 — Contemporary Flowing Curved White Museum
      function addCurvedMuseum(x, z, rotY = 0) {
        const g = new THREE.Group();
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(34, 1.4, 28), mConcrete);
        plinth.position.y = 0.7; g.add(plinth);
        const glassDrum = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, 10, 24), mGlass);
        glassDrum.position.set(0, 5.8, 0); g.add(glassDrum);
        [[0, 4.2, -3, 15.5, 4.2, 0], [-6, 8.8, 3, 13.5, 3.8, 0.6], [6, 12.6, -1, 11.5, 3.4, -0.5]].forEach(([rx, ry, rz, rad, th, tilt]) => {
          const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.94, th, 24), mWhite);
          ribbon.position.set(rx, ry, rz); ribbon.rotation.z = tilt * 0.08; ribbon.castShadow = true; g.add(ribbon);
        });
        const skyCap = new THREE.Mesh(domeGeo, mGlass);
        skyCap.scale.set(16, 6.2, 16); skyCap.position.set(0, 14.0, 0); g.add(skyCap);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addCircleCollider(x, z, 16.5, -2, 18, true);
      }

      // Row 2 #3 — Classical Public Library with Colonnade, Pediment & Glass Atrium Skylight
      function addPublicLibrary(x, z, rotY = 0) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(30, 13, 22), mWarmStone);
        body.position.y = 6.5; body.castShadow = true; g.add(body);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(31.8, 1.4, 23.8), mWhite);
        cornice.position.y = 13.2; g.add(cornice);
        // Glass atrium roof skylight
        const sky = new THREE.Mesh(gableRoofGeo, mGlass);
        sky.scale.set(14, 5.2, 16); sky.position.y = 16.0; g.add(sky);
        // Front column portico + pediment
        for (let i = -3; i <= 3; i++) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 11.2, 10), mWhite);
          col.position.set(i * 2.8, 5.6, 13.2); g.add(col);
        }
        const entab = new THREE.Mesh(new THREE.BoxGeometry(21, 1.6, 5.2), mWhite);
        entab.position.set(0, 11.8, 12.6); g.add(entab);
        const ped = new THREE.Mesh(gableRoofGeo, mWarmStone);
        ped.scale.set(5.5, 4.0, 21.5); ped.rotation.y = Math.PI / 2; ped.position.set(0, 14.4, 12.6); g.add(ped);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, 15.8, 13.5, rotY, -2, 19, true);
      }

      // Row 2 #7 — Multi-Story Open Concrete Parking Garage with Rooftop Cars
      function addParkingGarage(x, z, rotY = 0) {
        const g = new THREE.Group();
        const w = 30, d = 22, decks = 4, dh = 3.6;
        for (let f = 0; f <= decks; f++) {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, d), mConcrete);
          slab.position.y = f * dh + 0.36; slab.castShadow = f === decks; g.add(slab);
          if (f > 0) {
            const paraF = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.55), mWhite);
            paraF.position.set(0, f * dh + 1.05, d * 0.5 - 0.25); g.add(paraF);
            const paraB = paraF.clone(); paraB.position.z = -d * 0.5 + 0.25; g.add(paraB);
          }
        }
        for (let cx = -13; cx <= 13; cx += 6.5) {
          [-1, 1].forEach((sz) => {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, decks * dh, 0.95), mConcrete);
            col.position.set(cx, decks * dh * 0.5, sz * (d * 0.5 - 0.6)); g.add(col);
          });
        }
        // Colorful parked rooftop cars
        const carCols = [0xef4444, 0x3b82f6, 0xf8fafc, 0xf59e0b, 0x10b981, 0x334155];
        for (let ci = 0; ci < 6; ci++) {
          const cMat = new THREE.MeshStandardMaterial({ color: carCols[ci % carCols.length], roughness: 0.35, metalness: 0.45 });
          const carBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 4.4), cMat);
          carBox.position.set(-10 + ci * 4.0, decks * dh + 1.35, (ci % 2 === 0 ? -5.0 : 5.0)); g.add(carBox);
        }
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, w * 0.5, d * 0.5, rotY, -2, decks * dh + 2.5, true);
      }

      // Row 3 #1 — Courtyard Apartment Block with Landscaped Center
      function addCourtyardApartment(x, z, rotY = 0) {
        const g = new THREE.Group();
        const w = 32, d = 26, h = 18;
        [[0, h * 0.5, -d * 0.36, w, h, 7.5], [0, h * 0.5, d * 0.36, w, h, 7.5], [-w * 0.38, h * 0.5, 0, 7.5, h, d - 14], [w * 0.38, h * 0.5, 0, 7.5, h, d - 14]].forEach(([px, py, pz, sx, sy, sz]) => {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mCream);
          wing.position.set(px, py, pz); wing.castShadow = true; g.add(wing);
        });
        for (let ly = 4.2; ly < h; ly += 4.2) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.45, d + 1.0), mWood);
          band.position.y = ly; g.add(band);
        }
        const lawn = new THREE.Mesh(new THREE.BoxGeometry(w - 15, 0.6, d - 15), mEcoGreen);
        lawn.position.y = 0.3; g.add(lawn);
        const tree = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), mEcoGreen);
        tree.position.set(0, 4.4, 0); g.add(tree);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, w * 0.5, d * 0.5, rotY, -2, h + 1, true);
      }

      // Row 4 #2 — Warm Brick & Stone Corner Boutique Café with Striped Awnings
      function addCornerCafe(x, z, rotY = 0) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(18, 10.5, 16), mBrick);
        body.position.y = 5.25; body.castShadow = true; g.add(body);
        const base = new THREE.Mesh(new THREE.BoxGeometry(18.6, 3.8, 16.6), mWarmStone);
        base.position.y = 1.9; g.add(base);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.1, 17.2), mCream);
        cornice.position.y = 10.6; g.add(cornice);
        const glassBand = new THREE.Mesh(new THREE.BoxGeometry(17.2, 2.5, 16.9), mGold);
        glassBand.position.y = 2.0; g.add(glassBand);
        const awnF = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.55, 2.4), mAwningGreen);
        awnF.position.set(0, 3.8, 9.0); awnF.rotation.x = 0.25; g.add(awnF);
        const awnS = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 13.0), mAwningGreen);
        awnS.position.set(9.8, 3.8, 0); awnS.rotation.z = -0.25; g.add(awnS);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, 9.6, 8.6, rotY, -2, 12, true);
      }

      // Row 4 #6 — Historic Teal-Roof Train Station with Platform Canopy
      function addHistoricTrainStation(x, z, rotY = 0) {
        const g = new THREE.Group();
        const main = new THREE.Mesh(new THREE.BoxGeometry(36, 10, 14), mCream);
        main.position.y = 5.0; main.castShadow = true; g.add(main);
        const roof = new THREE.Mesh(gableRoofGeo, mTealRoof);
        roof.scale.set(16, 6.2, 38); roof.rotation.y = Math.PI / 2; roof.position.y = 12.8; g.add(roof);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(42, 0.65, 6.2), mTealRoof);
        canopy.position.set(0, 5.2, 9.8); canopy.rotation.x = 0.14; g.add(canopy);
        for (let i = -3; i <= 3; i++) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 5.2, 6), mDark);
          post.position.set(i * 5.8, 2.6, 11.4); g.add(post);
        }
        const clockGable = new THREE.Mesh(new THREE.BoxGeometry(6.4, 14, 15.2), mCream);
        clockGable.position.set(0, 7.0, 0); g.add(clockGable);
        const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 16), mGold);
        clockFace.rotation.x = Math.PI / 2; clockFace.position.set(0, 11.2, 7.7); g.add(clockFace);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, 19.5, 10.5, rotY, -2, 16, true);
      }

      // Row 4 #7 — Industrial Power Plant with Twin Smokestacks, Silos & Solar Roof
      function addPowerPlant(x, z, rotY = 0) {
        const g = new THREE.Group();
        const hall = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 22), mConcrete);
        hall.position.y = 7.0; hall.castShadow = true; g.add(hall);
        // Rooftop solar panel array
        for (let i = -2; i <= 2; i++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, 14), mSolar);
          sp.position.set(i * 6.0, 15.2, 0); sp.rotation.x = 0.22; g.add(sp);
        }
        // Twin tall striped smokestacks
        [-7, 7].forEach((sx) => {
          const st = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 42, 12), mWhite);
          st.position.set(sx, 21.0, -6); st.castShadow = true; g.add(st);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.72, 3.2, 12), mRed);
          band.position.set(sx, 36.0, -6); g.add(band);
        });
        // Cooling silos
        [-14, 14].forEach((sx) => {
          const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 12, 16), mSteel);
          silo.position.set(sx, 6.0, 13); g.add(silo);
        });
        g.position.set(x, 0, z); g.rotation.y = rotY;
        freezeStatic(g); scene.add(g);
        addOBB(x, z, 18.5, 16.5, rotY, -2, 42, true);
      }

      // Place photo-1.jpg showcase buildings in Metro Bay (visible immediately from spawn!)
      addCurvedWingTower(44, -52, Math.PI, 74);
      addTwistedEcoTower(-42, -52, 0, 68);
      addDiagridTower(44, -118, 0, 82);
      addHelipadBalconyTower(-42, -124, Math.PI / 2, 62);
      addCornerCafe(36, 40, Math.PI);
      addPublicLibrary(76, 68, 0);
      addParkingGarage(122, 68, 0);
      addCourtyardApartment(-195, 62, 0);
      addCurvedMuseum(122, -56, 0);

      // And across the rest of the 16-island open world + Hong Kong
      addCurvedWingTower(-160, 1080, 0, 96);
      addTwistedEcoTower(1560, -1090, 0, 88);
      addDiagridTower(165, 1060, 0, 108);
      addHelipadBalconyTower(1380, -160, 0, 74);
      addParkingGarage(-735, 150, 0);
      addHistoricTrainStation(-210, -1260, 0);
      addPowerPlant(-2380, -180, 0);
      addCurvedMuseum(8120, 2060, Math.PI / 2);
      addCourtyardApartment(2860, 2860, 0);
      addCornerCafe(3160, 2840, 0);
    })();
    neonBatches.forEach((b, idx) => buildInstanced(unitBoxGeo, neonMaterials[idx], b, false, false));

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x56361f, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });

    const validTrees = treeBatch.filter((t) => isClearOfRoadsAndWater(t.x, t.z, 2.2, 2.2));
    treeBatch.length = 0;
    validTrees.forEach((t) => {
      treeBatch.push(t);
      addCircleCollider(t.x, t.z, 0.55 * t.s, -2, 8 * t.s, false);
    });

    if (treeBatch.length) {
      const nTrees = treeBatch.length;
      const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.36, 0.58, 3.8, 7), trunkMat, nTrees);
      const lowTierInst = new THREE.InstancedMesh(new THREE.ConeGeometry(3.15, 4.4, 8), leafMat, nTrees);
      const midTierInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.45, 4.2, 8), leafMat, nTrees);
      const topTierInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.55, 3.6, 7), leafMat, nTrees);
      const bushInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 1), bushMat, nTrees * 2);

      trunkInst.castShadow = true;
      lowTierInst.castShadow = true;
      midTierInst.castShadow = true;
      topTierInst.castShadow = false;
      bushInst.castShadow = false;

      const foliagePalette = [0x1f5c2b, 0x2a6e33, 0x357a36, 0x22542d, 0x3f8034];
      const cCol = new THREE.Color();

      treeBatch.forEach((t, i) => {
        const s = t.s;
        const rot = hash21JS(t.x, t.z) * Math.PI * 2;
        const shadeHex = foliagePalette[i % foliagePalette.length];

        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, rot, 0);
        dummy.position.set(t.x, 1.9 * s, t.z);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 4.5 * s, t.z);
        dummy.updateMatrix();
        lowTierInst.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, rot + 0.55, 0);
        dummy.position.set(t.x, 6.9 * s, t.z);
        dummy.updateMatrix();
        midTierInst.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, rot + 1.1, 0);
        dummy.position.set(t.x, 9.1 * s, t.z);
        dummy.updateMatrix();
        topTierInst.setMatrixAt(i, dummy.matrix);

        cCol.setHex(shadeHex).multiplyScalar(0.86);
        lowTierInst.setColorAt(i, cCol);
        cCol.setHex(shadeHex);
        midTierInst.setColorAt(i, cCol);
        cCol.setHex(shadeHex).multiplyScalar(1.14);
        topTierInst.setColorAt(i, cCol);

        for (let b = 0; b < 2; b++) {
          const ang = rot + b * 2.65 + 0.4;
          const dist = (1.6 + b * 0.9) * s;
          const bs = (0.65 + hash21JS(t.x + b * 7, t.z - b * 5) * 0.55) * s;
          dummy.position.set(t.x + Math.cos(ang) * dist, 0.52 * bs, t.z + Math.sin(ang) * dist);
          dummy.rotation.set(0, ang, 0);
          dummy.scale.set(bs * 1.25, bs * 0.72, bs * 1.15);
          dummy.updateMatrix();
          bushInst.setMatrixAt(i * 2 + b, dummy.matrix);
          cCol.setHex(foliagePalette[(i + b + 2) % foliagePalette.length]).multiplyScalar(0.95 + b * 0.12);
          bushInst.setColorAt(i * 2 + b, cCol);
        }
      });

      [trunkInst, lowTierInst, midTierInst, topTierInst, bushInst].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.updateMatrix();
        inst.matrixAutoUpdate = false;
        scene.add(inst);
      });
    }

    const validLamps = lampBatch.filter(
      (l) => !isOnFlatRoad(l.x, l.z) && !(customRoads && customRoads.isPointOnRoad(l.x, l.z, 2.2, 10.0))
    );
    lampBatch.length = 0;
    validLamps.forEach((l) => lampBatch.push(l));

    if (lampBatch.length) {
      const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 8.5, 5), poleMat, lampBatch.length);
      const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 6, 6), bulbMat, lampBatch.length);
      lampBatch.forEach((l, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(l.x, 4.25, l.z);
        dummy.updateMatrix();
        poleInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(l.x, 8.6, l.z);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(i, dummy.matrix);
        addCircleCollider(l.x, l.z, 0.35, -2, 9, false);
      });
      poleInst.instanceMatrix.needsUpdate = true;
      bulbInst.instanceMatrix.needsUpdate = true;
      poleInst.updateMatrix(); poleInst.matrixAutoUpdate = false;
      bulbInst.updateMatrix(); bulbInst.matrixAutoUpdate = false;
      scene.add(poleInst);
      scene.add(bulbInst);
    }

    // Rooftop HVAC units, comms antennas & helipads on city skyscrapers
    (function buildSkyscraperRooftopDetails() {
      const hvacList = [];
      const antennaList = [];
      const beaconList = [];
      const heliList = [];

      for (let i = 0; i < boxBatches.roof.length; i++) {
        const rf = boxBatches.roof[i];
        const topY = rf.y + rf.sy * 0.5;
        if (rf.sx > 8 && rf.sz > 8) {
          hvacList.push({ x: rf.x - rf.sx * 0.22, y: topY + 0.9, z: rf.z - rf.sz * 0.18, sx: 2.6, sy: 1.8, sz: 2.2 });
          hvacList.push({ x: rf.x + rf.sx * 0.22, y: topY + 0.7, z: rf.z + rf.sz * 0.2, sx: 2.0, sy: 1.4, sz: 1.8 });
        }
        if (topY > 52 && i % 2 === 0) {
          const antH = 12 + (i % 4) * 5;
          antennaList.push({ x: rf.x + rf.sx * 0.28, y: topY + antH * 0.5, z: rf.z - rf.sz * 0.25, sx: 0.24, sy: antH, sz: 0.24 });
          beaconList.push({ x: rf.x + rf.sx * 0.28, y: topY + antH + 0.4, z: rf.z - rf.sz * 0.25, sx: 0.65, sy: 0.65, sz: 0.65 });
        } else if (rf.sx > 12.5 && rf.sz > 12.5 && topY > 36 && i % 3 === 1) {
          heliList.push({ x: rf.x, y: topY + 0.14, z: rf.z, sx: Math.min(rf.sx, rf.sz) * 0.42, sy: 0.25, sz: Math.min(rf.sx, rf.sz) * 0.42 });
        }
      }

      const hvacMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.35 });
      const heliMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.2 });
      buildInstanced(unitBoxGeo, hvacMat, hvacList, false, true);
      buildInstanced(unitCylGeo, spireMetalMat, antennaList, false, false);
      buildInstanced(unitBoxGeo, neonMaterials[1], beaconList, false, false);
      buildInstanced(unitCylGeo, heliMat, heliList, false, true);

      // Soft baked contact AO pads under every skyscraper (1 draw call, zero depth-buffer noise)
      const aoCanvas = document.createElement("canvas");
      aoCanvas.width = 128;
      aoCanvas.height = 128;
      const aCtx = aoCanvas.getContext("2d");
      const aGrad = aCtx.createRadialGradient(64, 64, 24, 64, 64, 62);
      aGrad.addColorStop(0.0, "rgba(4, 8, 16, 0.72)");
      aGrad.addColorStop(0.68, "rgba(4, 8, 16, 0.45)");
      aGrad.addColorStop(1.0, "rgba(4, 8, 16, 0.0)");
      aCtx.fillStyle = aGrad;
      aCtx.fillRect(0, 0, 128, 128);
      const bldgAoTex = new THREE.CanvasTexture(aoCanvas);
      const bldgAoMat = new THREE.MeshBasicMaterial({
        map: bldgAoTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const bldgAoGeo = new THREE.PlaneGeometry(1, 1);
      bldgAoGeo.rotateX(-Math.PI / 2);

      if (minimapBuildings.length) {
        const aoInst = new THREE.InstancedMesh(bldgAoGeo, bldgAoMat, minimapBuildings.length);
        aoInst.frustumCulled = false;
        for (let i = 0; i < minimapBuildings.length; i++) {
          const b = minimapBuildings[i];
          dummy.position.set(b.x, 0.026, b.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(b.w + 7.5, 1, b.d + 7.5);
          dummy.updateMatrix();
          aoInst.setMatrixAt(i, dummy.matrix);
        }
        aoInst.instanceMatrix.needsUpdate = true;
        aoInst.updateMatrix();
        aoInst.matrixAutoUpdate = false;
        groundGroup.add(aoInst);
      }
    })();

    // Coastal Shoreline Riprap Boulders along island seawalls (breaks up flat seawall edges)
    (function buildShorelineRocks() {
      const rockList = [];
      ISLANDS.forEach((isl) => {
        const edges = [
          { axis: "x", fixed: isl.minZ - 3.2, from: isl.minX + 18, to: isl.maxX - 18 },
          { axis: "x", fixed: isl.maxZ + 3.2, from: isl.minX + 18, to: isl.maxX - 18 },
          { axis: "z", fixed: isl.minX - 3.2, from: isl.minZ + 18, to: isl.maxZ - 18 },
          { axis: "z", fixed: isl.maxX + 3.2, from: isl.minZ + 18, to: isl.maxZ - 18 },
        ];
        edges.forEach((e) => {
          for (let p = e.from; p <= e.to; p += 38) {
            const j = (hash21JS(p * 0.13, e.fixed * 0.17) - 0.5) * 16;
            const rx = e.axis === "x" ? p + j : e.fixed + (hash21JS(p, 1.3) - 0.5) * 1.4;
            const rz = e.axis === "z" ? p + j : e.fixed + (hash21JS(p, 2.7) - 0.5) * 1.4;
            if (isOnFlatRoad(rx, rz) || (customRoads && customRoads.isNearAnyCorridor(rx, rz, 14))) continue;
            if (Math.abs(rx) < 28 || Math.abs(rx - 1280) < 28 || Math.abs(rz) < 28 || Math.abs(rz - 720) < 24 || Math.abs(rz + 1140) < 24) continue;
            const sx = 2.6 + hash21JS(rx, rz) * 3.4;
            const sy = 1.1 + hash21JS(rz, rx) * 1.6;
            const sz = 2.4 + hash21JS(rx + 5, rz - 3) * 3.2;
            rockList.push({ x: rx, y: -1.12 + sy * 0.14, z: rz, sx: sx * 0.78, sy: sy * 0.45, sz: sz * 0.78, ry: hash21JS(rx * 2, rz) * Math.PI * 2 });
          }
        });
      });
      const shoreRockGeo = new THREE.DodecahedronGeometry(1, 0);
      const shoreRockMat = new THREE.MeshStandardMaterial({ color: 0x28323f, roughness: 0.98, metalness: 0.0, flatShading: true });
      buildInstanced(shoreRockGeo, shoreRockMat, rockList, false, true);
    })();

    const farMtnMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, flatShading: false });
    const farMtnGeo = new THREE.ConeGeometry(1, 1, 18, 7);
    const mPos = farMtnGeo.attributes.position;
    const mCols = new Float32Array(mPos.count * 3);
    const fmBot = new THREE.Color(0x2f434e);
    const fmMid = new THREE.Color(0x475569);
    const fmTop = new THREE.Color(0xcbd5e1);
    const fmTmp = new THREE.Color();
    for (let i = 0; i < mPos.count; i++) {
      const mx = mPos.getX(i);
      const my = mPos.getY(i);
      const mz = mPos.getZ(i);
      const ang = Math.atan2(mz, mx);
      const hNorm = my + 0.5;
      const ridge = 1.0 + 0.24 * Math.sin(ang * 3.0 + hNorm * 2.5) + 0.14 * Math.cos(ang * 5.0 - hNorm * 3.0);
      mPos.setXYZ(i, mx * ridge, my * (hNorm > 0.85 ? 0.92 : 1.0), mz * ridge);
      fmTmp.copy(fmBot).lerp(fmMid, smoothstep(0.15, 0.55, hNorm)).lerp(fmTop, smoothstep(0.72, 0.96, hNorm));
      mCols[i * 3] = fmTmp.r;
      mCols[i * 3 + 1] = fmTmp.g;
      mCols[i * 3 + 2] = fmTmp.b;
    }
    farMtnGeo.setAttribute("color", new THREE.BufferAttribute(mCols, 3));
    farMtnGeo.computeVertexNormals();

    const farMtnInst = new THREE.InstancedMesh(farMtnGeo, farMtnMat, 72);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      let rad = 11200 + (i % 4) * 480;
      const h = 185 + (i % 5) * 68;
      const w = 420 + (i % 3) * 140;
      let mx = 2600 + Math.cos(a) * rad;
      let mz = 600 + Math.sin(a) * rad;
      const minClear = w * 0.85 + 520;
      for (let guard = 0; guard < 10; guard++) {
        let overlaps = false;
        for (let k = 0; k < ISLANDS.length; k++) {
          const isl = ISLANDS[k];
          if (mx > isl.minX - minClear && mx < isl.maxX + minClear && mz > isl.minZ - minClear && mz < isl.maxZ + minClear) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) break;
        rad += 650;
        mx = 2600 + Math.cos(a) * rad;
        mz = 600 + Math.sin(a) * rad;
      }
      dummy.position.set(mx, h * 0.5 - 4, mz);
      dummy.rotation.set(0, a * 1.7, 0);
      dummy.scale.set(w, h, w * 0.82);
      dummy.updateMatrix();
      farMtnInst.setMatrixAt(i, dummy.matrix);
    }
    farMtnInst.instanceMatrix.needsUpdate = true;
    farMtnInst.updateMatrix();
    farMtnInst.matrixAutoUpdate = false;
    scene.add(farMtnInst);

    // =========================================================================
    // 12B. DRIVE-IN LANDMARKS (GOLDEN BAY TOLL PLAZA, CAR WASHES & SPIRAL GARAGE)
    // =========================================================================
    const tollArms = [];
    const tollLightMats = [];
    const carWashZones = [];
    const carWashRollers = [];
    const carWashMistGroups = [];
    const tireGarageZones = [];
    const busStopZones = [];

    // 1) Golden Bay Bridge Toll Plaza (x = 308, z = 0) with 4 Animated Barrier Arms
    (function buildGoldenBayTollPlaza() {
      const tx = 308;
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.3 });
      const boothGlass = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48, roughness: 0.1, metalness: 0.35 });
      const islandMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
      const stripeCanvas = document.createElement("canvas");
      stripeCanvas.width = 256;
      stripeCanvas.height = 32;
      const sctx = stripeCanvas.getContext("2d");
      for (let i = 0; i < 8; i++) {
        sctx.fillStyle = i % 2 === 0 ? "#ef4444" : "#f8fafc";
        sctx.fillRect(i * 32, 0, 32, 32);
      }
      const armMat = new THREE.MeshStandardMaterial({ map: configureSmoothTexture(new THREE.CanvasTexture(stripeCanvas)), roughness: 0.4 });

      // Illuminated Overhead Canopy + Neon Fascia
      const roof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.35, 26.2), canopyMat);
      roof.position.set(tx, 6.8, 0);
      roof.castShadow = true;
      scene.add(roof);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.35, 26.5), neonMaterials[0]);
      trim.position.set(tx, 7.55, 0);
      scene.add(trim);

      const signTex = createGantrySignTexture("GOLDEN BAY TOLL", "AUTO EXPRESS LANES", "▼");
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xd1fae5), emissiveIntensity: 0.8 });
      gantrySignMaterials.push(signMat);
      [-4.88, 4.88].forEach((ox) => {
        const board = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 3.3), signMat);
        board.position.set(tx + ox, 9.25, 0);
        board.rotation.y = ox < 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(board);
      });

      // 3 Toll Islands (Outer North, Center Median, Outer South) — wide clear dual-lane drive-throughs
      [-11.8, 0.0, 11.8].forEach((iz) => {
        const island = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.55, 1.35), islandMat);
        island.position.set(tx, 0.275, iz);
        scene.add(island);

        const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.05), canopyMat);
        col.position.set(tx, 3.2, iz);
        col.castShadow = true;
        scene.add(col);

        const booth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 1.15), boothGlass);
        booth.position.set(tx, 1.9, iz);
        scene.add(booth);

        addAABB(tx - 4.1, tx + 4.1, iz - 0.68, iz + 0.68, -1, 7.5, false);
      });

      // 4 Automated Toll Barrier Arms (pivoting outward from center & outer islands)
      const armConfigs = [
        { pivotZ: -0.72, dirZ: -1, laneZ: -3.2 },
        { pivotZ: -11.08, dirZ: 1, laneZ: -7.6 },
        { pivotZ: 0.72, dirZ: 1, laneZ: 3.2 },
        { pivotZ: 11.08, dirZ: -1, laneZ: 7.6 },
      ];

      armConfigs.forEach((ac) => {
        const pivot = new THREE.Group();
        pivot.position.set(tx, 1.15, ac.pivotZ);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 4.75), armMat);
        bar.position.set(0, 0, ac.dirZ * 2.38);
        pivot.add(bar);
        scene.add(pivot);

        const lMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 3.0 });
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.36, 0.9), lMat);
        lamp.position.set(tx, 6.08, ac.laneZ);
        scene.add(lamp);

        tollArms.push({ pivot, dirZ: ac.dirZ, laneZ: ac.laneZ, angle: 0, lightMat: lMat });
        tollLightMats.push(lMat);
      });
    })();

    // 2) Drive-Through Car Washes (Metro Bay & Palm Marina)
    const cwFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 });
    const cwGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0.25 });
    const cwBrushMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.82 });
    const cwMistMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.38, depthWrite: false });

    function buildDriveThruCarWash(cx, cz, name, connectZ) {
      // Concrete paved drive-through apron linking straight to the street
      const apronMinZ = Math.min(cz - 14, connectZ);
      const apronMaxZ = Math.max(cz + 14, connectZ);
      const apronLen = apronMaxZ - apronMinZ;
      const apronMidZ = (apronMinZ + apronMaxZ) * 0.5;
      const apron = new THREE.Mesh(
        new THREE.PlaneGeometry(14.5, apronLen),
        new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.65 })
      );
      apron.rotation.x = -Math.PI / 2;
      apron.position.set(cx, 0.032, apronMidZ);
      apron.receiveShadow = true;
      groundGroup.add(apron);

      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);

      // Outer structural walls + roof canopy
      const roof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.85, 19.6), cwFrameMat);
      roof.position.set(0, 5.15, 0);
      roof.castShadow = true;
      grp.add(roof);

      const neonTop = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.32, 19.9), neonMaterials[3]);
      neonTop.position.set(0, 5.65, 0);
      grp.add(neonTop);

      const signTex = createGantrySignTexture("VELOCITY WASH", "FREE EXPRESS DETAIL", "✦");
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xbae6fd), emissiveIntensity: 0.9 });
      gantrySignMaterials.push(signMat);
      [-9.85, 9.85].forEach((oz) => {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.6), signMat);
        sign.position.set(0, 6.95, oz);
        sign.rotation.y = oz < 0 ? Math.PI : 0;
        grp.add(sign);
      });

      [-5.35, 5.35].forEach((wx) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.9, 19.0), cwGlassMat);
        wall.position.set(wx, 2.45, 0);
        grp.add(wall);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 19.2), cwFrameMat);
        sill.position.set(wx, 0.42, 0);
        grp.add(sill);
        addAABB(cx + wx - 0.55, cx + wx + 0.55, cz - 9.6, cz + 9.6, -1, 5.6, false);
      });

      // Twin spinning vertical foam brushes + overhead roller
      [-2.75, 2.75].forEach((bx, idx) => {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.6, 12), cwBrushMat);
        roller.position.set(bx, 2.0, -1.5);
        grp.add(roller);
        carWashRollers.push({ mesh: roller, axis: "y", dir: idx === 0 ? 1 : -1 });
      });

      const topRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 6.8, 12), cwBrushMat);
      topRoller.rotation.z = Math.PI / 2;
      topRoller.position.set(0, 3.55, 2.6);
      grp.add(topRoller);
      carWashRollers.push({ mesh: topRoller, axis: "x", dir: 1 });

      // Overhead water-jet mist plumes (lit when car drives inside)
      const mistGrp = new THREE.Group();
      for (let m = 0; m < 6; m++) {
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.8, 8, 1, true), cwMistMat);
        jet.position.set(m % 2 === 0 ? -1.8 : 1.8, 2.4, -5.2 + Math.floor(m / 2) * 5.2);
        mistGrp.add(jet);
      }
      mistGrp.visible = false;
      grp.add(mistGrp);
      carWashMistGroups.push(mistGrp);

      scene.add(grp);
      carWashZones.push({
        name,
        x: cx,
        z: cz,
        halfW: 4.5,
        halfL: 9.4,
        apronMinX: cx - 7.25,
        apronMaxX: cx + 7.25,
        apronMinZ,
        apronMaxZ,
        mistGrp,
      });
    }

    buildDriveThruCarWash(85, -286, "METRO BAY CAR WASH", -246);
    buildDriveThruCarWash(1180, -326, "PALM MARINA CAR WASH", -286);

    // 2B) Drive-In World Tire & Pit Service Garages (4 Locations across Archipelago)
    const tgWallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.42 });
    const tgTrimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.3 });
    const tgRedCabinetMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36, metalness: 0.35 });
    const tgRubberMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.05 });

    function buildDriveInTireGarage(cx, cz, name, connectZ) {
      const apronMinZ = Math.min(cz - 14, connectZ);
      const apronMaxZ = Math.max(cz + 14, connectZ);
      const apronLen = apronMaxZ - apronMinZ;
      const apronMidZ = (apronMinZ + apronMaxZ) * 0.5;
      const apron = new THREE.Mesh(
        new THREE.PlaneGeometry(16.0, apronLen),
        new THREE.MeshStandardMaterial({ color: 0x333c4a, roughness: 0.68 })
      );
      apron.rotation.x = -Math.PI / 2;
      apron.position.set(cx, 0.034, apronMidZ);
      apron.receiveShadow = true;
      groundGroup.add(apron);

      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);

      // Steel pit-bay canopy + amber racing fascia stripe
      const roof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.9, 20.6), tgWallMat);
      roof.position.set(0, 5.4, 0);
      roof.castShadow = true;
      grp.add(roof);

      const fascia = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.38, 20.9), tgTrimMat);
      fascia.position.set(0, 5.95, 0);
      grp.add(fascia);

      // Double-sided glowing APEX TIRE GARAGE overhead gantry signs
      const signTex = createGantrySignTexture("APEX TIRE GARAGE", "DRIVE IN · CHANGE TIRES", "🔧");
      const signMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color(0xfde68a),
        emissiveIntensity: 0.95,
      });
      gantrySignMaterials.push(signMat);
      [-10.38, 10.38].forEach((oz) => {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.7), signMat);
        sign.position.set(0, 7.35, oz);
        sign.rotation.y = oz < 0 ? Math.PI : 0;
        grp.add(sign);
      });

      // Open-front & open-rear bay side walls with glass windows, tire stacks & red tool chests
      [-6.1, 6.1].forEach((wx) => {
        const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, 20.0), tgWallMat);
        lowerWall.position.set(wx, 1.1, 0);
        grp.add(lowerWall);
        const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 19.6), cwGlassMat);
        upperGlass.position.set(wx, 3.6, 0);
        grp.add(upperGlass);
        addAABB(cx + wx - 0.65, cx + wx + 0.65, cz - 10.1, cz + 10.1, -1, 5.8, false);

        // Interior stacked 3D spare tires & red mechanic tool chests
        const innerX = wx > 0 ? wx - 1.15 : wx + 1.15;
        [-6.2, -3.4, 3.4, 6.2].forEach((tz) => {
          for (let st = 0; st < 3; st++) {
            const tr = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 8, 14), tgRubberMat);
            tr.rotation.x = Math.PI / 2;
            tr.position.set(innerX, 0.20 + st * 0.34, tz);
            grp.add(tr);
          }
        });
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 2.6), tgRedCabinetMat);
        chest.position.set(innerX, 0.68, 0);
        grp.add(chest);
      });

      // Glowing floor pit-box target frame (pulses brightly when approaching / parked!)
      const padMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const padGrp = new THREE.Group();
      const padEdgeL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 9.6), padMat);
      padEdgeL.rotation.x = -Math.PI / 2; padEdgeL.position.set(-2.6, 0.055, 0);
      const padEdgeR = padEdgeL.clone(); padEdgeR.position.x = 2.6;
      const padEdgeF = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.32), padMat);
      padEdgeF.rotation.x = -Math.PI / 2; padEdgeF.position.set(0, 0.055, -4.8);
      const padEdgeB = padEdgeF.clone(); padEdgeB.position.z = 4.8;
      padGrp.add(padEdgeL, padEdgeR, padEdgeF, padEdgeB);
      grp.add(padGrp);

      scene.add(grp);
      tireGarageZones.push({
        name,
        x: cx,
        z: cz,
        halfW: 5.0,
        halfL: 9.8,
        apronMinX: cx - 8.0,
        apronMaxX: cx + 8.0,
        apronMinZ,
        apronMaxZ,
        padMat,
      });
    }

    buildDriveInTireGarage(-85, -286, "METRO BAY TIRE GARAGE", -246);
    buildDriveInTireGarage(240, 995, "APEXIA GP PIT GARAGE", 950);
    buildDriveInTireGarage(-740, 325, "KUROSHIO NEON TIRE GARAGE", 280);
    buildDriveInTireGarage(1380, -326, "PALM MARINA TIRE GARAGE", -280);
    buildDriveInTireGarage(8380, 2240, "HK CENTRAL HARBOUR TIRE GARAGE", 2280);
    buildDriveInTireGarage(7920, 580, "HK KOWLOON MONG KOK TIRE GARAGE", 620);

    // =========================================================================
    // 12D. 1:64 HONG KONG ICONIC 3D LANDMARKS & BILINGUAL INFRASTRUCTURE
    // =========================================================================
    let hkWheelRim = null;
    (() => {
      const hkGlassMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.16, emissive: 0x1e3a8a, emissiveIntensity: 0.35 });
      const hkSilverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.24 });
      const hkWhiteGlow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 2.8 });
      const hkRedBrick = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 });
      const hkBronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.35 });

      // 1) IFC Two Tower (Central Waterfront: 7620, 2110, 265m)
      const ifc = new THREE.Group();
      [[34, 170, 85], [27, 65, 202], [20, 32, 250]].forEach(([w, h, y]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), hkGlassMat);
        m.position.y = y;
        ifc.add(m);
      });
      // Iconic IFC vertical fins / crown ribs
      for (let f = -1; f <= 1; f += 2) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 24, 24), hkSilverMat);
        fin.position.set(f * 10.5, 266, 0);
        ifc.add(fin);
      }
      ifc.position.set(7620, 0, 2110);
      scene.add(ifc);
      addAABB(7602, 7638, 2092, 2128, -2, 278, true);

      // 2) Bank of China Tower (Central: 7890, 2120, iconic X-braced prism)
      const boc = new THREE.Group();
      [
        { x: -7, z: -7, h: 120 }, { x: 7, z: -7, h: 165 },
        { x: -7, z: 7, h: 205 },  { x: 7, z: 7, h: 245 },
      ].forEach((q) => {
        const qm = new THREE.Mesh(new THREE.BoxGeometry(15, q.h, 15), hkGlassMat);
        qm.position.set(q.x, q.h * 0.5, q.z);
        boc.add(qm);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.9, 15.6), hkWhiteGlow);
        edge.position.set(q.x, q.h, q.z);
        boc.add(edge);
      });
      // Twin spires atop BoC Tower
      [-3.5, 3.5].forEach((sx) => {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, 46, 6), hkSilverMat);
        sp.position.set(sx + 5, 268, 5);
        boc.add(sp);
      });
      boc.position.set(7890, 0, 2120);
      scene.add(boc);
      addAABB(7872, 7908, 2102, 2138, -2, 290, true);

      // 3) ICC Megatall Tower (West Kowloon: 7360, 1180, 290m)
      const icc = new THREE.Group();
      const iccBody = new THREE.Mesh(new THREE.BoxGeometry(38, 275, 38), hkGlassMat);
      iccBody.position.y = 137.5;
      icc.add(iccBody);
      const iccCrown = new THREE.Mesh(new THREE.BoxGeometry(39, 8, 39), neonMaterials[0]);
      iccCrown.position.y = 278;
      icc.add(iccCrown);
      icc.position.set(7360, 0, 1180);
      scene.add(icc);
      addAABB(7340, 7380, 1160, 1200, -2, 290, true);

      // 4) Tsim Sha Tsui Historic Clock Tower (7680, 1365)
      const clk = new THREE.Group();
      const clkShaft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 34, 7.2), hkRedBrick);
      clkShaft.position.y = 17;
      clk.add(clkShaft);
      const clkFace = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.2, 7.6), hkWhiteGlow);
      clkFace.position.y = 30;
      clk.add(clkFace);
      const clkSpire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 10, 4), hkSilverMat);
      clkSpire.position.y = 39;
      clkSpire.rotation.y = Math.PI / 4;
      clk.add(clkSpire);
      clk.position.set(7680, 0, 1365);
      scene.add(clk);
      addAABB(7675, 7685, 1360, 1370, -2, 45, true);

      // 5) Hong Kong Observation Wheel (Central Harbourfront: 7600, 1900)
      const wheelGrp = new THREE.Group();
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 32, 8), hkSilverMat);
      legL.position.set(-8, 15, 0); legL.rotation.z = -0.25; wheelGrp.add(legL);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 32, 8), hkSilverMat);
      legR.position.set(8, 15, 0); legR.rotation.z = 0.25; wheelGrp.add(legR);
      hkWheelRim = new THREE.Group();
      hkWheelRim.position.set(0, 30, 0);
      hkWheelRim.add(new THREE.Mesh(new THREE.TorusGeometry(22, 0.9, 8, 28), hkWhiteGlow));
      for (let sp = 0; sp < 12; sp++) {
        const a = (sp / 12) * Math.PI * 2;
        const pod = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.2), neonMaterials[sp % neonMaterials.length]);
        pod.position.set(Math.cos(a) * 22, Math.sin(a) * 22, 0);
        hkWheelRim.add(pod);
      }
      wheelGrp.add(hkWheelRim);
      wheelGrp.position.set(7600, 0, 1900);
      scene.add(wheelGrp);

      // 6) HK Convention & Exhibition Centre (HKCEC Wan Chai: 8200, 1915)
      const cec = new THREE.Group();
      const cecHall = new THREE.Mesh(new THREE.BoxGeometry(74, 18, 36), hkGlassMat);
      cecHall.position.y = 9;
      cec.add(cecHall);
      [-18, 0, 18].forEach((ox) => {
        const wing = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 38, 14, 1, true, -0.7, 1.4), hkSilverMat);
        wing.rotation.x = -Math.PI / 2;
        wing.position.set(ox, 2, 0);
        cec.add(wing);
      });
      cec.position.set(8200, 0, 1915);
      scene.add(cec);
      addAABB(8162, 8238, 1896, 1934, -2, 26, true);

      // 7) Victoria Peak Mountain & The Peak Tower (7680, 2940)
      const vPeak = createSculptedMountainMesh(118, 115, 7680, 2940, false);
      vPeak.position.set(7680, -2, 2940);
      scene.add(vPeak);
      const peakTower = new THREE.Group();
      const ptBase = new THREE.Mesh(new THREE.BoxGeometry(26, 24, 16), hkGlassMat);
      ptBase.position.y = 12; peakTower.add(ptBase);
      const ptBowl = new THREE.Mesh(new THREE.BoxGeometry(38, 7.5, 18), hkSilverMat);
      ptBowl.position.y = 26; peakTower.add(ptBowl);
      peakTower.position.set(7680, 92, 2940);
      scene.add(peakTower);

      // 8) Lantau Ngong Ping Peak & Tian Tan Giant Bronze Buddha (6040, 2050 — clear of all Lantau roads)
      const lanPeak = createSculptedMountainMesh(112, 95, 6040, 2050, false);
      lanPeak.position.set(6040, -2, 2050);
      scene.add(lanPeak);
      const buddha = new THREE.Group();
      const lotus = new THREE.Mesh(new THREE.CylinderGeometry(12, 15, 5, 12), hkSilverMat);
      lotus.position.y = 2.5; buddha.add(lotus);
      const torso = new THREE.Mesh(new THREE.ConeGeometry(10, 18, 10), hkBronzeMat);
      torso.position.y = 14; buddha.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), hkBronzeMat);
      head.position.y = 24; buddha.add(head);
      buddha.position.set(6040, 84, 2050);
      scene.add(buddha);

      // 9) Tai Mo Shan (HK Highest Peak + Weather Radar Dome: 7460, -1620)
      const tms = createSculptedMountainMesh(145, 168, 7460, -1620, false);
      tms.position.set(7460, -2, -1620);
      scene.add(tms);
      const radarPed = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 11.5, 24, 12), hkSilverMat);
      radarPed.position.set(7460, 148, -1620);
      scene.add(radarPed);
      const radarDome = new THREE.Mesh(new THREE.SphereGeometry(8.2, 14, 12), hkWhiteGlow);
      radarDome.position.set(7460, 161, -1620);
      scene.add(radarDome);

      // 10) Sha Tin Racecourse Oval & Grandstand (8360, -1100)
      const rcTrack = new THREE.Mesh(new THREE.RingGeometry(48, 66, 32), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9, side: THREE.DoubleSide }));
      rcTrack.rotation.x = -Math.PI / 2;
      rcTrack.position.set(8360, 0.08, -1100);
      scene.add(rcTrack);
      const rcStand = new THREE.Mesh(new THREE.BoxGeometry(18, 22, 86), hkSilverMat);
      rcStand.position.set(8276, 11, -1100);
      scene.add(rcStand);

      // 11) Chek Lap Kok HKG Airport Terminal & ATC Tower (5760, 520)
      const hkgTerm = new THREE.Mesh(new THREE.BoxGeometry(240, 16, 44), hkGlassMat);
      hkgTerm.position.set(5760, 8, 520);
      scene.add(hkgTerm);
      const hkgAtc = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 56, 10), hkSilverMat);
      hkgAtc.position.set(5910, 28, 520);
      scene.add(hkgAtc);

      // 12) Repulse Bay Golden Beach Strip (8040, 3360)
      const repBeach = new THREE.Mesh(new THREE.PlaneGeometry(860, 72), new THREE.MeshStandardMaterial({ color: 0xd9be82, roughness: 0.96 }));
      repBeach.rotation.x = -Math.PI / 2;
      repBeach.position.set(8040, 0.03, 3360);
      groundGroup.add(repBeach);

      // 13A) Raised Concrete Sidewalks & Iconic White Hong Kong Roadside Pedestrian Railings (香港白色欄杆) along Nathan Rd!
      const hkTheta = Math.atan2(153, 1205);
      const hkCos = Math.cos(hkTheta);
      const hkSin = Math.sin(hkTheta);
      const hkNx = (z) => 7675 + ((z - 140) / 1205) * 153;
      // In Section 12D step 13A (Nathan Rd sidewalks & white pedestrian railings)
      const hkGaps = [180, 365, 465, 645, 778, 1120, 1140, 1320];
      const hkSwMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 });
      const hkRailMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.25 });
      const hkSwBoxes = [];
      const hkRailBoxes = [];
      const hkPostBoxes = [];
      for (let z = 205; z <= 1295; z += 18) {
        let inGap = false;
        for (let g = 0; g < hkGaps.length; g++) {
          if (Math.abs(z - hkGaps[g]) < 16) { inGap = true; break; }
        }
        if (inGap) continue;
        [-1, 1].forEach((side) => {
          const sx = hkNx(z) + side * 13.7 * hkCos;
          const sz = z - side * 13.7 * hkSin;
          hkSwBoxes.push([sx, 0.11, sz, 4.6, 0.22, 18.1]);
          const rx = hkNx(z) + side * 11.75 * hkCos;
          const rz = z - side * 11.75 * hkSin;
          hkRailBoxes.push([rx, 0.98, rz, 0.09, 0.09, 17.6]);
          hkRailBoxes.push([rx, 0.56, rz, 0.07, 0.07, 17.6]);
          for (let po = -6; po <= 6; po += 6) {
            hkPostBoxes.push([rx + po * hkSin, 0.62, rz + po * hkCos, 0.10, 0.86, 0.10]);
          }
        });
      }
      const flushHKInst = (list, mat) => {
        if (!list.length) return;
        const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
        inst.frustumCulled = false;
        list.forEach(([x, y, z, sx, sy, sz], i) => {
          dummy.position.set(x, y, z);
          dummy.rotation.set(0, hkTheta, 0);
          dummy.scale.set(sx, sy, sz);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        scene.add(inst);
      };
      flushHKInst(hkSwBoxes, hkSwMat);
      flushHKInst(hkRailBoxes, hkRailMat);
      flushHKInst(hkPostBoxes, hkRailMat);

      // 13B) Iconic Wall-Anchored Overhanging HK Bilingual Neon Signboards (霓虹招牌) along Nathan Rd & Mong Kok!
      const signDefs = [
        { txt: "多正牆紙", sub: "WALLPAPER", bg: "#facc15", fg: "#1e3a8a", border: "#dc2626", w: 7.4, h: 2.2 },
        { txt: "PLC LIGHTING", sub: "燈飾專門店", bg: "#f8fafc", fg: "#b91c1c", border: "#1d4ed8", w: 6.4, h: 2.1 },
        { txt: "香港大押", sub: "PAWN SHOP", bg: "#dc2626", fg: "#fef08a", border: "#fde047", w: 5.2, h: 2.4 },
        { txt: "海皇海鮮酒家", sub: "SEAFOOD", bg: "#047857", fg: "#fef08a", border: "#34d399", w: 6.8, h: 2.1 },
        { txt: "華星冰室", sub: "HK CAFE", bg: "#1d4ed8", fg: "#ffffff", border: "#38bdf8", w: 5.6, h: 2.0 },
        { txt: "永安藥房", sub: "DISPENSARY", bg: "#fef08a", fg: "#b91c1c", border: "#dc2626", w: 5.8, h: 2.1 },
        { txt: "東昇商場", sub: "PLAZA", bg: "#7e22ce", fg: "#fde047", border: "#e879f9", w: 5.4, h: 2.2 },
        { txt: "金龍大酒樓", sub: "DIM SUM", bg: "#991b1b", fg: "#fbbf24", border: "#f59e0b", w: 6.8, h: 2.3 },
        { txt: "英記茶莊", sub: "TEA HOUSE", bg: "#14532d", fg: "#fde047", border: "#4ade80", w: 5.2, h: 2.0 },
        { txt: "周大福珠寶", sub: "JEWELLERY", bg: "#b91c1c", fg: "#ffffff", border: "#facc15", w: 6.4, h: 2.0 },
      ];
      const signMats = signDefs.map((sd) => {
        const sc = document.createElement("canvas");
        sc.width = 256; sc.height = 96;
        const g = sc.getContext("2d");
        g.fillStyle = sd.bg; g.fillRect(0, 0, 256, 96);
        g.strokeStyle = sd.border; g.lineWidth = 7; g.strokeRect(5, 5, 246, 86);
        g.fillStyle = sd.fg; g.font = "bold 34px Segoe UI, sans-serif"; g.textAlign = "center";
        g.fillText(sd.txt, 128, 48);
        g.font = "bold 18px Segoe UI, sans-serif";
        g.fillText(sd.sub, 128, 78);
        const tex = new THREE.CanvasTexture(sc);
        tex.needsUpdate = true;
        return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.35 });
      });
      const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
      const sharedUnitBox = new THREE.BoxGeometry(1, 1, 1);
      // In Section 12D step 13B (Overhanging HK neon signboards)
      const signCrossBlock = [180, 365, 465, 645, 1120, 1140, 1320];
      for (let i = 0; i < 38; i++) {
        const sz = 235 + i * 27.5;
        let skipSign = false;
        for (let g = 0; g < signCrossBlock.length; g++) {
          if (Math.abs(sz - signCrossBlock[g]) < 24) { skipSign = true; break; }
        }
        if (skipSign) continue;
        const sd = signDefs[i % signDefs.length];
        const side = i % 2 === 0 ? -1 : 1;
        const sy = 6.4 + (i % 4) * 2.7;
        const sg = new THREE.Group();
        // Anchor steel mounting brackets DIRECTLY into Tong Lau wall at ±16.2m and project over sidewalk & outer lane!
        const wallAnchor = 16.2;
        const reach = sd.w + 1.4;
        const board = new THREE.Mesh(sharedUnitBox, signMats[i % signDefs.length]);
        board.scale.set(sd.w, sd.h, 0.36);
        board.position.set(side * -(sd.w * 0.5 + 1.1), 0, 0);
        sg.add(board);
        const topArm = new THREE.Mesh(sharedUnitBox, trussMat);
        topArm.scale.set(reach, 0.14, 0.14);
        topArm.position.set(side * -(reach * 0.5 - 0.6), sd.h * 0.48, 0);
        sg.add(topArm);
        const botArm = new THREE.Mesh(sharedUnitBox, trussMat);
        botArm.scale.set(reach * 0.9, 0.12, 0.12);
        botArm.position.set(side * -(reach * 0.45 - 0.6), -sd.h * 0.48, 0);
        sg.add(botArm);
        sg.rotation.y = hkTheta;
        sg.position.set(hkNx(sz) + side * wallAnchor * hkCos, sy, sz - side * wallAnchor * hkSin);
        scene.add(sg);
      }

      // 14) Authentic HK Yellow-Striped Zebra Crossings (黃色斑馬線) + White Stop Lines + HK Black/White Traffic Signals!
      const yellowCrossMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.68, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
      const whiteStopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
      const poleBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
      const sigRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2 });
      const sigGreenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.2 });
      const hkCrossZ = [340, 485, 622, 668, 778, 940, 1095, 1265];
      const yStripeList = [];
      const wStopList = [];
      hkCrossZ.forEach((cz, cIdx) => {
        const cx = hkNx(cz);
        for (let s = -4; s <= 4; s++) {
          const sx = cx + s * 2.15 * hkCos;
          const sz = cz - s * 2.15 * hkSin;
          yStripeList.push([sx, 0.106, sz, 1.05, 0.03, 5.0]);
        }
        // White stop bars on both approaches
        [-4.2, 4.2].forEach((off) => {
          wStopList.push([cx + off * hkSin, 0.104, cz + off * hkCos, 20.4, 0.024, 0.55]);
        });
        // Iconic HK black-and-white striped traffic signal posts at both curbs
        [-1, 1].forEach((side) => {
          const px = cx + side * 11.9 * hkCos;
          const pz = cz - side * 11.9 * hkSin;
          const pg = new THREE.Group();
          const pole = new THREE.Mesh(sharedUnitBox, poleBlackMat);
          pole.scale.set(0.24, 4.6, 0.24); pole.position.y = 2.3; pg.add(pole);
          const band = new THREE.Mesh(sharedUnitBox, hkRailMat);
          band.scale.set(0.27, 1.4, 0.27); band.position.y = 1.6; pg.add(band);
          const head = new THREE.Mesh(sharedUnitBox, poleBlackMat);
          head.scale.set(0.46, 1.25, 0.42); head.position.set(side * -0.25, 4.2, 0); pg.add(head);
          const lamp = new THREE.Mesh(sharedUnitBox, cIdx % 2 === 0 ? sigGreenMat : sigRedMat);
          lamp.scale.set(0.26, 0.26, 0.46); lamp.position.set(side * -0.25, cIdx % 2 === 0 ? 3.85 : 4.5, 0); pg.add(lamp);
          pg.rotation.y = hkTheta;
          pg.position.set(px, 0, pz);
          scene.add(pg);
        });
      });
      flushHKInst(yStripeList, yellowCrossMat);
      flushHKInst(wStopList, whiteStopMat);

      // 15) 7 Iconic Red-and-White Hong Kong MTR Station Entrances (Ⓜ 港鐵站出口)
      const mtrRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.35 });
      const mtrPlinthMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.9 });
      const mtrSites = [
        { x: 7672, z: 332, label: "Ⓜ 太子 Prince Edward" },
        { x: 7708, z: 604, label: "Ⓜ 旺角 Mong Kok" },
        { x: 7754, z: 985, label: "Ⓜ 油麻地 Yau Ma Tei" },
        { x: 7794, z: 1282, label: "Ⓜ 尖沙咀 TST" },
        { x: 7740, z: 2256, label: "Ⓜ 中環 Central" },
        { x: 8068, z: 2256, label: "Ⓜ 銅鑼灣 Causeway Bay" },
        { x: 8244, z: -1334, label: "Ⓜ 沙田 Sha Tin" },
      ];
      mtrSites.forEach((ms) => {
        const mg = new THREE.Group();
        const slab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 5.0), mtrPlinthMat);
        slab.position.y = 0.14; mg.add(slab);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 4.6), mtrRedMat);
        roof.position.y = 3.4; mg.add(roof);
        const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 4.0), hkGlassMat);
        body.position.y = 1.6; mg.add(body);
        const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.32, 16), mtrRedMat);
        totem.rotation.x = Math.PI / 2;
        totem.position.set(0, 4.4, 2.2);
        mg.add(totem);
        mg.position.set(ms.x, 0, ms.z);
        scene.add(mg);
      });
    })();

    // =========================================================================
    // 12C. REAL-WORLD INFRASTRUCTURE, EVERYDAY STREET ITEMS & SPEED TRAPS
    // =========================================================================
    const speedTraps = [];
    const serviceHubs = [
      { x: -335, z: -120, r: 24, name: "METRO BAY EV & FUEL HUB" },
      { x: 2650, z: -680, r: 24, name: "REDROCK DESERT FUEL & EV HUB" },
      { x: 3140, z: 2240, r: 24, name: "EMERALD COAST EV & FUEL HUB" },
      { x: -2320, z: 2220, r: 24, name: "OBSIDIAN AUTOBAHN FUEL HUB" },
    ];
    let lighthouseHead = null;

    (() => {
      const infraSteelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.34 });
      const signWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x1e293b, emissiveIntensity: 0.35, roughness: 0.45 });
      const glassOverpassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, roughness: 0.15, metalness: 0.45 });

      function makeHighwaySignTex(line1, line2, bgHex = "#065f46") {
        const c = document.createElement("canvas");
        c.width = 512; c.height = 160;
        const g = c.getContext("2d");
        g.fillStyle = bgHex; g.fillRect(0, 0, 512, 160);
        g.strokeStyle = "#f8fafc"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 144);
        g.fillStyle = "#ffffff"; g.font = "bold 44px Segoe UI, sans-serif"; g.textAlign = "center";
        g.fillText(line1, 256, 68);
        g.fillStyle = "#fde047"; g.font = "bold 30px Segoe UI, sans-serif";
        g.fillText(line2, 256, 122);
        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
      }

      const gantries = [
        { x: 0, z: 340, ry: 0, span: 28, h: 8.6, l1: "APEXIA GP  ↓", l2: "SKYWAY · AIRPORT 2KM", bg: "#065f46" },
        { x: 255, z: 0, ry: Math.PI / 2, span: 28, h: 8.8, l1: "GOLDEN BAY BRIDGE →", l2: "PALM MARINA · REDROCK", bg: "#065f46" },
        { x: 0, z: -288, ry: 0, span: 26, h: 8.6, l1: "ALPINE TUNNEL  ↑", l2: "PINECREST · GLACIER PASS", bg: "#065f46" },
        { x: -310, z: 720, ry: Math.PI / 2, span: 26, h: 8.6, l1: "KUROSHIO NEON ←", l2: "WESTPORT HARBOR", bg: "#1e3a8a" },
        { x: -1990, z: 2460, ry: Math.PI / 2, span: 30, h: 9.0, l1: "OBSIDIAN AUTOBAHN", l2: "NO SPEED LIMIT · SPACEPORT", bg: "#7f1d1d" },
        { x: 2290, z: 0, ry: Math.PI / 2, span: 26, h: 8.6, l1: "REDROCK DESERT →", l2: "DIRT STAGE · SOLAR FARM", bg: "#065f46" },
        { x: 5120, z: 1860, ry: Math.PI / 2, span: 28, h: 8.8, l1: "香港 LANTAU · HKG ✈", l2: "TSING MA · KOWLOON →", bg: "#065f46" },
        { x: 6440, z: 1120, ry: Math.PI / 2, span: 28, h: 8.8, l1: "青馬大橋 TSING MA BRIDGE", l2: "九龍 KOWLOON · 機場 AIRPORT", bg: "#065f46" },
        { x: 7815, z: 1240, ry: 0, span: 26, h: 8.6, l1: "尖沙咀 TSIM SHA TSUI", l2: "彌敦道 NATHAN RD · 旺角", bg: "#1e3a8a" },
        { x: 7880, z: 1960, ry: Math.PI / 2, span: 28, h: 8.8, l1: "中環 CENTRAL · 灣仔", l2: "ISLAND EASTERN CORRIDOR", bg: "#065f46" },
      ];
      gantries.forEach((gt) => {
        const grp = new THREE.Group();
        const half = gt.span * 0.5;
        [-half, half].forEach((sx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, gt.h, 8), infraSteelMat);
          post.position.set(sx, gt.h * 0.5, 0);
          grp.add(post);
        });
        const truss = new THREE.Mesh(new THREE.BoxGeometry(gt.span + 1.0, 0.65, 0.75), infraSteelMat);
        truss.position.set(0, gt.h - 0.3, 0);
        grp.add(truss);
        const boardMat = new THREE.MeshStandardMaterial({
          map: makeHighwaySignTex(gt.l1, gt.l2, gt.bg),
          roughness: 0.42,
          emissive: 0x0f172a,
          emissiveIntensity: 0.35,
        });
        const board = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.5, 0.28), boardMat);
        board.position.set(0, gt.h - 0.5, 0);
        grp.add(board);
        grp.position.set(gt.x, 0, gt.z);
        grp.rotation.y = gt.ry;
        scene.add(grp);
      });

      [
        { x: 0, z: 62, span: 30 },
        { x: 0, z: 835, span: 30 },
      ].forEach((ov) => {
        const grp = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(ov.span, 0.65, 4.2), infraSteelMat);
        deck.position.set(0, 6.4, 0);
        grp.add(deck);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(ov.span, 0.25, 4.5), infraSteelMat);
        roof.position.set(0, 9.6, 0);
        grp.add(roof);
        [-2.0, 2.0].forEach((gz) => {
          const glass = new THREE.Mesh(new THREE.BoxGeometry(ov.span - 1, 2.6, 0.14), glassOverpassMat);
          glass.position.set(0, 8.0, gz);
          grp.add(glass);
        });
        [-ov.span * 0.5, ov.span * 0.5].forEach((sx) => {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 9.8, 4.4), infraSteelMat);
          tower.position.set(sx, 4.9, 0);
          grp.add(tower);
        });
        grp.position.set(ov.x, 0, ov.z);
        scene.add(grp);
      });

      const contCols = [0xdc2626, 0x2563eb, 0x059669, 0xd97706, 0x0891b2];
      contCols.forEach((col, ci) => {
        const cMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72, metalness: 0.18 });
        for (let row = 0; row < 2; row++) {
          const box = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.9, 2.6), cMat);
          box.position.set(-2240 + ci * 14, 1.45 + row * 2.95, 110 + (ci % 2) * 8);
          scene.add(box);
          if (row === 0) {
            addAABB(box.position.x - 6.2, box.position.x + 6.2, box.position.z - 1.4, box.position.z + 1.4, 0, 6.2, true);
          }
        }
      });
      const craneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.45 });
      [-2280, -2195].forEach((cx) => {
        const cg = new THREE.Group();
        [-6, 6].forEach((lx) => {
          [-8, 8].forEach((lz) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 34, 1.4), craneMat);
            leg.position.set(lx, 17, lz);
            cg.add(leg);
          });
        });
        const boom = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.4, 52), craneMat);
        boom.position.set(0, 34.5, -8);
        cg.add(boom);
        cg.position.set(cx, 0, 150);
        scene.add(cg);
      });

      const lhGrp = new THREE.Group();
      const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.8, 4.0, 14), infraSteelMat);
      lhBase.position.y = 2.0;
      lhGrp.add(lhBase);
      const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
      for (let s = 0; s < 5; s++) {
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(4.2 - s * 0.42, 4.6 - s * 0.42, 6.2, 16),
          s % 2 === 0 ? signWhiteMat : redStripeMat
        );
        seg.position.y = 7.0 + s * 6.2;
        lhGrp.add(seg);
      }
      lighthouseHead = new THREE.Group();
      lighthouseHead.position.y = 37.5;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 12), glassOverpassMat);
      lighthouseHead.add(lantern);
      const beaconMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 3.6 });
      const beaconCore = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.2), beaconMat);
      lighthouseHead.add(beaconCore);
      lhGrp.add(lighthouseHead);
      const lhCap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.6, 12), redStripeMat);
      lhCap.position.y = 40.2;
      lhGrp.add(lhCap);
      lhGrp.position.set(4380, 0, 3960);
      scene.add(lhGrp);
      addCircleCollider(4380, 3960, 7.6, -2, 42, true);

      const kioskMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
      const awningMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
      [
        { x: 2410, z: 1650 },
      ].forEach((rs) => {
        const rg = new THREE.Group();
        const pad = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, 16), infraSteelMat);
        pad.position.y = 0.08;
        rg.add(pad);
        const booth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.4, 4.2), kioskMat);
        booth.position.set(0, 1.8, -3.5);
        rg.add(booth);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 2.4), awningMat);
        awning.position.set(0, 3.2, -0.8);
        rg.add(awning);
        [-6.5, 6.5].forEach((tx) => {
          const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 1.4), woodMat);
          tbl.position.set(tx, 0.52, 2.5);
          rg.add(tbl);
        });
        rg.position.set(rs.x, 0, rs.z);
        scene.add(rg);
      });

      const radarBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
      const radarLocations = [
        { x: 18, z: 165, name: "METRO BAY AVE RADAR" },
        { x: 290, z: 14, name: "GOLDEN BAY BRIDGE RADAR" },
        { x: 18, z: -315, name: "ALPINE TUNNEL RADAR" },
        { x: 18, z: 860, name: "APEXIA BOULEVARD RADAR" },
        { x: -640, z: 74, name: "KUROSHIO SKYWAY RADAR" },
        { x: -2010, z: 2444, name: "OBSIDIAN AUTOBAHN SPEED TRAP" },
        { x: 2460, z: -220, name: "REDROCK HIGHWAY RADAR" },
        { x: 2880, z: 2444, name: "EMERALD COAST RADAR" },
        { x: 6420, z: 1134, name: "TSING MA BRIDGE RADAR" },
        { x: 8060, z: 1974, name: "ISLAND EASTERN CORRIDOR RADAR" },
      ];
      radarLocations.forEach((rl, idx) => {
        const rGrp = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.2, 8), infraSteelMat);
        pole.position.y = 2.6;
        rGrp.add(pole);
        const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 1.15), radarBodyMat);
        camBox.position.set(0, 5.0, 0);
        rGrp.add(camBox);
        const strobeMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.6,
        });
        const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), strobeMat);
        strobe.position.set(0, 5.0, 0.62);
        rGrp.add(strobe);
        rGrp.position.set(rl.x, 0, rl.z);
        scene.add(rGrp);
        speedTraps.push({
          id: `trap_${idx}`,
          name: rl.name,
          x: rl.x,
          z: rl.z,
          strobeMat,
          flashTimer: 0,
          cooldown: 0,
        });
      });

      const hydrants = [];
      const mailboxes = [];
      const cones = [];
      const delineators = [];
      const meters = [];
      const roofACs = [];

      for (let i = 0; i < sidewalkRects.length; i += 2) {
        const sr = sidewalkRects[i];
        const w = sr.maxX - sr.minX;
        const d = sr.maxZ - sr.minZ;
        if (w < 14 || d < 14) continue;
        hydrants.push({ x: sr.minX + 2.2, z: sr.minZ + 2.2 });
        mailboxes.push({ x: sr.maxX - 2.4, z: sr.minZ + 2.4 });
        meters.push({ x: (sr.minX + sr.maxX) * 0.5, z: sr.minZ + 1.6 });
        if (i % 6 === 0) cones.push({ x: sr.minX + 4.5, z: sr.maxZ - 2.0 });
      }
      for (let bx = 340; bx <= 920; bx += 45) {
        delineators.push({ x: bx, z: -13.5, y: evalBridge(bx).h });
        delineators.push({ x: bx, z: 13.5, y: evalBridge(bx).h });
      }
      for (let i = 0; i < minimapBuildings.length; i += 3) {
        const b = minimapBuildings[i];
        const _bh = b.h || b.maxY;
        if (_bh && _bh > 10) roofACs.push({ x: b.minX + b.w * 0.35, y: _bh, z: b.minZ + b.d * 0.35 });
      }

      if (hydrants.length) {
        const hInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }), hydrants.length);
        hydrants.forEach((p, i) => { dummy.position.set(p.x, 0.45, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); hInst.setMatrixAt(i, dummy.matrix); });
        hInst.instanceMatrix.needsUpdate = true; streetPropsGroup.add(hInst);
      }
      if (mailboxes.length) {
        const mInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 1.05, 0.5), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }), mailboxes.length);
        mailboxes.forEach((p, i) => { dummy.position.set(p.x, 0.55, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mInst.setMatrixAt(i, dummy.matrix); });
        mInst.instanceMatrix.needsUpdate = true; streetPropsGroup.add(mInst);
      }
      if (meters.length) {
        const pInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }), meters.length);
        meters.forEach((p, i) => { dummy.position.set(p.x, 0.65, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); pInst.setMatrixAt(i, dummy.matrix); });
        pInst.instanceMatrix.needsUpdate = true; streetPropsGroup.add(pInst);
      }
      if (cones.length) {
        const cInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.26, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.2 }), cones.length);
        cones.forEach((p, i) => { dummy.position.set(p.x, 0.38, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); cInst.setMatrixAt(i, dummy.matrix); });
        cInst.instanceMatrix.needsUpdate = true; streetPropsGroup.add(cInst);
      }
      if (delineators.length) {
        const dInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.55 }), delineators.length);
        delineators.forEach((p, i) => { dummy.position.set(p.x, p.y + 0.5, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); dInst.setMatrixAt(i, dummy.matrix); });
        dInst.instanceMatrix.needsUpdate = true; streetPropsGroup.add(dInst);
      }
      if (roofACs.length) {
        const acInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.3, 2.2), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 }), roofACs.length);
        roofACs.forEach((p, i) => { dummy.position.set(p.x, p.y + 0.65, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); acInst.setMatrixAt(i, dummy.matrix); });
        acInst.instanceMatrix.needsUpdate = true; streetPropsGroup.add(acInst);
      }
    })();

    // 3) Metro Waterfront Multi-Story Spiral Parking Garage + Skyline Rooftop Lookout
    const SPIRAL_GARAGE = {
      sx: -205,
      sz: -292,
      rCenter: 15.5,
      halfW: 5.0,
      turns: 1.75,
      topY: 14.4,
      deckMinX: -184,
      deckMaxX: -116,
      deckMinZ: -318,
      deckMaxZ: -266,
    };

    (function buildSpiralParkingGarage() {
      const G = SPIRAL_GARAGE;
      const totalAngle = G.turns * Math.PI * 2;
      const segs = 76;
      const spiralSamples = [];

      for (let i = 0; i <= segs; i++) {
        const frac = i / segs;
        const t = frac * totalAngle;
        const x = G.sx + Math.cos(t) * G.rCenter;
        const z = G.sz - Math.sin(t) * G.rCenter;
        const y = frac * G.topY;
        const tx = -Math.sin(t);
        const tz = -Math.cos(t);
        const dhds = G.topY / (totalAngle * G.rCenter);
        const nLen = Math.hypot(dhds, 1);
        spiralSamples.push({
          x, y, z,
          rx: Math.cos(t),
          rz: -Math.sin(t),
          nx: (-dhds * tx) / nLen,
          ny: 1 / nLen,
          nz: (-dhds * tz) / nLen,
        });
      }

      // Helical ramp surface ribbon
      roadGroup.add(buildElevatedRibbon(spiralSamples, G.halfW, roadMatRamp));

      // Ground entry apron from z = -248 straight into spiral start (x = -189.5, z = -292)
      const entryApron = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 46), roadMatInter);
      entryApron.rotation.x = -Math.PI / 2;
      entryApron.position.set(G.sx + G.rCenter, 0.045, -270);
      roadGroup.add(entryApron);

      // Ground parking plaza underneath the deck
      const groundLot = new THREE.Mesh(new THREE.PlaneGeometry(68, 52), roadMatInter);
      groundLot.rotation.x = -Math.PI / 2;
      groundLot.position.set((G.deckMinX + G.deckMaxX) * 0.5, 0.038, (G.deckMinZ + G.deckMaxZ) * 0.5);
      roadGroup.add(groundLot);

      // Spiral deck underside, guardrails & central concrete core column
      const spGirder = [];
      const spWall = [];
      const spRail = [];

      for (let i = 0; i < segs; i++) {
        const a = spiralSamples[i];
        const b = spiralSamples[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const hLen = Math.hypot(dx, dz) || 0.01;
        const len3D = Math.hypot(dx, dy, dz);
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, hLen);

        if (my > 0.6) {
          pushOriented(spGirder, mx, my - 0.65, mz, G.halfW * 2 + 0.6, 1.15, len3D + 0.35, pitch, yaw, 0);
        }

        // Inner and outer spiral parapet walls (skip outer wall at entry & top exit)
        [-1, 1].forEach((side) => {
          if (side === 1 && (i < 2 || i >= segs - 2)) return;
          const off = G.halfW + 0.42;
          const axW = a.x + a.rx * side * off;
          const azW = a.z + a.rz * side * off;
          const bxW = b.x + b.rx * side * off;
          const bzW = b.z + b.rz * side * off;
          const wDx = bxW - axW;
          const wDz = bzW - azW;
          const wH = Math.hypot(wDx, wDz) || 0.01;
          const wLen = Math.hypot(wDx, dy, wDz);
          const wYaw = Math.atan2(wDx, wDz);
          const wPitch = -Math.atan2(dy, wH);
          const wx = (axW + bxW) * 0.5;
          const wz = (azW + bzW) * 0.5;

          pushOriented(spWall, wx, my + 0.52, wz, 0.65, 1.04, wLen + 0.2, wPitch, wYaw, 0);
          pushOriented(spRail, wx, my + 1.2, wz, 0.18, 0.18, wLen + 0.2, wPitch, wYaw, 0);
          addOBB(wx, wz, 0.42, wLen * 0.5 + 0.1, wYaw, my - 1.0, my + 2.6);
        });
      }

      flushOrientedInst(structBoxGeo, bridgeDeckUndersideMat, spGirder, bridgeUndersideGroup, false);
      flushOrientedInst(structBoxGeo, jerseyBarrierMat, spWall, scene, false);
      flushOrientedInst(structBoxGeo, steelRailMat, spRail, scene, false);

      // Central spiral concrete core tower with rooftop beacon
      const coreMesh = new THREE.Mesh(new THREE.CylinderGeometry(9.7, 9.7, G.topY + 3.2, 22), pierMat);
      coreMesh.position.set(G.sx, (G.topY + 3.2) * 0.5, G.sz);
      coreMesh.castShadow = true;
      coreMesh.receiveShadow = true;
      scene.add(coreMesh);
      const coreRing = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.32, 8, 28), neonMaterials[0]);
      coreRing.rotation.x = Math.PI / 2;
      coreRing.position.set(G.sx, G.topY + 2.8, G.sz);
      scene.add(coreRing);
      addCircleCollider(G.sx, G.sz, 10.0, -2, G.topY + 4, true);

      // Tangential Rooftop Exit Bridge (connects spiral top x = -205 -> deck x = -184 at z = -276.5, y = 14.4m)
      const bridgeLenX = G.deckMinX - G.sx;
      const bridgeMidX = (G.sx + G.deckMinX) * 0.5;
      const bridgeZ = G.sz + G.rCenter;
      const exitRoad = new THREE.Mesh(new THREE.PlaneGeometry(bridgeLenX + 1.5, G.halfW * 2), roadMatInter);
      exitRoad.rotation.x = -Math.PI / 2;
      exitRoad.position.set(bridgeMidX, G.topY + 0.04, bridgeZ);
      roadGroup.add(exitRoad);
      const exitSlab = new THREE.Mesh(new THREE.BoxGeometry(bridgeLenX + 1.5, 1.15, G.halfW * 2 + 0.8), bridgeDeckUndersideMat);
      exitSlab.position.set(bridgeMidX, G.topY - 0.62, bridgeZ);
      bridgeUndersideGroup.add(exitSlab);

      [-1, 1].forEach((side) => {
        const bz = bridgeZ + side * (G.halfW + 0.42);
        const bw = new THREE.Mesh(new THREE.BoxGeometry(bridgeLenX, 1.04, 0.65), jerseyBarrierMat);
        bw.position.set(bridgeMidX, G.topY + 0.52, bz);
        scene.add(bw);
        addAABB(G.sx, G.deckMinX, bz - 0.4, bz + 0.4, G.topY - 1, G.topY + 3, false);
      });

      // Rooftop Skyline Lookout Deck (y = 14.4m) + Support Columns + Painted Stalls + Perimeter Walls
      const dW = G.deckMaxX - G.deckMinX;
      const dD = G.deckMaxZ - G.deckMinZ;
      const dCX = (G.deckMinX + G.deckMaxX) * 0.5;
      const dCZ = (G.deckMinZ + G.deckMaxZ) * 0.5;

      const roofRoad = new THREE.Mesh(new THREE.PlaneGeometry(dW, dD), roadMatInter);
      roofRoad.rotation.x = -Math.PI / 2;
      roofRoad.position.set(dCX, G.topY + 0.04, dCZ);
      roadGroup.add(roofRoad);

      const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(dW + 1.2, 1.25, dD + 1.2), bridgeDeckUndersideMat);
      roofSlab.position.set(dCX, G.topY - 0.65, dCZ);
      roofSlab.castShadow = true;
      bridgeUndersideGroup.add(roofSlab);

      // Hollow perimeter mid-height architectural fascia beams (zero solid floating slab)
      const bandParts = [
        { x: dCX, z: G.deckMinZ - 0.35, sx: dW + 0.8, sz: 0.7 },
        { x: dCX, z: G.deckMaxZ + 0.35, sx: dW + 0.8, sz: 0.7 },
        { x: G.deckMaxX + 0.35, z: dCZ, sx: 0.7, sz: dD + 0.8 },
      ];
      bandParts.forEach((bp) => {
        const bm = new THREE.Mesh(new THREE.BoxGeometry(bp.sx, 1.05, bp.sz), pierMat);
        bm.position.set(bp.x, 7.2, bp.z);
        scene.add(bm);
      });

      // Hollow perimeter neon accent rim along the rooftop outer slab fascia (leaves tarmac 100% open!)
      const neonRimParts = [
        { x: dCX, z: G.deckMinZ - 0.55, sx: dW + 1.2, sz: 0.28 },
        { x: dCX, z: G.deckMaxZ + 0.55, sx: dW + 1.2, sz: 0.28 },
        { x: G.deckMaxX + 0.55, z: dCZ, sx: 0.28, sz: dD + 1.2 },
        { x: G.deckMinX - 0.55, z: G.deckMinZ + (bridgeZ - G.halfW - G.deckMinZ) * 0.5, sx: 0.28, sz: Math.max(1, bridgeZ - G.halfW - G.deckMinZ) },
        { x: G.deckMinX - 0.55, z: (bridgeZ + G.halfW + G.deckMaxZ) * 0.5, sx: 0.28, sz: Math.max(1, G.deckMaxZ - (bridgeZ + G.halfW)) },
      ];
      neonRimParts.forEach((np) => {
        const nm = new THREE.Mesh(new THREE.BoxGeometry(np.sx, 0.32, np.sz), neonMaterials[3]);
        nm.position.set(np.x, G.topY - 0.16, np.z);
        scene.add(nm);
      });

      // Painted parking bay stripes on the rooftop lookout
      const stallMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
      for (let sx = G.deckMinX + 8; sx <= G.deckMaxX - 8; sx += 5.5) {
        [-1, 1].forEach((zSide) => {
          const line = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 6.2), stallMat);
          line.rotation.x = -Math.PI / 2;
          line.position.set(sx, G.topY + 0.055, dCZ + zSide * (dD * 0.5 - 5.5));
          roadGroup.add(line);
        });
      }

      // Support pillars along perimeter
      const colXs = [G.deckMinX + 2.5, dCX - 14, dCX + 14, G.deckMaxX - 2.5];
      const colZs = [G.deckMinZ + 2.5, G.deckMaxZ - 2.5];
      colXs.forEach((px) => {
        colZs.forEach((pz) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, G.topY, 1.6), pierMat);
          p.position.set(px, G.topY * 0.5, pz);
          p.castShadow = true;
          scene.add(p);
          addAABB(px - 0.9, px + 0.9, pz - 0.9, pz + 0.9, -1, G.topY, false);
        });
      });

      // Rooftop safety parapets (leaving the West exit bridge opening at z = -282..-271 clear!)
      const roofWalls = [
        { x1: G.deckMinX, x2: G.deckMaxX, z1: G.deckMinZ - 0.4, z2: G.deckMinZ + 0.4 },
        { x1: G.deckMinX, x2: G.deckMaxX, z1: G.deckMaxZ - 0.4, z2: G.deckMaxZ + 0.4 },
        { x1: G.deckMaxX - 0.4, x2: G.deckMaxX + 0.4, z1: G.deckMinZ, z2: G.deckMaxZ },
        { x1: G.deckMinX - 0.4, x2: G.deckMinX + 0.4, z1: G.deckMinZ, z2: bridgeZ - G.halfW - 0.2 },
        { x1: G.deckMinX - 0.4, x2: G.deckMinX + 0.4, z1: bridgeZ + G.halfW + 0.2, z2: G.deckMaxZ },
      ];
      roofWalls.forEach((rw) => {
        const w = Math.max(0.7, rw.x2 - rw.x1);
        const d = Math.max(0.7, rw.z2 - rw.z1);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), jerseyBarrierMat);
        m.position.set((rw.x1 + rw.x2) * 0.5, G.topY + 0.58, (rw.z1 + rw.z2) * 0.5);
        scene.add(m);
        addAABB(rw.x1, rw.x2, rw.z1, rw.z2, G.topY - 1, G.topY + 3.2, false);
      });

      // Add spiral garage to minimap road overlay
      roadSegments.push({ x1: G.sx + G.rCenter, z1: -244, x2: G.sx + G.rCenter, z2: G.sz, w: 10, kind: "city" });
      roadSegments.push({ x1: G.deckMinX, z1: dCZ, x2: G.deckMaxX, z2: dCZ, w: 28, kind: "viaduct" });
    })();

    // =========================================================================
    // 12C. SKY & RAIL AMBIENCE (ELEVATED MONORAIL, HELICOPTERS, AIRLINERS, SEAGULLS)
    // =========================================================================
    const monorailTrains = [];
    let monorailCurve = null;
    let monorailLen = 1;

    (function buildElevatedMonorail() {
      const pts = [
        new THREE.Vector3(-348, 38.5, -180),
        new THREE.Vector3(-348, 38.5, 220),
        new THREE.Vector3(-348, 38.5, 620),
        new THREE.Vector3(-348, 38.5, 1080),
        new THREE.Vector3(-210, 38.5, 1340),
        new THREE.Vector3(240, 38.5, 1340),
        new THREE.Vector3(382, 38.5, 1020),
        new THREE.Vector3(382, 38.5, 560),
        new THREE.Vector3(274, 38.5, 180),
        new THREE.Vector3(274, 38.5, -210),
        new THREE.Vector3(0, 38.5, -272),
        new THREE.Vector3(-258, 38.5, -225),
      ];
      monorailCurve = new THREE.CatmullRomCurve3(pts, true, "centripetal", 0.5);
      monorailLen = monorailCurve.getLength();

      const beamMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.42 });
      const beamMesh = new THREE.Mesh(new THREE.TubeGeometry(monorailCurve, 180, 1.05, 6, true), beamMat);
      scene.add(beamMesh);

      // Spaced slender support pylons clear of roads & buildings
      const pylonList = [];
      const pylonCount = 46;
      for (let i = 0; i < pylonCount; i++) {
        const p = monorailCurve.getPointAt(i / pylonCount);
        if (isOnFlatRoad(p.x, p.z)) continue;
        if (customRoads && customRoads.isNearAnyCorridor(p.x, p.z, 11)) continue;
        if (Math.abs(p.x + 72) < 15 || Math.abs(p.z - 60) < 15) continue;
        if (p.x > -234 && p.x < -110 && p.z > -328 && p.z < -246) continue;
        if (p.x > 64 && p.x < 108 && p.z > -328 && p.z < -244) continue;
        pylonList.push({ x: p.x, y: 18.0, z: p.z, sx: 1.5, sy: 40.0, sz: 1.5, rx: 0, ry: 0, rz: 0 });
        addCircleCollider(p.x, p.z, 1.5, -2, 38, false);
      }
      flushOrientedInst(structCylGeo, pierMat, pylonList, scene, false);

      // Two 4-car neon-accented articulated monorail trains
      const mBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.25 });
      const mWinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 1.8, roughness: 0.15 });
      const mHeadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 3.4 });

      [0.0, 0.5].forEach((startU, tIdx) => {
        const cars = [];
        const accentMat = neonMaterials[tIdx === 0 ? 0 : 1];
        for (let c = 0; c < 4; c++) {
          const cg = new THREE.Group();
          const shell = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 10.6), mBodyMat);
          shell.position.y = 2.4;
          cg.add(shell);
          const win = new THREE.Mesh(new THREE.BoxGeometry(3.28, 1.05, 9.6), mWinMat);
          win.position.y = 2.75;
          cg.add(win);
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.34, 10.7), accentMat);
          stripe.position.y = 1.62;
          cg.add(stripe);
          if (c === 0) {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.18), mHeadMat);
            hl.position.set(0, 1.9, 5.32);
            cg.add(hl);
          }
          scene.add(cg);
          cars.push(cg);
        }
        monorailTrains.push({ cars, u: startU, speed: 34.0 });
      });
    })();

    // Patrol Helicopters with Spinning Rotors & Night Searchlights
    const helicopters = [];
    const heliSearchBeams = [];
    (function buildHelicopters() {
      const hBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.28 });
      const hGlassMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.85, roughness: 0.12 });
      const hRotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
      const hStrobeMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 3.5 });
      const searchMat = createSoftBeamMaterial(0xe0f2fe, 0.18);
      const searchGeo = new THREE.ConeGeometry(10.5, 62, 16, 1, true);
      searchGeo.translate(0, -31, 0);

      [
        { cx: 640, cz: 190, rx: 225, rz: 145, alt: 58, ang: 0.4, speed: 0.18 },
        { cx: 1380, cz: 130, rx: 190, rz: 155, alt: 64, ang: 3.1, speed: -0.16 },
      ].forEach((cfg) => {
        const g = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 5.6), hBodyMat);
        g.add(pod);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), hGlassMat);
        nose.position.set(0, -0.1, -2.5);
        g.add(nose);
        const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 6.2, 6), hBodyMat);
        boom.rotation.x = Math.PI / 2;
        boom.position.set(0, 0.35, 5.4);
        g.add(boom);

        const mainRotor = new THREE.Group();
        mainRotor.position.set(0, 1.42, -0.2);
        const bladeA = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.08, 0.38), hRotorMat);
        const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 10.8), hRotorMat);
        mainRotor.add(bladeA);
        mainRotor.add(bladeB);
        g.add(mainRotor);

        const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.22), hRotorMat);
        tailRotor.position.set(0.32, 0.55, 8.2);
        g.add(tailRotor);

        const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), hStrobeMat);
        strobe.position.set(0, -1.1, 2.0);
        g.add(strobe);

        const beam = new THREE.Mesh(searchGeo, searchMat);
        beam.position.set(0, -1.0, -1.6);
        beam.rotation.x = 0.28;
        g.add(beam);
        heliSearchBeams.push(beam);

        scene.add(g);
        helicopters.push({ ...cfg, group: g, mainRotor, tailRotor });
      });
    })();

    // High-Altitude Airliners with Blinking Wingtip Strobes
    const airliners = [];
    (function buildAirliners() {
      const planeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.35 });
      const strobeW = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 3.8 });
      const strobeR = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 3.8 });
      const strobeG = new THREE.MeshStandardMaterial({ color: 0x22ff55, emissive: 0x22ff55, emissiveIntensity: 3.8 });

      [
        { alt: 340, heading: 0.65, speed: 92, x: -900, z: -900 },
        { alt: 410, heading: -2.25, speed: 105, x: 1600, z: 900 },
      ].forEach((cfg) => {
        const g = new THREE.Group();
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.5, 28, 8), planeMat);
        fuse.rotation.x = Math.PI / 2;
        g.add(fuse);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(26, 0.45, 4.2), planeMat);
        wing.position.set(0, -0.3, -1.2);
        g.add(wing);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.5, 4.4), planeMat);
        tail.position.set(0, 2.6, 11.5);
        g.add(tail);

        const lTip = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 6), strobeR);
        lTip.position.set(-13, -0.2, -1.2);
        g.add(lTip);
        const rTip = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 6), strobeG);
        rTip.position.set(13, -0.2, -1.2);
        g.add(rTip);
        const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 6), strobeW);
        tTip.position.set(0, 5.4, 13.0);
        g.add(tTip);

        g.position.set(cfg.x, cfg.alt, cfg.z);
        g.rotation.y = cfg.heading;
        scene.add(g);
        airliners.push({ ...cfg, group: g, strobes: [lTip, rTip, tTip] });
      });
    })();

    // =========================================================================
    // 12D. DIVERSE WORLD INFRASTRUCTURE (STADIUM, FERRIS WHEEL, LIGHTHOUSES,
    //      WIND FARMS, SOLAR FARM, POWER PYLONS, HARBOR CRANES, GAS/EV HUBS,
    //      BILLBOARDS, SPACEPORT, OBSERVATORY, BUS STOPS, WATER TOWERS, HELIPADS)
    // =========================================================================
    const windRotorPivots = [];
    const lighthouseBeams = [];
    let ferrisWheelPivot = null;

    (function buildWorldInfrastructure() {
      const freezeStatic = (obj) => {
        obj.traverse((ch) => {
          ch.updateMatrix();
          ch.matrixAutoUpdate = false;
        });
      };

      const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.65 });
      const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.55 });
      const whiteConcreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 });
      const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.44, metalness: 0.35 });
      const craneRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.32 });
      const solarGlassMat = new THREE.MeshStandardMaterial({ color: 0x0c2d5e, roughness: 0.16, metalness: 0.72 });
      const pitchGrassMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
      const canopyGlowMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 2.2 });
      const warmGlowMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfacc15, emissiveIntensity: 2.6 });
      const beaconBeamMat = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

      // --- 1) HORIZON GRAND STADIUM (Emerald Coast North-West: 2650, 2160) ---
      {
        const stad = new THREE.Group();
        stad.position.set(2650, 0, 2160);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(86, 74, 28, 32, 1, true), facadeMats.brutalist);
        bowl.scale.set(1.22, 1, 0.92);
        bowl.position.y = 14;
        bowl.castShadow = true;
        stad.add(bowl);

        const roofRing = new THREE.Mesh(new THREE.TorusGeometry(82, 7.5, 10, 36), whiteConcreteMat);
        roofRing.rotation.x = Math.PI / 2;
        roofRing.scale.set(1.22, 0.92, 0.45);
        roofRing.position.y = 29;
        stad.add(roofRing);

        const neonHalo = new THREE.Mesh(new THREE.TorusGeometry(88, 1.1, 8, 36), neonMaterials[0]);
        neonHalo.rotation.x = Math.PI / 2;
        neonHalo.scale.set(1.22, 0.92, 1);
        neonHalo.position.y = 27.5;
        stad.add(neonHalo);

        const pitch = new THREE.Mesh(new THREE.PlaneGeometry(118, 76), pitchGrassMat);
        pitch.rotation.x = -Math.PI / 2;
        pitch.position.y = 0.2;
        stad.add(pitch);

        // 4 Towering Stadium Floodlight Masts
        [[-88, -62], [88, -62], [-88, 62], [88, 62]].forEach(([fx, fz]) => {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 52, 8), steelMat);
          mast.position.set(fx, 26, fz);
          stad.add(mast);
          const bank = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 2.2), warmGlowMat);
          bank.position.set(fx * 0.94, 52, fz * 0.94);
          bank.lookAt(0, 8, 0);
          stad.add(bank);
        });

        freezeStatic(stad);
        scene.add(stad);
        addAABB(2545, 2755, 2080, 2240, -2, 54, true);
      }

      // --- 2) GIANT ILLUMINATED FERRIS WHEEL & COASTAL PIER (Emerald Boardwalk: 3640, 3930) ---
      {
        const fwBase = new THREE.Group();
        fwBase.position.set(3640, 0, 3930);

        // Concrete pier deck + twin A-frame support legs
        const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(56, 1.2, 34), whiteConcreteMat);
        pierDeck.position.set(0, 0.6, 0);
        fwBase.add(pierDeck);

        [-11, 11].forEach((sz) => {
          [-1, 1].forEach((sx) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 44, 8), steelMat);
            leg.position.set(sx * 11, 20, sz);
            leg.rotation.z = sx * 0.44;
            fwBase.add(leg);
          });
        });
        freezeStatic(fwBase);
        scene.add(fwBase);

        // Animated rotating wheel assembly
        ferrisWheelPivot = new THREE.Group();
        ferrisWheelPivot.position.set(3640, 41, 3930);
        [-2.8, 2.8].forEach((rz) => {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(32, 0.72, 8, 32), whiteConcreteMat);
          rim.position.z = rz;
          ferrisWheelPivot.add(rim);
          const glowRim = new THREE.Mesh(new THREE.TorusGeometry(30.5, 0.35, 6, 32), neonMaterials[2]);
          glowRim.position.z = rz * 1.15;
          ferrisWheelPivot.add(glowRim);
        });

        const gondCount = 16;
        const spokeGeo = new THREE.CylinderGeometry(0.18, 0.18, 64, 6);
        const gondGeo = new THREE.BoxGeometry(3.2, 3.6, 4.8);
        for (let g = 0; g < gondCount; g++) {
          const a = (g / gondCount) * Math.PI * 2;
          if (g < gondCount / 2) {
            const spk = new THREE.Mesh(spokeGeo, steelMat);
            spk.rotation.z = a;
            ferrisWheelPivot.add(spk);
          }
          const cab = new THREE.Mesh(gondGeo, neonMaterials[g % neonMaterials.length]);
          cab.position.set(Math.cos(a) * 32, Math.sin(a) * 32, 0);
          ferrisWheelPivot.add(cab);
        }
        scene.add(ferrisWheelPivot);
        addAABB(3610, 3670, 3912, 3948, -2, 74, true);
      }

      // --- 3) TWIN COASTAL LIGHTHOUSES WITH ROTATING VOLUMETRIC BEAMS ---
      [
        { x: 4495, z: 2740, stripeHex: 0xdc2626 }, // Emerald Headland
        { x: -2010, z: 3980, stripeHex: 0xf97316 }, // Obsidian Volcanic Cape
      ].forEach((lh) => {
        const grp = new THREE.Group();
        grp.position.set(lh.x, 0, lh.z);
        const stripeMat = new THREE.MeshStandardMaterial({ color: lh.stripeHex, roughness: 0.55 });
        for (let s = 0; s < 5; s++) {
          const seg = new THREE.Mesh(
            new THREE.CylinderGeometry(5.6 - s * 0.52, 6.2 - s * 0.52, 8.2, 14),
            s % 2 === 0 ? whiteConcreteMat : stripeMat
          );
          seg.position.y = 4.1 + s * 8.2;
          seg.castShadow = s < 3;
          grp.add(seg);
        }
        const gallery = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 4.8, 1.6, 14), darkSteelMat);
        gallery.position.y = 41.8;
        grp.add(gallery);
        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5.2, 12), warmGlowMat);
        lantern.position.y = 45.2;
        grp.add(lantern);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(4.0, 5.0, 12), stripeMat);
        cap.position.y = 50.2;
        grp.add(cap);
        freezeStatic(grp);
        scene.add(grp);

        const beamPivot = new THREE.Group();
        beamPivot.position.set(lh.x, 45.2, lh.z);
        const coneGeo = new THREE.ConeGeometry(16, 145, 14, 1, true);
        coneGeo.rotateZ(Math.PI / 2);
        [-1, 1].forEach((dir) => {
          const beam = new THREE.Mesh(coneGeo, beaconBeamMat);
          beam.position.x = dir * 74;
          if (dir < 0) beam.rotation.y = Math.PI;
          beamPivot.add(beam);
        });
        scene.add(beamPivot);
        lighthouseBeams.push(beamPivot);
        addCircleCollider(lh.x, lh.z, 6.8, -2, 54, true);
      });

      // --- 4) 18 SPINNING WIND TURBINES (Glacier Ridge, Redrock Rim, Obsidian Coast) ---
      const windCoords = [
        [-980, -2080], [-780, -2080], [-340, -2080], [-140, -2080], [180, -2080], [660, -2080], [940, -2080],
        [2420, 910], [2640, 910], [2920, 910], [3080, 910], [3260, 910],
        [-3720, 4050], [-3420, 4050], [-3120, 4050], [-2820, 4050], [-2520, 4050], [-2260, 4050],
      ];
      const mastInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 2.2, 58, 10), whiteConcreteMat, windCoords.length);
      const nacelleInst = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 3.0, 7.6), whiteConcreteMat, windCoords.length);
      const bladeGeo = new THREE.BoxGeometry(1.15, 25, 0.35);
      bladeGeo.translate(0, 12.5, 0);
      windCoords.forEach(([wx, wz], idx) => {
        dummy.position.set(wx, 29, wz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mastInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(wx, 58.6, wz);
        dummy.updateMatrix();
        nacelleInst.setMatrixAt(idx, dummy.matrix);

        const rotor = new THREE.Group();
        rotor.position.set(wx, 58.6, wz + 4.1);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(bladeGeo, whiteConcreteMat);
          blade.rotation.z = (b / 3) * Math.PI * 2;
          rotor.add(blade);
        }
        rotor.rotation.z = idx * 0.7;
        scene.add(rotor);
        windRotorPivots.push({ pivot: rotor, speed: 1.25 + (idx % 4) * 0.22, x: wx, z: wz });
        addCircleCollider(wx, wz, 2.6, -2, 60, false);
      });
      [mastInst, nacelleInst].forEach((inst) => {
        inst.instanceMatrix.needsUpdate = true;
        inst.updateMatrix();
        inst.matrixAutoUpdate = false;
        scene.add(inst);
      });

      // --- 5) REDROCK UTILITY-SCALE SOLAR POWER FARM & SUBSTATION (2550..2780, 140..520) ---
      {
        const panels = [];
        for (let sx = 2555; sx <= 2765; sx += 26) {
          for (let sz = 145; sz <= 495; sz += 36) {
            panels.push([sx, sz]);
          }
        }
        const panelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(20, 0.35, 11), solarGlassMat, panels.length);
        const postInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.42, 3.8, 6), steelMat, panels.length);
        panels.forEach(([sx, sz], i) => {
          dummy.position.set(sx, 3.4, sz);
          dummy.rotation.set(0.36, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          panelInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(sx, 1.8, sz);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          postInst.setMatrixAt(i, dummy.matrix);
        });
        [panelInst, postInst].forEach((inst) => {
          inst.instanceMatrix.needsUpdate = true;
          inst.updateMatrix();
          inst.matrixAutoUpdate = false;
          scene.add(inst);
        });
        addAABB(2540, 2780, 130, 515, -2, 6, true);
      }

      // --- 6) HIGH-VOLTAGE LATTICE POWER TRANSMISSION PYLONS (Redrock & Obsidian) ---
      {
        const pylonCoords = [];
        for (let pz = -1240; pz <= 760; pz += 250) { if (Math.abs(pz) < 28) continue; pylonCoords.push([2345, pz, 0]); }
        for (let px = -3740; px <= -2240; px += 250) pylonCoords.push([px, 1780, Math.PI / 2]);

        const bodyInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.0, 3.6, 44, 4), steelMat, pylonCoords.length);
        const arm1Inst = new THREE.InstancedMesh(new THREE.BoxGeometry(18, 1.1, 1.1), steelMat, pylonCoords.length);
        const arm2Inst = new THREE.InstancedMesh(new THREE.BoxGeometry(13, 1.0, 1.0), steelMat, pylonCoords.length);
        pylonCoords.forEach(([px, pz, ry], i) => {
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, ry + Math.PI / 4, 0);
          dummy.position.set(px, 22, pz);
          dummy.updateMatrix();
          bodyInst.setMatrixAt(i, dummy.matrix);

          dummy.rotation.set(0, ry, 0);
          dummy.position.set(px, 34, pz);
          dummy.updateMatrix();
          arm1Inst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(px, 41, pz);
          dummy.updateMatrix();
          arm2Inst.setMatrixAt(i, dummy.matrix);
          addCircleCollider(px, pz, 3.8, -2, 44, false);
        });
        [bodyInst, arm1Inst, arm2Inst].forEach((inst) => {
          inst.instanceMatrix.needsUpdate = true;
          inst.updateMatrix();
          inst.matrixAutoUpdate = false;
          scene.add(inst);
        });
      }

      // --- 7) WESTPORT MEGA-HARBOR CONTAINER GANTRY CRANES (4 Quay Cranes) ---
      [-340, 80, 440, 680].forEach((cz, idx) => {
        const crane = new THREE.Group();
        crane.position.set(-2515, 0, cz);
        const cMat = idx % 2 === 0 ? craneYellowMat : craneRedMat;
        [[-8, -11], [8, -11], [-8, 11], [8, 11]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 44, 1.8), cMat);
          leg.position.set(lx, 22, lz);
          leg.castShadow = true;
          crane.add(leg);
        });
        const cross = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 24), cMat);
        cross.position.set(0, 34, 0);
        crane.add(cross);
        const boom = new THREE.Mesh(new THREE.BoxGeometry(74, 2.8, 5.2), cMat);
        boom.position.set(-16, 42, 0);
        crane.add(boom);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.0, 4.4), darkSteelMat);
        cab.position.set(-18, 38.5, 0);
        crane.add(cab);
        const apex = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 22), cMat);
        apex.position.set(2, 50, 0);
        crane.add(apex);
        freezeStatic(crane);
        scene.add(crane);
        addAABB(-2526, -2504, cz - 13, cz + 13, -2, 56, true);
      });

      // --- 8) 4 DRIVE-IN GAS STATIONS & EV SUPERCHARGER HUBS ---
      [
        { x: -335, z: -120, rotY: 0, accent: 0x06b6d4 },
        { x: 2650, z: -680, rotY: Math.PI / 2, accent: 0xf59e0b },
        { x: 3140, z: 2240, rotY: 0, accent: 0x10b981 },
        { x: -2320, z: 2220, rotY: Math.PI / 2, accent: 0x38bdf8 },
      ].forEach((st) => {
        const hub = new THREE.Group();
        hub.position.set(st.x, 0, st.z);
        hub.rotation.y = st.rotY;
        const trimGlow = new THREE.MeshStandardMaterial({ color: st.accent, emissive: st.accent, emissiveIntensity: 2.2 });

        // Illuminated Drive-Through Canopy
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(28, 1.4, 16), whiteConcreteMat);
        canopy.position.set(0, 6.2, 0);
        canopy.castShadow = true;
        hub.add(canopy);
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.55, 16.5), trimGlow);
        fascia.position.set(0, 6.9, 0);
        hub.add(fascia);
        const underLight = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), canopyGlowMat);
        underLight.rotation.x = Math.PI / 2;
        underLight.position.set(0, 5.45, 0);
        hub.add(underLight);

        // Support Columns + Fuel/EV Charger Islands
        [-8.5, 8.5].forEach((cx) => {
          [-4.2, 4.2].forEach((cz) => {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.0, 0.9), steelMat);
            col.position.set(cx, 3.0, cz);
            hub.add(col);
          });
          const pump = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 4.8), darkSteelMat);
          pump.position.set(cx, 1.1, 0);
          hub.add(pump);
          const screen = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.7, 1.6), trimGlow);
          screen.position.set(cx, 1.55, 0);
          hub.add(screen);
        });

        // Convenience Store & Tall Glowing Price Totem
        const shop = new THREE.Mesh(new THREE.BoxGeometry(22, 5.4, 10), facadeMats.glass);
        shop.position.set(0, 2.7, -15);
        hub.add(shop);
        const totem = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.5, 0.9), darkSteelMat);
        totem.position.set(17, 6.75, 8);
        hub.add(totem);
        const totemGlow = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.5, 1.0), trimGlow);
        totemGlow.position.set(17, 10.5, 8);
        hub.add(totemGlow);

        freezeStatic(hub);
        scene.add(hub);
        const _sc = Math.cos(st.rotY), _ss = Math.sin(st.rotY);
        addOBB(st.x + (-15) * _ss, st.z + (-15) * _sc, 16, 6, st.rotY, -2, 6, true);
        addCircleCollider(st.x + (st.rotY === 0 ? 17 : 8), st.z + (st.rotY === 0 ? 8 : -17), 2.0, -2, 14, false);
      });

      // --- 9) OVERHEAD EXPRESSWAY DIGITAL BILLBOARDS & WELCOME ARCHES ---
      [
        { x: 0, z: -160, rotY: 0, title: "METRO BAY", sub: "DOWNTOWN EXPRESS", arrow: "↑" },
        { x: 0, z: 840, rotY: 0, title: "APEXIA CITY", sub: "GP CIRCUIT & SKYLINE", arrow: "↑" },
        { x: 2660, z: 0, rotY: Math.PI / 2, title: "REDROCK BASIN", sub: "CANYON DIRT RALLY", arrow: "→" },
        { x: 2860, z: 1720, rotY: 0, title: "EMERALD COAST", sub: "OLD TOWN & BOARDWALK", arrow: "↓" },
        { x: -2080, z: 1790, rotY: 0, title: "OBSIDIAN ISLAND", sub: "6-LANE AUTOBAHN & SPACEPORT", arrow: "↓" },
        { x: -2820, z: 2460, rotY: Math.PI / 2, title: "OBSIDIAN AUTOBAHN", sub: "NO SPEED LIMIT ZONE", arrow: "←" },
      ].forEach((g) => {
        addHighwayGantry(g.x, g.z, g.rotY, g.title, g.sub, g.arrow, 0, 15.0);
      });

      // --- 10) OBSIDIAN SPACEPORT ROCKET LAUNCH COMPLEX (-3350, 2760) ---
      {
        const pad = new THREE.Group();
        pad.position.set(-3350, 0, 2760);

        const apron = new THREE.Mesh(new THREE.BoxGeometry(110, 1.4, 110), darkSteelMat);
        apron.position.y = 0.7;
        pad.add(apron);

        const deck = new THREE.Mesh(new THREE.BoxGeometry(36, 6.0, 36), whiteConcreteMat);
        deck.position.y = 4.0;
        pad.add(deck);

        // 74m Red Steel Umbilical Launch Tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(10, 74, 10), craneRedMat);
        tower.position.set(-16, 40, 0);
        tower.castShadow = true;
        pad.add(tower);
        [24, 42, 60].forEach((ay) => {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, 2.2), steelMat);
          arm.position.set(-7, ay, 0);
          pad.add(arm);
        });

        // Heavy-Lift Orbital Rocket (Core + Twin Solid Boosters + Fairing)
        const core = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 52, 16), whiteConcreteMat);
        core.position.set(4, 34, 0);
        core.castShadow = true;
        pad.add(core);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(3.2, 14, 16), craneRedMat);
        nose.position.set(4, 67, 0);
        pad.add(nose);
        [-5.2, 5.2].forEach((bz) => {
          const boost = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 36, 12), whiteConcreteMat);
          boost.position.set(4, 25, bz);
          pad.add(boost);
          const bCone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.5, 12), craneRedMat);
          bCone.position.set(4, 45.2, bz);
          pad.add(bCone);
        });

        // Twin Cryogenic Liquid-Oxygen Spheres + Tracking Radar Dish
        [-36, 36].forEach((cz) => {
          const sphere = new THREE.Mesh(new THREE.SphereGeometry(8.5, 16, 12), whiteConcreteMat);
          sphere.position.set(36, 12, cz);
          pad.add(sphere);
        });
        const radarBase = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5.2, 14, 10), facadeMats.obsidian);
        radarBase.position.set(-38, 7, -38);
        pad.add(radarBase);
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(11, 1.5, 4.2, 18), whiteConcreteMat);
        dish.position.set(-38, 17, -38);
        dish.rotation.x = 0.72;
        pad.add(dish);

        freezeStatic(pad);
        scene.add(pad);
        addAABB(-3398, -3302, 2712, 2808, -2, 76, true);
      }

      // --- 11) EMERALD HILLTOP ASTRONOMICAL OBSERVATORY (4040, 2160) ---
      {
        const obs = new THREE.Group();
        obs.position.set(4040, 0, 2160);
        const hill = new THREE.Mesh(new THREE.CylinderGeometry(52, 74, 14, 20), islandMaterials.emerald);
        hill.position.y = 7;
        obs.add(hill);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 16, 20), whiteConcreteMat);
        drum.position.y = 22;
        drum.castShadow = true;
        obs.add(drum);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), whiteConcreteMat);
        dome.position.y = 30;
        obs.add(dome);
        const slit = new THREE.Mesh(new THREE.BoxGeometry(5.5, 16, 21), darkSteelMat);
        slit.position.set(0, 39, 10);
        slit.rotation.x = -0.35;
        obs.add(slit);
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 16, 10), steelMat);
        scope.position.set(0, 42, 15);
        scope.rotation.x = 0.85;
        obs.add(scope);

        // Twin Radio Telescope Dishes
        [-34, 34].forEach((rx) => {
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 12, 10), steelMat);
          ped.position.set(rx, 19, -22);
          obs.add(ped);
          const rd = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 1.4, 3.8, 16), whiteConcreteMat);
          rd.position.set(rx, 26, -22);
          rd.rotation.x = -0.68;
          obs.add(rd);
        });
        freezeStatic(obs);
        scene.add(obs);
        addCircleCollider(4040, 2160, 58, -2, 54, true);
      }

      // --- 12) WATER TOWERS, HELIPADS & INSTANCED GLASS BUS SHELTERS ---
      [[-1740, -320], [2650, -1180], [355, -1280], [-2820, 3280]].forEach(([wx, wz]) => {
        const wt = new THREE.Group();
        wt.position.set(wx, 0, wz);
        [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 22, 6), steelMat);
          leg.position.set(lx, 11, lz);
          wt.add(leg);
        });
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 9.5, 16), steelMat);
        tank.position.y = 26.5;
        tank.castShadow = true;
        wt.add(tank);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.2, 16), darkSteelMat);
        roof.position.y = 33.4;
        wt.add(roof);
        freezeStatic(wt);
        scene.add(wt);
        addCircleCollider(wx, wz, 5.2, -2, 36, false);
      });

      // Illuminated Coastal & Spaceport Helipads
      [[-340, 180], [1600, -160], [3140, 3760], [-2820, 2760]].forEach(([hx, hz]) => {
        const hp = new THREE.Group();
        hp.position.set(hx, 0.08, hz);
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.2, 0.28, 24), darkSteelMat);
        hp.add(pad);
        const ring = new THREE.Mesh(new THREE.RingGeometry(9.8, 11.2, 24), warmGlowMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.16;
        hp.add(ring);
        [[-2.8, 0, 1.3, 8.2], [2.8, 0, 1.3, 8.2], [0, 0, 6.8, 1.4]].forEach(([bx, bz, bw, bd]) => {
          const bar = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), whiteConcreteMat);
          bar.rotation.x = -Math.PI / 2;
          bar.position.set(bx, 0.17, bz);
          hp.add(bar);
        });
        freezeStatic(hp);
        scene.add(hp);
      });

      // Instanced Modern Glass Bus Shelters across all cities & districts
      const busStops = [
        [15, -140, Math.PI / 2], [15, 70, Math.PI / 2], [-15, 195, -Math.PI / 2], [-15, -80, -Math.PI / 2],
        [1065, -200, -Math.PI / 2], [1295, -180, Math.PI / 2], [1295, 120, Math.PI / 2],
        [15, 840, Math.PI / 2], [-15, 1080, -Math.PI / 2], [185, 950, Math.PI / 2],
        [-845, 140, Math.PI / 2], [-875, 420, -Math.PI / 2], [-635, 360, Math.PI / 2],
        [1535, -1080, Math.PI / 2], [1505, -1260, -Math.PI / 2], [1295, -960, Math.PI / 2],
        [-15, -1140, -Math.PI / 2], [280, -1125, 0],
        [3405, 2720, -Math.PI / 2], [3435, 3160, Math.PI / 2], [3875, 2740, Math.PI / 2],
        [-2095, 280, -Math.PI / 2], [-2065, 520, Math.PI / 2],
        [15, 2235, 0], [-620, 2235, 0],
        [2845, -360, -Math.PI / 2], [-2575, 2460, -Math.PI / 2],
        [7723, 415, Math.PI / 2 + 0.126], [7736, 725, -Math.PI / 2 + 0.126],
        [7784, 890, Math.PI / 2 + 0.126], [7960, 602, 0],
        [7760, 2265, 0], [8055, 2480, Math.PI / 2],
        [8235, -1100, Math.PI / 2], [5775, 1480, Math.PI / 2],
      ].filter(([bx, bz]) => !isOnFlatRoad(bx, bz));
      busStops.forEach(([bx, bz, ry]) => busStopZones.push({ x: bx, z: bz, ry }));

      if (busStops.length) {
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.5 });
        const roofInst = new THREE.InstancedMesh(new THREE.BoxGeometry(5.6, 0.26, 2.4), darkSteelMat, busStops.length);
        const backInst = new THREE.InstancedMesh(new THREE.BoxGeometry(5.2, 2.8, 0.16), glassMat, busStops.length);
        const signInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 2.6, 0.24), canopyGlowMat, busStops.length);
        busStops.forEach(([bx, bz, ry], i) => {
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, ry, 0);
          dummy.position.set(bx, 2.95, bz);
          dummy.updateMatrix();
          roofInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(bx, 1.45, bz);
          dummy.updateMatrix();
          backInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(bx + Math.cos(ry) * 2.4, 1.4, bz - Math.sin(ry) * 2.4);
          dummy.updateMatrix();
          signInst.setMatrixAt(i, dummy.matrix);
        });
        [roofInst, backInst, signInst].forEach((inst) => {
          inst.instanceMatrix.needsUpdate = true;
          inst.updateMatrix();
          inst.matrixAutoUpdate = false;
          scene.add(inst);
        });
      }
    })();

    // Coastal Seagulls Circling Palm Lagoon & Golden Bay Bridge
    const SEAGULL_COUNT = 18;
    const gullMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
    const gullWingGeoL = new THREE.PlaneGeometry(0.95, 0.28);
    gullWingGeoL.rotateX(-Math.PI / 2);
    gullWingGeoL.translate(-0.48, 0, 0);
    const gullWingGeoR = new THREE.PlaneGeometry(0.95, 0.28);
    gullWingGeoR.rotateX(-Math.PI / 2);
    gullWingGeoR.translate(0.48, 0, 0);

    const gullWingLInst = new THREE.InstancedMesh(gullWingGeoL, gullMat, SEAGULL_COUNT);
    const gullWingRInst = new THREE.InstancedMesh(gullWingGeoR, gullMat, SEAGULL_COUNT);
    gullWingLInst.frustumCulled = gullWingRInst.frustumCulled = false;
    scene.add(gullWingLInst);
    scene.add(gullWingRInst);

    const seagulls = Array.from({ length: SEAGULL_COUNT }, (_, i) => {
      const atLagoon = i < 10;
      return {
        cx: atLagoon ? 1470 : 640,
        cz: atLagoon ? 175 : 0,
        rx: (atLagoon ? 52 : 95) + (i % 5) * 18,
        rz: (atLagoon ? 42 : 70) + (i % 4) * 16,
        alt: (atLagoon ? 19 : 34) + (i % 5) * 3.8,
        ang: (i / SEAGULL_COUNT) * Math.PI * 2,
        angSpd: (0.28 + (i % 4) * 0.06) * (i % 2 === 0 ? 1 : -1),
        flapPhase: i * 1.37,
      };
    });

    // Hydrant Water-Geyser Spray Pool (for Knocked Fire Hydrants)
    const GEYSER_DROPS = 48;
    const geyserInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.16, 5, 5),
      new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.72, depthWrite: false }),
      GEYSER_DROPS
    );
    geyserInst.frustumCulled = false;
    geyserInst.visible = false;
    scene.add(geyserInst);

    // === END OF PART 2A — PASTE PART 2B DIRECTLY BELOW THIS LINE ===
    // =========================================================================
    // 13. MULTI-LEVEL SURFACE SAMPLER, SPATIAL COLLIDERS & A* GPS PATHFINDER
    // =========================================================================
    function isOnIslandLand(x, z) {
      for (let i = 0; i < ISLANDS.length; i++) {
        const isl = ISLANDS[i];
        if (x >= isl.minX && x <= isl.maxX && z >= isl.minZ && z <= isl.maxZ) {
          if (isl.hole && x > isl.hole.minX && x < isl.hole.maxX && z > isl.hole.minZ && z < isl.hole.maxZ) {
            return false;
          }
          const tHoles = window.HorizonRoads && window.HorizonRoads.ISLAND_TRENCH_HOLES[isl.id];
          if (tHoles) {
            for (let k = 0; k < tHoles.length; k++) {
              const th = tHoles[k];
              if (x > th.minX && x < th.maxX && z > th.minZ && z < th.maxZ) return false;
            }
          }
          return true;
        }
      }
      return false;
    }

    function sampleSurface(x, z, currentY = 0, heading = 0) {
      const carFX = -Math.sin(heading);
      const carFZ = -Math.cos(heading);
      let groundCustomHit = null;
      let sunkenCustomHit = null;

      // 0) Complex Corridors (Level 4 Overpass, Spiral Flyover, Diversions, Level -1 Underway & Subsea Tunnel)
      if (customRoads) {
        const crHit = customRoads.sampleSurface(x, z, currentY, heading);
        if (crHit) {
          if (crHit.height > 1.2) {
            return crHit;
          }
          if (crHit.height < -0.08 || crHit.surfaceType === "TUNNEL") {
            sunkenCustomHit = crHit;
          } else {
            groundCustomHit = crHit;
          }
        }
      }

      // 1) Upper-Level Urban Skyway (+22m, Metro Bay <-> Apexia)
      if (
        z >= SKYWAY_NS.rampUpStart &&
        z <= SKYWAY_NS.rampDownEnd &&
        Math.abs(x - SKYWAY_NS.coord) <= SKYWAY_NS.halfW + 0.6
      ) {
        const { h, slope } = evalSkywayDeck(z, SKYWAY_NS);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(slope * carFZ), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      // 2) Mid-Level Urban Skyway (+11.5m, Kuroshio <-> Metro Bay)
      if (
        x >= SKYWAY_EW.rampUpStart &&
        x <= SKYWAY_EW.rampDownEnd &&
        Math.abs(z - SKYWAY_EW.coord) <= SKYWAY_EW.halfW + 0.6
      ) {
        const { h, slope } = evalSkywayDeck(x, SKYWAY_EW);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(slope * carFX), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      // 3) Solara Mesa Skyway (+12.04m, Coastal Viaduct Y-split -> Solara Tech City)
      if (
        x >= SKYWAY_SOLARA.rampUpStart &&
        x <= SKYWAY_SOLARA.rampDownEnd &&
        Math.abs(z - SKYWAY_SOLARA.coord) <= SKYWAY_SOLARA.halfW + 0.6
      ) {
        const { h, slope } = evalSkywayDeck(x, SKYWAY_SOLARA);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(slope * carFX), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      // 4) Major Bay & Inter-City Bridges
      if (x >= BRIDGE.startX && x <= BRIDGE.endX && Math.abs(z - BRIDGE.z) <= BRIDGE.halfW + 0.6) {
        const { h, dhdx } = evalBridge(x);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(dhdx * carFX), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      if (z >= SOUTH_WEST_BRIDGE.startZ && z <= SOUTH_WEST_BRIDGE.endZ && Math.abs(x - SOUTH_WEST_BRIDGE.x) <= SOUTH_WEST_BRIDGE.halfW + 0.6) {
        const { h, dhdz } = evalSpanBridgeZ(z, SOUTH_WEST_BRIDGE);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(dhdz * carFZ), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      if (z >= SOUTH_EAST_BRIDGE.startZ && z <= SOUTH_EAST_BRIDGE.endZ && Math.abs(x - SOUTH_EAST_BRIDGE.x) <= SOUTH_EAST_BRIDGE.halfW + 0.6) {
        const { h, dhdz } = evalSpanBridgeZ(z, SOUTH_EAST_BRIDGE);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(dhdz * carFZ), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      if (x >= WEST_APEXIA_BRIDGE.startX && x <= WEST_APEXIA_BRIDGE.endX && Math.abs(z - WEST_APEXIA_BRIDGE.z) <= WEST_APEXIA_BRIDGE.halfW + 0.6) {
        const { h, dhdx } = evalSpanBridgeX(x, WEST_APEXIA_BRIDGE);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(dhdx * carFX), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      for (let i = 0; i < EXTRA_BRIDGES.length; i++) {
        const eb = EXTRA_BRIDGES[i];
        if (eb.axis === "x") {
          if (x >= eb.start && x <= eb.end && Math.abs(z - eb.coord) <= eb.halfW + 0.6) {
            const { h, slope } = evalExtraBridge(x, eb);
            if (currentY >= h - 1.35) {
              return { height: h, slopePitch: Math.atan(slope * carFX), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
            }
          }
        } else {
          if (z >= eb.start && z <= eb.end && Math.abs(x - eb.coord) <= eb.halfW + 0.6) {
            const { h, slope } = evalExtraBridge(z, eb);
            if (currentY >= h - 1.35) {
              return { height: h, slopePitch: Math.atan(slope * carFZ), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
            }
          }
        }
      }

      // 5) NE Coastal Viaduct Highway
      if (x >= VIADUCT.eastStartX && x <= VIADUCT.curveCX && Math.abs(z + 1140) <= VIADUCT.halfW + 0.6) {
        const { h, dhdx } = evalEastViaduct(x);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(dhdx * carFX), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      if (x >= VIADUCT.curveCX && z <= VIADUCT.curveCZ) {
        const r = Math.hypot(x - VIADUCT.curveCX, z - VIADUCT.curveCZ);
        if (Math.abs(r - VIADUCT.curveR) <= VIADUCT.halfW + 0.6 && currentY >= VIADUCT.deckH - 1.35) {
          return { height: VIADUCT.deckH, slopePitch: 0, surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      if (z >= VIADUCT.curveCZ && z <= VIADUCT.southEndZ && Math.abs(x - 1280) <= VIADUCT.halfW + 0.6) {
        const { h, dhdz } = evalSouthViaduct(z);
        if (currentY >= h - 1.35) {
          return { height: h, slopePitch: Math.atan(dhdz * carFZ), surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false };
        }
      }

      // 5B) Sunken Underway & Subsea Tunnel (evaluated only after higher decks)
      if (sunkenCustomHit) {
        return sunkenCustomHit;
      }

      // 5C) Metro Waterfront Spiral Parking Garage (Helical Ramp + 14.4m Rooftop Lookout)
      if (x >= -228 && x <= -114 && z >= -322 && z <= -246) {
        const G = SPIRAL_GARAGE;
        const bridgeZ = G.sz + G.rCenter;
        // Rooftop Lookout Deck & Top Exit Bridge (y = 14.4m)
        if (currentY >= G.topY - 1.7) {
          const onRoofDeck = x >= G.deckMinX - 0.5 && x <= G.deckMaxX + 0.5 && z >= G.deckMinZ - 0.5 && z <= G.deckMaxZ + 0.5;
          const onExitBridge = x >= G.sx - 1.0 && x <= G.deckMinX + 0.5 && Math.abs(z - bridgeZ) <= G.halfW + 0.5;
          if (onRoofDeck || onExitBridge) {
            return {
              height: G.topY,
              slopePitch: 0,
              surfaceType: "BRIDGE",
              onRoad: true,
              overWater: false,
              inTunnel: false,
              hitWall: false,
              zone: "METRO SKYLINE ROOFTOP DECK",
            };
          }
        }

        // Helical Spiral Ramp (1.75 turns from y = 0 -> 14.4m)
        const sdx = x - G.sx;
        const sdz = z - G.sz;
        const sr = Math.hypot(sdx, sdz);
        if (sr >= G.rCenter - G.halfW - 0.5 && sr <= G.rCenter + G.halfW + 0.5) {
          let ang = Math.atan2(-sdz, sdx);
          if (ang < 0) ang += Math.PI * 2;
          const totalAngle = G.turns * Math.PI * 2;
          const dhds = G.topY / (totalAngle * G.rCenter);
          const tx = -Math.sin(ang);
          const tz = -Math.cos(ang);
          const slopePitch = Math.atan(dhds * (tx * carFX + tz * carFZ));

          const h2 = ang <= 1.5 * Math.PI + 0.1 ? ((ang + Math.PI * 2) / totalAngle) * G.topY : -999;
          const h1 = (ang / totalAngle) * G.topY;

          if (h2 > 0 && currentY >= h2 - 1.55) {
            return { height: h2, slopePitch, surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false, zone: "METRO SPIRAL GARAGE" };
          }
          if (currentY >= h1 - 1.55) {
            return { height: h1, slopePitch, surfaceType: "BRIDGE", onRoad: true, overWater: false, inTunnel: false, hitWall: false, zone: "METRO SPIRAL GARAGE" };
          }
        }

        // Ground Entry Apron & Under-Deck Parking Lot (y = 0)
        const onEntry = Math.abs(x - (G.sx + G.rCenter)) <= 5.5 && z >= G.sz - 2 && z <= -246;
        const onGroundLot = x >= G.deckMinX && x <= G.deckMaxX && z >= G.deckMinZ && z <= G.deckMaxZ;
        if (onEntry || onGroundLot) {
          return { height: 0.0, slopePitch: 0, surfaceType: "ROAD", onRoad: true, overWater: false, inTunnel: false, hitWall: false, zone: "METRO SPIRAL GARAGE" };
        }
      }

      // 5D) Drive-Through Car Wash & Drive-In Tire Garage Concrete Aprons
      for (let i = 0; i < carWashZones.length; i++) {
        const cw = carWashZones[i];
        if (x >= cw.apronMinX && x <= cw.apronMaxX && z >= cw.apronMinZ && z <= cw.apronMaxZ && currentY < 4.0) {
          return { height: 0.0, slopePitch: 0, surfaceType: "ROAD", onRoad: true, overWater: false, inTunnel: false, hitWall: false, zone: cw.name };
        }
      }
      for (let i = 0; i < tireGarageZones.length; i++) {
        const tg = tireGarageZones[i];
        if (x >= tg.apronMinX && x <= tg.apronMaxX && z >= tg.apronMinZ && z <= tg.apronMaxZ && currentY < 4.5) {
          return { height: 0.0, slopePitch: 0, surfaceType: "ROAD", onRoad: true, overWater: false, inTunnel: false, hitWall: false, zone: tg.name };
        }
      }

      // 6) Alpine Ridge Tunnel
      if (Math.abs(x - TUNNEL.x) <= TUNNEL.halfW + 1.8 && z <= TUNNEL.startZ && z >= TUNNEL.endZ) {
        return { height: 0.0, slopePitch: 0, surfaceType: "TUNNEL", onRoad: true, overWater: false, inTunnel: true, hitWall: false };
      }

      const onLand = isOnIslandLand(x, z);
      const flatRoadHit = getFlatRoadAt(x, z);
      const onFlatOverpass = flatRoadHit !== null;
      const hasGroundSupport = onLand || onFlatOverpass;
      const circuitProg = onLand ? circuitData.getTrackProgress(x, z) : { onTarmac: false };
      const onCircuit = circuitProg.onTarmac;
      const onRoad = hasGroundSupport && (onCircuit || onFlatOverpass || Boolean(groundCustomHit));
      const onSidewalk = hasGroundSupport && !onRoad && isOnSidewalk(x, z);
      let bestH = onSidewalk ? 0.16 : hasGroundSupport ? 0.0 : -0.82;
      let slopePitch = 0;
      let hitWall = false;
      let onRamp = false;

      for (let i = 0; i < ramps.length; i++) {
        const r = ramps[i];
        const dx = x - r.x;
        const dz = z - r.z;
        const cosA = Math.cos(r.angleY);
        const sinA = Math.sin(r.angleY);
        const lx = dx * cosA - dz * sinA;
        const lz = dx * sinA + dz * cosA;
        if (Math.abs(lx) <= r.width * 0.5 + 0.5 && Math.abs(lz) <= r.length * 0.5 + 0.4) {
          const t = THREE.MathUtils.clamp((r.length * 0.5 - lz) / r.length, 0, 1);
          const rampH = t * r.height;
          if (rampH - currentY > 1.25) {
            hitWall = true;
          } else if (rampH > bestH) {
            bestH = rampH;
            onRamp = true;
            const rfx = -Math.sin(r.angleY);
            const rfz = -Math.cos(r.angleY);
            slopePitch = Math.atan2(r.height, r.length) * (rfx * carFX + rfz * carFZ);
          }
        }
      }

      if (groundCustomHit && !onRamp) return groundCustomHit;

      return {
        height: bestH,
        slopePitch,
        surfaceType: !hasGroundSupport && !onRamp
          ? "WATER"
          : onCircuit
          ? "CIRCUIT"
          : onRoad || onRamp
          ? (flatRoadHit && flatRoadHit.surfaceType ? flatRoadHit.surfaceType : "ROAD")
          : onSidewalk
          ? "SIDEWALK"
          : "GRASS",
        onRoad: onRoad || onRamp || onSidewalk,
        overWater: !hasGroundSupport && !onRamp,
        inTunnel: false,
        hitWall,
        isJumpRamp: onRamp,
      };
    }

    const CELL = 80;
    const spatialGrid = new Map();
    colliders.forEach((c) => {
      const minCX = Math.floor(c.minX / CELL);
      const maxCX = Math.floor(c.maxX / CELL);
      const minCZ = Math.floor(c.minZ / CELL);
      const maxCZ = Math.floor(c.maxZ / CELL);
      for (let gx = minCX; gx <= maxCX; gx++) {
        for (let gz = minCZ; gz <= maxCZ; gz++) {
          const key = `${gx},${gz}`;
          if (!spatialGrid.has(key)) spatialGrid.set(key, []);
          spatialGrid.get(key).push(c);
        }
      }
    });

    let colliderQueryStamp = 0;
    const nearbyColliderScratch = [];

    function getNearbyColliders(x, z) {
      const gx = Math.floor(x / CELL);
      const gz = Math.floor(z / CELL);
      const stamp = ++colliderQueryStamp;
      nearbyColliderScratch.length = 0;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const list = spatialGrid.get(`${gx + dx},${gz + dz}`);
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const c = list[i];
            if (c._qStamp !== stamp) {
              c._qStamp = stamp;
              nearbyColliderScratch.push(c);
            }
          }
        }
      }
      return nearbyColliderScratch;
    }

    function findNearestGpsNode(x, z, refY = null) {
      let bestId = 0;
      let bestScore = Infinity;
      const hasY = typeof refY === "number" && isFinite(refY);
      for (let i = 0; i < gpsNodes.length; i++) {
        const n = gpsNodes[i];
        const d2d = Math.hypot(n.x - x, n.z - z);
        const dy = hasY ? Math.abs((n.y || 0) - refY) : 0;
        const layerPenalty = dy > 4.5 ? dy * 22 : 0;
        const score = d2d + layerPenalty;
        if (score < bestScore) {
          bestScore = score;
          bestId = i;
        }
      }
      return bestId;
    }

    function computeGPSRoute(startX, startZ, goalX, goalZ, startY = null, goalY = null) {
      ensureGpsNodeLayers();
      const sId = findNearestGpsNode(startX, startZ, startY);
      const gId = findNearestGpsNode(goalX, goalZ, goalY);

      const gScore = new Float64Array(gpsNodes.length).fill(Infinity);
      const fScore = new Float64Array(gpsNodes.length).fill(Infinity);
      const cameFrom = new Int32Array(gpsNodes.length).fill(-1);
      const closed = new Uint8Array(gpsNodes.length);
      const open = [sId];

      gScore[sId] = 0;
      fScore[sId] = Math.hypot(gpsNodes[gId].x - gpsNodes[sId].x, gpsNodes[gId].z - gpsNodes[sId].z);

      while (open.length > 0) {
        let bestIdx = 0;
        for (let i = 1; i < open.length; i++) {
          if (fScore[open[i]] < fScore[open[bestIdx]]) bestIdx = i;
        }
        const cur = open.splice(bestIdx, 1)[0];
        if (cur === gId) break;
        if (closed[cur]) continue;
        closed[cur] = 1;

        const edges = gpsAdj.get(cur) || [];
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          if (closed[e.to]) continue;
          const tentative = gScore[cur] + e.cost;
          if (tentative < gScore[e.to]) {
            cameFrom[e.to] = cur;
            gScore[e.to] = tentative;
            fScore[e.to] = tentative + Math.hypot(gpsNodes[gId].x - gpsNodes[e.to].x, gpsNodes[gId].z - gpsNodes[e.to].z);
            if (!open.includes(e.to)) open.push(e.to);
          }
        }
      }

      const path = [];
      let trace = gId;
      while (trace !== -1) {
        const gn = gpsNodes[trace];
        path.push({ x: gn.x, z: gn.z, y: gn.y || 0, layer: gn.layer || "ground" });
        if (trace === sId) break;
        trace = cameFrom[trace];
      }
      path.reverse();

      if (path.length >= 2) {
        const d01 = Math.hypot(path[1].x - path[0].x, path[1].z - path[0].z);
        const dP1 = Math.hypot(path[1].x - startX, path[1].z - startZ);
        const sameLayer = typeof startY !== "number" || Math.abs((path[0].y || 0) - startY) < 6.0;
        if (sameLayer && dP1 < d01 && Math.hypot(path[0].x - startX, path[0].z - startZ) < d01) {
          path.shift();
        }
      }

      if (!path.length || Math.hypot(path[path.length - 1].x - goalX, path[path.length - 1].z - goalZ) > 8) {
        const gy = typeof goalY === "number" && isFinite(goalY) ? goalY : 0;
        path.push({ x: goalX, z: goalZ, y: gy, layer: gy > 4.5 ? "elevated" : gy < -3 ? "tunnel" : "ground" });
      }
      return path;
    }

    // =========================================================================
    // 14. SMOOTH SCULPTED AI TRAFFIC (6 CITIES & SKYWAYS — GP CIRCUIT CLEAR!)
    // =========================================================================
    const trafficGroup = new THREE.Group();
    scene.add(trafficGroup);
    const trafficCars = [];

    const aiGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.88, roughness: 0.12 });
    const aiTireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    const aiRimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
    const aiHeadlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8d6, emissiveIntensity: 3.4 });
    const aiTailIdleMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff1e1e, emissiveIntensity: 0.85 });
    const aiTailBrakeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xff2222, emissiveIntensity: 3.9 });
    const aiHeadBeamMat = createSoftBeamMaterial(0xfff4d0, 0.12);
    const aiHeadBeams = [];
    let aiBeamsGlobalOn = false;

    const aiWheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14);
    aiWheelGeo.rotateZ(Math.PI / 2);
    const aiHubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10);
    aiHubGeo.rotateZ(Math.PI / 2);
    const aiBeamGeo = new THREE.ConeGeometry(1.5, 9.5, 12, 1, true);
    aiBeamGeo.rotateX(Math.PI / 2);

    function makeRoundedBodyGeo(pointsFn, width, bevel = 0.11) {
      const s = new THREE.Shape();
      pointsFn(s);
      s.closePath();
      const core = Math.max(0.1, width - bevel * 2);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: core,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
        curveSegments: 8,
      });
      geo.translate(0, 0, -core * 0.5);
      geo.rotateY(-Math.PI / 2);
      geo.computeVertexNormals();
      return geo;
    }

    const aiBodyCache = {
      sedan: makeRoundedBodyGeo((s) => {
        s.moveTo(-2.12, 0.32); s.quadraticCurveTo(-2.05, 0.72, -1.05, 0.82);
        s.lineTo(1.92, 0.86); s.quadraticCurveTo(2.14, 0.74, 2.10, 0.34);
      }, 1.94, 0.11),
      sedanCab: makeRoundedBodyGeo((s) => {
        s.moveTo(-0.96, 0.78); s.quadraticCurveTo(-0.42, 1.36, 0.22, 1.36);
        s.quadraticCurveTo(0.88, 1.34, 1.44, 0.82);
      }, 1.62, 0.08),
      coupe: makeRoundedBodyGeo((s) => {
        s.moveTo(-2.18, 0.28); s.quadraticCurveTo(-2.08, 0.62, -1.12, 0.72);
        s.lineTo(1.98, 0.78); s.quadraticCurveTo(2.18, 0.66, 2.15, 0.30);
      }, 2.04, 0.12),
      coupeCab: makeRoundedBodyGeo((s) => {
        s.moveTo(-0.92, 0.70); s.quadraticCurveTo(-0.28, 1.20, 0.32, 1.18);
        s.quadraticCurveTo(1.06, 1.14, 1.66, 0.74);
      }, 1.60, 0.09),
      hatch: makeRoundedBodyGeo((s) => {
        s.moveTo(-1.84, 0.32); s.quadraticCurveTo(-1.76, 0.74, -0.88, 0.84);
        s.quadraticCurveTo(-0.38, 1.38, 0.22, 1.40); s.lineTo(1.32, 1.36);
        s.quadraticCurveTo(1.82, 1.18, 1.84, 0.36);
      }, 1.82, 0.11),
      suv: makeRoundedBodyGeo((s) => {
        s.moveTo(-2.28, 0.38); s.quadraticCurveTo(-2.22, 0.94, -1.08, 1.02);
        s.quadraticCurveTo(-0.74, 1.68, -0.22, 1.70); s.lineTo(1.86, 1.68);
        s.quadraticCurveTo(2.26, 1.56, 2.28, 0.42);
      }, 2.04, 0.12),
      van: makeRoundedBodyGeo((s) => {
        s.moveTo(-2.40, 0.40); s.quadraticCurveTo(-2.32, 1.24, -1.52, 1.88);
        s.lineTo(2.24, 1.88); s.quadraticCurveTo(2.42, 1.74, 2.40, 0.42);
      }, 2.02, 0.11),
      bus: makeRoundedBodyGeo((s) => {
        s.moveTo(-4.15, 0.44);
        s.quadraticCurveTo(-4.12, 1.65, -3.72, 2.68);
        s.quadraticCurveTo(-3.45, 2.86, -2.90, 2.88);
        s.lineTo(3.75, 2.88);
        s.quadraticCurveTo(4.18, 2.84, 4.18, 2.38);
        s.lineTo(4.16, 0.48);
      }, 2.38, 0.13),
    };

    const aiShadowTex = (() => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d");
      const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
      g.addColorStop(0.0, "rgba(0, 0, 0, 0.72)");
      g.addColorStop(0.62, "rgba(0, 0, 0, 0.46)");
      g.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
    const aiShadowMat = new THREE.MeshBasicMaterial({
      map: aiShadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    const aiShadowGeo = new THREE.PlaneGeometry(1, 1);
    aiShadowGeo.rotateX(-Math.PI / 2);

    const aiPalette = [
      0xf59e0b, 0xf8fafc, 0x3b82f6, 0x94a3b8, 0x10b981,
      0xef4444, 0x8b5cf6, 0x334155, 0xf97316, 0x06b6d4,
    ];

    const AI_CLASS_MASS = {
      hatchback: 1180, coupe: 1440, sedan: 1560, taxi: 1620,
      suv: 2180, van: 2520, truck: 6200, bus: 9800,
    };

    const aiPaintMatCache = new Map();
    function getAiPaintMat(colorHex) {
      let m = aiPaintMatCache.get(colorHex);
      if (!m) {
        m = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.62, roughness: 0.24 });
        aiPaintMatCache.set(colorHex, m);
      }
      return m;
    }
    const aiBusPaintMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.38, roughness: 0.28 });
    const aiTrimDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 });
    const aiWhiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
    const aiAcPodMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
    const aiCargoMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.58 });
    const aiVanBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38 });
    const aiTaxiPaintMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.3 });
    const aiTaxiSignMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.2 });

    const aiSharedGeos = {
      busStripe: new THREE.BoxGeometry(2.43, 0.28, 8.1),
      busWinBand: new THREE.BoxGeometry(2.44, 0.88, 7.25),
      busFrontGlass: new THREE.BoxGeometry(2.16, 1.1, 0.14),
      busBumper: new THREE.BoxGeometry(2.44, 0.34, 0.22),
      busAcPod: new THREE.BoxGeometry(1.55, 0.26, 2.1),
      truckCab: new THREE.BoxGeometry(2.15, 1.55, 1.85),
      truckCargo: new THREE.BoxGeometry(2.26, 2.25, 4.15),
      vanWs: new THREE.BoxGeometry(1.76, 0.56, 0.14),
      suvWin: new THREE.BoxGeometry(1.86, 0.54, 2.6),
      hatchWin: new THREE.BoxGeometry(1.66, 0.44, 1.88),
      taxiSign: new THREE.BoxGeometry(0.68, 0.20, 0.24),
      headlight: new THREE.BoxGeometry(0.36, 0.14, 0.08),
      taillight: new THREE.BoxGeometry(0.4, 0.14, 0.08),
    };

    function createAIVehicle(type, colorHex) {
      const g = new THREE.Group();
      const paintMat = getAiPaintMat(colorHex);
      const shadowMeshes = [];
      const tailMeshes = [];
      let len = 4.3, w = 1.98;

      if (type === "hk_bus") {
        len = 9.4; w = 2.46;
        const ddMat = getAiPaintMat(colorHex);
        const lower = new THREE.Mesh(aiSharedGeos.hkBusLower || (aiSharedGeos.hkBusLower = new THREE.BoxGeometry(2.44, 1.9, 9.2)), ddMat);
        lower.position.set(0, 1.32, 0); lower.castShadow = true; shadowMeshes.push(lower); g.add(lower);
        const upper = new THREE.Mesh(aiSharedGeos.hkBusUpper || (aiSharedGeos.hkBusUpper = new THREE.BoxGeometry(2.40, 1.78, 9.0)), ddMat);
        upper.position.set(0, 3.14, 0); upper.castShadow = true; shadowMeshes.push(upper); g.add(upper);
        const winLow = new THREE.Mesh(aiSharedGeos.hkBusWinLow || (aiSharedGeos.hkBusWinLow = new THREE.BoxGeometry(2.47, 0.85, 8.2)), aiGlassMat);
        winLow.position.set(0, 1.52, -0.15); g.add(winLow);
        const winUp = new THREE.Mesh(aiSharedGeos.hkBusWinUp || (aiSharedGeos.hkBusWinUp = new THREE.BoxGeometry(2.44, 0.94, 8.5)), aiGlassMat);
        winUp.position.set(0, 3.24, -0.1); g.add(winUp);
        const destLed = new THREE.Mesh(aiSharedGeos.hkBusLed || (aiSharedGeos.hkBusLed = new THREE.BoxGeometry(1.6, 0.34, 0.12)), aiTaxiSignMat);
        destLed.position.set(0, 2.38, -4.55); g.add(destLed);
      } else if (type === "bus") {
        len = 8.4; w = 2.4;
        const body = new THREE.Mesh(aiBodyCache.bus, aiBusPaintMat);
        body.castShadow = true;
        shadowMeshes.push(body);
        g.add(body);
        const stripe = new THREE.Mesh(aiSharedGeos.busStripe, aiWhiteStripeMat);
        stripe.position.y = 1.12;
        g.add(stripe);
        const winBand = new THREE.Mesh(aiSharedGeos.busWinBand, aiGlassMat);
        winBand.position.set(0, 2.02, -0.05);
        g.add(winBand);
        const frontGlass = new THREE.Mesh(aiSharedGeos.busFrontGlass, aiGlassMat);
        frontGlass.position.set(0, 2.0, -len * 0.5 + 0.16);
        frontGlass.rotation.x = -0.14;
        g.add(frontGlass);
        [-len * 0.5 + 0.04, len * 0.5 - 0.04].forEach((bz) => {
          const bumper = new THREE.Mesh(aiSharedGeos.busBumper, aiTrimDarkMat);
          bumper.position.set(0, 0.52, bz);
          g.add(bumper);
        });
        [-1.3, 1.6].forEach((az) => {
          const acPod = new THREE.Mesh(aiSharedGeos.busAcPod, aiAcPodMat);
          acPod.position.set(0, 3.01, az);
          g.add(acPod);
        });
      } else if (type === "truck") {
        len = 6.2; w = 2.25;
        const cab = new THREE.Mesh(aiSharedGeos.truckCab, paintMat);
        cab.position.set(0, 1.2, -2.05);
        cab.castShadow = true;
        shadowMeshes.push(cab);
        g.add(cab);
        const cargo = new THREE.Mesh(aiSharedGeos.truckCargo, aiCargoMat);
        cargo.position.set(0, 1.65, 1.0);
        cargo.castShadow = true;
        shadowMeshes.push(cargo);
        g.add(cargo);
      } else if (type === "van") {
        len = 4.9; w = 2.05;
        const body = new THREE.Mesh(aiBodyCache.van, aiVanBodyMat);
        body.castShadow = true;
        shadowMeshes.push(body);
        g.add(body);
        const ws = new THREE.Mesh(aiSharedGeos.vanWs, aiGlassMat);
        ws.position.set(0, 1.48, -2.14);
        ws.rotation.x = -0.42;
        g.add(ws);
      } else if (type === "suv") {
        len = 4.65; w = 2.08;
        const body = new THREE.Mesh(aiBodyCache.suv, paintMat);
        body.castShadow = true;
        shadowMeshes.push(body);
        g.add(body);
        const win = new THREE.Mesh(aiSharedGeos.suvWin, aiGlassMat);
        win.position.set(0, 1.36, 0.38);
        g.add(win);
      } else if (type === "coupe") {
        len = 4.4; w = 2.08;
        const body = new THREE.Mesh(aiBodyCache.coupe, paintMat);
        body.castShadow = true;
        shadowMeshes.push(body);
        g.add(body);
        g.add(new THREE.Mesh(aiBodyCache.coupeCab, aiGlassMat));
      } else if (type === "hatchback") {
        len = 3.75; w = 1.86;
        const body = new THREE.Mesh(aiBodyCache.hatch, paintMat);
        body.castShadow = true;
        shadowMeshes.push(body);
        g.add(body);
        const win = new THREE.Mesh(aiSharedGeos.hatchWin, aiGlassMat);
        win.position.set(0, 1.12, 0.25);
        g.add(win);
      } else {
        const isTaxi = type === "taxi" || type === "hk_taxi";
        const bodyMat = type === "hk_taxi" ? getAiPaintMat(0xc81e1e) : isTaxi ? aiTaxiPaintMat : paintMat;
        const body = new THREE.Mesh(aiBodyCache.sedan, bodyMat);
        body.castShadow = true;
        shadowMeshes.push(body);
        g.add(body);
        g.add(new THREE.Mesh(aiBodyCache.sedanCab, aiGlassMat));
        if (type === "hk_taxi") {
          const silverRoof = new THREE.Mesh(aiSharedGeos.hkTaxiRoof || (aiSharedGeos.hkTaxiRoof = new THREE.BoxGeometry(1.52, 0.14, 1.92)), aiRimMat);
          silverRoof.position.set(0, 1.38, 0.1);
          g.add(silverRoof);
        }
        if (isTaxi) {
          const sign = new THREE.Mesh(aiSharedGeos.taxiSign, aiTaxiSignMat);
          sign.position.set(0, 1.50, 0.08);
          g.add(sign);
        }
      }

      const wheels = [];
      const wz = len * 0.31, wx = w * 0.49;
      [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(([px, pz]) => {
        const wh = new THREE.Mesh(aiWheelGeo, aiTireMat);
        const hub = new THREE.Mesh(aiHubGeo, aiRimMat);
        hub.updateMatrix();
        hub.matrixAutoUpdate = false;
        wh.add(hub);
        wh.position.set(px, 0.38, pz);
        g.add(wh);
        wheels.push(wh);
      });

      const halfL = len * 0.5;
      const halfW = w * 0.5;
      [-0.64, 0.64].forEach((lx) => {
        const hl = new THREE.Mesh(aiSharedGeos.headlight, aiHeadlightMat);
        hl.position.set(lx, 0.66, -halfL - 0.01);
        g.add(hl);
      });

      const beam = new THREE.Mesh(aiBeamGeo, aiHeadBeamMat);
      beam.position.set(0, 0.52, -halfL - 4.75);
      beam.rotation.x = -0.06;
      g.add(beam);
      aiHeadBeams.push(beam);

      [-0.64, 0.64].forEach((lx) => {
        const tl = new THREE.Mesh(aiSharedGeos.taillight, aiTailIdleMat);
        tl.position.set(lx, 0.68, halfL + 0.01);
        g.add(tl);
        tailMeshes.push(tl);
      });

      // Soft ambient-occlusion shadow pad grounds every AI vehicle on streets, skyways & elevated bridges
      const contactShadow = new THREE.Mesh(aiShadowGeo, aiShadowMat);
      contactShadow.position.set(0, 0.072, 0);
      contactShadow.scale.set(w * 1.24, 1, len * 1.14);
      g.add(contactShadow);

      const wheelSet = new Set(wheels);
      for (let c = 0; c < g.children.length; c++) {
        const ch = g.children[c];
        if (!wheelSet.has(ch)) {
          ch.updateMatrix();
          ch.matrixAutoUpdate = false;
        }
      }

      trafficGroup.add(g);
      return {
        group: g,
        wheels,
        tailMeshes,
        shadowMeshes,
        beam,
        halfW,
        halfL,
        mass: AI_CLASS_MASS[type] || 1600,
        radius: Math.hypot(halfW, halfL),
      };
    }

    const AI_MIST_MAX = 48;
    const aiMistPool = [];
    const aiMistGeo = new THREE.SphereGeometry(0.42, 6, 6);
    for (let i = 0; i < AI_MIST_MAX; i++) {
      const m = new THREE.Mesh(
        aiMistGeo,
        new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.2, depthWrite: false })
      );
      m.visible = false;
      scene.add(m);
      aiMistPool.push({ mesh: m, life: 0, maxLife: 0.4, vx: 0, vy: 0, vz: 0 });
    }
    let aiMistIdx = 0;

    function spawnAiMist(x, y, z) {
      const p = aiMistPool[aiMistIdx];
      aiMistIdx = (aiMistIdx + 1) % AI_MIST_MAX;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(0.5);
      p.mesh.material.opacity = 0.2;
      p.mesh.visible = true;
      p.life = p.maxLife;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = 1.0 + Math.random() * 0.7;
      p.vz = (Math.random() - 0.5) * 1.4;
    }

    const curveWaypoints = [];
    for (let i = 0; i <= 10; i++) {
      const ang = -Math.PI * 0.5 + (i / 10) * (Math.PI * 0.5);
      curveWaypoints.push([
        VIADUCT.curveCX + Math.cos(ang) * VIADUCT.curveR,
        VIADUCT.curveCZ + Math.sin(ang) * VIADUCT.curveR,
      ]);
    }

    const ROUTES = [
      [
        [0, 0], [0, -340], [0, -880], [0, -1140], [580, -1140],
        ...curveWaypoints,
        [1280, -500], [1280, 0], [960, 0], [320, 0],
      ],
      [[-260, -240], [220, -240], [220, 260], [-260, 260]],
      [[1080, -280], [1540, -280], [1540, 0], [1280, 0], [1280, 260], [1080, 260], [1080, -108], [1103, -117], [1112, -140], [1103, -163], [1080, -172]],
      [[-300, -1340], [340, -1340], [340, -1020], [-300, -1020]],
      [[-320, 720], [340, 720], [340, 1400], [-320, 1400]],
      [[0, 0], [0, 380], [0, 640], [0, 720], [340, 720], [340, 0], [960, 0], [1280, 0], [1280, 260], [1080, 260], [1080, 0], [320, 0]],
      [[-1080, 60], [220, 60], [220, 260], [0, 260], [0, 720], [-1080, 720]],
      [[1280, -1380], [1760, -1380], [1760, -840], [1280, -840]],
      [[-72, -240], [-72, 1200], [0, 1200], [0, -240]],
      [[0, 1400], [0, 2220], [-860, 2220], [-860, 720], [0, 720]],
      [[1540, 0], [2860, 0], [2860, -960], [1760, -960], [1760, -840], [1520, -840], [1520, -960], [2440, -960], [2440, 685], [1280, 685], [1280, 0]],
      [[-2080, 280], [-860, 280], [-860, 720], [-2080, 720]],
      [[-620, -60], [-620, -2460], [1280, -2460], [1280, -2160], [400, -2160], [400, -1140], [0, -1140], [0, -880], [0, -340], [0, 720], [-620, 720]],
    ];

    function buildSmoothLaneLoop(rawPts, reverse, laneOffset) {
      const pts = reverse ? [...rawPts].reverse() : [...rawPts];
      const n = pts.length;

      const offsetPts = [];
      for (let i = 0; i < n; i++) {
        const pPrev = pts[(i - 1 + n) % n];
        const pCur = pts[i];
        const pNext = pts[(i + 1) % n];

        const d1x = pCur[0] - pPrev[0], d1z = pCur[1] - pPrev[1];
        const l1 = Math.hypot(d1x, d1z) || 1;
        const n1x = -d1z / l1, n1z = d1x / l1;

        const d2x = pNext[0] - pCur[0], d2z = pNext[1] - pCur[1];
        const l2 = Math.hypot(d2x, d2z) || 1;
        const n2x = -d2z / l2, n2z = d2x / l2;

        const det = d1x * d2z - d1z * d2x;
        if (Math.abs(det) < 0.001 * l1 * l2) {
          offsetPts.push([pCur[0] + (n1x + n2x) * 0.5 * laneOffset, pCur[1] + (n1z + n2z) * 0.5 * laneOffset]);
        } else {
          const ax = pCur[0] + n1x * laneOffset, az = pCur[1] + n1z * laneOffset;
          const bx = pCur[0] + n2x * laneOffset, bz = pCur[1] + n2z * laneOffset;
          const t = ((bx - ax) * d2z - (bz - az) * d2x) / det;
          const clampedT = THREE.MathUtils.clamp(t, -25 / l1, 25 / l1);
          offsetPts.push([ax + d1x * clampedT, az + d1z * clampedT]);
        }
      }

      const smoothPts = [];
      for (let i = 0; i < n; i++) {
        const prev = offsetPts[(i - 1 + n) % n];
        const cur = offsetPts[i];
        const next = offsetPts[(i + 1) % n];

        const v1x = prev[0] - cur[0], v1z = prev[1] - cur[1];
        const v2x = next[0] - cur[0], v2z = next[1] - cur[1];
        const l1 = Math.hypot(v1x, v1z);
        const l2 = Math.hypot(v2x, v2z);
        if (l1 < 0.5 || l2 < 0.5) continue;

        const cosAng = (v1x * v2x + v1z * v2z) / (l1 * l2);
        if (cosAng > -0.92) {
          const trim = Math.min(11.0, l1 * 0.32, l2 * 0.32);
          const pA = [cur[0] + (v1x / l1) * trim, cur[1] + (v1z / l1) * trim];
          const pB = [cur[0] + (v2x / l2) * trim, cur[1] + (v2z / l2) * trim];
          const steps = 5;
          for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const mu = 1 - u;
            smoothPts.push([
              mu * mu * pA[0] + 2 * mu * u * cur[0] + u * u * pB[0],
              mu * mu * pA[1] + 2 * mu * u * cur[1] + u * u * pB[1],
            ]);
          }
        } else {
          smoothPts.push(cur);
        }
      }

      const segs = [];
      let totalLen = 0;
      for (let i = 0; i < smoothPts.length; i++) {
        const a = smoothPts[i];
        const b = smoothPts[(i + 1) % smoothPts.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 0.4) continue;
        segs.push({ x1: a[0], z1: a[1], dx, dz, len, startDist: totalLen, heading: Math.atan2(-dx, -dz) });
        totalLen += len;
      }
      return { segs, totalLen };
    }

    function sampleLoopPos(loopData, dist) {
      const d = ((dist % loopData.totalLen) + loopData.totalLen) % loopData.totalLen;
      for (let i = 0; i < loopData.segs.length; i++) {
        const s = loopData.segs[i];
        if (d <= s.startDist + s.len || i === loopData.segs.length - 1) {
          const t = THREE.MathUtils.clamp((d - s.startDist) / s.len, 0, 1);
          return { x: s.x1 + s.dx * t, z: s.z1 + s.dz * t, heading: s.heading };
        }
      }
      return { x: 0, z: 0, heading: 0 };
    }

    const compiledLoops = [
      { loop: buildSmoothLaneLoop(ROUTES[0], false, 3.2), count: 18, probeY: 26 },
      { loop: buildSmoothLaneLoop(ROUTES[0], false, 7.2), count: 16, probeY: 26 },
      { loop: buildSmoothLaneLoop(ROUTES[0], true, 3.2), count: 18, probeY: 26 },
      { loop: buildSmoothLaneLoop(ROUTES[0], true, 7.2), count: 16, probeY: 26 },
      { loop: buildSmoothLaneLoop(ROUTES[1], false, 3.8), count: 14, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[1], true, 3.8), count: 12, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[2], false, 3.8), count: 12, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[2], true, 3.8), count: 10, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[3], false, 3.8), count: 12, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[4], false, 3.8), count: 16, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[4], true, 3.8), count: 14, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[5], false, 3.6), count: 14, probeY: 26 },
      { loop: buildSmoothLaneLoop(ROUTES[6], false, 3.4), count: 16, probeY: 13.5 },
      { loop: buildSmoothLaneLoop(ROUTES[7], false, 3.8), count: 14, probeY: 1.5 },
      { loop: buildSmoothLaneLoop(ROUTES[8], false, 3.2), count: 14, probeY: 24 },
      { loop: buildSmoothLaneLoop(ROUTES[9], false, 3.8), count: 16, probeY: 28 },
      { loop: buildSmoothLaneLoop(ROUTES[10], false, 3.8), count: 18, probeY: 24 },
      { loop: buildSmoothLaneLoop(ROUTES[11], false, 3.8), count: 16, probeY: 22 },
      { loop: buildSmoothLaneLoop(ROUTES[12], false, 3.8), count: 18, probeY: 30 },
      { loop: buildSmoothLaneLoop([[7480, 1960], [8040, 1960], [8040, 2380], [7480, 2380]], false, 3.8), count: 18, probeY: 1.5 },
      { loop: buildSmoothLaneLoop([[7680, 180], [7704, 365], [7739, 645], [7779, 960], [7825, 1320], [8040, 1320], [8040, 1120], [7896, 1120], [7834, 680], [7760, 180]], false, 4.4), count: 24, probeY: 1.5 },
      { loop: buildSmoothLaneLoop([[7825, 1320], [7779, 960], [7739, 645], [7704, 365], [7680, 180], [7595, 180], [7668, 680], [7732, 1120], [7480, 1120], [7480, 1320]], false, 4.4), count: 22, probeY: 1.5 },
      { loop: buildSmoothLaneLoop([[5240, 1120], [7480, 1120], [7480, 1960], [8040, 1960], [8040, 1320], [7825, 1320], [7731, 580], [7680, 180], [7760, 180], [7760, -1360], [8520, -1360], [8520, 180], [8720, 180], [8720, 1120]], false, 3.8), count: 22, probeY: 34 },
    ];

    compiledLoops.forEach(({ loop, count, probeY }, loopIdx) => {
      const isOuterSlowLane = loopIdx === 1 || loopIdx === 3;
      const isCityBusLoop = (loopIdx >= 4 && loopIdx <= 10) || loopIdx >= 19;
      for (let i = 0; i < count; i++) {
        const r = rand();
        let type = "sedan";
        const isHKLoop = loopIdx >= 19;
        if (isHKLoop) {
          if (i % 3 === 0) type = "hk_bus";
          else if (i % 3 === 1) type = "hk_taxi";
          else if (r < 0.5) type = "van";
          else type = "sedan";
        } else if (isOuterSlowLane && r < 0.48) type = r < 0.22 ? "truck" : "bus";
        else if (isCityBusLoop && (i % 4 === 0 || r < 0.22)) type = "bus";
        else if (r < 0.24) type = "sedan";
        else if (r < 0.38) type = "taxi";
        else if (r < 0.52) type = "hatchback";
        else if (r < 0.68) type = "suv";
        else if (r < 0.82) type = "coupe";
        else if (r < 0.92) type = "van";
        else type = "truck";

        const hkBusCols = [0xc81e1e, 0xd4a95e, 0xfacc15, 0x059669];
        const colorHex = type === "hk_bus" ? hkBusCols[i % hkBusCols.length] : aiPalette[Math.floor(rand() * aiPalette.length)];
        const built = createAIVehicle(type, colorHex);

        const dist = ((i + 0.15) / count) * loop.totalLen;
        const p = sampleLoopPos(loop, dist);
        const surf = sampleSurface(p.x, p.z, probeY, p.heading);
        const baseSpd =
          type === "bus" || type === "hk_bus" || type === "truck"
            ? 15 + rand() * 3
            : type === "coupe"
            ? 24 + rand() * 5
            : isOuterSlowLane
            ? 17 + rand() * 3.5
            : 20 + rand() * 4.5;

        built.group.position.set(p.x, surf.height, p.z);
        built.group.rotation.y = p.heading;

        trafficCars.push({
          vehicleType: type,
          busStopTimer: 0,
          busStopCooldown: 0,
          lastBusStopIdx: -1,
          mesh: built.group,
          wheels: built.wheels,
          tailMeshes: built.tailMeshes,
          shadowMeshes: built.shadowMeshes,
          beam: built.beam,
          probeY,
          isBraking: false,
          wasFar: false,
          castShadows: true,
          _distSq: 0,
          halfW: built.halfW,
          halfL: built.halfL,
          mass: built.mass,
          radius: built.radius,
          loop,
          loopIdx,
          dist,
          x: p.x,
          y: surf.height,
          z: p.z,
          heading: p.heading,
          pitch: surf.slopePitch,
          roll: 0,
          speed: baseSpd,
          cruiseSpeed: baseSpd,
          knockVx: 0,
          knockVz: 0,
          knockYaw: 0,
          hitRoll: 0,
          hitPitch: 0,
          stunTimer: 0,
          stuckTimer: 0,
          deadlockGrace: 0,
        });
      }
    });

    // =========================================================================
    // 15. HARBOR YACHTS & OCEAN SHIPS (MATCHED TO 3D GERSTNER OCEAN SWELLS)
    // =========================================================================
    const boatsGroup = new THREE.Group();
    scene.add(boatsGroup);
    const boats = [];

    const boatCabinGlowMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 2.3, roughness: 0.2 });
    const navPortMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 3.4 });
    const navStbdMat = new THREE.MeshStandardMaterial({ color: 0x22ff55, emissive: 0x22ff55, emissiveIntensity: 3.4 });
    const navSternMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 3.2 });
    const wakeMatBase = new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });

    function sampleGerstnerWaveHeight(x, z, t, waveStrength) {
      const w1 = Math.sin((0.89 * x + 0.45 * z) * 0.056 + t * 1.18) * 0.34;
      const w2 = Math.sin((0.42 * x + 0.91 * z) * 0.089 + t * 1.48) * 0.24;
      const w3 = Math.sin((-0.74 * x + 0.67 * z) * 0.138 + t * 1.86) * 0.16;
      return (w1 + w2 + w3) * waveStrength * 0.82;
    }

    function createBoat(kind, accentHex) {
      const g = new THREE.Group();
      const hullWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.24 });
      const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.28, metalness: 0.36 });
      const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

      let halfW = 2.0, halfL = 5.5, sternZ = 6.0, mass = 8500;

      if (kind === "ship") {
        halfW = 5.4; halfL = 23.0; sternZ = 24.0; mass = 45000;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.4, 42.0), accentMat);
        hull.position.set(0, 1.8, 0);
        g.add(hull);
        const bow = new THREE.Mesh(new THREE.ConeGeometry(7.4, 10.0, 4), accentMat);
        bow.rotation.x = -Math.PI / 2;
        bow.rotation.y = Math.PI / 4;
        bow.scale.set(1.0, 1.0, 0.42);
        bow.position.set(0, 2.1, -25.5);
        g.add(bow);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(9.2, 7.2, 7.5), hullWhite);
        bridge.position.set(0, 7.2, 14.5);
        g.add(bridge);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1.6, 5.2), boatCabinGlowMat);
        glow.position.set(0, 9.0, 13.8);
        g.add(glow);
        const cCols = [0xdc2626, 0x2563eb, 0xf59e0b];
        for (let r = 0; r < 3; r++) {
          const stack = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.4, 8.2), new THREE.MeshStandardMaterial({ color: cCols[r] }));
          stack.position.set(0, 5.5, -10.5 + r * 9.5);
          g.add(stack);
        }
      } else if (kind === "yacht") {
        halfW = 2.0; halfL = 6.8; sternZ = 7.2; mass = 9500;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.45, 11.2), hullWhite);
        hull.position.set(0, 0.55, 0.5);
        g.add(hull);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.28, 11.0), accentMat);
        stripe.position.set(0, 0.85, 0.5);
        g.add(stripe);
        const bow = new THREE.Mesh(new THREE.ConeGeometry(2.68, 4.4, 4), hullWhite);
        bow.rotation.x = -Math.PI / 2;
        bow.rotation.y = Math.PI / 4;
        bow.scale.set(1.0, 1.0, 0.38);
        bow.position.set(0, 0.65, -7.2);
        g.add(bow);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 6.2), hullWhite);
        cab.position.set(0, 1.98, 0.8);
        g.add(cab);
        const winGlow = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.55, 4.9), boatCabinGlowMat);
        winGlow.position.set(0, 2.1, 0.6);
        g.add(winGlow);
        const topL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), navSternMat);
        topL.position.set(0, 4.8, 0.8);
        g.add(topL);
      } else {
        halfW = 1.3; halfL = 4.2; sternZ = 4.6; mass = 2800;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 6.8), accentMat);
        hull.position.set(0, 0.35, 0.4);
        g.add(hull);
        const bow = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.2, 4), hullWhite);
        bow.rotation.x = -Math.PI / 2;
        bow.rotation.y = Math.PI / 4;
        bow.scale.set(1.0, 1.0, 0.35);
        bow.position.set(0, 0.42, -4.5);
        g.add(bow);
        const ws = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 1.8), darkTrim);
        ws.position.set(0, 0.98, 0);
        ws.rotation.x = -0.3;
        g.add(ws);
      }

      const portL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), navPortMat);
      portL.position.set(-1.5, 1.4, -2.5);
      g.add(portL);
      const stbdL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), navStbdMat);
      stbdL.position.set(1.5, 1.4, -2.5);
      g.add(stbdL);

      const wakeLen = kind === "ship" ? 28 : 11;
      const wakeW = kind === "ship" ? 13 : 4.5;
      const wakeGeo = new THREE.PlaneGeometry(wakeW, wakeLen);
      wakeGeo.rotateX(-Math.PI / 2);
      const wake = new THREE.Mesh(wakeGeo, wakeMatBase.clone());
      wake.position.set(0, 0.06, sternZ + wakeLen * 0.45);
      g.add(wake);

      boatsGroup.add(g);
      return { group: g, wake, halfW, halfL, mass, radius: Math.hypot(halfW, halfL) };
    }

    const boatSpecs = [
      { mode: "patrol", kind: "ship", color: 0x991b1b, axis: "z", fixed: 615, min: -860, max: 520, pos: -240, dir: 1, speed: 12 },
      { mode: "patrol", kind: "ship", color: 0x1e3a8a, axis: "z", fixed: 685, min: -860, max: 520, pos: 260, dir: -1, speed: 11 },
      { mode: "patrol", kind: "yacht", color: 0x0284c7, axis: "z", fixed: 415, min: -680, max: 460, pos: -120, dir: 1, speed: 16 },
      { mode: "patrol", kind: "speedboat", color: 0xf43f5e, axis: "z", fixed: 865, min: -680, max: 460, pos: 180, dir: -1, speed: 24 },
      { mode: "patrol", kind: "yacht", color: 0x06b6d4, axis: "x", fixed: 510, min: 140, max: 1140, pos: 500, dir: 1, speed: 18 },
      { mode: "orbit", kind: "yacht", color: 0x0ea5e9, cx: 1470, cz: 175, rx: 75, rz: 62, speed: 0.26, dir: 1 },
      { mode: "orbit", kind: "speedboat", color: 0xf59e0b, cx: 1470, cz: 175, rx: 46, rz: 38, speed: 0.52, dir: -1 },
      { mode: "orbit", kind: "yacht", color: 0x7c3aed, cx: 740, cz: -720, rx: 160, rz: 130, speed: 0.16, dir: 1 },
      { mode: "orbit", kind: "speedboat", color: 0x10b981, cx: 740, cz: -720, rx: 110, rz: 85, speed: 0.28, dir: -1 },
    ];

    boatSpecs.forEach((s, idx) => {
      const built = createBoat(s.kind, s.color);
      boats.push({
        ...s,
        mesh: built.group,
        wake: built.wake,
        halfW: built.halfW,
        halfL: built.halfL,
        mass: built.mass,
        radius: built.radius,
        angle: idx * 1.1,
        angSpeed: (s.speed || 0.2) * (s.dir || 1),
        phase: idx * 1.5,
        x: s.cx || (s.axis === "x" ? s.pos : s.fixed),
        z: s.cz || (s.axis === "z" ? s.pos : s.fixed),
        heading: 0,
      });
    });

    const nearAiList = [];
    let trafficFrameTick = 0;

    function updateTrafficAndBoats(dt, elapsed, playerCar, waveStrength, roadMoisture, enabled) {
      updateTrafficLights(elapsed, playerCar);

      trafficGroup.visible = enabled;
      boatsGroup.visible = enabled;

      for (let i = 0; i < AI_MIST_MAX; i++) {
        const m = aiMistPool[i];
        if (m.life > 0) {
          m.life -= dt;
          m.mesh.position.x += m.vx * dt;
          m.mesh.position.y += m.vy * dt;
          m.mesh.position.z += m.vz * dt;
          const r = Math.max(0, m.life / m.maxLife);
          m.mesh.scale.setScalar(0.5 + (1 - r) * 1.6);
          m.mesh.material.opacity = r * 0.2;
          if (m.life <= 0) m.mesh.visible = false;
        }
      }

      if (!enabled) return;

      trafficFrameTick++;
      nearAiList.length = 0;

      // Pass 1: Distance classification & lightweight patrol for distant traffic (> 370m)
      for (let i = 0; i < trafficCars.length; i++) {
        const ai = trafficCars[i];
        const dx = ai.x - playerCar.x;
        const dz = ai.z - playerCar.z;
        const distSq = dx * dx + dz * dz;
        ai._distSq = distSq;

        if (distSq > 136900 && ai.stunTimer <= 0) {
          ai.mesh.visible = false;
          ai.wasFar = true;
          if (((trafficFrameTick + i) & 3) === 0) {
            ai.dist += ai.cruiseSpeed * dt * 4;
            const p = sampleLoopPos(ai.loop, ai.dist);
            ai.x = p.x;
            ai.z = p.z;
            ai.heading = p.heading;
          }
          continue;
        }
        nearAiList.push(ai);
      }

      // Pass 2: Full physics, avoidance, surface snapping & visual LOD on near traffic only
      for (let ni = 0; ni < nearAiList.length; ni++) {
        const ai = nearAiList[ni];
        const distSq = ai._distSq;
        ai.mesh.visible = distSq <= 129600;

        const wantShadow = distSq < 9025;
        if (wantShadow !== ai.castShadows) {
          ai.castShadows = wantShadow;
          for (let k = 0; k < ai.shadowMeshes.length; k++) {
            ai.shadowMeshes[k].castShadow = wantShadow;
          }
        }
        ai.beam.visible = aiBeamsGlobalOn && distSq < 19600;

        ai.hitRoll *= Math.exp(-7.5 * dt);
        ai.hitPitch *= Math.exp(-7.5 * dt);

        if (ai.stunTimer > 0) {
          ai.stunTimer -= dt;
          ai.x += ai.knockVx * dt;
          ai.z += ai.knockVz * dt;
          ai.heading += ai.knockYaw * dt;

          ai.knockVx *= Math.exp(-2.8 * dt);
          ai.knockVz *= Math.exp(-2.8 * dt);
          ai.knockYaw *= Math.exp(-3.4 * dt);
          ai.speed = Math.hypot(ai.knockVx, ai.knockVz);

          if (isPointInTunnel(ai.x, ai.z, ai.y)) {
            if (ai.y < -2.0 && ai.x > 1400) ai.x = THREE.MathUtils.clamp(ai.x, 1521.5, 1538.5);
            else ai.x = THREE.MathUtils.clamp(ai.x, -9.2, 9.2);
          } else if (ai.x >= BRIDGE.startX && ai.x <= BRIDGE.endX && Math.abs(ai.z) < 16) {
            ai.z = THREE.MathUtils.clamp(ai.z, -9.2, 9.2);
          }

          const surfStun = sampleSurface(ai.x, ai.z, ai.y + 3.0, ai.heading);
          ai.y = THREE.MathUtils.lerp(ai.y, surfStun.height, Math.min(1, 14 * dt));
          ai.pitch = THREE.MathUtils.lerp(ai.pitch, surfStun.slopePitch, Math.min(1, 8 * dt));

          const flashOn = Math.sin(elapsed * 18) > 0;
          if (flashOn !== ai.isBraking) {
            ai.isBraking = flashOn;
            const tm = flashOn ? aiTailBrakeMat : aiTailIdleMat;
            ai.tailMeshes[0].material = tm;
            ai.tailMeshes[1].material = tm;
          }
          ai.mesh.position.set(ai.x, ai.y, ai.z);
          ai.mesh.rotation.set(ai.pitch + ai.hitPitch, ai.heading, ai.hitRoll, "YXZ");
          continue;
        }

        if (ai.deadlockGrace > 0) ai.deadlockGrace -= dt;

        const fx = -Math.sin(ai.heading);
        const fz = -Math.cos(ai.heading);
        const rx = Math.cos(ai.heading);
        const rz = -Math.sin(ai.heading);

        let targetSpeed = ai.cruiseSpeed;
        let atRedLight = false;
        let blockedByPlayer = false;

        if (ai.vehicleType === "bus" || ai.vehicleType === "hk_bus") {
          if (ai.busStopCooldown > 0) ai.busStopCooldown = Math.max(0, ai.busStopCooldown - dt);
          if (ai.busStopTimer > 0) {
            ai.busStopTimer = Math.max(0, ai.busStopTimer - dt);
            targetSpeed = 0;
            atRedLight = true;
            if (ai.busStopTimer <= 0) ai.busStopCooldown = 14.0;
          } else if (ai.y < 3.0 && ai.busStopCooldown <= 0 && busStopZones.length) {
            for (let bIdx = 0; bIdx < busStopZones.length; bIdx++) {
              if (bIdx === ai.lastBusStopIdx) continue;
              const bs = busStopZones[bIdx];
              const bdx = bs.x - ai.x;
              const bdz = bs.z - ai.z;
              if (Math.abs(bdx) > 30 || Math.abs(bdz) > 30) continue;
              const fwd = bdx * fx + bdz * fz;
              const lat = Math.abs(bdx * rx + bdz * rz);
              if (lat < 14.0 && fwd > -2.5 && fwd < 24.0) {
                atRedLight = true;
                if (fwd <= 4.5) {
                  targetSpeed = 0;
                  ai.busStopTimer = 3.5;
                  ai.lastBusStopIdx = bIdx;
                } else {
                  targetSpeed = Math.min(targetSpeed, ai.cruiseSpeed * THREE.MathUtils.clamp((fwd - 4.5) / 18, 0.12, 1));
                }
                break;
              }
            }
          }
        }

        if (ai.y < 3.0) {
          const isNS = Math.abs(fz) > Math.abs(fx);
          for (let tIdx = 0; tIdx < trafficLights.length; tIdx++) {
            const tl = trafficLights[tIdx];
            const dx = tl.x - ai.x;
            const dz = tl.z - ai.z;
            if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue;

            const fwd = dx * fx + dz * fz;
            const lat = Math.abs(dx * rx + dz * rz);
            if (lat < 9.5 && fwd > tl.stopDist && fwd < tl.stopDist + 24) {
              const sig = isNS ? tl.nsState : tl.ewState;
              if (sig === "RED" || (sig === "YELLOW" && fwd > tl.stopDist + 4.5)) {
                const gapToLine = fwd - tl.stopDist - ai.halfL;
                atRedLight = true;
                if (gapToLine <= 0.8) targetSpeed = 0;
                else targetSpeed = Math.min(targetSpeed, ai.cruiseSpeed * THREE.MathUtils.clamp(gapToLine / 18, 0, 1));
                break;
              }
            }
          }
        }

        const pdx = playerCar.x - ai.x;
        const pdz = playerCar.z - ai.z;
        if (Math.abs(playerCar.y - ai.y) < 3.2) {
          const pFwd = pdx * fx + pdz * fz;
          const pLat = Math.abs(pdx * rx + pdz * rz);
          if (pFwd > 0 && pFwd < 26 && pLat < ai.halfW + 1.55) {
            const pGap = pFwd - ai.halfL - 2.4;
            blockedByPlayer = true;
            if (pGap <= 2.2) targetSpeed = 0;
            else targetSpeed = Math.min(targetSpeed, ai.cruiseSpeed * THREE.MathUtils.clamp((pGap - 2.2) / 18, 0, 1));
          }
        }

        for (let nj = 0; nj < nearAiList.length; nj++) {
          if (ni === nj) continue;
          const o = nearAiList[nj];
          if (Math.abs(o.y - ai.y) > 3.0) continue;

          const odx = o.x - ai.x;
          const odz = o.z - ai.z;
          if (Math.abs(odx) > 28 || Math.abs(odz) > 28) continue;

          const ofx = -Math.sin(o.heading);
          const ofz = -Math.cos(o.heading);
          const align = fx * ofx + fz * ofz;
          if (align < -0.55) continue;

          const oFwd = odx * fx + odz * fz;
          if (oFwd <= 0) continue;
          const oLat = Math.abs(odx * rx + odz * rz);

          if (align > 0.55) {
            if (oLat < ai.halfW + o.halfW + 0.55 && oFwd < 26) {
              const gap = oFwd - ai.halfL - o.halfL;
              if (gap <= 2.6) targetSpeed = 0;
              else targetSpeed = Math.min(targetSpeed, Math.max(0, o.speed + Math.max(0, (gap - 3.2) * 1.15)));
            }
          } else if (ai.deadlockGrace <= 0) {
            if (oFwd < ai.halfL + o.halfW + 10.5 && oLat < o.halfL + ai.halfW + 1.2) {
              const crossGap = oFwd - ai.halfL - o.halfW;
              if (crossGap <= 3.0) targetSpeed = 0;
              else targetSpeed = Math.min(targetSpeed, ai.cruiseSpeed * THREE.MathUtils.clamp((crossGap - 2.5) / 8, 0, 1));
            }
          }
        }

        if (ai.speed < 0.6 && !atRedLight && !blockedByPlayer) {
          ai.stuckTimer += dt;
          if (ai.stuckTimer > 4.5) {
            ai.deadlockGrace = 2.6;
            ai.stuckTimer = 0;
          }
        } else {
          ai.stuckTimer = Math.max(0, ai.stuckTimer - dt * 2);
        }

        const isBraking = targetSpeed < ai.speed - 0.8 || targetSpeed < 0.5;
        ai.speed = THREE.MathUtils.lerp(ai.speed, targetSpeed, 1 - Math.exp(-(isBraking ? 8.5 : 3.2) * dt));
        if (isBraking !== ai.isBraking) {
          ai.isBraking = isBraking;
          const tm = isBraking ? aiTailBrakeMat : aiTailIdleMat;
          ai.tailMeshes[0].material = tm;
          ai.tailMeshes[1].material = tm;
        }

        ai.dist += ai.speed * dt;
        const p = sampleLoopPos(ai.loop, ai.dist);
        const look = sampleLoopPos(ai.loop, ai.dist + 5.5);
        const smoothHeading = Math.atan2(-(look.x - p.x), -(look.z - p.z));

        const surf = sampleSurface(p.x, p.z, ai.wasFar ? (ai.probeY || 26) : ai.y + 3.0, smoothHeading);
        if (ai.wasFar) {
          ai.x = p.x;
          ai.z = p.z;
          ai.y = surf.height;
          ai.heading = smoothHeading;
          ai.pitch = surf.slopePitch;
          ai.wasFar = false;
        } else {
          const recoverRate = Math.hypot(ai.x - p.x, ai.z - p.z) > 2.5 ? 4.2 : 14.0;
          ai.x = THREE.MathUtils.lerp(ai.x, p.x, Math.min(1, recoverRate * dt));
          ai.z = THREE.MathUtils.lerp(ai.z, p.z, Math.min(1, recoverRate * dt));
          ai.y = THREE.MathUtils.lerp(ai.y, surf.height, Math.min(1, 14 * dt));
          ai.heading = lerpAngle(ai.heading, smoothHeading, Math.min(1, (recoverRate < 6 ? 4.5 : 9) * dt));
          ai.pitch = THREE.MathUtils.lerp(ai.pitch, surf.slopePitch, Math.min(1, 8 * dt));
        }

        ai.mesh.position.set(ai.x, ai.y, ai.z);
        ai.mesh.rotation.set(ai.pitch + ai.hitPitch, ai.heading, ai.hitRoll, "YXZ");

        if (distSq < 14400) {
          const spin = (ai.speed * dt) / 0.38;
          for (let w = 0; w < ai.wheels.length; w++) ai.wheels[w].rotation.x -= spin;
        }

        if (
          roadMoisture > 0.38 &&
          ai.speed > 11 &&
          !surf.inTunnel &&
          distSq < 9025 &&
          Math.random() < 0.22 * roadMoisture
        ) {
          spawnAiMist(ai.x - fx * ai.halfL, ai.y + 0.28, ai.z - fz * ai.halfL);
        }
      }

      for (let i = 0; i < boats.length; i++) {
        const b = boats[i];
        let vx = 0, vz = 0;
        if (b.mode === "orbit") {
          b.angle += b.angSpeed * dt;
          b.x = b.cx + Math.cos(b.angle) * b.rx;
          b.z = b.cz + Math.sin(b.angle) * b.rz;
          vx = -Math.sin(b.angle) * b.rx * b.angSpeed;
          vz = Math.cos(b.angle) * b.rz * b.angSpeed;
        } else {
          b.pos += b.dir * b.speed * dt;
          if (b.pos > b.max) { b.pos = b.max; b.dir = -1; }
          else if (b.pos < b.min) { b.pos = b.min; b.dir = 1; }
          if (b.axis === "x") { b.x = b.pos; b.z = b.fixed; vx = b.dir * b.speed; }
          else { b.x = b.fixed; b.z = b.pos; vz = b.dir * b.speed; }
        }

        const bdx = b.x - playerCar.x;
        const bdz = b.z - playerCar.z;
        if (bdx * bdx + bdz * bdz > 902500) {
          b.mesh.visible = false;
          continue;
        }
        b.mesh.visible = true;

        b.heading = lerpAngle(b.heading, Math.atan2(-vx, -vz), Math.min(1, 5 * dt));
        const bfx = -Math.sin(b.heading);
        const bfz = -Math.cos(b.heading);
        const brx = Math.cos(b.heading);
        const brz = -Math.sin(b.heading);

        const hCenter = sampleGerstnerWaveHeight(b.x, b.z, elapsed, waveStrength);
        const spanL = b.kind === "ship" ? 14 : 4.5;
        const spanW = b.kind === "ship" ? 5 : 1.8;
        const hBow = sampleGerstnerWaveHeight(b.x + bfx * spanL, b.z + bfz * spanL, elapsed, waveStrength);
        const hStern = sampleGerstnerWaveHeight(b.x - bfx * spanL, b.z - bfz * spanL, elapsed, waveStrength);
        const hPort = sampleGerstnerWaveHeight(b.x - brx * spanW, b.z - brz * spanW, elapsed, waveStrength);
        const hStbd = sampleGerstnerWaveHeight(b.x + brx * spanW, b.z + brz * spanW, elapsed, waveStrength);

        const dampScale = b.kind === "ship" ? 0.45 : 0.85;
        b.mesh.position.set(b.x, -0.80 + hCenter * dampScale, b.z);
        b.mesh.rotation.set(Math.atan2((hBow - hStern) * dampScale, spanL * 2), b.heading, Math.atan2((hStbd - hPort) * dampScale, spanW * 2), "YXZ");
        b.wake.scale.x = 0.92 + Math.sin(elapsed * 5 + b.phase) * 0.1;
        b.wake.material.opacity = 0.28 + Math.sin(elapsed * 4 + b.phase) * 0.08;
      }
    }

    // =========================================================================
    // 15B. ARTICULATED WALKING PEDESTRIANS (220 CITIZENS, FULL COLLISION)
    // =========================================================================
    const pedGroup = new THREE.Group();
    scene.add(pedGroup);
    const pedestrians = [];

    const pedCandidateSw = sidewalkRects.filter((sw) => {
      const len = Math.max(sw.maxX - sw.minX, sw.maxZ - sw.minZ);
      return len >= 18;
    });

    const PED_COUNT = Math.min(220, Math.max(80, pedCandidateSw.length * 2));
    const pedSkinColors = [0xf6d5b8, 0xe8b896, 0xc68b59, 0x8d5524, 0xf1c27d];
    const pedTopColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0xf8fafc, 0x0ea5e9, 0x334155, 0xf97316, 0x14b8a6, 0xe11d48];
    const pedPantColors = [0x1e293b, 0x334155, 0x1e3a8a, 0x475569, 0x3f3f46, 0x292524];

    const pedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    const pedHeadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.155, 8, 7), pedMat, PED_COUNT);
    const pedTorsoInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.56, 0.22), pedMat, PED_COUNT);
    const pedPelvisInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.16, 0.21), pedMat, PED_COUNT);
    const pedLegLInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.145, 0.74, 0.155), pedMat, PED_COUNT);
    const pedLegRInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.145, 0.74, 0.155), pedMat, PED_COUNT);
    const pedArmLInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.52, 0.12), pedMat, PED_COUNT);
    const pedArmRInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.52, 0.12), pedMat, PED_COUNT);
    const pedUmbStemInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 5), pedMat, PED_COUNT);
    const pedUmbTopInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.56, 0.24, 8), pedMat, PED_COUNT);

    const allPedInsts = [
      pedHeadInst, pedTorsoInst, pedPelvisInst, pedLegLInst, pedLegRInst,
      pedArmLInst, pedArmRInst, pedUmbStemInst, pedUmbTopInst,
    ];
    const pedShadowInsts = new Set([pedTorsoInst, pedLegLInst, pedLegRInst, pedUmbTopInst]);
    allPedInsts.forEach((inst) => {
      inst.frustumCulled = false;
      inst.castShadow = pedShadowInsts.has(inst);
      inst.receiveShadow = true;
      inst.updateMatrix();
      inst.matrixAutoUpdate = false;
      pedGroup.add(inst);
    });

    const _pCol = new THREE.Color();
    for (let i = 0; i < PED_COUNT && pedCandidateSw.length > 0; i++) {
      const sw = pedCandidateSw[(i * 5 + Math.floor(rand() * 7)) % pedCandidateSw.length];
      const w = sw.maxX - sw.minX;
      const d = sw.maxZ - sw.minZ;
      const isNS = d >= w;
      const minP = (isNS ? sw.minZ : sw.minX) + 2.5;
      const maxP = (isNS ? sw.maxZ : sw.maxX) - 2.5;
      const sideMin = (isNS ? sw.minX : sw.minZ) + 0.45;
      const sideMax = (isNS ? sw.maxX : sw.maxZ) - 0.45;
      const laneFrac = 0.25 + rand() * 0.5;
      const fixedCoord = sideMin + (sideMax - sideMin) * laneFrac;
      const startPos = minP + rand() * Math.max(1, maxP - minP);
      const dir = rand() > 0.5 ? 1 : -1;

      pedestrians.push({
        isNS,
        minP,
        maxP,
        sideMin,
        sideMax,
        baseLane: fixedCoord,
        x: isNS ? fixedCoord : startPos,
        z: isNS ? startPos : fixedCoord,
        dir,
        yaw: isNS ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5),
        speed: 1.2 + rand() * 0.85,
        phase: rand() * Math.PI * 2,
        scale: 0.90 + rand() * 0.18,
        pauseTimer: 0,
        nextPause: 4 + rand() * 14,
        hasUmbrella: rand() < 0.78,
        umbOpen: 0,
        culled: false,
      });

      _pCol.setHex(pedSkinColors[i % pedSkinColors.length]);
      pedHeadInst.setColorAt(i, _pCol);
      _pCol.setHex(pedTopColors[Math.floor(rand() * pedTopColors.length)]);
      pedTorsoInst.setColorAt(i, _pCol);
      pedArmLInst.setColorAt(i, _pCol);
      pedArmRInst.setColorAt(i, _pCol);
      _pCol.setHex(pedPantColors[Math.floor(rand() * pedPantColors.length)]);
      pedPelvisInst.setColorAt(i, _pCol);
      pedLegLInst.setColorAt(i, _pCol);
      pedLegRInst.setColorAt(i, _pCol);
      _pCol.setHex(0x1e293b);
      pedUmbStemInst.setColorAt(i, _pCol);
      _pCol.setHex(pedTopColors[(i * 3 + 2) % pedTopColors.length]);
      pedUmbTopInst.setColorAt(i, _pCol);
    }

    allPedInsts.forEach((inst) => {
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    });

    function pushPedOutOfOBB(p, cx, cz, hx, hz, heading, pad) {
      const cosH = Math.cos(heading);
      const sinH = Math.sin(heading);
      const dx = p.x - cx;
      const dz = p.z - cz;
      const lx = dx * cosH - dz * sinH;
      const lz = -dx * sinH - dz * cosH;
      const limX = hx + pad;
      const limZ = hz + pad;
      if (Math.abs(lx) >= limX || Math.abs(lz) >= limZ) return false;

      const penX = limX - Math.abs(lx);
      const penZ = limZ - Math.abs(lz);
      let nlx = lx;
      let nlz = lz;
      if (penX < penZ) nlx = (lx >= 0 ? 1 : -1) * limX;
      else nlz = (lz >= 0 ? 1 : -1) * limZ;

      p.x = cx + nlx * cosH - nlz * sinH;
      p.z = cz - nlx * sinH - nlz * cosH;
      return true;
    }

    function resolvePedStaticColliders(p) {
      const rPed = 0.44;
      const nearby = getNearbyColliders(p.x, p.z);
      let hitAny = false;

      for (let k = 0; k < nearby.length; k++) {
        const c = nearby[k];
        if (c.minY > 2.0 || c.maxY < 0.0) continue;

        if (c.type === "circle") {
          const dx = p.x - c.x;
          const dz = p.z - c.z;
          const minD = c.r + rPed;
          const dSq = dx * dx + dz * dz;
          if (dSq < minD * minD) {
            const d = Math.sqrt(dSq) || 0.001;
            p.x = c.x + (dx / d) * minD;
            p.z = c.z + (dz / d) * minD;
            hitAny = true;
          }
        } else if (c.type === "aabb") {
          const cx = Math.max(c.minX, Math.min(p.x, c.maxX));
          const cz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
          const dx = p.x - cx;
          const dz = p.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq < rPed * rPed) {
            if (dSq > 0.00001) {
              const d = Math.sqrt(dSq);
              p.x = cx + (dx / d) * rPed;
              p.z = cz + (dz / d) * rPed;
            } else {
              const dl = p.x - c.minX, dr = c.maxX - p.x, dt = p.z - c.minZ, db = c.maxZ - p.z;
              const m = Math.min(dl, dr, dt, db);
              if (m === dl) p.x = c.minX - rPed;
              else if (m === dr) p.x = c.maxX + rPed;
              else if (m === dt) p.z = c.minZ - rPed;
              else p.z = c.maxZ + rPed;
            }
            hitAny = true;
          }
        } else if (c.type === "obb") {
          const dx = p.x - c.cx;
          const dz = p.z - c.cz;
          const lx = dx * c.cosA - dz * c.sinA;
          const lz = dx * c.sinA + dz * c.cosA;
          const clx = Math.max(-c.hx, Math.min(lx, c.hx));
          const clz = Math.max(-c.hz, Math.min(lz, c.hz));
          const dlx = lx - clx;
          const dlz = lz - clz;
          const dSq = dlx * dlx + dlz * dlz;
          if (dSq < rPed * rPed) {
            let nlx = lx, nlz = lz;
            if (dSq > 0.00001) {
              const d = Math.sqrt(dSq);
              nlx = clx + (dlx / d) * rPed;
              nlz = clz + (dlz / d) * rPed;
            } else {
              const penX = c.hx - Math.abs(lx);
              const penZ = c.hz - Math.abs(lz);
              if (penX < penZ) nlx = (lx >= 0 ? 1 : -1) * (c.hx + rPed);
              else nlz = (lz >= 0 ? 1 : -1) * (c.hz + rPed);
            }
            p.x = c.cx + nlx * c.cosA + nlz * c.sinA;
            p.z = c.cz - nlx * c.sinA + nlz * c.cosA;
            hitAny = true;
          }
        }
      }
      return hitAny;
    }

    let pedFrameTick = 0;

    function updatePedestrians(dt, elapsed, playerCar, enabled, playerSpec = null, rainIntensity = 0) {
      pedGroup.visible = enabled && pedestrians.length > 0;
      if (!pedGroup.visible) return;

      pedFrameTick++;
      let anyPedMatrixDirty = false;
      const baseY = 0.16;
      const carHalfW = (playerSpec ? playerSpec.bodyW * 0.5 : 1.15) + 0.12;
      const carHalfL = (playerSpec ? playerSpec.bodyLen * 0.5 : 2.35) + 0.12;
      const carSpd = Math.hypot(playerCar.vx || 0, playerCar.vz || 0);
      const isRaining = rainIntensity > 0.12;
      const rainPace = isRaining ? 1.0 + rainIntensity * 0.45 : 1.0;

      for (let i = 0; i < pedestrians.length; i++) {
        const p = pedestrians[i];

        const dxC = p.x - playerCar.x;
        const dzC = p.z - playerCar.z;
        const distSq = dxC * dxC + dzC * dzC;

        // Cull far pedestrians (> 210m) cleanly for high FPS without redundant matrix uploads
        if (distSq > 44100) {
          if (((pedFrameTick + i) & 3) === 0) {
            if (p.isNS) {
              p.z += p.dir * p.speed * dt * 4;
              if (p.z > p.maxP) { p.z = p.maxP; p.dir = -1; }
              else if (p.z < p.minP) { p.z = p.minP; p.dir = 1; }
            } else {
              p.x += p.dir * p.speed * dt * 4;
              if (p.x > p.maxP) { p.x = p.maxP; p.dir = -1; }
              else if (p.x < p.minP) { p.x = p.minP; p.dir = 1; }
            }
          }
          if (!p.culled) {
            p.culled = true;
            anyPedMatrixDirty = true;
            dummy.position.set(p.x, -50, p.z);
            dummy.scale.set(0.001, 0.001, 0.001);
            dummy.updateMatrix();
            for (let m = 0; m < allPedInsts.length; m++) allPedInsts[m].setMatrixAt(i, dummy.matrix);
          }
          continue;
        }
        p.culled = false;
        anyPedMatrixDirty = true;

        // Natural occasional stroll pauses unless dodging a car
        const nearCar = distSq < 85 && Math.abs(playerCar.y) < 2.2;
        let moving = true;
        let runMult = 1.0;

        if (nearCar) {
          p.pauseTimer = 0;
          runMult = carSpd > 6 ? 2.15 : 1.45;
        } else if (isRaining) {
          p.pauseTimer = 0;
          runMult = rainPace;
        } else if (p.pauseTimer > 0) {
          p.pauseTimer -= dt;
          moving = false;
        } else {
          p.nextPause -= dt;
          if (p.nextPause <= 0) {
            p.pauseTimer = 1.2 + (i % 4) * 0.65;
            p.nextPause = 10 + (i % 7) * 3.2;
            moving = false;
          }
        }

        const prevX = p.x;
        const prevZ = p.z;

        if (moving) {
          const step = p.speed * runMult * dt;
          if (p.isNS) {
            p.z += p.dir * step;
            p.x = THREE.MathUtils.lerp(p.x, p.baseLane, Math.min(1, 1.8 * dt));
            if (p.z > p.maxP) { p.z = p.maxP; p.dir = -1; }
            else if (p.z < p.minP) { p.z = p.minP; p.dir = 1; }
          } else {
            p.x += p.dir * step;
            p.z = THREE.MathUtils.lerp(p.z, p.baseLane, Math.min(1, 1.8 * dt));
            if (p.x > p.maxP) { p.x = p.maxP; p.dir = -1; }
            else if (p.x < p.minP) { p.x = p.minP; p.dir = 1; }
          }
        }

        // Actively sidestep away from approaching player car
        if (nearCar) {
          const distC = Math.sqrt(distSq) || 0.01;
          const fleePush = THREE.MathUtils.clamp((8.5 - distC) / 6.0, 0, 1) * 3.4 * dt;
          p.x += (dxC / distC) * fleePush;
          p.z += (dzC / distC) * fleePush;
        }

        // Hard collision resolution against walls, highway columns, bus stops, benches, planters & vending machines
        const hitStatic = resolvePedStaticColliders(p);
        if (hitStatic && moving) {
          const movedAlong = p.isNS ? Math.abs(p.z - prevZ) : Math.abs(p.x - prevX);
          if (movedAlong < p.speed * dt * 0.25) {
            // Sidestep around narrow props instead of getting stuck
            if (p.isNS) p.x += (p.x > (p.sideMin + p.sideMax) * 0.5 ? -1 : 1) * 1.4 * dt;
            else p.z += (p.z > (p.sideMin + p.sideMax) * 0.5 ? -1 : 1) * 1.4 * dt;
          }
        }

        // Hard OBB collision against player vehicle (pedestrians NEVER clip through your car)
        if (distSq < 42 && Math.abs(playerCar.y) < 2.2) {
          pushPedOutOfOBB(p, playerCar.x, playerCar.z, carHalfW, carHalfL, playerCar.heading, 0.42);
        }

        // Hard OBB collision against nearby AI traffic cars
        for (let t = 0; t < nearAiList.length; t++) {
          const ai = nearAiList[t];
          if (Math.abs(ai.y) > 2.2) continue;
          const adx = p.x - ai.x;
          const adz = p.z - ai.z;
          if (adx * adx + adz * adz < 36) {
            pushPedOutOfOBB(p, ai.x, ai.z, ai.halfW, ai.halfL, ai.heading, 0.42);
          }
        }

        // Keep pedestrians safely within sidewalk bounds (unless pushed briefly by car)
        if (distSq > 16) {
          if (p.isNS) p.x = THREE.MathUtils.clamp(p.x, p.sideMin - 0.35, p.sideMax + 0.35);
          else p.z = THREE.MathUtils.clamp(p.z, p.sideMin - 0.35, p.sideMax + 0.35);
        }

        const mvX = p.x - prevX;
        const mvZ = p.z - prevZ;
        const mvLen = Math.hypot(mvX, mvZ);
        if (mvLen > 0.002) {
          const targetYaw = Math.atan2(mvX, mvZ);
          p.yaw = lerpAngle(p.yaw, targetYaw, Math.min(1, 10 * dt));
        }

        const s = p.scale;
        const actualSpd = Math.min(4.2, mvLen / Math.max(dt, 0.001));
        const animAmp = THREE.MathUtils.clamp(actualSpd / 1.4, 0, 1.25);
        const stride = Math.sin(elapsed * (3.6 + actualSpd * 1.6) + p.phase);
        const swing = stride * 0.48 * animAmp;
        const armSwing = -swing * 0.72;
        const bob = Math.abs(stride) * 0.032 * animAmp * s;

        const cosY = Math.cos(p.yaw);
        const sinY = Math.sin(p.yaw);

        const placePart = (inst, lx, ly, lz, pitchX) => {
          const wx = p.x + lx * cosY + lz * sinY;
          const wz = p.z - lx * sinY + lz * cosY;
          dummy.position.set(wx, baseY + ly * s + bob, wz);
          dummy.rotation.set(pitchX, p.yaw, 0, "YXZ");
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        };

        // True hip-pivoted legs (hip at y = 0.74, leg half-length = 0.37) — 100% connected to pelvis!
        const hipY = 0.74;
        const legHalf = 0.37;
        const shY = 1.28;
        const armHalf = 0.25;

        placePart(pedHeadInst, 0, 1.52, 0, 0);
        placePart(pedTorsoInst, 0, 1.08, 0, 0.04 * animAmp);
        placePart(pedPelvisInst, 0, 0.76, 0, 0);

        placePart(pedLegLInst, -0.095, hipY - Math.cos(swing) * legHalf, Math.sin(swing) * legHalf, -swing);
        placePart(pedLegRInst, 0.095, hipY - Math.cos(-swing) * legHalf, Math.sin(-swing) * legHalf, swing);

        placePart(pedArmLInst, -0.245, shY - Math.cos(armSwing) * armHalf, Math.sin(armSwing) * armHalf, -armSwing);

        const targetUmb = p.hasUmbrella && isRaining ? 1.0 : 0.0;
        p.umbOpen = THREE.MathUtils.lerp(p.umbOpen, targetUmb, Math.min(1, 5.5 * dt));

        if (p.umbOpen > 0.03) {
          const holdPitch = -1.15 * p.umbOpen + armSwing * (1 - p.umbOpen);
          placePart(pedArmRInst, 0.245, shY - Math.cos(holdPitch) * armHalf, Math.sin(-holdPitch) * armHalf, holdPitch);
          const uScale = s * p.umbOpen;
          const handX = p.x + 0.245 * cosY + 0.16 * sinY;
          const handZ = p.z - 0.245 * sinY + 0.16 * cosY;
          dummy.position.set(handX, baseY + (shY + 0.34) * s + bob, handZ);
          dummy.rotation.set(0.08, p.yaw, 0, "YXZ");
          dummy.scale.set(uScale, uScale, uScale);
          dummy.updateMatrix();
          pedUmbStemInst.setMatrixAt(i, dummy.matrix);

          dummy.position.set(handX, baseY + (shY + 0.72) * s + bob, handZ);
          dummy.updateMatrix();
          pedUmbTopInst.setMatrixAt(i, dummy.matrix);
        } else {
          placePart(pedArmRInst, 0.245, shY - Math.cos(-armSwing) * armHalf, Math.sin(-armSwing) * armHalf, armSwing);
          dummy.position.set(p.x, -50, p.z);
          dummy.scale.set(0.001, 0.001, 0.001);
          dummy.updateMatrix();
          pedUmbStemInst.setMatrixAt(i, dummy.matrix);
          pedUmbTopInst.setMatrixAt(i, dummy.matrix);
        }
      }

      if (anyPedMatrixDirty) {
        for (let m = 0; m < allPedInsts.length; m++) {
          allPedInsts[m].instanceMatrix.needsUpdate = true;
        }
      }
    }

    function setTrafficLighting(headlightsOn, rtOn) {
      aiHeadlightMat.emissiveIntensity = headlightsOn ? 3.8 : 0.45;
      aiBeamsGlobalOn = Boolean(headlightsOn && rtOn);
      aiHeadBeams.forEach((b) => (b.visible = aiBeamsGlobalOn));
      heliSearchBeams.forEach((b) => (b.visible = headlightsOn));
      boatCabinGlowMat.emissiveIntensity = headlightsOn ? 2.8 : 0.35;
      studAmberMat.emissiveIntensity = headlightsOn ? 1.35 : 0.18;
      studWhiteMat.emissiveIntensity = headlightsOn ? 1.05 : 0.14;
      floodBulbMat.emissiveIntensity = headlightsOn ? 3.8 : 0.6;
      gantrySignMaterials.forEach((m) => (m.emissiveIntensity = headlightsOn ? 0.95 : 0.22));
    }

    const _monoPt = new THREE.Vector3();
    const _monoLook = new THREE.Vector3();

    function updateLivingWorld(dt, elapsed, playerCar, playerSpec, onPropHit = null) {
      if (lighthouseHead) lighthouseHead.rotation.y += dt * 1.4;
      if (hkWheelRim) hkWheelRim.rotation.z += dt * 0.22;
      for (let ti = 0; ti < speedTraps.length; ti++) {
        const st = speedTraps[ti];
        if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - dt);
        if (st.flashTimer > 0) {
          st.flashTimer = Math.max(0, st.flashTimer - dt);
          st.strobeMat.emissiveIntensity = 8.0 * (st.flashTimer / 0.28);
        } else {
          st.strobeMat.emissiveIntensity = 0.5;
        }
      }
      // 1) Golden Bay Toll Plaza Animated Barrier Arms
      for (let i = 0; i < tollArms.length; i++) {
        const arm = tollArms[i];
        let open = Math.abs(playerCar.x - 308) < 24 && Math.abs(playerCar.z - arm.laneZ) < 6.2 && playerCar.y < 4.5;
        if (!open) {
          for (let j = 0; j < trafficCars.length; j++) {
            const ai = trafficCars[j];
            if (Math.abs(ai.x - 308) < 22 && Math.abs(ai.z - arm.laneZ) < 5.5 && ai.y < 4.5) {
              open = true;
              break;
            }
          }
        }
        const targetAng = open ? 1.54 : 0.0;
        arm.angle = THREE.MathUtils.lerp(arm.angle, targetAng, 1 - Math.exp(-(open ? 9.5 : 4.2) * dt));
        arm.pivot.rotation.x = -arm.dirZ * arm.angle;
        const hex = open ? 0x22c55e : 0xf59e0b;
        arm.lightMat.color.setHex(hex);
        arm.lightMat.emissive.setHex(hex);
      }

      // 2) Drive-Through Car Wash Spinning Rollers & Mist Plumes
      for (let i = 0; i < carWashRollers.length; i++) {
        const r = carWashRollers[i];
        if (r.axis === "y") r.mesh.rotation.y += r.dir * 6.5 * dt;
        else r.mesh.rotation.x += r.dir * 6.5 * dt;
      }
      for (let i = 0; i < carWashZones.length; i++) {
        const cw = carWashZones[i];
        const inside =
          Math.abs(playerCar.x - cw.x) < cw.halfW + 1.2 &&
          Math.abs(playerCar.z - cw.z) < cw.halfL + 1.5 &&
          playerCar.y < 3.5;
        cw.mistGrp.visible = inside;
        if (inside) {
          cw.mistGrp.rotation.y = Math.sin(elapsed * 12) * 0.08;
        }
      }
      for (let i = 0; i < tireGarageZones.length; i++) {
        const tg = tireGarageZones[i];
        const inside =
          Math.abs(playerCar.x - tg.x) < tg.halfW + 0.8 &&
          Math.abs(playerCar.z - tg.z) < tg.halfL + 1.0 &&
          playerCar.y < 3.5;
        tg.padMat.color.setHex(inside ? 0x22c55e : 0xf59e0b);
        tg.padMat.opacity = inside ? 0.65 + 0.25 * Math.sin(elapsed * 8) : 0.36 + 0.14 * Math.sin(elapsed * 3.5);
      }

      // 3) Knockable Street Props Physics & Hydrant Water Geysers
      const carSpd = Math.hypot(playerCar.vx || 0, playerCar.vz || 0);
      const carHalfW = (playerSpec ? playerSpec.bodyW * 0.5 : 1.15) + 0.15;
      const carHalfL = (playerSpec ? playerSpec.bodyLen * 0.5 : 2.35) + 0.15;
      const cosH = Math.cos(playerCar.heading || 0);
      const sinH = Math.sin(playerCar.heading || 0);

      let dirtyHyd = false, dirtyBin = false, dirtyBol = false, dirtyUmb = false;
      const activeGeysers = [];

      for (let i = 0; i < dynamicProps.length; i++) {
        const p = dynamicProps[i];
        const dxC = p.x - playerCar.x;
        const dzC = p.z - playerCar.z;
        const distSq = dxC * dxC + dzC * dzC;

        // Silently reset knocked props once player drives far away
        if (p.knocked && !p.active && p.geyserTimer <= 0 && distSq > 32400) {
          p.x = p.homeX; p.y = p.homeY; p.z = p.homeZ;
          p.rx = 0; p.ry = p.homeRy; p.rz = 0;
          p.vx = p.vy = p.vz = p.avx = p.avy = p.avz = 0;
          p.knocked = false;
          syncDynPropMatrix(p);
          continue;
        }

        // Check collision with player car
        if (distSq < 20.0 && Math.abs(playerCar.y) < 2.2) {
          const lx = dxC * cosH - dzC * sinH;
          const lz = -dxC * sinH - dzC * cosH;
          if (Math.abs(lx) < carHalfW + p.rad && Math.abs(lz) < carHalfL + p.rad) {
            const outLen = Math.sqrt(distSq) || 0.1;
            const launch = Math.max(4.5, carSpd * 0.92);
            p.vx = (playerCar.vx || 0) * 0.78 + (dxC / outLen) * (3.2 + launch * 0.35);
            p.vz = (playerCar.vz || 0) * 0.78 + (dzC / outLen) * (3.2 + launch * 0.35);
            p.vy = Math.min(14, 3.2 + carSpd * 0.28);
            p.avx = (Math.random() - 0.5) * 14;
            p.avy = (Math.random() - 0.5) * 10;
            p.avz = (Math.random() - 0.5) * 14;
            if (!p.knocked) {
              p.knocked = true;
              if (p.kind === "hydrant") p.geyserTimer = 9.0;
              if (onPropHit) onPropHit(p.kind, carSpd);
            }
            p.active = true;
          }
        }

        if (p.geyserTimer > 0) {
          p.geyserTimer -= dt;
          if (activeGeysers.length < 3) activeGeysers.push(p);
        }

        if (!p.active) continue;

        p.vy -= 21.0 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.avx * dt;
        p.ry += p.avy * dt;
        p.rz += p.avz * dt;

        const floorY = p.kind === "umbrella" ? 0.55 : 0.24;
        if (p.y < floorY) {
          p.y = floorY;
          p.vy = -p.vy * 0.38;
          p.vx *= 0.74;
          p.vz *= 0.74;
          p.avx *= 0.72;
          p.avy *= 0.72;
          p.avz *= 0.72;
          if (Math.abs(p.vy) < 0.45 && Math.hypot(p.vx, p.vz) < 0.35) {
            p.active = false;
          }
        }

        syncDynPropMatrix(p);
      }

      function syncDynPropMatrix(p) {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx, p.ry, p.rz, "YXZ");
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        if (p.kind === "hydrant" && dynMeshes.hydrantBody) {
          dynMeshes.hydrantBody.setMatrixAt(p.idx, dummy.matrix);
          dummy.translateY(0.14);
          dummy.updateMatrix();
          dynMeshes.hydrantCap.setMatrixAt(p.idx, dummy.matrix);
          dirtyHyd = true;
        } else if (p.kind === "bin" && dynMeshes.binBody) {
          dynMeshes.binBody.setMatrixAt(p.idx, dummy.matrix);
          dummy.translateY(0.50);
          dummy.updateMatrix();
          dynMeshes.binLid.setMatrixAt(p.idx, dummy.matrix);
          dirtyBin = true;
        } else if (p.kind === "bollard" && dynMeshes.bollardBody) {
          dynMeshes.bollardBody.setMatrixAt(p.idx, dummy.matrix);
          dummy.translateY(0.30);
          dummy.updateMatrix();
          dynMeshes.bollardRing.setMatrixAt(p.idx, dummy.matrix);
          dirtyBol = true;
        } else if (p.kind === "umbrella" && dynMeshes.umbPole) {
          dynMeshes.umbPole.setMatrixAt(p.idx, dummy.matrix);
          dummy.translateY(1.33);
          dummy.updateMatrix();
          dynMeshes.umbTop.setMatrixAt(p.idx, dummy.matrix);
          dirtyUmb = true;
        }
      }

      if (dirtyHyd) {
        dynMeshes.hydrantBody.instanceMatrix.needsUpdate = true;
        dynMeshes.hydrantCap.instanceMatrix.needsUpdate = true;
      }
      if (dirtyBin) {
        dynMeshes.binBody.instanceMatrix.needsUpdate = true;
        dynMeshes.binLid.instanceMatrix.needsUpdate = true;
      }
      if (dirtyBol) {
        dynMeshes.bollardBody.instanceMatrix.needsUpdate = true;
        dynMeshes.bollardRing.instanceMatrix.needsUpdate = true;
      }
      if (dirtyUmb) {
        dynMeshes.umbPole.instanceMatrix.needsUpdate = true;
        dynMeshes.umbTop.instanceMatrix.needsUpdate = true;
      }

      // Render Hydrant Water Geysers
      if (activeGeysers.length > 0) {
        geyserInst.visible = true;
        const perGeyser = Math.floor(GEYSER_DROPS / activeGeysers.length);
        let idx = 0;
        for (let g = 0; g < activeGeysers.length; g++) {
          const gp = activeGeysers[g];
          const fade = Math.min(1.0, gp.geyserTimer / 1.5);
          for (let k = 0; k < perGeyser && idx < GEYSER_DROPS; k++, idx++) {
            const ph = (elapsed * 2.4 + k / perGeyser) % 1.0;
            const ang = k * 2.399 + elapsed * 3.0;
            const h = (5.4 * ph - 3.6 * ph * ph) * fade;
            const spread = ph * 1.15;
            dummy.position.set(gp.homeX + Math.cos(ang) * spread, 0.25 + Math.max(0, h), gp.homeZ + Math.sin(ang) * spread);
            dummy.rotation.set(0, 0, 0);
            const sc = (0.7 + ph * 1.5) * fade;
            dummy.scale.set(sc, sc * 1.45, sc);
            dummy.updateMatrix();
            geyserInst.setMatrixAt(idx, dummy.matrix);
          }
        }
        for (; idx < GEYSER_DROPS; idx++) {
          dummy.position.set(0, -99, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
          dummy.updateMatrix();
          geyserInst.setMatrixAt(idx, dummy.matrix);
        }
        geyserInst.instanceMatrix.needsUpdate = true;
      } else {
        geyserInst.visible = false;
      }

      // 4) Elevated Monorail Trains
      if (monorailCurve) {
        for (let i = 0; i < monorailTrains.length; i++) {
          const tr = monorailTrains[i];
          tr.u = (tr.u + (tr.speed * dt) / monorailLen) % 1.0;
          for (let c = 0; c < tr.cars.length; c++) {
            const carU = (tr.u - (c * 11.4) / monorailLen + 1.0) % 1.0;
            const aheadU = (carU + 0.003) % 1.0;
            monorailCurve.getPointAt(carU, _monoPt);
            monorailCurve.getPointAt(aheadU, _monoLook);
            tr.cars[c].position.copy(_monoPt);
            tr.cars[c].lookAt(_monoLook);
          }
        }
      }

      // 5) Patrol Helicopters
      for (let i = 0; i < helicopters.length; i++) {
        const h = helicopters[i];
        h.ang += h.speed * dt;
        const hx = h.cx + Math.cos(h.ang) * h.rx;
        const hz = h.cz + Math.sin(h.ang) * h.rz;
        const vx = -Math.sin(h.ang) * h.rx * h.speed;
        const vz = Math.cos(h.ang) * h.rz * h.speed;
        h.group.position.set(hx, h.alt + Math.sin(elapsed * 1.4 + i) * 1.6, hz);
        h.group.rotation.set(0.08, Math.atan2(-vx, -vz), h.speed > 0 ? -0.14 : 0.14, "YXZ");
        h.mainRotor.rotation.y += 28 * dt;
        h.tailRotor.rotation.x += 36 * dt;
      }

      // 6) High-Altitude Airliners
      const blinkOn = Math.floor(elapsed * 2.2) % 2 === 0;
      for (let i = 0; i < airliners.length; i++) {
        const a = airliners[i];
        a.x -= Math.sin(a.heading) * a.speed * dt;
        a.z -= Math.cos(a.heading) * a.speed * dt;
        if (Math.hypot(a.x - 300, a.z) > 2900) {
          a.x = 300 + Math.sin(a.heading) * 2600;
          a.z = Math.cos(a.heading) * 2600;
        }
        a.group.position.set(a.x, a.alt, a.z);
        a.strobes[2].visible = blinkOn;
      }

      // 7) Circling Coastal Seagulls
      for (let i = 0; i < seagulls.length; i++) {
        const g = seagulls[i];
        g.ang += g.angSpd * dt;
        const gx = g.cx + Math.cos(g.ang) * g.rx;
        const gz = g.cz + Math.sin(g.ang) * g.rz;
        const gy = g.alt + Math.sin(elapsed * 1.8 + g.flapPhase) * 1.4;
        const vx = -Math.sin(g.ang) * g.rx * g.angSpd;
        const vz = Math.cos(g.ang) * g.rz * g.angSpd;
        const yaw = Math.atan2(-vx, -vz);
        const flap = Math.sin(elapsed * 6.4 + g.flapPhase) * 0.42;

        dummy.position.set(gx, gy, gz);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, yaw, flap, "YXZ");
        dummy.updateMatrix();
        gullWingLInst.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, yaw, -flap, "YXZ");
        dummy.updateMatrix();
        gullWingRInst.setMatrixAt(i, dummy.matrix);
      }
      gullWingLInst.instanceMatrix.needsUpdate = true;
      gullWingRInst.instanceMatrix.needsUpdate = true;

      // 8) Animated World Infrastructure (Ferris Wheel, Wind Turbines, Lighthouse Beacons)
      if (ferrisWheelPivot) {
        ferrisWheelPivot.rotation.z += 0.16 * dt;
      }
      for (let i = 0; i < lighthouseBeams.length; i++) {
        lighthouseBeams[i].rotation.y += 0.68 * dt;
      }
      for (let i = 0; i < windRotorPivots.length; i++) {
        const wr = windRotorPivots[i];
        const dxW = wr.x - playerCar.x;
        const dzW = wr.z - playerCar.z;
        if (dxW * dxW + dzW * dzW < 2500 * 2500) {
          wr.pivot.rotation.z -= wr.speed * dt;
        }
      }
    }

    // =========================================================================
    // 16. 3D WEATHER SYSTEM (RAIN + MICRO-DROPLET SPLASH BURSTS + LIGHTNING)
    // =========================================================================
    const MAX_RAIN = 2000;
    const RAIN_BOX_XZ = 100;
    const RAIN_BOX_Y = 46;
    const rainPositions = new Float32Array(MAX_RAIN * 6);
    const rainDrops = [];
    for (let i = 0; i < MAX_RAIN; i++) {
      rainDrops.push({
        x: (Math.random() - 0.5) * RAIN_BOX_XZ,
        y: Math.random() * RAIN_BOX_Y,
        z: (Math.random() - 0.5) * RAIN_BOX_XZ,
        len: 1.1 + Math.random() * 0.9,
        spd: 0.85 + Math.random() * 0.3,
      });
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.42, depthWrite: false })
    );
    rainLines.frustumCulled = false;
    scene.add(rainLines);

    const MAX_BURSTS = 150;
    const DROPS_PER_BURST = 5;
    const rainSplashGroup = new THREE.Group();
    scene.add(rainSplashGroup);

    const microDropGeo = new THREE.SphereGeometry(0.026, 5, 5);
    const microDropMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const microDropInst = new THREE.InstancedMesh(microDropGeo, microDropMat, MAX_BURSTS * DROPS_PER_BURST);
    microDropInst.frustumCulled = false;
    rainSplashGroup.add(microDropInst);

    const bursts = [];
    for (let i = 0; i < MAX_BURSTS; i++) {
      bursts.push({
        x: 0, y: -999, z: 0,
        age: Math.random() * 0.25,
        life: 0.16 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
        power: 0.75 + Math.random() * 0.6,
      });
    }

    const lightningLight = new THREE.DirectionalLight(0xcbe8ff, 0.0);
    lightningLight.position.set(160, 280, -160);
    scene.add(lightningLight);

    const boltGeo = new THREE.BufferGeometry();
    boltGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(36), 3));
    const boltMat = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, fog: false });
    const lightningBolt = new THREE.Line(boltGeo, boltMat);
    lightningBolt.frustumCulled = false;
    scene.add(lightningBolt);

    let lightningFlash = 0;
    let nextLightningTimer = 3.8;

    // =========================================================================
    // 16B. TOROIDAL 1-DRAW-CALL 3D GRASS FIELD (ZERO OVERLAP WITH ROADS & RAMPS)
    // =========================================================================
    const GRASS_GRID = 52;
    const GRASS_HALF = GRASS_GRID >> 1;
    const GRASS_STEP = 1.85;
    const GRASS_COUNT = GRASS_GRID * GRASS_GRID;

    function createGrassTuftGeometry() {
      const positions = [];
      const uvs = [];
      const bladeMeta = [];
      const indices = [];
      const bladesPerTuft = 6;

      for (let b = 0; b < bladesPerTuft; b++) {
        const ang = (b / bladesPerTuft) * Math.PI * 2 + (b % 2) * 0.28;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const radOff = 0.08 + (b % 3) * 0.14;
        const bx = c * radOff;
        const bz = s * radOff;

        const w = 0.085 + (b % 2) * 0.025;
        const px = -s * w;
        const pz = c * w;

        const h = 0.72 + ((b * 37) % 10) * 0.045;
        const leanMid = 0.11 + (b % 3) * 0.04;
        const leanTop = 0.28 + (b % 3) * 0.08;
        const bRand = ((b * 53 + 17) % 100) / 100;
        const baseV = b * 5;

        positions.push(
          bx - px, 0.0, bz - pz,
          bx + px, 0.0, bz + pz,
          bx - px * 0.56 + c * leanMid, h * 0.52, bz - pz * 0.56 + s * leanMid,
          bx + px * 0.56 + c * leanMid, h * 0.52, bz + pz * 0.56 + s * leanMid,
          bx + c * leanTop, h, bz + s * leanTop
        );

        uvs.push(0.0, 0.0, 1.0, 0.0, 0.15, 0.52, 0.85, 0.52, 0.5, 1.0);
        for (let k = 0; k < 5; k++) bladeMeta.push(c, s, bRand);
        indices.push(baseV, baseV + 1, baseV + 2, baseV + 1, baseV + 3, baseV + 2, baseV + 2, baseV + 3, baseV + 4);
      }

      const instGeo = new THREE.InstancedBufferGeometry();
      instGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
      instGeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
      instGeo.setAttribute("aBladeMeta", new THREE.BufferAttribute(new Float32Array(bladeMeta), 3));
      instGeo.setIndex(indices);
      instGeo.instanceCount = GRASS_COUNT;
      return instGeo;
    }

    const grassInstGeo = createGrassTuftGeometry();
    const grassPosArr = new Float32Array(GRASS_COUNT * 4);
    const grassStyleArr = new Float32Array(GRASS_COUNT * 4);
    const grassPosAttr = new THREE.InstancedBufferAttribute(grassPosArr, 4);
    const grassStyleAttr = new THREE.InstancedBufferAttribute(grassStyleArr, 4);
    grassInstGeo.setAttribute("aInstPos", grassPosAttr);
    grassInstGeo.setAttribute("aInstStyle", grassStyleAttr);

    const grassBladesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uRoadMoisture: { value: 0.0 },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.3, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xffa45b) },
        uAmbientColor: { value: new THREE.Color(0x523c46) },
        uFogColor: { value: new THREE.Color(0xb85247) },
        uFogDensity: { value: 0.0006 },
        uCarPos: { value: new THREE.Vector3(0, 0, 45) },
        uCarForward: { value: new THREE.Vector3(0, 0, -1) },
        uCarHalfW: { value: 1.15 },
        uCarHalfL: { value: 2.35 },
        uHeadlightsOn: { value: 1.0 },
        uSparkPos: { value: new THREE.Vector3(0, -100, 0) },
        uSparkIntensity: { value: 0.0 },
      },
      side: THREE.DoubleSide,
      vertexShader: `
        attribute vec3 aBladeMeta;
        attribute vec4 aInstPos;
        attribute vec4 aInstStyle;

        uniform float uTime;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform float uCarHalfW;
        uniform float uCarHalfL;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vTint;
        varying float vFlower;
        varying float vBladeRand;
        varying float vWind;

        void main() {
          vUv = uv;
          vTint = aInstStyle.rgb;
          vFlower = aInstStyle.a;
          vBladeRand = aBladeMeta.z;

          float hScale = aInstPos.y;
          vec2 baseXZ = aInstPos.xz;

          float camDist = length(baseXZ - cameraPosition.xz);
          float distScale = 1.0 - smoothstep(34.0, 51.0, camDist);
          float finalScale = hScale * distScale;

          if (finalScale < 0.005) {
            vWorldPos = vec3(baseXZ.x, -50.0, baseXZ.y);
            vWind = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          float cR = cos(aInstPos.w);
          float sR = sin(aInstPos.w);
          vec3 lp = position * vec3(0.85 + hScale * 0.45, finalScale, 0.85 + hScale * 0.45);
          vec3 rotPos = vec3(lp.x * cR - lp.z * sR, lp.y, lp.x * sR + lp.z * cR);

          float bendW = uv.y * uv.y;
          float gust = sin(baseXZ.x * 0.08 + baseXZ.y * 0.055 - uTime * 1.9 + aBladeMeta.z * 2.5);
          float flutter = sin(uTime * 3.8 + baseXZ.x * 0.7 + aBladeMeta.z * 12.0) * 0.04;
          rotPos.x += (gust * 0.20 + flutter) * bendW * finalScale;
          rotPos.z += (gust * 0.13 - flutter * 0.7) * bendW * finalScale;
          vWind = gust;

          vec2 relCar = baseXZ - uCarPos.xz;
          if (dot(relCar, relCar) < 18.0 && uCarPos.y < 1.8 && uCarPos.y > -1.0) {
            vec2 carF = normalize(uCarForward.xz + vec2(0.0001));
            vec2 carR = vec2(-carF.y, carF.x);
            float lx = abs(dot(relCar, carR)) / max(0.8, uCarHalfW + 0.32);
            float lz = abs(dot(relCar, carF)) / max(1.6, uCarHalfL + 0.35);
            float foot = (1.0 - smoothstep(0.65, 1.48, max(lx, lz))) * (1.0 - smoothstep(0.0, 1.8, max(0.0, uCarPos.y)));
            if (foot > 0.01) {
              vec2 pushDir = normalize(relCar + vec2(0.001));
              rotPos.xz += pushDir * foot * bendW * 0.55;
              rotPos.y *= mix(1.0, 0.14, foot);
            }
          }

          vec3 wp = vec3(baseXZ.x + rotPos.x, rotPos.y, baseXZ.y + rotPos.z);
          vWorldPos = wp;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uRoadMoisture;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uAmbientColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform float uHeadlightsOn;
        uniform vec3 uSparkPos;
        uniform float uSparkIntensity;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vTint;
        varying float vFlower;
        varying float vBladeRand;
        varying float vWind;

        void main() {
          vec3 toCam = cameraPosition - vWorldPos;
          float camDist = length(toCam);
          vec3 V = toCam / max(camDist, 0.0001);
          vec3 L = normalize(uSunDir);

          float h = vUv.y;
          vec3 rootCol = vTint * vec3(0.46, 0.50, 0.42);
          vec3 tipCol = vTint * vec3(1.26, 1.34, 0.94);
          vec3 albedo = mix(rootCol, tipCol, smoothstep(0.0, 0.92, h));
          albedo *= 0.88 + vBladeRand * 0.24;

          if (vFlower > 0.5 && vBladeRand > 0.72 && h > 0.76) {
            vec3 flowerCol = vFlower < 1.5
              ? vec3(1.0, 0.84, 0.22)
              : (vFlower < 2.5 ? vec3(0.98, 0.97, 0.92) : vec3(0.76, 0.66, 0.98));
            albedo = mix(albedo, flowerCol, smoothstep(0.76, 0.94, h));
          }

          albedo *= 1.0 - uRoadMoisture * 0.16;

          float wrapDiffuse = clamp(dot(vec3(0.0, 1.0, 0.0), L) * 0.6 + 0.45, 0.0, 1.0);
          float backLight = pow(max(dot(V, -L), 0.0), 3.0) * h * 0.78;
          float dewGlint = pow(max(dot(normalize(L + V), vec3(0.0, 1.0, 0.0)), 0.0), 42.0) * uRoadMoisture * h * 0.45;

          vec3 ambBounce = max(uAmbientColor * 1.42, vec3(0.14, 0.18, 0.16));
          vec3 color = albedo * (ambBounce * (0.58 + 0.52 * h) + uSunColor * (wrapDiffuse * 0.95 + backLight))
                     + uSunColor * (dewGlint + max(0.0, vWind) * h * 0.06);

          vec3 toFrag = vWorldPos - uCarPos;
          float carDist = length(toFrag.xz);
          if (uHeadlightsOn > 0.5 && carDist < 68.0 && abs(toFrag.y) < 5.0) {
            vec2 dir2 = normalize(toFrag.xz + vec2(0.0001));
            float cone = dot(dir2, normalize(uCarForward.xz));
            float beam = smoothstep(0.60, 0.95, cone) * (1.0 - smoothstep(2.0, 68.0, carDist));
            color += vec3(1.0, 0.94, 0.82) * beam * (0.28 + h * 0.42);
          }

          if (uSparkIntensity > 0.02) {
            float sDist = length(vWorldPos - uSparkPos);
            if (sDist < 12.0) {
              float sFall = 1.0 - smoothstep(0.4, 12.0, sDist);
              color += vec3(1.0, 0.58, 0.14) * sFall * sFall * uSparkIntensity * 0.65;
            }
          }

          float sunScatter = pow(max(dot(-V, L), 0.0), 4.0);
          vec3 aerialFog = mix(uFogColor, mix(uFogColor, uSunColor, 0.50), sunScatter * 0.38);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          color = mix(color, aerialFog, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
        }
      `,
    });

    allGrassMats.push(grassBladesMat);
    const grassBladesMesh = new THREE.Mesh(grassInstGeo, grassBladesMat);
    grassBladesMesh.frustumCulled = false;
    groundGroup.add(grassBladesMesh);

    const grassCellX = new Int32Array(GRASS_COUNT).fill(999999);
    const grassCellZ = new Int32Array(GRASS_COUNT).fill(999999);
    let lastGrassCX = 999999;
    let lastGrassCZ = 999999;

    const biomeRGB = {
      metro: [0.22, 0.44, 0.18],
      palm: [0.30, 0.52, 0.22],
      pinecrest: [0.16, 0.38, 0.18],
      apexia: [0.20, 0.44, 0.20],
      kuroshio: [0.16, 0.40, 0.22],
      solara: [0.34, 0.50, 0.20],
      aeroport: [0.22, 0.42, 0.20],
      redrock: [0.56, 0.36, 0.18],
      portwest: [0.20, 0.38, 0.22],
      glacier: [0.76, 0.84, 0.90],
    };

    function classifyGrassPoint(wx, wz) {
      if (isPointInTunnel(wx, wz, 0)) return null;

      let islandId = null;
      for (let i = 0; i < ISLANDS.length; i++) {
        const isl = ISLANDS[i];
        if (wx >= isl.minX + 2.5 && wx <= isl.maxX - 2.5 && wz >= isl.minZ + 2.5 && wz <= isl.maxZ - 2.5) {
          if (isl.hole && wx > isl.hole.minX - 2.5 && wx < isl.hole.maxX + 2.5 && wz > isl.hole.minZ - 2.5 && wz < isl.hole.maxZ + 2.5) {
            return null;
          }
          islandId = isl.id;
          break;
        }
      }
      if (!islandId) return null;
      if (islandId === "glacier" || islandId === "redrock") return null;
      if (islandId === "palm" && wx > 975 && wx < 1645 && wz > 296 && wz < 360) return null;
      const tHoles = window.HorizonRoads && window.HorizonRoads.ISLAND_TRENCH_HOLES[islandId];
      if (tHoles) {
        for (let i = 0; i < tHoles.length; i++) {
          const th = tHoles[i];
          if (wx >= th.minX - 2.0 && wx <= th.maxX + 2.0 && wz >= th.minZ - 2.0 && wz <= th.maxZ + 2.0) return null;
        }
      }

      for (let i = 0; i < flatRoadRects.length; i++) {
        const r = flatRoadRects[i];
        if (wx >= r.minX - 1.35 && wx <= r.maxX + 1.35 && wz >= r.minZ - 1.35 && wz <= r.maxZ + 1.35) return null;
      }

      if (isOnSidewalk(wx, wz, 0.45)) return null;
      if (customRoads && customRoads.isPointOnRoad(wx, wz, 1.65, 3.6)) return null;

      if (wx >= SKYWAY_EW.rampUpStart - 5 && wx <= SKYWAY_EW.rampDownEnd + 5 && Math.abs(wz - SKYWAY_EW.coord) <= SKYWAY_EW.halfW + 2.0) {
        if (evalSkywayDeck(wx, SKYWAY_EW).h < 3.8) return null;
      }
      if (wz >= SKYWAY_NS.rampUpStart - 5 && wz <= SKYWAY_NS.rampDownEnd + 5 && Math.abs(wx - SKYWAY_NS.coord) <= SKYWAY_NS.halfW + 2.0) {
        if (evalSkywayDeck(wz, SKYWAY_NS).h < 3.8) return null;
      }
      if (wx >= SKYWAY_SOLARA.rampUpStart - 5 && wx <= SKYWAY_SOLARA.rampDownEnd + 5 && Math.abs(wz - SKYWAY_SOLARA.coord) <= SKYWAY_SOLARA.halfW + 2.0) {
        if (evalSkywayDeck(wx, SKYWAY_SOLARA).h < 3.8) return null;
      }

      let inCircuitInfield = false;
      if (islandId === "apexia" && wx >= 425 && wx <= 1585 && wz >= 720 && wz <= 1455) {
        const tp = circuitData.getTrackProgress(wx, wz);
        if (tp.distToCenter < CIRCUIT_HALF_W + 2.15) return null;
        inCircuitInfield = true;
      }

      if (wx >= -230 && wx <= -112 && wz >= -324 && wz <= -244) return null;
      for (let i = 0; i < carWashZones.length; i++) {
        const cw = carWashZones[i];
        if (wx >= cw.apronMinX - 1.5 && wx <= cw.apronMaxX + 1.5 && wz >= cw.apronMinZ - 1.5 && wz <= cw.apronMaxZ + 1.5) {
          return null;
        }
      }
      for (let i = 0; i < tireGarageZones.length; i++) {
        const tg = tireGarageZones[i];
        if (wx >= tg.apronMinX - 2.0 && wx <= tg.apronMaxX + 2.0 && wz >= tg.apronMinZ - 2.0 && wz <= tg.apronMaxZ + 2.0) {
          return null;
        }
      }

      for (let i = 0; i < ramps.length; i++) {
        if (Math.abs(wx - ramps[i].x) < 16 && Math.abs(wz - ramps[i].z) < 16) return null;
      }

      const nearby = getNearbyColliders(wx, wz);
      for (let i = 0; i < nearby.length; i++) {
        const c = nearby[i];
        if (c.minY > 1.5) continue;
        if (wx >= c.minX - 0.8 && wx <= c.maxX + 0.8 && wz >= c.minZ - 0.8 && wz <= c.maxZ + 0.8) return null;
      }

      return { islandId, inCircuitInfield };
    }

    function updateGrassField(camX, camZ) {
      const cIX = Math.floor(camX / GRASS_STEP);
      const cIZ = Math.floor(camZ / GRASS_STEP);
      if (cIX === lastGrassCX && cIZ === lastGrassCZ) return;
      lastGrassCX = cIX;
      lastGrassCZ = cIZ;

      let dirty = false;
      for (let dz = -GRASS_HALF; dz < GRASS_HALF; dz++) {
        const iz = cIZ + dz;
        const sz = ((iz % GRASS_GRID) + GRASS_GRID) % GRASS_GRID;
        const rowOff = sz * GRASS_GRID;

        for (let dx = -GRASS_HALF; dx < GRASS_HALF; dx++) {
          const ix = cIX + dx;
          const sx = ((ix % GRASS_GRID) + GRASS_GRID) % GRASS_GRID;
          const slot = rowOff + sx;

          if (grassCellX[slot] === ix && grassCellZ[slot] === iz) continue;
          grassCellX[slot] = ix;
          grassCellZ[slot] = iz;
          dirty = true;

          const jx = hash21JS(ix * 1.13, iz * 1.71);
          const jz = hash21JS(ix * 2.31 + 13.7, iz * 0.91 + 7.3);
          const wx = (ix + 0.1 + jx * 0.8) * GRASS_STEP;
          const wz = (iz + 0.1 + jz * 0.8) * GRASS_STEP;

          const pIdx = slot * 4;
          const info = classifyGrassPoint(wx, wz);

          if (!info) {
            grassPosArr[pIdx] = wx;
            grassPosArr[pIdx + 1] = 0.0;
            grassPosArr[pIdx + 2] = wz;
            grassPosArr[pIdx + 3] = 0.0;
            continue;
          }

          const meadowNoise = noise2DJS(wx * 0.06, wz * 0.06);
          const hScale = info.inCircuitInfield ? 0.34 + meadowNoise * 0.24 : 0.48 + meadowNoise * 0.56 + jx * 0.16;

          grassPosArr[pIdx] = wx;
          grassPosArr[pIdx + 1] = hScale;
          grassPosArr[pIdx + 2] = wz;
          grassPosArr[pIdx + 3] = jz * Math.PI * 2;

          const base = biomeRGB[info.islandId] || biomeRGB.metro;
          const warmth = 0.85 + meadowNoise * 0.34;
          grassStyleArr[pIdx] = base[0] * warmth;
          grassStyleArr[pIdx + 1] = base[1] * (0.9 + jx * 0.22);
          grassStyleArr[pIdx + 2] = base[2] * (0.85 + jz * 0.24);

          const flRoll = hash21JS(ix + 31.4, iz - 19.2);
          grassStyleArr[pIdx + 3] = !info.inCircuitInfield && flRoll > 0.86
            ? (flRoll > 0.95 ? 3.0 : flRoll > 0.91 ? 2.0 : 1.0)
            : 0.0;
        }
      }

      if (dirty) {
        grassPosAttr.needsUpdate = true;
        grassStyleAttr.needsUpdate = true;
      }
    }

    // =========================================================================
    // 16C. PHYSICALLY CALIBRATED 128x128 SHALLOW-WATER SIM + 3D PUDDLE SURFACE
    // =========================================================================
    const SIM_RES = 128;
    const SIM_TEXEL_WORLD = 0.28;
    const SIM_SIZE = SIM_RES * SIM_TEXEL_WORLD;

    const simOpts = {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    };
    let simTargetRead = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, simOpts);
    let simTargetWrite = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, simOpts);

    const simOrthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simScene = new THREE.Scene();
    const simQuadGeo = new THREE.PlaneGeometry(2, 2);

    const simClearMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `void main() { gl_FragColor = vec4(127.0 / 255.0, 1.0, 127.0 / 255.0, 1.0); }`,
    });

    const simStepMat = new THREE.ShaderMaterial({
      uniforms: {
        tPrev: { value: simTargetRead.texture },
        uSimOrigin: { value: new THREE.Vector2(0, 0) },
        uSimSize: { value: SIM_SIZE },
        uScrollTexels: { value: new THREE.Vector2(0, 0) },
        uPuddleLevel: { value: 0.0 },
        uInOcean: { value: 0.0 },
        uCarOnPaved: { value: 1.0 },
        uCarPos: { value: new THREE.Vector3(0, 0, 45) },
        uCarForward: { value: new THREE.Vector3(0, 0, -1) },
        uCarVel: { value: new THREE.Vector3(0, 0, 0) },
        uWheelX: { value: 1.08 },
        uWheelZ: { value: 1.38 },
        uCarHalfW: { value: 1.1 },
        uCarHalfL: { value: 2.3 },
        uBrakePedal: { value: 0.0 },
        uImpactPulse: { value: 0.0 },
        uRainIntensity: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tPrev;
        uniform vec2 uSimOrigin;
        uniform float uSimSize;
        uniform vec2 uScrollTexels;
        uniform float uPuddleLevel;
        uniform float uInOcean;
        uniform float uCarOnPaved;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform vec3 uCarVel;
        uniform float uWheelX;
        uniform float uWheelZ;
        uniform float uCarHalfW;
        uniform float uCarHalfL;
        uniform float uBrakePedal;
        uniform float uImpactPulse;
        uniform float uRainIntensity;
        uniform float uTime;

        varying vec2 vUv;
        const float INV_RES = 1.0 / 128.0;

        vec2 encode16(float h) {
          float v = clamp(floor((h * 0.5 + 0.5) * 65534.0 + 0.5), 0.0, 65534.0);
          float hi = floor(v / 256.0);
          float lo = v - hi * 256.0;
          return vec2(hi / 255.0, lo / 255.0);
        }

        float decode16(vec2 p) {
          float v = floor(p.x * 255.0 + 0.5) * 256.0 + floor(p.y * 255.0 + 0.5);
          return (v / 65534.0) * 2.0 - 1.0;
        }

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float sampleWaterDomain(vec2 xz) {
          if (uInOcean > 0.5) return 1.0;
          if (uPuddleLevel <= 0.02) return 0.0;
          float p1 = noise2D(xz * 0.032);
          float p2 = noise2D(xz * 0.075 + vec2(11.3, 7.1));
          float p3 = noise2D(xz * 0.17 + vec2(3.7, 19.4));
          float n = clamp((p1 * 0.56 + p2 * 0.30 + p3 * 0.14 - 0.24) / 0.52, 0.0, 1.0);
          float thresh = 0.84 - uPuddleLevel * 0.44;
          return smoothstep(thresh - 0.02, thresh + 0.04, n) * smoothstep(0.02, 0.22, uPuddleLevel);
        }

        vec2 readState(vec2 uv) {
          if (uv.x < 0.008 || uv.x > 0.992 || uv.y < 0.008 || uv.y > 0.992) return vec2(0.0);
          vec4 s = texture2D(tPrev, uv);
          return vec2(decode16(s.rg), decode16(s.ba));
        }

        float tireWaterImpulse(vec2 worldXZ, vec2 wheelXZ, vec2 velDir, vec2 sideDir, float speed, float driftLat, float isFront) {
          vec2 d = worldXZ - wheelXZ;
          float dSq = dot(d, d);
          if (dSq > 3.6) return 0.0;

          float spdFactor = clamp(speed / 26.0, 0.0, 1.15);
          // Smooth Gaussian trough + wide flowing liquid V-wake shoulders (zero jagged spikes)
          float tread = exp(-dSq * 4.2);
          float imp = -tread * (0.065 + 0.125 * spdFactor);

          float latOff = dot(d, sideDir);
          float fwdOff = dot(d, velDir);
          float _shLat = abs(latOff) - 0.58; float _shFwd = fwdOff + 0.18; float shoulder = exp(-(_shLat * _shLat) * 4.5 - (_shFwd * _shFwd) * 2.8);
          imp += shoulder * (0.048 + 0.105 * spdFactor);

          if (abs(driftLat) > 2.2) {
            float driftMag = clamp((abs(driftLat) - 2.2) / 14.0, 0.0, 1.0);
            vec2 slidePos = wheelXZ + velDir * 0.55;
            imp += exp(-dot(worldXZ - slidePos, worldXZ - slidePos) * 2.2) * 0.11 * driftMag;
          }

          if (isFront > 0.5 && uBrakePedal > 0.3 && speed > 4.5) {
            vec2 brkPos = wheelXZ + velDir * 0.65;
            imp += exp(-dot(worldXZ - brkPos, worldXZ - brkPos) * 3.2) * 0.08 * uBrakePedal * spdFactor;
          }

          return imp;
        }

        void main() {
          vec2 worldXZ = uSimOrigin + (vUv - 0.5) * uSimSize;
          float waterDomain = sampleWaterDomain(worldXZ);

          if (waterDomain < 0.01) {
            gl_FragColor = vec4(127.0 / 255.0, 1.0, 127.0 / 255.0, 1.0);
            return;
          }

          vec2 oldUv = vUv + uScrollTexels * INV_RES;
          vec2 cState = readState(oldUv);
          float hCur = cState.x;
          float hPrev = cState.y;

          float hL = readState(oldUv + vec2(-INV_RES, 0.0)).x;
          float hR = readState(oldUv + vec2( INV_RES, 0.0)).x;
          float hD = readState(oldUv + vec2(0.0, -INV_RES)).x;
          float hU = readState(oldUv + vec2(0.0,  INV_RES)).x;

          // Faster wave propagation & lower damping so sweeping V-wakes travel far across puddles
          float waveC2 = mix(0.175, 0.24, uInOcean);
          float damp = mix(0.968, 0.976, uInOcean);

          float lap = (hL + hR + hD + hU) - 4.0 * hCur;
          float hNext = (2.0 * hCur - hPrev) + waveC2 * lap;

          vec2 edgeDist = min(vUv, 1.0 - vUv);
          float borderDamp = smoothstep(0.0, 0.08, min(edgeDist.x, edgeDist.y));
          float shoreDamp = mix(0.75, 1.0, smoothstep(0.05, 0.45, waterDomain));
          hNext *= damp * borderDamp * shoreDamp;

          vec2 carV = uCarVel.xz;
          float speed = length(carV);

          // Strict contact gate: only inject waves from tires that are physically inside the puddle or ocean
          if ((uCarOnPaved > 0.5 || uInOcean > 0.5) && uCarPos.y < 0.75 && uCarPos.y > -1.0) {
            vec2 cF = normalize(uCarForward.xz + vec2(0.0001));
            vec2 cR = vec2(-cF.y, cF.x);

            if (speed > 0.65) {
              vec2 velDir = carV / speed;
              vec2 sideDir = vec2(-velDir.y, velDir.x);
              float driftLat = dot(carV, cR);

              vec2 wFL = uCarPos.xz - cR * uWheelX + cF * uWheelZ;
              vec2 wFR = uCarPos.xz + cR * uWheelX + cF * uWheelZ;
              vec2 wRL = uCarPos.xz - cR * uWheelX - cF * uWheelZ;
              vec2 wRR = uCarPos.xz + cR * uWheelX - cF * uWheelZ;

              float cFL = uInOcean > 0.5 ? 1.0 : smoothstep(0.14, 0.36, sampleWaterDomain(wFL));
              float cFR = uInOcean > 0.5 ? 1.0 : smoothstep(0.14, 0.36, sampleWaterDomain(wFR));
              float cRL = uInOcean > 0.5 ? 1.0 : smoothstep(0.14, 0.36, sampleWaterDomain(wRL));
              float cRR = uInOcean > 0.5 ? 1.0 : smoothstep(0.14, 0.36, sampleWaterDomain(wRR));

              float imp = 0.0;
              if (cFL > 0.01) imp += tireWaterImpulse(worldXZ, wFL, velDir, sideDir, speed, driftLat, 1.0) * cFL;
              if (cFR > 0.01) imp += tireWaterImpulse(worldXZ, wFR, velDir, sideDir, speed, driftLat, 1.0) * cFR;
              if (cRL > 0.01) imp += tireWaterImpulse(worldXZ, wRL, velDir, sideDir, speed, driftLat, 0.0) * cRL;
              if (cRR > 0.01) imp += tireWaterImpulse(worldXZ, wRR, velDir, sideDir, speed, driftLat, 0.0) * cRR;

              if (uInOcean > 0.5 && speed > 4.0) {
                vec2 rel = worldXZ - uCarPos.xz;
                float lf = dot(rel, cF);
                float lr = dot(rel, cR);
                float _bwF = lf - uCarHalfL * 0.85; float _bwR = lr / max(0.8, uCarHalfW * 1.15); float bow = exp(-(_bwF * _bwF) * 1.1 - (_bwR * _bwR));
                imp += bow * 0.22 * clamp(speed / 18.0, 0.0, 1.0);
              }
              hNext += imp * waterDomain;
            }

            if (uImpactPulse > 0.01) {
              float carInWater = uInOcean > 0.5 ? 1.0 : smoothstep(0.14, 0.36, sampleWaterDomain(uCarPos.xz));
              if (carInWater > 0.01) {
                vec2 rel = worldXZ - uCarPos.xz;
                float d = length(rel);
                float _crD = d - 1.9; float crater = -exp(-d * d * 0.55) * 0.42 + exp(-(_crD * _crD) * 1.4) * 0.30;
                hNext += crater * uImpactPulse * waterDomain * carInWater;
              }
            }
          }

          // Zero raindrop wave injection here — untouched puddles stay mirror-still until a tire slices through
          if (abs(hNext) < 0.0012 && abs(hCur) < 0.0012) hNext = 0.0;
          hNext = clamp(hNext, -0.95, 0.95);
          gl_FragColor = vec4(encode16(hNext), encode16(hCur));
        }
      `,
    });

    const simQuad = new THREE.Mesh(simQuadGeo, simClearMat);
    simScene.add(simQuad);

    waterMat.uniforms.uWaveSimMap.value = simTargetRead.texture;
    waterMat.uniforms.uSimSize.value = SIM_SIZE;

    const PUDDLE_GRID = 36;
    const PUDDLE_STEP = 1.0;
    const PUDDLE_SIZE = PUDDLE_GRID * PUDDLE_STEP;
    const PUDDLE_VERTS = (PUDDLE_GRID + 1) * (PUDDLE_GRID + 1);

    const puddle3DGeo = new THREE.PlaneGeometry(PUDDLE_SIZE, PUDDLE_SIZE, PUDDLE_GRID, PUDDLE_GRID);
    puddle3DGeo.rotateX(-Math.PI / 2);
    const puddleMaskArr = new Float32Array(PUDDLE_VERTS);
    const puddleMaskAttr = new THREE.BufferAttribute(puddleMaskArr, 1);
    puddle3DGeo.setAttribute("aRoadMask", puddleMaskAttr);

    const puddle3DMat = new THREE.ShaderMaterial({
      uniforms: {
        uReflMap: { value: reflTarget.texture },
        uWaveSimMap: { value: simTargetRead.texture },
        uSimOrigin: { value: new THREE.Vector2(0, 0) },
        uSimSize: { value: SIM_SIZE },
        uResolution: { value: drawingBufferSize.clone() },
        uTime: { value: 0.0 },
        uRTEnabled: { value: 1.0 },
        uPuddleLevel: { value: 0.0 },
        uRainIntensity: { value: 0.0 },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.3, -0.5).normalize() },
        uSunColor: { value: new THREE.Color(0xffa45b) },
        uAmbientColor: { value: new THREE.Color(0x523c46) },
        uFogColor: { value: new THREE.Color(0xb85247) },
        uFogDensity: { value: 0.0006 },
        uCarPos: { value: new THREE.Vector3(0, 0, 45) },
        uCarForward: { value: new THREE.Vector3(0, 0, -1) },
        uCarHalfL: { value: 2.35 },
        uHeadlightsOn: { value: 1.0 },
        uBrakeIntensity: { value: 0.45 },
        uNitroActive: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `
        attribute float aRoadMask;
        uniform sampler2D uWaveSimMap;
        uniform vec2 uSimOrigin;
        uniform float uSimSize;
        uniform float uPuddleLevel;

        varying vec3 vWorldPos;
        varying vec3 vNormal3D;
        varying float vRoadMask;
        varying float vEdgeFade;

        float decode16(vec2 p) {
          float v = floor(p.x * 255.0 + 0.5) * 256.0 + floor(p.y * 255.0 + 0.5);
          return (v / 65534.0) * 2.0 - 1.0;
        }

        float sampleSimH(vec2 uv) {
          vec2 texel = uv * 128.0 - 0.5;
          vec2 i0 = floor(texel);
          vec2 f = fract(texel);
          float h00 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h10 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h01 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          float h11 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
        }

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float puddleField(vec2 p) {
          float p1 = noise2D(p * 0.032);
          float p2 = noise2D(p * 0.075 + vec2(11.3, 7.1));
          float p3 = noise2D(p * 0.17 + vec2(3.7, 19.4));
          return clamp((p1 * 0.56 + p2 * 0.30 + p3 * 0.14 - 0.24) / 0.52, 0.0, 1.0);
        }

        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);

          vec2 localDist = abs(position.xz);
          float edgeFade = 1.0 - smoothstep(11.5, 17.5, max(localDist.x, localDist.y));
          vRoadMask = aRoadMask;
          vEdgeFade = edgeFade;

          float pNoise = puddleField(wp.xz);
          float thresh = 0.84 - uPuddleLevel * 0.44;
          float p = smoothstep(thresh - 0.02, thresh + 0.04, pNoise) * smoothstep(0.02, 0.22, uPuddleLevel) * aRoadMask * edgeFade;

          // Completely flat geometry above the 3D road crown — 100% smooth per-pixel liquid ripples (zero triangular waves!)
          wp.y = 0.064;
          vNormal3D = vec3(0.0, 1.0, 0.0);

          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uReflMap;
        uniform sampler2D uWaveSimMap;
        uniform vec2 uSimOrigin;
        uniform float uSimSize;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform float uRTEnabled;
        uniform float uPuddleLevel;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uAmbientColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uCarPos;
        uniform vec3 uCarForward;
        uniform float uCarHalfL;
        uniform float uHeadlightsOn;
        uniform float uBrakeIntensity;
        uniform float uNitroActive;

        varying vec3 vWorldPos;
        varying vec3 vNormal3D;
        varying float vRoadMask;
        varying float vEdgeFade;

        float decode16(vec2 p) {
          float v = floor(p.x * 255.0 + 0.5) * 256.0 + floor(p.y * 255.0 + 0.5);
          return (v / 65534.0) * 2.0 - 1.0;
        }

        float sampleSimH(vec2 uv) {
          vec2 texel = uv * 128.0 - 0.5;
          vec2 i0 = floor(texel);
          vec2 f = fract(texel);
          float h00 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h10 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 0.5)) / 128.0, 0.004, 0.996)).rg);
          float h01 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(0.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          float h11 = decode16(texture2D(uWaveSimMap, clamp((i0 + vec2(1.5, 1.5)) / 128.0, 0.004, 0.996)).rg);
          return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
        }

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float puddleField(vec2 p) {
          float p1 = noise2D(p * 0.032);
          float p2 = noise2D(p * 0.075 + vec2(11.3, 7.1));
          float p3 = noise2D(p * 0.17 + vec2(3.7, 19.4));
          return clamp((p1 * 0.56 + p2 * 0.30 + p3 * 0.14 - 0.24) / 0.52, 0.0, 1.0);
        }

        void main() {
          float pNoise = puddleField(vWorldPos.xz);
          float thresh = 0.84 - uPuddleLevel * 0.44;
          float puddle = smoothstep(thresh - 0.02, thresh + 0.04, pNoise)
                       * smoothstep(0.02, 0.22, uPuddleLevel)
                       * smoothstep(0.35, 0.85, vRoadMask)
                       * vEdgeFade;
          if (puddle < 0.015) discard;

          vec2 simUv = (vWorldPos.xz - uSimOrigin) / uSimSize + 0.5;
          float e = 1.0 / 128.0;
          float hC = sampleSimH(simUv);
          float hL = sampleSimH(simUv - vec2(e, 0.0));
          float hR = sampleSimH(simUv + vec2(e, 0.0));
          float hD = sampleSimH(simUv - vec2(0.0, e));
          float hU = sampleSimH(simUv + vec2(0.0, e));

          // Only render the 3D flowing liquid wave layer where waves are actually moving (untouched puddles stay clear)
          vec2 simGrad = vec2(hL - hR, hD - hU) * 1.15;
          float gradMag = length(simGrad);
          float waveEnergy = clamp(gradMag * 2.2 + abs(hC) * 2.8, 0.0, 1.0);
          if (waveEnergy < 0.015) discard;

          vec3 toCam = cameraPosition - vWorldPos;
          float camDist = length(toCam);
          vec3 V = toCam / max(camDist, 0.0001);
          vec3 L = normalize(uSunDir);

          vec3 N = normalize(normalize(vNormal3D) + vec3(simGrad.x, 0.0, simGrad.y));
          float NdotV = max(dot(N, V), 0.0);
          float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 4.6);

          // Transparent liquid tint (no opaque white foam wall!)
          vec3 color = vec3(0.04, 0.08, 0.12) * (uAmbientColor + uSunColor * 0.35);

          if (uRTEnabled > 0.5) {
            vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
            vec2 reflUv = vec2(screenUv.x, 1.0 - screenUv.y);
            // Smooth, unbroken liquid refraction shift (never shatters!)
            reflUv = clamp(reflUv + vec2(N.x * 0.024, N.z * 0.042), vec2(0.002), vec2(0.998));
            vec3 refl = min(texture2D(uReflMap, reflUv).rgb, vec3(1.1)) * 0.94;
            color = mix(color, refl, clamp(0.26 + fresnel * 0.66, 0.0, 0.88));
          }

          // Soft glossy liquid glint along curved ripple crests (never blows out to white)
          vec3 H = normalize(L + V);
          float rawGlint = pow(max(dot(N, H), 0.0), 190.0) * (0.65 + gradMag * 1.4);
          float specGlint = rawGlint / (1.0 + rawGlint * 0.65);
          float rimSheen = pow(1.0 - NdotV, 3.2) * gradMag * 0.28;
          color += uSunColor * specGlint + (uAmbientColor + vec3(0.25, 0.36, 0.48)) * rimSheen;

          vec3 toFrag = vWorldPos - uCarPos;
          float carDist = length(toFrag.xz);
          if (uHeadlightsOn > 0.5 && carDist < 54.0) {
            vec2 dir2 = normalize(toFrag.xz + vec2(0.0001));
            float cone = dot(dir2, normalize(uCarForward.xz));
            float beam = smoothstep(0.58, 0.95, cone) * (1.0 - smoothstep(2.0, 54.0, carDist));
            vec3 hL = normalize(vec3(uCarPos.x - vWorldPos.x, 0.95, uCarPos.z - vWorldPos.z));
            float hSpec = pow(max(dot(N, normalize(hL + V)), 0.0), 96.0);
            color += vec3(1.0, 0.94, 0.84) * beam * hSpec * 1.45;
          }

          vec3 rearPos = uCarPos - uCarForward * (uCarHalfL + 0.1);
          float rearDist = length(vWorldPos.xz - rearPos.xz);
          if (rearDist < 6.8) {
            vec2 rearDir = (vWorldPos.xz - rearPos.xz) / max(rearDist, 0.001);
            float rearCone = smoothstep(0.05, 0.65, dot(rearDir, -normalize(uCarForward.xz + vec2(0.0001))));
            float tFall = (1.0 - smoothstep(0.5, 6.8, rearDist)) * rearCone;
            color += vec3(1.0, 0.14, 0.10) * tFall * uBrakeIntensity * (0.04 + gradMag * 0.20) * (0.25 + 0.75 * uHeadlightsOn);
            if (uNitroActive > 0.5) {
              color += vec3(0.18, 0.84, 1.0) * tFall * (0.25 + gradMag * 1.0);
            }
          }

          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

          // Clear translucent liquid alpha so asphalt & crosswalk stripes stay visible underneath
          float liquidAlpha = puddle * smoothstep(0.015, 0.28, waveEnergy) * clamp(0.14 + fresnel * 0.42 + gradMag * 0.32, 0.0, 0.58);
          gl_FragColor = vec4(color, liquidAlpha);
          #include <tonemapping_fragment>
        }
      `,
    });

    const puddle3DMesh = new THREE.Mesh(puddle3DGeo, puddle3DMat);
    puddle3DMesh.frustumCulled = false;
    puddle3DMesh.visible = false;
    waterGroup.add(puddle3DMesh);

    let simInitialized = false;
    let simSnapIX = 0;
    let simSnapIZ = 0;
    let simAccum = 0;
    let lastPuddleSnapX = 999999;
    let lastPuddleSnapZ = 999999;

    function resetWaterSim(renderer, cx = 0, cz = 45) {
      if (!renderer) return;
      simSnapIX = Math.round(cx / SIM_TEXEL_WORLD);
      simSnapIZ = Math.round(cz / SIM_TEXEL_WORLD);
      const ox = simSnapIX * SIM_TEXEL_WORLD;
      const oz = simSnapIZ * SIM_TEXEL_WORLD;

      const prevRT = renderer.getRenderTarget();
      simQuad.material = simClearMat;
      renderer.setRenderTarget(simTargetRead);
      renderer.render(simScene, simOrthoCam);
      renderer.setRenderTarget(simTargetWrite);
      renderer.render(simScene, simOrthoCam);
      renderer.setRenderTarget(prevRT);

      simStepMat.uniforms.uSimOrigin.value.set(ox, oz);
      puddle3DMat.uniforms.uSimOrigin.value.set(ox, oz);
      waterMat.uniforms.uSimOrigin.value.set(ox, oz);
      simInitialized = true;
    }

    function stepWaterSim(renderer, dt, elapsed, carState, spec, rainIntensity, impactPulse = 0) {
      if (!renderer) return;
      waterMat.uniforms.uSimActive.value = carState.inWater ? 1.0 : 0.0;
      if (!simInitialized) resetWaterSim(renderer, carState.x, carState.z);

      const pLvl = puddle3DMat.uniforms.uPuddleLevel.value;
      if (pLvl <= 0.025 && !carState.inWater) return;

      const nextIX = Math.round(carState.x / SIM_TEXEL_WORLD);
      const nextIZ = Math.round(carState.z / SIM_TEXEL_WORLD);
      const dIX = nextIX - simSnapIX;
      const dIZ = nextIZ - simSnapIZ;

      if (Math.abs(dIX) > 48 || Math.abs(dIZ) > 48) {
        resetWaterSim(renderer, carState.x, carState.z);
        return;
      }

      simAccum = Math.min(simAccum + dt, 0.045);
      const FIXED_DT = 1 / 60;
      const steps = Math.min(2, Math.floor(simAccum / FIXED_DT));
      if (steps === 0) return;
      simAccum -= steps * FIXED_DT;

      const ox = nextIX * SIM_TEXEL_WORLD;
      const oz = nextIZ * SIM_TEXEL_WORLD;
      const fx = -Math.sin(carState.heading);
      const fz = -Math.cos(carState.heading);

      simStepMat.uniforms.uSimOrigin.value.set(ox, oz);
      const onPavedRoad = Boolean(
        carState.grounded &&
        !carState.inTunnel &&
        carState.surfaceClass !== "offroad" &&
        carState.surfaceClass !== "sidewalk"
      );
      simStepMat.uniforms.uPuddleLevel.value = carState.inTunnel ? 0.0 : pLvl;
      simStepMat.uniforms.uInOcean.value = carState.inWater ? 1.0 : 0.0;
      simStepMat.uniforms.uCarOnPaved.value = onPavedRoad ? 1.0 : 0.0;
      simStepMat.uniforms.uCarPos.value.set(carState.x, carState.y, carState.z);
      simStepMat.uniforms.uCarForward.value.set(fx, 0, fz);
      simStepMat.uniforms.uCarVel.value.set(carState.vx, carState.vy, carState.vz);
      simStepMat.uniforms.uWheelX.value = spec.wheelX;
      simStepMat.uniforms.uWheelZ.value = spec.wheelZ;
      simStepMat.uniforms.uCarHalfW.value = spec.bodyW * 0.5;
      simStepMat.uniforms.uCarHalfL.value = spec.bodyLen * 0.5;
      simStepMat.uniforms.uBrakePedal.value = carState.brakePedal || 0;
      simStepMat.uniforms.uRainIntensity.value = carState.inTunnel ? 0.0 : rainIntensity;
      simStepMat.uniforms.uTime.value = elapsed;

      const prevRT = renderer.getRenderTarget();
      simQuad.material = simStepMat;

      for (let s = 0; s < steps; s++) {
        simStepMat.uniforms.tPrev.value = simTargetRead.texture;
        simStepMat.uniforms.uScrollTexels.value.set(s === 0 ? dIX : 0, s === 0 ? dIZ : 0);
        simStepMat.uniforms.uImpactPulse.value = s === 0 ? impactPulse : 0.0;

        renderer.setRenderTarget(simTargetWrite);
        renderer.render(simScene, simOrthoCam);

        const tmp = simTargetRead;
        simTargetRead = simTargetWrite;
        simTargetWrite = tmp;
      }

      renderer.setRenderTarget(prevRT);
      simSnapIX = nextIX;
      simSnapIZ = nextIZ;

      puddle3DMat.uniforms.uWaveSimMap.value = simTargetRead.texture;
      puddle3DMat.uniforms.uSimOrigin.value.set(ox, oz);
      waterMat.uniforms.uWaveSimMap.value = simTargetRead.texture;
      waterMat.uniforms.uSimOrigin.value.set(ox, oz);
    }

    function syncPuddle3DMesh(carX, carZ, carY) {
      const pLvl = puddle3DMat.uniforms.uPuddleLevel.value;
      if (pLvl <= 0.025 || carY > 2.2 || carY < -1.0) {
        puddle3DMesh.visible = false;
        return;
      }
      puddle3DMesh.visible = true;

      const snapX = Math.round(carX / PUDDLE_STEP) * PUDDLE_STEP;
      const snapZ = Math.round(carZ / PUDDLE_STEP) * PUDDLE_STEP;
      if (snapX === lastPuddleSnapX && snapZ === lastPuddleSnapZ) return;
      lastPuddleSnapX = snapX;
      lastPuddleSnapZ = snapZ;

      puddle3DMesh.position.set(snapX, 0, snapZ);

      const half = PUDDLE_SIZE * 0.5;
      const minBX = snapX - half;
      const maxBX = snapX + half;
      const minBZ = snapZ - half;
      const maxBZ = snapZ + half;

      const activeRects = [];
      for (let i = 0; i < flatRoadRects.length; i++) {
        const r = flatRoadRects[i];
        if (r.maxX >= minBX && r.minX <= maxBX && r.maxZ >= minBZ && r.minZ <= maxBZ) {
          activeRects.push(r);
        }
      }
      const checkCircuit = maxBX >= 425 && minBX <= 1585 && maxBZ >= 720 && minBZ <= 1455;
      const cols = PUDDLE_GRID + 1;

      for (let r = 0; r < cols; r++) {
        const wz = minBZ + r * PUDDLE_STEP;
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const wx = minBX + c * PUDDLE_STEP;
          let onPave = false;
          if (!isPointInTunnel(wx, wz, 0)) {
            for (let k = 0; k < activeRects.length; k++) {
              const rect = activeRects[k];
              if (wx >= rect.minX + 0.3 && wx <= rect.maxX - 0.3 && wz >= rect.minZ + 0.3 && wz <= rect.maxZ - 0.3) {
                onPave = true;
                break;
              }
            }
            if (!onPave && customRoads && customRoads.isPointOnRoad(wx, wz, -0.2, 0.45)) {
              onPave = true;
            }
            if (!onPave && checkCircuit) {
              const tp = circuitData.getTrackProgress(wx, wz);
              if (tp.distToCenter <= CIRCUIT_HALF_W - 0.2) onPave = true;
            }
          }
          puddleMaskArr[rowOff + c] = onPave ? 1.0 : 0.0;
        }
      }
      puddleMaskAttr.needsUpdate = true;
    }

    syncOceanPatch(0, 45);
    updateGrassField(0, 45);

    function updateWeather(dt, weatherPreset, cameraPos, car, inTunnel, onThunder) {
      syncOceanPatch(cameraPos.x, cameraPos.z);
      updateGrassField(cameraPos.x, cameraPos.z);
      syncPuddle3DMesh(car.x, car.z, car.y);

      if (weatherPreset.rainCount > 0 && !inTunnel) {
        const _activeRain = isMobileClient ? Math.floor(weatherPreset.rainCount * 0.45) : weatherPreset.rainCount;
        rainLines.visible = true;
        rainGeo.setDrawRange(0, _activeRain * 2);

        const cx = cameraPos.x;
        const cz = cameraPos.z;
        const cyBase = Math.max(0, cameraPos.y - 6);
        const halfXZ = RAIN_BOX_XZ * 0.5;
        const posAttr = rainGeo.attributes.position;

        for (let i = 0; i < _activeRain; i++) {
          const d = rainDrops[i];
          d.y -= weatherPreset.rainSpeed * d.spd * dt;
          d.x += weatherPreset.rainTiltX * dt;

          d.y = cyBase - 6 + (((d.y - (cyBase - 6)) % RAIN_BOX_Y) + RAIN_BOX_Y) % RAIN_BOX_Y;
          d.x = cx - halfXZ + (((d.x - (cx - halfXZ)) % RAIN_BOX_XZ) + RAIN_BOX_XZ) % RAIN_BOX_XZ;
          d.z = cz - halfXZ + (((d.z - (cz - halfXZ)) % RAIN_BOX_XZ) + RAIN_BOX_XZ) % RAIN_BOX_XZ;

          const dx = weatherPreset.rainTiltX * 0.045 * d.len;
          const idx = i * 6;
          rainPositions[idx] = d.x;
          rainPositions[idx + 1] = d.y;
          rainPositions[idx + 2] = d.z;
          rainPositions[idx + 3] = d.x - dx;
          rainPositions[idx + 4] = d.y + d.len;
          rainPositions[idx + 5] = d.z;
        }
        posAttr.needsUpdate = true;

        rainSplashGroup.visible = true;
        const activeBursts = Math.min(MAX_BURSTS, weatherPreset.splashCount);
        const fx = -Math.sin(car.heading);
        const fz = -Math.cos(car.heading);

        for (let i = 0; i < MAX_BURSTS; i++) {
          const b = bursts[i];
          if (i >= activeBursts) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            for (let k = 0; k < DROPS_PER_BURST; k++) {
              microDropInst.setMatrixAt(i * DROPS_PER_BURST + k, dummy.matrix);
            }
            continue;
          }

          b.age += dt;
          if (b.age >= b.life) {
            b.age = 0;
            b.life = 0.16 + Math.random() * 0.14;
            b.phase = Math.random() * Math.PI * 2;
            b.power = 0.72 + Math.random() * 0.58;
            const ahead = -6 + Math.random() * 44;
            const side = (Math.random() - 0.5) * 32;
            const sx = car.x + fx * ahead + fz * side;
            const sz = car.z + fz * ahead - fx * side;
            const surf = sampleSurface(sx, sz, car.y + 4.5, car.heading);
            if (surf.inTunnel || (!surf.onRoad && !surf.overWater)) {
              b.y = -999;
            } else {
              b.x = sx;
              b.y = surf.height + 0.05;
              b.z = sz;
            }
          }

          if (b.y < -10) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            for (let k = 0; k < DROPS_PER_BURST; k++) {
              microDropInst.setMatrixAt(i * DROPS_PER_BURST + k, dummy.matrix);
            }
            continue;
          }

          const t = b.age / b.life;
          const fadeScale = Math.sin(t * Math.PI) * b.power;
          const timeS = b.age;
          dummy.rotation.set(0, 0, 0);

          for (let k = 0; k < DROPS_PER_BURST; k++) {
            const ang = b.phase + k * ((Math.PI * 2) / DROPS_PER_BURST);
            const horizSpd = (0.75 + (k % 2) * 0.42) * b.power;
            const upSpd = (1.65 + (k % 3) * 0.38) * b.power;
            const dx = Math.cos(ang) * horizSpd * timeS;
            const dz = Math.sin(ang) * horizSpd * timeS;
            const dy = Math.max(0.0, upSpd * timeS - 6.8 * timeS * timeS);

            dummy.position.set(b.x + dx, b.y + dy, b.z + dz);
            const sc = Math.max(0.001, fadeScale * (0.72 + (k % 2) * 0.35));
            dummy.scale.set(sc, sc * 1.4, sc);
            dummy.updateMatrix();
            microDropInst.setMatrixAt(i * DROPS_PER_BURST + k, dummy.matrix);
          }
        }
        microDropInst.instanceMatrix.needsUpdate = true;
      } else {
        rainLines.visible = false;
        rainSplashGroup.visible = false;
      }

      if (weatherPreset.lightning) {
        nextLightningTimer -= dt;
        if (nextLightningTimer <= 0) {
          lightningFlash = 1.0;
          const angle = car.heading + (Math.random() - 0.5) * 1.4;
          const dist = 190 + Math.random() * 230;
          let bx = car.x - Math.sin(angle) * dist;
          let bz = car.z - Math.cos(angle) * dist;

          const attr = lightningBolt.geometry.attributes.position;
          for (let i = 0; i < 12; i++) {
            const y = 210 * (1 - i / 11);
            if (i > 0) {
              bx += (Math.random() - 0.5) * 18;
              bz += (Math.random() - 0.5) * 18;
            }
            attr.setXYZ(i, bx, y, bz);
          }
          attr.needsUpdate = true;
          boltMat.opacity = inTunnel ? 0 : 1.0;
          setTimeout(onThunder, 250 + Math.random() * 850);
          nextLightningTimer = 4.2 + Math.random() * 7.2;
        }
      }

      if (lightningFlash > 0.005) {
        lightningFlash *= Math.exp(-9.5 * dt);
        skyUniforms.uFlash.value = lightningFlash * 0.85;
        lightningLight.intensity = inTunnel ? 0 : lightningFlash * 4.2;
        boltMat.opacity = inTunnel ? 0 : Math.max(0, lightningFlash * 1.15);
      } else {
        skyUniforms.uFlash.value = 0;
        lightningLight.intensity = 0;
        boltMat.opacity = 0;
      }

      return lightningFlash;
    }

    function getZoneName(x, z, y = 0) {
      if (x >= -228 && x <= -114 && z >= -322 && z <= -246) {
        return y > 12.5 ? "METRO SKYLINE ROOFTOP DECK" : "METRO SPIRAL GARAGE";
      }
      for (let i = 0; i < carWashZones.length; i++) {
        const cw = carWashZones[i];
        if (x >= cw.apronMinX && x <= cw.apronMaxX && z >= cw.apronMinZ && z <= cw.apronMaxZ && y < 4.5) {
          return cw.name;
        }
      }
      for (let i = 0; i < tireGarageZones.length; i++) {
        const tg = tireGarageZones[i];
        if (x >= tg.apronMinX && x <= tg.apronMaxX && z >= tg.apronMinZ && z <= tg.apronMaxZ && y < 5.0) {
          return tg.name;
        }
      }
      if (customRoads) {
        const cr = customRoads.sampleSurface(x, z, y, 0);
        if (cr && cr.zone && Math.abs(cr.height - y) < 3.5) return cr.zone;
      }
      if (isPointInTunnel(x, z, y)) return y < -2.0 ? "PALM-SOLARA SUBSEA BAY TUNNEL" : "ALPINE RIDGE TUNNEL";
      if (y > 16.5 && z >= SKYWAY_NS.rampUpStart && z <= SKYWAY_NS.rampDownEnd && Math.abs(x - SKYWAY_NS.coord) <= 22) {
        return "METRO-APEXIA UPPER SKYWAY";
      }
      if (y > 6.5 && x >= SKYWAY_EW.rampUpStart && x <= SKYWAY_EW.rampDownEnd && Math.abs(z - SKYWAY_EW.coord) <= 22) {
        return "KUROSHIO-METRO SKYWAY";
      }
      if (y > 6.5 && x >= SKYWAY_SOLARA.rampUpStart && x <= SKYWAY_SOLARA.rampDownEnd && Math.abs(z - SKYWAY_SOLARA.coord) <= 22) {
        return "SOLARA ELEVATED SKYWAY";
      }
      if (x >= BRIDGE.startX - 10 && x <= BRIDGE.endX + 10 && Math.abs(z) <= 28) {
        return "GOLDEN BAY SUSPENSION BRIDGE";
      }
      if (z >= SOUTH_WEST_BRIDGE.startZ - 8 && z <= SOUTH_WEST_BRIDGE.endZ + 8 && Math.abs(x) <= 24) {
        return "APEXIA SKYWAY BRIDGE";
      }
      if (z >= SOUTH_EAST_BRIDGE.startZ - 8 && z <= SOUTH_EAST_BRIDGE.endZ + 8 && Math.abs(x - 1280) <= 24) {
        return "GRAND PRIX BRIDGE";
      }
      if (x >= WEST_APEXIA_BRIDGE.startX - 8 && x <= WEST_APEXIA_BRIDGE.endX + 8 && Math.abs(z - WEST_APEXIA_BRIDGE.z) <= 24) {
        return "KUROSHIO HARBOR LINK";
      }
      for (let i = 0; i < EXTRA_BRIDGES.length; i++) {
        const eb = EXTRA_BRIDGES[i];
        if (eb.axis === "x") {
          if (x >= eb.start - 8 && x <= eb.end + 8 && Math.abs(z - eb.coord) <= 24) return eb.name;
        } else {
          if (z >= eb.start - 8 && z <= eb.end + 8 && Math.abs(x - eb.coord) <= 24) return eb.name;
        }
      }
      const onViaductEW = x >= VIADUCT.eastStartX && x <= VIADUCT.curveCX + 160 && Math.abs(z + 1140) <= 28;
      const curveDist = Math.hypot(x - VIADUCT.curveCX, z - VIADUCT.curveCZ);
      const onViaductCurve =
        x >= VIADUCT.curveCX - 10 &&
        z <= VIADUCT.curveCZ + 10 &&
        curveDist >= VIADUCT.curveR - 22 &&
        curveDist <= VIADUCT.curveR + 22;
      const onViaductNS = Math.abs(x - 1280) <= 26 && z <= VIADUCT.southEndZ && z >= VIADUCT.curveCZ;
      if (
        (onViaductEW && (y > 4.5 || x < 1210)) ||
        (onViaductCurve && (y > 4.5 || x < 1210)) ||
        (onViaductNS && (y > 4.5 || z > -770))
      ) {
        return "NE COASTAL VIADUCT HIGHWAY";
      }
      if (x >= 415 && x <= 1595 && z >= 715 && z <= 1465) {
        return "APEXIA GRAND PRIX CIRCUIT";
      }
      for (let i = 0; i < ISLANDS.length; i++) {
        const isl = ISLANDS[i];
        if (x >= isl.minX && x <= isl.maxX && z >= isl.minZ && z <= isl.maxZ) {
          if (isl.hole && x > isl.hole.minX && x < isl.hole.maxX && z > isl.hole.minZ && z < isl.hole.maxZ) {
            return "PALM MARINA LAGOON";
          }
          return isl.name;
        }
      }
      return "GOLDEN BAY STRAIT";
    }

    const allRoadMats = [
      roadMatCity, roadMatHighway, roadMatBridge, roadMatRamp, roadMatCircuit,
      roadMatCobble, roadMatDirt, roadMatSnow, roadMatConcrete, roadMatBoardwalk, roadMatHK,
      roadMatInter, puddle3DMat,
    ];

    function setGrassUniform(name, val) {
      for (let i = 0; i < allGrassMats.length; i++) {
        const u = allGrassMats[i].uniforms[name];
        if (!u) continue;
        if (u.value && typeof u.value.copy === "function") u.value.copy(val);
        else u.value = val;
      }
    }

    function setRoadUniform(name, val) {
      for (let i = 0; i < allRoadMats.length; i++) {
        const u = allRoadMats[i].uniforms[name];
        if (!u) continue;
        if (u.value && typeof u.value.copy === "function") u.value.copy(val);
        else u.value = val;
      }
      setGrassUniform(name, val);
    }

    function setWaterUniform(name, val) {
      const u = waterMat.uniforms[name];
      if (!u) return;
      if (u.value && typeof u.value.copy === "function") u.value.copy(val);
      else u.value = val;
    }

    return {
      skyDome,
      skyUniforms,
      groundGroup,
      grassBladesMesh,
      waterGroup,
      roadGroup,
      roadShadowGroup,
      bridgeUndersideGroup,
      trafficGroup,
      boatsGroup,
      trafficLightsGroup,
      rainLines,
      rainSplashGroup,
      colliders,
      minimapBuildings,
      roadSegments,
      ramps,
      trafficCars,
      busStopZones,
      boats,
      trafficLights,
      circuitData,
      archDetailGroup,
      buildingMaterials,
      glassFacadeMats: [facadeMats.glass, facadeMats.cyber, facadeMats.solara],
      aiGlassMat,
      envReflectiveMats: [bridgeSteelRed, steelRailMat, apexiaPylonMat, poleMat],
      sidewalkMat: sidewalkMatRef,
      sidewalkRects,
      neonMaterials,
      bulbMat,
      roadShadowMat,
      getNearbyColliders,
      sampleSurface,
      isPointInTunnel,
      getZoneName,
      computeGPSRoute,
      setRoadUniform,
      setGrassUniform,
      setWaterUniform,
      setTrafficLighting,
      pedGroup,
      streetPropsGroup,
      carWashZones,
      tireGarageZones,
      speedTraps,
      serviceHubs,
      stepWaterSim,
      resetWaterSim,
      updateTrafficAndBoats,
      updatePedestrians,
      updateLivingWorld,
      updateWeather,
    };
  }

  return {
    CONFIG,
    WARP_POINTS,
    TIME_PRESETS,
    WEATHER_PRESETS,
    samplePuddleAt,
    createSoftBeamMaterial,
    buildWorld,
  };
})();