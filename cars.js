window.HorizonCars = (() => {
  "use strict";

  // Helper: extrudes a smooth 2D side silhouette (x: -halfL front -> +halfL rear, y: height)
  // across the vehicle width with rounded bevels so reflections flow smoothly over every panel.
  function createSculptedProfile(pointsFn, width, bevelSize = 0.14, bevelThick = 0.16, bevelSegs = 4) {
    const shape = new THREE.Shape();
    pointsFn(shape);
    shape.closePath();

    const coreDepth = Math.max(0.08, width - bevelThick * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: coreDepth,
      bevelEnabled: true,
      bevelSegments: bevelSegs,
      steps: 1,
      bevelSize,
      bevelThickness: bevelThick,
      curveSegments: 14,
    });
    geo.translate(0, 0, -coreDepth * 0.5);
    // Maps shape +X -> world +Z (rear), shape -X -> world -Z (front), shape +Y -> world +Y
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function addMirror(parent, side, x, y, z, bodyMat, trimMat) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.07), trimMat);
    stalk.position.set(x, y, z);
    parent.add(stalk);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bodyMat);
    cap.scale.set(1.25, 0.72, 0.95);
    cap.position.set(x + side * 0.1, y + 0.03, z + 0.02);
    parent.add(cap);
  }

  function addDiffuserFins(parent, width, y, z, count, mat) {
    const finH = 0.20;
    const span = width * 0.82;
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0 : i / (count - 1) - 0.5;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, finH, 0.36), mat);
      fin.position.set(f * span, y, z);
      parent.add(fin);
    }
  }

  function addDoorHandles(parent, halfW, y, z, mat) {
    [-1, 1].forEach((side) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.24), mat);
      handle.position.set(side * (halfW + 0.01), y, z);
      parent.add(handle);
    });
  }

  function addLicensePlate(parent, y, z, chromeMat, isFront = false) {
    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.03), chromeMat);
    backing.position.set(0, y, z);
    parent.add(backing);
    const accent = new THREE.Mesh(
      new THREE.BoxGeometry(0.40, 0.075, 0.035),
      new THREE.MeshBasicMaterial({ color: isFront ? 0xf8fafc : 0xfef08a })
    );
    accent.position.set(0, y, z + (isFront ? -0.004 : 0.004));
    parent.add(accent);
  }

  function addWheelArches(parent, sp, baseY, archMat, extraFlare = 0.04) {
    const r = sp.wheelRadius + 0.09;
    const archGeo = new THREE.TorusGeometry(r, 0.055 + extraFlare * 0.45, 8, 18, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    const zPositions = sp.isSixWheel ? [-2.25, 1.35, 2.65] : [-sp.wheelZ, sp.wheelZ];
    [-1, 1].forEach((side) => {
      zPositions.forEach((wz) => {
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(side * (sp.bodyW * 0.5 + extraFlare * 0.35), baseY + 0.02, wz);
        parent.add(arch);
      });
    });
  }

  function addSculptedWheel(pivot, radius, width, side, tireMat, chromeMat, trimMat, caliperMat, wheelStyle, spokeMat, compoundStripeMat) {
    const wheelSpinGroup = new THREE.Group();
    const rimFaceMat = spokeMat || chromeMat;

    // Smooth 28-segment tire tread barrel + twin torus rounded sidewalls
    const barrelW = Math.max(0.12, width * 0.74);
    const barrelGeo = new THREE.CylinderGeometry(radius, radius, barrelW, 28);
    barrelGeo.rotateZ(Math.PI / 2);
    const barrel = new THREE.Mesh(barrelGeo, tireMat);
    barrel.castShadow = true;
    wheelSpinGroup.add(barrel);

    const tubeR = Math.min(width * 0.24, radius * 0.26);
    const ringGeo = new THREE.TorusGeometry(radius - tubeR * 0.92, tubeR, 10, 28);
    ringGeo.rotateY(Math.PI / 2);
    [-width * 0.5 + tubeR, width * 0.5 - tubeR].forEach((ox) => {
      const shoulder = new THREE.Mesh(ringGeo, tireMat);
      shoulder.position.x = ox;
      wheelSpinGroup.add(shoulder);
    });

    // Chunky mud/AT sidewall tread blocks on beadlock off-road tires
    if (wheelStyle === "beadlock") {
      const lugGeo = new THREE.BoxGeometry(width * 0.84, 0.055, 0.08);
      for (let t = 0; t < 14; t++) {
        const a = (t / 14) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, tireMat);
        lug.position.set(0, Math.cos(a) * (radius + 0.012), Math.sin(a) * (radius + 0.012));
        lug.rotation.x = a;
        wheelSpinGroup.add(lug);
      }
    }

    // Recessed metallic rim barrel
    const rimR = radius * (wheelStyle === "beadlock" ? 0.56 : wheelStyle === "heavy_dish" ? 0.58 : 0.66);
    const rimGeo = new THREE.CylinderGeometry(rimR, rimR, width * 0.56, 22);
    rimGeo.rotateZ(Math.PI / 2);
    const rimDrum = new THREE.Mesh(rimGeo, trimMat);
    rimDrum.position.x = -side * (width * 0.16);
    wheelSpinGroup.add(rimDrum);

    const outerFaceX = side * (width * 0.44);
    // Color-coded motorsport tire compound sidewall ring (Soft=Red, Med=Yellow, Hard=White, Inter=Green, Offroad=Orange)
    if (compoundStripeMat) {
      const stripeR = rimR + (radius - rimR) * 0.46;
      const stripeGeo = new THREE.TorusGeometry(stripeR, 0.015, 6, 28);
      stripeGeo.rotateY(Math.PI / 2);
      const stripe = new THREE.Mesh(stripeGeo, compoundStripeMat);
      stripe.position.x = side * (width * 0.475);
      wheelSpinGroup.add(stripe);
    }
    const lipGeo = new THREE.TorusGeometry(rimR * 0.96, wheelStyle === "deep_dish" ? 0.036 : 0.025, 8, 24);
    lipGeo.rotateY(Math.PI / 2);
    const lip = new THREE.Mesh(lipGeo, wheelStyle === "beadlock" ? rimFaceMat : chromeMat);
    lip.position.x = outerFaceX;
    wheelSpinGroup.add(lip);

    if (wheelStyle === "y_spoke") {
      // Split 10-spoke forged motorsport Y-spokes
      const spkGeo = new THREE.BoxGeometry(0.032, rimR * 0.88, 0.036);
      for (let s = 0; s < 5; s++) {
        const baseA = (s / 5) * Math.PI * 2;
        [-0.14, 0.14].forEach((off) => {
          const ang = baseA + off;
          const spk = new THREE.Mesh(spkGeo, rimFaceMat);
          spk.position.set(outerFaceX - side * 0.03, Math.cos(ang) * rimR * 0.48, Math.sin(ang) * rimR * 0.48);
          spk.rotation.x = baseA + off * 1.45;
          wheelSpinGroup.add(spk);
        });
      }
    } else if (wheelStyle === "centerlock") {
      // Deep carbon motorsport spokes + anodized hex center-lock nut
      const spkGeo = new THREE.BoxGeometry(0.034, rimR * 0.92, 0.044);
      for (let s = 0; s < 7; s++) {
        const ang = (s / 7) * Math.PI * 2;
        const spk = new THREE.Mesh(spkGeo, trimMat);
        spk.position.set(outerFaceX - side * 0.04, Math.cos(ang) * rimR * 0.46, Math.sin(ang) * rimR * 0.46);
        spk.rotation.x = ang;
        wheelSpinGroup.add(spk);
      }
      const lockNut = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.25, rimR * 0.25, 0.09, 6), caliperMat);
      lockNut.rotation.z = Math.PI / 2;
      lockNut.position.x = outerFaceX + side * 0.01;
      wheelSpinGroup.add(lockNut);
    } else if (wheelStyle === "aero_disc") {
      // Futuristic directional EV / Hypercar aero-turbine cover + glowing ring
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.90, rimR * 0.90, 0.04, 18), trimMat);
      disc.rotation.z = Math.PI / 2;
      disc.position.x = outerFaceX - side * 0.03;
      wheelSpinGroup.add(disc);
      const vaneGeo = new THREE.BoxGeometry(0.03, rimR * 0.78, 0.065);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const vane = new THREE.Mesh(vaneGeo, rimFaceMat);
        vane.position.set(outerFaceX - side * 0.005, Math.cos(ang) * rimR * 0.44, Math.sin(ang) * rimR * 0.44);
        vane.rotation.x = ang + 0.35;
        wheelSpinGroup.add(vane);
      }
      const aeroRing = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.62, 0.018, 6, 20), caliperMat);
      aeroRing.rotation.y = Math.PI / 2;
      aeroRing.position.x = outerFaceX + side * 0.01;
      wheelSpinGroup.add(aeroRing);
    } else if (wheelStyle === "deep_dish") {
      // Stepped deep-dish polished lip + recessed 6-spoke bronze/gold/silver face
      const innerLip = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.86, 0.022, 6, 22), chromeMat);
      innerLip.rotation.y = Math.PI / 2;
      innerLip.position.x = outerFaceX - side * 0.05;
      wheelSpinGroup.add(innerLip);
      const spkGeo = new THREE.BoxGeometry(0.038, rimR * 0.86, 0.068);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const spk = new THREE.Mesh(spkGeo, rimFaceMat);
        spk.position.set(outerFaceX - side * 0.075, Math.cos(ang) * rimR * 0.43, Math.sin(ang) * rimR * 0.43);
        spk.rotation.x = ang;
        wheelSpinGroup.add(spk);
      }
    } else if (wheelStyle === "wire_classic") {
      // Vintage 1960s multi-spoke chrome wire wheel + central knock-off spinner
      const spkGeo = new THREE.CylinderGeometry(0.010, 0.010, rimR * 0.92, 6);
      for (let s = 0; s < 16; s++) {
        const ang = (s / 16) * Math.PI * 2;
        const spk = new THREE.Mesh(spkGeo, chromeMat);
        spk.position.set(outerFaceX - side * 0.03, Math.cos(ang) * rimR * 0.46, Math.sin(ang) * rimR * 0.46);
        spk.rotation.x = ang;
        wheelSpinGroup.add(spk);
      }
      const wingNut = new THREE.Mesh(new THREE.BoxGeometry(0.08, rimR * 0.56, 0.045), chromeMat);
      wingNut.position.x = outerFaceX + side * 0.02;
      wheelSpinGroup.add(wingNut);
    } else if (wheelStyle === "beadlock") {
      // Rugged off-road beadlock rim with perimeter bolts & heavy 6-spoke star
      const spkGeo = new THREE.BoxGeometry(0.05, rimR * 0.86, 0.085);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const spk = new THREE.Mesh(spkGeo, trimMat);
        spk.position.set(outerFaceX - side * 0.04, Math.cos(ang) * rimR * 0.44, Math.sin(ang) * rimR * 0.44);
        spk.rotation.x = ang;
        wheelSpinGroup.add(spk);
      }
      const boltGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6);
      boltGeo.rotateZ(Math.PI / 2);
      for (let b = 0; b < 12; b++) {
        const ang = (b / 12) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, chromeMat);
        bolt.position.set(outerFaceX + side * 0.01, Math.cos(ang) * rimR * 0.94, Math.sin(ang) * rimR * 0.94);
        wheelSpinGroup.add(bolt);
      }
    } else if (wheelStyle === "rally_multi") {
      // Crisp WRC 10-spoke tarmac/gravel motorsport wheel
      const spkGeo = new THREE.BoxGeometry(0.035, rimR * 0.90, 0.040);
      for (let s = 0; s < 10; s++) {
        const ang = (s / 10) * Math.PI * 2;
        const spk = new THREE.Mesh(spkGeo, rimFaceMat);
        spk.position.set(outerFaceX - side * 0.02, Math.cos(ang) * rimR * 0.46, Math.sin(ang) * rimR * 0.46);
        spk.rotation.x = ang;
        wheelSpinGroup.add(spk);
      }
    } else {
      // Heavy 6-lug Alcoa polished semi-truck dish / aviation hubcap
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.86, rimR * 0.86, 0.05, 16), chromeMat);
      dish.rotation.z = Math.PI / 2;
      dish.position.x = outerFaceX - side * 0.04;
      wheelSpinGroup.add(dish);
      const lugGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.07, 6);
      lugGeo.rotateZ(Math.PI / 2);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, trimMat);
        lug.position.set(outerFaceX - side * 0.01, Math.cos(ang) * rimR * 0.54, Math.sin(ang) * rimR * 0.54);
        wheelSpinGroup.add(lug);
      }
    }

    const capGeo = new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.22, 0.06, 12);
    capGeo.rotateZ(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, wheelStyle === "centerlock" ? caliperMat : chromeMat);
    cap.position.x = outerFaceX;
    wheelSpinGroup.add(cap);

    // Stuck grass blades, soil clods & turf-stain tread layer (spins with wheel when driving on grass!)
    const debrisGroup = new THREE.Group();
    debrisGroup.visible = false;
    const stainMat = new THREE.MeshStandardMaterial({
      color: 0x4b6a26,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const stainGeo = new THREE.CylinderGeometry(radius + 0.005, radius + 0.005, barrelW * 0.94, 22, 1, true);
    stainGeo.rotateZ(Math.PI / 2);
    const stainMesh = new THREE.Mesh(stainGeo, stainMat);
    debrisGroup.add(stainMesh);

    const grassMatA = new THREE.MeshStandardMaterial({ color: 0x4d8b28, roughness: 0.88, metalness: 0.0 });
    const grassMatB = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85, metalness: 0.0 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x573b22, roughness: 0.96, metalness: 0.0 });
    const bladeGeo = new THREE.BoxGeometry(0.032, 0.016, 0.095);
    const clodGeo = new THREE.DodecahedronGeometry(0.030, 0);

    const debrisItems = [];
    const CLUMP_COUNT = 18;
    for (let d = 0; d < CLUMP_COUNT; d++) {
      const ang = (d / CLUMP_COUNT) * Math.PI * 2 + ((d * 1.618) % 0.35);
      const isGrass = d % 3 !== 0;
      const latFrac = (((d * 7) % 11) / 10 - 0.5) * 0.92;
      const latX = latFrac * width + (d % 4 === 0 ? side * width * 0.14 : 0);
      const rOff = radius + (isGrass ? 0.012 : 0.015);
      const m = new THREE.Mesh(isGrass ? bladeGeo : clodGeo, isGrass ? (d % 2 === 0 ? grassMatA : grassMatB) : soilMat);
      m.position.set(latX, Math.cos(ang) * rOff, Math.sin(ang) * rOff);
      m.rotation.set(ang + (isGrass ? 0.25 : 0), (d * 1.1) % 3.14, (d * 0.7) % 1.2);
      const baseScale = isGrass ? 0.85 + (d % 4) * 0.18 : 0.75 + (d % 3) * 0.24;
      m.userData.threshold = 0.04 + (d / CLUMP_COUNT) * 0.86;
      m.userData.baseScale = baseScale;
      m.visible = false;
      debrisGroup.add(m);
      debrisItems.push(m);
    }
    debrisGroup.userData.stainMat = stainMat;
    debrisGroup.userData.items = debrisItems;
    wheelSpinGroup.add(debrisGroup);
    wheelSpinGroup.userData.debrisGroup = debrisGroup;

    pivot.add(wheelSpinGroup);

    // Stationary brake disc + painted caliper (does not spin with tire!)
    const rotorGeo = new THREE.CylinderGeometry(rimR * 0.82, rimR * 0.82, 0.04, 18);
    rotorGeo.rotateZ(Math.PI / 2);
    const rotor = new THREE.Mesh(rotorGeo, chromeMat);
    rotor.position.x = side * (width * 0.22);
    pivot.add(rotor);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.09, rimR * 0.48, rimR * 0.34), caliperMat);
    caliper.position.set(side * (width * 0.23), rimR * 0.22, -rimR * 0.48);
    pivot.add(caliper);

    return wheelSpinGroup;
  }

  function buildPlayerVehicle(carId, sp, mats, carGroup, carBodyGroup) {
    const {
      bodyMat,
      secondaryWhiteMat,
      cabinMat,
      trimMat,
      chromeMat,
      tireMat,
      headlightMat,
      evCyanGlowMat,
      brakeLightMat,
      softBeamMat,
      flameMat,
    } = mats;

    const caliperMat = new THREE.MeshStandardMaterial({
      color:
        carId === "supercar" || carId === "formula" || carId === "lmp" || carId === "hyper" || carId === "jesko" || carId === "jetcar"
          ? 0xf59e0b
          : carId === "cybertruck" || carId === "ev" || carId === "evhyper" || carId === "vision"
          ? 0x06b6d4
          : 0xef4444,
      metalness: 0.45,
      roughness: 0.3,
    });

    const halfL = sp.bodyLen * 0.5;
    const baseY = sp.wheelRadius;
    const wheelPivots = [];
    const wheelMeshes = [];
    const wheelDebrisGroups = [];
    const wheelIsRear = [];
    const frontWheelPivots = [];
    const volumetricBeams = [];
    const flames = [];
    let policeLightbar = null;
    let activeWingPivot = null;
    let propellerPivot = null;
    let aircraftParts = null;
    const cockpitHideMeshes = [];

    // Per-vehicle accent materials (disposed automatically by clearGroup on swap)
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, metalness: 0.85, roughness: 0.24 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x92623a, metalness: 0.78, roughness: 0.30 });
    const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.26 });
    const amberGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
    const compoundStripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.25, roughness: 0.42 });
    const magentaGlowMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });

    if (carId === "formula") {
      // AEROFORMULA R1 — Smooth Tapered Nosecone, Sculpted Sidepods, Curved Halo & Multi-Element Wings
      const monoGeo = createSculptedProfile((s) => {
        s.moveTo(-2.52, 0.18);
        s.quadraticCurveTo(-1.85, 0.28, -1.05, 0.52);
        s.lineTo(-0.35, 0.62);
        s.quadraticCurveTo(0.25, 0.96, 0.95, 0.92);
        s.quadraticCurveTo(1.72, 0.78, 2.25, 0.46);
        s.lineTo(2.32, 0.14);
        s.lineTo(-2.46, 0.10);
      }, 0.88, 0.08, 0.12, 4);
      const mono = new THREE.Mesh(monoGeo, bodyMat);
      mono.position.y = baseY - 0.14;
      mono.castShadow = true;
      carBodyGroup.add(mono);

      // Sculpted aerodynamic sidepods
      const podGeo = createSculptedProfile((s) => {
        s.moveTo(-0.68, 0.08);
        s.quadraticCurveTo(-0.58, 0.46, 0.15, 0.48);
        s.quadraticCurveTo(1.05, 0.46, 1.55, 0.22);
        s.lineTo(1.52, 0.04);
        s.lineTo(-0.65, 0.04);
      }, 0.54, 0.08, 0.10, 4);
      [-0.64, 0.64].forEach((sx) => {
        const pod = new THREE.Mesh(podGeo, bodyMat);
        pod.position.set(sx, baseY - 0.12, 0.18);
        pod.castShadow = true;
        carBodyGroup.add(pod);
      });

      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.06, 3.05), trimMat);
      floor.position.set(0, baseY - 0.15, 0.22);
      carBodyGroup.add(floor);

      // Swept curved front wing + endplates
      const fw = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 0.52), trimMat);
      fw.position.set(0, baseY - 0.16, -halfL + 0.28);
      fw.rotation.x = -0.08;
      carBodyGroup.add(fw);
      [-1.06, 1.06].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.6), bodyMat);
        ep.position.set(ex, baseY - 0.08, -halfL + 0.28);
        carBodyGroup.add(ep);
      });

      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), secondaryWhiteMat);
      helmet.position.set(0, baseY + 0.44, 0.02);
      carBodyGroup.add(helmet);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, -0.9, 1.8, 1.0, 0.55), cabinMat);
      visor.rotation.y = -Math.PI / 2;
      visor.position.copy(helmet.position);
      carBodyGroup.add(visor);
      cockpitHideMeshes.push(helmet, visor);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.042, 8, 18, Math.PI), trimMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(0, baseY + 0.52, -0.06);
      carBodyGroup.add(halo);

      [-0.78, 0.78].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.65), trimMat);
        ep.position.set(ex, baseY + 0.52, halfL - 0.34);
        carBodyGroup.add(ep);
      });
      const mainPlane = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.34), bodyMat);
      mainPlane.position.set(0, baseY + 0.68, halfL - 0.32);
      carBodyGroup.add(mainPlane);

      // Multi-element stacked front wing flap + radiator intake throats + 4-corner suspension wishbones
      const fwUpper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.05, 0.24), bodyMat);
      fwUpper.position.set(0, baseY - 0.07, -halfL + 0.42);
      fwUpper.rotation.x = -0.26;
      carBodyGroup.add(fwUpper);

      [-0.64, 0.64].forEach((sx) => {
        const intakeMouth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: 0x05070c }));
        intakeMouth.position.set(sx, baseY + 0.14, -0.52);
        carBodyGroup.add(intakeMouth);
      });

      // Visible upper & lower F1 suspension A-arms linking chassis to wheels
      [-1, 1].forEach((side) => {
        [-sp.wheelZ, sp.wheelZ].forEach((wz) => {
          [0.08, -0.06].forEach((wy) => {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.032, 0.06), trimMat);
            arm.position.set(side * 0.68, baseY + wy, wz);
            carBodyGroup.add(arm);
          });
        });
      });

      // Broadcast T-cam pod atop airbox + FIA rear flashing rain light
      const tCamStem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), trimMat);
      tCamStem.position.set(0, baseY + 0.88, 0.46);
      carBodyGroup.add(tCamStem);
      const tCamBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.09), amberGlowMat);
      tCamBar.position.set(0, baseY + 0.97, 0.46);
      carBodyGroup.add(tCamBar);
      const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.06), brakeLightMat);
      rainLight.position.set(0, baseY + 0.14, halfL - 0.10);
      carBodyGroup.add(rainLight);

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.84, halfL - 0.24);
      const drsFlap = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.06, 0.28), trimMat);
      drsFlap.position.set(0, 0, -0.08);
      activeWingPivot.add(drsFlap);
      carBodyGroup.add(activeWingPivot);
    } else if (carId === "lmp") {
      // HELIOS PROTO-X — Curved Teardrop Prototype Canopy, Sculpted Wheel Pontoons & Dorsal Fin
      const hullGeo = createSculptedProfile((s) => {
        s.moveTo(-2.42, 0.14);
        s.quadraticCurveTo(-2.12, 0.44, -1.25, 0.50);
        s.lineTo(1.35, 0.54);
        s.quadraticCurveTo(2.18, 0.52, 2.42, 0.34);
        s.lineTo(2.40, 0.08);
        s.lineTo(-2.38, 0.06);
      }, sp.bodyW, 0.14, 0.18, 4);
      const hull = new THREE.Mesh(hullGeo, bodyMat);
      hull.position.y = baseY - 0.1;
      hull.castShadow = true;
      carBodyGroup.add(hull);

      // Sculpted Bubble Canopy
      const canopyGeo = createSculptedProfile((s) => {
        s.moveTo(-1.12, 0.44);
        s.quadraticCurveTo(-0.55, 0.94, 0.15, 0.92);
        s.quadraticCurveTo(0.88, 0.88, 1.38, 0.48);
        s.lineTo(-1.12, 0.44);
      }, 1.12, 0.10, 0.14, 4);
      const canopy = new THREE.Mesh(canopyGeo, cabinMat);
      canopy.position.y = baseY - 0.08;
      canopy.castShadow = true;
      carBodyGroup.add(canopy);

      // Sweeping Dorsal Fin
      const finGeo = createSculptedProfile((s) => {
        s.moveTo(0.28, 0.82);
        s.quadraticCurveTo(1.25, 0.84, 2.25, 0.68);
        s.lineTo(2.25, 0.44);
        s.lineTo(0.28, 0.44);
      }, 0.08, 0.02, 0.02, 2);
      const fin = new THREE.Mesh(finGeo, bodyMat);
      fin.position.y = baseY - 0.08;
      carBodyGroup.add(fin);

      const splitter = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.08, 0.06, 0.6), trimMat);
      splitter.position.set(0, baseY - 0.09, -halfL + 0.12);
      carBodyGroup.add(splitter);

      [-0.98, 0.98].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.68), trimMat);
        ep.position.set(ex, baseY + 0.56, halfL - 0.22);
        carBodyGroup.add(ep);
      });

      // Sculpted front wheel-arch pressure louvers + endurance number boards + roof pitot mast + diffuser fins
      [-0.86, 0.86].forEach((lx) => {
        for (let lv = 0; lv < 3; lv++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.09), trimMat);
          slat.position.set(lx, baseY + 0.41, -1.55 + lv * 0.18);
          slat.rotation.x = 0.24;
          carBodyGroup.add(slat);
        }
        const numBoard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.56), secondaryWhiteMat);
        numBoard.position.set(Math.sign(lx) * (sp.bodyW * 0.5 + 0.01), baseY + 0.24, 0.15);
        carBodyGroup.add(numBoard);
      });
      const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6), chromeMat);
      pitot.position.set(0, baseY + 0.98, -0.32);
      carBodyGroup.add(pitot);
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.85, baseY - 0.02, halfL - 0.06, 6, trimMat);

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.78, halfL - 0.24);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.07, 0.48), trimMat);
      wing.castShadow = true;
      activeWingPivot.add(wing);
      carBodyGroup.add(activeWingPivot);
    } else if (carId === "supercar") {
      // ZENITH AERO-X — Low Sleek Wedge Hypercar with Curved Teardrop Greenhouse
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.32, 0.12);
        s.quadraticCurveTo(-2.22, 0.36, -1.35, 0.50);
        s.lineTo(0.95, 0.58);
        s.quadraticCurveTo(1.95, 0.58, 2.30, 0.46);
        s.lineTo(2.32, 0.16);
        s.lineTo(2.05, 0.06);
        s.lineTo(-2.28, 0.06);
      }, sp.bodyW, 0.14, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.1;
      body.castShadow = true;
      carBodyGroup.add(body);

      const cabinGeo = createSculptedProfile((s) => {
        s.moveTo(-1.05, 0.46);
        s.quadraticCurveTo(-0.35, 0.92, 0.32, 0.90);
        s.quadraticCurveTo(1.18, 0.86, 1.82, 0.52);
        s.lineTo(-1.05, 0.46);
      }, 1.62, 0.12, 0.16, 4);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.y = baseY - 0.08;
      cabin.castShadow = true;
      carBodyGroup.add(cabin);

      const splitter = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.1, 0.07, 0.55), trimMat);
      splitter.position.set(0, baseY - 0.08, -halfL + 0.12);
      carBodyGroup.add(splitter);

      [-0.66, 0.66].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.26), trimMat);
        strut.position.set(sx, baseY + 0.58, halfL - 0.28);
        carBodyGroup.add(strut);
      });

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.78, halfL - 0.28);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW, 0.07, 0.48), trimMat);
      wing.castShadow = true;
      activeWingPivot.add(wing);
      carBodyGroup.add(activeWingPivot);

      // Deep sculpted side air scoops + visible metallic V10 engine plenum under slatted rear louvers
      [-sp.bodyW * 0.49, sp.bodyW * 0.49].forEach((sx) => {
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.30, 1.15), trimMat);
        scoop.position.set(sx, baseY + 0.22, 0.38);
        carBodyGroup.add(scoop);
      });
      const v10Block = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 1.05), chromeMat);
      v10Block.position.set(0, baseY + 0.68, 1.15);
      carBodyGroup.add(v10Block);
      [-0.22, 0.22].forEach((bx) => {
        const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.96), redAccentMat);
        valveCover.position.set(bx, baseY + 0.75, 1.15);
        carBodyGroup.add(valveCover);
      });
      for (let sl = 0; sl < 4; sl++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.14), trimMat);
        louver.position.set(0, baseY + 0.79 - sl * 0.025, 0.85 + sl * 0.24);
        louver.rotation.x = 0.22;
        carBodyGroup.add(louver);
      }
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.88, baseY - 0.02, halfL - 0.06, 5, trimMat);
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.42, 0.02, trimMat);

      addMirror(carBodyGroup, -1, -0.96, baseY + 0.54, -0.58, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, 0.96, baseY + 0.54, -0.58, bodyMat, trimMat);
    } else if (carId === "gt") {
      // VERIDIAN GT — Bespoke European Grand Tourer with Long Sculpted Bonnet, Chrome Beltline & Mesh Grille
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.06, 0.14);
        s.quadraticCurveTo(-halfL + 0.14, 0.48, -1.18, 0.58);
        s.lineTo(1.25, 0.64);
        s.quadraticCurveTo(halfL - 0.10, 0.62, halfL - 0.04, 0.40);
        s.lineTo(halfL - 0.05, 0.14);
        s.lineTo(-halfL + 0.08, 0.08);
      }, sp.bodyW, 0.15, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.10;
      body.castShadow = true;
      carBodyGroup.add(body);

      const cabinGeo = createSculptedProfile((s) => {
        s.moveTo(-0.76, 0.54);
        s.quadraticCurveTo(-0.18, 1.04, 0.45, 1.02);
        s.quadraticCurveTo(1.18, 0.96, 1.82, 0.60);
        s.lineTo(-0.76, 0.54);
      }, sp.bodyW * 0.76, 0.12, 0.16, 4);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.y = baseY - 0.08;
      cabin.castShadow = true;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Wide European mesh grille + chrome surround + sculpted hood extractor vents + side chrome fender strakes
      const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.28, 0.10), chromeMat);
      grilleFrame.position.set(0, baseY + 0.16, -halfL - 0.02);
      carBodyGroup.add(grilleFrame);
      const grilleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.21, 0.12), trimMat);
      grilleMesh.position.set(0, baseY + 0.16, -halfL - 0.03);
      carBodyGroup.add(grilleMesh);

      [-0.46, 0.46].forEach((vx) => {
        const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.52), trimMat);
        hoodVent.position.set(vx, baseY + 0.65, -1.24);
        carBodyGroup.add(hoodVent);
      });
      [-1, 1].forEach((side) => {
        const strake = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.68), chromeMat);
        strake.position.set(side * (sp.bodyW * 0.50 + 0.01), baseY + 0.34, -0.92);
        carBodyGroup.add(strake);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 2.38), trimMat);
        sill.position.set(side * (sp.bodyW * 0.49), baseY - 0.04, 0.02);
        carBodyGroup.add(sill);
      });

      const splitter = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.04, 0.06, 0.42), trimMat);
      splitter.position.set(0, baseY - 0.08, -halfL + 0.06);
      carBodyGroup.add(splitter);
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW - 0.18, 0.16, 0.32), trimMat);
      diffuser.position.set(0, baseY - 0.02, halfL - 0.04);
      carBodyGroup.add(diffuser);
      addDiffuserFins(carBodyGroup, sp.bodyW - 0.24, baseY - 0.03, halfL + 0.02, 4, trimMat);
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.44, 0.12, chromeMat);
      addLicensePlate(carBodyGroup, baseY + 0.22, halfL + 0.08, chromeMat, false);

      // Flush active GT rear decklid spoiler
      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.62, halfL - 0.24);
      const gtBlade = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.84, 0.06, 0.30), bodyMat);
      activeWingPivot.add(gtBlade);
      carBodyGroup.add(activeWingPivot);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.45, baseY + 0.60, -0.40, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.45, baseY + 0.60, -0.40, bodyMat, trimMat);
    } else if (carId === "gt3") {
      // CINDER GT-R3 — Aggressive Widebody FIA GT3 Track Coupe with Blister Fenders, Twin Canards & Swan-Neck Wing
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.04, 0.10);
        s.quadraticCurveTo(-halfL + 0.10, 0.42, -1.25, 0.52);
        s.lineTo(1.38, 0.60);
        s.quadraticCurveTo(halfL - 0.04, 0.58, halfL - 0.03, 0.42);
        s.lineTo(halfL - 0.03, 0.10);
        s.lineTo(-halfL + 0.06, 0.06);
      }, sp.bodyW, 0.12, 0.16, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.10;
      body.castShadow = true;
      carBodyGroup.add(body);

      const cabinGeo = createSculptedProfile((s) => {
        s.moveTo(-0.96, 0.48);
        s.quadraticCurveTo(-0.34, 1.00, 0.30, 0.99);
        s.quadraticCurveTo(1.04, 0.94, 1.62, 0.56);
        s.lineTo(-0.96, 0.48);
      }, sp.bodyW * 0.74, 0.10, 0.14, 4);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.y = baseY - 0.08;
      cabin.castShadow = true;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Massive front carbon race splitter + twin stacked dive-plane canards + red front tow hook
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.20, 0.07, 0.68), trimMat);
      splitter.position.set(0, baseY - 0.09, -halfL + 0.04);
      carBodyGroup.add(splitter);
      const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), redAccentMat);
      towHook.rotation.x = Math.PI / 2;
      towHook.position.set(0.42, baseY + 0.04, -halfL - 0.12);
      carBodyGroup.add(towHook);

      // Recessed hood radiator extractor + front fender pressure louvers + twin dive canards + roof camera pod
      const hoodExtract = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.66), trimMat);
      hoodExtract.position.set(0, baseY + 0.45, -1.36);
      hoodExtract.rotation.x = -0.14;
      carBodyGroup.add(hoodExtract);

      [-1, 1].forEach((side) => {
        [0.14, 0.28].forEach((cy, idx) => {
          const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.42 - idx * 0.08), trimMat);
          canard.position.set(side * (sp.bodyW * 0.5 + 0.06), baseY + cy, -halfL + 0.36);
          canard.rotation.z = side * 0.24;
          carBodyGroup.add(canard);
        });
        for (let lv = 0; lv < 3; lv++) {
          const flv = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.09), trimMat);
          flv.position.set(side * (sp.bodyW * 0.40), baseY + 0.55, -1.52 + lv * 0.16);
          carBodyGroup.add(flv);
        }
        const sideBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 2.55), trimMat);
        sideBlade.position.set(side * (sp.bodyW * 0.51), baseY - 0.05, 0.02);
        carBodyGroup.add(sideBlade);
      });

      const roofPod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.26), trimMat);
      roofPod.position.set(0, baseY + 1.00, 0.12);
      carBodyGroup.add(roofPod);

      // Rear carbon diffuser + 6 vertical strakes + swan-neck GT3 active rear wing
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW - 0.12, 0.22, 0.42), trimMat);
      diffuser.position.set(0, baseY - 0.02, halfL - 0.02);
      carBodyGroup.add(diffuser);
      addDiffuserFins(carBodyGroup, sp.bodyW - 0.18, baseY - 0.02, halfL + 0.05, 6, trimMat);

      [-0.58, 0.58].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.24), trimMat);
        strut.position.set(sx, baseY + 0.72, halfL - 0.18);
        strut.rotation.x = 0.18;
        carBodyGroup.add(strut);
      });
      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 1.00, halfL - 0.20);
      const gt3Wing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.14, 0.07, 0.46), trimMat);
      gt3Wing.castShadow = true;
      activeWingPivot.add(gt3Wing);
      [-sp.bodyW * 0.5 - 0.07, sp.bodyW * 0.5 + 0.07].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.54), bodyMat);
        ep.position.set(ex, -0.04, 0);
        activeWingPivot.add(ep);
      });
      carBodyGroup.add(activeWingPivot);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.46, baseY + 0.60, -0.44, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.46, baseY + 0.60, -0.44, bodyMat, trimMat);
    } else if (carId === "drift") {
      // KITSUNE S-DRIFT — Pro Widebody JDM Drift Spec with Riveted Overfenders, Exposed FMIC, Bash Bar & Neon Underglow
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.05, 0.12);
        s.quadraticCurveTo(-halfL + 0.08, 0.46, -1.28, 0.54);
        s.lineTo(-0.74, 0.56);
        s.lineTo(1.56, 0.62);
        s.lineTo(halfL - 0.04, 0.54);
        s.lineTo(halfL - 0.04, 0.14);
        s.lineTo(-halfL + 0.06, 0.08);
      }, sp.bodyW, 0.10, 0.14, 3);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.10;
      body.castShadow = true;
      carBodyGroup.add(body);

      const cabinGeo = createSculptedProfile((s) => {
        s.moveTo(-0.82, 0.52);
        s.quadraticCurveTo(-0.36, 1.04, 0.18, 1.05);
        s.lineTo(0.84, 1.03);
        s.quadraticCurveTo(1.38, 0.90, 1.68, 0.58);
        s.lineTo(-0.82, 0.52);
      }, sp.bodyW * 0.78, 0.08, 0.10, 3);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.y = baseY - 0.08;
      cabin.castShadow = true;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Exposed Front-Mount Intercooler + Anodized Cyan Turbo Piping + Vented Carbon Hood Panel
      const fmic = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.28, 0.16), chromeMat);
      fmic.position.set(0, baseY + 0.12, -halfL - 0.03);
      carBodyGroup.add(fmic);
      [-0.68, 0.68].forEach((px) => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8), evCyanGlowMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(px, baseY + 0.12, -halfL - 0.02);
        carBodyGroup.add(pipe);
      });
      const carbonHood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 1.12), trimMat);
      carbonHood.position.set(0, baseY + 0.53, -1.42);
      carBodyGroup.add(carbonHood);

      // Widebody side skirts + glowing magenta street-drift underglow accent strips
      [-1, 1].forEach((side) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.52), trimMat);
        skirt.position.set(side * (sp.bodyW * 0.52), baseY - 0.06, 0.0);
        carBodyGroup.add(skirt);
        const underglow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 2.34), magentaGlowMat);
        underglow.position.set(side * (sp.bodyW * 0.53), baseY - 0.12, 0.0);
        carBodyGroup.add(underglow);
      });

      // Exposed tubular rear drift bash-bar + tall chassis-mount big-angle GT wing
      const bashBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, sp.bodyW * 0.88, 10), magentaGlowMat);
      bashBar.rotation.z = Math.PI / 2;
      bashBar.position.set(0, baseY + 0.10, halfL + 0.12);
      carBodyGroup.add(bashBar);

      [-0.64, 0.64].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.20), trimMat);
        strut.position.set(sx, baseY + 0.72, halfL - 0.12);
        strut.rotation.x = -0.18;
        carBodyGroup.add(strut);
      });
      const driftWing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.20, 0.07, 0.42), trimMat);
      driftWing.position.set(0, baseY + 1.06, halfL - 0.06);
      driftWing.rotation.x = -0.18;
      carBodyGroup.add(driftWing);
      [-sp.bodyW * 0.5 - 0.10, sp.bodyW * 0.5 + 0.10].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.48), bodyMat);
        ep.position.set(ex, baseY + 1.04, halfL - 0.06);
        carBodyGroup.add(ep);
      });

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.45, baseY + 0.60, -0.42, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.45, baseY + 0.60, -0.42, bodyMat, trimMat);
    } else if (carId === "ev") {
      // ARCDRIVE EV — Ultra-Smooth Wind-Tunnel Teardrop Fastback + Wrap-Around Cyan LED Blade
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.06, 0.14);
        s.quadraticCurveTo(-halfL + 0.15, 0.48, -1.12, 0.58);
        s.lineTo(halfL - 0.36, 0.62);
        s.quadraticCurveTo(halfL - 0.04, 0.54, halfL - 0.06, 0.14);
        s.lineTo(-halfL + 0.08, 0.08);
      }, sp.bodyW, 0.14, 0.18, 5);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.1;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.05, 0.54);
        s.quadraticCurveTo(-0.25, 1.08, 0.42, 1.06);
        s.quadraticCurveTo(1.25, 0.98, 1.75, 0.60);
        s.lineTo(-1.05, 0.54);
      }, sp.bodyW * 0.80, 0.10, 0.14, 4);
      const glass = new THREE.Mesh(glassGeo, cabinMat);
      glass.position.y = baseY - 0.08;
      glass.castShadow = true;
      carBodyGroup.add(glass);

      const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW - 0.24, 0.08, 0.08), evCyanGlowMat);
      frontStrip.position.set(0, baseY + 0.28, -halfL - 0.14);
      carBodyGroup.add(frontStrip);

      const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW - 0.24, 0.09, 0.08), brakeLightMat);
      rearStrip.position.set(0, baseY + 0.34, halfL + 0.14);
      carBodyGroup.add(rearStrip);

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.54, halfL - 0.28);
      const aeroLip = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW - 0.22, 0.06, 0.34), trimMat);
      activeWingPivot.add(aeroLip);
      carBodyGroup.add(activeWingPivot);

      // Flush illuminated cyan door handles + corner aero air curtains + smooth rear diffuser
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.44, 0.05, evCyanGlowMat);
      [-sp.bodyW * 0.42, sp.bodyW * 0.42].forEach((cx) => {
        const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.08), evCyanGlowMat);
        curtain.position.set(cx, baseY + 0.14, -halfL - 0.08);
        carBodyGroup.add(curtain);
      });
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.78, baseY - 0.02, halfL - 0.02, 4, trimMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.45, baseY + 0.60, -0.45, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.45, baseY + 0.60, -0.45, bodyMat, trimMat);
    } else if (carId === "muscle") {
      // BRAWLER V8 — Sculpted Long-Hood Classic Fastback + Rounded Chrome Blower
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.06, 0.14);
        s.quadraticCurveTo(-halfL + 0.04, 0.56, -halfL + 0.45, 0.60);
        s.lineTo(halfL - 0.14, 0.66);
        s.quadraticCurveTo(halfL, 0.54, halfL - 0.06, 0.16);
        s.lineTo(-halfL + 0.08, 0.08);
      }, sp.bodyW, 0.14, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.1;
      body.castShadow = true;
      carBodyGroup.add(body);

      const cabinGeo = createSculptedProfile((s) => {
        s.moveTo(-0.62, 0.56);
        s.quadraticCurveTo(-0.18, 1.12, 0.48, 1.10);
        s.quadraticCurveTo(1.22, 1.06, 1.88, 0.64);
        s.lineTo(-0.62, 0.56);
      }, sp.bodyW * 0.80, 0.12, 0.16, 4);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.y = baseY - 0.08;
      cabin.castShadow = true;
      carBodyGroup.add(cabin);

      // Deep-dish chrome grille + tall supercharger blower with 3 red butterfly intake valves + side-exit chrome exhausts + rear louvers
      const mGrille = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.82, 0.30, 0.12), trimMat);
      mGrille.position.set(0, baseY + 0.24, -halfL - 0.04);
      carBodyGroup.add(mGrille);
      const mChrome = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.86, 0.09, 0.18), chromeMat);
      mChrome.position.set(0, baseY + 0.06, -halfL - 0.09);
      carBodyGroup.add(mChrome);

      const blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.86), chromeMat);
      blowerBase.position.set(0, baseY + 0.58, -1.08);
      carBodyGroup.add(blowerBase);
      const blowerScoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.62), chromeMat);
      blowerScoop.position.set(0, baseY + 0.75, -1.16);
      carBodyGroup.add(blowerScoop);
      [-0.18, 0, 0.18].forEach((bx) => {
        const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 12), redAccentMat);
        valve.rotation.x = Math.PI / 2;
        valve.position.set(bx, baseY + 0.75, -1.48);
        carBodyGroup.add(valve);
      });
      // Rear window muscle louvers + chrome side-exit exhaust pipes
      for (let lv = 0; lv < 4; lv++) {
        const louv = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.66, 0.04, 0.14), trimMat);
        louv.position.set(0, baseY + 0.94 - lv * 0.09, 0.86 + lv * 0.22);
        louv.rotation.x = 0.32;
        carBodyGroup.add(louv);
      }
      [-1, 1].forEach((side) => {
        const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 1.72, 10), chromeMat);
        sidePipe.rotation.x = Math.PI / 2;
        sidePipe.position.set(side * (sp.bodyW * 0.52), baseY - 0.02, 0.12);
        carBodyGroup.add(sidePipe);
      });

      const ducktail = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW - 0.22, 0.22, 0.28), trimMat);
      ducktail.position.set(0, baseY + 0.66, halfL - 0.16);
      ducktail.rotation.x = -0.35;
      carBodyGroup.add(ducktail);
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.48, 0.14, chromeMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.45, baseY + 0.66, -0.25, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.45, baseY + 0.66, -0.25, bodyMat, trimMat);
    } else if (carId === "rally") {
      // BOREAL RALLY R4 — Sculpted Compact Hatchback with Blister Fenders, Roof Scoop & Rally Wing
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.06, 0.14);
        s.quadraticCurveTo(-halfL + 0.14, 0.54, -1.05, 0.62);
        s.lineTo(halfL - 0.18, 0.64);
        s.quadraticCurveTo(halfL - 0.04, 0.58, halfL - 0.04, 0.44);
        s.lineTo(halfL - 0.04, 0.16);
        s.lineTo(-halfL + 0.08, 0.10);
      }, sp.bodyW, 0.14, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.1;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-0.98, 0.58);
        s.quadraticCurveTo(-0.46, 1.22, 0.22, 1.24);
        s.lineTo(1.36, 1.22);
        s.lineTo(1.78, 0.62);
        s.lineTo(-0.98, 0.58);
      }, sp.bodyW * 0.84, 0.08, 0.10, 3);
      const glass = new THREE.Mesh(glassGeo, cabinMat);
      glass.position.y = baseY - 0.08;
      glass.castShadow = true;
      carBodyGroup.add(glass);

      const roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.56), trimMat);
      roofScoop.position.set(0, baseY + 1.22, -0.05);
      carBodyGroup.add(roofScoop);

      [-0.42, -0.14, 0.14, 0.42].forEach((lx) => {
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), headlightMat);
        pod.position.set(lx, baseY + 0.42, -halfL - 0.04);
        carBodyGroup.add(pod);
      });

      [-0.82, 0.82].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.52), bodyMat);
        ep.position.set(ex, baseY + 1.18, halfL - 0.28);
        carBodyGroup.add(ep);
      });
      const topWing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.07, 0.44), trimMat);
      topWing.position.set(0, baseY + 1.38, halfL - 0.28);
      topWing.rotation.x = -0.18;
      carBodyGroup.add(topWing);
      const midWing = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.30), bodyMat);
      midWing.position.set(0, baseY + 1.20, halfL - 0.24);
      carBodyGroup.add(midWing);

      // Bright red WRC mudflaps behind all 4 wheels + aluminum rally skidplate + roof whip antenna
      [-sp.wheelX, sp.wheelX].forEach((mx) => {
        [-sp.wheelZ + 0.42, sp.wheelZ + 0.42].forEach((mz) => {
          const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.03), redAccentMat);
          flap.position.set(mx, baseY - 0.14, mz);
          carBodyGroup.add(flap);
        });
      });
      const rSkid = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.48), chromeMat);
      rSkid.position.set(0, baseY - 0.06, -halfL + 0.14);
      rSkid.rotation.x = 0.28;
      carBodyGroup.add(rSkid);
      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.68, 6), trimMat);
      whip.position.set(0.38, baseY + 1.48, 0.68);
      whip.rotation.x = 0.20;
      carBodyGroup.add(whip);
    } else if (carId === "buggy") {
      // SANDRUNNER X — Curved Open-Cage Desert Exocar with Contoured Nose & Tubular Bars
      const tubGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.18, 0.22);
        s.quadraticCurveTo(-1.35, 0.52, -0.55, 0.52);
        s.lineTo(1.15, 0.46);
        s.quadraticCurveTo(1.85, 0.44, halfL - 0.12, 0.26);
        s.lineTo(halfL - 0.2, 0.08);
        s.lineTo(-halfL + 0.25, 0.08);
      }, 1.48, 0.10, 0.14, 4);
      const tub = new THREE.Mesh(tubGeo, bodyMat);
      tub.position.y = baseY - 0.05;
      tub.castShadow = true;
      carBodyGroup.add(tub);

      // Curved tubular roll-cage arches
      [-0.66, 0.66].forEach((sx) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx, baseY + 0.35, -0.95),
          new THREE.Vector3(sx, baseY + 1.12, -0.25),
          new THREE.Vector3(sx, baseY + 1.14, 0.85),
          new THREE.Vector3(sx, baseY + 0.38, 1.65),
        ]);
        const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.052, 8, false), trimMat);
        rail.castShadow = true;
        carBodyGroup.add(rail);
      });
      [-0.25, 0.85].forEach((cz) => {
        const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.32, 8), trimMat);
        cross.rotation.z = Math.PI / 2;
        cross.position.set(0, baseY + 1.13, cz);
        carBodyGroup.add(cross);
      });

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 0.12), headlightMat);
      ledBar.position.set(0, baseY + 1.22, -0.35);
      carBodyGroup.add(ledBar);

      [-0.32, 0.32].forEach((sx) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.42), trimMat);
        seat.position.set(sx, baseY + 0.48, 0.18);
        carBodyGroup.add(seat);
      });
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.86, 12), chromeMat);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(0, baseY + 0.46, 1.32);
      carBodyGroup.add(engine);

      // Exposed 4-corner desert coilover suspension shocks + red racing harnesses + angled rear spare wheel
      [-0.86, 0.86].forEach((sx) => {
        [-sp.wheelZ, sp.wheelZ].forEach((sz) => {
          const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.64, 8), redAccentMat);
          coil.position.set(sx, baseY + 0.20, sz);
          coil.rotation.z = Math.sign(sx) * 0.28;
          carBodyGroup.add(coil);
        });
      });
      const bSpare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), tireMat);
      bSpare.rotation.x = Math.PI / 2 + 0.55;
      bSpare.position.set(0, baseY + 0.82, 1.54);
      carBodyGroup.add(bSpare);
    } else if (carId === "suv") {
      // RIDGEBACK 4X4 — Beveled Sculpted Off-Road SUV with Curved Roof Rack & Spare Wheel
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.06, 0.14);
        s.quadraticCurveTo(-halfL + 0.08, 0.72, -1.12, 0.80);
        s.lineTo(halfL - 0.14, 0.84);
        s.quadraticCurveTo(halfL - 0.06, 0.80, halfL - 0.06, 0.64);
        s.lineTo(halfL - 0.06, 0.18);
        s.lineTo(-halfL + 0.08, 0.12);
      }, sp.bodyW, 0.14, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.06;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.04, 0.78);
        s.quadraticCurveTo(-0.74, 1.52, -0.24, 1.54);
        s.lineTo(1.74, 1.52);
        s.lineTo(2.14, 0.82);
        s.lineTo(-1.04, 0.78);
      }, sp.bodyW * 0.88, 0.08, 0.10, 3);
      const glass = new THREE.Mesh(glassGeo, cabinMat);
      glass.position.y = baseY - 0.04;
      glass.castShadow = true;
      carBodyGroup.add(glass);

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.11, 0.13), headlightMat);
      ledBar.position.set(0, baseY + 1.62, -0.78);
      carBodyGroup.add(ledBar);

      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.38, 0.2), trimMat);
      bullbar.position.set(0, baseY + 0.34, -halfL - 0.12);
      carBodyGroup.add(bullbar);

      const spareGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 18);
      spareGeo.rotateX(Math.PI / 2);
      const spare = new THREE.Mesh(spareGeo, tireMat);
      spare.position.set(0, baseY + 0.68, halfL + 0.14);
      carBodyGroup.add(spare);

      // Expedition roof basket + cargo box + A-pillar safari snorkel + side running boards + red recovery shackles
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 2.15), trimMat);
      rack.position.set(0, baseY + 1.56, 0.35);
      carBodyGroup.add(rack);
      const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 1.32), gunmetalMat);
      cargoBox.position.set(0.32, baseY + 1.68, 0.46);
      carBodyGroup.add(cargoBox);
      const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.05, 8), trimMat);
      snorkel.position.set(sp.bodyW * 0.49, baseY + 1.04, -0.92);
      snorkel.rotation.x = 0.22;
      carBodyGroup.add(snorkel);
      [-1, 1].forEach((side) => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 2.25), trimMat);
        board.position.set(side * (sp.bodyW * 0.52), baseY + 0.04, 0.08);
        carBodyGroup.add(board);
        const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 10), redAccentMat);
        shackle.position.set(side * 0.54, baseY + 0.24, -halfL - 0.18);
        carBodyGroup.add(shackle);
      });
      const spareHub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.30, 12), chromeMat);
      spareHub.rotation.x = Math.PI / 2;
      spareHub.position.set(0, baseY + 0.68, halfL + 0.14);
      carBodyGroup.add(spareHub);
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.72, -0.10, trimMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.46, baseY + 0.86, -0.78, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.46, baseY + 0.86, -0.78, bodyMat, trimMat);
    } else if (carId === "police") {
      // AEGIS PATROL — Sleek Contoured Pursuit Interceptor + Two-Tone Doors & Aerodynamic Lightbar
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.06, 0.14);
        s.quadraticCurveTo(-halfL + 0.14, 0.50, -1.12, 0.60);
        s.lineTo(halfL - 0.22, 0.64);
        s.quadraticCurveTo(halfL - 0.04, 0.54, halfL - 0.06, 0.16);
        s.lineTo(-halfL + 0.08, 0.10);
      }, sp.bodyW, 0.14, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.1;
      body.castShadow = true;
      carBodyGroup.add(body);

      const doorBand = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.03, 0.46, 2.05), secondaryWhiteMat);
      doorBand.position.set(0, baseY + 0.24, 0.12);
      carBodyGroup.add(doorBand);

      const cabinGeo = createSculptedProfile((s) => {
        s.moveTo(-0.98, 0.54);
        s.quadraticCurveTo(-0.42, 1.12, 0.25, 1.12);
        s.quadraticCurveTo(0.95, 1.10, 1.56, 0.60);
        s.lineTo(-0.98, 0.54);
      }, sp.bodyW * 0.82, 0.12, 0.14, 4);
      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.y = baseY - 0.08;
      cabin.castShadow = true;
      carBodyGroup.add(cabin);

      const roofWhite = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.45), secondaryWhiteMat);
      roofWhite.position.set(0, baseY + 1.07, 0.12);
      carBodyGroup.add(roofWhite);

      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.2), trimMat);
      pushBar.position.set(0, baseY + 0.26, -halfL - 0.1);
      carBodyGroup.add(pushBar);

      const redMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 0.4 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2266ff, emissive: 0x1155ff, emissiveIntensity: 0.4 });

      const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.28), redMat);
      redPod.position.set(-0.36, baseY + 1.20, 0.05);
      carBodyGroup.add(redPod);
      const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.28), blueMat);
      bluePod.position.set(0.36, baseY + 1.20, 0.05);
      carBodyGroup.add(bluePod);

      const redLight = new THREE.PointLight(0xff1e1e, 0, 24, 2);
      redLight.position.set(-0.6, baseY + 1.7, 0.05);
      carBodyGroup.add(redLight);
      const blueLight = new THREE.PointLight(0x2563eb, 0, 24, 2);
      blueLight.position.set(0.6, baseY + 1.7, 0.05);
      carBodyGroup.add(blueLight);
      policeLightbar = { redMat, blueMat, redLight, blueLight };

      // Center white strobe module + twin A-pillar tactical searchlights + dual trunk whip antennas + pit-bar wings
      const whitePod = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.146, 0.286), headlightMat);
      whitePod.position.set(0, baseY + 1.20, 0.05);
      carBodyGroup.add(whitePod);
      [-1, 1].forEach((side) => {
        const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.14, 10), chromeMat);
        spot.rotation.x = Math.PI / 2;
        spot.position.set(side * (sp.bodyW * 0.44), baseY + 0.76, -0.68);
        carBodyGroup.add(spot);
        const pitWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.10), trimMat);
        pitWing.position.set(side * 0.86, baseY + 0.26, -halfL - 0.04);
        pitWing.rotation.y = side * -0.28;
        carBodyGroup.add(pitWing);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.92, 6), chromeMat);
        ant.position.set(side * 0.56, baseY + 1.02, halfL - 0.42);
        carBodyGroup.add(ant);
      });
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.46, 0.06, trimMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.45, baseY + 0.64, -0.45, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.45, baseY + 0.64, -0.45, bodyMat, trimMat);
    } else if (carId === "hyper") {
      // VALKYRIE V12 — Extreme Teardrop Track Hypercar with Venturi Tunnels & Active Swan-Neck Wing
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.40, 0.14);
        s.quadraticCurveTo(-2.12, 0.44, -1.25, 0.56);
        s.quadraticCurveTo(-0.55, 0.96, 0.18, 0.96);
        s.quadraticCurveTo(1.12, 0.94, 2.26, 0.58);
        s.lineTo(2.38, 0.34);
        s.lineTo(2.34, 0.08);
        s.lineTo(-2.36, 0.06);
      }, sp.bodyW, 0.13, 0.16, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.12;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.12, 0.54);
        s.quadraticCurveTo(-0.48, 0.94, 0.18, 0.94);
        s.quadraticCurveTo(0.84, 0.90, 1.24, 0.62);
        s.lineTo(-1.12, 0.54);
      }, sp.bodyW * 0.56, 0.08, 0.10, 4);
      const canopy = new THREE.Mesh(glassGeo, cabinMat);
      canopy.position.y = baseY - 0.10;
      carBodyGroup.add(canopy);
      cockpitHideMeshes.push(canopy);

      // Front carbon splitter + side Venturi dive planes
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.12, 0.07, 0.68), trimMat);
      splitter.position.set(0, baseY - 0.14, -halfL + 0.12);
      carBodyGroup.add(splitter);

      [-sp.bodyW * 0.47, sp.bodyW * 0.47].forEach((sx) => {
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 1.38), trimMat);
        intake.position.set(sx, baseY + 0.14, 0.18);
        carBodyGroup.add(intake);
      });

      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.88, 0.24, 0.46), trimMat);
      diffuser.position.set(0, baseY - 0.04, halfL - 0.12);
      carBodyGroup.add(diffuser);

      // Central shark-fin & twin swan-neck active wing
      const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.35), trimMat);
      sharkFin.position.set(0, baseY + 0.72, 1.32);
      carBodyGroup.add(sharkFin);

      [-0.56, 0.56].forEach((sx) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.24), trimMat);
        pylon.position.set(sx, baseY + 0.72, halfL - 0.32);
        carBodyGroup.add(pylon);
      });

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.94, halfL - 0.22);
      const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.06, 0.07, 0.38), bodyMat);
      wingBlade.position.set(0, 0, -0.06);
      activeWingPivot.add(wingBlade);
      [-sp.bodyW * 0.53, sp.bodyW * 0.53].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.44), trimMat);
        ep.position.set(ex, -0.04, -0.06);
        activeWingPivot.add(ep);
      });
      carBodyGroup.add(activeWingPivot);

      // Roof V12 airbox snorkel + multi-blade Venturi diffuser fins + front wheel-arch louver cutouts
      const snorkel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.72), trimMat);
      snorkel.position.set(0, baseY + 0.88, 0.42);
      carBodyGroup.add(snorkel);
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.84, baseY - 0.04, halfL - 0.02, 6, trimMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.42, baseY + 0.46, -0.52, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.42, baseY + 0.46, -0.52, bodyMat, trimMat);
    } else if (carId === "jdm") {
      // SAKURA R-35 — Widebody JDM Street Legend with Carbon Hood Vent, Intercooler & Quad Round Taillights
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.30, 0.18);
        s.quadraticCurveTo(-2.22, 0.58, -1.62, 0.64);
        s.lineTo(-0.88, 0.68);
        s.quadraticCurveTo(-0.46, 1.18, 0.04, 1.22);
        s.lineTo(0.76, 1.20);
        s.quadraticCurveTo(1.38, 1.10, 1.72, 0.74);
        s.lineTo(2.26, 0.72);
        s.lineTo(2.30, 0.16);
        s.lineTo(-2.26, 0.12);
      }, sp.bodyW, 0.12, 0.14, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.12;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-0.84, 0.70);
        s.quadraticCurveTo(-0.44, 1.16, 0.04, 1.18);
        s.lineTo(0.74, 1.16);
        s.quadraticCurveTo(1.32, 1.06, 1.62, 0.74);
        s.lineTo(-0.84, 0.70);
      }, sp.bodyW * 0.80, 0.07, 0.08, 3);
      const cabin = new THREE.Mesh(glassGeo, cabinMat);
      cabin.position.y = baseY - 0.11;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Front mesh bumper + chrome intercooler + carbon hood vents
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.34, 0.12), trimMat);
      grille.position.set(0, baseY + 0.10, -halfL - 0.02);
      carBodyGroup.add(grille);
      const intercooler = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 0.08), chromeMat);
      intercooler.position.set(0, baseY + 0.08, -halfL - 0.05);
      carBodyGroup.add(intercooler);

      [-0.44, 0.44].forEach((vx) => {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), trimMat);
        vent.position.set(vx, baseY + 0.69, -1.32);
        carBodyGroup.add(vent);
      });

      // Widebody fender flares & side skirts
      [-sp.bodyW * 0.51, sp.bodyW * 0.51].forEach((sx) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 2.52), trimMat);
        skirt.position.set(sx, baseY - 0.06, 0.0);
        carBodyGroup.add(skirt);
      });

      // Signature quad round JDM brake rings
      [-0.68, -0.44, 0.44, 0.68].forEach((tx) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.026, 8, 16), brakeLightMat);
        ring.position.set(tx, baseY + 0.40, halfL + 0.11);
        carBodyGroup.add(ring);
      });

      // Tall GT rear wing
      [-0.68, 0.68].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.20), trimMat);
        strut.position.set(sx, baseY + 0.78, halfL - 0.24);
        carBodyGroup.add(strut);
      });
      const wing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.96, 0.07, 0.32), bodyMat);
      wing.position.set(0, baseY + 0.96, halfL - 0.22);
      wing.rotation.x = -0.08;
      carBodyGroup.add(wing);

      // Rear diffuser strakes + twin angled burnt-titanium exhaust tips + JDM plate + fender vent badges
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.82, baseY - 0.02, halfL - 0.02, 4, trimMat);
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.48, 0.12, chromeMat);
      addLicensePlate(carBodyGroup, baseY + 0.22, halfL + 0.08, chromeMat, false);
      [-sp.bodyW * 0.49, sp.bodyW * 0.49].forEach((sx) => {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.24), trimMat);
        vent.position.set(sx, baseY + 0.34, -0.92);
        carBodyGroup.add(vent);
      });

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.45, baseY + 0.68, -0.52, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.45, baseY + 0.68, -0.52, bodyMat, trimMat);
    } else if (carId === "classic") {
      // AURELIA 250 GT — Vintage 1960s Grand Tourer with Long Bonnet, Chrome Bumpers & Fastback Roof
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.34, 0.24);
        s.quadraticCurveTo(-2.28, 0.58, -1.55, 0.64);
        s.lineTo(-0.56, 0.68);
        s.quadraticCurveTo(-0.18, 1.14, 0.34, 1.16);
        s.quadraticCurveTo(1.26, 1.12, 2.02, 0.64);
        s.quadraticCurveTo(2.30, 0.56, 2.32, 0.24);
        s.lineTo(-2.30, 0.16);
      }, sp.bodyW, 0.16, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.10;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-0.54, 0.70);
        s.quadraticCurveTo(-0.16, 1.12, 0.34, 1.14);
        s.quadraticCurveTo(1.16, 1.08, 1.72, 0.72);
        s.lineTo(-0.54, 0.70);
      }, sp.bodyW * 0.74, 0.08, 0.10, 4);
      const cabin = new THREE.Mesh(glassGeo, cabinMat);
      cabin.position.y = baseY - 0.09;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Oval chrome grille + front & rear chrome bumpers + hood power bulge
      const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.18, 12), chromeMat);
      grille.rotation.z = Math.PI / 2;
      grille.scale.set(0.75, 1.0, 0.45);
      grille.position.set(0, baseY + 0.24, -halfL - 0.06);
      carBodyGroup.add(grille);

      const fBump = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.96, 0.12, 0.18), chromeMat);
      fBump.position.set(0, baseY + 0.08, -halfL - 0.12);
      carBodyGroup.add(fBump);
      const rBump = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.94, 0.12, 0.18), chromeMat);
      rBump.position.set(0, baseY + 0.12, halfL + 0.10);
      carBodyGroup.add(rBump);

      // Hood scoop & side chrome trim strips
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.95), bodyMat);
      scoop.position.set(0, baseY + 0.74, -1.25);
      carBodyGroup.add(scoop);

      [-sp.bodyW * 0.49, sp.bodyW * 0.49].forEach((sx) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 3.2), chromeMat);
        trim.position.set(sx, baseY + 0.36, 0.0);
        carBodyGroup.add(trim);
      });

      // Bumper overriders + triple side chrome fender gills + vintage license plate & handles
      [-0.52, 0.52].forEach((ox) => {
        const fOver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), chromeMat);
        fOver.position.set(ox, baseY + 0.14, -halfL - 0.16);
        carBodyGroup.add(fOver);
        const rOver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), chromeMat);
        rOver.position.set(ox, baseY + 0.16, halfL + 0.14);
        carBodyGroup.add(rOver);
      });
      [-1, 1].forEach((side) => {
        for (let g = 0; g < 3; g++) {
          const gill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.045), chromeMat);
          gill.position.set(side * (sp.bodyW * 0.49), baseY + 0.36, -0.96 + g * 0.12);
          carBodyGroup.add(gill);
        }
      });
      addDoorHandles(carBodyGroup, sp.bodyW * 0.5, baseY + 0.46, 0.18, chromeMat);
      addLicensePlate(carBodyGroup, baseY + 0.28, halfL + 0.08, chromeMat, false);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.42, baseY + 0.62, -0.34, chromeMat, chromeMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.42, baseY + 0.62, -0.34, chromeMat, chromeMat);
    } else if (carId === "cybertruck") {
      // TITAN EV-X — Angular Faceted Stainless Exoskeleton Electric Pickup with Full-Width LED Bars
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.62, 0.32);
        s.lineTo(-2.54, 0.84);
        s.lineTo(-0.34, 1.54);
        s.lineTo(2.58, 1.02);
        s.lineTo(2.60, 0.34);
        s.lineTo(-2.58, 0.24);
      }, sp.bodyW, 0.04, 0.05, 1);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.14;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.58, 1.02);
        s.lineTo(-0.34, 1.48);
        s.lineTo(0.86, 1.28);
        s.lineTo(0.86, 0.96);
        s.lineTo(-1.58, 0.96);
      }, sp.bodyW * 0.86, 0.02, 0.03, 1);
      const cabin = new THREE.Mesh(glassGeo, cabinMat);
      cabin.position.y = baseY - 0.12;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Slatted tonneau cargo vault cover
      const vault = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.84, 0.08, 1.68), trimMat);
      vault.position.set(0, baseY + 0.98, 1.66);
      vault.rotation.x = 0.18;
      carBodyGroup.add(vault);

      // Full-width cyan front DRL lightbar + full-width rear brake lightbar
      const frontBar = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.94, 0.08, 0.08), evCyanGlowMat);
      frontBar.position.set(0, baseY + 0.68, -halfL - 0.04);
      carBodyGroup.add(frontBar);

      const rearBar = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.94, 0.09, 0.08), brakeLightMat);
      rearBar.position.set(0, baseY + 0.84, halfL + 0.04);
      carBodyGroup.add(rearBar);

      // Heavy armored black bumpers & trapezoidal fender arches
      const fBump = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.06, 0.28, 0.24), trimMat);
      fBump.position.set(0, baseY + 0.12, -halfL - 0.06);
      carBodyGroup.add(fBump);
      const rBump = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.06, 0.26, 0.22), trimMat);
      rBump.position.set(0, baseY + 0.14, halfL + 0.04);
      carBodyGroup.add(rBump);

      // Iconic giant single windshield wiper + heavy front tow hooks + angular fender flare bars
      const gigaWiper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.38), trimMat);
      gigaWiper.position.set(-0.78, baseY + 1.16, -1.04);
      gigaWiper.rotation.x = -0.31;
      carBodyGroup.add(gigaWiper);
      [-0.56, 0.56].forEach((hx) => {
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 6, 10), gunmetalMat);
        hook.position.set(hx, baseY + 0.10, -halfL - 0.18);
        carBodyGroup.add(hook);
      });
    } else if (carId === "pickup") {
      // BAJA RAPTOR V8 — Lifted Trophy Off-Road Truck with Bullbar, Roof Light Rack & Twin Bed Spares
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.55, 0.34);
        s.quadraticCurveTo(-2.48, 0.86, -1.96, 0.92);
        s.lineTo(-1.02, 0.95);
        s.quadraticCurveTo(-0.74, 1.54, -0.32, 1.58);
        s.lineTo(0.62, 1.58);
        s.lineTo(0.76, 0.94);
        s.lineTo(2.48, 0.94);
        s.lineTo(2.54, 0.34);
        s.lineTo(-2.52, 0.26);
      }, sp.bodyW, 0.12, 0.14, 3);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.08;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-0.98, 0.96);
        s.quadraticCurveTo(-0.72, 1.50, -0.32, 1.54);
        s.lineTo(0.58, 1.54);
        s.lineTo(0.70, 0.96);
        s.lineTo(-0.98, 0.96);
      }, sp.bodyW * 0.82, 0.06, 0.08, 3);
      const cabin = new THREE.Mesh(glassGeo, cabinMat);
      cabin.position.y = baseY - 0.07;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Dark cargo bed recess + tubular chase rack + mounted spare tire
      const bed = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.78, 0.18, 1.54), trimMat);
      bed.position.set(0, baseY + 0.98, 1.62);
      carBodyGroup.add(bed);

      const chaseBar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 8, 16, Math.PI), trimMat);
      chaseBar.position.set(0, baseY + 0.88, 0.92);
      carBodyGroup.add(chaseBar);

      // Twin angled Baja Trophy bed spare tires + Raptor 3-amber grille markers + hood vent + rock sliders
      [-0.50, 0.50].forEach((sx) => {
        const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), tireMat);
        spare.rotation.z = Math.PI / 2;
        spare.rotation.y = Math.PI / 2;
        spare.position.set(sx, baseY + 1.24, 1.72);
        spare.rotation.x = 0.55;
        carBodyGroup.add(spare);
      });
      [-0.24, 0, 0.24].forEach((ax) => {
        const amb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), amberGlowMat);
        amb.position.set(ax, baseY + 0.72, -halfL - 0.04);
        carBodyGroup.add(amb);
      });
      const pVent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.62), trimMat);
      pVent.position.set(0, baseY + 0.99, -1.62);
      carBodyGroup.add(pVent);
      [-1, 1].forEach((side) => {
        const slider = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 2.35), trimMat);
        slider.position.set(side * (sp.bodyW * 0.52), baseY + 0.14, 0.02);
        carBodyGroup.add(slider);
      });

      // Heavy front bullbar + skidplate + roof LED rally bar
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.84, 0.36, 0.24), trimMat);
      bullbar.position.set(0, baseY + 0.34, -halfL - 0.10);
      carBodyGroup.add(bullbar);

      const skid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.58), chromeMat);
      skid.position.set(0, baseY + 0.08, -halfL + 0.06);
      skid.rotation.x = 0.42;
      carBodyGroup.add(skid);

      const roofBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 0.14), headlightMat);
      roofBar.position.set(0, baseY + 1.56, -0.44);
      carBodyGroup.add(roofBar);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.47, baseY + 0.96, -0.58, trimMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.47, baseY + 0.96, -0.58, trimMat, trimMat);
    } else if (carId === "monster") {
      // CRUSHER 4X4 — Towering Heavy Monster Truck with Tubular Frame, Raised Cab & Twin Stacks
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, sp.bodyLen * 0.86), trimMat);
      chassis.position.set(0, baseY + 0.12, 0);
      carBodyGroup.add(chassis);

      // Heavy suspension shock struts down toward axles
      [-0.86, 0.86].forEach((sx) => {
        [-sp.wheelZ, sp.wheelZ].forEach((sz) => {
          const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.92, 8), goldMat);
          shock.position.set(sx, baseY + 0.36, sz);
          carBodyGroup.add(shock);
        });
      });
      // Solid heavy monster axles + differential pumpkins + exposed V8 mid-engine block
      [-sp.wheelZ, sp.wheelZ].forEach((sz) => {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, sp.wheelX * 2.0, 10), gunmetalMat);
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, baseY, sz);
        carBodyGroup.add(axle);
        const diff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), redAccentMat);
        diff.position.set(0, baseY, sz);
        carBodyGroup.add(diff);
      });
      const v8Block = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.92), chromeMat);
      v8Block.position.set(0, baseY + 0.28, -0.35);
      carBodyGroup.add(v8Block);

      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.35, 0.62);
        s.lineTo(-2.26, 1.24);
        s.lineTo(-0.98, 1.28);
        s.lineTo(-0.56, 1.98);
        s.lineTo(0.64, 1.98);
        s.lineTo(0.84, 1.28);
        s.lineTo(2.30, 1.28);
        s.lineTo(2.36, 0.62);
        s.lineTo(-2.32, 0.56);
      }, sp.bodyW * 0.86, 0.12, 0.14, 3);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.08;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-0.92, 1.30);
        s.lineTo(-0.54, 1.92);
        s.lineTo(0.60, 1.92);
        s.lineTo(0.78, 1.30);
        s.lineTo(-0.92, 1.30);
      }, sp.bodyW * 0.74, 0.06, 0.07, 2);
      const cabin = new THREE.Mesh(glassGeo, cabinMat);
      cabin.position.y = baseY - 0.07;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 0.14), chromeMat);
      grille.position.set(0, baseY + 0.88, -halfL - 0.02);
      carBodyGroup.add(grille);

      // Roll cage & roof floodlights + twin vertical chrome exhaust stacks
      const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.07, 8, 16, Math.PI), chromeMat);
      rollbar.position.set(0, baseY + 1.24, 0.92);
      carBodyGroup.add(rollbar);

      [-0.45, -0.15, 0.15, 0.45].forEach((lx) => {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.10, 10), headlightMat);
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(lx, baseY + 2.02, -0.36);
        carBodyGroup.add(lamp);
      });

      [-0.86, 0.86].forEach((sx) => {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.55, 10), chromeMat);
        stack.position.set(sx, baseY + 1.64, 0.88);
        carBodyGroup.add(stack);
      });
    } else if (carId === "chiron") {
      // APEX W16 BOLIDE — Sculpted Quad-Turbo W16 Megacar with C-Line Air Curtains & Active Airbrake
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.36, 0.16);
        s.quadraticCurveTo(-2.16, 0.48, -1.32, 0.58);
        s.quadraticCurveTo(-0.56, 1.02, 0.16, 1.04);
        s.quadraticCurveTo(1.18, 1.00, 2.18, 0.68);
        s.lineTo(2.36, 0.40);
        s.lineTo(2.34, 0.08);
        s.lineTo(-2.32, 0.08);
      }, sp.bodyW, 0.16, 0.18, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.12;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.14, 0.58);
        s.quadraticCurveTo(-0.48, 1.00, 0.16, 1.02);
        s.quadraticCurveTo(0.86, 0.96, 1.24, 0.68);
        s.lineTo(-1.14, 0.58);
      }, sp.bodyW * 0.64, 0.09, 0.10, 4);
      const cabin = new THREE.Mesh(glassGeo, cabinMat);
      cabin.position.y = baseY - 0.10;
      carBodyGroup.add(cabin);
      cockpitHideMeshes.push(cabin);

      // Iconic horseshoe front intake + twin chrome C-line side arches
      const horseshoe = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18, Math.PI), chromeMat);
      horseshoe.position.set(0, baseY + 0.16, -halfL - 0.06);
      carBodyGroup.add(horseshoe);
      const hMesh = new THREE.Mesh(new THREE.CircleGeometry(0.30, 14, 0, Math.PI), trimMat);
      hMesh.position.set(0, baseY + 0.16, -halfL - 0.05);
      hMesh.rotation.y = Math.PI;
      carBodyGroup.add(hMesh);
      // Exposed W16 engine deck spine + twin titanium intake plenums + diffuser strakes
      [-0.30, 0.30].forEach((ex) => {
        const w16Bank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 1.05), chromeMat);
        w16Bank.position.set(ex, baseY + 0.97, 1.18);
        carBodyGroup.add(w16Bank);
      });
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.86, baseY - 0.02, halfL - 0.02, 5, trimMat);
      [-sp.bodyW * 0.48, sp.bodyW * 0.48].forEach((sx) => {
        const cArch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 8, 18, Math.PI * 1.15), chromeMat);
        cArch.rotation.y = Math.PI / 2;
        cArch.rotation.z = -0.3;
        cArch.position.set(sx, baseY + 0.42, 0.18);
        carBodyGroup.add(cArch);
      });

      // Full-width rear LED blade + active airbrake spoiler
      const rearBar = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.88, 0.07, 0.08), brakeLightMat);
      rearBar.position.set(0, baseY + 0.42, halfL + 0.08);
      carBodyGroup.add(rearBar);

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.66, halfL - 0.30);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.78, 0.07, 0.36), trimMat);
      wing.position.set(0, 0, -0.06);
      activeWingPivot.add(wing);
      carBodyGroup.add(activeWingPivot);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.44, baseY + 0.52, -0.48, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.44, baseY + 0.52, -0.48, bodyMat, trimMat);
    } else if (carId === "jesko") {
      // VALKYR ABSOLUT — Elongated Low-Drag Longtail Megacar with Twin Vertical Stabilizer Fins
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.46, 0.12);
        s.quadraticCurveTo(-2.14, 0.44, -1.22, 0.54);
        s.quadraticCurveTo(-0.56, 0.96, 0.10, 0.98);
        s.quadraticCurveTo(1.24, 0.92, 2.52, 0.48);
        s.lineTo(2.58, 0.24);
        s.lineTo(2.52, 0.08);
        s.lineTo(-2.42, 0.06);
      }, sp.bodyW, 0.12, 0.14, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.12;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.12, 0.54);
        s.quadraticCurveTo(-0.52, 0.94, 0.10, 0.96);
        s.quadraticCurveTo(0.84, 0.90, 1.32, 0.62);
        s.lineTo(-1.12, 0.54);
      }, sp.bodyW * 0.58, 0.08, 0.10, 4);
      const canopy = new THREE.Mesh(glassGeo, cabinMat);
      canopy.position.y = baseY - 0.10;
      carBodyGroup.add(canopy);
      cockpitHideMeshes.push(canopy);

      // Razor front splitter & twin low-drag vertical longtail dorsal fins
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.10, 0.06, 0.72), trimMat);
      splitter.position.set(0, baseY - 0.14, -halfL + 0.10);
      carBodyGroup.add(splitter);

      [-0.56, 0.56].forEach((fx) => {
        const finGeo = createSculptedProfile((s) => {
          s.moveTo(0.95, 0.56);
          s.quadraticCurveTo(1.85, 0.92, 2.48, 0.86);
          s.lineTo(2.52, 0.36);
          s.lineTo(0.95, 0.36);
        }, 0.06, 0.015, 0.015, 2);
        const fin = new THREE.Mesh(finGeo, trimMat);
        fin.position.set(fx, baseY - 0.08, 0);
        carBodyGroup.add(fin);
      });

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.56, halfL - 0.32);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.05, 0.28), bodyMat);
      activeWingPivot.add(flap);
      carBodyGroup.add(activeWingPivot);

      // Signature vertical single windshield wiper + front fender vents + longtail carbon diffuser
      const centerWiper = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.68), trimMat);
      centerWiper.position.set(0, baseY + 0.72, -0.78);
      centerWiper.rotation.x = -0.55;
      carBodyGroup.add(centerWiper);
      [-sp.bodyW * 0.48, sp.bodyW * 0.48].forEach((sx) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.18, 2.25), trimMat);
        blade.position.set(sx, baseY - 0.04, 0.12);
        carBodyGroup.add(blade);
      });
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.84, baseY - 0.04, halfL - 0.04, 6, trimMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.42, baseY + 0.48, -0.54, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.42, baseY + 0.48, -0.54, bodyMat, trimMat);
    } else if (carId === "evhyper") {
      // VOLTARIA R-2000 — 2,000hp Quad-Motor Electric Hyper-Wedge with Glowing Cyan Aero Channels
      const bodyGeo = createSculptedProfile((s) => {
        s.moveTo(-2.42, 0.14);
        s.quadraticCurveTo(-2.06, 0.44, -1.16, 0.54);
        s.quadraticCurveTo(-0.42, 0.96, 0.26, 0.96);
        s.quadraticCurveTo(1.22, 0.90, 2.34, 0.56);
        s.lineTo(2.42, 0.28);
        s.lineTo(2.36, 0.08);
        s.lineTo(-2.38, 0.06);
      }, sp.bodyW, 0.13, 0.15, 4);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = baseY - 0.12;
      body.castShadow = true;
      carBodyGroup.add(body);

      const glassGeo = createSculptedProfile((s) => {
        s.moveTo(-1.08, 0.54);
        s.quadraticCurveTo(-0.40, 0.94, 0.26, 0.94);
        s.quadraticCurveTo(0.94, 0.88, 1.36, 0.62);
        s.lineTo(-1.08, 0.54);
      }, sp.bodyW * 0.62, 0.08, 0.10, 4);
      const canopy = new THREE.Mesh(glassGeo, cabinMat);
      canopy.position.y = baseY - 0.10;
      carBodyGroup.add(canopy);
      cockpitHideMeshes.push(canopy);

      // Glowing cyan aero channels + front DRL blade
      const frontDrl = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.84, 0.06, 0.08), evCyanGlowMat);
      frontDrl.position.set(0, baseY + 0.16, -halfL - 0.06);
      carBodyGroup.add(frontDrl);
      [-sp.bodyW * 0.49, sp.bodyW * 0.49].forEach((sx) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.42), evCyanGlowMat);
        blade.position.set(sx, baseY + 0.04, 0.06);
        carBodyGroup.add(blade);
      });

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.72, halfL - 0.26);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW * 0.94, 0.06, 0.34), trimMat);
      activeWingPivot.add(wing);
      carBodyGroup.add(activeWingPivot);

      // Glowing translucent battery/motor core spine + illuminated rear diffuser strakes
      const coreSpine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.32), evCyanGlowMat);
      coreSpine.position.set(0, baseY + 0.84, 1.36);
      carBodyGroup.add(coreSpine);
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.86, baseY - 0.03, halfL - 0.02, 5, evCyanGlowMat);

      addMirror(carBodyGroup, -1, -sp.bodyW * 0.43, baseY + 0.48, -0.48, bodyMat, trimMat);
      addMirror(carBodyGroup, 1, sp.bodyW * 0.43, baseY + 0.48, -0.48, bodyMat, trimMat);
    } else if (carId === "vision") {
      // NEBULA GT-X — Futuristic Le Mans Vision Prototype with Fighter Canopy & Illuminated Aero Blades
      const hullGeo = createSculptedProfile((s) => {
        s.moveTo(-2.52, 0.12);
        s.quadraticCurveTo(-2.18, 0.42, -1.24, 0.48);
        s.lineTo(1.42, 0.52);
        s.quadraticCurveTo(2.26, 0.48, 2.52, 0.28);
        s.lineTo(2.48, 0.06);
        s.lineTo(-2.48, 0.06);
      }, sp.bodyW, 0.12, 0.16, 4);
      const hull = new THREE.Mesh(hullGeo, bodyMat);
      hull.position.y = baseY - 0.11;
      hull.castShadow = true;
      carBodyGroup.add(hull);

      const canopyGeo = createSculptedProfile((s) => {
        s.moveTo(-1.18, 0.44);
        s.quadraticCurveTo(-0.50, 0.94, 0.18, 0.94);
        s.quadraticCurveTo(0.96, 0.88, 1.54, 0.48);
        s.lineTo(-1.18, 0.44);
      }, 1.06, 0.09, 0.12, 4);
      const canopy = new THREE.Mesh(canopyGeo, cabinMat);
      canopy.position.y = baseY - 0.09;
      carBodyGroup.add(canopy);
      cockpitHideMeshes.push(canopy);

      // Luminous central spine fin + illuminated side blades
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 1.85), trimMat);
      spine.position.set(0, baseY + 0.62, 1.48);
      carBodyGroup.add(spine);
      const spineGlow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 1.82), evCyanGlowMat);
      spineGlow.position.set(0, baseY + 0.84, 1.48);
      carBodyGroup.add(spineGlow);

      [-sp.bodyW * 0.48, sp.bodyW * 0.48].forEach((sx) => {
        const aeroBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 3.25), evCyanGlowMat);
        aeroBlade.position.set(sx, baseY + 0.06, 0.10);
        carBodyGroup.add(aeroBlade);
      });
      addDiffuserFins(carBodyGroup, sp.bodyW * 0.88, baseY - 0.03, halfL - 0.04, 6, trimMat);

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 0.82, halfL - 0.24);
      const mainWing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.08, 0.06, 0.36), bodyMat);
      activeWingPivot.add(mainWing);
      carBodyGroup.add(activeWingPivot);
    } else if (carId === "jetcar") {
      // MACH-ZERO THRUST — 630 km/h Turbine Land-Speed Record Jet Car with Twin Intakes & Afterburner
      const fuseGeo = createSculptedProfile((s) => {
        s.moveTo(-3.18, 0.16);
        s.quadraticCurveTo(-2.25, 0.42, -1.10, 0.56);
        s.quadraticCurveTo(-0.20, 0.88, 0.55, 0.92);
        s.lineTo(2.75, 0.82);
        s.lineTo(3.02, 0.58);
        s.lineTo(2.96, 0.14);
        s.lineTo(-3.12, 0.08);
      }, 1.18, 0.12, 0.16, 4);
      const fuse = new THREE.Mesh(fuseGeo, bodyMat);
      fuse.position.y = baseY - 0.12;
      fuse.castShadow = true;
      carBodyGroup.add(fuse);

      // Fighter-jet bubble cockpit canopy
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), cabinMat);
      canopy.scale.set(0.86, 0.62, 2.35);
      canopy.position.set(0, baseY + 0.56, -0.25);
      carBodyGroup.add(canopy);
      cockpitHideMeshes.push(canopy);

      // Twin side turbofan intake pods + streamlined wheel fairings
      [-0.86, 0.86].forEach((sx) => {
        const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.2, 14), trimMat);
        intake.rotation.x = Math.PI / 2;
        intake.position.set(sx, baseY + 0.26, 0.62);
        carBodyGroup.add(intake);

        const lip = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 16), chromeMat);
        lip.position.set(sx, baseY + 0.26, -0.98);
        carBodyGroup.add(lip);
        for (let b = 0; b < 6; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.02), gunmetalMat);
          blade.position.set(sx, baseY + 0.26, -0.92);
          blade.rotation.z = (b / 6) * Math.PI;
          carBodyGroup.add(blade);
        }
        const fCanard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.48), bodyMat);
        fCanard.position.set(Math.sign(sx) * 0.72, baseY + 0.12, -2.35);
        carBodyGroup.add(fCanard);
      });

      // Swept vertical supersonic tail stabilizer fin + rear horizontal delta plane
      const tailFinGeo = createSculptedProfile((s) => {
        s.moveTo(1.25, 0.68);
        s.lineTo(2.58, 1.88);
        s.lineTo(2.98, 1.88);
        s.lineTo(2.92, 0.58);
      }, 0.10, 0.02, 0.02, 2);
      const tailFin = new THREE.Mesh(tailFinGeo, bodyMat);
      tailFin.position.y = baseY - 0.06;
      tailFin.castShadow = true;
      carBodyGroup.add(tailFin);

      const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW + 0.22, 0.07, 0.64), trimMat);
      deltaWing.position.set(0, baseY + 0.32, 2.25);
      carBodyGroup.add(deltaWing);

      // Giant central jet afterburner nozzle + glowing inner core
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.62, 18), chromeMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, baseY + 0.36, halfL - 0.12);
      carBodyGroup.add(nozzle);

      const coreGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.14, 16), evCyanGlowMat);
      coreGlow.rotation.x = Math.PI / 2;
      coreGlow.position.set(0, baseY + 0.36, halfL + 0.12);
      carBodyGroup.add(coreGlow);

      // Giant central afterburner flame cone (linked into flames array!)
      const jetFlame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 3.2, 14), flameMat);
      jetFlame.rotation.x = Math.PI / 2;
      jetFlame.position.set(0, baseY + 0.36, halfL + 1.75);
      jetFlame.visible = false;
      carBodyGroup.add(jetFlame);
      flames.push(jetFlame);

      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 1.56, 2.74);
      const topFlap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.28), trimMat);
      activeWingPivot.add(topFlap);
      carBodyGroup.add(activeWingPivot);
    } else if (carId === "bushplane") {
      // HORIZON SKYCUB — STOL High-Wing Bush Plane with Spinning Propeller & Tricycle Gear
      const fuseGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.08, 0.42);
        s.quadraticCurveTo(-halfL + 0.14, 1.06, -1.75, 1.18);
        s.quadraticCurveTo(-1.25, 1.88, -0.55, 1.98);
        s.lineTo(0.85, 1.88);
        s.quadraticCurveTo(2.05, 1.38, halfL - 0.15, 1.12);
        s.lineTo(halfL - 0.12, 0.72);
        s.quadraticCurveTo(1.75, 0.56, 0.65, 0.34);
        s.lineTo(-halfL + 0.12, 0.36);
      }, 1.38, 0.12, 0.14, 4);
      const fuse = new THREE.Mesh(fuseGeo, bodyMat);
      fuse.position.y = baseY - 0.06;
      fuse.castShadow = true;
      carBodyGroup.add(fuse);

      // Engine cowling nose & dark intake grille
      const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.65, 16), trimMat);
      cowl.rotation.x = Math.PI / 2;
      cowl.position.set(0, baseY + 0.68, -halfL + 0.25);
      carBodyGroup.add(cowl);

      // Spinning 2-blade nose propeller + chrome spinner cone
      propellerPivot = new THREE.Group();
      propellerPivot.position.set(0, baseY + 0.68, -halfL - 0.14);
      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.44, 14), chromeMat);
      spinner.rotation.x = -Math.PI / 2;
      spinner.position.z = -0.14;
      propellerPivot.add(spinner);

      const propBladeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.45 });
      const propTipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const bladeMain = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.045), propBladeMat);
      propellerPivot.add(bladeMain);
      [-0.90, 0.90].forEach((tx) => {
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.165, 0.052), propTipMat);
        tip.position.x = tx;
        propellerPivot.add(tip);
      });
      carBodyGroup.add(propellerPivot);

      // Panoramic cabin windshield & side windows
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.64, 0.14), cabinMat);
      ws.position.set(0, baseY + 1.46, -1.28);
      ws.rotation.x = 0.58;
      carBodyGroup.add(ws);
      cockpitHideMeshes.push(ws);

      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.52, 1.56), cabinMat);
      sideWin.position.set(0, baseY + 1.42, -0.18);
      carBodyGroup.add(sideWin);
      cockpitHideMeshes.push(sideWin);

      // High-mounted 11.4m STOL main wing + wingtips + nav beacons + V-struts
      const mainWing = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.17, 1.62), bodyMat);
      mainWing.position.set(0, baseY + 1.96, -0.35);
      mainWing.castShadow = true;
      carBodyGroup.add(mainWing);

      const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.18, 0.24), secondaryWhiteMat);
      wingStripe.position.set(0, baseY + 1.96, -0.92);
      carBodyGroup.add(wingStripe);

      // Hinged inboard flaps (animated via J key)
      const bushFlapPivot = new THREE.Group();
      bushFlapPivot.position.set(0, baseY + 1.92, 0.44);
      const flapBar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 0.34), trimMat);
      flapBar.position.set(0, 0, 0.16);
      bushFlapPivot.add(flapBar);
      carBodyGroup.add(bushFlapPivot);

      // Hinged outboard ailerons (animated with roll input)
      const bushAileronL = new THREE.Group();
      bushAileronL.position.set(-4.1, baseY + 1.92, 0.44);
      const ailMeshL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.30), secondaryWhiteMat);
      ailMeshL.position.set(0, 0, 0.15);
      bushAileronL.add(ailMeshL);
      carBodyGroup.add(bushAileronL);

      const bushAileronR = new THREE.Group();
      bushAileronR.position.set(4.1, baseY + 1.92, 0.44);
      const ailMeshR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.30), secondaryWhiteMat);
      ailMeshR.position.set(0, 0, 0.15);
      bushAileronR.add(ailMeshR);
      carBodyGroup.add(bushAileronR);

      const bushGearStruts = new THREE.Group();
      carBodyGroup.add(bushGearStruts);

      const navRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      [-1, 1].forEach((side) => {
        const wTip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.20, 1.42), trimMat);
        wTip.position.set(side * 5.82, baseY + 1.98, -0.32);
        wTip.rotation.z = side * 0.18;
        carBodyGroup.add(wTip);

        const nav = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), side < 0 ? navRedMat : navGreenMat);
        nav.position.set(side * 6.02, baseY + 2.02, -0.62);
        carBodyGroup.add(nav);

        // Diagonal wing lift struts
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.72, 8), trimMat);
        strut.position.set(side * 1.85, baseY + 1.18, -0.45);
        strut.rotation.z = side * -0.96;
        carBodyGroup.add(strut);

        // Main landing gear legs (in gearStruts group for Z retraction)
        const gearLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.24), trimMat);
        gearLeg.position.set(side * 0.86, baseY + 0.18, sp.wheelZ * 0.42);
        gearLeg.rotation.z = side * 0.42;
        bushGearStruts.add(gearLeg);
      });

      // Nose gear fork strut
      const noseLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 8), chromeMat);
      noseLeg.position.set(0, baseY + 0.16, -sp.wheelZ);
      bushGearStruts.add(noseLeg);

      // Empennage: horizontal tailplane + hinged elevator + vertical fin & hinged rudder
      const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.11, 0.64), bodyMat);
      hStab.position.set(0, baseY + 1.06, halfL - 0.56);
      hStab.castShadow = true;
      carBodyGroup.add(hStab);

      const bushElevatorPivot = new THREE.Group();
      bushElevatorPivot.position.set(0, baseY + 1.06, halfL - 0.24);
      const elevMesh = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.09, 0.36), secondaryWhiteMat);
      elevMesh.position.set(0, 0, 0.18);
      bushElevatorPivot.add(elevMesh);
      carBodyGroup.add(bushElevatorPivot);

      const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.52, 0.90), bodyMat);
      vFin.position.set(0, baseY + 1.72, halfL - 0.56);
      vFin.rotation.x = 0.22;
      vFin.castShadow = true;
      carBodyGroup.add(vFin);

      const bushRudderPivot = new THREE.Group();
      bushRudderPivot.position.set(0, baseY + 1.72, halfL - 0.16);
      const rudderStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.40, 0.40), secondaryWhiteMat);
      rudderStripe.position.set(0, 0, 0.18);
      rudderStripe.rotation.x = 0.22;
      bushRudderPivot.add(rudderStripe);
      carBodyGroup.add(bushRudderPivot);

      aircraftParts = {
        aileronL: bushAileronL,
        aileronR: bushAileronR,
        flapPivot: bushFlapPivot,
        elevatorPivot: bushElevatorPivot,
        rudderPivots: [bushRudderPivot],
        gearStruts: bushGearStruts,
        wingtipPoints: [
          { x: -5.95, y: baseY + 2.0, z: -0.25 },
          { x: 5.95, y: baseY + 2.0, z: -0.25 },
        ],
      };
    } else if (carId === "fighterjet") {
      // APEX F-22 RAPTOR — Supersonic Stealth Twin-Engine Fighter Jet with Swept Delta Wings & Afterburners
      const fuseGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.55, 0.42);
        s.quadraticCurveTo(-3.2, 0.88, -1.6, 1.04);
        s.quadraticCurveTo(0.2, 1.24, 2.2, 1.12);
        s.lineTo(halfL - 0.55, 0.92);
        s.lineTo(halfL - 0.45, 0.32);
        s.lineTo(-3.4, 0.28);
        s.lineTo(-halfL + 0.55, 0.42);
      }, 2.18, 0.12, 0.14, 4);
      const fuse = new THREE.Mesh(fuseGeo, bodyMat);
      fuse.position.y = baseY - 0.02;
      fuse.castShadow = true;
      carBodyGroup.add(fuse);

      // Sharp stealth radome nose cone
      const radome = new THREE.Mesh(new THREE.ConeGeometry(0.56, 2.25, 16), trimMat);
      radome.rotation.x = -Math.PI / 2;
      radome.position.set(0, baseY + 0.52, -halfL + 0.42);
      radome.castShadow = true;
      carBodyGroup.add(radome);

      // Sleek gold-tinted bubble fighter canopy
      const canopyMat = new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        emissive: 0x1e293b,
        emissiveIntensity: 0.28,
        metalness: 0.92,
        roughness: 0.06,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.82,
      });
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 12), canopyMat);
      canopy.scale.set(0.86, 0.72, 2.65);
      canopy.position.set(0, baseY + 1.16, -1.68);
      carBodyGroup.add(canopy);
      cockpitHideMeshes.push(canopy);

      // Swept stealth delta main wings (11.8m wingspan)
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.95, -1.55);
      wingShape.lineTo(5.92, 1.45);
      wingShape.lineTo(5.92, 2.38);
      wingShape.lineTo(1.12, 2.95);
      wingShape.closePath();

      const wingGeoR = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      wingGeoR.rotateX(Math.PI / 2);

      const rightWing = new THREE.Mesh(wingGeoR, bodyMat);
      rightWing.position.set(0, baseY + 0.74, 0.0);
      rightWing.castShadow = true;
      carBodyGroup.add(rightWing);

      const leftWing = rightWing.clone();
      leftWing.scale.x = -1;
      carBodyGroup.add(leftWing);

      // Hinged inboard stealth flaps & outboard flaperons/ailerons
      const jetFlapPivot = new THREE.Group();
      jetFlapPivot.position.set(0, baseY + 0.66, 2.74);
      [-2.15, 2.15].forEach((fx) => {
        const fMesh = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.09, 0.42), trimMat);
        fMesh.position.set(fx, 0, 0.20);
        jetFlapPivot.add(fMesh);
      });
      carBodyGroup.add(jetFlapPivot);

      const jetAileronL = new THREE.Group();
      jetAileronL.position.set(-4.35, baseY + 0.66, 2.52);
      const jAilL = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 0.36), trimMat);
      jAilL.position.set(0, 0, 0.18);
      jetAileronL.add(jAilL);
      carBodyGroup.add(jetAileronL);

      const jetAileronR = new THREE.Group();
      jetAileronR.position.set(4.35, baseY + 0.66, 2.52);
      const jAilR = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 0.36), trimMat);
      jAilR.position.set(0, 0, 0.18);
      jetAileronR.add(jAilR);
      carBodyGroup.add(jetAileronR);

      // All-moving swept rear horizontal stabilators (pivoted around hinge line!)
      const jetElevatorPivot = new THREE.Group();
      jetElevatorPivot.position.set(0, baseY + 0.68, 3.85);
      const stabShape = new THREE.Shape();
      stabShape.moveTo(0.85, -0.90);
      stabShape.lineTo(3.35, 0.50);
      stabShape.lineTo(3.35, 1.10);
      stabShape.lineTo(0.95, 0.97);
      stabShape.closePath();
      const stabGeoR = new THREE.ExtrudeGeometry(stabShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.03,
        bevelSegments: 1,
      });
      stabGeoR.rotateX(Math.PI / 2);
      const rightStab = new THREE.Mesh(stabGeoR, bodyMat);
      rightStab.castShadow = true;
      jetElevatorPivot.add(rightStab);
      const leftStab = rightStab.clone();
      leftStab.scale.x = -1;
      jetElevatorPivot.add(leftStab);
      carBodyGroup.add(jetElevatorPivot);

      const jetGearStruts = new THREE.Group();
      carBodyGroup.add(jetGearStruts);
      const jetRudderPivots = [];

      // Twin canted stealth V-tails, side caret air intakes, wingtip nav beacons & twin afterburners
      const navRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const abGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      [-1, 1].forEach((side) => {
        const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 1.50), bodyMat);
        vTail.position.set(side * 1.28, baseY + 1.56, 3.45);
        vTail.rotation.z = side * -0.44;
        vTail.rotation.x = 0.32;
        vTail.castShadow = true;
        carBodyGroup.add(vTail);

        const rPivot = new THREE.Group();
        rPivot.position.set(side * 1.38, baseY + 1.52, 4.24);
        rPivot.rotation.z = side * -0.44;
        rPivot.rotation.x = 0.32;
        const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.62, 0.48), trimMat);
        rMesh.position.set(0, 0, 0.22);
        rPivot.add(rMesh);
        carBodyGroup.add(rPivot);
        jetRudderPivots.push(rPivot);

        // Angled stealth side air intake
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 2.35), trimMat);
        intake.position.set(side * 1.18, baseY + 0.62, -0.78);
        intake.rotation.y = side * -0.14;
        carBodyGroup.add(intake);

        // Wingtip navigation lights
        const nav = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), side < 0 ? navRedMat : navGreenMat);
        nav.position.set(side * 5.95, baseY + 0.68, 1.82);
        carBodyGroup.add(nav);

        // Rectangular thrust-vectoring afterburner nozzle + glowing core + oversized flame cone
        const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.92), trimMat);
        nozzle.position.set(side * 0.60, baseY + 0.58, halfL - 0.25);
        carBodyGroup.add(nozzle);

        const core = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.16), abGlowMat);
        core.position.set(side * 0.60, baseY + 0.58, halfL + 0.18);
        carBodyGroup.add(core);

        const abFlame = new THREE.Mesh(new THREE.ConeGeometry(0.30, 3.9, 14), flameMat);
        abFlame.rotation.x = Math.PI / 2;
        abFlame.position.set(side * 0.60, baseY + 0.58, halfL + 2.15);
        abFlame.visible = false;
        carBodyGroup.add(abFlame);
        flames.push(abFlame);

        // Main gear struts (retractable via Z)
        const mLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 8), chromeMat);
        mLeg.position.set(side * sp.wheelX, baseY + 0.16, sp.wheelZ * 0.42);
        jetGearStruts.add(mLeg);
      });

      const nLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 8), chromeMat);
      nLeg.position.set(0, baseY + 0.16, -sp.wheelZ);
      jetGearStruts.add(nLeg);

      // Active dorsal airbrake flap
      activeWingPivot = new THREE.Group();
      activeWingPivot.position.set(0, baseY + 1.18, 1.65);
      const dorsalBrake = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.95), trimMat);
      activeWingPivot.add(dorsalBrake);
      carBodyGroup.add(activeWingPivot);

      aircraftParts = {
        aileronL: jetAileronL,
        aileronR: jetAileronR,
        flapPivot: jetFlapPivot,
        elevatorPivot: jetElevatorPivot,
        rudderPivots: jetRudderPivots,
        gearStruts: jetGearStruts,
        wingtipPoints: [
          { x: -5.95, y: baseY + 0.68, z: 2.1 },
          { x: 5.95, y: baseY + 0.68, z: 2.1 },
        ],
      };
    } else {
      // MAMMOTH 6X4 — Sculpted Aerodynamic Long-Nose Semi Tractor + Curved Wind Fairing & Chrome Tanks
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, sp.bodyLen), trimMat);
      frame.position.set(0, baseY + 0.16, 0);
      carBodyGroup.add(frame);

      const cabGeo = createSculptedProfile((s) => {
        s.moveTo(-halfL + 0.15, 0.32);
        s.quadraticCurveTo(-halfL + 0.18, 1.48, -1.42, 1.56);
        s.quadraticCurveTo(-1.18, 2.52, -0.78, 2.66);
        s.quadraticCurveTo(0.05, 3.22, 0.92, 3.12);
        s.lineTo(0.98, 0.36);
        s.lineTo(-halfL + 0.18, 0.32);
      }, 2.34, 0.14, 0.18, 4);
      const cab = new THREE.Mesh(cabGeo, bodyMat);
      cab.position.y = baseY - 0.1;
      cab.castShadow = true;
      carBodyGroup.add(cab);

      const ws = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.72, 0.16), cabinMat);
      ws.position.set(0, baseY + 2.02, -1.24);
      ws.rotation.x = 0.22;
      carBodyGroup.add(ws);
      cockpitHideMeshes.push(ws);

      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 0.12), trimMat);
      grille.position.set(0, baseY + 0.88, -halfL + 0.14);
      carBodyGroup.add(grille);
      for (let sb = -6; sb <= 6; sb++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.94, 0.15), chromeMat);
        bar.position.set(sb * 0.12, baseY + 0.88, -halfL + 0.13);
        carBodyGroup.add(bar);
      }
      // 5 amber roof clearance markers + twin chrome air cleaners + rear mudflaps
      [-0.64, -0.32, 0, 0.32, 0.64].forEach((mx) => {
        const mk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.09), amberGlowMat);
        mk.position.set(mx, baseY + 2.94, -0.82);
        carBodyGroup.add(mk);
      });
      [-1.18, 1.18].forEach((sx) => {
        const cleaner = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.76, 12), chromeMat);
        cleaner.position.set(sx, baseY + 1.38, -1.35);
        carBodyGroup.add(cleaner);
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.04), trimMat);
        flap.position.set(Math.sign(sx) * 1.18, baseY + 0.06, halfL + 0.05);
        carBodyGroup.add(flap);
      });

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(sp.bodyW, 0.40, 0.28), chromeMat);
      bumper.position.set(0, baseY + 0.18, -halfL - 0.04);
      carBodyGroup.add(bumper);

      // Cylindrical chrome fuel tanks & twin exhaust stacks
      [-1.12, 1.12].forEach((sx) => {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.85, 14), chromeMat);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(sx, baseY + 0.22, 0.15);
        carBodyGroup.add(tank);

        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 3.0, 10), chromeMat);
        stack.position.set(sx, baseY + 1.98, 0.96);
        carBodyGroup.add(stack);
      });

      const hitch = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16), trimMat);
      hitch.position.set(0, baseY + 0.46, 2.0);
      carBodyGroup.add(hitch);
    }

    // Headlights, Soft Volumetric Beams, Taillights & Nitro Exhaust Flames
    const lightY =
      carId === "monster"
        ? baseY + 0.92
        : carId === "pickup" || carId === "cybertruck"
        ? baseY + 0.64
        : carId === "truck"
        ? baseY + 0.62
        : carId === "suv"
        ? baseY + 0.5
        : carId === "formula" || carId === "lmp" || carId === "hyper" || carId === "chiron" || carId === "jesko" || carId === "evhyper" || carId === "vision" || carId === "jetcar"
        ? baseY + 0.18
        : baseY + 0.28;
    const beamGeo = new THREE.ConeGeometry(0.92, 8.2, 18, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const lightSpan =
      carId === "formula" || carId === "jetcar" || sp.isAircraft
        ? 0.42
        : carId === "buggy"
        ? 0.52
        : carId === "monster"
        ? sp.bodyW * 0.27
        : sp.bodyW * 0.33;

    const frontPad =
      carId === "truck"
        ? 0.14
        : carId === "formula" || carId === "cybertruck"
        ? 0.04
        : carId === "buggy"
        ? 0.0
        : 0.12;
    const rearPad =
      carId === "truck" || carId === "cybertruck"
        ? 0.03
        : carId === "formula"
        ? 0.04
        : carId === "buggy"
        ? 0.0
        : 0.12;

    const lightKit =
      sp.isAircraft
        ? "aircraft"
        : carId === "classic" || carId === "muscle" || carId === "buggy"
        ? "round_classic"
        : carId === "drift"
        ? "quad_ring"
        : carId === "ev" || carId === "evhyper" || carId === "cybertruck" || carId === "chiron"
        ? "full_lightbar"
        : carId === "lmp" || carId === "vision" || carId === "formula" || carId === "jetcar"
        ? "endurance"
        : carId === "rally" || carId === "pickup" || carId === "suv" || carId === "monster"
        ? "rally_quad"
        : carId === "police" || carId === "truck"
        ? "interceptor"
        : "slit_angry";

    [-lightSpan, lightSpan].forEach((lx) => {
      const side = Math.sign(lx) || 1;
      if (lightKit === "round_classic") {
        // Chrome-bezel twin round vintage headlamps + recessed round tail lenses
        const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 8, 16), chromeMat);
        bezel.position.set(lx, lightY + 0.02, -halfL - frontPad);
        carBodyGroup.add(bezel);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 14), headlightMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(lx, lightY + 0.02, -halfL - frontPad + 0.01);
        carBodyGroup.add(lens);
        const tailLens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), brakeLightMat);
        tailLens.rotation.x = Math.PI / 2;
        tailLens.position.set(lx, lightY + 0.06, halfL + rearPad);
        carBodyGroup.add(tailLens);
      } else if (lightKit === "slit_angry") {
        // Sharp angled bi-LED projector slits + aggressive DRL brow & sculpted rear LED blades
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.085, 0.09), headlightMat);
        hl.position.set(lx, lightY + 0.02, -halfL - frontPad);
        hl.rotation.z = side * 0.16;
        carBodyGroup.add(hl);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.08), evCyanGlowMat);
        brow.position.set(lx, lightY + 0.08, -halfL - frontPad - 0.01);
        brow.rotation.z = side * 0.18;
        carBodyGroup.add(brow);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.085, 0.09), brakeLightMat);
        tl.position.set(lx, lightY + 0.07, halfL + rearPad);
        tl.rotation.z = side * -0.10;
        carBodyGroup.add(tl);
      } else if (lightKit === "quad_ring") {
        // Aggressive dual-projector headlights + iconic JDM twin-ring taillights
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), headlightMat);
        hl.position.set(lx, lightY + 0.02, -halfL - frontPad);
        hl.rotation.z = side * 0.10;
        carBodyGroup.add(hl);
        [-0.12, 0.12].forEach((off) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 8, 16), brakeLightMat);
          ring.position.set(lx + off, lightY + 0.08, halfL + rearPad + 0.01);
          carBodyGroup.add(ring);
        });
      } else if (lightKit === "endurance") {
        // Vertical twin-stack Le Mans endurance LEDs
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.09), headlightMat);
        hl.position.set(lx, lightY + 0.04, -halfL - frontPad);
        carBodyGroup.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.09), brakeLightMat);
        tl.position.set(lx, lightY + 0.06, halfL + rearPad);
        carBodyGroup.add(tl);
      } else if (lightKit === "rally_quad") {
        // Rugged armored headlamp housing + amber turn corner + vertical tail block
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.09), headlightMat);
        hl.position.set(lx, lightY + 0.02, -halfL - frontPad);
        carBodyGroup.add(hl);
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.09), amberGlowMat);
        corner.position.set(lx + side * 0.28, lightY + 0.02, -halfL - frontPad + 0.02);
        carBodyGroup.add(corner);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.09), brakeLightMat);
        tl.position.set(lx, lightY + 0.10, halfL + rearPad);
        carBodyGroup.add(tl);
      } else if (lightKit === "interceptor") {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), headlightMat);
        hl.position.set(lx, lightY + 0.02, -halfL - frontPad);
        carBodyGroup.add(hl);
        const amb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), amberGlowMat);
        amb.position.set(lx + side * 0.29, lightY + 0.02, -halfL - frontPad + 0.01);
        carBodyGroup.add(amb);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.08), brakeLightMat);
        tl.position.set(lx, baseY + 0.18, halfL + rearPad);
        carBodyGroup.add(tl);
      } else if (!sp.isAircraft) {
        // Full lightbar vehicles (skip generic bumper boxes on aircraft)
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.08), headlightMat);
        hl.position.set(lx, lightY, -halfL - frontPad);
        carBodyGroup.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.10, 0.08), brakeLightMat);
        tl.position.set(lx, lightY + 0.04, halfL + rearPad);
        carBodyGroup.add(tl);
      }

      const cone = new THREE.Mesh(beamGeo, softBeamMat);
      cone.position.set(lx, lightY - 0.14, -halfL - frontPad - 4.1);
      cone.rotation.x = -0.04;
      carBodyGroup.add(cone);
      volumetricBeams.push(cone);
    });

    // Recessed sculpted fender arch trim on closed-fender ground vehicles
    if (!sp.isAircraft && carId !== "formula" && carId !== "buggy" && carId !== "jetcar" && carId !== "monster" && carId !== "truck") {
      const extraF = carId === "gt3" || carId === "drift" || carId === "rally" || carId === "suv" || carId === "pickup" ? 0.08 : 0.03;
      addWheelArches(carBodyGroup, sp, baseY, trimMat, extraF);
    }

    const headSpot = new THREE.SpotLight(0xfff8e7, 3.2, 125, Math.PI / 4.5, 0.52, 1.15);
    headSpot.position.set(0, lightY + 0.28, -halfL - frontPad + 0.1);
    const headTarget = new THREE.Object3D();
    headTarget.position.set(0, 0.0, -34);
    carBodyGroup.add(headSpot);
    carBodyGroup.add(headTarget);
    headSpot.target = headTarget;

    const rearGlowLight = new THREE.PointLight(0xff2222, 0.7, 10, 2);
    rearGlowLight.position.set(0, 0.24, halfL + rearPad + 1.0);
    carBodyGroup.add(rearGlowLight);

    const flameOffsets =
      sp.isAircraft
        ? []
        : carId === "formula"
        ? [0]
        : carId === "hyper"
        ? [-0.24, 0, 0.24]
        : carId === "chiron"
        ? [-0.34, -0.12, 0.12, 0.34]
        : [-0.50, 0.50];
    flameOffsets.forEach((fx) => {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 10), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(fx, carId === "monster" ? baseY + 0.44 : baseY - 0.01, carId === "monster" ? halfL - 0.36 : halfL + rearPad + 0.01);
      carBodyGroup.add(tip);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.25, 10), flameMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(fx, carId === "monster" ? baseY + 0.44 : baseY - 0.01, carId === "monster" ? halfL + 0.27 : halfL + rearPad + 0.64);
      cone.visible = false;
      carBodyGroup.add(cone);
      flames.push(cone);
    });

    // Rounded Sculpted Wheels + 5-Spoke Alloys + Stationary Calipers (or Tricycle Landing Gear)
    const wheelList = sp.isTricycle
      ? [
          { x: 0, y: sp.wheelRadius, z: -sp.wheelZ, front: true, side: 1 },
          { x: -sp.wheelX, y: sp.wheelRadius, z: sp.wheelZ * 0.42, front: false, side: -1 },
          { x: sp.wheelX, y: sp.wheelRadius, z: sp.wheelZ * 0.42, front: false, side: 1 },
        ]
      : sp.isSixWheel
      ? [
          { x: -sp.wheelX, y: sp.wheelRadius, z: -2.25, front: true, side: -1 },
          { x: sp.wheelX, y: sp.wheelRadius, z: -2.25, front: true, side: 1 },
          { x: -sp.wheelX, y: sp.wheelRadius, z: 1.35, front: false, side: -1 },
          { x: sp.wheelX, y: sp.wheelRadius, z: 1.35, front: false, side: 1 },
          { x: -sp.wheelX, y: sp.wheelRadius, z: 2.65, front: false, side: -1 },
          { x: sp.wheelX, y: sp.wheelRadius, z: 2.65, front: false, side: 1 },
        ]
      : [
          { x: -sp.wheelX, y: sp.wheelRadius, z: -sp.wheelZ, front: true, side: -1 },
          { x: sp.wheelX, y: sp.wheelRadius, z: -sp.wheelZ, front: true, side: 1 },
          { x: -sp.wheelX, y: sp.wheelRadius, z: sp.wheelZ, front: false, side: -1 },
          { x: sp.wheelX, y: sp.wheelRadius, z: sp.wheelZ, front: false, side: 1 },
        ];

    const wheelStyleMap = {
      gt: "y_spoke", gt3: "y_spoke", supercar: "y_spoke", chiron: "y_spoke", jesko: "y_spoke",
      formula: "centerlock", lmp: "centerlock", hyper: "centerlock", vision: "centerlock",
      ev: "aero_disc", evhyper: "aero_disc", cybertruck: "aero_disc", jetcar: "aero_disc",
      drift: "deep_dish", jdm: "deep_dish", muscle: "deep_dish",
      classic: "wire_classic",
      suv: "beadlock", pickup: "beadlock", buggy: "beadlock", monster: "beadlock",
      rally: "rally_multi", police: "rally_multi",
      truck: "heavy_dish", bushplane: "heavy_dish", fighterjet: "heavy_dish",
    };
    const wheelStyle = wheelStyleMap[carId] || "y_spoke";
    const wheelSpokeMat =
      carId === "drift" || carId === "rally"
        ? goldMat
        : carId === "jdm" || carId === "gt3"
        ? bronzeMat
        : carId === "police" || carId === "cybertruck" || carId === "suv" || carId === "pickup"
        ? gunmetalMat
        : carId === "ev" || carId === "evhyper"
        ? chromeMat
        : chromeMat;

    wheelList.forEach((wp) => {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, wp.y, wp.z);
      const spinGrp = addSculptedWheel(
        pivot,
        sp.wheelRadius,
        sp.wheelWidth,
        wp.side,
        tireMat,
        chromeMat,
        trimMat,
        caliperMat,
        wheelStyle,
        wheelSpokeMat,
        sp.isAircraft ? null : compoundStripeMat
      );
      carGroup.add(pivot);

      wheelPivots.push(pivot);
      wheelMeshes.push(spinGrp);
      if (spinGrp.userData.debrisGroup) wheelDebrisGroups.push(spinGrp.userData.debrisGroup);
      wheelIsRear.push(!wp.front);
      if (wp.front) frontWheelPivots.push(pivot);
    });

    // =========================================================================
    // 1ST-PERSON COCKPIT INTERIOR (DASHBOARD, ANIMATED STEERING WHEEL & RPM BAR)
    // =========================================================================
    const cockpitEyeMap = {
      formula:  { x: 0.0,   y: baseY + 0.58, z: 0.04,  closed: false, dashW: 0.72 },
      lmp:      { x: 0.0,   y: baseY + 0.66, z: -0.05, closed: true,  dashW: 0.96 },
      supercar: { x: -0.34, y: baseY + 0.68, z: 0.02,  closed: true,  dashW: 1.48 },
      gt:       { x: -0.34, y: baseY + 0.74, z: 0.05,  closed: true,  dashW: 1.52 },
      gt3:      { x: -0.34, y: baseY + 0.74, z: 0.05,  closed: true,  dashW: 1.54 },
      drift:    { x: -0.34, y: baseY + 0.74, z: 0.05,  closed: true,  dashW: 1.50 },
      ev:       { x: -0.34, y: baseY + 0.76, z: 0.04,  closed: true,  dashW: 1.54 },
      muscle:   { x: -0.35, y: baseY + 0.82, z: 0.16,  closed: true,  dashW: 1.56 },
      police:   { x: -0.35, y: baseY + 0.80, z: 0.08,  closed: true,  dashW: 1.54 },
      rally:    { x: -0.32, y: baseY + 0.88, z: 0.06,  closed: true,  dashW: 1.44 },
      buggy:    { x: -0.32, y: baseY + 0.82, z: 0.15,  closed: false, dashW: 1.24 },
      suv:        { x: -0.38, y: baseY + 1.14, z: 0.04,  closed: true,  dashW: 1.64 },
      truck:      { x: -0.48, y: baseY + 2.02, z: -0.52, closed: true,  dashW: 1.92 },
      hyper:      { x: -0.32, y: baseY + 0.66, z: 0.02,  closed: true,  dashW: 1.44 },
      jdm:        { x: 0.34,  y: baseY + 0.78, z: 0.06,  closed: true,  dashW: 1.50 },
      classic:    { x: -0.34, y: baseY + 0.76, z: 0.22,  closed: true,  dashW: 1.46 },
      cybertruck: { x: -0.42, y: baseY + 1.08, z: -0.18, closed: true,  dashW: 1.78 },
      pickup:     { x: -0.40, y: baseY + 1.24, z: -0.06, closed: true,  dashW: 1.68 },
      monster:    { x: -0.42, y: baseY + 1.64, z: -0.04, closed: true,  dashW: 1.66 },
      chiron:     { x: -0.34, y: baseY + 0.70, z: 0.04,  closed: true,  dashW: 1.48 },
      jesko:      { x: -0.32, y: baseY + 0.66, z: -0.04, closed: true,  dashW: 1.42 },
      evhyper:    { x: -0.32, y: baseY + 0.66, z: 0.02,  closed: true,  dashW: 1.46 },
      vision:     { x: 0.0,   y: baseY + 0.64, z: -0.04, closed: true,  dashW: 1.02 },
      jetcar:     { x: 0.0,   y: baseY + 0.68, z: -0.20, closed: true,  dashW: 0.86 },
      bushplane:  { x: 0.0,   y: baseY + 1.36, z: -0.42, closed: true,  dashW: 1.24 },
      fighterjet: { x: 0.0,   y: baseY + 1.18, z: -1.72, closed: true,  dashW: 0.96 },
    };
    const ck = cockpitEyeMap[carId] || { x: -0.34, y: baseY + 0.74, z: 0.05, closed: true, dashW: 1.50 };
    const cockpitEye = { x: ck.x, y: ck.y, z: ck.z };

    const cockpitGroup = new THREE.Group();
    cockpitGroup.visible = false;

    const dashMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.12 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.25 });
    const markerMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.65 });
    const gaugeBgMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
    const rpmBarMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    // Dashboard cowl + instrument hood
    const dash = new THREE.Mesh(new THREE.BoxGeometry(ck.dashW, 0.24, 0.56), dashMat);
    dash.position.set(0, ck.y - 0.34, ck.z - 0.68);
    cockpitGroup.add(dash);

    const binnacle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.22), dashMat);
    binnacle.position.set(ck.x, ck.y - 0.19, ck.z - 0.60);
    cockpitGroup.add(binnacle);

    // Digital RPM shift-light bar inside gauge cluster
    const gaugeBack = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.036), gaugeBgMat);
    gaugeBack.position.set(ck.x, ck.y - 0.18, ck.z - 0.485);
    cockpitGroup.add(gaugeBack);

    const rpmBarGeo = new THREE.PlaneGeometry(0.34, 0.022);
    rpmBarGeo.translate(0.17, 0, 0);
    const cockpitRpmFill = new THREE.Mesh(rpmBarGeo, rpmBarMat);
    cockpitRpmFill.position.set(ck.x - 0.17, ck.y - 0.18, ck.z - 0.482);
    cockpitRpmFill.scale.x = 0.12;
    cockpitGroup.add(cockpitRpmFill);

    // Steering column + animated 3-spoke wheel
    const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.28, 10), gripMat);
    colMesh.rotation.x = Math.PI / 2 - 0.34;
    colMesh.position.set(ck.x, ck.y - 0.27, ck.z - 0.52);
    cockpitGroup.add(colMesh);

    const steeringWheelPivot = new THREE.Group();
    steeringWheelPivot.position.set(ck.x, ck.y - 0.22, ck.z - 0.40);
    steeringWheelPivot.rotation.x = -0.34;

    const isYoke = carId === "formula" || carId === "lmp" || carId === "vision" || carId === "hyper" || carId === "jetcar" || sp.isAircraft;
    const isClassicWheel = carId === "classic" || carId === "muscle";
    const wheelRad = carId === "truck" ? 0.20 : carId === "formula" ? 0.145 : 0.165;

    if (isYoke) {
      // Rectangular Motorsport F1/LMP / Fighter Aviation Butterfly Yoke with center telemetry screen
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.026), dashMat);
      steeringWheelPivot.add(plate);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.055), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
      scr.position.set(0, 0.01, 0.015);
      steeringWheelPivot.add(scr);
      [-0.145, 0.145].forEach((gx) => {
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.17, 0.036), gripMat);
        grip.position.set(gx, 0, 0);
        steeringWheelPivot.add(grip);
      });
      const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.03), markerMat);
      topMark.position.set(0, 0.072, 0);
      steeringWheelPivot.add(topMark);
    } else {
      const wheelMat = isClassicWheel
        ? new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.34, metalness: 0.15 })
        : gripMat;
      const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(wheelRad, isClassicWheel ? 0.015 : 0.021, 10, 28), wheelMat);
      steeringWheelPivot.add(rimMesh);

      const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.044, 0.044), isClassicWheel ? chromeMat : markerMat);
      topMark.position.set(0, wheelRad, 0);
      steeringWheelPivot.add(topMark);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 14), dashMat);
      hub.rotation.x = Math.PI / 2;
      steeringWheelPivot.add(hub);

      [0, Math.PI, -Math.PI / 2].forEach((ang) => {
        const spk = new THREE.Mesh(new THREE.BoxGeometry(wheelRad * 0.92, 0.026, 0.018), chromeMat);
        spk.position.set(Math.cos(ang) * wheelRad * 0.46, Math.sin(ang) * wheelRad * 0.46, 0);
        spk.rotation.z = ang;
        steeringWheelPivot.add(spk);
      });
    }
    cockpitGroup.add(steeringWheelPivot);

    // Slim A-pillars, upper windshield brow & rearview mirror (closed cabins only)
    if (ck.closed) {
      const halfSpan = ck.dashW * 0.48;
      [-1, 1].forEach((side) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.065), dashMat);
        pillar.position.set(side * halfSpan, ck.y + 0.06, ck.z - 0.58);
        pillar.rotation.x = 0.48;
        pillar.rotation.z = side * 0.12;
        cockpitGroup.add(pillar);
      });

      const brow = new THREE.Mesh(new THREE.BoxGeometry(ck.dashW * 0.98, 0.075, 0.16), dashMat);
      brow.position.set(0, ck.y + 0.30, ck.z - 0.36);
      cockpitGroup.add(brow);

      const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.03), dashMat);
      mirrorHousing.position.set(0, ck.y + 0.22, ck.z - 0.46);
      cockpitGroup.add(mirrorHousing);
    }

    carBodyGroup.add(cockpitGroup);

    const extraDisposeMats = [goldMat, bronzeMat, gunmetalMat, amberGlowMat, redAccentMat, magentaGlowMat, compoundStripeMat];
    return {
      extraDisposeMats,
      wheelPivots,
      wheelMeshes,
      wheelDebrisGroups,
      compoundStripeMat,
      wheelIsRear,
      frontWheelPivots,
      volumetricBeams,
      flames,
      headSpot,
      rearGlowLight,
      policeLightbar,
      activeWingPivot,
      propellerPivot,
      aircraftParts,
      cockpitGroup,
      steeringWheelPivot,
      cockpitRpmFill,
      cockpitEye,
      cockpitHideMeshes,
    };
  }

  return { buildPlayerVehicle, createSculptedProfile };
})();