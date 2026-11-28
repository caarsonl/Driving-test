window.HorizonRoads = (() => {
  "use strict";

  function smooth01(t) {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  // Exact match to Golden Bay Bridge elevation (world.js BRIDGE)
  function evalGoldenBayH(x) {
    if (x <= 320 || x >= 960) return 0;
    const t = THREE.MathUtils.clamp((x - 320) / 640, 0, 1);
    return 24.0 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 1.6);
  }

  // Exact trench cutouts matching the analytic ramp start/end points
  const ISLAND_TRENCH_HOLES = {
    metro: [{ minX: 155.6, maxX: 174.4, minZ: -168, maxZ: 214 }],
    palm: [{ minX: 1520.2, maxX: 1539.8, minZ: -380, maxZ: -298 }],
    solara: [{ minX: 1520.2, maxX: 1539.8, minZ: -830, maxZ: -780 }],
  };

  // All 13 complex corridors with monotonic analytic height profiles on every elevated merge
  const CORRIDOR_DEFS = [
    {
      id: "metro_spiral",
      zone: "METRO STACK SPIRAL FLYOVER",
      kind: "viaduct",
      matKey: "bridge",
      halfW: 7.4,
      segs: 52,
      barriers: true,
      mergeCheck: true,
      neonIdx: 0,
      piers: true,
      analyticU(u) {
        if (u <= 0.23) return 11.5;
        if (u >= 0.72) return 22.0;
        return 11.5 + 10.5 * smooth01((u - 0.23) / 0.49);
      },
      pts: [
        [-238, 11.5, 60],
        [-212, 11.5, 61],
        [-180, 11.5, 79],
        [-148, 16.0, 128],
        [-132, 20.0, 186],
        [-106, 22.0, 236],
        [-75, 22.0, 272],
        [-72, 22.0, 296],
      ],
      gpsConnectStart: "sky_ew_e",
      gpsConnectEnd: "sky_ns_m",
    },
    {
      id: "transbay_overpass",
      zone: "TRANS-BAY LEVEL-4 OVERPASS",
      kind: "bridge",
      matKey: "bridge",
      halfW: 8.6,
      segs: 78,
      barriers: true,
      mergeCheck: true,
      neonIdx: 3,
      piers: true,
      analyticU(u) {
        if (u <= 0.06) return 22.0;
        if (u < 0.21) return 22.0 + 11.0 * smooth01((u - 0.06) / 0.15);
        if (u <= 0.58) return 33.0;
        if (u < 0.94) return 33.0 * (1 - smooth01((u - 0.58) / 0.36));
        return 0.0;
      },
      pts: [
        [-72, 22.0, 500],
        [-71, 22.0, 522],
        [-50, 22.0, 566],
        [85, 31.2, 582],
        [350, 33.0, 518],
        [650, 33.0, 425],
        [890, 17.0, 322],
        [985, 4.5, 268],
        [1038, 0.0, 260],
        [1080, 0.0, 260],
      ],
      gpsConnectStart: "sky_ns_m",
      gpsConnectEnd: "p_1080_s",
    },
    {
      id: "gp_diversion",
      zone: "APEXIA GP EXPRESS DIVERSION",
      kind: "viaduct",
      matKey: "bridge",
      halfW: 7.6,
      segs: 56,
      barriers: true,
      mergeCheck: true,
      neonIdx: 1,
      piers: true,
      analyticU(u) {
        if (u <= 0.17) return 22.0;
        if (u >= 0.89) return 0.0;
        return 22.0 * (1 - smooth01((u - 0.17) / 0.72));
      },
      pts: [
        [-72, 22.0, 740],
        [-71, 22.0, 762],
        [-50, 22.0, 812],
        [35, 16.5, 868],
        [145, 9.5, 886],
        [245, 3.2, 902],
        [295, 0.0, 942],
        [340, 0.0, 950],
      ],
      gpsConnectStart: "sky_ns_m",
      gpsConnectEnd: "a_e2_950",
    },
    {
      id: "palm_diversion",
      zone: "PALM RESORT DIVERSION RAMP",
      kind: "bridge",
      matKey: "bridge",
      halfW: 6.8,
      segs: 38,
      barriers: true,
      mergeCheck: true,
      neonIdx: 4,
      piers: true,
      analyticXZ(x) {
        return x < 960 ? evalGoldenBayH(x) : 0.0;
      },
      pts: [
        [896, 3.6, 0],
        [924, 1.4, -4],
        [958, 0.0, -24],
        [996, 0.0, -82],
        [1028, 0.0, -124],
        [1048, 0.0, -140],
      ],
      gpsConnectStart: "br_e",
      gpsConnectEnd: "p_1080_0",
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
        if (z <= -166 || z >= 212) return 0.04;
        if (z < -74) return 0.04 - 6.54 * smooth01((z + 166) / 92);
        if (z <= 132) return -6.5;
        return -6.5 + 6.54 * smooth01((z - 132) / 80);
      },
      pts: [
        [165, 0.04, -240],
        [165, 0.04, -166],
        [165, -6.5, -74],
        [165, -6.5, 132],
        [165, 0.04, 212],
        [165, 0.04, 260],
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
        if (z >= -300 || z <= -828) return 0.04;
        if (z > -395) return 0.04 - 7.54 * smooth01((-300 - z) / 95);
        if (z >= -755) return -7.5;
        return -7.5 + 7.54 * smooth01((-755 - z) / 73);
      },
      pts: [
        [1540, 0.04, -280],
        [1530, 0.04, -298],
        [1530, -7.5, -395],
        [1530, -7.5, -580],
        [1530, -7.5, -755],
        [1530, 0.04, -830],
        [1520, 0.04, -844],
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
      segs: 86,
      barriers: true,
      lowGuardrail: true,
      piers: false,
      pts: [
        [-300, 0.05, -1020],
        [-374, 0.8, -1064],
        [-346, 2.2, -1152],
        [-390, 3.8, -1244],
        [-342, 4.6, -1332],
        [-384, 4.4, -1398],
        [-286, 3.0, -1418],
        [-118, 1.6, -1390],
        [82, 3.2, -1416],
        [258, 1.8, -1392],
        [340, 0.05, -1340],
      ],
      gpsConnectStart: "pc_w_1020",
      gpsConnectEnd: "pc_e_1340",
    },
    {
      id: "palm_roundabout",
      zone: "PALM ISLAND ROUNDABOUT",
      kind: "city",
      matKey: "city",
      halfW: 7.2,
      segs: 40,
      closed: true,
      barriers: false,
      pts: Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return [1080 + Math.cos(a) * 32, 0.048, -140 + Math.sin(a) * 32];
      }),
      gpsConnectStart: "p_1080_0",
      gpsConnectEnd: "p_1080_n",
    },
    {
      id: "palm_diagonal",
      zone: "PALM MARINA BOULEVARD",
      kind: "city",
      matKey: "city",
      halfW: 7.2,
      segs: 26,
      barriers: false,
      pts: [
        [1110, 0.046, -152],
        [1168, 0.046, -184],
        [1224, 0.046, -236],
        [1280, 0.046, -280],
      ],
      gpsConnectStart: "p_1080_n",
      gpsConnectEnd: "p_1280_n",
    },
    {
      id: "palm_corniche",
      zone: "PALM BEACHFRONT CORNICHE",
      kind: "city",
      matKey: "city",
      halfW: 7.0,
      segs: 72,
      barriers: true,
      barrierSides: [1],
      barrierSkipStartM: 34,
      lowGuardrail: true,
      pts: [
        [1080, 0.046, 260],
        [1146, 0.046, 316],
        [1315, 0.046, 330],
        [1530, 0.046, 328],
        [1618, 0.046, 294],
        [1630, 0.046, 198],
        [1620, 0.046, 86],
        [1586, 0.046, 18],
        [1540, 0.046, 0],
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
      segs: 64,
      barriers: true,
      lowGuardrail: true,
      neonIdx: 2,
      piers: true,
      pts: [
        [-1080, 0.05, 520],
        [-1128, 0.05, 375],
        [-1114, 0.05, 195],
        [-1130, 1.6, 28],
        [-1120, 4.2, -84],
        [-1020, 4.6, -118],
        [-912, 3.0, -108],
        [-860, 0.05, -60],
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
      segs: 52,
      barriers: true,
      lowGuardrail: true,
      pts: [
        [1520, 0.046, -1380],
        [1665, 0.046, -1425],
        [1814, 0.046, -1392],
        [1846, 0.046, -1235],
        [1836, 0.046, -1035],
        [1818, 0.046, -866],
        [1760, 0.046, -840],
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
        [0, 0.046, 282],
        [38, 0.046, 304],
        [48, 0.046, 332],
        [26, 0.046, 352],
        [0, 0.046, 344],
      ],
      gpsConnectStart: "m_0_260",
      gpsConnectEnd: "m_0_s",
    },
  ];

  // Pre-sample every corridor spline immediately so world.js can query exact 3D merge footprints
  const PRE_SAMPLED = CORRIDOR_DEFS.map((cfg) => {
    const vecPts = cfg.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(vecPts, Boolean(cfg.closed), "centripetal", 0.5);
    const totalLen = curve.getLength() || 1;
    const samples = [];
    let accum = 0;

    for (let i = 0; i <= cfg.segs; i++) {
      const u = cfg.closed ? (i % cfg.segs) / cfg.segs : i / cfg.segs;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u).normalize();

      let yVal = p.y;
      const horizL = Math.hypot(t.x, t.z) || 1;
      const tx = t.x / horizL;
      const tz = t.z / horizL;
      let slope = t.y / horizL;

      if (cfg.analyticY) {
        yVal = cfg.analyticY(p.z);
        const epsZ = 0.5;
        const dyDz = (cfg.analyticY(p.z + epsZ) - cfg.analyticY(p.z - epsZ)) / (2 * epsZ);
        slope = dyDz * tz;
      } else if (cfg.analyticU) {
        yVal = cfg.analyticU(u);
        const du = 0.002;
        const u0 = Math.max(0, u - du);
        const u1 = Math.min(1, u + du);
        const dyDu = (cfg.analyticU(u1) - cfg.analyticU(u0)) / Math.max(0.0001, u1 - u0);
        slope = dyDu / totalLen;
      } else if (cfg.analyticXZ) {
        yVal = cfg.analyticXZ(p.x, p.z);
        const eps = 0.5;
        const dyDx = (cfg.analyticXZ(p.x + eps, p.z) - cfg.analyticXZ(p.x - eps, p.z)) / (2 * eps);
        slope = dyDx * tx;
      }

      if (i > 0) {
        const prev = samples[i - 1];
        accum += Math.hypot(p.x - prev.x, yVal - prev.y, p.z - prev.z);
      }

      const rx = -tz;
      const rz = tx;
      const nLen = Math.hypot(slope, 1);

      samples.push({
        x: p.x,
        y: yVal,
        z: p.z,
        tx,
        tz,
        rx,
        rz,
        nx: (-slope * tx) / nLen,
        ny: 1 / nLen,
        nz: (-slope * tz) / nLen,
        dist: accum,
        u,
      });
    }
    return { cfg, samples };
  });

  function isPointInCorridorSpline(entry, x, y, z, pad = 0.65, yTol = 1.8) {
    const samples = entry.samples;
    const limSq = (entry.cfg.halfW + pad) * (entry.cfg.halfW + pad);
    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i];
      const b = samples[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / lenSq, 0, 1);
      const px = a.x + dx * t;
      const pz = a.z + dz * t;
      if ((x - px) * (x - px) + (z - pz) * (z - pz) > limSq) continue;
      const py = a.y + (b.y - a.y) * t;
      if (Math.abs(y - py) <= yTol) return true;
    }
    return false;
  }

  // Exact 3D merge check used by world.js bridges & skyways
  function isMergeOpening(x, z, y, side = 0) {
    if (x >= 1138 && x <= 1222 && z >= -1158 && z <= -1115 && y >= 8 && y <= 16 && (side === 0 || side === 1)) {
      return true;
    }
    const pad = side === 0 ? 1.0 : 0.55;
    for (let i = 0; i < PRE_SAMPLED.length; i++) {
      const entry = PRE_SAMPLED[i];
      if (!entry.cfg.mergeCheck) continue;
      if (isPointInCorridorSpline(entry, x, y, z, pad, 1.8)) return true;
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

  // Upward-facing (+Y) ribbon that tucks 1.8cm under main decks at merges (zero Z-fighting or seams!)
  function buildSplineRibbon(samples, halfW, mat, tileLen = 20.0, isInsideMainRoad3D = null) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const count = samples.length;

    function computeYOff(vx, sy, vz) {
      const inMain = isInsideMainRoad3D && isInsideMainRoad3D(vx, sy, vz, -0.05);
      if (sy > 0.5) return inMain ? 0.022 : 0.04;
      if (sy < -0.05) return 0.04;
      if (inMain) return sy < 0.02 ? 0.022 : 0.0;
      return sy < 0.02 ? 0.042 : 0.008;
    }

    for (let i = 0; i < count; i++) {
      const s = samples[i];
      const lx = s.x - s.rx * halfW;
      const lz = s.z - s.rz * halfW;
      const rx = s.x + s.rx * halfW;
      const rz = s.z + s.rz * halfW;

      const lyOff = computeYOff(lx, s.y, lz);
      const ryOff = computeYOff(rx, s.y, rz);

      positions.push(lx, s.y + lyOff, lz, rx, s.y + ryOff, rz);
      normals.push(s.nx, s.ny, s.nz, s.nx, s.ny, s.nz);
      uvs.push(0, s.dist / tileLen, 1, s.dist / tileLen);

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

  // Continuous sloped retaining-wall + top coping ribbon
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
    };

    // Landscaped center island for Palm Roundabout (1080, -140)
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
    addCircleCollider(1080, -140, 23.6, -1, 3.0, false);

    const girderBatch = [];
    const barrierBatch = [];
    const railBatch = [];
    const pierBatch = [];
    const ceilingStripBatch = [];
    const wallStripBatch = [];
    const neonBatch = [];

    const allSegments = [];
    const segGrid = new Map();
    const SEG_CELL = 64;

    function indexSegment(seg) {
      allSegments.push(seg);
      const pad = seg.halfW + 3.0;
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

    PRE_SAMPLED.forEach(({ cfg, samples }) => {
      const roadMat = matLookup[cfg.matKey] || roadMatCity;
      const ribbon = buildSplineRibbon(samples, cfg.halfW, roadMat, 20.0, isInsideMainRoad3D);
      roadGroup.add(ribbon);

      // Only add ground shadow receiver for non-elevated roads (prevents shadow bars across skyways)
      if (!cfg.mergeCheck && cfg.kind !== "bridge" && cfg.kind !== "viaduct") {
        const shadowRibbon = buildSplineRibbon(samples, cfg.halfW, roadShadowMat, 20.0, isInsideMainRoad3D);
        shadowRibbon.position.y = 0.016;
        shadowRibbon.receiveShadow = true;
        roadShadowGroup.add(shadowRibbon);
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
          const inSubseaTube = Boolean(cfg.isTubeTunnel && s.z >= cfg.tubeMinZ && s.z <= cfg.tubeMaxZ);
          if (inSubseaTube) {
            wallTops[i] = s.y + 1.9;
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
        if (cfg.overpassCrossings) {
          for (let k = 0; k < cfg.overpassCrossings.length; k++) {
            const ov = cfg.overpassCrossings[k];
            if (Math.abs(mz - ov.z) <= ov.halfW) {
              hasOverpassAbove = true;
              break;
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
          kind: cfg.kind,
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

        // Elevated underside girder + piers (only outside main deck footprints)
        if (my > 1.35) {
          const girderOverMain =
            isInsideMainRoad3D &&
            (isInsideMainRoad3D(mx, my, mz, -1.0) ||
              isInsideMainRoad3D(a.x, a.y, a.z, -1.0) ||
              isInsideMainRoad3D(b.x, b.y, b.z, -1.0));
          if (!girderOverMain) {
            girderBatch.push({ x: mx, y: my - 1.15, z: mz, sx: cfg.halfW * 2 + 1.0, sy: 1.65, sz: segLen3D + 0.35, rx: pitch, ry: yaw, rz: 0 });
          }
          if (cfg.neonIdx !== undefined && my > 4.0) {
            [-1, 1].forEach((side) => {
              const off = cfg.halfW + 0.78;
              const axN = a.x + a.rx * side * off, azN = a.z + a.rz * side * off;
              const bxN = b.x + b.rx * side * off, bzN = b.z + b.rz * side * off;
              const nx = (axN + bxN) * 0.5, nz = (azN + bzN) * 0.5;
              if (
                overlapsAnyRoad(cfg.id, nx, my, nz, 0.9) ||
                overlapsAnyRoad(cfg.id, axN, a.y, azN, 0.9) ||
                overlapsAnyRoad(cfg.id, bxN, b.y, bzN, 0.9)
              ) {
                return;
              }
              neonBatch.push({ x: nx, y: my - 0.65, z: nz, sx: 0.22, sy: 0.26, sz: segLen3D + 0.2, rx: pitch, ry: yaw, rz: 0 });
            });
          }
          if (cfg.piers && my > 5.2 && i % 5 === 2) {
            const onStreet = isOnFlatRoad && isOnFlatRoad(mx, mz);
            const onLowerBridge =
              (Math.abs(mx) < 16 && mz > 370 && mz < 650) ||
              (Math.abs(mx - 1280) < 16 && mz > 350 && mz < 650) ||
              (Math.abs(mz) < 16 && mx > 310 && mx < 970) ||
              (Math.abs(mx + 72) < 14 && mz > -230 && mz < 1190) ||
              (Math.abs(mz - 60) < 14 && mx > -965 && mx < 205);
            const pierTop = Math.min(a.y, b.y) - 1.35;
            const pierBot = -4.0;
            if (!onStreet && !onLowerBridge && !girderOverMain && pierTop > pierBot + 1.0) {
              pierBatch.push({ x: mx, y: (pierTop + pierBot) * 0.5, z: mz, sx: 1.5, sy: pierTop - pierBot, sz: 1.5, rx: 0, ry: 0, rz: 0 });
              addCircleCollider(mx, mz, 1.05, -2, pierTop, false);
            }
          }
        }

        // Side barriers — clipped cleanly wherever they overlap ANY road or merge
        if (cfg.barriers && distMid >= skipStartM) {
          const bh = cfg.lowGuardrail ? 0.82 : 1.04;
          const off = cfg.halfW + 0.48;
          activeBarrierSides.forEach((side) => {
            const axB = a.x + a.rx * side * off;
            const azB = a.z + a.rz * side * off;
            const bxB = b.x + b.rx * side * off;
            const bzB = b.z + b.rz * side * off;
            const mxB = (axB + bxB) * 0.5;
            const mzB = (azB + bzB) * 0.5;

            if (
              overlapsAnyRoad(cfg.id, mxB, my, mzB, 0.95) ||
              overlapsAnyRoad(cfg.id, axB, a.y, azB, 0.95) ||
              overlapsAnyRoad(cfg.id, bxB, b.y, bzB, 0.95)
            ) {
              return;
            }

            barrierBatch.push({ x: mxB, y: my + bh * 0.5, z: mzB, sx: 0.68, sy: bh, sz: segLen3D + 0.3, rx: pitch, ry: yaw, rz: 0 });
            railBatch.push({ x: mxB, y: my + bh + 0.22, z: mzB, sx: 0.2, sy: 0.2, sz: segLen3D + 0.3, rx: pitch, ry: yaw, rz: 0 });
            addOBB(mxB, mzB, 0.42, segLen3D * 0.5 + 0.12, yaw, my - 1.5, my + 3.2);
          });
        }

        // Sunken underpass wall colliders + recessed wall LEDs
        if (wallTops && wallTops[i] !== null && wallTops[i + 1] !== null) {
          const topAvg = (wallTops[i] + wallTops[i + 1]) * 0.5;
          const inSubseaTube = Boolean(cfg.isTubeTunnel && mz >= cfg.tubeMinZ && mz <= cfg.tubeMaxZ);
          const colMaxY = hasOverpassAbove ? -0.6 : inSubseaTube ? my + 4.5 : topAvg + 1.0;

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
            ceilingStripBatch.push({ x: mx, y: -1.15, z: mz, sx: 4.4, sy: 0.24, sz: 3.2, rx: 0, ry: yaw, rz: 0 });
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
        const archGeo = new THREE.CylinderGeometry(cfg.halfW + 1.25, cfg.halfW + 1.25, len, 24, 1, true, -Math.PI / 2, Math.PI);
        archGeo.rotateX(-Math.PI / 2);
        const tube = new THREE.Mesh(archGeo, tubeArchMat);
        tube.position.set(1530, -7.5, midZ);
        tube.scale.set(1.0, 0.66, 1.0);
        scene.add(tube);

        [cfg.tubeMinZ, cfg.tubeMaxZ].forEach((pz) => {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(cfg.halfW * 2 + 5.2, 2.2, 3.2), underWallMat);
          cap.position.set(1530, 1.5, pz);
          scene.add(cap);
        });
      }

      if (addGpsNode && linkGps) {
        const step = Math.max(4, Math.floor(cfg.segs / 7));
        let prevKey = cfg.gpsConnectStart || null;
        for (let i = step; i < cfg.segs; i += step) {
          const s = samples[i];
          const k = `cr_${cfg.id}_${i}`;
          addGpsNode(k, s.x, s.z);
          if (prevKey) linkGps(prevKey, k);
          prevKey = k;
        }
        if (prevKey && cfg.gpsConnectEnd) linkGps(prevKey, cfg.gpsConnectEnd);
      }
    });

    const dummy = new THREE.Object3D();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const cylGeo = new THREE.CylinderGeometry(0.85, 1.0, 1, 8);

    function flushInst(geo, mat, list, targetParent, castShadow = false) {
      if (!list.length) return;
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
    }

    flushInst(boxGeo, bridgeDeckUndersideMat, girderBatch, bridgeUndersideGroup, false);
    flushInst(boxGeo, jerseyBarrierMat, barrierBatch, scene, false);
    flushInst(boxGeo, steelRailMat, railBatch, scene, false);
    flushInst(cylGeo, pierMat, pierBatch, scene, true);
    flushInst(boxGeo, underLightMat, ceilingStripBatch, scene, false);
    flushInst(boxGeo, wallLedMat, wallStripBatch, scene, false);
    flushInst(boxGeo, neonMaterials[3], neonBatch, scene, false);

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

    function sampleSurface(x, z, currentY, heading) {
      const list = querySegmentsNear(x, z);
      if (!list) return null;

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
        const perp = Math.abs(-relX * uz + relZ * ux);

        if (along < -0.65 || along > s.horizLen + 0.65) continue;
        if (perp > s.halfW + 0.65) continue;

        const t = THREE.MathUtils.clamp(along / s.horizLen, 0, 1);
        const h = s.y1 + s.dy * t;

        if (currentY < h - 1.8) continue;

        if (h < -1.0 && currentY > -1.2) {
          if (s.isTubeTunnel && z >= s.tubeMinZ - 2 && z <= s.tubeMaxZ + 2) continue;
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
            surfaceType: inTube ? "TUNNEL" : h > 1.2 ? "BRIDGE" : "ROAD",
            onRoad: true,
            overWater: false,
            inTunnel: inTube,
            hitWall: false,
            isJumpRamp: false,
            zone: s.zone,
          };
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
        const lim = s.halfW + pad;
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
        const lim = s.halfW + pad;
        if ((x - px) * (x - px) + (z - pz) * (z - pz) <= lim * lim) return true;
      }
      return false;
    }

    function isInSubseaTunnel(x, z, y = 0) {
      return y < -2.0 && x >= 1515 && x <= 1545 && z >= -784 && z <= -374;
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