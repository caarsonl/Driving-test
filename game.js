(() => {
  "use strict";

  const {
    CONFIG,
    WARP_POINTS,
    TIME_PRESETS,
    WEATHER_PRESETS,
    samplePuddleAt,
    createSoftBeamMaterial,
    buildWorld,
  } = window.HorizonWorld;

  const { WORLD_BOUNDS, ISLANDS } = CONFIG;
  const CAMERA_MODES = ["CHASE", "HOOD", "COCKPIT", "ORBIT"];

  // =========================================================================
  // 1. RENDERER, HIGH-RES RT TARGETS & FXAA + BLOOM POST-PROCESSOR
  // =========================================================================
  const container = document.getElementById("canvas-container");
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.45, 9200);
  const mirrorCamera = camera.clone();

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  container.appendChild(renderer.domElement);

  const drawingBufferSize = new THREE.Vector2();
  renderer.getDrawingBufferSize(drawingBufferSize);

  const RT_PRESETS = [
    {
      name: "OFF",
      enabled: false,
      planarScale: 0,
      planarStep: 0,
      cubeSize: 0,
      cubeInterval: 999,
      shadows: false,
      shadowMapSize: 512,
      shadowStep: 0,
      grass: false,
      post: false,
      ultraFX: false,
      sharpness: 0.0,
      godRays: 0.0,
      bloomMult: 0.0,
      cloudSteps: 3,
      reflBoost: 0.0,
      carEnv: 0.0,
      glassEnv: 0.0,
      allBldgEnv: 0.0,
      dprCap: 1.0,
    },
    {
      name: "LOW",
      enabled: true,
      planarScale: 0.0,
      planarStep: 0,
      cubeSize: 64,
      cubeInterval: 24,
      shadows: true,
      shadowMapSize: 1024,
      shadowStep: 3,
      grass: false,
      post: true,
      ultraFX: false,
      sharpness: 0.12,
      godRays: 0.0,
      bloomMult: 0.44,
      cloudSteps: 4,
      reflBoost: 0.35,
      carEnv: 0.85,
      glassEnv: 0.0,
      allBldgEnv: 0.0,
      dprCap: 1.1,
    },
    {
      name: "MEDIUM",
      enabled: true,
      planarScale: 0.36,
      planarStep: 2,
      cubeSize: 128,
      cubeInterval: 16,
      shadows: true,
      shadowMapSize: 2048,
      shadowStep: 2,
      grass: true,
      post: true,
      ultraFX: false,
      sharpness: 0.14,
      godRays: 0.28,
      bloomMult: 0.64,
      cloudSteps: 6,
      reflBoost: 0.78,
      carEnv: 1.32,
      glassEnv: 0.42,
      allBldgEnv: 0.0,
      dprCap: 1.25,
    },
    {
      name: "HIGH",
      enabled: true,
      planarScale: 0.48,
      planarStep: 2,
      cubeSize: 128,
      cubeInterval: 10,
      shadows: true,
      shadowMapSize: 2048,
      shadowStep: 2,
      grass: true,
      post: true,
      ultraFX: false,
      sharpness: 0.16,
      godRays: 0.48,
      bloomMult: 0.78,
      cloudSteps: 8,
      reflBoost: 0.98,
      carEnv: 1.60,
      glassEnv: 0.60,
      allBldgEnv: 0.0,
      dprCap: 1.45,
    },
    {
      name: "XHIGH",
      enabled: true,
      planarScale: 0.62,
      planarStep: 1,
      cubeSize: 192,
      cubeInterval: 6,
      shadows: true,
      shadowMapSize: 2048,
      shadowStep: 1,
      grass: true,
      post: true,
      ultraFX: false,
      sharpness: 0.18,
      godRays: 0.68,
      bloomMult: 0.88,
      cloudSteps: 10,
      reflBoost: 1.14,
      carEnv: 1.85,
      glassEnv: 0.78,
      allBldgEnv: 0.08,
      dprCap: 1.65,
    },
    {
      name: "ULTRA",
      enabled: true,
      planarScale: 0.76,
      planarStep: 1,
      cubeSize: 256,
      cubeInterval: 4,
      shadows: true,
      shadowMapSize: 4096,
      shadowStep: 2,
      grass: true,
      post: true,
      ultraFX: true,
      sharpness: 0.22,
      godRays: 0.88,
      bloomMult: 0.98,
      cloudSteps: 12,
      reflBoost: 1.26,
      carEnv: 2.05,
      glassEnv: 0.95,
      allBldgEnv: 0.14,
      dprCap: 1.85,
    },
  ];

  let rtLevelIdx = 2;
  let currentCubeSize = 128;

  const FPS_MODES = ["OFF", "AUTO", "MAX"];
  let fpsModeIdx = 1;
  let dynScale = 1.0;
  let adaptivePerfTier = 0;
  let fpsGoodStreak = 0;
  let fpsFrames = 0;
  let fpsTimeAccum = 0;
  let liveFps = 60;

  const reflTarget = new THREE.WebGLRenderTarget(
    Math.max(256, Math.floor(window.innerWidth * RT_PRESETS[rtLevelIdx].planarScale)),
    Math.max(256, Math.floor(window.innerHeight * RT_PRESETS[rtLevelIdx].planarScale)),
    {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    }
  );

  function makeCubeRig(size) {
    const rt = new THREE.WebGLCubeRenderTarget(size, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const cam = new THREE.CubeCamera(0.6, 2200, rt);
    scene.add(cam);
    return { rt, cam };
  }

  let cubeRigs = [makeCubeRig(currentCubeSize), makeCubeRig(currentCubeSize)];
  let cubeReadIdx = 0;
  let cubeRenderTarget = cubeRigs[cubeReadIdx].rt;
  let lastCubeX = -99999;
  let lastCubeZ = -99999;
  let lastCubeFrame = -999;
  let lastCubeTimeIdx = -1;
  let cubeFaceCursor = 0;
  let cubePassActive = false;
  let cubeBootstrapped = false;
  let forceFullCubeRefresh = true;
  const cubeCapturePos = new THREE.Vector3(0, 1.15, 45);
  const _savedEnvMats = [];
  const _savedEnvVals = [];

  // --- Self-Contained FXAA Anti-Aliasing + Dual-Pass Bloom & Filmic Grading ---
  const postProcess = (() => {
    const supportsHalfFloatRT =
      renderer.capabilities.isWebGL2 && Boolean(renderer.extensions.get("EXT_color_buffer_float"));
    const rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: supportsHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType,
    };
    const bw = Math.max(128, Math.floor(drawingBufferSize.x * 0.25));
    const bh = Math.max(128, Math.floor(drawingBufferSize.y * 0.25));

    // Hardware 2x MSAA on desktop WebGL2 (paired with lightweight subpixel AA) or 3-step FXAA fallback
    const isTouchClient = Boolean(window.HorizonControls && window.HorizonControls.isTouchDevice);
    const useMSAA =
      !isTouchClient && renderer.capabilities.isWebGL2 && typeof THREE.WebGLMultisampleRenderTarget === "function";
    const sceneTarget = useMSAA
      ? new THREE.WebGLMultisampleRenderTarget(drawingBufferSize.x, drawingBufferSize.y, rtOpts)
      : new THREE.WebGLRenderTarget(drawingBufferSize.x, drawingBufferSize.y, rtOpts);
    if (useMSAA) sceneTarget.samples = 2;

    const bloomTargetA = new THREE.WebGLRenderTarget(bw, bh, rtOpts);
    const bloomTargetB = new THREE.WebGLRenderTarget(bw, bh, rtOpts);

    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadScene = new THREE.Scene();

    const baseVert = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    const brightBlurHMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: sceneTarget.texture },
        uTexel: { value: new THREE.Vector2(1 / bw, 1 / bh) },
        uThreshold: { value: 0.80 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: baseVert,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform vec2 uTexel;
        uniform float uThreshold;
        varying vec2 vUv;

        vec3 extractBright(vec2 uv) {
          vec3 c = texture2D(tScene, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float peak = max(c.r, max(c.g, c.b));
          float br = max(lum, peak * 0.90);
          float knee = 0.35;
          float soft = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
          soft = (soft * soft) / (4.0 * knee + 0.0001);
          float contrib = max(soft, br - uThreshold) / max(br, 0.0001);
          return min(c * clamp(contrib, 0.0, 1.4), vec3(2.4));
        }

        void main() {
          vec3 sum = extractBright(vUv) * 0.22702703;
          vec2 dx1 = vec2(uTexel.x * 1.38461538 * 1.45, 0.0);
          vec2 dx2 = vec2(uTexel.x * 3.23076923 * 1.45, 0.0);
          sum += (extractBright(vUv + dx1) + extractBright(vUv - dx1)) * 0.31621622;
          sum += (extractBright(vUv + dx2) + extractBright(vUv - dx2)) * 0.07027027;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    const blurVMat = new THREE.ShaderMaterial({
      uniforms: {
        tBloom: { value: bloomTargetA.texture },
        uTexel: { value: new THREE.Vector2(1 / bw, 1 / bh) },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: baseVert,
      fragmentShader: `
        uniform sampler2D tBloom;
        uniform vec2 uTexel;
        varying vec2 vUv;
        void main() {
          vec2 dy1 = vec2(0.0, uTexel.y * 1.38461538 * 1.45);
          vec2 dy2 = vec2(0.0, uTexel.y * 3.23076923 * 1.45);
          vec3 sum = texture2D(tBloom, vUv).rgb * 0.22702703;
          sum += (texture2D(tBloom, clamp(vUv + dy1, vec2(0.002), vec2(0.998))).rgb +
                  texture2D(tBloom, clamp(vUv - dy1, vec2(0.002), vec2(0.998))).rgb) * 0.31621622;
          sum += (texture2D(tBloom, clamp(vUv + dy2, vec2(0.002), vec2(0.998))).rgb +
                  texture2D(tBloom, clamp(vUv - dy2, vec2(0.002), vec2(0.998))).rgb) * 0.07027027;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    const compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: sceneTarget.texture },
        tBloom: { value: bloomTargetB.texture },
        uHasMSAA: { value: useMSAA ? 1.0 : 0.0 },
        uUltraFX: { value: 0.0 },
        uSharpness: { value: 0.14 },
        uInvRes: { value: new THREE.Vector2(1 / drawingBufferSize.x, 1 / drawingBufferSize.y) },
        uBloomStrength: { value: 0.62 },
        uChroma: { value: 0.0 },
        uSpeedBlur: { value: 0.0 },
        uVignette: { value: 0.22 },
        uSunScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
        uSunRayStrength: { value: 0.0 },
        uSunColor: { value: new THREE.Color(0xffb46b) },
        uGradeWarm: { value: new THREE.Color(1.03, 1.0, 0.96) },
        uGradeCool: { value: new THREE.Color(0.95, 0.98, 1.04) },
        uExposure: { value: 1.14 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: baseVert,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uHasMSAA;
        uniform float uUltraFX;
        uniform float uSharpness;
        uniform vec2 uInvRes;
        uniform float uBloomStrength;
        uniform float uChroma;
        uniform float uSpeedBlur;
        uniform float uVignette;
        uniform vec2 uSunScreenPos;
        uniform float uSunRayStrength;
        uniform vec3 uSunColor;
        uniform vec3 uGradeWarm;
        uniform vec3 uGradeCool;
        uniform float uExposure;
        varying vec2 vUv;

        float fxaaLuma(vec3 c) {
          return dot(c, vec3(0.299, 0.587, 0.114));
        }

        vec3 sampleEdgeAA(vec2 uv, vec3 rgbM, vec3 rgbN, vec3 rgbS, vec3 rgbE, vec3 rgbW) {
          float lumaM = fxaaLuma(rgbM);
          float lumaN = fxaaLuma(rgbN);
          float lumaS = fxaaLuma(rgbS);
          float lumaE = fxaaLuma(rgbE);
          float lumaW = fxaaLuma(rgbW);

          float lumaMin = min(lumaM, min(min(lumaN, lumaS), min(lumaE, lumaW)));
          float lumaMax = max(lumaM, max(max(lumaN, lumaS), max(lumaE, lumaW)));
          float range = lumaMax - lumaMin;

          if (uHasMSAA > 0.5) {
            if (range < max(0.035, lumaMax * 0.09)) return rgbM;
            bool isHorz = abs(lumaN + lumaS - 2.0 * lumaM) >= abs(lumaE + lumaW - 2.0 * lumaM);
            float luma1 = isHorz ? lumaS : lumaW;
            float luma2 = isHorz ? lumaN : lumaE;
            float stepLen = (abs(luma1 - lumaM) >= abs(luma2 - lumaM) ? -1.0 : 1.0) * (isHorz ? uInvRes.y : uInvRes.x);
            float subpix = clamp(abs((lumaN + lumaS + lumaE + lumaW) * 0.25 - lumaM) / range, 0.0, 1.0);
            vec2 tapUv = uv + (isHorz ? vec2(0.0, stepLen * 0.5) : vec2(stepLen * 0.5, 0.0));
            vec3 tap = texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).rgb;
            return mix(rgbM, tap, subpix * subpix * 0.48);
          }

          if (range < max(0.018, lumaMax * 0.055)) return rgbM;

          float lumaNW = fxaaLuma(texture2D(tScene, clamp(uv + vec2(-1.0,  1.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb);
          float lumaNE = fxaaLuma(texture2D(tScene, clamp(uv + vec2( 1.0,  1.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb);
          float lumaSW = fxaaLuma(texture2D(tScene, clamp(uv + vec2(-1.0, -1.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb);
          float lumaSE = fxaaLuma(texture2D(tScene, clamp(uv + vec2( 1.0, -1.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb);

          float subpixRange = clamp(abs((lumaN + lumaS + lumaW + lumaE) * 0.25 - lumaM) / range, 0.0, 1.0);
          float subpixBlend = smoothstep(0.0, 1.0, subpixRange);
          subpixBlend = subpixBlend * subpixBlend * 0.72;

          float edgeHorz = abs(-2.0 * lumaW + lumaNW + lumaSW) + abs(-2.0 * lumaM + lumaN + lumaS) * 2.0 + abs(-2.0 * lumaE + lumaNE + lumaSE);
          float edgeVert = abs(-2.0 * lumaN + lumaNW + lumaNE) + abs(-2.0 * lumaM + lumaW + lumaE) * 2.0 + abs(-2.0 * lumaS + lumaSW + lumaSE);
          bool isHorz = edgeHorz >= edgeVert;

          float luma1 = isHorz ? lumaS : lumaW;
          float luma2 = isHorz ? lumaN : lumaE;
          float grad1 = abs(luma1 - lumaM);
          float grad2 = abs(luma2 - lumaM);
          bool is1Steeper = grad1 >= grad2;
          float gradScaled = 0.25 * max(grad1, grad2);

          float stepLen = isHorz ? uInvRes.y : uInvRes.x;
          float lumaLocalAvg = is1Steeper ? 0.5 * (luma1 + lumaM) : 0.5 * (luma2 + lumaM);
          if (is1Steeper) stepLen = -stepLen;

          vec2 curUv = uv;
          if (isHorz) curUv.y += stepLen * 0.5;
          else curUv.x += stepLen * 0.5;

          vec2 offset = isHorz ? vec2(uInvRes.x, 0.0) : vec2(0.0, uInvRes.y);
          vec2 uv1 = curUv - offset;
          vec2 uv2 = curUv + offset;

          float end1 = fxaaLuma(texture2D(tScene, clamp(uv1, vec2(0.001), vec2(0.999))).rgb) - lumaLocalAvg;
          float end2 = fxaaLuma(texture2D(tScene, clamp(uv2, vec2(0.001), vec2(0.999))).rgb) - lumaLocalAvg;
          bool reached1 = abs(end1) >= gradScaled;
          bool reached2 = abs(end2) >= gradScaled;

          for (int i = 0; i < 3; i++) {
            if (reached1 && reached2) break;
            float mult = i == 0 ? 1.0 : (i == 1 ? 1.5 : 2.5);
            if (!reached1) {
              uv1 -= offset * mult;
              end1 = fxaaLuma(texture2D(tScene, clamp(uv1, vec2(0.001), vec2(0.999))).rgb) - lumaLocalAvg;
              reached1 = abs(end1) >= gradScaled;
            }
            if (!reached2) {
              uv2 += offset * mult;
              end2 = fxaaLuma(texture2D(tScene, clamp(uv2, vec2(0.001), vec2(0.999))).rgb) - lumaLocalAvg;
              reached2 = abs(end2) >= gradScaled;
            }
          }

          float dist1 = isHorz ? (uv.x - uv1.x) : (uv.y - uv1.y);
          float dist2 = isHorz ? (uv2.x - uv.x) : (uv2.y - uv.y);
          bool isDir1 = dist1 < dist2;
          float distFinal = min(dist1, dist2);
          float edgeThickness = max(dist1 + dist2, 0.0001);
          float pixelOffset = -distFinal / edgeThickness + 0.5;

          bool isLumaCenterSmaller = lumaM < lumaLocalAvg;
          bool correctVar = ((isDir1 ? end1 : end2) < 0.0) != isLumaCenterSmaller;
          float finalOffset = max(correctVar ? pixelOffset : 0.0, subpixBlend);

          vec2 finalUv = uv;
          if (isHorz) finalUv.y += finalOffset * stepLen;
          else finalUv.x += finalOffset * stepLen;

          return texture2D(tScene, clamp(finalUv, vec2(0.001), vec2(0.999))).rgb;
        }

        void main() {
          vec3 rgbM = texture2D(tScene, vUv).rgb;
          vec3 rgbN = texture2D(tScene, clamp(vUv + vec2( 0.0,  1.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb;
          vec3 rgbS = texture2D(tScene, clamp(vUv + vec2( 0.0, -1.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb;
          vec3 rgbE = texture2D(tScene, clamp(vUv + vec2( 1.0,  0.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb;
          vec3 rgbW = texture2D(tScene, clamp(vUv + vec2(-1.0,  0.0) * uInvRes, vec2(0.001), vec2(0.999))).rgb;

          vec3 col = sampleEdgeAA(vUv, rgbM, rgbN, rgbS, rgbE, rgbW);

          // Zero-extra-fetch Contrast-Adaptive Sharpening (CAS) reusing cardinal samples
          if (uSharpness > 0.01) {
            vec3 avg = (rgbN + rgbS + rgbE + rgbW) * 0.25;
            vec3 minC = min(col, min(min(rgbN, rgbS), min(rgbE, rgbW)));
            vec3 maxC = max(col, max(max(rgbN, rgbS), max(rgbE, rgbW)));
            float contrast = clamp(length(maxC - minC), 0.0, 1.0);
            float sharpAmt = (1.0 - smoothstep(0.04, 0.24, contrast)) * uSharpness;
            col = clamp(col + (col - avg) * sharpAmt, minC * 0.96, maxC * 1.02);
          }

          vec2 fromCenter = vUv - 0.5;
          float dist = length(fromCenter);
          if (uChroma > 0.0005) {
            vec2 caOffset = fromCenter * uChroma * dist;
            float rShift = texture2D(tScene, clamp(vUv + caOffset, vec2(0.001), vec2(0.999))).r;
            float bShift = texture2D(tScene, clamp(vUv - caOffset, vec2(0.001), vec2(0.999))).b;
            col.r = max(0.0, col.r + (rShift - rgbM.r) * 0.85);
            col.b = max(0.0, col.b + (bShift - rgbM.b) * 0.85);
          }

          if (uSpeedBlur > 0.01 && dist > 0.22) {
            float blurMask = smoothstep(0.22, 0.72, dist) * uSpeedBlur;
            vec2 radDir = fromCenter * (0.012 * blurMask);
            vec3 sb1 = texture2D(tScene, clamp(vUv - radDir, vec2(0.001), vec2(0.999))).rgb;
            vec3 sb2 = texture2D(tScene, clamp(vUv - radDir * 2.0, vec2(0.001), vec2(0.999))).rgb;
            col = mix(col, (col + sb1 + sb2) / 3.0, clamp(blurMask * 0.55, 0.0, 0.42));
          }

          vec3 bloom = texture2D(tBloom, vUv).rgb;
          col += bloom * uBloomStrength;

          // Controlled Volumetric Sun God-Rays focused tightly around the sun
          if (uSunRayStrength > 0.01) {
            float aspect = uInvRes.y / max(uInvRes.x, 0.00001);
            vec2 sunDelta = (vUv - uSunScreenPos) * vec2(aspect, 1.0);
            float sunDist = length(sunDelta);
            float sunCone = exp(-sunDist * 1.9);

            vec3 rays = vec3(0.0);
            if (sunCone > 0.015) {
              float rayCount = uUltraFX > 0.5 ? 10.0 : 6.0;
              vec2 deltaUv = (vUv - uSunScreenPos) * (uUltraFX > 0.5 ? 0.068 : 0.102);
              vec2 rayUv = vUv;
              float decay = 1.0;
              for (int i = 0; i < 10; i++) {
                if (float(i) >= rayCount) break;
                rayUv -= deltaUv;
                rays += texture2D(tBloom, clamp(rayUv, vec2(0.002), vec2(0.998))).rgb * decay;
                decay *= (uUltraFX > 0.5 ? 0.84 : 0.78);
              }
            }
            float warmHalo = exp(-sunDist * 4.4) * (uUltraFX > 0.5 ? 0.24 : 0.16);
            float anamorphic = exp(-abs(sunDelta.y) * 32.0) * exp(-abs(sunDelta.x) * 2.8) * (uUltraFX > 0.5 ? 0.22 : 0.12);
            float rayWeight = uUltraFX > 0.5 ? 0.064 : 0.082;
            vec3 sunAdd = min(rays * rayWeight * sunCone, vec3(0.32)) * mix(vec3(1.0), uSunColor, 0.6)
                        + uSunColor * (warmHalo + anamorphic);
            col += sunAdd * uSunRayStrength;
          }

          // ACES Filmic tone mapping + split-tone grading + dynamic exposure
          col *= max(0.05, uExposure);
          col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col += (1.0 - smoothstep(0.0, 0.20, luma)) * 0.022;
          col *= mix(uGradeCool, uGradeWarm, smoothstep(0.18, 0.78, luma));
          luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(vec3(luma), col, uUltraFX > 0.5 ? 1.11 : 1.06);

          float vig = 1.0 - smoothstep(0.34, 0.94, dist);
          col *= mix(1.0 - uVignette, 1.0, vig);

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `,
    });

    const quadMesh = new THREE.Mesh(quadGeo, compositeMat);
    quadScene.add(quadMesh);
    let lastMainCalls = 0;
    let lastMainTriangles = 0;

    return {
      getRenderStats() {
        return { calls: lastMainCalls, triangles: lastMainTriangles };
      },
      resize(w, h) {
        const sw = Math.max(1, Math.floor(w || 1));
        const sh = Math.max(1, Math.floor(h || 1));
        sceneTarget.setSize(sw, sh);
        const nbw = Math.max(128, Math.floor(sw * 0.25));
        const nbh = Math.max(128, Math.floor(sh * 0.25));
        bloomTargetA.setSize(nbw, nbh);
        bloomTargetB.setSize(nbw, nbh);
        brightBlurHMat.uniforms.uTexel.value.set(1 / nbw, 1 / nbh);
        blurVMat.uniforms.uTexel.value.set(1 / nbw, 1 / nbh);
        compositeMat.uniforms.uInvRes.value.set(1 / sw, 1 / sh);
      },
      render(
        mainScene,
        mainCam,
        { bloomStrength = 0.6, chroma = 0.0, speedBlur = 0.0, sharpness = 0.14, vignette = 0.22, sunScreenPos = null, sunRayStrength = 0.0, sunColor = null, gradeWarm = null, gradeCool = null, ultraFX = false, enabled = true }
      ) {
        if (!enabled) {
          renderer.setRenderTarget(null);
          renderer.render(mainScene, mainCam);
          lastMainCalls = renderer.info.render.calls;
          lastMainTriangles = renderer.info.render.triangles;
          return;
        }
        renderer.setRenderTarget(sceneTarget);
        renderer.clear();
        renderer.render(mainScene, mainCam);
        lastMainCalls = renderer.info.render.calls;
        lastMainTriangles = renderer.info.render.triangles;

        quadMesh.material = brightBlurHMat;
        renderer.setRenderTarget(bloomTargetA);
        renderer.render(quadScene, orthoCam);

        quadMesh.material = blurVMat;
        renderer.setRenderTarget(bloomTargetB);
        renderer.render(quadScene, orthoCam);

        compositeMat.uniforms.uBloomStrength.value = bloomStrength;
        compositeMat.uniforms.uChroma.value = chroma;
        compositeMat.uniforms.uSpeedBlur.value = speedBlur;
        compositeMat.uniforms.uSharpness.value = sharpness;
        compositeMat.uniforms.uVignette.value = vignette;
        compositeMat.uniforms.uSunRayStrength.value = sunRayStrength;
        compositeMat.uniforms.uUltraFX.value = ultraFX ? 1.0 : 0.0;
        compositeMat.uniforms.uExposure.value = renderer.toneMappingExposure;
        if (sunScreenPos) compositeMat.uniforms.uSunScreenPos.value.copy(sunScreenPos);
        if (sunColor) compositeMat.uniforms.uSunColor.value.copy(sunColor);
        if (gradeWarm) compositeMat.uniforms.uGradeWarm.value.copy(gradeWarm);
        if (gradeCool) compositeMat.uniforms.uGradeCool.value.copy(gradeCool);
        quadMesh.material = compositeMat;
        renderer.setRenderTarget(null);
        renderer.render(quadScene, orthoCam);
      },
    };
  })();

  const hemiLight = new THREE.HemisphereLight(0xfdba74, 0x334155, 0.92);
  scene.add(hemiLight);

  // Soft opposite atmospheric sky-fill light eliminates pitch-black shaded building faces
  const fillLight = new THREE.DirectionalLight(0x8ab8ff, 0.48);
  fillLight.position.set(320, 180, 260);
  scene.add(fillLight);

  const sunLight = new THREE.DirectionalLight(0xffa85c, 1.55);
  sunLight.position.set(-360, 102, -280);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 25;
  sunLight.shadow.camera.far = 540;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.055;
  sunLight.shadow.radius = 2.6;
  const shadowExtent = 115;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const _shDir = new THREE.Vector3();
  const _shRight = new THREE.Vector3();
  const _shUp = new THREE.Vector3();
  const _shYUp = new THREE.Vector3(0, 1, 0);
  const _shZUp = new THREE.Vector3(0, 0, 1);

  function updateTexelSnappedSun(cx, cy, cz, sunPosArr) {
    const ox = sunPosArr[0] * 0.45;
    const oy = sunPosArr[1] * 0.55;
    const oz = sunPosArr[2] * 0.45;
    const texelSize = (shadowExtent * 2) / currentShadowSize;

    _shDir.set(ox, oy, oz).normalize();
    const refUp = Math.abs(_shDir.y) > 0.98 ? _shZUp : _shYUp;
    _shRight.crossVectors(refUp, _shDir).normalize();
    _shUp.crossVectors(_shDir, _shRight).normalize();

    const sx = Math.floor((cx * _shRight.x + cy * _shRight.y + cz * _shRight.z) / texelSize) * texelSize;
    const sy = Math.floor((cx * _shUp.x + cy * _shUp.y + cz * _shUp.z) / texelSize) * texelSize;
    const sz = cx * _shDir.x + cy * _shDir.y + cz * _shDir.z;

    const tx = _shRight.x * sx + _shUp.x * sy + _shDir.x * sz;
    const ty = _shRight.y * sx + _shUp.y * sy + _shDir.y * sz;
    const tz = _shRight.z * sx + _shUp.z * sy + _shDir.z * sz;

    sunLight.target.position.set(tx, ty, tz);
    sunLight.position.set(tx + ox, ty + oy, tz + oz);
    sunLight.target.updateMatrixWorld();
  }

  // Solar disc is now rendered seamlessly with limb darkening & corona inside skyDome
  const sunDisc = new THREE.Object3D();
  sunDisc.visible = false;

  const world = buildWorld(scene, reflTarget, drawingBufferSize);

  // 16x Anisotropic Filtering + disable broken origin-based frustum culling on all InstancedMeshes
  (function upgradeWorldRendering() {
    const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    const seenTex = new Set();
    const upgradeTex = (tex) => {
      if (!tex || seenTex.has(tex) || tex.isRenderTargetTexture || tex.isCubeTexture) return;
      seenTex.add(tex);
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
    };
    scene.traverse((obj) => {
      if (obj.isInstancedMesh) obj.frustumCulled = false;
      if (!obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        upgradeTex(m.map);
        upgradeTex(m.emissiveMap);
        upgradeTex(m.roughnessMap);
        upgradeTex(m.normalMap);
        if (m.uniforms && m.uniforms.uRoadMap) upgradeTex(m.uniforms.uRoadMap.value);
        if (m.uniforms && m.uniforms.uNoiseTex) upgradeTex(m.uniforms.uNoiseTex.value);
      }
    });
  })();

  // =========================================================================
  // 2. 13 ORIGINAL COPYRIGHT-FREE VEHICLES (DISTINCT AERO, AUDIO & MODELS)
  // =========================================================================
  const VEHICLE_SPECS = {
    gt: {
      id: "gt",
      name: "Veridian GT",
      defaultColor: "#e11d48",
      aeroNote: "Active DRS + Airbrake · Balanced Aero (CdA 0.68)",
      stats: { speed: 82, accel: 80, grip: 84, aero: 74, drift: 72 },
      topSpeed: 76,
      nitroTopSpeed: 96,
      suspStiffness: 56,
      suspDamping: 10.0,
      suspTravel: 0.22,
      rollMult: 1.0,
      soundType: "v8",
      enginePitch: 1.0,
      engineHarmonic: 0.24,
      wheelRadius: 0.42,
      wheelWidth: 0.36,
      wheelX: 1.08,
      wheelZ: 1.38,
      bodyLen: 4.55,
      bodyW: 2.14,
      hoodEyeY: 1.54,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    muscle: {
      id: "muscle",
      name: "Brawler V8",
      defaultColor: "#f97316",
      aeroNote: "Low-Downforce Ducktail · High-Drag Muscle (CdA 0.92)",
      stats: { speed: 78, accel: 88, grip: 68, aero: 42, drift: 97 },
      topSpeed: 73,
      nitroTopSpeed: 92,
      suspStiffness: 46,
      suspDamping: 8.5,
      suspTravel: 0.25,
      rollMult: 1.28,
      soundType: "v8",
      enginePitch: 0.74,
      engineHarmonic: 0.38,
      wheelRadius: 0.44,
      wheelWidth: 0.42,
      wheelX: 1.12,
      wheelZ: 1.44,
      bodyLen: 4.78,
      bodyW: 2.2,
      hoodEyeY: 1.58,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    supercar: {
      id: "supercar",
      name: "Zenith Aero-X",
      defaultColor: "#2563eb",
      aeroNote: "Active DRS + Airbrake · High Splitter Downforce (CdA 0.62)",
      stats: { speed: 97, accel: 95, grip: 94, aero: 92, drift: 68 },
      topSpeed: 92,
      nitroTopSpeed: 112,
      suspStiffness: 72,
      suspDamping: 12.2,
      suspTravel: 0.16,
      rollMult: 0.62,
      soundType: "v10",
      enginePitch: 1.38,
      engineHarmonic: 0.2,
      wheelRadius: 0.4,
      wheelWidth: 0.42,
      wheelX: 1.16,
      wheelZ: 1.42,
      bodyLen: 4.68,
      bodyW: 2.3,
      hoodEyeY: 1.36,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    formula: {
      id: "formula",
      name: "AeroFormula R1",
      defaultColor: "#f59e0b",
      aeroNote: "Ground-Effect + Twin Wings + DRS · Extreme Downforce (CdA 0.86)",
      stats: { speed: 99, accel: 99, grip: 100, aero: 100, drift: 52 },
      topSpeed: 98,
      nitroTopSpeed: 118,
      suspStiffness: 92,
      suspDamping: 14.5,
      suspTravel: 0.11,
      rollMult: 0.34,
      soundType: "gp",
      enginePitch: 1.72,
      engineHarmonic: 0.18,
      wheelRadius: 0.38,
      wheelWidth: 0.46,
      wheelX: 1.14,
      wheelZ: 1.66,
      bodyLen: 5.15,
      bodyW: 2.18,
      hoodEyeY: 1.16,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    lmp: {
      id: "lmp",
      name: "Helios Proto-X",
      defaultColor: "#f8fafc",
      aeroNote: "Endurance Prototype · Dorsal Fin, Venturi Tunnels & DRS (CdA 0.56)",
      stats: { speed: 98, accel: 97, grip: 98, aero: 97, drift: 58 },
      topSpeed: 95,
      nitroTopSpeed: 115,
      suspStiffness: 84,
      suspDamping: 13.8,
      suspTravel: 0.13,
      rollMult: 0.42,
      soundType: "v10",
      enginePitch: 1.52,
      engineHarmonic: 0.22,
      wheelRadius: 0.39,
      wheelWidth: 0.44,
      wheelX: 1.12,
      wheelZ: 1.56,
      bodyLen: 4.92,
      bodyW: 2.22,
      hoodEyeY: 1.24,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    gt3: {
      id: "gt3",
      name: "Cinder GT-R3",
      defaultColor: "#10b981",
      aeroNote: "GT Track Package · Dive-Plane Canards & Swan-Neck Wing (CdA 0.72)",
      stats: { speed: 91, accel: 90, grip: 96, aero: 90, drift: 70 },
      topSpeed: 85,
      nitroTopSpeed: 104,
      suspStiffness: 74,
      suspDamping: 12.6,
      suspTravel: 0.15,
      rollMult: 0.58,
      soundType: "v10",
      enginePitch: 1.28,
      engineHarmonic: 0.26,
      wheelRadius: 0.41,
      wheelWidth: 0.4,
      wheelX: 1.14,
      wheelZ: 1.4,
      bodyLen: 4.62,
      bodyW: 2.24,
      hoodEyeY: 1.44,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    drift: {
      id: "drift",
      name: "Kitsune S-Drift",
      defaultColor: "#7c3aed",
      aeroNote: "Widebody Pro-Drift · Extended Steering Lock & Twin-Turbo (CdA 0.78)",
      stats: { speed: 84, accel: 89, grip: 76, aero: 66, drift: 100 },
      topSpeed: 79,
      nitroTopSpeed: 98,
      suspStiffness: 52,
      suspDamping: 9.2,
      suspTravel: 0.2,
      rollMult: 0.94,
      soundType: "turbo",
      enginePitch: 1.22,
      engineHarmonic: 0.32,
      wheelRadius: 0.41,
      wheelWidth: 0.4,
      wheelX: 1.12,
      wheelZ: 1.38,
      bodyLen: 4.5,
      bodyW: 2.18,
      hoodEyeY: 1.46,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    rally: {
      id: "rally",
      name: "Boreal Rally R4",
      defaultColor: "#f8fafc",
      aeroNote: "High-Angle Rally Wing · Medium Drag & Rain/Grass Grip (CdA 0.88)",
      stats: { speed: 78, accel: 90, grip: 90, aero: 76, drift: 95 },
      topSpeed: 73,
      nitroTopSpeed: 91,
      suspStiffness: 44,
      suspDamping: 8.2,
      suspTravel: 0.32,
      rollMult: 1.15,
      soundType: "turbo",
      enginePitch: 1.16,
      engineHarmonic: 0.3,
      wheelRadius: 0.42,
      wheelWidth: 0.36,
      wheelX: 1.05,
      wheelZ: 1.32,
      bodyLen: 4.18,
      bodyW: 2.04,
      hoodEyeY: 1.64,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    ev: {
      id: "ev",
      name: "ArcDrive EV",
      defaultColor: "#7c3aed",
      aeroNote: "Ultra-Low Drag Teardrop + Active Lip · Slippery Aero (CdA 0.44)",
      stats: { speed: 94, accel: 98, grip: 90, aero: 86, drift: 66 },
      topSpeed: 88,
      nitroTopSpeed: 108,
      suspStiffness: 64,
      suspDamping: 11.2,
      suspTravel: 0.18,
      rollMult: 0.72,
      soundType: "ev",
      enginePitch: 1.0,
      engineHarmonic: 0.1,
      wheelRadius: 0.42,
      wheelWidth: 0.38,
      wheelX: 1.1,
      wheelZ: 1.46,
      bodyLen: 4.74,
      bodyW: 2.16,
      hoodEyeY: 1.48,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    buggy: {
      id: "buggy",
      name: "SandRunner X",
      defaultColor: "#f59e0b",
      aeroNote: "Open Tubular Exocar · Featherweight Desert Jump Chassis (CdA 1.08)",
      stats: { speed: 74, accel: 92, grip: 86, aero: 44, drift: 96 },
      topSpeed: 69,
      nitroTopSpeed: 88,
      suspStiffness: 34,
      suspDamping: 6.8,
      suspTravel: 0.42,
      rollMult: 1.25,
      soundType: "turbo",
      enginePitch: 1.08,
      engineHarmonic: 0.34,
      wheelRadius: 0.52,
      wheelWidth: 0.44,
      wheelX: 1.18,
      wheelZ: 1.42,
      bodyLen: 4.1,
      bodyW: 2.26,
      hoodEyeY: 1.72,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    suv: {
      id: "suv",
      name: "Ridgeback 4x4",
      defaultColor: "#10b981",
      aeroNote: "Boxy High-Drag Profile · Crosswind Sensitive (CdA 1.38)",
      stats: { speed: 66, accel: 72, grip: 82, aero: 28, drift: 92 },
      topSpeed: 62,
      nitroTopSpeed: 79,
      suspStiffness: 36,
      suspDamping: 7.4,
      suspTravel: 0.35,
      rollMult: 1.45,
      soundType: "v8",
      enginePitch: 0.82,
      engineHarmonic: 0.28,
      wheelRadius: 0.54,
      wheelWidth: 0.42,
      wheelX: 1.15,
      wheelZ: 1.48,
      bodyLen: 4.82,
      bodyW: 2.24,
      hoodEyeY: 2.02,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    police: {
      id: "police",
      name: "Aegis Patrol",
      defaultColor: "#1e293b",
      aeroNote: "Pursuit AWD Sedan · Lightbar Drag Penalty (CdA 0.84)",
      stats: { speed: 88, accel: 86, grip: 88, aero: 62, drift: 78 },
      topSpeed: 81,
      nitroTopSpeed: 102,
      suspStiffness: 58,
      suspDamping: 10.4,
      suspTravel: 0.22,
      rollMult: 0.92,
      soundType: "v8",
      enginePitch: 0.95,
      engineHarmonic: 0.28,
      wheelRadius: 0.43,
      wheelWidth: 0.36,
      wheelX: 1.08,
      wheelZ: 1.44,
      bodyLen: 4.76,
      bodyW: 2.12,
      hoodEyeY: 1.62,
      hasActiveAero: false,
      isPolice: true,
      isSixWheel: false,
    },
    truck: {
      id: "truck",
      name: "Mammoth 6x4",
      defaultColor: "#e11d48",
      aeroNote: "Heavy 6-Wheel Semi Cab · Massive Wind Wall (CdA 3.10)",
      stats: { speed: 54, accel: 58, grip: 68, aero: 14, drift: 50 },
      topSpeed: 50,
      nitroTopSpeed: 64,
      suspStiffness: 32,
      suspDamping: 6.8,
      suspTravel: 0.3,
      rollMult: 1.55,
      soundType: "diesel",
      enginePitch: 0.52,
      engineHarmonic: 0.45,
      wheelRadius: 0.58,
      wheelWidth: 0.44,
      wheelX: 1.24,
      wheelZ: 2.05,
      bodyLen: 6.5,
      bodyW: 2.48,
      hoodEyeY: 2.75,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: true,
    },
    hyper: {
      id: "hyper",
      name: "Valkyrie V12",
      defaultColor: "#06b6d4",
      aeroNote: "Venturi Ground-Effect + Active Swan-Neck Wing (CdA 0.58)",
      stats: { speed: 99, accel: 98, grip: 98, aero: 98, drift: 64 },
      topSpeed: 96,
      nitroTopSpeed: 117,
      suspStiffness: 82,
      suspDamping: 13.4,
      suspTravel: 0.14,
      rollMult: 0.48,
      soundType: "v10",
      enginePitch: 1.56,
      engineHarmonic: 0.21,
      wheelRadius: 0.4,
      wheelWidth: 0.44,
      wheelX: 1.17,
      wheelZ: 1.48,
      bodyLen: 4.78,
      bodyW: 2.32,
      hoodEyeY: 1.30,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    jdm: {
      id: "jdm",
      name: "Sakura R-35",
      defaultColor: "#ec4899",
      aeroNote: "Widebody AWD Twin-Turbo · Quad-Ring JDM Legend (CdA 0.74)",
      stats: { speed: 89, accel: 93, grip: 90, aero: 78, drift: 94 },
      topSpeed: 84,
      nitroTopSpeed: 103,
      suspStiffness: 62,
      suspDamping: 11.0,
      suspTravel: 0.19,
      rollMult: 0.82,
      soundType: "turbo",
      enginePitch: 1.26,
      engineHarmonic: 0.30,
      wheelRadius: 0.42,
      wheelWidth: 0.4,
      wheelX: 1.12,
      wheelZ: 1.40,
      bodyLen: 4.62,
      bodyW: 2.20,
      hoodEyeY: 1.48,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    classic: {
      id: "classic",
      name: "Aurelia 250 GT",
      defaultColor: "#e11d48",
      aeroNote: "1960s Vintage Fastback GT · Classic Chrome & Warm V8 (CdA 0.82)",
      stats: { speed: 78, accel: 80, grip: 78, aero: 48, drift: 88 },
      topSpeed: 74,
      nitroTopSpeed: 91,
      suspStiffness: 48,
      suspDamping: 8.8,
      suspTravel: 0.24,
      rollMult: 1.18,
      soundType: "v8",
      enginePitch: 0.88,
      engineHarmonic: 0.32,
      wheelRadius: 0.41,
      wheelWidth: 0.34,
      wheelX: 1.04,
      wheelZ: 1.42,
      bodyLen: 4.68,
      bodyW: 2.08,
      hoodEyeY: 1.46,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    cybertruck: {
      id: "cybertruck",
      name: "Titan EV-X",
      defaultColor: "#f8fafc",
      aeroNote: "Tri-Motor Armored Exoskeleton · Instant Off-Road Torque (CdA 1.12)",
      stats: { speed: 84, accel: 96, grip: 86, aero: 46, drift: 82 },
      topSpeed: 80,
      nitroTopSpeed: 99,
      suspStiffness: 46,
      suspDamping: 9.0,
      suspTravel: 0.34,
      rollMult: 1.12,
      soundType: "ev",
      enginePitch: 0.92,
      engineHarmonic: 0.12,
      wheelRadius: 0.54,
      wheelWidth: 0.44,
      wheelX: 1.18,
      wheelZ: 1.66,
      bodyLen: 5.26,
      bodyW: 2.34,
      hoodEyeY: 1.96,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    pickup: {
      id: "pickup",
      name: "Baja Raptor V8",
      defaultColor: "#f97316",
      aeroNote: "Long-Travel Desert Trophy Truck · Dominates Dirt & Snow (CdA 1.32)",
      stats: { speed: 76, accel: 86, grip: 88, aero: 34, drift: 94 },
      topSpeed: 72,
      nitroTopSpeed: 90,
      suspStiffness: 36,
      suspDamping: 7.4,
      suspTravel: 0.40,
      rollMult: 1.32,
      soundType: "v8",
      enginePitch: 0.78,
      engineHarmonic: 0.34,
      wheelRadius: 0.56,
      wheelWidth: 0.46,
      wheelX: 1.18,
      wheelZ: 1.58,
      bodyLen: 5.12,
      bodyW: 2.30,
      hoodEyeY: 2.12,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    monster: {
      id: "monster",
      name: "Crusher 4x4",
      defaultColor: "#10b981",
      aeroNote: "Oversized 1.7m Monster Tires · Unstoppable Off-Road Climber (CdA 2.45)",
      stats: { speed: 66, accel: 84, grip: 84, aero: 18, drift: 88 },
      topSpeed: 64,
      nitroTopSpeed: 82,
      suspStiffness: 28,
      suspDamping: 6.2,
      suspTravel: 0.52,
      rollMult: 1.65,
      soundType: "diesel",
      enginePitch: 0.62,
      engineHarmonic: 0.42,
      wheelRadius: 0.86,
      wheelWidth: 0.62,
      wheelX: 1.38,
      wheelZ: 1.62,
      bodyLen: 4.82,
      bodyW: 2.46,
      hoodEyeY: 2.86,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
    },
    chiron: {
      id: "chiron",
      name: "Apex W16 Bolide",
      defaultColor: "#2563eb",
      aeroNote: "Quad-Turbo W16 Megacar · 510 km/h Active Airbrake (CdA 0.46)",
      stats: { speed: 100, accel: 99, grip: 96, aero: 95, drift: 62 },
      topSpeed: 122,
      nitroTopSpeed: 142,
      suspStiffness: 84,
      suspDamping: 13.8,
      suspTravel: 0.14,
      rollMult: 0.44,
      soundType: "v10",
      enginePitch: 1.44,
      engineHarmonic: 0.25,
      wheelRadius: 0.41,
      wheelWidth: 0.46,
      wheelX: 1.18,
      wheelZ: 1.46,
      bodyLen: 4.74,
      bodyW: 2.34,
      hoodEyeY: 1.32,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    jesko: {
      id: "jesko",
      name: "Valkyr Absolut",
      defaultColor: "#f8fafc",
      aeroNote: "Ultra-Low Drag Longtail · 545 km/h Twin-Fin Vmax Spec (CdA 0.38)",
      stats: { speed: 100, accel: 99, grip: 95, aero: 94, drift: 60 },
      topSpeed: 132,
      nitroTopSpeed: 151,
      suspStiffness: 86,
      suspDamping: 14.0,
      suspTravel: 0.13,
      rollMult: 0.42,
      soundType: "v10",
      enginePitch: 1.62,
      engineHarmonic: 0.20,
      wheelRadius: 0.40,
      wheelWidth: 0.45,
      wheelX: 1.17,
      wheelZ: 1.54,
      bodyLen: 5.04,
      bodyW: 2.28,
      hoodEyeY: 1.28,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    evhyper: {
      id: "evhyper",
      name: "Voltaria R-2000",
      defaultColor: "#06b6d4",
      aeroNote: "2,000hp Quad-Motor AWD EV · Sub-1.6s Launch & 520 km/h (CdA 0.42)",
      stats: { speed: 100, accel: 100, grip: 98, aero: 95, drift: 66 },
      topSpeed: 125,
      nitroTopSpeed: 144,
      suspStiffness: 84,
      suspDamping: 13.6,
      suspTravel: 0.14,
      rollMult: 0.46,
      soundType: "ev",
      enginePitch: 1.18,
      engineHarmonic: 0.14,
      wheelRadius: 0.41,
      wheelWidth: 0.44,
      wheelX: 1.16,
      wheelZ: 1.48,
      bodyLen: 4.82,
      bodyW: 2.30,
      hoodEyeY: 1.32,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    vision: {
      id: "vision",
      name: "Nebula GT-X",
      defaultColor: "#7c3aed",
      aeroNote: "Vision Le Mans Hyper-Proto · 565 km/h Ground-Effect Aero (CdA 0.36)",
      stats: { speed: 100, accel: 100, grip: 100, aero: 100, drift: 56 },
      topSpeed: 136,
      nitroTopSpeed: 157,
      suspStiffness: 94,
      suspDamping: 14.8,
      suspTravel: 0.11,
      rollMult: 0.34,
      soundType: "gp",
      enginePitch: 1.82,
      engineHarmonic: 0.19,
      wheelRadius: 0.39,
      wheelWidth: 0.46,
      wheelX: 1.16,
      wheelZ: 1.60,
      bodyLen: 5.06,
      bodyW: 2.28,
      hoodEyeY: 1.22,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    jetcar: {
      id: "jetcar",
      name: "Mach-Zero Thrust",
      defaultColor: "#f59e0b",
      aeroNote: "Turbine Land-Speed Record Car · 630 km/h Mach 0.51 Afterburner (CdA 0.34)",
      stats: { speed: 100, accel: 100, grip: 94, aero: 98, drift: 44 },
      topSpeed: 150,
      nitroTopSpeed: 175,
      suspStiffness: 96,
      suspDamping: 15.2,
      suspTravel: 0.10,
      rollMult: 0.28,
      soundType: "jetcar",
      enginePitch: 1.94,
      engineHarmonic: 0.16,
      wheelRadius: 0.40,
      wheelWidth: 0.42,
      wheelX: 1.18,
      wheelZ: 2.08,
      bodyLen: 6.18,
      bodyW: 2.16,
      hoodEyeY: 1.26,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
    },
    bushplane: {
      id: "bushplane",
      name: "Horizon SkyCub",
      defaultColor: "#f97316",
      aeroNote: "STOL Propeller Bush Plane · 90 km/h Takeoff · Space Climb / S Descend / A-D Bank",
      stats: { speed: 70, accel: 78, grip: 82, aero: 96, drift: 70 },
      topSpeed: 74,
      nitroTopSpeed: 96,
      suspStiffness: 52,
      suspDamping: 9.8,
      suspTravel: 0.28,
      rollMult: 0.85,
      soundType: "prop",
      enginePitch: 0.82,
      engineHarmonic: 0.36,
      wheelRadius: 0.42,
      wheelWidth: 0.34,
      wheelX: 1.15,
      wheelZ: 1.95,
      bodyLen: 7.4,
      bodyW: 1.9,
      hoodEyeY: 2.05,
      hasActiveAero: false,
      isPolice: false,
      isSixWheel: false,
      isAircraft: true,
      isTricycle: true,
      takeoffSpeedMs: 25,
      stallSpeedMs: 19,
      maxAlt: 650,
      climbRateMax: 28,
      bankMaxRad: 0.84,
    },
    fighterjet: {
      id: "fighterjet",
      name: "Apex F-22 Raptor",
      defaultColor: "#1e293b",
      aeroNote: "Supersonic Stealth Fighter · Mach 1.15 (1,420 km/h) · Space Climb / Shift Afterburner",
      stats: { speed: 100, accel: 100, grip: 94, aero: 100, drift: 82 },
      topSpeed: 310,
      nitroTopSpeed: 395,
      suspStiffness: 78,
      suspDamping: 13.5,
      suspTravel: 0.18,
      rollMult: 0.95,
      soundType: "fighter",
      enginePitch: 2.06,
      engineHarmonic: 0.14,
      wheelRadius: 0.38,
      wheelWidth: 0.30,
      wheelX: 1.38,
      wheelZ: 2.85,
      bodyLen: 10.6,
      bodyW: 2.6,
      hoodEyeY: 1.92,
      hasActiveAero: true,
      isPolice: false,
      isSixWheel: false,
      isAircraft: true,
      isTricycle: true,
      takeoffSpeedMs: 48,
      stallSpeedMs: 36,
      maxAlt: 650,
      climbRateMax: 54,
      bankMaxRad: 0.94,
    },
  };

  const PAINT_FINISHES = {
    gloss:    { name: "Gloss",       metalness: 0.24, roughness: 0.14, clearcoat: 1.0,  clearcoatRoughness: 0.045, envMult: 0.92, pearlShift: 0.0,  flake: 0.06 },
    metallic: { name: "Metallic",    metalness: 0.86, roughness: 0.13, clearcoat: 1.0,  clearcoatRoughness: 0.048, envMult: 1.05, pearlShift: 0.0,  flake: 0.34 },
    matte:    { name: "Matte",       metalness: 0.10, roughness: 0.84, clearcoat: 0.0,  clearcoatRoughness: 0.70,  envMult: 0.22, pearlShift: 0.0,  flake: 0.0 },
    satin:    { name: "Satin",       metalness: 0.48, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.32,  envMult: 0.62, pearlShift: 0.0,  flake: 0.14 },
    chrome:   { name: "Chrome",      metalness: 0.98, roughness: 0.05, clearcoat: 1.0,  clearcoatRoughness: 0.02,  envMult: 1.45, pearlShift: 0.0,  flake: 0.05 },
    pearl:    { name: "Pearlescent", metalness: 0.72, roughness: 0.12, clearcoat: 1.0,  clearcoatRoughness: 0.042, envMult: 1.18, pearlShift: 0.65, flake: 0.42 },
  };

  const LIVERY_DEFS = {
    clean:   { name: "Clean",          mode: 0.0 },
    dual:    { name: "Dual Stripes",   mode: 1.0 },
    center:  { name: "Center Stripe",  mode: 2.0 },
    twotone: { name: "Two-Tone Split", mode: 3.0 },
    side:    { name: "Side Flash",     mode: 4.0 },
  };

  const FACTORY_STYLES = {
    gt:         { color: "#e11d48", finish: "metallic", livery: "dual",    accent: "#f8fafc" },
    muscle:     { color: "#f97316", finish: "gloss",    livery: "dual",    accent: "#1e293b" },
    supercar:   { color: "#2563eb", finish: "pearl",    livery: "center",  accent: "#f8fafc" },
    formula:    { color: "#f59e0b", finish: "gloss",    livery: "side",    accent: "#1e293b" },
    lmp:        { color: "#f8fafc", finish: "gloss",    livery: "dual",    accent: "#e11d48" },
    gt3:        { color: "#10b981", finish: "satin",    livery: "side",    accent: "#f59e0b" },
    drift:      { color: "#7c3aed", finish: "pearl",    livery: "side",    accent: "#ec4899" },
    rally:      { color: "#2563eb", finish: "metallic", livery: "side",    accent: "#f59e0b" },
    ev:         { color: "#06b6d4", finish: "pearl",    livery: "twotone", accent: "#1e293b" },
    buggy:      { color: "#f97316", finish: "matte",    livery: "clean",   accent: "#1e293b" },
    suv:        { color: "#10b981", finish: "matte",    livery: "twotone", accent: "#1e293b" },
    police:     { color: "#1e293b", finish: "gloss",    livery: "clean",   accent: "#f8fafc" },
    truck:      { color: "#e11d48", finish: "metallic", livery: "dual",    accent: "#f59e0b" },
    hyper:      { color: "#ec4899", finish: "pearl",    livery: "center",  accent: "#06b6d4" },
    jdm:        { color: "#f8fafc", finish: "pearl",    livery: "side",    accent: "#e11d48" },
    classic:    { color: "#e11d48", finish: "gloss",    livery: "center",  accent: "#f8fafc" },
    cybertruck: { color: "#f8fafc", finish: "chrome",   livery: "clean",   accent: "#1e293b" },
    pickup:     { color: "#f97316", finish: "satin",    livery: "twotone", accent: "#1e293b" },
    monster:    { color: "#7c3aed", finish: "metallic", livery: "side",    accent: "#f59e0b" },
    chiron:     { color: "#2563eb", finish: "metallic", livery: "twotone", accent: "#1e293b" },
    jesko:      { color: "#f8fafc", finish: "pearl",    livery: "center",  accent: "#f97316" },
    evhyper:    { color: "#06b6d4", finish: "chrome",   livery: "side",    accent: "#f8fafc" },
    vision:     { color: "#7c3aed", finish: "pearl",    livery: "center",  accent: "#06b6d4" },
    jetcar:     { color: "#f59e0b", finish: "chrome",   livery: "dual",    accent: "#e11d48" },
    bushplane:  { color: "#f97316", finish: "gloss",    livery: "side",    accent: "#f8fafc" },
    fighterjet: { color: "#1e293b", finish: "matte",    livery: "clean",   accent: "#38bdf8" },
  };

  const CAR_SHADER_METRICS = {
    gt:       { twoToneY: 0.78, dirtBaseY: 0.34, dirtHeight: 0.70 },
    muscle:   { twoToneY: 0.86, dirtBaseY: 0.36, dirtHeight: 0.72 },
    supercar: { twoToneY: 0.72, dirtBaseY: 0.30, dirtHeight: 0.65 },
    formula:  { twoToneY: 0.72, dirtBaseY: 0.28, dirtHeight: 0.62 },
    lmp:      { twoToneY: 0.71, dirtBaseY: 0.30, dirtHeight: 0.65 },
    gt3:      { twoToneY: 0.77, dirtBaseY: 0.32, dirtHeight: 0.70 },
    drift:    { twoToneY: 0.77, dirtBaseY: 0.32, dirtHeight: 0.70 },
    rally:    { twoToneY: 0.92, dirtBaseY: 0.34, dirtHeight: 0.78 },
    ev:       { twoToneY: 0.88, dirtBaseY: 0.34, dirtHeight: 0.72 },
    buggy:    { twoToneY: 0.80, dirtBaseY: 0.44, dirtHeight: 0.82 },
    suv:      { twoToneY: 1.24, dirtBaseY: 0.46, dirtHeight: 1.05 },
    police:     { twoToneY: 0.83, dirtBaseY: 0.35, dirtHeight: 0.72 },
    truck:      { twoToneY: 2.06, dirtBaseY: 0.50, dirtHeight: 1.35 },
    hyper:      { twoToneY: 0.70, dirtBaseY: 0.28, dirtHeight: 0.64 },
    jdm:        { twoToneY: 0.80, dirtBaseY: 0.34, dirtHeight: 0.70 },
    classic:    { twoToneY: 0.82, dirtBaseY: 0.34, dirtHeight: 0.70 },
    cybertruck: { twoToneY: 1.28, dirtBaseY: 0.46, dirtHeight: 1.05 },
    pickup:     { twoToneY: 1.34, dirtBaseY: 0.48, dirtHeight: 1.10 },
    monster:    { twoToneY: 1.84, dirtBaseY: 0.72, dirtHeight: 1.45 },
    chiron:     { twoToneY: 0.74, dirtBaseY: 0.28, dirtHeight: 0.64 },
    jesko:      { twoToneY: 0.68, dirtBaseY: 0.28, dirtHeight: 0.62 },
    evhyper:    { twoToneY: 0.70, dirtBaseY: 0.28, dirtHeight: 0.64 },
    vision:     { twoToneY: 0.68, dirtBaseY: 0.26, dirtHeight: 0.60 },
    jetcar:     { twoToneY: 0.72, dirtBaseY: 0.26, dirtHeight: 0.62 },
    bushplane:  { twoToneY: 1.05, dirtBaseY: 0.36, dirtHeight: 0.72 },
    fighterjet: { twoToneY: 0.88, dirtBaseY: 0.30, dirtHeight: 0.58 },
  };

  // --- Persistent Player Profile (localStorage) ---
  const PROFILE_KEY = "vc3d_profile_v1";

  function sanitizeCarProfile(carId, raw) {
    const sp = VEHICLE_SPECS[carId] || VEHICLE_SPECS.gt;
    const src = raw && typeof raw === "object" ? raw : {};
    const validColor = (v, def) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : def);
    const num = (v, def = 0) => (typeof v === "number" && isFinite(v) && v >= 0 ? v : def);
    let bestSectors = null;
    if (Array.isArray(src.bestSectors) && src.bestSectors.length === 3) {
      bestSectors = src.bestSectors.map((v) => (typeof v === "number" && isFinite(v) && v > 0 ? v : null));
    }
    const fs = FACTORY_STYLES[carId] || { color: sp.defaultColor, finish: "metallic", livery: "clean", accent: "#f8fafc" };
    return {
      odometerKm: num(src.odometerKm, 0),
      topSpeedKmh: num(src.topSpeedKmh, 0),
      bestLapSec: typeof src.bestLapSec === "number" && isFinite(src.bestLapSec) && src.bestLapSec > 0 ? src.bestLapSec : null,
      bestSectors,
      paintHex: validColor(src.paintHex, fs.color || sp.defaultColor),
      finishId: typeof src.finishId === "string" && Object.prototype.hasOwnProperty.call(PAINT_FINISHES, src.finishId) ? src.finishId : fs.finish,
      liveryId: typeof src.liveryId === "string" && Object.prototype.hasOwnProperty.call(LIVERY_DEFS, src.liveryId) ? src.liveryId : fs.livery,
      accentHex: validColor(src.accentHex, fs.accent),
      dirtLevel: THREE.MathUtils.clamp(num(src.dirtLevel, 0), 0, 1),
    };
  }

  const TIRE_COMPOUNDS = {
    soft:    { id: "soft",    name: "SOFT SLICKS",    short: "SOFT", dryGrip: 1.14, wetGrip: 0.78, offroadGrip: 0.80, wearMult: 1.75, color: "#ef4444", hex: 0xef4444 },
    medium:  { id: "medium",  name: "MEDIUM SPORT",   short: "MED",  dryGrip: 1.05, wetGrip: 0.96, offroadGrip: 0.92, wearMult: 1.00, color: "#facc15", hex: 0xfacc15 },
    hard:    { id: "hard",    name: "HARD ENDURANCE", short: "HARD", dryGrip: 0.96, wetGrip: 0.94, offroadGrip: 0.90, wearMult: 0.55, color: "#f8fafc", hex: 0xf8fafc },
    inter:   { id: "inter",   name: "INTER WET",      short: "WET",  dryGrip: 0.98, wetGrip: 1.28, offroadGrip: 1.04, wearMult: 1.15, color: "#22c55e", hex: 0x22c55e },
    offroad: { id: "offroad", name: "OFF-ROAD RALLY", short: "A/T",  dryGrip: 0.92, wetGrip: 1.08, offroadGrip: 1.34, wearMult: 0.65, color: "#f97316", hex: 0xf97316 },
  };

  const VALID_SPEEDO_IDS = [
    "modern", "analog", "cyber", "f1", "retro", "minimal",
    "gtpro", "hyperdash", "fighter", "tracklab",
    "megacar", "dynopro", "endurance", "holo3d",
    "sportint", "rallypro", "f1expert",
    "airint", "airpro", "airexpert",
  ];

  function createDefaultGuiConfig() {
    return {
      accentHex: "#38bdf8",
      glass: "dark",
      hudScale: 100,
      opacity: 84,
      blur: 12,
      speedoScale: 100,
      minimapSize: 196,
      minimapShape: "square",
      vis: {
        brand: true,
        toolbar: true,
        compactToolbar: typeof window !== "undefined" && ((window.HorizonControls && window.HorizonControls.isTouchDevice) || window.innerWidth <= 820),
        minimap: true,
        coords: true,
        speedo: true,
        fps: true,
        banners: true,
      },
      positions: {},
    };
  }

  function sanitizeGuiConfig(raw) {
    const def = createDefaultGuiConfig();
    if (!raw || typeof raw !== "object") return def;
    const hexOk = (v) => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
    const clampN = (v, lo, hi, fb) => (typeof v === "number" && isFinite(v) ? THREE.MathUtils.clamp(v, lo, hi) : fb);
    const out = {
      accentHex: hexOk(raw.accentHex) ? raw.accentHex : def.accentHex,
      glass: ["dark", "frosted", "oled", "clear"].includes(raw.glass) ? raw.glass : def.glass,
      hudScale: clampN(raw.hudScale, 75, 125, def.hudScale),
      opacity: clampN(raw.opacity, 20, 100, def.opacity),
      blur: clampN(raw.blur, 0, 18, def.blur),
      speedoScale: clampN(raw.speedoScale, 75, 135, def.speedoScale),
      minimapSize: clampN(raw.minimapSize, 140, 260, def.minimapSize),
      minimapShape: raw.minimapShape === "circle" ? "circle" : "square",
      vis: { ...def.vis },
      positions: {},
    };
    if (raw.vis && typeof raw.vis === "object") {
      Object.keys(def.vis).forEach((k) => {
        if (typeof raw.vis[k] === "boolean") out.vis[k] = raw.vis[k];
      });
    }
    if (raw.positions && typeof raw.positions === "object") {
      ["brand-card", "minimap-panel", "telemetry-panel", "gps-bar", "circuit-hud"].forEach((id) => {
        const p = raw.positions[id];
        if (p && typeof p.x === "number" && typeof p.y === "number" && isFinite(p.x) && isFinite(p.y)) {
          out.positions[id] = { x: THREE.MathUtils.clamp(p.x, -1600, 1600), y: THREE.MathUtils.clamp(p.y, -1200, 1200) };
        }
      });
    }
    return out;
  }

  function loadProfile() {
    const fallback = {
      activeCarId: "gt",
      transmission: "AUTO",
      rtLevelIdx: 2,
      fpsModeIdx: 1,
      dynamicCycle: false,
      speedoStyle: "modern",
      carSpeedoStyle: "modern",
      airSpeedoStyle: "airpro",
      autoSwitchAirSpeedo: true,
      tireDegEnabled: true,
      tireDegRate: 1,
      tireCompound: "medium",
      speedTrapRecords: {},
      speedUnit: "KM/H",
      guiConfig: createDefaultGuiConfig(),
      cars: {},
    };
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;
      const cleanCars = {};
      if (parsed.cars && typeof parsed.cars === "object" && !Array.isArray(parsed.cars)) {
        Object.keys(parsed.cars).forEach((cid) => {
          if (VEHICLE_SPECS[cid]) cleanCars[cid] = sanitizeCarProfile(cid, parsed.cars[cid]);
        });
      }
      return {
        activeCarId: VEHICLE_SPECS[parsed.activeCarId] ? parsed.activeCarId : "gt",
        transmission: parsed.transmission === "MANUAL" ? "MANUAL" : "AUTO",
        rtLevelIdx: Number.isInteger(parsed.rtLevelIdx) ? THREE.MathUtils.clamp(parsed.rtLevelIdx, 0, RT_PRESETS.length - 1) : ((window.HorizonControls && window.HorizonControls.isTouchDevice) ? 1 : 2),
        fpsModeIdx: Number.isInteger(parsed.fpsModeIdx) ? THREE.MathUtils.clamp(parsed.fpsModeIdx, 0, FPS_MODES.length - 1) : 1,
        dynamicCycle: Boolean(parsed.dynamicCycle),
        speedoStyle: VALID_SPEEDO_IDS.includes(parsed.speedoStyle) ? parsed.speedoStyle : "modern",
        carSpeedoStyle: VALID_SPEEDO_IDS.includes(parsed.carSpeedoStyle) ? parsed.carSpeedoStyle : "modern",
        airSpeedoStyle: VALID_SPEEDO_IDS.includes(parsed.airSpeedoStyle) ? parsed.airSpeedoStyle : "airpro",
        autoSwitchAirSpeedo: parsed.autoSwitchAirSpeedo !== undefined ? Boolean(parsed.autoSwitchAirSpeedo) : true,
        tireDegEnabled: parsed.tireDegEnabled !== undefined ? Boolean(parsed.tireDegEnabled) : true,
        tireDegRate: [1, 2, 4].includes(parsed.tireDegRate) ? parsed.tireDegRate : 1,
        tireCompound: Object.prototype.hasOwnProperty.call(TIRE_COMPOUNDS, parsed.tireCompound) ? parsed.tireCompound : "medium",
        speedTrapRecords: parsed.speedTrapRecords && typeof parsed.speedTrapRecords === "object" && !Array.isArray(parsed.speedTrapRecords) ? parsed.speedTrapRecords : {},
        speedUnit: parsed.speedUnit === "MPH" ? "MPH" : parsed.speedUnit === "KTS" ? "KTS" : "KM/H",
        guiConfig: sanitizeGuiConfig(parsed.guiConfig),
        cars: cleanCars,
      };
    } catch (_) {
      return fallback;
    }
  }

  const profileStore = loadProfile();
  let profileSaveTimer = 0;
  let profileDirty = false;

  function getCarProfile(carId) {
    if (!profileStore.cars[carId]) {
      profileStore.cars[carId] = sanitizeCarProfile(carId, null);
    }
    return profileStore.cars[carId];
  }

  function saveProfile() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profileStore));
      profileDirty = false;
    } catch (_) {}
  }

  let activeCarId = "gt";
  let activeSpec = VEHICLE_SPECS.gt;
  let activePaintHex = "#e11d48";
  let activeFinishId = "metallic";
  let activeLiveryId = "clean";
  let activeAccentHex = "#f8fafc";
  let sirenActive = false;

  const carGroup = new THREE.Group();
  const carBodyGroup = new THREE.Group();
  carGroup.add(carBodyGroup);
  scene.add(carGroup);

  const bodyShaderUniforms = {
    uBodyInvMatrix: { value: new THREE.Matrix4() },
    uLiveryMode:    { value: 0.0 },
    uLiveryColor:   { value: new THREE.Color(activeAccentHex) },
    uTwoToneY:      { value: 0.78 },
    uWheelZ:        { value: 1.38 },
    uCarDirt:       { value: 0.0 },
    uDirtBaseY:     { value: 0.34 },
    uDirtHeight:    { value: 0.70 },
    uPearlShift:    { value: 0.0 },
    uPearlColor:    { value: new THREE.Color(0x38bdf8) },
    uFlakeStrength: { value: 0.34 },
  };

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: activePaintHex,
    metalness: 0.86,
    roughness: 0.13,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMap: cubeRenderTarget.texture,
    envMapIntensity: 2.0,
  });

  bodyMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bodyShaderUniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform mat4 uBodyInvMatrix;
        varying vec3 vCarLocalPos;
        varying vec3 vCarLocalNormal;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 _vcWorldPos = modelMatrix * vec4( transformed, 1.0 );
        vCarLocalPos = ( uBodyInvMatrix * _vcWorldPos ).xyz;
        vec3 _rawCarN = mat3( uBodyInvMatrix ) * ( mat3( modelMatrix ) * objectNormal );
        vCarLocalNormal = length( _rawCarN ) > 1e-5 ? normalize( _rawCarN ) : vec3( 0.0, 1.0, 0.0 );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uLiveryMode;
        uniform vec3 uLiveryColor;
        uniform float uTwoToneY;
        uniform float uWheelZ;
        uniform float uCarDirt;
        uniform float uDirtBaseY;
        uniform float uDirtHeight;
        uniform float uPearlShift;
        uniform vec3 uPearlColor;
        uniform float uFlakeStrength;
        varying vec3 vCarLocalPos;
        varying vec3 vCarLocalNormal;

        float _vcHash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        float _vcNoise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(_vcHash21(i), _vcHash21(i + vec2(1.0, 0.0)), f.x),
            mix(_vcHash21(i + vec2(0.0, 1.0)), _vcHash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        // 1) Pearlescent grazing-angle iridescent color shift
        if (uPearlShift > 0.01) {
          #ifndef FLAT_SHADED
            float _ndv = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
          #else
            float _ndv = 0.5;
          #endif
          float _pearlMix = pow(1.0 - _ndv, 2.0) * uPearlShift;
          diffuseColor.rgb = mix(diffuseColor.rgb, uPearlColor, _pearlMix);
        }

        // 2) Object-space racing liveries (zero z-fighting across all 13 vehicles)
        float _livMask = 0.0;
        float _ax = abs(vCarLocalPos.x);
        if (uLiveryMode > 0.5 && uLiveryMode < 1.5) {
          // Dual classic racing stripes
          _livMask = smoothstep(0.055, 0.068, _ax) * (1.0 - smoothstep(0.275, 0.288, _ax));
          _livMask *= smoothstep(-0.25, 0.25, vCarLocalNormal.y + abs(vCarLocalNormal.z) * 0.75);
        } else if (uLiveryMode >= 1.5 && uLiveryMode < 2.5) {
          // Wide center stripe + twin crisp pinstripes
          float _cMain = 1.0 - smoothstep(0.205, 0.218, _ax);
          float _cPin = smoothstep(0.268, 0.278, _ax) * (1.0 - smoothstep(0.312, 0.322, _ax));
          _livMask = max(_cMain, _cPin) * smoothstep(-0.25, 0.25, vCarLocalNormal.y + abs(vCarLocalNormal.z) * 0.75);
        } else if (uLiveryMode >= 2.5 && uLiveryMode < 3.5) {
          // Two-Tone upper body split
          _livMask = smoothstep(uTwoToneY - 0.018, uTwoToneY + 0.018, vCarLocalPos.y);
        } else if (uLiveryMode >= 3.5) {
          // Side beltline flash stripe
          float _sideFace = smoothstep(0.42, 0.72, abs(vCarLocalNormal.x));
          float _bandCenter = uDirtBaseY + 0.22 + vCarLocalPos.z * 0.028;
          float _sideBand = 1.0 - smoothstep(0.075, 0.092, abs(vCarLocalPos.y - _bandCenter));
          _livMask = _sideFace * _sideBand;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, uLiveryColor, _livMask);

        // 3) Procedural lower-body & wheel-arch mud/dirt splatter
        float _carDirtMask = 0.0;
        if (uCarDirt > 0.01) {
          float _hFrac = clamp((vCarLocalPos.y - uDirtBaseY) / max(0.25, uDirtHeight), 0.0, 1.0);
          float _nCoarse = _vcNoise2D(vec2(vCarLocalPos.x * 2.6 + vCarLocalPos.z * 2.1, vCarLocalPos.y * 3.1 - vCarLocalPos.z * 1.4) + vec2(1.7, 3.1));
          float _nSpeck = _vcNoise2D(vec2(vCarLocalPos.x * 9.8 - vCarLocalPos.z * 7.4, vCarLocalPos.y * 10.6 + vCarLocalPos.z * 6.2) + vec2(5.3, 7.7));
          float _rearDust = smoothstep(0.35, 1.9, vCarLocalPos.z) * 0.26;
          float _archF = exp(-abs(vCarLocalPos.z + uWheelZ) * 1.9);
          float _archR = exp(-abs(vCarLocalPos.z - uWheelZ) * 1.9);
          float _wheelKick = max(_archF, _archR) * 0.30 * (1.0 - _hFrac * 0.6);
          float _dirtField = (1.0 - _hFrac) * 0.85 + _wheelKick + _rearDust + (_nCoarse * 0.42 + _nSpeck * 0.22 - 0.24);
          float _thresh = mix(1.12, 0.14, uCarDirt);
          _carDirtMask = smoothstep(_thresh - 0.18, _thresh + 0.22, _dirtField) * smoothstep(0.01, 0.10, uCarDirt) * 0.92;
          vec3 _mudCol = mix(vec3(0.30, 0.23, 0.16), vec3(0.46, 0.38, 0.28), _nSpeck);
          diffuseColor.rgb = mix(diffuseColor.rgb, _mudCol, _carDirtMask);
        }

        float _paintFlake = 0.5;
        if (uFlakeStrength > 0.01 && _carDirtMask < 0.55) {
          _paintFlake = _vcHash21(floor(vCarLocalPos.xz * 135.0 + vec2(vCarLocalPos.y * 135.0, -vCarLocalPos.y * 71.0)));
          float _glint = smoothstep(0.76, 0.99, _paintFlake) * uFlakeStrength * 0.18 * (1.0 - _carDirtMask);
          diffuseColor.rgb += diffuseColor.rgb * _glint + vec3(0.05, 0.06, 0.07) * _glint;
        }`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (_paintFlake - 0.5) * 0.045 * uFlakeStrength, 0.03, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.94, _carDirtMask);`
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.04, _carDirtMask);`
      );
  };
  bodyMat.customProgramCacheKey = () => "vc3d_car_paint_v2";

  function computePearlShiftColor(hex) {
    const c = new THREE.Color(hex);
    const hsl = {};
    c.getHSL(hsl);
    const shifted = new THREE.Color().setHSL((hsl.h + 0.18) % 1.0, Math.max(0.55, hsl.s), Math.min(0.68, Math.max(0.36, hsl.l + 0.08)));
    return shifted;
  }

  function applyPaintFinish() {
    const rt = RT_PRESETS[rtLevelIdx];
    const fin = PAINT_FINISHES[activeFinishId] || PAINT_FINISHES.metallic;

    const prevCoatOn = bodyMat.clearcoat > 0.01;
    const prevEnvOn = Boolean(bodyMat.envMap);
    bodyMat.envMap = rt.enabled ? cubeRenderTarget.texture : null;
    bodyMat.metalness = rt.enabled ? fin.metalness : fin.metalness * 0.45;
    bodyMat.roughness = rt.enabled ? fin.roughness : Math.max(0.38, fin.roughness);
    bodyMat.clearcoat = rt.enabled ? fin.clearcoat : 0.0;
    bodyMat.clearcoatRoughness = fin.clearcoatRoughness;
    bodyMat.envMapIntensity = rt.enabled ? rt.carEnv * fin.envMult : 0.0;
    bodyShaderUniforms.uPearlShift.value = fin.pearlShift;
    bodyShaderUniforms.uPearlColor.value.copy(computePearlShiftColor(activePaintHex));
    bodyShaderUniforms.uFlakeStrength.value = rt.enabled ? (fin.flake || 0.0) : 0.0;

    const nextCoatOn = bodyMat.clearcoat > 0.01;
    if (prevCoatOn !== nextCoatOn || prevEnvOn !== Boolean(bodyMat.envMap)) {
      bodyMat.needsUpdate = true;
    }
  }

  const secondaryWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.38,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMap: cubeRenderTarget.texture,
    envMapIntensity: 1.65,
  });

  const cabinMat = new THREE.MeshPhysicalMaterial({
    color: 0x080d1a,
    metalness: 0.94,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMap: cubeRenderTarget.texture,
    envMapIntensity: 2.2,
  });

  const trimMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.55, roughness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.96,
    roughness: 0.1,
    envMap: cubeRenderTarget.texture,
    envMapIntensity: 1.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1218, roughness: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 3.4 });
  const evCyanGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 3.4 });
  const brakeLightMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff1e1e, emissiveIntensity: 0.7 });
  const softBeamMat = createSoftBeamMaterial(0xfff5d6, 0.075);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });

  let wheelMeshes = [];
  let wheelDebrisGroups = [];
  let compoundStripeMat = null;
  let wheelPivots = [];
  let wheelIsRear = [];
  let frontWheelPivots = [];
  let volumetricBeams = [];
  let flames = [];
  let headSpot = null;
  let rearGlowLight = null;
  let policeLightbar = null;
  let activeWingPivot = null;
  let propellerPivot = null;
  let aircraftParts = null;
  let cockpitGroup = null;
  let steeringWheelPivot = null;
  let cockpitRpmFill = null;
  let cockpitEye = { x: -0.34, y: 1.18, z: 0.05 };
  let cockpitHideMeshes = [];
  const SHARED_CAR_MATS = new Set([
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
  ]);

  function clearGroup(grp) {
    grp.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === "function") {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !SHARED_CAR_MATS.has(m) && typeof m.dispose === "function") {
            m.dispose();
          }
        });
      }
    });
    while (grp.children.length > 0) grp.remove(grp.children[0]);
  }

  function rebuildPlayerCarModel(carId) {
    activeCarId = carId;
    activeSpec = VEHICLE_SPECS[carId];

    clearGroup(carBodyGroup);
    wheelPivots.forEach((p) => {
      clearGroup(p);
      carGroup.remove(p);
    });

    const sp = activeSpec;
    world.setRoadUniform("uCarHalfW", sp.bodyW * 0.5);
    world.setRoadUniform("uCarHalfL", sp.bodyLen * 0.5);

    const built = window.HorizonCars.buildPlayerVehicle(
      carId,
      sp,
      {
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
      },
      carGroup,
      carBodyGroup
    );

    wheelPivots = built.wheelPivots;
    wheelMeshes = built.wheelMeshes;
    if (window._prevExtraDisposeMats) { window._prevExtraDisposeMats.forEach((m) => { if (m && m.dispose) m.dispose(); }); }
    window._prevExtraDisposeMats = built.extraDisposeMats || null;
    wheelDebrisGroups = built.wheelDebrisGroups || [];
    compoundStripeMat = built.compoundStripeMat || null;
    if (compoundStripeMat) {
      const tc = TIRE_COMPOUNDS[profileStore.tireCompound] || TIRE_COMPOUNDS.medium;
      compoundStripeMat.color.setHex(tc.hex);
      compoundStripeMat.emissive.setHex(tc.hex);
    }
    wheelIsRear = built.wheelIsRear;
    frontWheelPivots = built.frontWheelPivots;
    volumetricBeams = built.volumetricBeams;
    flames = built.flames;
    headSpot = built.headSpot;
    rearGlowLight = built.rearGlowLight;
    policeLightbar = built.policeLightbar;
    activeWingPivot = built.activeWingPivot;
    propellerPivot = built.propellerPivot || null;
    aircraftParts = built.aircraftParts || null;
    cockpitGroup = built.cockpitGroup || null;
    steeringWheelPivot = built.steeringWheelPivot || null;
    cockpitRpmFill = built.cockpitRpmFill || null;
    cockpitEye = built.cockpitEye || { x: -0.34, y: sp.hoodEyeY - 0.16, z: 0.05 };
    cockpitHideMeshes = built.cockpitHideMeshes || [];

    const carLabel = document.getElementById("active-car-label");
    if (carLabel) carLabel.textContent = sp.name.toUpperCase();

    const sirenBtn = document.getElementById("btn-siren");
    if (sirenBtn) {
      sirenBtn.classList.toggle("hidden", !sp.isPolice);
      if (!sp.isPolice && sirenActive) {
        sirenActive = false;
        sirenBtn.classList.remove("siren-on");
        const sLbl = document.getElementById("siren-label");
        if (sLbl) sLbl.textContent = "OFF";
      }
    }

    const touchHb = document.getElementById("touch-handbrake");
    if (touchHb) {
      touchHb.textContent = sp.isAircraft ? "CLIMB" : "DRIFT";
    }
    const touchFlaps = document.getElementById("touch-flaps");
    if (touchFlaps) touchFlaps.classList.toggle("hidden", !sp.isAircraft);
    const touchGear = document.getElementById("touch-gear");
    if (touchGear) touchGear.classList.toggle("hidden", !sp.isAircraft);
  }

  // Persistent Tire Skidmarks Ring Buffer
  const MAX_SKIDS = 420;
  const skidGroup = new THREE.Group();
  scene.add(skidGroup);
  const skidGeo = new THREE.PlaneGeometry(0.32, 1.0);
  skidGeo.rotateX(-Math.PI / 2);
  const skidDryMat = new THREE.MeshBasicMaterial({
    color: 0x090b10,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const skidWetMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const skidPool = [];
  for (let i = 0; i < MAX_SKIDS; i++) {
    const m = new THREE.Mesh(skidGeo, skidDryMat);
    m.visible = false;
    skidGroup.add(m);
    skidPool.push(m);
  }
  let skidIdx = 0;
  const prevSkidPos = [null, null];

  function resetSkidRibbon() {
    prevSkidPos[0] = null;
    prevSkidPos[1] = null;
  }

  function updateSkidRibbon(wheelIdx, x, y, z, heading, isWet) {
    const surf = world.sampleSurface(x, z, y + 1.5, heading);
    if (!surf.onRoad || surf.overWater) {
      prevSkidPos[wheelIdx] = null;
      return;
    }

    const curY = surf.height;
    const prev = prevSkidPos[wheelIdx];
    if (!prev) {
      prevSkidPos[wheelIdx] = { x, y: curY, z };
      return;
    }

    const dx = x - prev.x;
    const dy = curY - prev.y;
    const dz = z - prev.z;
    const horizDist = Math.hypot(dx, dz);

    if (horizDist > 6.0 || Math.abs(dy) > 1.5) {
      prevSkidPos[wheelIdx] = { x, y: curY, z };
      return;
    }
    if (horizDist < 0.45) return;

    const segLen = Math.hypot(horizDist, dy) + 0.06;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, horizDist);

    const m = skidPool[skidIdx];
    skidIdx = (skidIdx + 1) % MAX_SKIDS;
    m.position.set((prev.x + x) * 0.5, (prev.y + curY) * 0.5 + 0.064, (prev.z + z) * 0.5);
    m.rotation.set(pitch, yaw, 0, "YXZ");
    m.scale.set(1, 1, segLen);
    const nextMat = isWet ? skidWetMat : skidDryMat;
    if (m.material !== nextMat) m.material = nextMat;
    m.visible = true;

    prevSkidPos[wheelIdx] = { x, y: curY, z };
  }

  // Live 14-Slot Car-to-Puddle Wake & Wet Tire Track Shader Trail Ring Buffer
  const MAX_WATER_TRAILS = 14;
  const trailPosArr = Array.from({ length: MAX_WATER_TRAILS }, () => new THREE.Vector4(0, 0, 0, -999));
  const trailMetaArr = Array.from({ length: MAX_WATER_TRAILS }, () => new THREE.Vector4(1.0, 1.4, 0, 0));
  let trailCursor = 0;
  let trailDistAccum = 0;
  let lastTrailStampTime = -999;

  function stampWaterTrail(x, z, heading, trackHalfW, stampHalfL, wakeStrength, wetTrackStrength, timeSec) {
    trailPosArr[trailCursor].set(x, z, heading, timeSec);
    trailMetaArr[trailCursor].set(trackHalfW, stampHalfL, wakeStrength, wetTrackStrength);
    trailCursor = (trailCursor + 1) % MAX_WATER_TRAILS;
    lastTrailStampTime = timeSec;
    world.setRoadUniform("uHasTrails", 1.0);
    world.setRoadUniform("uTrailPos", trailPosArr);
    world.setRoadUniform("uTrailMeta", trailMetaArr);
  }

  function clearWaterTrails() {
    for (let i = 0; i < MAX_WATER_TRAILS; i++) {
      trailPosArr[i].set(0, 0, 0, -999);
      trailMetaArr[i].set(1.0, 1.4, 0, 0);
    }
    trailDistAccum = 0;
    lastTrailStampTime = -999;
    world.setRoadUniform("uHasTrails", 0.0);
    world.setRoadUniform("uTrailPos", trailPosArr);
    world.setRoadUniform("uTrailMeta", trailMetaArr);
  }

  // Soft Feathered Mist, Tire Smoke & Fine Puddle Spray Sprites
  const mistTexture = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, "rgba(255, 255, 255, 0.85)");
    g.addColorStop(0.35, "rgba(240, 248, 255, 0.42)");
    g.addColorStop(0.7, "rgba(220, 236, 255, 0.10)");
    g.addColorStop(1.0, "rgba(220, 236, 255, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  const particlePool = [];
  for (let i = 0; i < 120; i++) {
    const mat = new THREE.SpriteMaterial({
      map: mistTexture,
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    scene.add(sp);
    particlePool.push({ mesh: sp, life: 0, maxLife: 0.5, vx: 0, vy: 0, vz: 0, gravity: 0, grow: 1.6, baseAlpha: 0.35 });
  }
  let particleIdx = 0;

  function getMistTint(baseHex) {
    return activeTimeState.nightMix > 0.65 ? 0x64748b : baseHex;
  }

  function spawnParticle(x, y, z, mode) {
    const p = particlePool[particleIdx];
    particleIdx = (particleIdx + 1) % particlePool.length;
    p.mesh.material.map = mistTexture;
    p.mesh.position.set(x, y, z);
    p.mesh.visible = true;

    if (mode === "splash") {
      p.mesh.material.color.setHex(getMistTint(0xdbeafe));
      p.baseAlpha = 0.42;
      p.baseScale = 0.95;
      p.mesh.scale.setScalar(p.baseScale);
      p.maxLife = 0.46;
      p.life = p.maxLife;
      p.vx = (Math.random() - 0.5) * 5.2;
      p.vy = 2.6 + Math.random() * 3.4;
      p.vz = (Math.random() - 0.5) * 5.2;
      p.gravity = 15.0;
      p.grow = 1.1;
    } else if (mode === "grass" || mode === "soil") {
      const isSoil = mode === "soil";
      p.mesh.material.color.setHex(getMistTint(isSoil ? 0x5c4028 : Math.random() < 0.5 ? 0x4d8b28 : 0x65a30d));
      p.baseAlpha = 0.85;
      p.baseScale = isSoil ? 0.34 : 0.42;
      p.mesh.scale.setScalar(p.baseScale);
      p.maxLife = 0.52 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.vx = (Math.random() - 0.5) * 3.8;
      p.vy = 2.0 + Math.random() * 3.2;
      p.vz = (Math.random() - 0.5) * 3.8;
      p.gravity = 16.5;
      p.grow = 0.35;
    } else if (mode === "vortex") {
      p.mesh.material.color.setHex(getMistTint(0xf1f5f9));
      p.baseAlpha = 0.26;
      p.baseScale = 0.65;
      p.mesh.scale.setScalar(p.baseScale);
      p.maxLife = 0.72;
      p.life = p.maxLife;
      p.vx = (Math.random() - 0.5) * 0.6;
      p.vy = (Math.random() - 0.5) * 0.4;
      p.vz = (Math.random() - 0.5) * 0.6;
      p.gravity = 0.0;
      p.grow = 2.1;
    } else if (mode === "spray") {
      p.mesh.material.color.setHex(getMistTint(0xcbd5e1));
      p.baseAlpha = 0.22;
      p.baseScale = 0.85;
      p.mesh.scale.setScalar(p.baseScale);
      p.maxLife = 0.36;
      p.life = p.maxLife;
      p.vx = (Math.random() - 0.5) * 1.6;
      p.vy = 0.9 + Math.random() * 0.9;
      p.vz = (Math.random() - 0.5) * 1.6;
      p.gravity = 4.2;
      p.grow = 1.45;
    } else {
      p.mesh.material.color.setHex(getMistTint(0xe2e8f0));
      p.baseAlpha = 0.34;
      p.baseScale = 1.0;
      p.mesh.scale.setScalar(p.baseScale);
      p.maxLife = 0.62;
      p.life = p.maxLife;
      p.vx = (Math.random() - 0.5) * 1.2;
      p.vy = 1.0 + Math.random() * 0.9;
      p.vz = (Math.random() - 0.5) * 1.2;
      p.gravity = 0.0;
      p.grow = 1.9;
    }
  }

  // --- Realistic Liquid Splash Curtain Sheets + 320 Ballistic Water Droplets ---
  const splashSheetTex = (() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);

    // Translucent curved fan of water spray with wispy feathered fingers
    const grad = ctx.createRadialGradient(64, 92, 6, 64, 68, 58);
    grad.addColorStop(0.0, "rgba(245, 252, 255, 0.82)");
    grad.addColorStop(0.42, "rgba(220, 238, 250, 0.48)");
    grad.addColorStop(0.75, "rgba(195, 222, 240, 0.16)");
    grad.addColorStop(1.0, "rgba(195, 222, 240, 0.0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(64, 72, 54, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Organic fine spray droplets & liquid streaks breaking off the top edge
    for (let i = 0; i < 65; i++) {
      const ang = -Math.PI * 0.12 - Math.random() * Math.PI * 0.76;
      const dist = 26 + Math.random() * 34;
      const px = 64 + Math.cos(ang) * dist;
      const py = 86 + Math.sin(ang) * dist * 1.1;
      const rad = 1.2 + Math.random() * 3.0;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.28 + Math.random() * 0.5})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  })();

  const MAX_DROPLETS = 320;
  const dropletGeo = new THREE.SphereGeometry(0.042, 5, 4);
  const dropletMat = new THREE.MeshBasicMaterial({
    color: 0xe6f4ff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const dropletInst = new THREE.InstancedMesh(dropletGeo, dropletMat, MAX_DROPLETS);
  dropletInst.frustumCulled = false;
  dropletInst.visible = false;
  scene.add(dropletInst);

  const droplets = Array.from({ length: MAX_DROPLETS }, () => ({
    x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4, scale: 1.0, floorY: 0.04,
  }));
  let dropletCursor = 0;
  let dropletsDirty = false;
  const _dropDummy = new THREE.Object3D();
  const _dropVelDir = new THREE.Vector3();
  const _dropUp = new THREE.Vector3(0, 1, 0);

  function spawnDropletBurst(x, y, z, outX, outZ, carVx, carVz, speed, count) {
    dropletsDirty = true;
    for (let i = 0; i < count; i++) {
      const d = droplets[dropletCursor];
      dropletCursor = (dropletCursor + 1) % MAX_DROPLETS;
      const spread = 0.55 + Math.random() * 0.95;
      const outPush = (2.6 + Math.min(8.5, speed * 0.28)) * spread;
      const upPush = (2.0 + Math.min(5.2, speed * 0.16)) * (0.55 + Math.random() * 0.85);
      d.x = x + outX * (0.1 + Math.random() * 0.25) + (Math.random() - 0.5) * 0.35;
      d.y = y + 0.10 + Math.random() * 0.18;
      d.z = z + outZ * (0.1 + Math.random() * 0.25) + (Math.random() - 0.5) * 0.35;
      d.floorY = y + 0.04;
      d.vx = carVx * (0.28 + Math.random() * 0.35) + outX * outPush + (Math.random() - 0.5) * 2.2;
      d.vy = upPush;
      d.vz = carVz * (0.28 + Math.random() * 0.35) + outZ * outPush + (Math.random() - 0.5) * 2.2;
      d.maxLife = 0.32 + Math.random() * 0.32;
      d.life = d.maxLife;
      d.scale = 0.55 + Math.random() * 1.15;
    }
  }

  function updateDroplets(dt) {
    if (!dropletsDirty) return;
    let anyAlive = false;
    const isNight = activeTimeState.nightMix > 0.65;
    dropletMat.color.setHex(isNight ? 0x94b8d8 : 0xedf7ff);

    for (let i = 0; i < MAX_DROPLETS; i++) {
      const d = droplets[i];
      if (d.life > 0) {
        d.life -= dt;
        d.vy -= 15.8 * dt;
        d.vx *= Math.exp(-1.1 * dt);
        d.vz *= Math.exp(-1.1 * dt);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;

        if (d.life <= 0 || d.y < d.floorY) {
          d.life = 0;
          _dropDummy.scale.set(0, 0, 0);
          _dropDummy.updateMatrix();
          dropletInst.setMatrixAt(i, _dropDummy.matrix);
          continue;
        }

        anyAlive = true;
        const r = Math.max(0, d.life / d.maxLife);
        const spd = Math.hypot(d.vx, d.vy, d.vz) || 0.01;
        _dropVelDir.set(d.vx / spd, d.vy / spd, d.vz / spd);
        _dropDummy.position.set(d.x, d.y, d.z);
        _dropDummy.quaternion.setFromUnitVectors(_dropUp, _dropVelDir);
        const s = d.scale * (0.45 + 0.55 * r);
        const stretch = Math.min(3.4, 1.1 + spd * 0.16);
        _dropDummy.scale.set(s, s * stretch, s);
        _dropDummy.updateMatrix();
        dropletInst.setMatrixAt(i, _dropDummy.matrix);
      } else {
        _dropDummy.scale.set(0, 0, 0);
        _dropDummy.updateMatrix();
        dropletInst.setMatrixAt(i, _dropDummy.matrix);
      }
    }
    dropletInst.visible = anyAlive;
    dropletInst.instanceMatrix.needsUpdate = true;
    dropletsDirty = anyAlive;
  }

  function spawnPuddleFan(x, y, z, outX, outZ, carVx, carVz, speed) {
    // 1) Translucent arcing liquid sheet plume fanning out from the tire
    const p = particlePool[particleIdx];
    particleIdx = (particleIdx + 1) % particlePool.length;
    p.mesh.material.map = splashSheetTex;
    p.mesh.material.color.setHex(getMistTint(0xdcecf8));
    p.mesh.position.set(x + outX * 0.22, y + 0.16, z + outZ * 0.22);
    p.mesh.visible = true;
    p.baseAlpha = 0.54;
    p.baseScale = 0.95 + Math.min(1.1, speed * 0.025);
    p.mesh.scale.setScalar(p.baseScale);
    p.maxLife = 0.28 + Math.random() * 0.16;
    p.life = p.maxLife;
    const fanPush = 2.8 + Math.min(7.8, speed * 0.24) * (0.75 + Math.random() * 0.45);
    p.vx = carVx * 0.36 + outX * fanPush + (Math.random() - 0.5) * 0.9;
    p.vy = 1.65 + Math.min(3.8, speed * 0.115) * (0.72 + Math.random() * 0.42);
    p.vz = carVz * 0.36 + outZ * fanPush + (Math.random() - 0.5) * 0.9;
    p.gravity = 13.8;
    p.grow = 1.65;

    // 2) Crisp sparkling water droplets bursting outward from the splash fan
    const dropCount = Math.min(10, Math.max(3, Math.floor(speed * 0.28)));
    spawnDropletBurst(x, y, z, outX, outZ, carVx, carVz, speed, dropCount);
  }

  let pendingWaterImpact = 0;

  // --- 3D Bouncing Metallic Collision Sparks + Flickering Contact Flash Light ---
  const MAX_SPARKS = 110;
  const sparkGroup = new THREE.Group();
  scene.add(sparkGroup);
  const sparkPositions = new Float32Array(MAX_SPARKS * 6);
  const sparkColors = new Float32Array(MAX_SPARKS * 6);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
  sparkGeo.setAttribute("color", new THREE.BufferAttribute(sparkColors, 3));
  const sparkLines = new THREE.LineSegments(
    sparkGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sparkLines.frustumCulled = false;
  sparkGroup.add(sparkLines);

  const sparkPool = [];
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparkPool.push({ x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4, floorY: 0.06 });
  }
  let sparkCursor = 0;
  let sparkFrameTag = -1;
  let sparkFrameBudget = 0;

  const sparkLight = new THREE.PointLight(0xff9a2e, 0, 18, 2);
  sparkLight.position.set(0, -100, 0);
  scene.add(sparkLight);
  let sparkFlashIntensity = 0;
  const sparkFlashPos = new THREE.Vector3(0, -100, 0);

  function spawnCollisionSparks(x, y, z, nx, nz, inheritVx, inheritVz, count, power) {
    if (sparkFrameTag !== frameCounter) {
      sparkFrameTag = frameCounter;
      sparkFrameBudget = 24;
    }
    const emitCount = Math.min(count, sparkFrameBudget);
    sparkFrameBudget -= emitCount;
    for (let i = 0; i < emitCount; i++) {
      const s = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      const spread = 3.5 + power * 0.42;
      s.x = x + (Math.random() - 0.5) * 0.35;
      s.y = y + 0.35 + Math.random() * 0.55;
      s.z = z + (Math.random() - 0.5) * 0.35;
      s.floorY = y + 0.05;
      s.vx = inheritVx * 0.45 + nx * (2.5 + Math.random() * spread) + (Math.random() - 0.5) * spread * 1.1;
      s.vy = 2.2 + Math.random() * (3.5 + power * 0.25);
      s.vz = inheritVz * 0.45 + nz * (2.5 + Math.random() * spread) + (Math.random() - 0.5) * spread * 1.1;
      s.maxLife = 0.22 + Math.random() * 0.36;
      s.life = s.maxLife;
    }
    if (emitCount > 0) {
      sparkFlashPos.set(x, y + 0.7, z);
      sparkFlashIntensity = Math.min(2.6, Math.max(sparkFlashIntensity, 0.7 + power * 0.09));
    }
  }

  function updateSparks(dt) {
    let anyActive = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = sparkPool[i];
      const idx = i * 6;
      if (s.life > 0) {
        anyActive = true;
        s.life -= dt;
        s.vy -= 21.0 * dt;
        s.vx *= Math.exp(-1.4 * dt);
        s.vz *= Math.exp(-1.4 * dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;

        const floorY = s.floorY;
        if (s.y < floorY && s.vy < 0) {
          s.y = floorY;
          s.vy = -s.vy * 0.46;
          s.vx *= 0.8;
          s.vz *= 0.8;
        }

        const t = Math.max(0, s.life / s.maxLife);
        const streak = 0.042;
        sparkPositions[idx] = s.x;
        sparkPositions[idx + 1] = s.y;
        sparkPositions[idx + 2] = s.z;
        sparkPositions[idx + 3] = s.x - s.vx * streak;
        sparkPositions[idx + 4] = s.y - s.vy * streak;
        sparkPositions[idx + 5] = s.z - s.vz * streak;

        sparkColors[idx] = 1.0 * t;
        sparkColors[idx + 1] = (0.78 + 0.22 * t) * t;
        sparkColors[idx + 2] = 0.42 * t * t;
        sparkColors[idx + 3] = 1.0 * t * 0.7;
        sparkColors[idx + 4] = 0.32 * t * 0.7;
        sparkColors[idx + 5] = 0.04;
      } else {
        sparkPositions[idx] = sparkPositions[idx + 1] = sparkPositions[idx + 2] = -999;
        sparkPositions[idx + 3] = sparkPositions[idx + 4] = sparkPositions[idx + 5] = -999;
      }
    }
    sparkLines.visible = anyActive;
    if (anyActive) {
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    }

    if (sparkFlashIntensity > 0.01) {
      sparkFlashIntensity *= Math.exp(-14.0 * dt);
      const flicker = 0.8 + Math.random() * 0.4;
      sparkLight.position.copy(sparkFlashPos);
      sparkLight.intensity = sparkFlashIntensity * 2.2 * flicker;
      world.setRoadUniform("uSparkPos", sparkFlashPos);
      world.setRoadUniform("uSparkIntensity", sparkFlashIntensity * flicker);
    } else {
      sparkFlashIntensity = 0;
      sparkLight.intensity = 0;
      world.setRoadUniform("uSparkIntensity", 0.0);
    }
  }

  // =========================================================================
  // 3. PROCEDURAL WEB AUDIO ENGINE (13-CAR ENGINES, PUDDLE WHOOSH, LAP CHIME)
  // =========================================================================
  const soundBtn = document.getElementById("btn-sound");
  const soundLabel = document.getElementById("sound-label");

  const audio = {
    ctx: null,
    masterGain: null,
    enabled: false,
    userMuted: false,
    oscSub: null,
    oscMain: null,
    oscHarm: null,
    harmGain: null,
    engineFilter: null,
    engineGain: null,
    evOsc1: null,
    evOsc2: null,
    evGain: null,
    tunnelDelay: null,
    tunnelFeedback: null,
    tunnelWetGain: null,
    screechFilter: null,
    screechGain: null,
    scrapeFilter: null,
    scrapeGain: null,
    windGain: null,
    rainGain: null,
    wetTireGain: null,
    nitroNoiseGain: null,
    turboOsc: null,
    turboGain: null,
    hornOsc1: null,
    hornOsc2: null,
    hornGain: null,
    sirenOsc: null,
    sirenGain: null,
    noiseBuffer: null,

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      const ctx = new AC();
      this.ctx = ctx;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(ctx.destination);

      const bufLen = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;

      this.tunnelDelay = ctx.createDelay(0.4);
      this.tunnelDelay.delayTime.value = 0.085;
      this.tunnelFeedback = ctx.createGain();
      this.tunnelFeedback.gain.value = 0.38;
      this.tunnelWetGain = ctx.createGain();
      this.tunnelWetGain.gain.value = 0.0;

      this.tunnelDelay.connect(this.tunnelFeedback);
      this.tunnelFeedback.connect(this.tunnelDelay);
      this.tunnelDelay.connect(this.tunnelWetGain);
      this.tunnelWetGain.connect(this.masterGain);

      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 255 - 1;
        curve[i] = ((3 + 10) * x * 20 * (Math.PI / 180)) / (Math.PI + 10 * Math.abs(x));
      }
      shaper.curve = curve;

      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = "lowpass";
      this.engineFilter.frequency.value = 280;
      this.engineFilter.Q.value = 2.2;

      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.oscSub = ctx.createOscillator();
      this.oscSub.type = "triangle";
      this.oscSub.frequency.value = 42;

      this.oscMain = ctx.createOscillator();
      this.oscMain.type = "sawtooth";
      this.oscMain.frequency.value = 84;

      this.oscHarm = ctx.createOscillator();
      this.oscHarm.type = "square";
      this.oscHarm.frequency.value = 126;

      this.harmGain = ctx.createGain();
      this.harmGain.gain.value = 0.25;

      this.oscSub.connect(shaper);
      this.oscMain.connect(shaper);
      this.oscHarm.connect(this.harmGain);
      this.harmGain.connect(shaper);

      shaper.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineGain.connect(this.tunnelDelay);

      this.oscSub.start();
      this.oscMain.start();
      this.oscHarm.start();

      this.evOsc1 = ctx.createOscillator();
      this.evOsc1.type = "sine";
      this.evOsc1.frequency.value = 260;

      this.evOsc2 = ctx.createOscillator();
      this.evOsc2.type = "triangle";
      this.evOsc2.frequency.value = 520;

      const evFilter = ctx.createBiquadFilter();
      evFilter.type = "bandpass";
      evFilter.frequency.value = 1100;
      evFilter.Q.value = 1.2;

      this.evGain = ctx.createGain();
      this.evGain.gain.value = 0;

      this.evOsc1.connect(evFilter);
      this.evOsc2.connect(evFilter);
      evFilter.connect(this.evGain);
      this.evGain.connect(this.masterGain);
      this.evGain.connect(this.tunnelDelay);
      this.evOsc1.start();
      this.evOsc2.start();

      const makeNoiseChannel = (type, freq, q) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filt = ctx.createBiquadFilter();
        filt.type = type;
        filt.frequency.value = freq;
        if (q) filt.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(filt);
        filt.connect(g);
        g.connect(this.masterGain);
        src.start();
        return { filt, gain: g };
      };

      const sc = makeNoiseChannel("bandpass", 1600, 6.5);
      this.screechFilter = sc.filt;
      this.screechGain = sc.gain;

      const scr = makeNoiseChannel("bandpass", 2400, 4.2);
      this.scrapeFilter = scr.filt;
      this.scrapeGain = scr.gain;

      this.windGain = makeNoiseChannel("lowpass", 520).gain;
      this.rainGain = makeNoiseChannel("bandpass", 2400, 0.65).gain;
      this.wetTireGain = makeNoiseChannel("bandpass", 1850, 0.9).gain;
      this.nitroNoiseGain = makeNoiseChannel("bandpass", 900, 1.4).gain;
      const jetCh = makeNoiseChannel("lowpass", 820, 0.9);
      this.jetFilter = jetCh.filt;
      this.jetGain = jetCh.gain;
      const propCh = makeNoiseChannel("bandpass", 145, 2.4);
      this.propFilter = propCh.filt;
      this.propGain = propCh.gain;
      this.prevThrottle = 0;

      this.turboOsc = ctx.createOscillator();
      this.turboOsc.type = "sine";
      this.turboOsc.frequency.value = 2400;
      this.turboGain = ctx.createGain();
      this.turboGain.gain.value = 0;
      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.masterGain);
      this.turboOsc.start();

      this.hornOsc1 = ctx.createOscillator();
      this.hornOsc1.type = "sawtooth";
      this.hornOsc1.frequency.value = 392;
      this.hornOsc2 = ctx.createOscillator();
      this.hornOsc2.type = "sawtooth";
      this.hornOsc2.frequency.value = 493.88;
      const hornFilter = ctx.createBiquadFilter();
      hornFilter.type = "lowpass";
      hornFilter.frequency.value = 1400;
      this.hornGain = ctx.createGain();
      this.hornGain.gain.value = 0;
      this.hornOsc1.connect(hornFilter);
      this.hornOsc2.connect(hornFilter);
      hornFilter.connect(this.hornGain);
      this.hornGain.connect(this.masterGain);
      this.hornGain.connect(this.tunnelDelay);
      this.hornOsc1.start();
      this.hornOsc2.start();

      this.sirenOsc = ctx.createOscillator();
      this.sirenOsc.type = "sawtooth";
      this.sirenOsc.frequency.value = 720;
      const sirenFilter = ctx.createBiquadFilter();
      sirenFilter.type = "bandpass";
      sirenFilter.frequency.value = 1150;
      sirenFilter.Q.value = 1.6;
      this.sirenGain = ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenOsc.connect(sirenFilter);
      sirenFilter.connect(this.sirenGain);
      this.sirenGain.connect(this.masterGain);
      this.sirenGain.connect(this.tunnelDelay);
      this.sirenOsc.start();
    },

    unlockAuto() {
      if (this.userMuted || this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const markReady = () => {
        if (this.userMuted || this.enabled || !this.ctx || this.ctx.state !== "running") return;
        this.enabled = true;
        soundLabel.textContent = "ON";
        soundBtn.classList.add("active");
      };
      if (this.ctx.state === "running") {
        markReady();
      } else if (this.ctx.state === "suspended") {
        try {
          Promise.resolve(this.ctx.resume()).then(markReady).catch(() => {});
        } catch (_) {}
      }
    },

    toggle() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      this.enabled = !this.enabled;
      this.userMuted = !this.enabled;
      soundLabel.textContent = this.enabled ? "ON" : "MUTED";
      soundBtn.classList.toggle("active", this.enabled);
      if (!this.enabled) {
        const now = this.ctx.currentTime;
        [
          this.engineGain, this.evGain, this.tunnelWetGain, this.screechGain, this.scrapeGain,
          this.windGain, this.rainGain, this.wetTireGain, this.nitroNoiseGain, this.turboGain,
          this.hornGain, this.sirenGain, this.jetGain, this.propGain,
        ].forEach((g) => g.gain.setTargetAtTime(0, now, 0.04));
      }
    },

    update(rpm, absSpeed, slipAmt, throttle, drifting, usingNitro, hornPressed, rainAudio, wetUnderCar, inTunnel, elapsed, scrapeLevel = 0) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const normRpm = THREE.MathUtils.clamp((rpm - 800) / 7200, 0, 1);

      const stype = activeSpec.soundType || "v8";
      if (stype === "ev") {
        this.engineGain.gain.setTargetAtTime(0, now, 0.05);
        if (this.jetGain) this.jetGain.gain.setTargetAtTime(0, now, 0.06);
        if (this.propGain) this.propGain.gain.setTargetAtTime(0, now, 0.06);
        const evBase = 165 + absSpeed * 19 + (usingNitro ? 260 : 0);
        this.evOsc1.frequency.setTargetAtTime(evBase, now, 0.04);
        this.evOsc2.frequency.setTargetAtTime(evBase * 1.995, now, 0.04);
        const evVol = absSpeed > 0.8 || throttle > 0.1 ? 0.065 + Math.min(0.11, absSpeed * 0.0014) + throttle * 0.04 : 0.015;
        this.evGain.gain.setTargetAtTime(evVol, now, 0.06);
      } else if (stype === "fighter" || stype === "jetcar") {
        // Supersonic Fighter Jet & Jet Car: high-spool turbine whine + roaring afterburner exhaust
        this.engineGain.gain.setTargetAtTime(0, now, 0.05);
        if (this.propGain) this.propGain.gain.setTargetAtTime(0, now, 0.06);
        const spool = THREE.MathUtils.clamp(0.15 + throttle * 0.55 + Math.min(0.55, absSpeed / 220), 0.12, 1.25);
        const turbineHz = (stype === "fighter" ? 680 : 520) + spool * 1450 + (usingNitro ? 520 : 0);
        this.evOsc1.frequency.setTargetAtTime(turbineHz, now, 0.05);
        this.evOsc2.frequency.setTargetAtTime(turbineHz * 1.498, now, 0.05);
        this.evGain.gain.setTargetAtTime(0.055 + spool * 0.08 + (usingNitro ? 0.04 : 0), now, 0.05);
        if (this.jetFilter && this.jetGain) {
          this.jetFilter.frequency.setTargetAtTime(420 + spool * 1650 + (usingNitro ? 950 : 0), now, 0.05);
          this.jetGain.gain.setTargetAtTime(0.08 + throttle * 0.16 + (usingNitro ? 0.16 : 0) + Math.min(0.12, absSpeed * 0.0005), now, 0.06);
        }
      } else if (stype === "prop") {
        // Propeller Bush Plane: rhythmic blade-slap pulse + prop-wash airflow
        this.evGain.gain.setTargetAtTime(0, now, 0.05);
        if (this.jetGain) this.jetGain.gain.setTargetAtTime(0, now, 0.06);
        const bladeHz = 18 + normRpm * 38 + throttle * 10 + (usingNitro ? 8 : 0);
        this.oscSub.type = "triangle";
        this.oscMain.type = "sawtooth";
        this.oscHarm.type = "triangle";
        this.oscSub.frequency.setTargetAtTime(bladeHz, now, 0.04);
        this.oscMain.frequency.setTargetAtTime(bladeHz * 2.0, now, 0.04);
        this.oscHarm.frequency.setTargetAtTime(bladeHz * 4.0, now, 0.04);
        this.harmGain.gain.setTargetAtTime(0.22, now, 0.06);
        this.engineFilter.frequency.setTargetAtTime(190 + normRpm * 420 + throttle * 180, now, 0.05);
        this.engineGain.gain.setTargetAtTime(0.11 + throttle * 0.09 + normRpm * 0.06, now, 0.05);
        if (this.propFilter && this.propGain) {
          this.propFilter.frequency.setTargetAtTime(110 + normRpm * 240, now, 0.05);
          this.propGain.gain.setTargetAtTime(0.07 + throttle * 0.11 + Math.min(0.08, absSpeed * 0.0012), now, 0.06);
        }
      } else {
        // Distinct Ground Vehicle Engine Profiles (V8, V10, GP F1, Turbo JDM/Rally, Heavy Diesel)
        this.evGain.gain.setTargetAtTime(0, now, 0.05);
        if (this.jetGain) this.jetGain.gain.setTargetAtTime(0, now, 0.06);
        if (this.propGain) this.propGain.gain.setTargetAtTime(0, now, 0.06);

        const shapeMap = {
          v8: ["triangle", "sawtooth", "square", 1.99, 2.98],
          v10: ["sawtooth", "sawtooth", "triangle", 2.0, 3.52],
          gp: ["sawtooth", "square", "sawtooth", 2.0, 4.0],
          turbo: ["triangle", "sawtooth", "sine", 2.01, 3.0],
          diesel: ["square", "sawtooth", "square", 1.5, 2.5],
        };
        const prof = shapeMap[stype] || shapeMap.v8;
        if (this.oscSub.type !== prof[0]) this.oscSub.type = prof[0];
        if (this.oscMain.type !== prof[1]) this.oscMain.type = prof[1];
        if (this.oscHarm.type !== prof[2]) this.oscHarm.type = prof[2];

        const baseFreq = (32 + normRpm * 94 + (usingNitro ? 15 : 0)) * activeSpec.enginePitch;
        this.oscSub.frequency.setTargetAtTime(baseFreq, now, 0.035);
        this.oscMain.frequency.setTargetAtTime(baseFreq * prof[3], now, 0.035);
        this.oscHarm.frequency.setTargetAtTime(baseFreq * prof[4], now, 0.035);
        this.harmGain.gain.setTargetAtTime(activeSpec.engineHarmonic, now, 0.06);

        const cutoffBase = stype === "diesel" ? 160 : stype === "gp" ? 340 : 220;
        const cutoff = cutoffBase + normRpm * 1380 * activeSpec.enginePitch + (throttle > 0 ? 350 : 0) + (usingNitro ? 520 : 0);
        this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
        this.engineGain.gain.setTargetAtTime(0.095 + normRpm * 0.11 + (throttle > 0 ? 0.045 : 0), now, 0.05);

        // Turbo Blow-Off Valve flutter on throttle lift
        if (stype === "turbo" && this.prevThrottle > 0.6 && throttle < 0.15 && normRpm > 0.4) {
          this.playTurboBov();
        }
      }
      this.prevThrottle = throttle;

      const hornMult = activeSpec.isSixWheel ? 0.44 : activeSpec.isAircraft ? 1.55 : stype === "gp" || stype === "v10" ? 1.24 : 1.0;
      this.hornOsc1.frequency.setTargetAtTime(392 * hornMult, now, 0.02);
      this.hornOsc2.frequency.setTargetAtTime((activeSpec.isSixWheel ? 466.16 : 493.88) * hornMult, now, 0.02);

      this.tunnelWetGain.gain.setTargetAtTime(inTunnel ? 0.42 : 0.0, now, 0.15);

      const screechLevel = drifting ? Math.min(0.19, slipAmt * 0.14) * (1 - wetUnderCar * 0.55) : 0;
      this.screechFilter.frequency.setTargetAtTime(1400 + Math.min(600, absSpeed * 8), now, 0.05);
      this.screechGain.gain.setTargetAtTime(screechLevel, now, 0.04);

      this.scrapeFilter.frequency.setTargetAtTime(1900 + Math.min(1800, absSpeed * 38), now, 0.04);
      this.scrapeGain.gain.setTargetAtTime(Math.min(0.24, scrapeLevel * 0.24), now, 0.035);

      const wetHiss = wetUnderCar > 0.12 && absSpeed > 4 ? Math.min(0.18, absSpeed * 0.0032 * wetUnderCar) : 0;
      this.wetTireGain.gain.setTargetAtTime(wetHiss, now, 0.06);

      this.windGain.gain.setTargetAtTime(absSpeed > 22 ? Math.min(0.17, (absSpeed - 22) * 0.0026) : 0, now, 0.08);
      this.rainGain.gain.setTargetAtTime(inTunnel ? rainAudio * 0.12 : rainAudio, now, 0.25);

      this.nitroNoiseGain.gain.setTargetAtTime(usingNitro ? 0.19 : 0, now, 0.06);
      const isTurboCar = activeSpec.soundType === "turbo" || activeSpec.soundType === "gp";
      this.turboOsc.frequency.setTargetAtTime(2200 + normRpm * 2600, now, 0.06);
      this.turboGain.gain.setTargetAtTime(
        usingNitro ? 0.045 : isTurboCar && normRpm > 0.35 ? 0.026 * normRpm : 0,
        now,
        0.07
      );
      this.hornGain.gain.setTargetAtTime(hornPressed ? 0.14 : 0, now, 0.018);

      if (sirenActive && activeSpec.isPolice) {
        const wail = 660 + 480 * (0.5 + 0.5 * Math.sin(elapsed * 4.4));
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(0.11, now, 0.04);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.04);
      }
    },

    playTurboBov() {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.Q.value = 3.6;
      filt.frequency.setValueAtTime(3400, now);
      filt.frequency.exponentialRampToValueAtTime(1100, now + 0.18);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.22);
    },

    playPitWheelGun() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      [0.0, 0.24, 0.48, 0.72].forEach((off) => {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(1450, now + off);
        osc.frequency.exponentialRampToValueAtTime(2400, now + off + 0.08);
        osc.frequency.exponentialRampToValueAtTime(920, now + off + 0.16);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.linearRampToValueAtTime(0.11, now + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.17);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + off);
        osc.stop(now + off + 0.18);
      });
    },

    playStallBeep() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(920, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
    },

    playChime(freq1 = 880, freq2 = 1320) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      [freq1, freq2].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + idx * 0.09);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now + idx * 0.09);
        g.gain.linearRampToValueAtTime(0.14, now + idx * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.28);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.3);
      });
    },

    playGearShiftPop() {
      if (!this.enabled || !this.ctx || !this.noiseBuffer || activeSpec.soundType === "ev" || activeSpec.soundType === "jetcar" || activeSpec.isAircraft) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(activeSpec.soundType === "turbo" ? 680 : 320, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.11);
    },

    playPuddleWhoosh(speed) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const vol = THREE.MathUtils.clamp(speed / 45, 0.06, 0.28);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1450 + Math.min(900, speed * 24), now);
      bp.frequency.exponentialRampToValueAtTime(480, now + 0.28);
      bp.Q.value = 0.85;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.32);
    },

    playImpact(strength) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const vol = THREE.MathUtils.clamp(strength / 30, 0.09, 0.48);

      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(125 + Math.min(40, strength), now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 0.24);
      const gOsc = this.ctx.createGain();
      gOsc.gain.setValueAtTime(vol, now);
      gOsc.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gOsc);
      gOsc.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.27);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1800, now);
      lp.frequency.exponentialRampToValueAtTime(320, now + 0.22);
      const gNoise = this.ctx.createGain();
      gNoise.gain.setValueAtTime(vol * 0.78, now);
      gNoise.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      src.connect(lp);
      lp.connect(gNoise);
      gNoise.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.24);

      if (strength > 9) {
        const ring = this.ctx.createOscillator();
        ring.type = "triangle";
        ring.frequency.setValueAtTime(520 + Math.random() * 240, now);
        ring.frequency.exponentialRampToValueAtTime(190, now + 0.18);
        const gRing = this.ctx.createGain();
        gRing.gain.setValueAtTime(vol * 0.28, now);
        gRing.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        ring.connect(gRing);
        gRing.connect(this.masterGain);
        ring.start(now);
        ring.stop(now + 0.2);
      }
    },

    playWaterSplash(speed) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const vol = THREE.MathUtils.clamp(speed / 28, 0.12, 0.4);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1100, now);
      bp.frequency.exponentialRampToValueAtTime(320, now + 0.55);
      bp.Q.value = 1.1;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.62);
    },

    playThunder() {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(260, now);
      lp.frequency.exponentialRampToValueAtTime(55, now + 1.9);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.45, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 2.15);
    },
  };

  // =========================================================================
  // 4. GLOBAL STATE, SMOOTH GRADUAL WEATHER, TWO-STAGE PUDDLES & MODALS
  // =========================================================================
  let rtEnabled = true;
  let trafficEnabled = true;
  let weatherIndex = 0; // CLEAR
  let timeIndex = 0;    // SUNSET
  let dynamicCycle = false;
  let timeOfDay = 18.25; // 0..24 continuous hours
  let autoWeatherTimer = 95.0;
  let cameraModeIdx = 0;

  const PRESET_HOURS = [18.25, 0.5, 12.5]; // SUNSET, NIGHT, DAY

  const TIME_KEYFRAMES = [
    {
      hour: 0.0,
      skyTop: 0x020510, skyHorizon: 0x0d1b38, skyBottom: 0x040710, fog: 0x071024, fogDensity: 0.00046,
      sunColor: 0x7cb8ff, sunIntensity: 0.46, hemiSky: 0x22416b, hemiGround: 0x050811, hemiIntensity: 0.52,
      ambientRoad: 0x1e2e4d, waterDeep: 0x020a18, waterShallow: 0x0a2847,
      windowGlow: 1.55, neonGlow: 3.10, nightMix: 1.0, dryRate: 0.022, puddleDryRate: 0.0055, exposure: 1.08,
    },
    {
      hour: 5.75,
      skyTop: 0x1d2b5c, skyHorizon: 0xf59e6c, skyBottom: 0x3b2436, fog: 0xc27763, fogDensity: 0.00044,
      sunColor: 0xffb370, sunIntensity: 1.25, hemiSky: 0xfed7aa, hemiGround: 0x233042, hemiIntensity: 0.68,
      ambientRoad: 0x574854, waterDeep: 0x072642, waterShallow: 0x19697f,
      windowGlow: 0.55, neonGlow: 1.65, nightMix: 0.25, dryRate: 0.042, puddleDryRate: 0.010, exposure: 1.02,
    },
    {
      hour: 12.0,
      skyTop: 0x1e56d9, skyHorizon: 0x99dafc, skyBottom: 0x60a5fa, fog: 0x9cd4f7, fogDensity: 0.00034,
      sunColor: 0xfff7e8, sunIntensity: 1.62, hemiSky: 0xdbeafe, hemiGround: 0x3f6212, hemiIntensity: 0.82,
      ambientRoad: 0x6b7482, waterDeep: 0x05385e, waterShallow: 0x0f8cb3,
      windowGlow: 0.08, neonGlow: 0.45, nightMix: 0.0, dryRate: 0.072, puddleDryRate: 0.017, exposure: 0.98,
    },
    {
      hour: 18.25,
      skyTop: 0x16224a, skyHorizon: 0xf47b47, skyBottom: 0x3b1d2e, fog: 0xb65549, fogDensity: 0.00042,
      sunColor: 0xffa85c, sunIntensity: 1.55, hemiSky: 0xfdba74, hemiGround: 0x1e293b, hemiIntensity: 0.70,
      ambientRoad: 0x543e49, waterDeep: 0x071e38, waterShallow: 0x185c72,
      windowGlow: 0.92, neonGlow: 2.35, nightMix: 0.18, dryRate: 0.045, puddleDryRate: 0.011, exposure: 1.02,
    },
    {
      hour: 19.8,
      skyTop: 0x070d24, skyHorizon: 0x382047, skyBottom: 0x120a1c, fog: 0x261a36, fogDensity: 0.00046,
      sunColor: 0xa480d8, sunIntensity: 0.62, hemiSky: 0x3d3866, hemiGround: 0x0d1220, hemiIntensity: 0.56,
      ambientRoad: 0x2d2a42, waterDeep: 0x041024, waterShallow: 0x103252,
      windowGlow: 1.42, neonGlow: 2.90, nightMix: 0.82, dryRate: 0.026, puddleDryRate: 0.0065, exposure: 1.06,
    },
    {
      hour: 24.0,
      skyTop: 0x020510, skyHorizon: 0x0d1b38, skyBottom: 0x040710, fog: 0x071024, fogDensity: 0.00046,
      sunColor: 0x7cb8ff, sunIntensity: 0.46, hemiSky: 0x22416b, hemiGround: 0x050811, hemiIntensity: 0.52,
      ambientRoad: 0x1e2e4d, waterDeep: 0x020a18, waterShallow: 0x0a2847,
      windowGlow: 1.55, neonGlow: 3.10, nightMix: 1.0, dryRate: 0.022, puddleDryRate: 0.0055, exposure: 1.08,
    },
  ];

  const _tcA = new THREE.Color();
  const _tcB = new THREE.Color();
  function lerpHex(hA, hB, u) {
    _tcA.setHex(hA);
    _tcB.setHex(hB);
    return _tcA.lerp(_tcB, u).getHex();
  }

  const activeTimeState = {
    name: "SUNSET",
    skyTop: 0x16224a, skyHorizon: 0xf47b47, skyBottom: 0x3b1d2e, fog: 0xb65549, fogDensity: 0.00042,
    sunColor: 0xffa85c, sunIntensity: 1.55, sunPos: [-360, 102, -280],
    hemiSky: 0xfdba74, hemiGround: 0x1e293b, hemiIntensity: 0.70, ambientRoad: 0x543e49,
    waterDeep: 0x071e38, waterShallow: 0x185c72, windowGlow: 0.92, neonGlow: 2.35,
    headlights: true, nightMix: 0.18, dryRate: 0.045, puddleDryRate: 0.011, exposure: 1.02,
  };

  function evaluateTimeOfDay(hr) {
    const h = ((hr % 24) + 24) % 24;
    let k0 = TIME_KEYFRAMES[0];
    let k1 = TIME_KEYFRAMES[1];
    for (let i = 0; i < TIME_KEYFRAMES.length - 1; i++) {
      if (h >= TIME_KEYFRAMES[i].hour && h <= TIME_KEYFRAMES[i + 1].hour) {
        k0 = TIME_KEYFRAMES[i];
        k1 = TIME_KEYFRAMES[i + 1];
        break;
      }
    }
    const rawU = (h - k0.hour) / Math.max(0.001, k1.hour - k0.hour);
    const u = rawU * rawU * (3 - 2 * rawU);

    activeTimeState.skyTop = lerpHex(k0.skyTop, k1.skyTop, u);
    activeTimeState.skyHorizon = lerpHex(k0.skyHorizon, k1.skyHorizon, u);
    activeTimeState.skyBottom = lerpHex(k0.skyBottom, k1.skyBottom, u);
    activeTimeState.fog = lerpHex(k0.fog, k1.fog, u);
    activeTimeState.fogDensity = THREE.MathUtils.lerp(k0.fogDensity, k1.fogDensity, u);
    activeTimeState.sunColor = lerpHex(k0.sunColor, k1.sunColor, u);
    activeTimeState.sunIntensity = THREE.MathUtils.lerp(k0.sunIntensity, k1.sunIntensity, u);
    activeTimeState.hemiSky = lerpHex(k0.hemiSky, k1.hemiSky, u);
    activeTimeState.hemiGround = lerpHex(k0.hemiGround, k1.hemiGround, u);
    activeTimeState.hemiIntensity = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, u);
    activeTimeState.ambientRoad = lerpHex(k0.ambientRoad, k1.ambientRoad, u);
    activeTimeState.waterDeep = lerpHex(k0.waterDeep, k1.waterDeep, u);
    activeTimeState.waterShallow = lerpHex(k0.waterShallow, k1.waterShallow, u);
    activeTimeState.windowGlow = THREE.MathUtils.lerp(k0.windowGlow, k1.windowGlow, u);
    activeTimeState.neonGlow = THREE.MathUtils.lerp(k0.neonGlow, k1.neonGlow, u);
    activeTimeState.nightMix = THREE.MathUtils.lerp(k0.nightMix, k1.nightMix, u);
    activeTimeState.dryRate = THREE.MathUtils.lerp(k0.dryRate, k1.dryRate, u);
    activeTimeState.puddleDryRate = THREE.MathUtils.lerp(k0.puddleDryRate, k1.puddleDryRate, u);
    activeTimeState.exposure = THREE.MathUtils.lerp(k0.exposure, k1.exposure, u);
    activeTimeState.headlights = h < 6.4 || h > 17.6;
    activeTimeState.name = activeTimeState.nightMix > 0.65 ? "NIGHT" : h > 7.5 && h < 16.5 ? "DAY" : h < 10.5 ? "DAWN" : "SUNSET";

    // Smooth solar / lunar orbital arc
    if (h >= 5.2 && h <= 19.2) {
      const arc = ((h - 5.2) / 14.0) * Math.PI;
      activeTimeState.sunPos[0] = Math.cos(arc) * 420;
      activeTimeState.sunPos[1] = Math.max(42, Math.sin(arc) * 390);
      activeTimeState.sunPos[2] = -240 + Math.sin(arc) * 180;
    } else {
      const nightH = h > 19.2 ? h - 19.2 : h + 4.8;
      const arc = (nightH / 10.0) * Math.PI;
      activeTimeState.sunPos[0] = -Math.cos(arc) * 260;
      activeTimeState.sunPos[1] = 160 + Math.sin(arc) * 180;
      activeTimeState.sunPos[2] = -240;
    }
  }

  function formatClock24(hr) {
    const h = Math.floor(((hr % 24) + 24) % 24);
    const m = Math.floor((hr - Math.floor(hr)) * 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  function updateDynamicCycle(dt) {
    if (dynamicCycle && !garageOpen && !mapOpen) {
      // Full 24-hour cycle takes ~4 minutes of cruising
      timeOfDay = (timeOfDay + dt * 0.10) % 24.0;
      const _nextTimeIdx = (timeOfDay >= 19.2 || timeOfDay < 5.5) ? 2 : (timeOfDay > 7.5 && timeOfDay < 16.5) ? 0 : 1;
      if (_nextTimeIdx !== timeIndex) {
        timeIndex = _nextTimeIdx;
        const tLbl = document.getElementById("time-label");
        if (tLbl) tLbl.textContent = TIME_PRESETS[timeIndex].name;
      }
      autoWeatherTimer -= dt;
      if (autoWeatherTimer <= 0) {
        autoWeatherTimer = 75 + Math.random() * 65;
        const r = Math.random();
        const nextW = r < 0.44 ? 0 : r < 0.70 ? 1 : r < 0.85 ? 2 : 3;
        if (nextW !== weatherIndex) {
          weatherIndex = nextW;
          const wName = WEATHER_PRESETS[weatherIndex].name;
          document.getElementById("weather-label").textContent = wName;
          document.getElementById("btn-weather").classList.toggle("active", wName !== "CLEAR");
          showBanner(`DYNAMIC WEATHER: ${wName}`);
        }
      }
    }
    evaluateTimeOfDay(timeOfDay);
  }

  function toggleDynamicCycle() {
    dynamicCycle = !dynamicCycle;
    profileStore.dynamicCycle = dynamicCycle;
    profileDirty = true;
    const lbl = document.getElementById("cycle-label");
    const btn = document.getElementById("btn-cycle");
    const timeLbl = document.getElementById("time-label");
    if (lbl) lbl.textContent = dynamicCycle ? "AUTO" : "OFF";
    if (btn) btn.classList.toggle("active", dynamicCycle);
    if (timeLbl) timeLbl.textContent = dynamicCycle ? formatClock24(timeOfDay) : activeTimeState.name;
    showBanner(dynamicCycle ? "DYNAMIC 24H CYCLE: ON" : "DYNAMIC 24H CYCLE: OFF");
  }

  evaluateTimeOfDay(timeOfDay);
  let warpIndex = 0;
  let garageOpen = false;
  let mapOpen = false;
  let toggleMap = () => {};
  let onCarSwapped = () => {};

  let roadMoisture = 0.0;
  let puddleLevel = 0.0;
  let moistureTrend = "DRY";

  const liveWeather = {
    name: WEATHER_PRESETS[0].name,
    rainCount: 0,
    splashCount: 0,
    rainSpeed: 42,
    rainTiltX: 0,
    rainIntensity: 0,
    cloudCover: WEATHER_PRESETS[0].cloudCover,
    waveStrength: WEATHER_PRESETS[0].waveStrength,
    fogMult: WEATHER_PRESETS[0].fogMult,
    skyDarken: WEATHER_PRESETS[0].skyDarken,
    sunMult: WEATHER_PRESETS[0].sunMult,
    rainAudio: 0,
    forceHeadlights: false,
    lightning: false,
  };
  let liveRainCountF = 0;
  let liveSplashCountF = 0;

  const flashOverlay = document.getElementById("flash-overlay");
  const tunnelOverlay = document.getElementById("tunnel-overlay");
  const eventBanner = document.getElementById("event-banner");
  const garageModal = document.getElementById("garage-modal");
  let bannerTimer = 0;

  function showBanner(text) {
    if (profileStore && profileStore.guiConfig && profileStore.guiConfig.vis && !profileStore.guiConfig.vis.banners) {
      return;
    }
    eventBanner.textContent = text;
    eventBanner.classList.add("visible");
    bannerTimer = 1.65;
  }

  function updateLiveWeather(dt) {
    const target = WEATHER_PRESETS[weatherIndex];
    const tSky = 1 - Math.exp(-0.55 * dt);
    const tRain = 1 - Math.exp(-0.42 * dt);
    const tWave = 1 - Math.exp(-0.35 * dt);

    liveWeather.name = target.name;
    liveWeather.cloudCover = THREE.MathUtils.lerp(liveWeather.cloudCover, target.cloudCover, tSky);
    liveWeather.skyDarken = THREE.MathUtils.lerp(liveWeather.skyDarken, target.skyDarken, tSky);
    liveWeather.sunMult = THREE.MathUtils.lerp(liveWeather.sunMult, target.sunMult, tSky);
    liveWeather.fogMult = THREE.MathUtils.lerp(liveWeather.fogMult, target.fogMult, tSky);
    liveWeather.waveStrength = THREE.MathUtils.lerp(liveWeather.waveStrength, target.waveStrength, tWave);

    const cloudsReady = target.rainCount > 0 ? THREE.MathUtils.smoothstep(liveWeather.cloudCover, 0.42, 0.72) : 1.0;
    const goalRain = target.rainCount * cloudsReady;
    const goalSplash = target.splashCount * cloudsReady;

    liveRainCountF = THREE.MathUtils.lerp(liveRainCountF, goalRain, tRain);
    liveSplashCountF = THREE.MathUtils.lerp(liveSplashCountF, goalSplash, tRain);
    liveWeather.rainCount = liveRainCountF < 8 ? 0 : Math.round(liveRainCountF);
    liveWeather.splashCount = liveSplashCountF < 2 ? 0 : Math.round(liveSplashCountF);
    liveWeather.rainIntensity = THREE.MathUtils.lerp(liveWeather.rainIntensity, target.rainIntensity * cloudsReady, tRain);
    liveWeather.rainAudio = THREE.MathUtils.lerp(liveWeather.rainAudio, target.rainAudio * cloudsReady, tRain);
    liveWeather.rainSpeed = THREE.MathUtils.lerp(liveWeather.rainSpeed, target.rainSpeed || 42, tSky);
    liveWeather.rainTiltX = THREE.MathUtils.lerp(liveWeather.rainTiltX, target.rainTiltX, tSky);
    liveWeather.forceHeadlights = liveWeather.skyDarken < 0.85 || liveWeather.fogMult > 1.4;
    liveWeather.lightning = target.lightning && liveWeather.rainIntensity > 0.62;
  }

  function updateRoadMoisture(dt) {
    const w = WEATHER_PRESETS[weatherIndex];
    const t = activeTimeState;

    const rainFactor = w.rainIntensity > 0 ? THREE.MathUtils.clamp(liveWeather.rainIntensity / w.rainIntensity, 0, 1) : 1;

    if (w.wetRate > 0 && roadMoisture < w.targetMoisture) {
      roadMoisture = Math.min(w.targetMoisture, roadMoisture + w.wetRate * 0.65 * rainFactor * dt);
    } else if (roadMoisture > w.targetMoisture) {
      roadMoisture = Math.max(w.targetMoisture, roadMoisture - t.dryRate * dt);
    }

    const pFill = w.puddleFillRate || 0;
    const pTarget = w.targetPuddle || 0;
    const pDry = t.puddleDryRate || 0.012;

    if (pFill > 0 && puddleLevel < pTarget) {
      if (roadMoisture > 0.34 && rainFactor > 0.35) {
        const fillScale = THREE.MathUtils.smoothstep(roadMoisture, 0.34, 0.7);
        puddleLevel = Math.min(pTarget, puddleLevel + pFill * 0.68 * fillScale * rainFactor * dt);
      }
    } else if (puddleLevel > pTarget) {
      const dryAccel = roadMoisture < 0.15 ? 1.15 : 0.45;
      puddleLevel = Math.max(pTarget, puddleLevel - pDry * dryAccel * dt);
    }

    if (w.wetRate > 0 && (roadMoisture < w.targetMoisture - 0.01 || puddleLevel < pTarget - 0.01)) {
      moistureTrend = puddleLevel > 0.12 ? "POOLING" : "WETTING";
    } else if (roadMoisture > w.targetMoisture + 0.01) {
      moistureTrend = "DRYING";
    } else if (puddleLevel > 0.04 && roadMoisture <= 0.16) {
      moistureTrend = "PUDDLES";
    } else if (roadMoisture >= 0.78) {
      moistureTrend = "WET";
    } else if (roadMoisture > 0.02 || puddleLevel > 0.02) {
      moistureTrend = "DAMP";
    } else {
      moistureTrend = "DRY";
    }

    world.setRoadUniform("uRoadMoisture", roadMoisture);
    world.setRoadUniform("uPuddleLevel", puddleLevel);
  }

  const _envSkyTop = new THREE.Color();
  const _envSkyHor = new THREE.Color();
  const _envSkyBot = new THREE.Color();
  const _envFogCol = new THREE.Color();
  const _envSunCol = new THREE.Color();
  const _envAmbRoad = new THREE.Color();
  const _envWaterDeep = new THREE.Color();
  const _envWaterShallow = new THREE.Color();
  const _envHemiGroundMix = new THREE.Color(0x334155);
  const _envSunDir = new THREE.Vector3();

  function syncDynamicEnvironment() {
    const t = activeTimeState;
    const w = liveWeather;
    const rt = RT_PRESETS[rtLevelIdx];

    _envSkyTop.setHex(t.skyTop).multiplyScalar(w.skyDarken);
    _envSkyHor.setHex(t.skyHorizon).multiplyScalar(w.skyDarken);
    _envSkyBot.setHex(t.skyBottom).multiplyScalar(w.skyDarken);
    _envFogCol.setHex(t.fog).multiplyScalar(w.skyDarken);
    const fogDensity = t.fogDensity * w.fogMult;
    const headlightsOn = t.headlights || w.forceHeadlights;
    _envSunDir.set(t.sunPos[0], t.sunPos[1], t.sunPos[2]).normalize();
    _envSunCol.setHex(t.sunColor).multiplyScalar(w.sunMult);

    if (!scene.background) scene.background = _envFogCol.clone();
    else scene.background.copy(_envFogCol);

    if (!scene.fog) scene.fog = new THREE.FogExp2(_envFogCol.getHex(), fogDensity);
    else {
      scene.fog.color.copy(_envFogCol);
      scene.fog.density = fogDensity;
    }

    world.skyUniforms.uTopColor.value.copy(_envSkyTop);
    world.skyUniforms.uHorizonColor.value.copy(_envSkyHor);
    world.skyUniforms.uBottomColor.value.copy(_envSkyBot);
    world.skyUniforms.uSunDir.value.copy(_envSunDir);
    world.skyUniforms.uSunColor.value.copy(_envSunCol);
    world.skyUniforms.uNightMix.value = t.nightMix || 0.0;
    world.skyUniforms.uCloudCover.value = w.cloudCover;

    sunLight.color.setHex(t.sunColor);
    sunLight.intensity = t.sunIntensity * w.sunMult;
    if (world.roadShadowMat) {
      const baseOp = t.name === "DAY" ? 0.46 : t.name === "SUNSET" ? 0.38 : 0.22;
      world.roadShadowMat.opacity = baseOp * THREE.MathUtils.clamp(w.sunMult, 0.14, 1.0);
    }

    hemiLight.color.setHex(t.hemiSky);
    hemiLight.groundColor.setHex(t.hemiGround).lerp(_envHemiGroundMix, 0.35);
    hemiLight.intensity = (t.hemiIntensity + 0.22) * (0.72 + 0.28 * w.skyDarken);

    fillLight.color.setHex(t.name === "SUNSET" ? 0x93b4f5 : t.name === "NIGHT" ? 0x3b659e : 0xbfe0ff);
    fillLight.intensity = (t.name === "NIGHT" ? 0.34 : 0.56) * (0.7 + 0.3 * w.skyDarken);
    fillLight.position.set(-t.sunPos[0] * 0.45, Math.max(120, t.sunPos[1] * 0.55), -t.sunPos[2] * 0.45);

    world.bulbMat.emissiveIntensity = headlightsOn ? 2.8 : 0.15;
    headlightMat.emissiveIntensity = headlightsOn ? 3.4 : 0.45;
    world.setTrafficLighting(headlightsOn, rtEnabled);

    _envAmbRoad.setHex(t.ambientRoad).multiplyScalar(0.75 + 0.25 * w.skyDarken);
    world.setRoadUniform("uSunDir", _envSunDir);
    world.setRoadUniform("uSunColor", _envSunCol);
    world.setRoadUniform("uAmbientColor", _envAmbRoad);
    world.setRoadUniform("uFogColor", _envFogCol);
    world.setRoadUniform("uFogDensity", fogDensity);
    world.setRoadUniform("uHeadlightsOn", headlightsOn ? 1.0 : 0.0);
    world.setRoadUniform("uRainIntensity", w.rainIntensity);
    const hasPlanarRT = rtEnabled && RT_PRESETS[rtLevelIdx].planarScale > 0;
    const roadPlanarActive = hasPlanarRT && !car.inTunnel && car.y > -1.2;
    world.setRoadUniform("uRTEnabled", roadPlanarActive ? 1.0 : 0.0);

    _envWaterDeep.setHex(t.waterDeep).multiplyScalar(0.75 + 0.25 * w.skyDarken);
    _envWaterShallow.setHex(t.waterShallow).multiplyScalar(0.75 + 0.25 * w.skyDarken);
    world.setWaterUniform("uSunDir", _envSunDir);
    world.setWaterUniform("uSunColor", _envSunCol);
    world.setWaterUniform("uDeepColor", _envWaterDeep);
    world.setWaterUniform("uShallowColor", _envWaterShallow);
    world.setWaterUniform("uFogColor", _envFogCol);
    world.setWaterUniform("uFogDensity", fogDensity);
    world.setWaterUniform("uHeadlightsOn", headlightsOn ? 1.0 : 0.0);
    world.setWaterUniform("uWaveStrength", w.waveStrength);
    world.setWaterUniform("uRainIntensity", w.rainIntensity);
    world.setWaterUniform("uRTEnabled", hasPlanarRT ? 1.0 : 0.0);

    // Smooth continuous window glow, neon glow & exposure during 24h cycle
    renderer.toneMappingExposure = t.exposure * (rt.ultraFX ? 1.05 : 1.0);
    for (let i = 0; i < world.buildingMaterials.length; i++) {
      world.buildingMaterials[i].emissiveIntensity = t.windowGlow;
    }
    const neonMult = rt.ultraFX ? 1.18 : 1.0;
    for (let i = 0; i < world.neonMaterials.length; i++) {
      world.neonMaterials[i].emissiveIntensity = t.neonGlow * neonMult;
    }
    if (dynamicCycle && frameCounter % 15 === 0) {
      document.getElementById("time-label").textContent = formatClock24(timeOfDay);
    }
  }

  let currentShadowSize = 2048;

  function setShadowMapResolution(size) {
    if (!size || size === currentShadowSize) return;
    currentShadowSize = size;
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
    sunLight.shadow.mapSize.set(size, size);
    sunLight.shadow.radius = size >= 4096 ? 1.8 : 2.6;
    sunLight.shadow.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
  }

  function syncEnvMapTexture(tex) {
    if (bodyMat.envMap) bodyMat.envMap = tex;
    if (secondaryWhiteMat.envMap) secondaryWhiteMat.envMap = tex;
    if (cabinMat.envMap) cabinMat.envMap = tex;
    if (chromeMat.envMap) chromeMat.envMap = tex;
    if (world.buildingMaterials) {
      for (let i = 0; i < world.buildingMaterials.length; i++) {
        if (world.buildingMaterials[i].envMap) world.buildingMaterials[i].envMap = tex;
      }
    }
    if (world.aiGlassMat && world.aiGlassMat.envMap) world.aiGlassMat.envMap = tex;
    if (world.sidewalkMat && world.sidewalkMat.envMap) world.sidewalkMat.envMap = tex;
    if (world.envReflectiveMats) {
      for (let i = 0; i < world.envReflectiveMats.length; i++) {
        if (world.envReflectiveMats[i].envMap) world.envReflectiveMats[i].envMap = tex;
      }
    }
  }

  function rebuildCubeCamera(size) {
    if (!size || size === currentCubeSize) return;
    currentCubeSize = size;
    cubeRigs.forEach((rig) => {
      scene.remove(rig.cam);
      rig.rt.dispose();
    });
    cubeRigs = [makeCubeRig(size), makeCubeRig(size)];
    cubeReadIdx = 0;
    cubeRenderTarget = cubeRigs[cubeReadIdx].rt;
    lastCubeFrame = -999;
    cubePassActive = false;
    cubeFaceCursor = 0;
    forceFullCubeRefresh = true;
  }

  function setMatEnvMap(m, tex, intensity) {
    const hadEnv = Boolean(m.envMap);
    const hasEnv = Boolean(tex);
    m.envMap = tex;
    m.envMapIntensity = intensity;
    if (hadEnv !== hasEnv) m.needsUpdate = true;
  }

  function applyDynamicResolution() {
    const rt = RT_PRESETS[rtLevelIdx];
    const fpsMode = FPS_MODES[fpsModeIdx];
    const isTouch = Boolean(window.HorizonControls && window.HorizonControls.isTouchDevice);
    const scaleMult = fpsMode === "MAX" ? (isTouch ? 0.68 : 0.78) : fpsMode === "AUTO" ? dynScale : 1.0;
    const minDpr = fpsMode === "OFF" ? 1.0 : (isTouch ? 0.55 : 0.62);
    const effDprCap = isTouch ? Math.min(1.0, rt.dprCap) : rt.dprCap;
    const dpr = Math.max(minDpr, Math.min(window.devicePixelRatio || 1, effDprCap) * scaleMult);

    if (Math.abs(renderer.getPixelRatio() - dpr) > 0.05) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.getDrawingBufferSize(drawingBufferSize);
      postProcess.resize(drawingBufferSize.x, drawingBufferSize.y);
      world.setRoadUniform("uResolution", drawingBufferSize);
      world.setWaterUniform("uResolution", drawingBufferSize);
    }

    if (rt.enabled && rt.planarScale > 0) {
      const basePlanar = isTouch ? Math.min(0.32, rt.planarScale) : rt.planarScale;
      const tierMult = fpsMode === "MAX" || adaptivePerfTier >= 2 ? 0.56 : adaptivePerfTier === 1 ? 0.78 : Math.min(1.0, scaleMult + 0.08);
      const pScale = basePlanar * tierMult;
      const rw = Math.max(192, Math.floor(window.innerWidth * pScale));
      const rh = Math.max(192, Math.floor(window.innerHeight * pScale));
      if (Math.abs(reflTarget.width - rw) > 16 || Math.abs(reflTarget.height - rh) > 16) {
        reflTarget.setSize(rw, rh);
      }
    }

    const activeCloudSteps =
      isTouch
        ? Math.min(3, rt.cloudSteps)
        : fpsMode === "MAX" || adaptivePerfTier >= 2
        ? Math.min(4, rt.cloudSteps)
        : adaptivePerfTier === 1
        ? Math.max(4, rt.cloudSteps - 2)
        : rt.cloudSteps;
    world.skyUniforms.uCloudSteps.value = activeCloudSteps;

    if (world.grassBladesMesh) {
      world.grassBladesMesh.visible = Boolean(rt.grass) && fpsMode !== "MAX" && adaptivePerfTier < 2 && car.y < 14.0;
    }
  }

  function applyEnvironment() {
    const t = activeTimeState;
    const targetW = WEATHER_PRESETS[weatherIndex];
    const rt = RT_PRESETS[rtLevelIdx];
    rtEnabled = rt.enabled;

    const fpsMode = FPS_MODES[fpsModeIdx];
    applyDynamicResolution();

    if (rt.enabled && rt.cubeSize > 0) {
      rebuildCubeCamera(fpsMode === "MAX" ? Math.min(128, rt.cubeSize) : rt.cubeSize);
    }
    if (rt.shadows) {
      setShadowMapResolution(rt.shadowMapSize || 2048);
    }

    renderer.toneMappingExposure = t.exposure * (rt.ultraFX ? 1.05 : 1.0);
    world.buildingMaterials.forEach((m) => {
      m.emissiveIntensity = t.windowGlow;
      const isGlass = world.glassFacadeMats && world.glassFacadeMats.includes(m);
      if (!isGlass) {
        setMatEnvMap(m, rt.allBldgEnv > 0 ? cubeRenderTarget.texture : null, rt.allBldgEnv || 0.0);
      }
    });
    world.neonMaterials.forEach((m) => (m.emissiveIntensity = t.neonGlow * (rt.ultraFX ? 1.18 : 1.0)));

    if (world.glassFacadeMats) {
      world.glassFacadeMats.forEach((m) => {
        setMatEnvMap(m, rt.enabled && rt.glassEnv > 0 ? cubeRenderTarget.texture : null, rt.glassEnv);
      });
    }
    if (world.aiGlassMat) {
      setMatEnvMap(
        world.aiGlassMat,
        rt.enabled ? cubeRenderTarget.texture : null,
        rt.ultraFX ? 1.8 : rt.enabled ? 0.95 : 0.0
      );
    }
    if (world.envReflectiveMats) {
      world.envReflectiveMats.forEach((m) => {
        setMatEnvMap(
          m,
          rt.enabled && rt.cubeSize > 0 ? cubeRenderTarget.texture : null,
          rt.ultraFX ? 1.05 : rt.enabled ? 0.65 : 0.0
        );
      });
    }
    if (world.sidewalkMat) {
      world.sidewalkMat.roughness = rt.ultraFX ? 0.80 : 0.88;
      setMatEnvMap(world.sidewalkMat, rt.ultraFX ? cubeRenderTarget.texture : null, rt.ultraFX ? 0.22 : 0.0);
    }

    const fpsBtn = document.getElementById("btn-fps");
    const fpsModeLbl = document.getElementById("fps-mode-label");
    if (fpsModeLbl) fpsModeLbl.textContent = fpsMode;
    if (fpsBtn) {
      fpsBtn.classList.toggle("active", fpsMode !== "OFF");
      fpsBtn.classList.toggle("fps-max", fpsMode === "MAX");
    }

    applyPaintFinish();

    setMatEnvMap(secondaryWhiteMat, rt.enabled ? cubeRenderTarget.texture : null, rt.carEnv * 0.8);

    cabinMat.roughness = rt.enabled ? 0.04 : 0.45;
    setMatEnvMap(cabinMat, rt.enabled ? cubeRenderTarget.texture : null, rt.carEnv * 1.15);

    setMatEnvMap(chromeMat, rt.enabled ? cubeRenderTarget.texture : null, rt.carEnv * 0.95);

    world.setRoadUniform("uReflBoost", rt.reflBoost);
    world.setWaterUniform("uReflBoost", rt.reflBoost);

    sunLight.castShadow = rt.shadows;
    world.roadShadowGroup.visible = rt.shadows;
    syncDynamicEnvironment();

    const headlightsOn = t.headlights || liveWeather.forceHeadlights;
    volumetricBeams.forEach((b) => (b.visible = rt.enabled && headlightsOn));
    if (headSpot) headSpot.intensity = rt.enabled && headlightsOn ? 3.4 : headlightsOn ? 1.4 : 0;

    document.getElementById("time-label").textContent = dynamicCycle ? formatClock24(timeOfDay) : activeTimeState.name;
    const cycLbl = document.getElementById("cycle-label");
    const cycBtn = document.getElementById("btn-cycle");
    if (cycLbl) cycLbl.textContent = dynamicCycle ? "AUTO" : "OFF";
    if (cycBtn) cycBtn.classList.toggle("active", dynamicCycle);
    document.getElementById("weather-label").textContent = targetW.name;
    document.getElementById("btn-weather").classList.toggle("active", targetW.name !== "CLEAR");

    document.getElementById("rt-label").textContent = rt.name;
    const rtBtnEl = document.getElementById("btn-rt");
    rtBtnEl.classList.toggle("active", rt.enabled);
    rtBtnEl.classList.toggle("rt-ultra", Boolean(rt.ultraFX));

    document.getElementById("traffic-label").textContent = trafficEnabled ? "ON" : "OFF";
    document.getElementById("btn-traffic").classList.toggle("active", trafficEnabled);
  }

  function updateGarageTelemetryUI(carId = activeCarId) {
    const cp = getCarProfile(carId);
    const odoEl = document.getElementById("garage-odo");
    const topEl = document.getElementById("garage-top");
    const bestEl = document.getElementById("garage-best");
    const washBtn = document.getElementById("btn-wash-car");

    if (odoEl) odoEl.textContent = `${cp.odometerKm.toFixed(1)} km`;
    if (topEl) topEl.textContent = `${Math.round(cp.topSpeedKmh)} km/h`;
    if (bestEl) {
      if (cp.bestLapSec && isFinite(cp.bestLapSec)) {
        const mins = Math.floor(cp.bestLapSec / 60);
        const rem = cp.bestLapSec % 60;
        const whole = Math.floor(rem);
        const hund = Math.floor((rem - whole) * 100);
        bestEl.textContent = `${mins}:${String(whole).padStart(2, "0")}.${String(hund).padStart(2, "0")}`;
      } else {
        bestEl.textContent = "--:--.--";
      }
    }
    if (washBtn) {
      const dirty = (cp.dirtLevel || 0) > 0.04;
      washBtn.classList.toggle("clean-state", !dirty);
      washBtn.textContent = dirty ? `WASH (${Math.round(cp.dirtLevel * 100)}%)` : "CLEAN";
    }
  }

  function selectPaintColor(hex, persist = true) {
    activePaintHex = hex;
    bodyMat.color.set(hex);
    bodyShaderUniforms.uPearlColor.value.copy(computePearlShiftColor(hex));

    let matchedPreset = false;
    document.querySelectorAll(".swatch").forEach((sw) => {
      if (!sw.dataset.color) return;
      const match = sw.dataset.color.toLowerCase() === hex.toLowerCase();
      sw.classList.toggle("selected", match);
      if (match) {
        matchedPreset = true;
        document.getElementById("paint-name").textContent = sw.dataset.name;
      }
    });
    const customSw = document.querySelector(".custom-swatch");
    const customInp = document.getElementById("garage-custom-color");
    if (customSw) customSw.classList.toggle("selected", !matchedPreset);
    if (customInp && /^#[0-9a-fA-F]{6}$/.test(hex)) customInp.value = hex;
    if (!matchedPreset) {
      document.getElementById("paint-name").textContent = `Custom (${hex.toUpperCase()})`;
    }

    if (persist) {
      getCarProfile(activeCarId).paintHex = hex;
      profileDirty = true;
    }
  }

  function selectPaintFinish(finishId, persist = true) {
    if (!Object.prototype.hasOwnProperty.call(PAINT_FINISHES, finishId)) finishId = "metallic";
    activeFinishId = finishId;
    const fin = PAINT_FINISHES[finishId];

    document.querySelectorAll("[data-finish]").forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.finish === finishId);
    });
    const fNameEl = document.getElementById("finish-name");
    if (fNameEl) fNameEl.textContent = fin.name;

    applyPaintFinish();

    if (persist) {
      getCarProfile(activeCarId).finishId = finishId;
      profileDirty = true;
    }
  }

  function selectLivery(liveryId, persist = true) {
    if (!Object.prototype.hasOwnProperty.call(LIVERY_DEFS, liveryId)) liveryId = "clean";
    activeLiveryId = liveryId;
    const def = LIVERY_DEFS[liveryId];

    bodyShaderUniforms.uLiveryMode.value = def.mode;

    document.querySelectorAll("[data-livery]").forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.livery === liveryId);
    });
    const lNameEl = document.getElementById("livery-name");
    if (lNameEl) lNameEl.textContent = def.name;

    const accentPicker = document.getElementById("accent-picker");
    if (accentPicker) accentPicker.classList.toggle("hidden", liveryId === "clean");

    if (persist) {
      getCarProfile(activeCarId).liveryId = liveryId;
      profileDirty = true;
    }
  }

  function selectAccentColor(hex, persist = true) {
    activeAccentHex = hex;
    bodyShaderUniforms.uLiveryColor.value.set(hex);

    document.querySelectorAll(".accent-swatch").forEach((sw) => {
      const match = sw.dataset.accent.toLowerCase() === hex.toLowerCase();
      sw.classList.toggle("selected", match);
      if (match) {
        const aNameEl = document.getElementById("accent-name");
        if (aNameEl) aNameEl.textContent = sw.dataset.name;
      }
    });

    if (persist) {
      getCarProfile(activeCarId).accentHex = hex;
      profileDirty = true;
    }
  }

  function washPlayerCar() {
    const cp = getCarProfile(activeCarId);
    cp.dirtLevel = 0;
    if (typeof car !== "undefined") {
      car.dirtLevel = 0;
      car.tireGrassDebris = 0;
    }
    for (let i = 0; i < wheelDebrisGroups.length; i++) wheelDebrisGroups[i].visible = false;
    bodyShaderUniforms.uCarDirt.value = 0;
    updateGarageTelemetryUI(activeCarId);
    saveProfile();
    audio.playPuddleWhoosh(18);
    showBanner("VEHICLE WASHED & DETAILED");
  }

  function selectGarageCar(carId, loadSavedStyle = true) {
    const sp = VEHICLE_SPECS[carId];
    if (!sp) return;

    const cp = getCarProfile(carId);
    profileStore.activeCarId = carId;
    profileDirty = true;

    document.querySelectorAll(".car-option").forEach((el) => {
      el.classList.toggle("selected", el.dataset.car === carId);
    });

    document.getElementById("spec-car-name").textContent = sp.name;
    const aeroNoteEl = document.getElementById("spec-aero-note");
    if (aeroNoteEl) aeroNoteEl.textContent = sp.aeroNote;

    document.getElementById("spec-speed").style.width = `${sp.stats.speed}%`;
    document.getElementById("spec-accel").style.width = `${sp.stats.accel}%`;
    document.getElementById("spec-grip").style.width = `${sp.stats.grip}%`;
    const aeroBar = document.getElementById("spec-aero");
    if (aeroBar) aeroBar.style.width = `${sp.stats.aero}%`;
    document.getElementById("spec-drift").style.width = `${sp.stats.drift}%`;

    const metrics = CAR_SHADER_METRICS[carId] || CAR_SHADER_METRICS.gt;
    bodyShaderUniforms.uTwoToneY.value = metrics.twoToneY;
    bodyShaderUniforms.uDirtBaseY.value = metrics.dirtBaseY;
    bodyShaderUniforms.uDirtHeight.value = metrics.dirtHeight;
    bodyShaderUniforms.uWheelZ.value = sp.wheelZ;

    rebuildPlayerCarModel(carId);

    if (loadSavedStyle) {
      const fs = FACTORY_STYLES[carId] || { color: sp.defaultColor, finish: "metallic", livery: "clean", accent: "#f8fafc" };
      selectPaintColor(cp.paintHex || fs.color, false);
      selectPaintFinish(cp.finishId || fs.finish, false);
      selectLivery(cp.liveryId || fs.livery, false);
      selectAccentColor(cp.accentHex || fs.accent, false);
    }

    if (typeof car !== "undefined") {
      car.dirtLevel = cp.dirtLevel || 0;
      car.tireGrassDebris = 0;
      bodyShaderUniforms.uCarDirt.value = car.dirtLevel;
      if (typeof manualGear !== "undefined") manualGear = 0;
      if (Array.isArray(wheelDebrisGroups)) {
        for (let i = 0; i < wheelDebrisGroups.length; i++) wheelDebrisGroups[i].visible = false;
      }
    }

    applyEnvironment();
    syncTransmissionUI();
    updateGarageTelemetryUI(carId);
    onCarSwapped(carId);
  }

  function toggleGarage(forceState = null) {
    garageOpen = forceState !== null ? forceState : !garageOpen;
    if (garageOpen) {
      if (mapOpen) toggleMap(false);
      if (typeof speedoOpen !== "undefined" && speedoOpen) toggleSpeedoModal(false);
      if (typeof guiOpen !== "undefined" && guiOpen) toggleGuiModal(false);
      if (typeof pitOpen !== "undefined" && pitOpen) togglePitModal(false);
      if (typeof hudEditMode !== "undefined" && hudEditMode) toggleHudEditMode(false);
    }
    garageModal.classList.toggle("hidden", !garageOpen);
    if (garageOpen) {
      updateGarageTelemetryUI(activeCarId);
    } else {
      saveProfile();
      showBanner(`VEHICLE: ${activeSpec.name.toUpperCase()}`);
    }
  }

  function toggleSiren() {
    if (!activeSpec.isPolice) return;
    sirenActive = !sirenActive;
    const btn = document.getElementById("btn-siren");
    const lbl = document.getElementById("siren-label");
    if (btn) btn.classList.toggle("siren-on", sirenActive);
    if (lbl) lbl.textContent = sirenActive ? "ON" : "OFF";
    showBanner(sirenActive ? "PATROL SIREN: ON" : "PATROL SIREN: OFF");
  }

  function toggleRayTracing() {
    rtLevelIdx = (rtLevelIdx + 1) % RT_PRESETS.length;
    profileStore.rtLevelIdx = rtLevelIdx;
    profileDirty = true;
    lastCubeFrame = -999;
    forceFullCubeRefresh = true;
    dynScale = 1.0;
    adaptivePerfTier = (typeof FPS_MODES !== "undefined" && FPS_MODES[fpsModeIdx] === "MAX") ? 2 : 0;
    fpsGoodStreak = 0;
    applyEnvironment();
    if (RT_PRESETS[rtLevelIdx].shadows) renderer.shadowMap.needsUpdate = true;
    showBanner(`RAY TRACING: ${RT_PRESETS[rtLevelIdx].name}`);
  }

  function cycleFpsMode() {
    fpsModeIdx = (fpsModeIdx + 1) % FPS_MODES.length;
    profileStore.fpsModeIdx = fpsModeIdx;
    profileDirty = true;
    lastCubeFrame = -999;
    forceFullCubeRefresh = true;
    dynScale = 1.0;
    adaptivePerfTier = FPS_MODES[fpsModeIdx] === "MAX" ? 2 : 0;
    fpsGoodStreak = 0;
    applyEnvironment();
    const m = FPS_MODES[fpsModeIdx];
    showBanner(m === "MAX" ? "FPS BOOST: MAX PERFORMANCE" : m === "AUTO" ? "FPS BOOST: AUTO 60 FPS" : "FPS BOOST: OFF (NATIVE)");
  }

  function toggleTraffic() {
    trafficEnabled = !trafficEnabled;
    applyEnvironment();
    showBanner(trafficEnabled ? "TRAFFIC & BOATS: ON" : "TRAFFIC & BOATS: OFF");
  }

  function cycleWeather() {
    weatherIndex = (weatherIndex + 1) % WEATHER_PRESETS.length;
    applyEnvironment();
    const name = WEATHER_PRESETS[weatherIndex].name;
    if (name === "CLEAR" && (roadMoisture > 0.15 || puddleLevel > 0.15)) {
      showBanner("WEATHER: CLEAR — ROADS DRYING, PUDDLES LINGERING");
    } else if (name === "RAIN" || name === "STORM") {
      showBanner(`WEATHER: ${name} — CLOUDS GATHERING`);
    } else {
      showBanner(`WEATHER: ${name}`);
    }
  }

  function cycleTimeOfDay() {
    timeIndex = (timeIndex + 1) % TIME_PRESETS.length;
    timeOfDay = PRESET_HOURS[timeIndex];
    forceFullCubeRefresh = true;
    evaluateTimeOfDay(timeOfDay);
    applyEnvironment();
    showBanner(`TIME: ${TIME_PRESETS[timeIndex].name}`);
  }

  let manualTransmission = false;
  let manualGear = 0; // -1 = R, 0 = N, 1..6 = forward gears
  let revLimiterPopTimer = 0;

  function syncTransmissionUI() {
    const isEV = activeSpec.soundType === "ev";
    const isAir = Boolean(activeSpec.isAircraft);
    const activeManual = manualTransmission && !isEV && !isAir;

    const transBtn = document.getElementById("btn-trans");
    const transLbl = document.getElementById("trans-label");
    if (transLbl) transLbl.textContent = isAir ? "AIR" : isEV ? "EV" : activeManual ? "MANUAL" : "AUTO";
    if (transBtn) transBtn.classList.toggle("active", activeManual);

    const gearBoxEl = document.getElementById("gear-box");
    const gearModeLbl = document.getElementById("gear-mode-lbl");
    if (gearModeLbl) gearModeLbl.textContent = isAir ? "AIR" : isEV ? "EV" : activeManual ? "MAN" : "AUTO";
    if (gearBoxEl) gearBoxEl.classList.toggle("manual-mode", activeManual);

    if (window.HorizonControls && window.HorizonControls.syncManualShiftUI) {
      window.HorizonControls.syncManualShiftUI(manualTransmission && !isAir, isEV || isAir);
    }
  }

  function toggleTransmission() {
    if (activeSpec.isAircraft) {
      showBanner(`${activeSpec.name.toUpperCase()} · AIRCRAFT THRUST MODE`);
      return;
    }
    if (activeSpec.soundType === "ev") {
      showBanner(`${activeSpec.name.toUpperCase()} · SINGLE-SPEED DIRECT DRIVE`);
      return;
    }
    manualTransmission = !manualTransmission;
    profileStore.transmission = manualTransmission ? "MANUAL" : "AUTO";
    profileDirty = true;
    if (manualTransmission) {
      manualGear = THREE.MathUtils.clamp(car.gearNum || 0, -1, 6);
    }
    syncTransmissionUI();
    showBanner(manualTransmission ? "SHIFT: MANUAL [Q / E]" : "SHIFT: AUTOMATIC");
  }

  function shiftGear(delta) {
    if (!manualTransmission || activeSpec.soundType === "ev" || activeSpec.isAircraft) return;

    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    const fwdSpd = car.vx * fx + car.vz * fz;

    let next = THREE.MathUtils.clamp(manualGear + delta, -1, 6);

    // Block accidental shift into N or R while moving forward > 5 km/h
    if (delta < 0 && fwdSpd > 1.4 && next < 1) {
      next = 1;
    }
    // Block shifting from R directly into forward gears while reversing > 5 km/h
    if (delta > 0 && fwdSpd < -1.4 && next > 0) {
      next = 0;
    }

    if (next === manualGear) return;
    const prev = manualGear;
    manualGear = next;

    if (prev >= 1 && next >= 1) {
      audio.playGearShiftPop();
      car.suspVel -= delta > 0 ? 0.14 : 0.08;
    }
  }

  function cycleCamera() {
    cameraModeIdx = (cameraModeIdx + 1) % CAMERA_MODES.length;
    document.getElementById("cam-label").textContent = CAMERA_MODES[cameraModeIdx];
  }

  document.querySelectorAll(".car-option").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      selectGarageCar(btn.dataset.car, true);
    });
  });

  document.querySelectorAll(".swatch[data-color]").forEach((sw) => {
    sw.addEventListener("click", (e) => {
      e.currentTarget.blur();
      selectPaintColor(sw.dataset.color);
    });
  });

  document.querySelectorAll("[data-finish]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      selectPaintFinish(btn.dataset.finish);
    });
  });

  document.querySelectorAll("[data-livery]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      selectLivery(btn.dataset.livery);
    });
  });

  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.addEventListener("click", (e) => {
      e.currentTarget.blur();
      selectAccentColor(sw.dataset.accent);
    });
  });

  const washCarBtn = document.getElementById("btn-wash-car");
  if (washCarBtn) {
    washCarBtn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      washPlayerCar();
    });
  }

  const factoryStyleBtn = document.getElementById("btn-factory-style");
  if (factoryStyleBtn) {
    factoryStyleBtn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      const fs = FACTORY_STYLES[activeCarId] || { color: activeSpec.defaultColor, finish: "metallic", livery: "clean", accent: "#f8fafc" };
      selectPaintColor(fs.color, true);
      selectPaintFinish(fs.finish, true);
      selectLivery(fs.livery, true);
      selectAccentColor(fs.accent, true);
      audio.playChime(660, 990);
      showBanner(`FACTORY STYLE: ${activeSpec.name.toUpperCase()}`);
    });
  }

  const randomGarageBtn = document.getElementById("btn-garage-random");
  if (randomGarageBtn) {
    randomGarageBtn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      const cols = ["#e11d48", "#f97316", "#f59e0b", "#10b981", "#06b6d4", "#2563eb", "#7c3aed", "#ec4899", "#f8fafc", "#1e293b"];
      const fins = ["gloss", "metallic", "matte", "satin", "chrome", "pearl"];
      const livs = ["clean", "dual", "center", "twotone", "side"];
      const accs = ["#f8fafc", "#0f172a", "#facc15", "#ef4444", "#38bdf8", "#22c55e"];
      selectPaintColor(cols[Math.floor(Math.random() * cols.length)], true);
      selectPaintFinish(fins[Math.floor(Math.random() * fins.length)], true);
      selectLivery(livs[Math.floor(Math.random() * livs.length)], true);
      selectAccentColor(accs[Math.floor(Math.random() * accs.length)], true);
      audio.playChime(523, 880);
    });
  }

  const customColorInput = document.getElementById("garage-custom-color");
  if (customColorInput) {
    customColorInput.addEventListener("input", (e) => {
      selectPaintColor(e.target.value, true);
    });
  }

  let activeGarageCat = "all";
  let garageSearchQuery = "";
  function filterGarageList() {
    const q = garageSearchQuery.trim().toLowerCase();
    let shown = 0;
    const allOpts = document.querySelectorAll(".car-option");
    allOpts.forEach((btn) => {
      const id = btn.dataset.car;
      let cat = "street";
      if (["bushplane", "fighterjet"].includes(id)) cat = "air";
      else if (["supercar", "formula", "lmp", "gt3", "hyper", "chiron", "jesko", "evhyper", "vision", "jetcar"].includes(id)) cat = "track";
      else if (["rally", "buggy", "suv", "pickup", "monster"].includes(id)) cat = "offroad";
      else if (["ev", "police", "truck", "cybertruck"].includes(id)) cat = "utility";
      const txt = btn.textContent.toLowerCase();
      const matchCat = activeGarageCat === "all" || cat === activeGarageCat;
      const matchSearch = !q || txt.includes(q) || id.includes(q);
      const visible = matchCat && matchSearch;
      btn.classList.toggle("garage-hidden", !visible);
      if (visible) shown++;
    });
    const pill = document.getElementById("garage-count-pill");
    if (pill) pill.textContent = `${shown} / ${allOpts.length}`;
  }
  const garageSearchEl = document.getElementById("garage-search");
  if (garageSearchEl) {
    garageSearchEl.addEventListener("input", (e) => {
      garageSearchQuery = e.target.value || "";
      filterGarageList();
    });
  }
  document.querySelectorAll(".garage-cat-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      activeGarageCat = btn.dataset.gcat || "all";
      document.querySelectorAll(".garage-cat-btn").forEach((b) => b.classList.toggle("active", b === btn));
      filterGarageList();
    });
  });

  document.getElementById("garage-backdrop").addEventListener("click", () => toggleGarage(false));
  document.getElementById("btn-garage-close").addEventListener("click", () => toggleGarage(false));
  document.getElementById("btn-garage-drive").addEventListener("click", () => toggleGarage(false));

  const keys = {};
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    const tgt = e.target;
    const isTextInput = tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA" || tgt.tagName === "SELECT" || tgt.isContentEditable);
    if (code === "Escape") {
      if (mapOpen) { toggleMap(false); return; }
      if (hudEditMode) { toggleHudEditMode(false); return; }
      if (guiOpen) { toggleGuiModal(false); return; }
      if (speedoOpen) { toggleSpeedoModal(false); return; }
      if (pitOpen) { togglePitModal(false); return; }
      if (garageOpen) { toggleGarage(false); return; }
    }
    if (isTextInput || e.ctrlKey || e.metaKey || e.altKey) return;
    keys[code] = true;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
      e.preventDefault();
    }
    if (code !== "KeyM") audio.unlockAuto();
    if (e.repeat) return;

    if (code === "KeyF") {
      toggleMap();
      return;
    }
    if (code === "KeyG") {
      toggleGarage();
      return;
    }
    if (code === "KeyI" && !garageOpen && !mapOpen && !speedoOpen && !pitOpen && !hudEditMode) {
      toggleGuiModal();
      return;
    }
    if (code === "KeyO" && !garageOpen && !mapOpen && !guiOpen && !pitOpen && !hudEditMode) {
      cycleSpeedoStyle();
      return;
    }
    if (garageOpen || mapOpen || speedoOpen || guiOpen || pitOpen || hudEditMode) return;

    if (code === "KeyL") toggleSiren();
    if (code === "KeyU") toggleTransmission();
    if (code === "KeyE" && !activeSpec.isAircraft) shiftGear(1);
    if (code === "KeyQ" && !activeSpec.isAircraft) shiftGear(-1);
    if (code === "KeyJ" && activeSpec.isAircraft) cycleAircraftFlaps();
    if (code === "KeyZ" && activeSpec.isAircraft) toggleAircraftGear();
    if (code === "KeyB") cycleFpsMode();
    if (code === "KeyT") toggleRayTracing();
    if (code === "KeyP") toggleTraffic();
    if (code === "KeyV") cycleWeather();
    if (code === "KeyC") cycleCamera();
    if (code === "KeyN") cycleTimeOfDay();
    if (code === "KeyY") toggleDynamicCycle();
    if (code === "KeyX") cycleWarp();
    if (code === "KeyM") audio.toggle();
    if (code === "KeyR") resetCar();
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  function clearKeys() {
    for (const code in keys) {
      keys[code] = false;
    }
  }
  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearKeys();
  });

  window.addEventListener("pointerdown", (e) => {
    if (e.target.id !== "btn-sound" && !e.target.closest("#btn-sound")) {
      audio.unlockAuto();
    }
  });

  rebuildPlayerCarModel("gt");

  // === END OF PART 1/2 — PASTE PART 2/2 DIRECTLY BELOW THIS LINE ===
  // =========================================================================
  // 5. CONSOLE & MOBILE CONTROLS + 240Hz AERODYNAMICS & RIGID-BODY PHYSICS
  // =========================================================================
  const controls = window.HorizonControls;
  let guiInitialized = false;

  if (controls && controls.isTouchDevice) {
    reflTarget.setSize(
      Math.max(256, Math.floor(window.innerWidth * 0.5)),
      Math.max(256, Math.floor(window.innerHeight * 0.5))
    );
  }

  function stepGarageCar(delta) {
    const ids = Object.keys(VEHICLE_SPECS);
    const cur = ids.indexOf(activeCarId);
    const next = (cur + delta + ids.length) % ids.length;
    selectGarageCar(ids[next], true);
  }

  function stepGaragePaint(delta) {
    const swatches = Array.from(document.querySelectorAll(".swatch"));
    if (!swatches.length) return;
    let cur = swatches.findIndex((s) => s.classList.contains("selected"));
    if (cur < 0) cur = 0;
    const next = (cur + delta + swatches.length) % swatches.length;
    selectPaintColor(swatches[next].dataset.color);
  }

  if (controls) {
    controls.init({
      unlockAudio: () => audio.unlockAuto(),
      onTouchModeChange: () => { if (guiInitialized) applyGuiConfig(); },
      onBanner: (msg) => showBanner(msg),
      isGarageOpen: () => garageOpen,
      isMapOpen: () => mapOpen,
      toggleGarage: (force) => toggleGarage(force),
      toggleMap: (force) => toggleMap(force),
      stepGarageCar,
      stepGaragePaint,
      cycleCamera,
      cycleWeather,
      cycleTimeOfDay,
      cycleWarp,
      toggleRayTracing,
      toggleTraffic,
      toggleSiren,
      resetCar,
      isManualMode: () => manualTransmission && activeSpec.soundType !== "ev",
      shiftUp: () => shiftGear(1),
      shiftDown: () => shiftGear(-1),
    });
  }

  const GRAVITY_PHYS = 9.81;
  const AIR_DENSITY = 1.225;
  const GEAR_RATIOS = [3.55, 2.38, 1.68, 1.25, 0.96, 0.76];
  const BASE_GEAR_THRESH = [52, 98, 148, 202, 260, 345];

  const HANDLING_PROFILES = {
    gt: {
      mass: 1480,
      Iz: 2350,
      cgHeight: 0.46,
      tireMu: 1.9,
      brakeMu: 1.62,
      rearMuMult: 1.08,
      offroadMu: 1.05,
      wetMuDrop: 0.3,
      maxDriveForce: 16400,
      nitroForce: 7200,
      maxBrakeForce: 25500,
      brakeBiasFront: 0.64,
      awdFrontSplit: 0.15,
      cdA: 0.68,
      clFrontA: 0.34,
      clRearA: 0.54,
      sideArea: 2.6,
      drsDragCut: 0.18,
      drsRearDfCut: 0.22,
      airbrakeDragAdd: 0.58,
      airbrakeRearDfAdd: 0.48,
      pacejkaB: 13.5,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.1,
    },
    muscle: {
      mass: 1680,
      Iz: 2750,
      cgHeight: 0.52,
      tireMu: 1.78,
      brakeMu: 1.5,
      rearMuMult: 1.0,
      offroadMu: 0.98,
      wetMuDrop: 0.34,
      maxDriveForce: 19600,
      nitroForce: 7800,
      maxBrakeForce: 26800,
      brakeBiasFront: 0.66,
      awdFrontSplit: 0.0,
      cdA: 0.92,
      clFrontA: 0.12,
      clRearA: 0.22,
      sideArea: 3.1,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 12.0,
      pacejkaC: 1.18,
      tcsAllowSlip: 0.42,
    },
    supercar: {
      mass: 1360,
      Iz: 2100,
      cgHeight: 0.38,
      tireMu: 2.26,
      brakeMu: 1.92,
      rearMuMult: 1.09,
      offroadMu: 0.9,
      wetMuDrop: 0.34,
      maxDriveForce: 21400,
      nitroForce: 8600,
      maxBrakeForce: 29500,
      brakeBiasFront: 0.62,
      awdFrontSplit: 0.35,
      cdA: 0.62,
      clFrontA: 0.78,
      clRearA: 1.18,
      sideArea: 2.2,
      drsDragCut: 0.24,
      drsRearDfCut: 0.28,
      airbrakeDragAdd: 0.85,
      airbrakeRearDfAdd: 0.72,
      pacejkaB: 15.2,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.08,
    },
    formula: {
      mass: 840,
      Iz: 1280,
      cgHeight: 0.28,
      tireMu: 2.58,
      brakeMu: 2.35,
      rearMuMult: 1.1,
      offroadMu: 0.72,
      wetMuDrop: 0.4,
      maxDriveForce: 17600,
      nitroForce: 7200,
      maxBrakeForce: 27000,
      brakeBiasFront: 0.59,
      awdFrontSplit: 0.0,
      cdA: 0.86,
      clFrontA: 2.2,
      clRearA: 2.95,
      sideArea: 1.6,
      drsDragCut: 0.34,
      drsRearDfCut: 0.36,
      airbrakeDragAdd: 0.65,
      airbrakeRearDfAdd: 0.55,
      pacejkaB: 16.5,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.06,
    },
    lmp: {
      mass: 930,
      Iz: 1460,
      cgHeight: 0.31,
      tireMu: 2.48,
      brakeMu: 2.24,
      rearMuMult: 1.1,
      offroadMu: 0.78,
      wetMuDrop: 0.36,
      maxDriveForce: 19200,
      nitroForce: 8000,
      maxBrakeForce: 28500,
      brakeBiasFront: 0.6,
      awdFrontSplit: 0.32,
      cdA: 0.56,
      clFrontA: 1.85,
      clRearA: 2.55,
      sideArea: 2.0,
      drsDragCut: 0.26,
      drsRearDfCut: 0.3,
      airbrakeDragAdd: 0.72,
      airbrakeRearDfAdd: 0.6,
      pacejkaB: 15.8,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.06,
    },
    gt3: {
      mass: 1280,
      Iz: 1980,
      cgHeight: 0.39,
      tireMu: 2.32,
      brakeMu: 1.98,
      rearMuMult: 1.09,
      offroadMu: 0.86,
      wetMuDrop: 0.32,
      maxDriveForce: 18600,
      nitroForce: 7600,
      maxBrakeForce: 28200,
      brakeBiasFront: 0.61,
      awdFrontSplit: 0.0,
      cdA: 0.72,
      clFrontA: 1.05,
      clRearA: 1.55,
      sideArea: 2.4,
      drsDragCut: 0.2,
      drsRearDfCut: 0.24,
      airbrakeDragAdd: 0.68,
      airbrakeRearDfAdd: 0.56,
      pacejkaB: 15.0,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.08,
    },
    drift: {
      mass: 1340,
      Iz: 2120,
      cgHeight: 0.44,
      tireMu: 1.82,
      brakeMu: 1.58,
      rearMuMult: 0.96,
      offroadMu: 1.02,
      wetMuDrop: 0.3,
      maxDriveForce: 19200,
      nitroForce: 8200,
      maxBrakeForce: 24800,
      brakeBiasFront: 0.68,
      awdFrontSplit: 0.0,
      cdA: 0.78,
      clFrontA: 0.28,
      clRearA: 0.44,
      sideArea: 2.7,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 12.8,
      pacejkaC: 1.16,
      tcsAllowSlip: 0.55,
    },
    rally: {
      mass: 1280,
      Iz: 1950,
      cgHeight: 0.52,
      tireMu: 1.88,
      brakeMu: 1.66,
      rearMuMult: 1.04,
      offroadMu: 1.76,
      wetMuDrop: 0.18,
      maxDriveForce: 17800,
      nitroForce: 6800,
      maxBrakeForce: 25000,
      brakeBiasFront: 0.6,
      awdFrontSplit: 0.45,
      cdA: 0.88,
      clFrontA: 0.4,
      clRearA: 0.68,
      sideArea: 3.1,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 13.0,
      pacejkaC: 1.16,
      tcsAllowSlip: 0.18,
    },
    ev: {
      mass: 1860,
      Iz: 2850,
      cgHeight: 0.35,
      tireMu: 2.04,
      brakeMu: 1.74,
      rearMuMult: 1.09,
      offroadMu: 0.96,
      wetMuDrop: 0.28,
      maxDriveForce: 25800,
      nitroForce: 8400,
      maxBrakeForce: 33000,
      brakeBiasFront: 0.62,
      awdFrontSplit: 0.48,
      cdA: 0.44,
      clFrontA: 0.44,
      clRearA: 0.64,
      sideArea: 2.5,
      drsDragCut: 0.16,
      drsRearDfCut: 0.22,
      airbrakeDragAdd: 0.62,
      airbrakeRearDfAdd: 0.5,
      pacejkaB: 14.0,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.06,
    },
    buggy: {
      mass: 920,
      Iz: 1450,
      cgHeight: 0.56,
      tireMu: 1.76,
      brakeMu: 1.54,
      rearMuMult: 1.06,
      offroadMu: 1.88,
      wetMuDrop: 0.18,
      maxDriveForce: 14800,
      nitroForce: 6200,
      maxBrakeForce: 20500,
      brakeBiasFront: 0.58,
      awdFrontSplit: 0.4,
      cdA: 1.08,
      clFrontA: 0.14,
      clRearA: 0.22,
      sideArea: 2.4,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 12.2,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.22,
    },
    suv: {
      mass: 2220,
      Iz: 4050,
      cgHeight: 0.7,
      tireMu: 1.66,
      brakeMu: 1.44,
      rearMuMult: 1.1,
      offroadMu: 1.58,
      wetMuDrop: 0.2,
      maxDriveForce: 20600,
      nitroForce: 7400,
      maxBrakeForce: 33000,
      brakeBiasFront: 0.65,
      awdFrontSplit: 0.5,
      cdA: 1.38,
      clFrontA: 0.08,
      clRearA: 0.14,
      sideArea: 6.4,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 11.4,
      pacejkaC: 1.12,
      tcsAllowSlip: 0.08,
    },
    police: {
      mass: 1700,
      Iz: 2680,
      cgHeight: 0.5,
      tireMu: 2.0,
      brakeMu: 1.72,
      rearMuMult: 1.08,
      offroadMu: 1.2,
      wetMuDrop: 0.26,
      maxDriveForce: 20200,
      nitroForce: 8200,
      maxBrakeForce: 31000,
      brakeBiasFront: 0.63,
      awdFrontSplit: 0.4,
      cdA: 0.84,
      clFrontA: 0.24,
      clRearA: 0.36,
      sideArea: 3.2,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 13.8,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.1,
    },
    truck: {
      mass: 6200,
      Iz: 22500,
      cgHeight: 1.12,
      tireMu: 1.42,
      brakeMu: 1.18,
      rearMuMult: 1.16,
      offroadMu: 1.12,
      wetMuDrop: 0.26,
      maxDriveForce: 39500,
      nitroForce: 16000,
      maxBrakeForce: 68000,
      brakeBiasFront: 0.45,
      awdFrontSplit: 0.0,
      cdA: 3.1,
      clFrontA: 0.15,
      clRearA: 0.25,
      sideArea: 15.5,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 9.2,
      pacejkaC: 1.1,
      tcsAllowSlip: 0.08,
    },
    hyper: {
      mass: 1240,
      Iz: 1920,
      cgHeight: 0.35,
      tireMu: 2.42,
      brakeMu: 2.12,
      rearMuMult: 1.1,
      offroadMu: 0.84,
      wetMuDrop: 0.34,
      maxDriveForce: 22200,
      nitroForce: 9200,
      maxBrakeForce: 31500,
      brakeBiasFront: 0.61,
      awdFrontSplit: 0.32,
      cdA: 0.58,
      clFrontA: 1.45,
      clRearA: 2.15,
      sideArea: 2.1,
      drsDragCut: 0.28,
      drsRearDfCut: 0.30,
      airbrakeDragAdd: 0.88,
      airbrakeRearDfAdd: 0.76,
      pacejkaB: 15.8,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.07,
    },
    jdm: {
      mass: 1460,
      Iz: 2280,
      cgHeight: 0.45,
      tireMu: 2.08,
      brakeMu: 1.78,
      rearMuMult: 1.04,
      offroadMu: 1.16,
      wetMuDrop: 0.28,
      maxDriveForce: 19800,
      nitroForce: 8200,
      maxBrakeForce: 28200,
      brakeBiasFront: 0.62,
      awdFrontSplit: 0.38,
      cdA: 0.74,
      clFrontA: 0.46,
      clRearA: 0.76,
      sideArea: 2.7,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 14.0,
      pacejkaC: 1.16,
      tcsAllowSlip: 0.24,
    },
    classic: {
      mass: 1380,
      Iz: 2150,
      cgHeight: 0.48,
      tireMu: 1.84,
      brakeMu: 1.54,
      rearMuMult: 1.02,
      offroadMu: 1.04,
      wetMuDrop: 0.32,
      maxDriveForce: 16200,
      nitroForce: 7000,
      maxBrakeForce: 24500,
      brakeBiasFront: 0.65,
      awdFrontSplit: 0.0,
      cdA: 0.82,
      clFrontA: 0.14,
      clRearA: 0.24,
      sideArea: 2.5,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 12.6,
      pacejkaC: 1.16,
      tcsAllowSlip: 0.34,
    },
    cybertruck: {
      mass: 2680,
      Iz: 5100,
      cgHeight: 0.64,
      tireMu: 1.92,
      brakeMu: 1.62,
      rearMuMult: 1.08,
      offroadMu: 1.54,
      wetMuDrop: 0.22,
      maxDriveForce: 34500,
      nitroForce: 12800,
      maxBrakeForce: 42000,
      brakeBiasFront: 0.60,
      awdFrontSplit: 0.46,
      cdA: 1.12,
      clFrontA: 0.18,
      clRearA: 0.28,
      sideArea: 4.8,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 13.0,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.14,
    },
    pickup: {
      mass: 2350,
      Iz: 4600,
      cgHeight: 0.72,
      tireMu: 1.88,
      brakeMu: 1.58,
      rearMuMult: 1.06,
      offroadMu: 1.68,
      wetMuDrop: 0.22,
      maxDriveForce: 27800,
      nitroForce: 10800,
      maxBrakeForce: 36500,
      brakeBiasFront: 0.58,
      awdFrontSplit: 0.48,
      cdA: 1.32,
      clFrontA: 0.14,
      clRearA: 0.22,
      sideArea: 5.0,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 12.2,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.26,
    },
    monster: {
      mass: 3850,
      Iz: 9400,
      cgHeight: 1.06,
      tireMu: 1.72,
      brakeMu: 1.42,
      rearMuMult: 1.10,
      offroadMu: 1.64,
      wetMuDrop: 0.20,
      maxDriveForce: 41000,
      nitroForce: 15500,
      maxBrakeForce: 54000,
      brakeBiasFront: 0.54,
      awdFrontSplit: 0.50,
      cdA: 2.45,
      clFrontA: 0.10,
      clRearA: 0.18,
      sideArea: 8.6,
      drsDragCut: 0,
      drsRearDfCut: 0,
      airbrakeDragAdd: 0,
      airbrakeRearDfAdd: 0,
      pacejkaB: 10.6,
      pacejkaC: 1.12,
      tcsAllowSlip: 0.22,
    },
    chiron: {
      mass: 1620,
      Iz: 2450,
      cgHeight: 0.36,
      tireMu: 2.52,
      brakeMu: 2.25,
      rearMuMult: 1.10,
      offroadMu: 0.88,
      wetMuDrop: 0.32,
      maxDriveForce: 29500,
      nitroForce: 12400,
      maxBrakeForce: 39500,
      brakeBiasFront: 0.61,
      awdFrontSplit: 0.40,
      cdA: 0.46,
      clFrontA: 1.35,
      clRearA: 1.95,
      sideArea: 2.2,
      drsDragCut: 0.26,
      drsRearDfCut: 0.28,
      airbrakeDragAdd: 1.15,
      airbrakeRearDfAdd: 0.92,
      pacejkaB: 15.8,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.06,
    },
    jesko: {
      mass: 1320,
      Iz: 2050,
      cgHeight: 0.34,
      tireMu: 2.54,
      brakeMu: 2.26,
      rearMuMult: 1.11,
      offroadMu: 0.82,
      wetMuDrop: 0.34,
      maxDriveForce: 28800,
      nitroForce: 12800,
      maxBrakeForce: 38500,
      brakeBiasFront: 0.60,
      awdFrontSplit: 0.28,
      cdA: 0.38,
      clFrontA: 1.25,
      clRearA: 1.80,
      sideArea: 2.1,
      drsDragCut: 0.28,
      drsRearDfCut: 0.28,
      airbrakeDragAdd: 0.96,
      airbrakeRearDfAdd: 0.82,
      pacejkaB: 16.0,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.06,
    },
    evhyper: {
      mass: 1680,
      Iz: 2520,
      cgHeight: 0.34,
      tireMu: 2.56,
      brakeMu: 2.28,
      rearMuMult: 1.09,
      offroadMu: 0.92,
      wetMuDrop: 0.28,
      maxDriveForce: 36500,
      nitroForce: 13800,
      maxBrakeForce: 41000,
      brakeBiasFront: 0.60,
      awdFrontSplit: 0.46,
      cdA: 0.42,
      clFrontA: 1.40,
      clRearA: 2.05,
      sideArea: 2.2,
      drsDragCut: 0.24,
      drsRearDfCut: 0.26,
      airbrakeDragAdd: 0.92,
      airbrakeRearDfAdd: 0.78,
      pacejkaB: 16.2,
      pacejkaC: 1.15,
      tcsAllowSlip: 0.05,
    },
    vision: {
      mass: 980,
      Iz: 1520,
      cgHeight: 0.29,
      tireMu: 2.72,
      brakeMu: 2.48,
      rearMuMult: 1.12,
      offroadMu: 0.76,
      wetMuDrop: 0.34,
      maxDriveForce: 27400,
      nitroForce: 12600,
      maxBrakeForce: 37500,
      brakeBiasFront: 0.59,
      awdFrontSplit: 0.36,
      cdA: 0.36,
      clFrontA: 2.10,
      clRearA: 2.85,
      sideArea: 1.9,
      drsDragCut: 0.30,
      drsRearDfCut: 0.32,
      airbrakeDragAdd: 1.05,
      airbrakeRearDfAdd: 0.88,
      pacejkaB: 16.8,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.05,
    },
    jetcar: {
      mass: 1450,
      Iz: 3600,
      cgHeight: 0.32,
      tireMu: 2.60,
      brakeMu: 2.38,
      rearMuMult: 1.14,
      offroadMu: 0.72,
      wetMuDrop: 0.34,
      maxDriveForce: 44000,
      nitroForce: 22000,
      maxBrakeForce: 52000,
      brakeBiasFront: 0.58,
      awdFrontSplit: 0.30,
      cdA: 0.34,
      clFrontA: 1.95,
      clRearA: 2.65,
      sideArea: 2.6,
      drsDragCut: 0.32,
      drsRearDfCut: 0.30,
      airbrakeDragAdd: 1.65,
      airbrakeRearDfAdd: 1.15,
      pacejkaB: 16.2,
      pacejkaC: 1.14,
      tcsAllowSlip: 0.05,
    },
    bushplane: {
      mass: 1120,
      Iz: 3800,
      cgHeight: 0.78,
      tireMu: 2.35,
      brakeMu: 2.05,
      rearMuMult: 1.05,
      offroadMu: 1.48,
      wetMuDrop: 0.22,
      maxDriveForce: 22500,
      nitroForce: 11500,
      maxBrakeForce: 24000,
      brakeBiasFront: 0.45,
      awdFrontSplit: 0.50,
      cdA: 0.40,
      clFrontA: 0.0,
      clRearA: 0.0,
      sideArea: 3.8,
      drsDragCut: 0.0,
      drsRearDfCut: 0.0,
      airbrakeDragAdd: 0.85,
      airbrakeRearDfAdd: 0.0,
      pacejkaB: 11.5,
      pacejkaC: 1.12,
      tcsAllowSlip: 0.08,
    },
    fighterjet: {
      mass: 2400,
      Iz: 9200,
      cgHeight: 0.64,
      tireMu: 2.55,
      brakeMu: 2.35,
      rearMuMult: 1.10,
      offroadMu: 1.15,
      wetMuDrop: 0.26,
      maxDriveForce: 112000,
      nitroForce: 78000,
      maxBrakeForce: 76000,
      brakeBiasFront: 0.45,
      awdFrontSplit: 0.50,
      cdA: 0.22,
      clFrontA: 0.0,
      clRearA: 0.0,
      sideArea: 4.8,
      drsDragCut: 0.22,
      drsRearDfCut: 0.0,
      airbrakeDragAdd: 1.85,
      airbrakeRearDfAdd: 0.0,
      pacejkaB: 13.8,
      pacejkaC: 1.12,
      tcsAllowSlip: 0.05,
    },
  };

  const camPosCurrent = new THREE.Vector3(0, 5.5, 56);
  const camLookCurrent = new THREE.Vector3(0, 1.4, 38);
  const _fwdVec = new THREE.Vector3();

  const car = {
    x: WARP_POINTS[0].x,
    y: WARP_POINTS[0].y,
    z: WARP_POINTS[0].z,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: WARP_POINTS[0].heading,
    yawRate: 0,
    steerAngle: 0,
    throttlePedal: 0,
    brakePedal: 0,
    reverseHoldTimer: 0,
    nitro: 100,
    grounded: true,
    inWater: false,
    inTunnel: false,
    suspOffset: 0,
    suspVel: 0,
    pitch: 0,
    roll: 0,
    hitPitch: 0,
    hitPitchVel: 0,
    hitRoll: 0,
    hitRollVel: 0,
    slopePitch: 0,
    accelLong: 0,
    accelLat: 0,
    gear: "N",
    gearNum: 0,
    rpm: 850,
    airTime: 0,
    drifting: false,
    absActive: false,
    tcsActive: false,
    aeroMode: "OFF",
    drafting: false,
    downforceKg: 0,
    wingAngle: -0.14,
    slipAmount: 0,
    surfaceLabel: "DRY ASPHALT",
    surfaceClass: "dry",
    currentGrip: 1.9,
    wetUnderCar: 0,
    tireWetness: 0,
    tireGrassDebris: 0,
    tireHealth: [1, 1, 1, 1],
    tireWarnStage: 0,
    dirtLevel: 0,
    washing: false,
    flightPitch: 0,
    flightRoll: 0,
    flight: {
      iasKmh: 0,
      iasKt: 0,
      mach: 0,
      altM: 0,
      altAglM: 0,
      altFt: 0,
      vsiMs: 0,
      vsiFpm: 0,
      aoaDeg: 0,
      gLoad: 1.0,
      peakG: 1.0,
      pitchDeg: 0,
      rollDeg: 0,
      headingDeg: 0,
      throttleCmd: 0,
      flapsStage: 0,
      flapsDeg: 0,
      gearDown: true,
      gearDeploy: 1.0,
      stallWarning: false,
      overspeedWarning: false,
      pullUpWarning: false,
      groundEffect: 0,
    },
  };

  let stallBeepTimer = 0;
  let machBoomTriggered = false;
  let gearWarnCooldown = 0;
  const _wingtipTmp = new THREE.Vector3();

  function cycleAircraftFlaps() {
    if (!activeSpec.isAircraft) return;
    const f = car.flight;
    f.flapsStage = (f.flapsStage + 1) % 3;
    const degs = [0, 15, 30];
    const labels = ["UP (0°)", "TAKEOFF (15°)", "LANDING (30°)"];
    f.flapsDeg = degs[f.flapsStage];
    audio.playChime(520 + f.flapsStage * 110, 680 + f.flapsStage * 110);
    showBanner(`FLAPS: ${labels[f.flapsStage]}`);
  }

  function toggleAircraftGear() {
    if (!activeSpec.isAircraft) return;
    const f = car.flight;
    if (car.grounded && f.gearDown) {
      showBanner("GEAR LOCKED ON GROUND");
      return;
    }
    f.gearDown = !f.gearDown;
    audio.playChime(f.gearDown ? 420 : 620, f.gearDown ? 320 : 840);
    showBanner(f.gearDown ? "LANDING GEAR: DOWN" : "LANDING GEAR: RETRACTING UP");
  }

  let impactCooldown = 0;
  let splashCooldown = 0;
  let puddleWhooshCooldown = 0;
  let cameraTrauma = 0;
  let scrapeIntensity = 0;

  function teleportCar(x, y, z, heading, bannerMsg) {
    car.x = x;
    car.y = y;
    car.z = z;
    car.vx = 0;
    car.vy = 0;
    car.vz = 0;
    car.heading = heading;
    car.yawRate = 0;
    car.steerAngle = 0;
    car.gear = "N";
    car.gearNum = 0;
    car.rpm = 850;
    if (typeof manualGear !== "undefined") manualGear = 0;
    car.airTime = 0;
    car.airStartX = x;
    car.airStartZ = z;
    car.drifting = false;
    car.absActive = false;
    car.tcsActive = false;
    car.slipAmount = 0;
    car.wetUnderCar = 0;
    car.inTunnel = false;
    car.aeroMode = "AUTO";
    car.drafting = false;
    car.wingAngle = 0;
    car.reverseHoldTimer = 0;
    if (car.flight) {
      car.flight.flapsStage = 0;
      car.flight.flapsDeg = 0;
      car.flight.throttleCmd = 0;
      car.flight.groundEffect = 0;
      car.flight.iasKmh = 0;
      car.flight.iasKt = 0;
      car.flight.mach = 0;
      car.flight.stallWarning = false;
      car.flight.overspeedWarning = false;
      car.flight.pullUpWarning = false;
      car.flight.stallBeepTimer = 0;
      car.flight.gearWarnCooldown = 0;
    }
    car.throttlePedal = 0;
    car.brakePedal = 0;
    car.reverseHoldTimer = 0;
    car.suspOffset = 0;
    car.suspVel = 0;
    car.pitch = 0;
    car.roll = 0;
    car.flightPitch = 0;
    car.flightRoll = 0;
    car.flight.vsiMs = 0;
    car.flight.vsiFpm = 0;
    car.flight.aoaDeg = 0;
    car.flight.gLoad = 1.0;
    car.flight.peakG = 1.0;
    car.flight.gearDown = true;
    car.flight.gearDeploy = 1.0;
    car.flight.stallWarning = false;
    car.flight.overspeedWarning = false;
    car.flight.pullUpWarning = false;
    machBoomTriggered = false;
    car.hitPitch = 0;
    car.hitPitchVel = 0;
    car.hitRoll = 0;
    car.hitRollVel = 0;
    car.slopePitch = 0;
    car.accelLong = 0;
    car.accelLat = 0;
    car.nitro = 100;
    car.grounded = true;
    car.inWater = false;
    car.tireWetness = 0;
    car.tireGrassDebris = 0;
    cameraTrauma = 0;
    scrapeIntensity = 0;
    clearWaterTrails();
    resetSkidRibbon();
    if (world.resetWaterSim) world.resetWaterSim(renderer, x, z);
    pendingWaterImpact = 0;
    lastCubeFrame = -999;
    forceFullCubeRefresh = true;
    if (circuitState) {
      circuitState.prevRelDist = null;
      circuitState.lapNumber = 0;
      circuitState.lapTime = 0;
      circuitState.sectorStartTime = 0;
      circuitState.sectorIdx = 0;
      if (lapNumEl) lapNumEl.textContent = "OUT LAP";
      resetSectorPills();
    }

    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    camPosCurrent.set(car.x - fx * 11, car.y + 4.4, car.z - fz * 11);
    camLookCurrent.set(car.x + fx * 6, car.y + 1.4, car.z + fz * 6);

    if (bannerMsg) showBanner(bannerMsg);
  }

  function warpTo(idx) {
    const wp = WARP_POINTS[idx];
    const wLabel = document.getElementById("warp-label");
    if (wLabel) wLabel.textContent = wp.name;
    teleportCar(wp.x, wp.y, wp.z, wp.heading, `TRAVEL: ${wp.name}`);
  }

  function cycleWarp() {
    warpIndex = (warpIndex + 1) % WARP_POINTS.length;
    warpTo(warpIndex);
  }

  function resetCar() {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < WARP_POINTS.length; i++) {
      const d = Math.hypot(car.x - WARP_POINTS[i].x, car.z - WARP_POINTS[i].z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    warpIndex = bestIdx;
    warpTo(bestIdx);
    showBanner(`RESET: ${WARP_POINTS[bestIdx].name}`);
  }

  function testSphereVsVehicleOBB(sx, sz, sphereRad, cx, cz, halfW, halfL, heading) {
    const cosH = Math.cos(heading);
    const sinH = Math.sin(heading);
    const dx = sx - cx;
    const dz = sz - cz;

    const lx = dx * cosH - dz * sinH;
    const lz = -dx * sinH - dz * cosH;

    const clx = Math.max(-halfW, Math.min(lx, halfW));
    const clz = Math.max(-halfL, Math.min(lz, halfL));
    const dlx = lx - clx;
    const dlz = lz - clz;
    const dSq = dlx * dlx + dlz * dlz;

    if (dSq >= sphereRad * sphereRad) return null;

    let nlx = 0;
    let nlz = 0;
    let overlap = 0;

    if (dSq > 0.000001) {
      const d = Math.sqrt(dSq);
      nlx = dlx / d;
      nlz = dlz / d;
      overlap = sphereRad - d;
    } else {
      const penX = halfW - Math.abs(lx);
      const penZ = halfL - Math.abs(lz);
      if (penX < penZ) {
        nlx = lx >= 0 ? 1 : -1;
        overlap = penX + sphereRad;
      } else {
        nlz = lz >= 0 ? 1 : -1;
        overlap = penZ + sphereRad;
      }
    }

    const nx = nlx * cosH - nlz * sinH;
    const nz = -nlx * sinH - nlz * cosH;
    const contactX = cx + clx * cosH - clz * sinH;
    const contactZ = cz - clx * sinH - clz * cosH;
    return { nx, nz, overlap, contactX, contactZ };
  }

  function applyPlayerImpactRecoil(jx, jz, mass, strength) {
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    const rx = Math.cos(car.heading);
    const rz = -Math.sin(car.heading);

    const dvLong = (jx * fx + jz * fz) / mass;
    const dvLat = (jx * rx + jz * rz) / mass;

    car.hitPitchVel = THREE.MathUtils.clamp(car.hitPitchVel + dvLong * 0.16, -2.6, 2.6);
    car.hitRollVel = THREE.MathUtils.clamp(car.hitRollVel + dvLat * 0.22, -3.2, 3.2);
    car.suspVel -= Math.min(2.4, strength * 0.085);
  }

  function resolveCollisions() {
    const hp = HANDLING_PROFILES[activeSpec.id] || HANDLING_PROFILES.gt;
    const m1 = hp.mass;
    const invM1 = 1 / m1;
    const invI1 = 1 / hp.Iz;

    const nearby = world.getNearbyColliders(car.x, car.z);
    const sphereRad = activeSpec.bodyW * 0.47;
    const bumperOff = Math.max(0.85, activeSpec.bodyLen * 0.5 - sphereRad);
    const sphereOffsets = activeSpec.isSixWheel
      ? [-bumperOff, -bumperOff * 0.34, bumperOff * 0.34, bumperOff]
      : [-bumperOff, 0, bumperOff];

    let maxImpact = 0;
    let frameScrape = 0;

    for (let pass = 0; pass < 2; pass++) {
      const fx = -Math.sin(car.heading);
      const fz = -Math.cos(car.heading);

      for (let s = 0; s < sphereOffsets.length; s++) {
        const off = sphereOffsets[s];
        let sx = car.x + fx * off;
        let sz = car.z + fz * off;

        for (let i = 0; i < nearby.length; i++) {
          const c = nearby[i];
          const _vehH = activeSpec.id === "truck" ? 3.5 : activeSpec.id === "monster" ? 2.9 : activeSpec.isAircraft ? 2.6 : 1.8;
      if (car.y + _vehH < c.minY || car.y > c.maxY) continue;

          let hit = false;
          let nx = 0;
          let nz = 0;
          let overlap = 0;
          let cxW = sx;
          let czW = sz;

          if (c.type === "aabb") {
            const cx = Math.max(c.minX, Math.min(sx, c.maxX));
            const cz = Math.max(c.minZ, Math.min(sz, c.maxZ));
            const dx = sx - cx;
            const dz = sz - cz;
            const dSq = dx * dx + dz * dz;

            if (dSq < sphereRad * sphereRad) {
              hit = true;
              cxW = cx;
              czW = cz;
              if (dSq > 0.000001) {
                const d = Math.sqrt(dSq);
                nx = dx / d;
                nz = dz / d;
                overlap = sphereRad - d;
              } else {
                const dl = sx - c.minX;
                const dr = c.maxX - sx;
                const dt = sz - c.minZ;
                const db = c.maxZ - sz;
                const m = Math.min(dl, dr, dt, db);
                if (m === dl) { nx = -1; nz = 0; overlap = dl + sphereRad; }
                else if (m === dr) { nx = 1; nz = 0; overlap = dr + sphereRad; }
                else if (m === dt) { nx = 0; nz = -1; overlap = dt + sphereRad; }
                else { nx = 0; nz = 1; overlap = db + sphereRad; }
              }
            }
          } else if (c.type === "obb") {
            const dx = sx - c.cx;
            const dz = sz - c.cz;
            const lx = dx * c.cosA - dz * c.sinA;
            const lz = dx * c.sinA + dz * c.cosA;

            const clx = Math.max(-c.hx, Math.min(lx, c.hx));
            const clz = Math.max(-c.hz, Math.min(lz, c.hz));
            const dlx = lx - clx;
            const dlz = lz - clz;
            const dSq = dlx * dlx + dlz * dlz;

            if (dSq < sphereRad * sphereRad) {
              hit = true;
              cxW = c.cx + clx * c.cosA + clz * c.sinA;
              czW = c.cz - clx * c.sinA + clz * c.cosA;
              let nlx = 0;
              let nlz = 0;
              if (dSq > 0.000001) {
                const d = Math.sqrt(dSq);
                nlx = dlx / d;
                nlz = dlz / d;
                overlap = sphereRad - d;
              } else {
                const penX = c.hx - Math.abs(lx);
                const penZ = c.hz - Math.abs(lz);
                if (penX < penZ) {
                  nlx = lx >= 0 ? 1 : -1;
                  overlap = penX + sphereRad;
                } else {
                  nlz = lz >= 0 ? 1 : -1;
                  overlap = penZ + sphereRad;
                }
              }
              nx = nlx * c.cosA + nlz * c.sinA;
              nz = -nlx * c.sinA + nlz * c.cosA;
            }
          } else if (c.type === "circle") {
            const dx = sx - c.x;
            const dz = sz - c.z;
            const minD = sphereRad + c.r;
            const dSq = dx * dx + dz * dz;
            if (dSq < minD * minD) {
              hit = true;
              const d = Math.sqrt(dSq) || 0.0001;
              nx = dx / d;
              nz = dz / d;
              overlap = minD - d;
              cxW = c.x + nx * c.r;
              czW = c.z + nz * c.r;
            }
          }

          if (hit) {
            car.x += nx * overlap;
            car.z += nz * overlap;
            sx += nx * overlap;
            sz += nz * overlap;

            const r1x = cxW - car.x;
            const r1z = czW - car.z;

            const vpx = car.vx + car.yawRate * r1z;
            const vpz = car.vz - car.yawRate * r1x;
            const vn = vpx * nx + vpz * nz;

            const tx = -nz;
            const tz = nx;
            const vt = vpx * tx + vpz * tz;
            const absVt = Math.abs(vt);

            if (absVt > 3.5) {
              frameScrape = Math.max(frameScrape, Math.min(1.0, absVt / 26));
              if (Math.random() < 0.35 * Math.min(1, absVt / 14)) {
                spawnCollisionSparks(cxW, car.y, czW, nx, nz, car.vx, car.vz, 3, Math.min(14, absVt * 0.6));
              }
            }

            if (vn < 0) {
              const impactSpd = -vn;
              maxImpact = Math.max(maxImpact, impactSpd);

              const e = impactSpd > 14 ? 0.28 : impactSpd > 5 ? 0.18 : 0.08;
              const rCrossN = r1z * nx - r1x * nz;
              const denom = invM1 + rCrossN * rCrossN * invI1 * 0.55;
              const jMag = (-(1 + e) * vn) / denom;

              const muWall = 0.24;
              const jtMax = jMag * muWall;
              const jtMag = THREE.MathUtils.clamp((-vt / Math.max(0.0001, invM1)) * 0.35, -jtMax, jtMax);

              const jx = jMag * nx + jtMag * tx;
              const jz = jMag * nz + jtMag * tz;

              car.vx += jx * invM1;
              car.vz += jz * invM1;
              const tauY = r1z * jx - r1x * jz;
              car.yawRate = THREE.MathUtils.clamp(car.yawRate + tauY * invI1 * 0.42, -3.8, 3.8);

              applyPlayerImpactRecoil(jx, jz, m1, impactSpd);

              if (impactSpd > 4.2) {
                const sparkCount = Math.min(24, Math.floor(6 + impactSpd * 0.85));
                spawnCollisionSparks(cxW, car.y, czW, nx, nz, car.vx, car.vz, sparkCount, impactSpd);
              }
            }
          }
        }
      }
    }

    if (trafficEnabled) {
      const fx = -Math.sin(car.heading);
      const fz = -Math.cos(car.heading);
      const playerBroadR = bumperOff + sphereRad;

      for (let i = 0; i < world.trafficCars.length; i++) {
        const ai = world.trafficCars[i];
        if (Math.abs(car.y - ai.y) > 2.5) continue;

        const broad = playerBroadR + ai.radius + 0.5;
        const bdx = car.x - ai.x;
        const bdz = car.z - ai.z;
        if (bdx * bdx + bdz * bdz > broad * broad) continue;

        let deepest = null;
        for (let s = 0; s < sphereOffsets.length; s++) {
          const sx = car.x + fx * sphereOffsets[s];
          const sz = car.z + fz * sphereOffsets[s];
          const res = testSphereVsVehicleOBB(sx, sz, sphereRad, ai.x, ai.z, ai.halfW, ai.halfL, ai.heading);
          if (res && (!deepest || res.overlap > deepest.overlap)) deepest = res;
        }

        if (deepest) {
          const { nx, nz, overlap, contactX, contactZ } = deepest;
          const m2 = ai.mass || 1600;
          const invM2 = 1 / m2;
          const invI2 = 1 / (m2 * (ai.halfW * ai.halfW + ai.halfL * ai.halfL) * 0.35);

          const sepRatio1 = invM1 / (invM1 + invM2);
          const sepRatio2 = invM2 / (invM1 + invM2);
          car.x += nx * overlap * sepRatio1;
          car.z += nz * overlap * sepRatio1;
          ai.x -= nx * overlap * sepRatio2;
          ai.z -= nz * overlap * sepRatio2;

          const aiVx = ai.stunTimer > 0 ? ai.knockVx : -Math.sin(ai.heading) * ai.speed;
          const aiVz = ai.stunTimer > 0 ? ai.knockVz : -Math.cos(ai.heading) * ai.speed;

          const r1x = contactX - car.x;
          const r1z = contactZ - car.z;
          const r2x = contactX - ai.x;
          const r2z = contactZ - ai.z;

          const v1x = car.vx + car.yawRate * r1z;
          const v1z = car.vz - car.yawRate * r1x;
          const v2x = aiVx + (ai.knockYaw || 0) * r2z;
          const v2z = aiVz - (ai.knockYaw || 0) * r2x;

          const rvx = v1x - v2x;
          const rvz = v1z - v2z;
          const relVn = rvx * nx + rvz * nz;

          const tx = -nz;
          const tz = nx;
          const relVt = rvx * tx + rvz * tz;
          if (Math.abs(relVt) > 3.5) {
            frameScrape = Math.max(frameScrape, Math.min(1.0, Math.abs(relVt) / 24));
            if (Math.random() < 0.45) {
              spawnCollisionSparks(contactX, car.y, contactZ, nx, nz, (car.vx + aiVx) * 0.5, (car.vz + aiVz) * 0.5, 4, Math.abs(relVt) * 0.55);
            }
          }

          if (relVn < 0) {
            const impactSpd = -relVn;
            maxImpact = Math.max(maxImpact, impactSpd);

            const e = impactSpd > 12 ? 0.32 : 0.2;
            const r1CrossN = r1z * nx - r1x * nz;
            const r2CrossN = r2z * nx - r2x * nz;
            const denom = invM1 + invM2 + r1CrossN * r1CrossN * invI1 * 0.5 + r2CrossN * r2CrossN * invI2 * 0.65;
            const jMag = (-(1 + e) * relVn) / denom;

            const jtMax = jMag * 0.3;
            const jtMag = THREE.MathUtils.clamp((-relVt / (invM1 + invM2)) * 0.28, -jtMax, jtMax);

            const jx = jMag * nx + jtMag * tx;
            const jz = jMag * nz + jtMag * tz;

            car.vx += jx * invM1;
            car.vz += jz * invM1;
            const tau1 = r1z * jx - r1x * jz;
            car.yawRate = THREE.MathUtils.clamp(car.yawRate + tau1 * invI1 * 0.48, -3.8, 3.8);
            applyPlayerImpactRecoil(jx, jz, m1, impactSpd * sepRatio1 * 1.4);

            const newAiVx = aiVx - jx * invM2;
            const newAiVz = aiVz - jz * invM2;
            const tau2 = -(r2z * jx - r2x * jz);

            ai.knockVx = THREE.MathUtils.clamp(newAiVx, -28, 28);
            ai.knockVz = THREE.MathUtils.clamp(newAiVz, -28, 28);
            ai.knockYaw = THREE.MathUtils.clamp((ai.knockYaw || 0) + tau2 * invI2 * 0.85, -4.5, 4.5);

            const aFx = -Math.sin(ai.heading);
            const aFz = -Math.cos(ai.heading);
            const aRx = Math.cos(ai.heading);
            const aRz = -Math.sin(ai.heading);
            ai.hitPitch = THREE.MathUtils.clamp((-jx * aFx - jz * aFz) * invM2 * 0.018, -0.18, 0.18);
            ai.hitRoll = THREE.MathUtils.clamp((-jx * aRx - jz * aRz) * invM2 * 0.025, -0.24, 0.24);
            ai.stunTimer = Math.max(ai.stunTimer, THREE.MathUtils.clamp(0.55 + impactSpd * 0.055 * sepRatio2 * 1.6, 0.55, 2.2));

            if (impactSpd > 3.2) {
              const sparkCount = Math.min(28, Math.floor(8 + impactSpd * 0.95));
              spawnCollisionSparks(contactX, car.y, contactZ, nx, nz, (car.vx + newAiVx) * 0.5, (car.vz + newAiVz) * 0.5, sparkCount, impactSpd);
            }
          }
        }
      }

      for (let i = 0; i < world.boats.length; i++) {
        const b = world.boats[i];
        if (car.y > 4.2) continue;

        const broad = playerBroadR + b.radius + 0.5;
        const bdx = car.x - b.x;
        const bdz = car.z - b.z;
        if (bdx * bdx + bdz * bdz > broad * broad) continue;

        let deepest = null;
        for (let s = 0; s < sphereOffsets.length; s++) {
          const sx = car.x + fx * sphereOffsets[s];
          const sz = car.z + fz * sphereOffsets[s];
          const res = testSphereVsVehicleOBB(sx, sz, sphereRad, b.x, b.z, b.halfW, b.halfL, b.heading);
          if (res && (!deepest || res.overlap > deepest.overlap)) deepest = res;
        }

        if (deepest) {
          const { nx, nz, overlap, contactX, contactZ } = deepest;
          car.x += nx * overlap;
          car.z += nz * overlap;

          const r1x = contactX - car.x;
          const r1z = contactZ - car.z;
          const vn = (car.vx + car.yawRate * r1z) * nx + (car.vz - car.yawRate * r1x) * nz;
          if (vn < 0) {
            const impactSpd = -vn;
            maxImpact = Math.max(maxImpact, impactSpd);
            const rCrossN = r1z * nx - r1x * nz;
            const jMag = (-1.28 * vn) / (invM1 + rCrossN * rCrossN * invI1 * 0.45);
            const jx = jMag * nx;
            const jz = jMag * nz;
            car.vx += jx * invM1;
            car.vz += jz * invM1;
            car.yawRate = THREE.MathUtils.clamp(car.yawRate + (r1z * jx - r1x * jz) * invI1 * 0.4, -3.5, 3.5);
            applyPlayerImpactRecoil(jx, jz, m1, impactSpd);
            spawnCollisionSparks(contactX, car.y, contactZ, nx, nz, car.vx, car.vz, 12, impactSpd);
          }
        }
      }
    }

    const _wbAir = activeSpec.isAircraft && !car.grounded;
    if (car.x > WORLD_BOUNDS.maxX) { if (_wbAir) { car.x = WORLD_BOUNDS.maxX; car.vx = Math.min(0, car.vx); car.heading = Math.PI * 0.5; } else { maxImpact = Math.max(maxImpact, Math.abs(car.vx)); car.x = WORLD_BOUNDS.maxX; car.vx *= -0.35; } }
    if (car.x < WORLD_BOUNDS.minX) { if (_wbAir) { car.x = WORLD_BOUNDS.minX; car.vx = Math.max(0, car.vx); car.heading = -Math.PI * 0.5; } else { maxImpact = Math.max(maxImpact, Math.abs(car.vx)); car.x = WORLD_BOUNDS.minX; car.vx *= -0.35; } }
    if (car.z > WORLD_BOUNDS.maxZ) { if (_wbAir) { car.z = WORLD_BOUNDS.maxZ; car.vz = Math.min(0, car.vz); car.heading = Math.PI; } else { maxImpact = Math.max(maxImpact, Math.abs(car.vz)); car.z = WORLD_BOUNDS.maxZ; car.vz *= -0.35; } }
    if (car.z < WORLD_BOUNDS.minZ) { if (_wbAir) { car.z = WORLD_BOUNDS.minZ; car.vz = Math.max(0, car.vz); car.heading = 0; } else { maxImpact = Math.max(maxImpact, Math.abs(car.vz)); car.z = WORLD_BOUNDS.minZ; car.vz *= -0.35; } }

    scrapeIntensity = Math.max(scrapeIntensity, frameScrape);

    if (maxImpact > 3.6 && impactCooldown <= 0) {
      audio.playImpact(maxImpact);
      cameraTrauma = Math.min(1.0, cameraTrauma + THREE.MathUtils.clamp((maxImpact - 2.5) / 22, 0.14, 0.92));
      if (controls) {
        const rStr = Math.min(1, maxImpact / 24);
        controls.rumble(rStr, rStr * 0.85, Math.min(260, 110 + maxImpact * 6));
      }
      impactCooldown = 0.2;
    }
  }

  function pacejkaNorm(slipAngle, B, C) {
    const E = 0.2;
    const x = B * slipAngle;
    return -Math.sin(C * Math.atan(x - E * (x - Math.atan(x))));
  }

  function computeDraftStrength(vLong) {
    if (!trafficEnabled || vLong < 18.0) return 0.0;
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    const rx = Math.cos(car.heading);
    const rz = -Math.sin(car.heading);

    let bestDraft = 0.0;
    for (let i = 0; i < world.trafficCars.length; i++) {
      const ai = world.trafficCars[i];
      if (Math.abs(car.y - ai.y) > 3.2) continue;

      const dx = ai.x - car.x;
      const dz = ai.z - car.z;
      if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue;

      const fwd = dx * fx + dz * fz;
      if (fwd < 5.5 || fwd > 38.0) continue;

      const lat = Math.abs(dx * rx + dz * rz);
      if (lat > 2.65) continue;

      const afx = -Math.sin(ai.heading);
      const afz = -Math.cos(ai.heading);
      if (fx * afx + fz * afz < 0.82) continue;

      const sizeBonus = ai.halfL > 3.0 ? 1.22 : 1.0;
      const distFactor = 1.0 - (fwd - 5.5) / 32.5;
      const latFactor = 1.0 - lat / 2.65;
      bestDraft = Math.max(bestDraft, Math.min(0.36, distFactor * latFactor * 0.34 * sizeBonus));
    }
    return bestDraft;
  }

  function updatePhysics(dt, elapsed) {
    impactCooldown = Math.max(0, impactCooldown - dt);
    splashCooldown = Math.max(0, splashCooldown - dt);
    puddleWhooshCooldown = Math.max(0, puddleWhooshCooldown - dt);
    scrapeIntensity *= Math.exp(-16 * dt);
    cameraTrauma = Math.max(0, cameraTrauma - 1.75 * dt);

    const weather = liveWeather;
    const sp = activeSpec;
    const hp = HANDLING_PROFILES[sp.id] || HANDLING_PROFILES.gt;
    const modalPaused = garageOpen || mapOpen || speedoOpen || guiOpen || hudEditMode || pitOpen;

    const ext = controls
      ? controls.getInput()
      : { accel: 0, brake: 0, steer: 0, isAnalogSteer: false, handbrake: false, nitro: false, horn: false };

    const kbAccel = keys.KeyW || keys.ArrowUp ? 1 : 0;
    const kbBrake = keys.KeyS || keys.ArrowDown ? 1 : 0;
    const kbSteer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);

    const rawAccel = modalPaused ? 0 : Math.max(kbAccel, ext.accel);
    const rawBrake = modalPaused ? 0 : Math.max(kbBrake, ext.brake);
    const rawSteerInput = modalPaused ? 0 : kbSteer !== 0 ? kbSteer : ext.steer;
    const isAnalogSteer = kbSteer === 0 && ext.isAnalogSteer;

    const handbrake = !modalPaused && (Boolean(keys.Space) || ext.handbrake);
    const wantsNitro = !modalPaused && (Boolean(keys.ShiftLeft || keys.ShiftRight) || ext.nitro);
    const hornPressed = !modalPaused && (Boolean(keys.KeyH) || ext.horn);

    const initFx = -Math.sin(car.heading);
    const initFz = -Math.cos(car.heading);
    const initRx = Math.cos(car.heading);
    const initRz = -Math.sin(car.heading);
    const initVLong = car.vx * initFx + car.vz * initFz;
    const initSpeed = Math.hypot(car.vx, car.vz);

    const isManualActive = manualTransmission && sp.soundType !== "ev";
    const speedScale = sp.topSpeed / 74;

    let wantThrottle = 0;
    let wantBrake = 0;
    let wantReverse = 0;

    if (isManualActive) {
      wantBrake = rawBrake;
      car.reverseHoldTimer = 0;
      if (manualGear === -1) {
        wantReverse = rawAccel;
      } else if (manualGear >= 1) {
        wantThrottle = rawAccel;
      }
    } else if (rawAccel > 0.03 && rawBrake <= 0.08) {
      if (initVLong < -0.6) {
        wantBrake = rawAccel;
        car.reverseHoldTimer = 0;
      } else {
        wantThrottle = rawAccel;
        car.reverseHoldTimer = 0;
      }
    } else if (rawBrake > 0.03 && rawAccel <= 0.08) {
      if (initVLong > 0.45) {
        wantBrake = rawBrake;
        car.reverseHoldTimer = 0;
      } else if (initVLong < -0.25) {
        wantReverse = rawBrake;
      } else {
        wantBrake = rawBrake;
        car.reverseHoldTimer += dt;
        if (car.reverseHoldTimer >= 0.16) {
          wantBrake = 0;
          wantReverse = rawBrake;
        }
      }
    } else if (rawAccel > 0.03 && rawBrake > 0.03) {
      wantBrake = rawBrake;
      wantThrottle = rawAccel * 0.25;
      car.reverseHoldTimer = 0;
    } else {
      car.reverseHoldTimer = 0;
    }

    const thrRate = ext.accel > 0.03 ? 22.0 : wantThrottle > car.throttlePedal ? 10.5 : 16.0;
    const brkRate = ext.brake > 0.03 ? 22.0 : wantBrake > car.brakePedal ? 11.0 : 18.0;
    car.throttlePedal = THREE.MathUtils.lerp(car.throttlePedal, wantThrottle, 1 - Math.exp(-thrRate * dt));
    car.brakePedal = THREE.MathUtils.lerp(car.brakePedal, wantBrake, 1 - Math.exp(-brkRate * dt));

    const usingNitro = wantsNitro && car.nitro > 1 && car.throttlePedal > 0.15;
    if (usingNitro) car.nitro = Math.max(0, car.nitro - 24 * dt);
    else car.nitro = Math.min(100, car.nitro + 10.5 * dt);

    const jetAfterburner = sp.id === "fighterjet" && (usingNitro || (car.throttlePedal > 0.62 && initSpeed > 22));
    flames.forEach((f) => {
      const showFlame = sp.id === "fighterjet" ? jetAfterburner : usingNitro;
      f.visible = showFlame;
      if (showFlame) {
        const baseFlame = sp.id === "fighterjet" && !usingNitro ? 0.52 + car.throttlePedal * 0.35 : 0.85;
        f.scale.y = baseFlame + Math.random() * (usingNitro ? 0.75 : 0.32);
      }
    });

    const surfStart = world.sampleSurface(car.x, car.z, car.y, car.heading);
    car.inTunnel = Boolean(surfStart.inTunnel && (!sp.isAircraft || car.y < 14));
    tunnelOverlay.classList.toggle("inside", car.inTunnel);

    let surfaceMu = hp.tireMu;
    let rollingCoeff = 0.015;
    let leftPuddle = 0;
    let rightPuddle = 0;
    let puddleAvg = 0;
    car.wetUnderCar = 0;

    if (surfStart.overWater && car.grounded) {
      surfaceMu = 0.6;
      rollingCoeff = 0.22;
      car.wetUnderCar = 1.0;
      car.tireWetness = 1.0;
      car.surfaceLabel = "WATER";
      car.surfaceClass = "water";
    } else if (surfStart.inTunnel) {
      surfaceMu = hp.tireMu * 1.03;
      rollingCoeff = 0.014;
      car.wetUnderCar = 0.0;
      car.tireWetness = Math.max(0, car.tireWetness - initSpeed * dt * 0.028 - dt * 0.08);
      car.surfaceLabel = "DRY TUNNEL";
      car.surfaceClass = "tunnel";
    } else if (surfStart.onRoad) {
      const drainScale = surfStart.surfaceType === "BRIDGE" ? 0.58 : 1.0;
      leftPuddle = samplePuddleAt(car.x - initRx * sp.wheelX, car.z - initRz * sp.wheelX, puddleLevel) * drainScale;
      rightPuddle = samplePuddleAt(car.x + initRx * sp.wheelX, car.z + initRz * sp.wheelX, puddleLevel) * drainScale;
      const centerPuddle = samplePuddleAt(car.x, car.z, puddleLevel) * drainScale;
      puddleAvg = Math.max(centerPuddle, (leftPuddle + rightPuddle) * 0.5);
      const puddlePeak = Math.max(leftPuddle, rightPuddle, centerPuddle);

      const effWet = Math.max(roadMoisture * 0.58, puddlePeak);
      car.wetUnderCar = effWet;

      if (puddlePeak > 0.16 && car.grounded) {
        car.tireWetness = Math.min(1.0, Math.max(car.tireWetness, 0.55 + puddlePeak * 0.45));
      } else if (roadMoisture > 0.35 && car.grounded) {
        car.tireWetness = Math.max(car.tireWetness, roadMoisture * 0.65);
      } else {
        car.tireWetness = Math.max(roadMoisture * 0.4, car.tireWetness - initSpeed * dt * 0.022 - dt * 0.06);
      }

      const isOffroadSpec =
        sp.id === "suv" || sp.id === "rally" || sp.id === "buggy" ||
        sp.id === "pickup" || sp.id === "cybertruck" || sp.id === "monster";
      const circuitGripBonus =
        surfStart.surfaceType === "CIRCUIT" ? 1.05
          : surfStart.surfaceType === "CONCRETE" ? 1.03
          : 1.0;
      const wetFactor = 1.0 - (roadMoisture * 0.12 + puddleAvg * 0.24 + car.tireWetness * 0.04) * (hp.wetMuDrop / 0.3);
      surfaceMu = hp.tireMu * circuitGripBonus * Math.max(0.6, wetFactor);
      rollingCoeff = 0.015 + effWet * 0.018;

      if (surfStart.surfaceType === "SIDEWALK") {
        surfaceMu = hp.tireMu * 0.94 * Math.max(0.68, 1.0 - roadMoisture * 0.16);
        car.surfaceLabel = roadMoisture > 0.25 ? "WET SIDEWALK" : "PEDESTRIAN WALK";
        car.surfaceClass = "sidewalk";
      } else if (surfStart.surfaceType === "COBBLE") {
        surfaceMu = hp.tireMu * 0.91 * Math.max(0.64, wetFactor);
        rollingCoeff = 0.022 + effWet * 0.018;
        car.surfaceLabel = roadMoisture > 0.22 ? "WET COBBLESTONE" : "HISTORIC COBBLESTONE";
        car.surfaceClass = "cobble";
      } else if (surfStart.surfaceType === "DIRT") {
        surfaceMu = (isOffroadSpec ? hp.tireMu * 0.96 : hp.tireMu * 0.74) * Math.max(0.72, 1.0 - roadMoisture * 0.18);
        rollingCoeff = isOffroadSpec ? 0.024 : 0.046;
        car.surfaceLabel = roadMoisture > 0.28 ? "MUDDY RALLY TRAIL" : "DIRT / GRAVEL STAGE";
        car.surfaceClass = "dirt";
      } else if (surfStart.surfaceType === "SNOW") {
        surfaceMu = (isOffroadSpec || hp.awdFrontSplit >= 0.3 ? hp.tireMu * 0.78 : hp.tireMu * 0.64);
        rollingCoeff = isOffroadSpec ? 0.026 : 0.042;
        car.surfaceLabel = "SNOW / ICE PASS";
        car.surfaceClass = "snow";
      } else if (surfStart.surfaceType === "CONCRETE") {
        car.surfaceLabel = puddlePeak > 0.28 ? "WET AUTOBAHN" : roadMoisture > 0.2 ? "DAMP CONCRETE" : "CONCRETE EXPRESS";
        car.surfaceClass = puddlePeak > 0.28 ? "wet" : "concrete";
      } else if (surfStart.surfaceType === "BOARDWALK") {
        surfaceMu = hp.tireMu * 0.88 * Math.max(0.64, wetFactor);
        rollingCoeff = 0.021 + effWet * 0.016;
        car.surfaceLabel = roadMoisture > 0.25 ? "SLICK BOARDWALK" : "TIMBER BOARDWALK";
        car.surfaceClass = "boardwalk";
      } else if (surfStart.surfaceType === "CIRCUIT") {
        car.surfaceLabel = puddlePeak > 0.28 ? "WET GP TARMAC" : roadMoisture > 0.2 ? "DAMP GP TARMAC" : "GP RACING TARMAC";
        car.surfaceClass = puddlePeak > 0.28 ? "wet" : "circuit";
      } else if (surfStart.surfaceType === "BRIDGE") {
        car.surfaceLabel = puddlePeak > 0.32 ? "BRIDGE PUDDLE" : roadMoisture > 0.4 ? "WET BRIDGE DECK" : "BRIDGE DECK";
        car.surfaceClass = puddlePeak > 0.32 || roadMoisture > 0.4 ? "wet" : "bridge";
      } else if (puddlePeak > 0.28) {
        car.surfaceLabel = "WET PUDDLE";
        car.surfaceClass = "wet";
      } else if (roadMoisture > 0.16) {
        car.surfaceLabel = "DAMP ASPHALT";
        car.surfaceClass = "damp";
      } else if (car.tireWetness > 0.36) {
        car.surfaceLabel = "WET TIRES";
        car.surfaceClass = "damp";
      } else {
        car.surfaceLabel = "DRY ASPHALT";
        car.surfaceClass = "dry";
      }
    } else {
      const grassWet = Math.max(roadMoisture, puddleLevel * 0.5) * 0.4;
      car.wetUnderCar = grassWet;
      car.tireWetness = Math.max(grassWet, car.tireWetness - initSpeed * dt * 0.03 - dt * 0.08);
      surfaceMu = Math.max(0.7, hp.offroadMu * (1.0 - grassWet * 0.15));
      rollingCoeff =
        sp.id === "suv" || sp.id === "rally" || sp.id === "buggy" ||
        sp.id === "pickup" || sp.id === "cybertruck" || sp.id === "monster"
          ? 0.032
          : 0.075;
      car.surfaceLabel = "OFF-ROAD TERRAIN";
      car.surfaceClass = "offroad";
    }
    // Tire Compound & Per-Corner Degradation Grip Modifiers
    const activeCompound = TIRE_COMPOUNDS[profileStore.tireCompound] || TIRE_COMPOUNDS.medium;
    const isOffroadSurf = car.surfaceClass === "offroad" || car.surfaceClass === "dirt" || car.surfaceClass === "snow";
    const isWetSurf = car.wetUnderCar > 0.25 || car.surfaceClass === "wet" || car.surfaceClass === "water";
    const compoundGripMult = sp.isAircraft
      ? 1.0
      : isOffroadSurf
      ? activeCompound.offroadGrip
      : isWetSurf
      ? activeCompound.wetGrip
      : activeCompound.dryGrip;

    const wearToGrip = (h) => {
      if (!profileStore.tireDegEnabled || sp.isAircraft) return 1.0;
      if (h >= 0.45) return 0.88 + ((h - 0.45) / 0.55) * 0.12;
      if (h >= 0.15) return 0.62 + ((h - 0.15) / 0.30) * 0.26;
      return 0.38 + (Math.max(0, h) / 0.15) * 0.24;
    };
    const frontTireHealth = (car.tireHealth[0] + car.tireHealth[1]) * 0.5;
    const rearTireHealth = (car.tireHealth[2] + car.tireHealth[3]) * 0.5;
    const minTireHealth = Math.min(car.tireHealth[0], car.tireHealth[1], car.tireHealth[2], car.tireHealth[3]);
    const frontWearGrip = wearToGrip(frontTireHealth);
    const rearWearGrip = wearToGrip(rearTireHealth);
    const avgWearGrip = (frontWearGrip + rearWearGrip) * 0.5;

    surfaceMu *= compoundGripMult;
    // Severely worn tires (<15%) add rolling resistance
    if (profileStore.tireDegEnabled && !sp.isAircraft && minTireHealth < 0.15) {
      rollingCoeff += (0.15 - minTireHealth) * 0.28;
    }
    car.currentGrip = surfaceMu * avgWearGrip;

    // Active Aerodynamics (DRS / Airbrake), Slipstream Drafting & Crosswinds
    const draftStrength = computeDraftStrength(initVLong);
    car.drafting = draftStrength > 0.06;

    let aeroMode = "OFF";
    let effCdA = hp.cdA * (1.0 - draftStrength);
    let effClFrontA = hp.clFrontA * (1.0 - draftStrength * 0.26);
    let effClRearA = hp.clRearA;
    let targetWingAngle = -0.14;

    if (sp.hasActiveAero) {
      if (car.brakePedal > 0.32 && initVLong > 22.0) {
        aeroMode = "AIRBRK";
        effCdA += hp.airbrakeDragAdd;
        effClRearA += hp.airbrakeRearDfAdd;
        targetWingAngle = -0.68;
      } else if (
        initVLong > 36.0 &&
        car.throttlePedal > 0.6 &&
        Math.abs(car.steerAngle) < 0.095 &&
        !car.drifting &&
        !handbrake
      ) {
        aeroMode = "DRS";
        effCdA *= 1.0 - hp.drsDragCut;
        effClRearA *= 1.0 - hp.drsRearDfCut;
        targetWingAngle = 0.04;
      }
    }
    car.aeroMode = aeroMode;

    car.wingAngle = THREE.MathUtils.lerp(car.wingAngle, targetWingAngle, 1 - Math.exp(-12 * dt));
    if (activeWingPivot) activeWingPivot.rotation.x = car.wingAngle;

    let windWorldX = 0;
    let windWorldZ = 0;
    if (!car.inTunnel && weather.rainIntensity > 0.2) {
      const exposure = surfStart.surfaceType === "BRIDGE" ? 1.65 : 0.85;
      const gust = 0.72 + 0.28 * Math.sin(elapsed * 0.75) * Math.cos(elapsed * 0.41);
      const baseWind = (weather.name === "STORM" ? 15.5 : 6.2) * exposure * gust;
      windWorldX = baseWind;
      windWorldZ = baseWind * 0.3;
    }

    const halfA = sp.wheelZ;
    const halfB = sp.wheelZ;
    const wheelbase = halfA + halfB;

    const estDownforce = 0.5 * AIR_DENSITY * initSpeed * initSpeed * (effClFrontA + effClRearA);
    const maxLatAccel = hp.tireMu * (GRAVITY_PHYS + estDownforce / hp.mass);
    const geoSteer = Math.atan((wheelbase * maxLatAccel) / Math.max(12, initSpeed * initSpeed));
    const speedBlend = THREE.MathUtils.clamp((initSpeed - 3.0) / 14.0, 0.0, 1.0);
    const slipAllowance = 0.125 * speedBlend;

    const driftBonus = handbrake
      ? sp.id === "drift"
        ? 0.28
        : 0.2
      : sp.id === "drift"
      ? 0.12
      : sp.id === "muscle" && car.throttlePedal > 0.5 && initSpeed > 12
      ? 0.06
      : 0.0;
    const maxSteer = THREE.MathUtils.clamp(geoSteer + slipAllowance + driftBonus, 0.12, 0.68);

    const steerInRate = isAnalogSteer ? 16.5 : THREE.MathUtils.lerp(11.5, 6.8, Math.min(1, initSpeed / 70));
    const steerReturnRate = 15.5;

    let targetSteer = rawSteerInput * maxSteer;
    if (Math.abs(rawSteerInput) < 0.02 && car.grounded && initSpeed > 10 && car.drifting) {
      const vLatNow = car.vx * initRx + car.vz * initRz;
      const bodySlip = Math.atan2(vLatNow, Math.max(Math.abs(initVLong), 5.0));
      targetSteer = THREE.MathUtils.clamp(-bodySlip * 0.52, -0.48, 0.48);
    }

    const activeSteerRate = Math.abs(rawSteerInput) >= 0.02 ? steerInRate : steerReturnRate;
    car.steerAngle = THREE.MathUtils.lerp(car.steerAngle, targetSteer, 1 - Math.exp(-activeSteerRate * dt));

    // =====================================================================
    // 4x FIXED SUBSTEPS (~240 Hz WORLD-SPACE AERO, TIRE & HYDROPLANE SOLVER)
    // =====================================================================
    const SUBSTEPS = 4;
    const subDt = dt / SUBSTEPS;
    const brakeMuRatio = hp.brakeMu / hp.tireMu;

    car.absActive = false;
    car.tcsActive = false;
    let lastVLong = initVLong;
    let lastVLatR = 0;
    let lastRearSlip = 0;
    let lastTotalDownforceN = 0;
    let latestSurf = surfStart;
    let accumLongAcc = 0;
    let accumLatAcc = 0;

    for (let step = 0; step < SUBSTEPS; step++) {
      const fx = -Math.sin(car.heading);
      const fz = -Math.cos(car.heading);
      const rx = Math.cos(car.heading);
      const rz = -Math.sin(car.heading);

      const vLong = car.vx * fx + car.vz * fz;
      const vLat = car.vx * rx + car.vz * rz;
      const speed = Math.hypot(vLong, vLat);
      lastVLong = vLong;

      const relAirLong = vLong - (windWorldX * fx + windWorldZ * fz);
      const relAirLat = vLat - (windWorldX * rx + windWorldZ * rz);
      const qLong = 0.5 * AIR_DENSITY * relAirLong * relAirLong;

      const dfFront = vLong > 0 ? qLong * effClFrontA : 0;
      const dfRear = vLong > 0 ? qLong * effClRearA : 0;
      lastTotalDownforceN = dfFront + dfRear;

      const fAeroDrag = -0.5 * AIR_DENSITY * effCdA * relAirLong * Math.abs(relAirLong);
      const fCrosswindLat = -0.5 * AIR_DENSITY * (hp.sideArea * 0.32) * (windWorldX === 0 ? 0 : relAirLat * Math.abs(relAirLat) - vLat * Math.abs(vLat));

      let totalFLong = 0;
      let totalFLat = 0;
      let yawTorque = 0;

      if (car.grounded) {
        const staticWeight = hp.mass * GRAVITY_PHYS;
        const weightTransfer = THREE.MathUtils.clamp(
          (hp.mass * car.accelLong * hp.cgHeight) / wheelbase,
          -staticWeight * 0.24,
          staticWeight * 0.24
        );

        const loadFront = Math.max(staticWeight * 0.24, staticWeight * 0.5 - weightTransfer + dfFront);
        const loadRear = Math.max(staticWeight * 0.24, staticWeight * 0.5 + weightTransfer + dfRear);

        const maxLatGripF = surfaceMu * frontWearGrip * loadFront;
        const maxLatGripR = surfaceMu * rearWearGrip * hp.rearMuMult * loadRear;
        const maxLongGripF = surfaceMu * frontWearGrip * brakeMuRatio * loadFront;
        const maxLongGripR = surfaceMu * rearWearGrip * brakeMuRatio * hp.rearMuMult * loadRear;

        const normRpm = THREE.MathUtils.clamp((car.rpm - 850) / 7150, 0, 1);
        const activeGearNum = isManualActive ? manualGear : car.gearNum;
        const gearIdx = Math.max(0, Math.min(5, (activeGearNum > 0 ? activeGearNum : 1) - 1));
        let torqueShape =
          sp.soundType === "ev"
            ? 1.0 - 0.12 * Math.min(1, speed / sp.topSpeed)
            : 0.74 + 0.32 * Math.sin(normRpm * Math.PI * 0.85);
        if (isManualActive && activeGearNum >= 3 && normRpm < 0.24) {
          torqueShape *= 0.48 + normRpm * 2.1; // realistic low-RPM lugging in tall gears
        }
        const gearScale = sp.soundType === "ev" ? 0.96 : 0.54 + (GEAR_RATIOS[gearIdx] / GEAR_RATIOS[0]) * 0.58;

        let driveForce = 0;
        const aeroTopBonus = (aeroMode === "DRS" ? 3.8 : 0) + (car.drafting ? 3.5 : 0);
        const topCap = car.inWater ? 24 : (usingNitro ? sp.nitroTopSpeed : sp.topSpeed) + aeroTopBonus;
        const gearMaxMs = (BASE_GEAR_THRESH[gearIdx] * speedScale * (usingNitro ? 1.18 : 1.06)) / 3.6;
        const effTopCap = isManualActive && activeGearNum >= 1 ? Math.min(topCap, gearMaxMs) : topCap;

        if (isManualActive && activeGearNum === 0) {
          if (Math.abs(vLong) > 0.4) driveForce = -Math.sign(vLong) * 140; // coasting in Neutral
        } else if (car.throttlePedal > 0.01 && vLong < effTopCap) {
          const speedLimiter = smoothstepLimit(vLong, effTopCap - (isManualActive ? 2.2 : 5.0), effTopCap);
          driveForce =
            (hp.maxDriveForce * gearScale * torqueShape * car.throttlePedal + (usingNitro ? hp.nitroForce : 0)) *
            speedLimiter;
        } else if (wantReverse > 0.02 && vLong > -22) {
          driveForce = -hp.maxDriveForce * 0.52 * wantReverse;
        } else if (car.throttlePedal > 0.01 && vLong >= effTopCap) {
          driveForce = 0;
        } else if (Math.abs(vLong) > 0.4) {
          const downshiftBrake = isManualActive && activeGearNum >= 1 && vLong > gearMaxMs * 0.88 ? 2.25 : 1.0;
          const coastDrag = (sp.soundType === "ev" ? 950 : 420) * downshiftBrake;
          driveForce = -Math.sign(vLong) * (coastDrag + Math.abs(vLong) * 26 * downshiftBrake);
        }

        let brakeForceF = 0;
        let brakeForceR = 0;
        if (car.brakePedal > 0.01) {
          const totalBrakeCmd = hp.maxBrakeForce * car.brakePedal;
          brakeForceF = totalBrakeCmd * hp.brakeBiasFront;
          brakeForceR = totalBrakeCmd * (1.0 - hp.brakeBiasFront);

          const absCapF = maxLongGripF * 0.94;
          const absCapR = maxLongGripR * 0.9;
          if ((brakeForceF > absCapF || brakeForceR > absCapR) && speed > 4.5) {
            car.absActive = true;
            const pulse = 0.95 + 0.05 * Math.sin(elapsed * 52);
            brakeForceF = Math.min(brakeForceF, absCapF * pulse);
            brakeForceR = Math.min(brakeForceR, absCapR * pulse);
          }
        }

        let fLongFrontTire = 0;
        let fLongRearTire = 0;

        if (Math.abs(vLong) > 0.25) {
          const dir = Math.sign(vLong);
          fLongFrontTire = driveForce * hp.awdFrontSplit - dir * brakeForceF;
          fLongRearTire = driveForce * (1.0 - hp.awdFrontSplit) - dir * brakeForceR;
        } else if (car.brakePedal > 0.15 && wantReverse <= 0.02 && car.throttlePedal < 0.05) {
          car.vx *= Math.exp(-26 * subDt);
          car.vz *= Math.exp(-26 * subDt);
          car.yawRate *= Math.exp(-26 * subDt);
          fLongFrontTire = 0;
          fLongRearTire = 0;
        } else {
          fLongFrontTire = driveForce * hp.awdFrontSplit;
          fLongRearTire = driveForce * (1.0 - hp.awdFrontSplit);
        }

        if (handbrake && !sp.isAircraft && Math.abs(vLong) > 0.3) {
          fLongRearTire -= Math.sign(vLong) * maxLongGripR * 0.72;
        }

        if (car.throttlePedal > 0.2 && (!handbrake || sp.isAircraft)) {
          const rearTcsCap = maxLongGripR * (0.94 + hp.tcsAllowSlip);
          if (fLongRearTire > rearTcsCap) {
            if (hp.tcsAllowSlip < 0.25) {
              car.tcsActive = true;
              fLongRearTire = maxLongGripR * 0.94;
            } else {
              fLongRearTire = maxLongGripR * 1.0;
            }
          }
          if (fLongFrontTire > maxLongGripF * 0.94) {
            car.tcsActive = true;
            fLongFrontTire = maxLongGripF * 0.94;
          }
        }

        fLongFrontTire = THREE.MathUtils.clamp(fLongFrontTire, -maxLongGripF, maxLongGripF);
        fLongRearTire = THREE.MathUtils.clamp(fLongRearTire, -maxLongGripR, maxLongGripR);

        const vLatF = vLat - car.yawRate * halfA;
        const vLatR = vLat + car.yawRate * halfB;
        lastVLatR = vLatR;

        const cosD = Math.cos(car.steerAngle);
        const sinD = Math.sin(car.steerAngle);

        const vtLongF = vLong * cosD - vLatF * sinD;
        const vtLatF = vLong * sinD + vLatF * cosD;

        const regDenomF = Math.max(Math.abs(vtLongF), 2.2);
        const regDenomR = Math.max(Math.abs(vLong), 2.2);
        const lowSpeedAtten = Math.min(1.0, speed / 2.0);

        const alphaF = Math.atan2(vtLatF, regDenomF);
        const alphaR = Math.atan2(vLatR, regDenomR);
        lastRearSlip = Math.abs(alphaR);

        const longRatioF = Math.min(1.0, Math.abs(fLongFrontTire) / Math.max(1, maxLongGripF));
        const longRatioR = Math.min(1.0, Math.abs(fLongRearTire) / Math.max(1, maxLongGripR));

        const latRetainF = Math.sqrt(Math.max(0.58, 1.0 - 0.36 * longRatioF * longRatioF));
        const rearCoupling = (sp.id === "muscle" || sp.id === "drift") && car.throttlePedal > 0.4 ? 0.65 : 0.34;
        let latRetainR = Math.sqrt(Math.max(0.46, 1.0 - rearCoupling * longRatioR * longRatioR));

        if (handbrake && !sp.isAircraft) latRetainR *= 0.24;

        const availLatF = maxLatGripF * latRetainF;
        const availLatR = maxLatGripR * latRetainR;

        const fLatFrontTire = pacejkaNorm(alphaF, hp.pacejkaB, hp.pacejkaC) * availLatF * lowSpeedAtten;
        const fLatRearCar = pacejkaNorm(alphaR, hp.pacejkaB * 1.12, hp.pacejkaC) * availLatR * lowSpeedAtten;

        const fLongFrontCar = fLongFrontTire * cosD + fLatFrontTire * sinD * 0.28;
        const fLatFrontCar = -fLongFrontTire * sinD + fLatFrontTire * cosD;

        const fRoll = -rollingCoeff * (staticWeight + dfFront + dfRear) * Math.tanh(vLong * 1.4);
        const fSlope = -hp.mass * GRAVITY_PHYS * Math.sin(latestSurf.slopePitch);
        const fWaterLatDrag = car.inWater ? -vLat * hp.mass * 2.2 : 0;

        const fPuddleDrag = puddleAvg > 0.14 ? -puddleAvg * vLong * Math.abs(vLong) * 0.48 * (hp.mass / 1480) : 0;
        const puddleYawTug =
          Math.abs(rightPuddle - leftPuddle) > 0.12 && vLong > 10
            ? -(rightPuddle - leftPuddle) * vLong * vLong * 0.45 * sp.wheelX
            : 0;

        totalFLong = fLongFrontCar + fLongRearTire + fAeroDrag + fRoll + fSlope + fPuddleDrag;
        totalFLat = fLatFrontCar + fLatRearCar + fCrosswindLat + fWaterLatDrag;

        const yawDamp = -car.yawRate * hp.Iz * (handbrake ? 0.15 : 0.32);
        yawTorque = -halfA * fLatFrontCar + halfB * fLatRearCar + yawDamp + puddleYawTug;
      } else if (sp.isAircraft) {
        const fl = car.flight;
        const flapDragMult = [1.0, 1.20, 1.52][fl.flapsStage] || 1.0;
        const gearDragMult = 1.0 + fl.gearDeploy * 0.16;
        const rhoRatio = Math.exp(-Math.max(0, car.y) / 8500);
        const airTopCap = (usingNitro ? sp.nitroTopSpeed : sp.topSpeed) / (1.0 + fl.flapsStage * 0.11 + fl.gearDeploy * 0.05);

        // Airborne cruise throttle hold (when neither W nor S is pressed, hold ~58% relaxed cruise thrust)
        const effAirThr =
          car.throttlePedal > 0.04
            ? car.throttlePedal
            : car.brakePedal > 0.04
            ? 0.0
            : Math.max(0.0, Math.min(0.58, (Math.max(0, vLong) / Math.max(12, sp.takeoffSpeedMs || 25)) * 0.55));
        fl.throttleCmd = usingNitro ? 1.15 : effAirThr;

        let airThrust = 0;
        if (effAirThr > 0.01 && vLong < airTopCap) {
          const airLimiter = smoothstepLimit(vLong, airTopCap - 18.0, airTopCap);
          airThrust = (hp.maxDriveForce * effAirThr + (usingNitro ? hp.nitroForce : 0)) * airLimiter;
        }
        if (car.brakePedal > 0.02 && vLong > 10) {
          airThrust -= hp.maxBrakeForce * 0.42 * car.brakePedal;
        }

        // Energy conservation (gravity slows climbs, accelerates dives) + induced drag from bank G-load
        const fClimbGravity = -hp.mass * 10.5 * Math.sin(car.flightPitch);
        const bankSin = Math.sin(car.flightRoll);
        const fInducedDrag = -hp.mass * (bankSin * bankSin) * (sp.id === "fighterjet" ? 4.2 : 2.8) * Math.min(1.5, Math.abs(vLong) / 35);
        const fAirDragScaled = fAeroDrag * 0.82 * flapDragMult * gearDragMult * rhoRatio;

        totalFLong = airThrust + fAirDragScaled + fClimbGravity + fInducedDrag;
        totalFLat = -vLat * hp.mass * 4.4 + fCrosswindLat * 0.42;

        // Bank-to-turn coordinated yaw rate (driven by actual bank roll angle!)
        const airSpdFactor = THREE.MathUtils.clamp(Math.max(0, vLong) / (sp.takeoffSpeedMs || 25), 0.35, 1.45);
        const turnRateBase = sp.id === "fighterjet" ? 1.62 : 1.24;
        const targetAirYaw = Math.sin(car.flightRoll) * turnRateBase * airSpdFactor;
        yawTorque = (targetAirYaw - car.yawRate) * hp.Iz * 4.8;
      } else {
        totalFLong = fAeroDrag * 0.7;
        totalFLat = fCrosswindLat * 0.7;
        yawTorque = -car.yawRate * hp.Iz * 1.4;
      }

      const aLong = totalFLong / hp.mass;
      const aLat = totalFLat / hp.mass;
      accumLongAcc += aLong;
      accumLatAcc += aLat;

      car.vx += (aLong * fx + aLat * rx) * subDt;
      car.vz += (aLong * fz + aLat * rz) * subDt;
      car.yawRate += (yawTorque / hp.Iz) * subDt;
      car.yawRate = THREE.MathUtils.clamp(car.yawRate, -3.8, 3.8);
      car.heading += car.yawRate * subDt;

      if (car.grounded && !car.inWater && !handbrake && speed < 9.0 && speed > 0.08 && Math.abs(car.yawRate) < 1.8) {
        const nfx2 = -Math.sin(car.heading);
        const nfz2 = -Math.cos(car.heading);
        const nrx2 = Math.cos(car.heading);
        const nrz2 = -Math.sin(car.heading);

        const curVLong = car.vx * nfx2 + car.vz * nfz2;
        const curVLat = car.vx * nrx2 + car.vz * nrz2;

        const kinYaw = (curVLong / wheelbase) * Math.tan(car.steerAngle);
        const kinVLat = -kinYaw * halfB;
        const lowBlend = Math.pow(1.0 - speed / 9.0, 1.35);
        const relax = 1.0 - Math.exp(-22.0 * lowBlend * subDt);

        car.yawRate = THREE.MathUtils.lerp(car.yawRate, kinYaw, relax);
        const fixedVLat = THREE.MathUtils.lerp(curVLat, kinVLat, relax);
        car.vx = nfx2 * curVLong + nrx2 * fixedVLat;
        car.vz = nfz2 * curVLong + nrz2 * fixedVLat;
        lastVLatR = fixedVLat + car.yawRate * halfB;
        lastRearSlip = Math.abs(Math.atan2(lastVLatR, Math.max(Math.abs(curVLong), 2.5)));
      }

      const prevX = car.x;
      const prevZ = car.z;
      const prevY = car.y;

      car.x += car.vx * subDt;
      car.z += car.vz * subDt;

      latestSurf = world.sampleSurface(car.x, car.z, car.y, car.heading);
      if (latestSurf.hitWall && !(sp.isAircraft && car.y > 10.0)) {
        const hitSpd = Math.hypot(car.vx, car.vz);
        if (hitSpd > 4.5 && impactCooldown <= 0) {
          audio.playImpact(hitSpd);
          cameraTrauma = Math.min(1.0, cameraTrauma + Math.min(0.65, hitSpd / 26));
          spawnCollisionSparks(car.x, car.y, car.z, -fx, -fz, 0, 0, 12, hitSpd);
          if (controls) controls.rumble(0.65, 0.55, 140);
          impactCooldown = 0.25;
        }
        car.x = prevX;
        car.z = prevZ;
        car.vx *= -0.35;
        car.vz *= -0.35;
      }

      const vertGravity = 26;
      let aircraftLiftingOff = false;
      if (sp.isAircraft) {
        const fl = car.flight;
        const airSpd = Math.max(0, vLong);
        const flapLiftMult = [1.0, 1.24, 1.42][fl.flapsStage] || 1.0;
        const flapSpdScale = [1.0, 0.86, 0.74][fl.flapsStage] || 1.0;
        const takeoffSpd = (sp.takeoffSpeedMs || 25) * flapSpdScale;
        const stallSpd = (sp.stallSpeedMs || 19) * flapSpdScale;
        const maxAlt = sp.maxAlt || 650;
        const climbMax = sp.climbRateMax || 28;
        const altAgl = Math.max(0, car.y - latestSurf.height);
        const groundEffect = THREE.MathUtils.clamp(1.0 - altAgl / 12.0, 0, 1) * 0.18;
        fl.groundEffect = groundEffect;

        const rhoRatio = Math.exp(-Math.max(0, car.y) / 8500);
        const liftRatio = THREE.MathUtils.clamp(airSpd / Math.max(8, takeoffSpd), 0, 1.45);
        const wingLiftFactor = Math.min(1.15, liftRatio * liftRatio * flapLiftMult * (1.0 + groundEffect) * rhoRatio);

        // Pilot pitch & roll commands (Space/E = Pitch Up, Q/Ctrl = Pitch Down, S = Gentle Descent + Airbrake)
        const pitchUpBtn = !modalPaused && (handbrake || Boolean(keys.KeyE));
        const pitchDnBtn = !modalPaused && (Boolean(keys.KeyQ) || Boolean(keys.ControlLeft));
        let pitchCmd = (pitchUpBtn ? 1 : 0) - (pitchDnBtn ? 1 : 0);
        if (pitchCmd === 0 && car.brakePedal > 0.08 && !car.grounded) {
          pitchCmd = -0.72 * car.brakePedal;
        }

        if (car.grounded) {
          fl.stallWarning = false;
          fl.overspeedWarning = false;
          fl.pullUpWarning = false;
          fl.throttleCmd = usingNitro ? 1.15 : car.throttlePedal;
          car.flightRoll = THREE.MathUtils.lerp(car.flightRoll, 0, 1 - Math.exp(-10 * subDt));
          const wantTakeoff =
            (pitchUpBtn && airSpd >= takeoffSpd * 0.86) ||
            (car.throttlePedal > 0.75 && airSpd >= takeoffSpd * 1.14);
          if (wantTakeoff && !car.inWater) {
            const targetRot = pitchUpBtn ? 0.34 : 0.18;
            car.flightPitch = THREE.MathUtils.lerp(car.flightPitch, targetRot, 1 - Math.exp(-8 * subDt));
            const climbCmd = pitchUpBtn ? climbMax * 0.72 : Math.min(10.0, climbMax * 0.32);
            car.vy = Math.max(car.vy, climbCmd * Math.min(1.0, liftRatio));
            aircraftLiftingOff = true;
          } else {
            car.flightPitch = THREE.MathUtils.lerp(car.flightPitch, 0, 1 - Math.exp(-10 * subDt));
            car.vy -= vertGravity * subDt;
          }
        } else {
          // True Angle-of-Attack & Stall Evaluation
          const flightPathRad = Math.atan2(car.vy, Math.max(8, airSpd));
          const aoaRad = THREE.MathUtils.clamp(car.flightPitch - flightPathRad, -0.45, 0.58);
          const aoaDeg = aoaRad * 57.2958;
          const critAoa = sp.id === "fighterjet" ? 24 : 17;
          const isStalling = airSpd < stallSpd || aoaDeg > critAoa;
          fl.stallWarning = isStalling;
          fl.overspeedWarning = airSpd > sp.topSpeed * 1.18;
          fl.pullUpWarning = altAgl < 42 && (car.vy < -16 || (car.vy < -10 && !fl.gearDown));

          // Roll attitude (smooth response + gentle dihedral self-leveling when neutral)
          const maxBank = sp.id === "fighterjet" ? 1.24 : 0.96;
          if (Math.abs(rawSteerInput) > 0.02) {
            const rollRate = sp.id === "fighterjet" ? 2.45 : 1.75;
            car.flightRoll = THREE.MathUtils.clamp(car.flightRoll + rawSteerInput * rollRate * subDt, -maxBank, maxBank);
          } else {
            car.flightRoll = THREE.MathUtils.lerp(car.flightRoll, 0, 1 - Math.exp(-1.35 * subDt));
          }

          // Pitch attitude (responsive stick + natural stall nose-drop recovery)
          const maxPitch = sp.id === "fighterjet" ? 0.92 : 0.68;
          if (isStalling && airSpd < stallSpd * 0.92) {
            car.flightPitch = THREE.MathUtils.lerp(car.flightPitch, -0.24, 1 - Math.exp(-2.8 * subDt));
          } else if (Math.abs(pitchCmd) > 0.02) {
            const pRate = sp.id === "fighterjet" ? 1.65 : 1.22;
            car.flightPitch = THREE.MathUtils.clamp(car.flightPitch + pitchCmd * pRate * subDt, -maxPitch, maxPitch);
          } else {
            // Subtle aerodynamic pitch stability toward level cruise
            car.flightPitch = THREE.MathUtils.lerp(car.flightPitch, 0, 1 - Math.exp(-1.15 * subDt));
          }

          // Vertical lift vector driven by pitch attitude, airspeed, flaps & ground effect
          let targetVy = Math.sin(car.flightPitch) * Math.max(airSpd, takeoffSpd * 0.85) * (usingNitro ? 1.15 : 1.0);
          targetVy = THREE.MathUtils.clamp(targetVy, -climbMax * 1.15, climbMax * 1.32);
          // Slight sink penalty in very steep bank turns if not pulling back on stick
          const bankLiftLoss = (1.0 - Math.cos(car.flightRoll)) * (pitchUpBtn ? 2.0 : 5.5);
          targetVy -= bankLiftLoss;

          if (car.y > maxAlt - 35 && targetVy > 0) {
            targetVy *= THREE.MathUtils.clamp((maxAlt - car.y) / 35, 0, 1);
          }

          const prevVy = car.vy;
          if (!isStalling && wingLiftFactor >= 0.78) {
            const resp = sp.id === "fighterjet" ? 4.8 : 4.2;
            car.vy = THREE.MathUtils.lerp(car.vy, targetVy, 1 - Math.exp(-resp * subDt));
          } else {
            const netGrav = Math.max(0.18, 1.0 - Math.min(0.85, wingLiftFactor)) * vertGravity * 0.74;
            car.vy = THREE.MathUtils.lerp(car.vy - netGrav * subDt, Math.min(0, targetVy), 1 - Math.exp(-1.8 * subDt));
          }
          car.vy = THREE.MathUtils.clamp(car.vy, -climbMax * 1.2, climbMax * 1.35);

          // Aerodynamic normal G-load (1/cos(bank) + pitch-pull G)
          const bankG = 1.0 / Math.max(0.28, Math.cos(Math.min(1.22, Math.abs(car.flightRoll))));
          const pullG = (car.vy - prevVy) / Math.max(0.001, subDt * 9.81);
          const rawG = THREE.MathUtils.clamp(bankG + pullG * 0.32, -2.5, sp.id === "fighterjet" ? 9.0 : 4.5);
          fl.gLoad = THREE.MathUtils.lerp(fl.gLoad, rawG, 1 - Math.exp(-8 * subDt));
          if (Math.abs(fl.gLoad) > fl.peakG) fl.peakG = Math.abs(fl.gLoad);
          fl.aoaDeg = THREE.MathUtils.lerp(fl.aoaDeg, aoaDeg, 1 - Math.exp(-10 * subDt));
        }

        car.y = Math.min(maxAlt, car.y + car.vy * subDt);
        if (car.y >= maxAlt && car.vy > 0) car.vy = 0;
      } else {
        car.vy -= vertGravity * subDt;
        car.y += car.vy * subDt;
      }

      const wasInWater = car.inWater;
      const isJumpRamp = Boolean(latestSurf.isJumpRamp);
      const heightDelta = latestSurf.height - prevY;
      const onSmoothRoad = car.grounded && latestSurf.onRoad && !isJumpRamp && Math.abs(heightDelta) < 1.2;
      const snapMargin = aircraftLiftingOff
        ? 0.0
        : onSmoothRoad
        ? 0.75
        : car.grounded && car.vy <= 1.2 && latestSurf.onRoad
        ? 0.55
        : 0.08;

      if (!aircraftLiftingOff && car.y <= latestSurf.height + snapMargin) {
        if (!car.grounded) {
          const impactVy = Math.abs(car.vy);
          car.suspVel -= Math.min(3.8, impactVy * 0.22);
          if (impactVy > 6.0) {
            cameraTrauma = Math.min(1.0, cameraTrauma + Math.min(0.55, (impactVy - 5) / 22));
            if (latestSurf.onRoad && impactVy > 9.0) {
              spawnCollisionSparks(car.x, car.y, car.z, 0, 0, car.vx, car.vz, 14, impactVy);
            }
          }
          if (controls && impactVy > 4.5) {
            const landStr = Math.min(0.95, impactVy / 18);
            controls.rumble(landStr, landStr * 0.6, 150);
          }
          if (latestSurf.overWater) {
            audio.playWaterSplash(impactVy + Math.abs(vLong));
            pendingWaterImpact = Math.max(pendingWaterImpact, Math.min(1.4, 0.45 + impactVy * 0.09));
            showBanner("WATER SPLASH!");
          } else {
            if (puddleAvg > 0.15 && impactVy > 3.0) {
              pendingWaterImpact = Math.max(pendingWaterImpact, Math.min(1.2, 0.35 + impactVy * 0.08));
              audio.playPuddleWhoosh(impactVy * 3.0);
            }
            if (impactVy > (sp.isAircraft ? 14.0 : 7.5)) audio.playImpact(impactVy * 1.1);
            if (sp.isAircraft && !car.flight.gearDown) {
              car.flight.gearDown = true;
              spawnCollisionSparks(car.x, car.y, car.z, 0, 0, car.vx, car.vz, 12, 10);
              showBanner("EMERGENCY GEAR DEPLOYED · TOUCHDOWN!");
            } else if (sp.isAircraft && car.airTime > 1.8) {
              showBanner(`TOUCHDOWN · ${Math.round(Math.abs(car.vy) * 197)} FPM · FLIGHT ${car.airTime.toFixed(1)}S`);
            } else if (!sp.isAircraft && car.airTime > 0.55) {
              const airDist = car.airStartX !== undefined ? Math.round(Math.hypot(car.x - car.airStartX, car.z - car.airStartZ)) : 0;
              showBanner(airDist > 10 ? `🚀 BIG AIR: ${airDist}M · ${car.airTime.toFixed(1)}S!` : `🚀 AIR TIME ${car.airTime.toFixed(1)}S!`);
            }
          }
        }

        const stepUp = latestSurf.height - prevY;
        car.y = latestSurf.height;
        if (isJumpRamp) {
          const geoSlopeVy = vLong * Math.tan(THREE.MathUtils.clamp(latestSurf.slopePitch, -0.55, 0.55));
          car.vy = THREE.MathUtils.clamp(geoSlopeVy, -12, 18);
        } else {
          car.vy = 0;
        }
        car.grounded = true;
        car.inWater = latestSurf.overWater;
        car.airTime = 0;
      } else {
        if (car.grounded) { car.airStartX = car.x; car.airStartZ = car.z; }
        car.grounded = false;
        car.inWater = false;
        car.airTime += subDt;
      }

      if (car.inWater && !wasInWater && splashCooldown <= 0) {
        audio.playWaterSplash(Math.abs(vLong) + 8);
        pendingWaterImpact = Math.max(pendingWaterImpact, Math.min(1.3, 0.5 + Math.abs(vLong) * 0.03));
        if (controls) controls.rumble(0.5, 0.7, 160);
        splashCooldown = 0.6;
        for (let s = 0; s < 12; s++) {
          spawnParticle(car.x + (Math.random() - 0.5) * 2.4, 0.0, car.z + (Math.random() - 0.5) * 2.4, "splash");
        }
      }

      resolveCollisions();
    }

    if (sp.isAircraft) {
      const fl = car.flight;
      const spdMsNow = Math.hypot(car.vx, car.vz, car.vy);
      fl.iasKmh = spdMsNow * 3.6;
      fl.iasKt = spdMsNow * 1.94384;
      const prevMach = fl.mach;
      fl.mach = spdMsNow / 343.0;
      fl.altM = Math.max(0, car.y);
      fl.altAglM = Math.max(0, car.y - latestSurf.height);
      fl.altFt = fl.altM * 3.28084;
      fl.vsiMs = car.vy;
      fl.vsiFpm = car.vy * 196.85;
      fl.pitchDeg = car.flightPitch * 57.2958;
      fl.rollDeg = car.flightRoll * 57.2958;
      let hDeg = ((-car.heading * 180) / Math.PI) % 360;
      if (hDeg < 0) hDeg += 360;
      fl.headingDeg = hDeg;
      fl.gearDeploy = THREE.MathUtils.lerp(fl.gearDeploy, fl.gearDown ? 1.0 : 0.0, 1 - Math.exp(-4.5 * dt));

      if (car.grounded) {
        fl.gLoad = THREE.MathUtils.lerp(fl.gLoad, 1.0, 1 - Math.exp(-8 * dt));
        fl.aoaDeg = THREE.MathUtils.lerp(fl.aoaDeg, 0.0, 1 - Math.exp(-8 * dt));
      } else {
        car.surfaceLabel = fl.stallWarning ? "STALL WARN" : "AIRBORNE";
        car.surfaceClass = fl.stallWarning ? "wet" : "airborne";
        car.wetUnderCar = 0;

        // Stall buffet & audible stall warning beep
        if (fl.stallWarning) {
          cameraTrauma = Math.max(cameraTrauma, 0.14);
          stallBeepTimer -= dt;
          if (stallBeepTimer <= 0) {
            audio.playStallBeep();
            stallBeepTimer = 0.34;
          }
        } else {
          stallBeepTimer = 0;
        }

        // Low-altitude gear reminder
        if (gearWarnCooldown > 0) gearWarnCooldown -= dt;
        if (fl.pullUpWarning && gearWarnCooldown <= 0) {
          showBanner("LOW ALTITUDE · PULL UP / PRESS Z FOR GEAR");
          gearWarnCooldown = 4.5;
        }

        // Mach 1.0 Sonic Boom chime & vapor burst!
        if (fl.mach >= 1.0 && prevMach < 1.0 && !machBoomTriggered) {
          machBoomTriggered = true;
          audio.playChime(240, 110);
          cameraTrauma = Math.min(1.0, cameraTrauma + 0.28);
          showBanner("MACH 1.0 · SUPERSONIC BREAK!");
          for (let m = 0; m < 10; m++) {
            spawnParticle(car.x + (Math.random() - 0.5) * 4.5, car.y + (Math.random() - 0.5) * 2.0, car.z + (Math.random() - 0.5) * 4.5, "vortex");
          }
        } else if (fl.mach < 0.92) {
          machBoomTriggered = false;
        }
      }
    }

    car.accelLong = THREE.MathUtils.lerp(car.accelLong, accumLongAcc / SUBSTEPS, 1 - Math.exp(-12 * dt));
    car.accelLat = THREE.MathUtils.lerp(car.accelLat, accumLatAcc / SUBSTEPS, 1 - Math.exp(-12 * dt));
    car.slipAmount = lastRearSlip;
    car.downforceKg = Math.round(lastTotalDownforceN / GRAVITY_PHYS);

    car.hitPitchVel += (-car.hitPitch * 78 - car.hitPitchVel * 11.5) * dt;
    car.hitPitch = THREE.MathUtils.clamp(car.hitPitch + car.hitPitchVel * dt, -0.18, 0.18);
    car.hitRollVel += (-car.hitRoll * 72 - car.hitRollVel * 10.5) * dt;
    car.hitRoll = THREE.MathUtils.clamp(car.hitRoll + car.hitRollVel * dt, -0.22, 0.22);

    const absSpeed = Math.hypot(car.vx, car.vz);
    const nfx = -Math.sin(car.heading);
    const nfz = -Math.cos(car.heading);
    const nrx = Math.cos(car.heading);
    const nrz = -Math.sin(car.heading);

    // Live Car-to-Puddle Transformation
    const puddleHitPeak = Math.max(leftPuddle, rightPuddle, puddleAvg);
    if (car.grounded && latestSurf.onRoad && !car.inWater) {
      trailDistAccum += absSpeed * dt;
      if (trailDistAccum >= 2.05) {
        trailDistAccum = 0;
        const wakeStr = puddleHitPeak > 0.12 && absSpeed > 2.2
          ? Math.min(1.0, puddleHitPeak * (0.42 + absSpeed / 28))
          : 0.0;
        const wetTrackStr = car.tireWetness > 0.12 && roadMoisture < 0.72
          ? Math.min(1.0, car.tireWetness * (1.0 - roadMoisture * 0.65))
          : 0.0;

        if (wakeStr > 0.01 || wetTrackStr > 0.01) {
          stampWaterTrail(car.x, car.z, car.heading, sp.wheelX * 0.94, 1.38, wakeStr, wetTrackStr, elapsed);
        }
      }

      if (puddleHitPeak > 0.18 && absSpeed > 7.5) {
        if (puddleWhooshCooldown <= 0) {
          audio.playPuddleWhoosh(absSpeed);
          puddleWhooshCooldown = 0.34;
        }
        const fanChance = Math.min(0.98, 0.42 + absSpeed * 0.025);
        if (leftPuddle > 0.14 && Math.random() < fanChance) {
          spawnPuddleFan(car.x - nrx * sp.wheelX + nfx * sp.wheelZ * 0.85, car.y, car.z - nrz * sp.wheelX + nfz * sp.wheelZ * 0.85, -nrx, -nrz, car.vx, car.vz, absSpeed);
          spawnPuddleFan(car.x - nrx * sp.wheelX - nfx * sp.wheelZ * 0.85, car.y, car.z - nrz * sp.wheelX - nfz * sp.wheelZ * 0.85, -nrx, -nrz, car.vx, car.vz, absSpeed);
        }
        if (rightPuddle > 0.14 && Math.random() < fanChance) {
          spawnPuddleFan(car.x + nrx * sp.wheelX + nfx * sp.wheelZ * 0.85, car.y, car.z + nrz * sp.wheelX + nfz * sp.wheelZ * 0.85, nrx, nrz, car.vx, car.vz, absSpeed);
          spawnPuddleFan(car.x + nrx * sp.wheelX - nfx * sp.wheelZ * 0.85, car.y, car.z + nrz * sp.wheelX - nfz * sp.wheelZ * 0.85, nrx, nrz, car.vx, car.vz, absSpeed);
        }
      }
    }

    if (world.stepWaterSim) {
      world.stepWaterSim(renderer, dt, elapsed, car, sp, weather.rainIntensity, pendingWaterImpact);
    }
    pendingWaterImpact = 0;

    if (controls && ext.gamepadConnected && car.grounded) {
      if (scrapeIntensity > 0.15) controls.rumble(0.25, 0.55 * scrapeIntensity, 80);
      else if (puddleHitPeak > 0.25 && absSpeed > 12) controls.rumble(0.14, 0.34, 75);
      else if (car.drifting) controls.rumble(0.18, 0.35, 90);
      else if (usingNitro) controls.rumble(0.14, 0.28, 90);
      else if (!latestSurf.onRoad && absSpeed > 8) controls.rumble(0.12, 0.22, 90);
    }

    const aeroSquat = -Math.min(sp.suspTravel * 0.45, (lastTotalDownforceN / (hp.mass * GRAVITY_PHYS)) * 0.08);
    let targetHeave = car.grounded ? aeroSquat : 0;
    if (car.inWater) {
      targetHeave = Math.sin(elapsed * 4.2) * 0.065;
    } else if (car.grounded && !latestSurf.onRoad && absSpeed > 3) {
      targetHeave += Math.sin(elapsed * absSpeed * 1.45) * (sp.id === "suv" || sp.id === "rally" || sp.id === "buggy" ? 0.07 : 0.045);
    } else if (car.grounded && latestSurf.onRoad && absSpeed > 4) {
      // Subtle 3D concrete slab & micro-undulation feedback felt through the car's suspension
      const roadMicro = (Math.sin(car.x * 0.28 + car.z * 0.21) * 0.010 + Math.sin((car.x + car.z) * 1.04) * 0.0045) * Math.min(1, absSpeed / 16);
      targetHeave += roadMicro;
    }
    car.suspVel += ((targetHeave - car.suspOffset) * sp.suspStiffness - car.suspVel * sp.suspDamping) * dt;
    car.suspOffset = THREE.MathUtils.clamp(car.suspOffset + car.suspVel * dt, -sp.suspTravel, sp.suspTravel);

    const kmh = Math.abs(lastVLong) * 3.6;
    let gearStr = "N";
    let newGearNum = 0;
    let gearRatio = 0;
    let hittingLimiter = false;
    revLimiterPopTimer = Math.max(0, revLimiterPopTimer - dt);

    if (isManualActive) {
      newGearNum = manualGear;
      gearStr = manualGear === -1 ? "R" : manualGear === 0 ? "N" : String(manualGear);
      if (manualGear === -1) {
        gearRatio = Math.min(1, kmh / 72);
      } else if (manualGear === 0) {
        gearRatio = rawAccel > 0.04 ? Math.min(1.0, rawAccel) : 0;
      } else {
        const gHigh = BASE_GEAR_THRESH[manualGear - 1] * speedScale * (usingNitro ? 1.18 : 1.06);
        gearRatio = THREE.MathUtils.clamp(kmh / Math.max(1, gHigh), 0, 1.03);
        if (gearRatio >= 0.97 && car.throttlePedal > 0.15) hittingLimiter = true;
      }
    } else if (lastVLong < -0.45 || wantReverse > 0.02) {
      gearStr = "R";
      newGearNum = -1;
      gearRatio = Math.min(1, kmh / 72);
    } else if (sp.soundType === "ev") {
      if (kmh > 0.8 || car.throttlePedal > 0.08) {
        gearStr = "D";
        newGearNum = 1;
        gearRatio = THREE.MathUtils.clamp(kmh / (sp.topSpeed * 3.6), 0.05, 1.0);
      }
    } else if (kmh > 1.2 || car.throttlePedal > 0.1) {
      newGearNum = 1;
      for (let i = 0; i < BASE_GEAR_THRESH.length; i++) {
        if (kmh > BASE_GEAR_THRESH[i] * speedScale) newGearNum = Math.min(6, i + 2);
      }
      gearStr = String(newGearNum);
      const low = newGearNum === 1 ? 0 : BASE_GEAR_THRESH[newGearNum - 2] * speedScale;
      const high = BASE_GEAR_THRESH[newGearNum - 1] * speedScale;
      const bandProg = THREE.MathUtils.clamp((kmh - low) / Math.max(1, high - low), 0, 1);
      const minRatio = newGearNum === 1 ? 0.12 : 0.56;
      gearRatio = minRatio + (1.0 - minRatio) * bandProg;
    }

    if (!isManualActive) {
      if (!sp.isAircraft && car.grounded && newGearNum > car.gearNum && car.gearNum >= 1) {
        audio.playGearShiftPop();
        car.suspVel -= 0.12;
      }
      manualGear = newGearNum;
    }
    car.gearNum = newGearNum;
    car.gear = gearStr;

    let targetRpm =
      sp.soundType === "ev"
        ? 900 + gearRatio * 14100
        : 850 + gearRatio * 7100 + (car.throttlePedal > 0.1 && newGearNum <= 1 ? 750 * car.throttlePedal : 0);

    if (isManualActive && manualGear === 0) {
      targetRpm = rawAccel > 0.04 ? 850 + rawAccel * 7150 : 850;
      if (car.rpm > 7750 && rawAccel > 0.5) hittingLimiter = true;
    }
    if (hittingLimiter) {
      targetRpm = 7680 + Math.sin(elapsed * 58) * 260;
      if (revLimiterPopTimer <= 0) {
        audio.playGearShiftPop();
        revLimiterPopTimer = 0.18;
      }
    }

    const rpmLerp = isManualActive && manualGear === 0 ? (rawAccel > 0.04 ? 7.5 : 4.2) : 12;
    car.rpm = THREE.MathUtils.lerp(car.rpm, targetRpm, Math.min(1, rpmLerp * dt));

    const gearBoxEl = document.getElementById("gear-box");
    if (gearBoxEl) gearBoxEl.classList.toggle("rev-limit", hittingLimiter);

    car.drifting =
      car.grounded &&
      !car.inWater &&
      absSpeed > 9.0 &&
      ((Math.abs(lastVLatR) > 2.6 && car.slipAmount > 0.22) || (handbrake && absSpeed > 9.5));

    const rearX = car.x - nfx * sp.wheelZ;
    const rearZ = car.z - nfz * sp.wheelZ;

    if (car.inWater && absSpeed > 3.5) {
      spawnParticle(rearX + nrx * sp.wheelX, 0.05, rearZ + nrz * sp.wheelX, "splash");
      spawnParticle(rearX - nrx * sp.wheelX, 0.05, rearZ - nrz * sp.wheelX, "splash");
    } else if (car.grounded && !car.inWater) {
      if ((car.wetUnderCar > 0.3 || car.tireWetness > 0.45) && absSpeed > 14 && Math.random() < 0.62) {
        spawnParticle(rearX + nrx * (sp.wheelX - 0.1), car.y + 0.18, rearZ + nrz * (sp.wheelX - 0.1), "spray");
        spawnParticle(rearX - nrx * (sp.wheelX - 0.1), car.y + 0.18, rearZ - nrz * (sp.wheelX - 0.1), "spray");
      }
      // Flying grass blades & soil clods kicked up when driving on grass or shedding onto asphalt
      if ((car.surfaceClass === "offroad" || car.surfaceClass === "dirt") && absSpeed > 2.2) {
        const kickChance = Math.min(0.88, 0.22 + absSpeed * 0.025 + (car.drifting ? 0.35 : 0));
        if (Math.random() < kickChance) {
          const pMode = car.surfaceClass === "dirt" ? "soil" : Math.random() < 0.72 ? "grass" : "soil";
          spawnParticle(rearX + nrx * sp.wheelX, car.y + 0.16, rearZ + nrz * sp.wheelX, pMode);
          spawnParticle(rearX - nrx * sp.wheelX, car.y + 0.16, rearZ - nrz * sp.wheelX, pMode);
        }
      } else if (car.tireGrassDebris > 0.08 && absSpeed > 6.5 && Math.random() < Math.min(0.45, car.tireGrassDebris * 0.45)) {
        const sideSign = Math.random() < 0.5 ? 1 : -1;
        spawnParticle(rearX + nrx * sp.wheelX * sideSign, car.y + 0.16, rearZ + nrz * sp.wheelX * sideSign, Math.random() < 0.75 ? "grass" : "soil");
      }
      if (car.drifting || (car.absActive && absSpeed > 14)) {
        if (car.wetUnderCar < 0.45 && car.drifting && Math.random() < 0.78) {
          spawnParticle(rearX + nrx * (sp.wheelX - 0.1), car.y + 0.22, rearZ + nrz * (sp.wheelX - 0.1), "smoke");
          spawnParticle(rearX - nrx * (sp.wheelX - 0.1), car.y + 0.22, rearZ - nrz * (sp.wheelX - 0.1), "smoke");
        }
        if (latestSurf.onRoad) {
          updateSkidRibbon(0, rearX + nrx * (sp.wheelX - 0.08), car.y, rearZ + nrz * (sp.wheelX - 0.08), car.heading, car.wetUnderCar > 0.45);
          updateSkidRibbon(1, rearX - nrx * (sp.wheelX - 0.08), car.y, rearZ - nrz * (sp.wheelX - 0.08), car.heading, car.wetUnderCar > 0.45);
        } else {
          resetSkidRibbon();
        }
      } else {
        resetSkidRibbon();
      }
    } else {
      resetSkidRibbon();
    }

    frontWheelPivots.forEach((p) => (p.rotation.y = car.steerAngle));
    if (steeringWheelPivot) {
      steeringWheelPivot.rotation.z = car.steerAngle * 3.6;
    }
    if (cockpitRpmFill) {
      const rpmMax = sp.soundType === "ev" ? 15000 : 8000;
      const frac = THREE.MathUtils.clamp(car.rpm / rpmMax, 0.04, 1.0);
      cockpitRpmFill.scale.x = frac;
      cockpitRpmFill.material.color.setHex(frac > 0.88 ? 0xef4444 : frac > 0.68 ? 0xfacc15 : 0x22c55e);
    }
    // Update grass/soil debris accumulation & centrifugal shedding on tires
    if (car.inWater) {
      car.tireGrassDebris = Math.max(0, car.tireGrassDebris - (0.75 + absSpeed * 0.08) * dt);
    } else if (car.grounded && (car.surfaceClass === "offroad" || car.surfaceClass === "dirt") && absSpeed > 0.6) {
      const gainRate = (0.14 + absSpeed * 0.024) * (1.0 + roadMoisture * 0.45);
      car.tireGrassDebris = Math.min(1, car.tireGrassDebris + gainRate * dt);
    } else if (car.grounded && car.tireGrassDebris > 0) {
      const shedRate = absSpeed > 3.0 ? 0.015 + absSpeed * 0.0042 : 0;
      const wetWash = (weather.rainIntensity * 0.06 + (puddleHitPeak > 0.16 ? 0.25 : 0));
      car.tireGrassDebris = Math.max(0, car.tireGrassDebris - (shedRate + wetWash) * dt);
    }

    for (let i = 0; i < wheelMeshes.length; i++) {
      const wheelSpin = wheelIsRear[i] && handbrake && !sp.isAircraft ? 0 : (car.grounded ? (lastVLong * dt) / sp.wheelRadius : 0);
      wheelMeshes[i].rotation.x -= wheelSpin;
    }

    // Apply live 3D grass & soil debris clumps + turf stain visibility on every tire (zero-GC)
    const debrisLvl = car.tireGrassDebris;
    for (let i = 0; i < wheelDebrisGroups.length; i++) {
      const dg = wheelDebrisGroups[i];
      if (debrisLvl < 0.025) {
        dg.visible = false;
      } else {
        dg.visible = true;
        if (dg.userData.stainMat) {
          dg.userData.stainMat.opacity = debrisLvl * 0.48;
        }
        const items = dg.userData.items;
        if (items) {
          for (let j = 0; j < items.length; j++) {
            const it = items[j];
            const show = debrisLvl >= it.userData.threshold;
            it.visible = show;
            if (show) {
              const grow = 0.55 + Math.min(1, (debrisLvl - it.userData.threshold) * 3.0) * 0.65;
              it.scale.setScalar(it.userData.baseScale * grow);
            }
          }
        }
      }
    }
    if (propellerPivot) {
      const propThr = sp.isAircraft ? car.flight.throttleCmd : car.throttlePedal;
      propellerPivot.rotation.z += (14 + propThr * 36 + Math.min(34, absSpeed * 0.65)) * dt;
    }

    // Animate 3D aircraft control surfaces (ailerons, flaps, elevator, rudders & retractable landing gear)
    if (sp.isAircraft && aircraftParts) {
      const fl = car.flight;
      const pitchDefl = ((handbrake || Boolean(keys.KeyE) ? 1 : 0) - (Boolean(keys.KeyQ) || Boolean(keys.ControlLeft) ? 1 : 0)) * 0.38;
      const aileronDefl = -rawSteerInput * 0.42;
      const flapTargetRad = [0.0, 0.32, 0.62][fl.flapsStage] || 0.0;
      if (aircraftParts.aileronL) aircraftParts.aileronL.rotation.x = THREE.MathUtils.lerp(aircraftParts.aileronL.rotation.x, aileronDefl, 12 * dt);
      if (aircraftParts.aileronR) aircraftParts.aileronR.rotation.x = THREE.MathUtils.lerp(aircraftParts.aileronR.rotation.x, -aileronDefl, 12 * dt);
      if (aircraftParts.flapPivot) aircraftParts.flapPivot.rotation.x = THREE.MathUtils.lerp(aircraftParts.flapPivot.rotation.x, flapTargetRad, 6 * dt);
      if (aircraftParts.elevatorPivot) aircraftParts.elevatorPivot.rotation.x = THREE.MathUtils.lerp(aircraftParts.elevatorPivot.rotation.x, -pitchDefl, 12 * dt);
      if (aircraftParts.rudderPivots) {
        aircraftParts.rudderPivots.forEach((rp) => {
          rp.rotation.y = THREE.MathUtils.lerp(rp.rotation.y, -rawSteerInput * 0.36, 10 * dt);
        });
      }
      const gDep = fl.gearDeploy;
      if (aircraftParts.gearStruts) {
        aircraftParts.gearStruts.scale.y = Math.max(0.01, gDep);
        aircraftParts.gearStruts.visible = gDep > 0.06;
      }
      for (let i = 0; i < wheelPivots.length; i++) {
        wheelPivots[i].position.y = sp.wheelRadius + (1.0 - gDep) * 0.72;
        wheelPivots[i].scale.setScalar(Math.max(0.01, gDep));
        wheelPivots[i].visible = gDep > 0.08;
      }
    }

    const pitchRate = car.grounded ? 22 : 6;
    car.slopePitch = THREE.MathUtils.lerp(
      car.slopePitch,
      car.grounded ? latestSurf.slopePitch : 0,
      1 - Math.exp(-pitchRate * dt)
    );
    const dynamicPitch = car.grounded
      ? THREE.MathUtils.clamp(car.accelLong * 0.0046 * sp.rollMult, -0.095, 0.075)
      : sp.isAircraft
      ? THREE.MathUtils.clamp(car.flightPitch, -0.92, 0.92)
      : THREE.MathUtils.clamp(car.vy * 0.018, -0.35, 0.35);
    const targetRoll =
      sp.isAircraft && !car.grounded
        ? THREE.MathUtils.clamp(car.flightRoll, -1.25, 1.25)
        : THREE.MathUtils.clamp(car.accelLat * 0.0048 * sp.rollMult, -0.16, 0.16);

    car.pitch = THREE.MathUtils.lerp(car.pitch, dynamicPitch, (sp.isAircraft && !car.grounded ? 9.5 : 10) * dt);
    car.roll = THREE.MathUtils.lerp(car.roll, targetRoll, (sp.isAircraft && !car.grounded ? 9.5 : 10) * dt);

    carGroup.position.set(car.x, car.y, car.z);
    carGroup.rotation.set(car.slopePitch, car.heading, 0, "YXZ");
    carBodyGroup.position.y = car.suspOffset;
    carBodyGroup.rotation.x = car.pitch + car.hitPitch;
    carBodyGroup.rotation.z = car.roll + car.hitRoll;

    // Sync inverted carBodyGroup matrix for object-space liveries & mud shader
    carGroup.updateMatrixWorld(true);

    // Wingtip vapor / vortex contrails during high-G turns or high-altitude cruise
    if (sp.isAircraft && !car.grounded && aircraftParts && aircraftParts.wingtipPoints) {
      const fl = car.flight;
      if ((fl.gLoad > 2.0 || (fl.altM > 75 && absSpeed > 55)) && frameCounter % 2 === 0) {
        for (let wi = 0; wi < aircraftParts.wingtipPoints.length; wi++) {
          const wp = aircraftParts.wingtipPoints[wi];
          _wingtipTmp.set(wp.x, wp.y, wp.z).applyMatrix4(carBodyGroup.matrixWorld);
          spawnParticle(_wingtipTmp.x, _wingtipTmp.y, _wingtipTmp.z, "vortex");
        }
      }
    }
    bodyShaderUniforms.uBodyInvMatrix.value.copy(carBodyGroup.matrixWorld).invert();

    // Interactive Car Dirt & Rain / Puddle / Water Wash
    const prevDirt = car.dirtLevel;
    let washingNow = false;
    if (car.inWater) {
      car.dirtLevel = Math.max(0, car.dirtLevel - (0.45 + absSpeed * 0.04) * dt);
      washingNow = prevDirt > 0.01;
    } else if (car.grounded && (car.surfaceClass === "offroad" || car.surfaceClass === "dirt") && absSpeed > 1.2) {
      const mudMult = 1.0 + roadMoisture * 0.85;
      car.dirtLevel = Math.min(1, car.dirtLevel + (0.008 + absSpeed * 0.0024) * mudMult * dt);
    } else {
      let washRate = 0;
      if (!car.inTunnel && weather.rainIntensity > 0.12) {
        washRate += weather.rainIntensity * (0.042 + absSpeed * 0.0028);
      }
      if (car.grounded && puddleHitPeak > 0.16 && absSpeed > 6.0) {
        washRate += puddleHitPeak * 0.16;
      }
      if (washRate > 0 && car.dirtLevel > 0) {
        car.dirtLevel = Math.max(0, car.dirtLevel - washRate * dt);
        washingNow = true;
      }
    }
    // Per-Corner Tire Degradation Simulation & Worn-Tire Physical Feedback
    if (profileStore.tireDegEnabled && !sp.isAircraft && car.grounded && !car.inWater) {
      if (absSpeed > 1.2) {
        const rateMult = (profileStore.tireDegRate || 1) * activeCompound.wearMult;
        const latLoad = Math.abs(car.accelLat || 0) / 9.81;
        const roughMult =
          car.surfaceClass === "offroad" || car.surfaceClass === "dirt"
            ? (activeCompound.id === "offroad" ? 0.85 : 1.75)
            : car.surfaceClass === "cobble"
            ? 1.25
            : 1.0;
        const baseWear = (0.00055 + absSpeed * 0.000085 + latLoad * 0.0024) * roughMult * rateMult;
        const frontBrkWear = (car.brakePedal * 0.0042 + (car.absActive ? 0.0055 : 0)) * rateMult;
        const rearSpinWear = ((car.drifting ? 0.014 : 0) + (handbrake ? 0.009 : 0) + (car.tcsActive ? 0.0038 : 0) + Math.min(0.010, car.slipAmount * 0.012)) * rateMult;
        const leftTurnBias = (car.accelLat || 0) < -1.2 ? 1.18 : 0.92;
        const rightTurnBias = (car.accelLat || 0) > 1.2 ? 1.18 : 0.92;

        const cornerWear = [
          (baseWear + frontBrkWear) * rightTurnBias,
          (baseWear + frontBrkWear) * leftTurnBias,
          (baseWear + rearSpinWear) * rightTurnBias,
          (baseWear + rearSpinWear) * leftTurnBias,
        ];
        for (let ci = 0; ci < 4; ci++) {
          const tempPenalty = thermalState && thermalState.tireTemp[ci] > 92 ? 1.0 + (thermalState.tireTemp[ci] - 92) * 0.025 : 1.0;
          car.tireHealth[ci] = Math.max(0, car.tireHealth[ci] - cornerWear[ci] * tempPenalty * dt);
        }

        // Physical wobble, vibration, steering pull & shredded-rubber smoke when tires are critical (<18%)
        const worstH = Math.min(car.tireHealth[0], car.tireHealth[1], car.tireHealth[2], car.tireHealth[3]);
        if (worstH < 0.18 && absSpeed > 8.0) {
          const sev = (0.18 - worstH) / 0.18;
          cameraTrauma = Math.max(cameraTrauma, sev * 0.18);
          car.yawRate += Math.sin(elapsed * 18.0) * sev * 0.42 * dt;
          if (Math.random() < sev * 0.45) {
            spawnParticle(rearX + (Math.random() - 0.5) * sp.wheelX * 2, car.y + 0.18, rearZ + (Math.random() - 0.5) * 0.6, "smoke");
          }
        }
        // One-time audible & banner wear warnings
        if (worstH <= 0.15 && car.tireWarnStage < 2) {
          car.tireWarnStage = 2;
          audio.playChime(320, 220);
          showBanner("CRITICAL TIRE WEAR! DRIVE TO A TIRE GARAGE");
        } else if (worstH <= 0.35 && car.tireWarnStage < 1) {
          car.tireWarnStage = 1;
          audio.playChime(520, 390);
          showBanner("TIRES WORN · VISIT A WORLD TIRE GARAGE");
        }
      }
    } else if (!profileStore.tireDegEnabled) {
      car.tireHealth[0] = 1; car.tireHealth[1] = 1; car.tireHealth[2] = 1; car.tireHealth[3] = 1;
      car.tireWarnStage = 0;
    }

    // Drive-In World Tire Garage Bay Detection
    if (world.tireGarageZones && !sp.isAircraft && car.y < 3.5) {
      let insideZone = null;
      for (let i = 0; i < world.tireGarageZones.length; i++) {
        const tg = world.tireGarageZones[i];
        if (Math.abs(car.x - tg.x) < tg.halfW && Math.abs(car.z - tg.z) < tg.halfL) {
          insideZone = tg;
          break;
        }
      }
      if (insideZone) {
        activePitZone = insideZone;
        if (!pitDismissedInside && !pitOpen && !modalPaused && absSpeed < 3.2) {
          togglePitModal(true, insideZone.name);
        }
      } else {
        activePitZone = null;
        pitDismissedInside = false;
      }
    }

    // Drive-Through Car Wash Bay (rapid scrub + Nitro refill + soapy spray)
    if (world.carWashZones) {
      for (let i = 0; i < world.carWashZones.length; i++) {
        const cw = world.carWashZones[i];
        if (Math.abs(car.x - cw.x) < cw.halfW && Math.abs(car.z - cw.z) < cw.halfL && car.y < 3.2) {
          const hadDirt = car.dirtLevel > 0.02;
          car.dirtLevel = Math.max(0, car.dirtLevel - 0.72 * dt);
          car.tireGrassDebris = Math.max(0, car.tireGrassDebris - 1.1 * dt);
          car.nitro = Math.min(100, car.nitro + 42 * dt);
          washingNow = true;
          if (Math.random() < 0.55) {
            spawnParticle(car.x + (Math.random() - 0.5) * 2.2, car.y + 0.9 + Math.random() * 0.6, car.z + (Math.random() - 0.5) * 3.0, "spray");
          }
          if (puddleWhooshCooldown <= 0) {
            audio.playPuddleWhoosh(16);
            puddleWhooshCooldown = 0.55;
          }
          if (hadDirt && car.dirtLevel <= 0.02) {
            audio.playChime(880, 1320);
            showBanner(`${cw.name} · SHOWROOM SHINE!`);
          }
          break;
        }
      }
    }

    car.washing = washingNow;
    bodyShaderUniforms.uCarDirt.value = car.dirtLevel;

    // Persistent Odometer, Top Speed & Throttled Profile Save
    const activeProfile = getCarProfile(activeCarId);
    if (absSpeed > 0.35 && !modalPaused) {
      activeProfile.odometerKm += (absSpeed * dt) / 1000;
      profileDirty = true;
    }
    const curKmh = absSpeed * 3.6;
    if (curKmh > activeProfile.topSpeedKmh) {
      activeProfile.topSpeedKmh = curKmh;
      profileDirty = true;
    }
    if (Math.abs(car.dirtLevel - (activeProfile.dirtLevel || 0)) > 0.02) {
      activeProfile.dirtLevel = car.dirtLevel;
      profileDirty = true;
    }
    profileSaveTimer += dt;
    if (profileDirty && profileSaveTimer >= 5.0) {
      profileSaveTimer = 0;
      saveProfile();
    }

    if (!sp.isAircraft) {
      const wheelDroop = car.grounded ? 0 : -sp.suspTravel * 0.65;
      for (let i = 0; i < wheelPivots.length; i++) {
        wheelPivots[i].position.y = THREE.MathUtils.lerp(wheelPivots[i].position.y, sp.wheelRadius + wheelDroop, 1 - Math.exp(-12 * dt));
      }
    }

    const brakingVisual = car.brakePedal > 0.08 || handbrake;
    const preset = activeTimeState;
    const headlightsOn = preset.headlights || weather.forceHeadlights || car.inTunnel || car.y < -1.5;

    const showVolBeams =
      rtEnabled &&
      headlightsOn &&
      (preset.name === "NIGHT" || weather.rainIntensity > 0.15 || weather.fogMult > 1.6 || car.inTunnel || car.y < -1.5);
    headlightMat.emissiveIntensity = headlightsOn ? 3.4 : 0.45;
    if (headSpot) headSpot.intensity = rtEnabled && headlightsOn ? (preset.name === "NIGHT" || car.inTunnel ? 3.2 : 1.6) : headlightsOn ? 1.0 : 0;
    volumetricBeams.forEach((b) => (b.visible = showVolBeams));

    brakeLightMat.emissiveIntensity = brakingVisual ? 3.8 : 0.7;
    if (rearGlowLight) {
      rearGlowLight.color.setHex(usingNitro ? 0x38bdf8 : 0xff2222);
      rearGlowLight.intensity = rtEnabled ? (usingNitro ? 1.9 : brakingVisual ? 1.45 : 0.45) : 0;
    }

    if (controls) controls.syncPoliceSirenUI(sp.isPolice, sirenActive);

    if (policeLightbar) {
      if (sirenActive) {
        const phase = (elapsed * 6.5) % 2.0;
        const redOn = phase < 0.35 || (phase > 0.5 && phase < 0.85);
        const blueOn = (phase > 1.0 && phase < 1.35) || (phase > 1.5 && phase < 1.85);
        policeLightbar.redMat.emissiveIntensity = redOn ? 5.2 : 0.25;
        policeLightbar.blueMat.emissiveIntensity = blueOn ? 5.2 : 0.25;
        policeLightbar.redLight.intensity = redOn ? 3.8 : 0.0;
        policeLightbar.blueLight.intensity = blueOn ? 3.8 : 0.0;
      } else {
        policeLightbar.redMat.emissiveIntensity = 0.35;
        policeLightbar.blueMat.emissiveIntensity = 0.35;
        policeLightbar.redLight.intensity = 0;
        policeLightbar.blueLight.intensity = 0;
      }
    }

    _fwdVec.set(nfx, 0, nfz);
    world.setRoadUniform("uCarPos", carGroup.position);
    world.setRoadUniform("uCarForward", _fwdVec);
    world.setRoadUniform("uBrakeIntensity", brakingVisual ? 1.5 : 0.48);
    world.setRoadUniform("uNitroActive", usingNitro ? 1.0 : 0.0);

    world.setWaterUniform("uCarPos", carGroup.position);
    world.setWaterUniform("uCarForward", _fwdVec);
    world.setWaterUniform("uNitroActive", usingNitro ? 1.0 : 0.0);

    for (let i = 0; i < particlePool.length; i++) {
      const p = particlePool[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= p.gravity * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const ratio = Math.max(0, p.life / p.maxLife);
        p.mesh.scale.setScalar((p.baseScale || 1.0) * (0.75 + (1 - ratio) * (p.grow || 1.4)));
        p.mesh.material.opacity = ratio * (p.baseAlpha || 0.3);
        if (p.life <= 0) p.mesh.visible = false;
      }
    }

    world.skyDome.position.set(car.x, 0, car.z);
    updateTexelSnappedSun(car.x, car.y, car.z, preset.sunPos);

    audio.update(
      car.rpm,
      absSpeed,
      car.slipAmount,
      car.throttlePedal,
      car.drifting,
      usingNitro,
      hornPressed,
      weather.rainAudio,
      Math.max(car.wetUnderCar, car.tireWetness * 0.55),
      car.inTunnel,
      elapsed,
      scrapeIntensity
    );

    return { vLong: lastVLong, usingNitro };
  }

  function smoothstepLimit(v, softStart, hardCap) {
    if (v <= softStart) return 1.0;
    if (v >= hardCap) return 0.0;
    const t = (v - softStart) / (hardCap - softStart);
    return 1.0 - t * t * (3 - 2 * t);
  }

  // =========================================================================
  // 6. INTERACTIVE CLICK-TO-NAVIGATE 6-CITY GPS MAP + 3D ROAD CHEVRONS
  // =========================================================================
  const mapModal = document.getElementById("map-modal");
  const fullMapCanvas = document.getElementById("full-map-canvas");
  const fullMapCtx = fullMapCanvas.getContext("2d");
  const mapStatusText = document.getElementById("map-status-text");
  const btnMapWarp = document.getElementById("btn-map-warp");

  const gpsBar = document.getElementById("gps-bar");
  const gpsArrowEl = document.getElementById("gps-arrow");
  const gpsInstrEl = document.getElementById("gps-instruction");
  const gpsDestNameEl = document.getElementById("gps-dest-name");
  const gpsDistEl = document.getElementById("gps-distance");

  let gpsDest = null;
  let gpsPath = [];
  let gpsRerouteTimer = 0;

  const MAX_GPS_CHEVRONS = 24;
  const gpsChevronGroup = new THREE.Group();
  scene.add(gpsChevronGroup);

  const chevShape = new THREE.Shape();
  chevShape.moveTo(0, 1.5);
  chevShape.lineTo(1.75, -0.55);
  chevShape.lineTo(1.05, -1.25);
  chevShape.lineTo(0, -0.1);
  chevShape.lineTo(-1.05, -1.25);
  chevShape.lineTo(-1.75, -0.55);
  chevShape.closePath();

  const chevGeo = new THREE.ShapeGeometry(chevShape);
  chevGeo.rotateX(-Math.PI / 2);
  const chevMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const gpsChevrons = [];
  for (let i = 0; i < MAX_GPS_CHEVRONS; i++) {
    const m = new THREE.Mesh(chevGeo, chevMat);
    m.visible = false;
    gpsChevronGroup.add(m);
    gpsChevrons.push(m);
  }

  const destBeaconGroup = new THREE.Group();
  destBeaconGroup.visible = false;
  const destBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.8, 220, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  destBeam.position.y = 110;
  destBeaconGroup.add(destBeam);

  const destRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 5.2, 28),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  destRing.rotation.x = -Math.PI / 2;
  destRing.position.y = 0.25;
  destBeaconGroup.add(destRing);
  scene.add(destBeaconGroup);

  function setGPSDestination(wx, wz, customName = null) {
    const clampedX = THREE.MathUtils.clamp(wx, WORLD_BOUNDS.minX + 40, WORLD_BOUNDS.maxX - 40);
    const clampedZ = THREE.MathUtils.clamp(wz, WORLD_BOUNDS.minZ + 40, WORLD_BOUNDS.maxZ - 40);
    const zoneLabel = customName || `${world.getZoneName(clampedX, clampedZ)} (${Math.round(clampedX)}, ${Math.round(clampedZ)})`;
    const destSample = samplePinSurface(clampedX, clampedZ, 0);
    const destY = destSample.onRoad ? destSample.height : Math.max(0, destSample.height);

    gpsDest = { x: clampedX, z: clampedZ, y: destY, name: zoneLabel };
    gpsPath = world.computeGPSRoute(car.x, car.z, clampedX, clampedZ, car.y, destY);
    gpsRerouteTimer = 1.4;

    if (gpsDestNameEl) gpsDestNameEl.textContent = zoneLabel;
    if (gpsBar) gpsBar.classList.remove("hidden");
    if (mapStatusText) mapStatusText.textContent = `GPS ROUTE SET: ${zoneLabel}`;
    if (btnMapWarp) btnMapWarp.classList.remove("hidden");

    audio.playChime(784, 1174);
    showBanner(`GPS SET: ${zoneLabel}`);
    if (mapOpen) drawFullMap();
  }

  function clearGPSDestination(silent = false) {
    gpsDest = null;
    gpsPath = [];
    gpsChevrons.forEach((c) => (c.visible = false));
    destBeaconGroup.visible = false;
    if (gpsBar) gpsBar.classList.add("hidden");
    if (btnMapWarp) btnMapWarp.classList.add("hidden");
    if (mapStatusText) mapStatusText.textContent = "Tap or click anywhere on the map to set a GPS destination.";
    if (!silent) showBanner("GPS ROUTE CLEARED");
    if (mapOpen) drawFullMap();
  }

  const MAP_VIEW = { minX: -4300, maxX: 9800, minZ: -3600, maxZ: 5200 };
  let fullMapCssW = 840;
  let fullMapCssH = 520;
  let fullMapDpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
  let mapZoom = 1.0;
  let mapCenterX = (MAP_VIEW.minX + MAP_VIEW.maxX) * 0.5;
  let mapCenterZ = (MAP_VIEW.minZ + MAP_VIEW.maxZ) * 0.5;

  function clampMapCenter() {
    const padX = (MAP_VIEW.maxX - MAP_VIEW.minX) * 0.45;
    const padZ = (MAP_VIEW.maxZ - MAP_VIEW.minZ) * 0.45;
    mapCenterX = THREE.MathUtils.clamp(mapCenterX, MAP_VIEW.minX - padX * 0.1, MAP_VIEW.maxX + padX * 0.1);
    mapCenterZ = THREE.MathUtils.clamp(mapCenterZ, MAP_VIEW.minZ - padZ * 0.1, MAP_VIEW.maxZ + padZ * 0.1);
  }

  function syncFullMapResolution() {
    const rect = fullMapCanvas.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;
    const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    fullMapCssW = rect.width;
    fullMapCssH = rect.height;
    fullMapDpr = dpr;
    if (fullMapCanvas.width !== targetW || fullMapCanvas.height !== targetH) {
      fullMapCanvas.width = targetW;
      fullMapCanvas.height = targetH;
    }
  }

  function getFullMapTransform() {
    const cw = fullMapCssW;
    const ch = fullMapCssH;
    const spanX = MAP_VIEW.maxX - MAP_VIEW.minX;
    const spanZ = MAP_VIEW.maxZ - MAP_VIEW.minZ;
    const baseScale = Math.min((cw - 40) / spanX, (ch - 32) / spanZ);
    const scale = baseScale * mapZoom;
    return { cw, ch, scale };
  }

  function worldToFullMap(wx, wz) {
    const { cw, ch, scale } = getFullMapTransform();
    return {
      cx: cw * 0.5 + (wx - mapCenterX) * scale,
      cy: ch * 0.5 + (wz - mapCenterZ) * scale,
      scale,
    };
  }

  function fullMapToWorld(cx, cy) {
    const { cw, ch, scale } = getFullMapTransform();
    return {
      wx: mapCenterX + (cx - cw * 0.5) / scale,
      wz: mapCenterZ + (cy - ch * 0.5) / scale,
    };
  }

  function drawFullMap() {
    syncFullMapResolution();
    const cw = fullMapCssW;
    const ch = fullMapCssH;
    const { scale } = worldToFullMap(0, 0);

    fullMapCtx.setTransform(fullMapDpr, 0, 0, fullMapDpr, 0, 0);
    fullMapCtx.clearRect(0, 0, cw, ch);

    const seaGrad = fullMapCtx.createRadialGradient(cw * 0.5, ch * 0.5, 40, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72);
    seaGrad.addColorStop(0, "#0a3452");
    seaGrad.addColorStop(1, "#051b2e");
    fullMapCtx.fillStyle = seaGrad;
    fullMapCtx.fillRect(0, 0, cw, ch);

    fullMapCtx.strokeStyle = "rgba(56, 189, 248, 0.08)";
    fullMapCtx.lineWidth = 1;
    for (let gx = -4000; gx <= 9600; gx += 800) {
      const p = worldToFullMap(gx, 0);
      const x = Math.round(p.cx) + 0.5;
      fullMapCtx.beginPath();
      fullMapCtx.moveTo(x, 0);
      fullMapCtx.lineTo(x, ch);
      fullMapCtx.stroke();
    }
    for (let gz = -3200; gz <= 4800; gz += 800) {
      const p = worldToFullMap(0, gz);
      const y = Math.round(p.cy) + 0.5;
      fullMapCtx.beginPath();
      fullMapCtx.moveTo(0, y);
      fullMapCtx.lineTo(cw, y);
      fullMapCtx.stroke();
    }

    // 1) 12 City Islands + Palm Lagoon Cutout
    for (let i = 0; i < ISLANDS.length; i++) {
      const isl = ISLANDS[i];
      const p1 = worldToFullMap(isl.minX, isl.minZ);
      const p2 = worldToFullMap(isl.maxX, isl.maxZ);
      fullMapCtx.fillStyle =
        isl.id === "palm" ? "#1c3b30"
          : isl.id === "pinecrest" ? "#152b24"
          : isl.id === "kuroshio" ? "#1b1533"
          : isl.id === "solara" ? "#292d22"
          : isl.id === "apexia" ? "#121f38"
          : isl.id === "redrock" ? "#3b2219"
          : isl.id === "glacier" ? "#243a4d"
          : isl.id === "portwest" ? "#192633"
          : isl.id === "aeroport" ? "#1a2433"
          : isl.id === "emerald" ? "#1c3d2d"
          : isl.id === "obsidian" ? "#231f28"
          : isl.id === "hk_island" ? "#1e3a5f"
          : isl.id === "hk_kowloon" ? "#1e293b"
          : isl.id === "hk_lantau" ? "#1d3b32"
          : isl.id === "hk_nt" ? "#1b3326"
          : "#111b2e";
      fullMapCtx.strokeStyle = "rgba(125, 211, 252, 0.28)";
      fullMapCtx.lineWidth = 1.25;
      fullMapCtx.fillRect(p1.cx, p1.cy, p2.cx - p1.cx, p2.cy - p1.cy);
      fullMapCtx.strokeRect(p1.cx, p1.cy, p2.cx - p1.cx, p2.cy - p1.cy);

      if (isl.hole) {
        const h1 = worldToFullMap(isl.hole.minX, isl.hole.minZ);
        const h2 = worldToFullMap(isl.hole.maxX, isl.hole.maxZ);
        fullMapCtx.fillStyle = "#063b5c";
        fullMapCtx.fillRect(h1.cx, h1.cy, h2.cx - h1.cx, h2.cy - h1.cy);
      }
    }

    // 2) Alpine Mountain Ridge
    const m1 = worldToFullMap(-290, -870);
    const m2 = worldToFullMap(290, -350);
    fullMapCtx.fillStyle = "rgba(71, 85, 105, 0.48)";
    fullMapCtx.fillRect(m1.cx, m1.cy, m2.cx - m1.cx, m2.cy - m1.cy);

    // 3) All Roads, Highways, Bridges, Skyways, Tunnels, Underways & Grade 1 Circuit
    fullMapCtx.lineCap = "round";
    for (let i = 0; i < world.roadSegments.length; i++) {
      const s = world.roadSegments[i];
      const a = worldToFullMap(s.x1, s.z1);
      const b = worldToFullMap(s.x2, s.z2);
      fullMapCtx.strokeStyle =
        s.kind === "circuit"
          ? "#ef4444"
          : s.kind === "bridge"
          ? "#f97316"
          : s.kind === "viaduct"
          ? "#38bdf8"
          : s.kind === "tunnel" || s.kind === "underpass"
          ? "#a855f7"
          : s.kind === "dirt"
          ? "#c2804a"
          : s.kind === "snow"
          ? "#bae6fd"
          : s.kind === "cobble"
          ? "#d6b88e"
          : s.kind === "boardwalk"
          ? "#b88454"
          : s.kind === "concrete"
          ? "#cbd5e1"
          : s.kind === "hk"
          ? "#eab308"
          : s.kind === "highway"
          ? "#94a3b8"
          : "#475569";
      fullMapCtx.lineWidth = Math.max(1.8, s.w * scale * 1.15);
      fullMapCtx.beginPath();
      fullMapCtx.moveTo(a.cx, a.cy);
      fullMapCtx.lineTo(b.cx, b.cy);
      fullMapCtx.stroke();
    }

    // 4) Crisp Buildings
    fullMapCtx.fillStyle = "rgba(148, 163, 184, 0.42)";
    for (let i = 0; i < world.minimapBuildings.length; i++) {
      const b = world.minimapBuildings[i];
      const p1 = worldToFullMap(b.minX, b.minZ);
      fullMapCtx.fillRect(p1.cx, p1.cy, Math.max(1.4, b.w * scale), Math.max(1.4, b.d * scale));
    }

    // 5) Crisp Outlined 6-City & Landmark Labels
    fullMapCtx.font = "800 11px Segoe UI, system-ui, sans-serif";
    fullMapCtx.textAlign = "center";
    fullMapCtx.textBaseline = "middle";
    fullMapCtx.lineJoin = "round";

    const drawMapLabel = (wx, wz, text, color) => {
      const p = worldToFullMap(wx, wz);
      fullMapCtx.lineWidth = 3.5;
      fullMapCtx.strokeStyle = "rgba(5, 14, 28, 0.88)";
      fullMapCtx.strokeText(text, p.cx, p.cy);
      fullMapCtx.fillStyle = color;
      fullMapCtx.fillText(text, p.cx, p.cy);
    };

    drawMapLabel(0, -1180, "PINECREST ALPINE", "#e2e8f0");
    drawMapLabel(-40, 30, "METRO BAY CITY", "#e2e8f0");
    drawMapLabel(1280, -140, "PALM ISLAND MARINA", "#e2e8f0");
    drawMapLabel(-40, 1060, "APEXIA METROPOLIS", "#e2e8f0");
    drawMapLabel(-860, 320, "KUROSHIO NEON", "#e2e8f0");
    drawMapLabel(1560, -1120, "SOLARA MESA", "#e2e8f0");
    drawMapLabel(980, 1080, "🏁 APEXIA GRAND PRIX CIRCUIT", "#fca5a5");
    drawMapLabel(220, 2460, "✈️ HORIZON INTL AIRPORT (2.5KM RUNWAY)", "#93c5fd");
    drawMapLabel(2820, -240, "🏜️ REDROCK DESERT", "#fdba74");
    drawMapLabel(-2120, 140, "⚓ WESTPORT HARBOR", "#cbd5e1");
    drawMapLabel(200, -2480, "❄️ GLACIER SUMMIT HIGHLANDS", "#e0f2fe");
    drawMapLabel(3420, 2900, "🏛️ EMERALD COAST & OLD TOWN", "#86efac");
    drawMapLabel(-2960, 2900, "🚀 OBSIDIAN AUTOBAHN & SPACEPORT", "#fca5a5");
    drawMapLabel(5760, 1450, "🇭🇰 LANTAU & HKG AIRPORT (1:64)", "#86efac");
    if (mapZoom >= 2.2) {
      drawMapLabel(7755, 635, "旺角 MONG KOK", "#fde047");
      drawMapLabel(7705, 345, "太子 PRINCE EDWARD", "#e2e8f0");
      drawMapLabel(7830, 1290, "尖沙咀 TSIM SHA TSUI", "#e2e8f0");
      drawMapLabel(8330, 740, "何文田 HO MAN TIN", "#cbd5e1");
    } else {
      drawMapLabel(7880, 740, "🇭🇰 KOWLOON · MONG KOK", "#fde047");
    }
    drawMapLabel(8120, 1640, "⚓ VICTORIA HARBOUR", "#7dd3fc");
    drawMapLabel(8120, 2600, "🇭🇰 HONG KONG ISLAND · CENTRAL", "#fde047");
    drawMapLabel(8060, -1420, "🇭🇰 NEW TERRITORIES · SHA TIN", "#bbf7d0");
    if (world.tireGarageZones) {
      world.tireGarageZones.forEach((tg) => {
        const p = worldToFullMap(tg.x, tg.z);
        fullMapCtx.fillStyle = "#f59e0b";
        fullMapCtx.strokeStyle = "#020617";
        fullMapCtx.lineWidth = 2;
        fullMapCtx.fillRect(p.cx - 4.5, p.cy - 4.5, 9, 9);
        fullMapCtx.strokeRect(p.cx - 4.5, p.cy - 4.5, 9, 9);
        if (mapZoom >= 2.4) {
          drawMapLabel(tg.x, tg.z - 85, "🔧 TIRE GARAGE", "#fde047");
        }
      });
    }

    // Update layer badge in map header
    const mapLayerPill = document.getElementById("map-layer-pill");
    if (mapLayerPill) {
      const isElev = car.y > 4.5;
      const isTun = car.y < -3.0;
      mapLayerPill.textContent = isElev ? `ELEVATED +${Math.round(car.y)}m` : isTun ? `TUNNEL ${Math.round(car.y)}m` : "SURFACE";
      mapLayerPill.className = `map-layer-pill${isElev ? " elevated" : isTun ? " tunnel" : ""}`;
    }

    // 6) Active GPS Navigation Route Line + Destination Pin
    if (gpsDest && gpsPath.length > 0) {
      fullMapCtx.save();
      fullMapCtx.lineJoin = "round";
      fullMapCtx.lineCap = "round";
      fullMapCtx.beginPath();
      const startP = worldToFullMap(car.x, car.z);
      fullMapCtx.moveTo(startP.cx, startP.cy);
      for (let i = 0; i < gpsPath.length; i++) {
        const pt = worldToFullMap(gpsPath[i].x, gpsPath[i].z);
        fullMapCtx.lineTo(pt.cx, pt.cy);
      }
      fullMapCtx.strokeStyle = "rgba(2, 6, 23, 0.85)";
      fullMapCtx.lineWidth = 6.2;
      fullMapCtx.stroke();
      fullMapCtx.strokeStyle = "#10b981";
      fullMapCtx.lineWidth = 3.4;
      fullMapCtx.stroke();
      fullMapCtx.restore();

      const dp = worldToFullMap(gpsDest.x, gpsDest.z);
      fullMapCtx.fillStyle = "rgba(16, 185, 129, 0.28)";
      fullMapCtx.beginPath();
      fullMapCtx.arc(dp.cx, dp.cy, 12, 0, Math.PI * 2);
      fullMapCtx.fill();

      fullMapCtx.fillStyle = "#10b981";
      fullMapCtx.strokeStyle = "#ffffff";
      fullMapCtx.lineWidth = 1.8;
      fullMapCtx.beginPath();
      fullMapCtx.arc(dp.cx, dp.cy, 5.5, 0, Math.PI * 2);
      fullMapCtx.fill();
      fullMapCtx.stroke();
    }

    // 7) Player Arrow
    const pp = worldToFullMap(car.x, car.z);
    fullMapCtx.save();
    fullMapCtx.translate(pp.cx, pp.cy);
    fullMapCtx.rotate(-car.heading);
    fullMapCtx.fillStyle = "#38bdf8";
    fullMapCtx.strokeStyle = "#ffffff";
    fullMapCtx.lineWidth = 1.4;
    fullMapCtx.beginPath();
    fullMapCtx.moveTo(0, -8.5);
    fullMapCtx.lineTo(6, 6.5);
    fullMapCtx.lineTo(0, 3);
    fullMapCtx.lineTo(-6, 6.5);
    fullMapCtx.closePath();
    fullMapCtx.fill();
    fullMapCtx.stroke();
    fullMapCtx.restore();
  }

  toggleMap = (forceState = null) => {
    mapOpen = forceState !== null ? forceState : !mapOpen;
    if (mapOpen) {
      if (garageOpen) toggleGarage(false);
      if (typeof speedoOpen !== "undefined" && speedoOpen) toggleSpeedoModal(false);
      if (typeof guiOpen !== "undefined" && guiOpen) toggleGuiModal(false);
      if (typeof pitOpen !== "undefined" && pitOpen) togglePitModal(false);
      if (typeof hudEditMode !== "undefined" && hudEditMode) toggleHudEditMode(false);
    }
    mapModal.classList.toggle("hidden", !mapOpen);
    if (mapOpen) requestAnimationFrame(() => drawFullMap());
  };

  let mapDragState = null;
  fullMapCanvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    syncFullMapResolution();
    mapDragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: 0,
    };
    if (fullMapCanvas.setPointerCapture) {
      try { fullMapCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });
  fullMapCanvas.addEventListener("pointermove", (e) => {
    if (!mapDragState || mapDragState.pointerId !== e.pointerId) return;
    const dx = e.clientX - mapDragState.lastX;
    const dy = e.clientY - mapDragState.lastY;
    mapDragState.lastX = e.clientX;
    mapDragState.lastY = e.clientY;
    mapDragState.moved += Math.hypot(dx, dy);
    if (mapDragState.moved > 6) {
      const { scale } = getFullMapTransform();
      mapCenterX -= dx / scale;
      mapCenterZ -= dy / scale;
      clampMapCenter();
      drawFullMap();
    }
  });
  const endMapPointer = (e) => {
    if (!mapDragState || mapDragState.pointerId !== e.pointerId) return;
    const wasTap = mapDragState.moved <= 8;
    mapDragState = null;
    if (wasTap) {
      const rect = fullMapCanvas.getBoundingClientRect();
      const { wx, wz } = fullMapToWorld(e.clientX - rect.left, e.clientY - rect.top);
      setGPSDestination(wx, wz);
    }
  };
  fullMapCanvas.addEventListener("pointerup", endMapPointer);
  fullMapCanvas.addEventListener("pointercancel", (e) => { if (mapDragState && mapDragState.pointerId === e.pointerId) mapDragState = null; });
  fullMapCanvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.25 : 0.8;
    mapZoom = THREE.MathUtils.clamp(mapZoom * factor, 1.0, 5.5);
    if (mapZoom <= 1.02) {
      mapZoom = 1.0;
      mapCenterX = (MAP_VIEW.minX + MAP_VIEW.maxX) * 0.5;
      mapCenterZ = (MAP_VIEW.minZ + MAP_VIEW.maxZ) * 0.5;
    }
    drawFullMap();
  }, { passive: false });

  bindButton("btn-map-zoom-in", () => {
    mapZoom = THREE.MathUtils.clamp(mapZoom * 1.4, 1.0, 5.5);
    drawFullMap();
  });
  bindButton("btn-map-zoom-out", () => {
    mapZoom = THREE.MathUtils.clamp(mapZoom / 1.4, 1.0, 5.5);
    if (mapZoom <= 1.02) {
      mapZoom = 1.0;
      mapCenterX = (MAP_VIEW.minX + MAP_VIEW.maxX) * 0.5;
      mapCenterZ = (MAP_VIEW.minZ + MAP_VIEW.maxZ) * 0.5;
    }
    drawFullMap();
  });
  bindButton("btn-map-center-me", () => {
    mapZoom = Math.max(mapZoom, 2.4);
    mapCenterX = car.x;
    mapCenterZ = car.z;
    clampMapCenter();
    drawFullMap();
  });
  bindButton("btn-map-fit", () => {
    mapZoom = 1.0;
    mapCenterX = (MAP_VIEW.minX + MAP_VIEW.maxX) * 0.5;
    mapCenterZ = (MAP_VIEW.minZ + MAP_VIEW.maxZ) * 0.5;
    drawFullMap();
  });

  // Category filter for quick-travel chips
  document.querySelectorAll(".map-cat-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      const cat = btn.dataset.cat || "all";
      document.querySelectorAll(".map-cat-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".map-chip").forEach((chip) => {
        const nm = (chip.dataset.name || "").toLowerCase();
        const txt = chip.textContent.toLowerCase();
        const isHK = nm.includes("hong kong") || nm.includes("hk ") || nm.includes("kowloon") || nm.includes("lantau") || nm.includes("tsing ma") || nm.includes("victoria peak") || nm.includes("sha tin") || nm.includes("hkg");
        let chipCat = "city";
        if (nm.includes("garage") || nm.includes("wash") || nm.includes("toll")) chipCat = "service";
        else if (nm.includes("circuit") || nm.includes("stage") || nm.includes("touge") || nm.includes("runway") || nm.includes("rally") || nm.includes("stadium") || nm.includes("boardwalk") || nm.includes("launchpad") || nm.includes("autobahn")) chipCat = "track";
        else if (nm.includes("skyway") || nm.includes("overpass") || nm.includes("underway") || nm.includes("tunnel") || nm.includes("roundabout") || txt.includes("skyway") || txt.includes("tunnel")) chipCat = "layer";
        else if (isHK) chipCat = "hk";
        const visible = cat === "all" || (cat === "hk" ? isHK : chipCat === cat);
        chip.classList.toggle("cat-hidden", !visible);
      });
      // Smoothly frame the selected region on the GPS map canvas
      if (cat === "hk") {
        mapCenterX = 7200;
        mapCenterZ = 820;
        mapZoom = 1.78;
        clampMapCenter();
        drawFullMap();
      } else if (cat === "all") {
        mapZoom = 1.0;
        mapCenterX = (MAP_VIEW.minX + MAP_VIEW.maxX) * 0.5;
        mapCenterZ = (MAP_VIEW.minZ + MAP_VIEW.maxZ) * 0.5;
        drawFullMap();
      }
    });
  });

  document.querySelectorAll(".map-chip").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      e.currentTarget.blur();
      const wx = parseFloat(chip.dataset.x);
      const wz = parseFloat(chip.dataset.z);
      setGPSDestination(wx, wz, chip.dataset.name);
    });
  });

  document.getElementById("map-backdrop").addEventListener("click", () => toggleMap(false));
  document.getElementById("btn-map-close").addEventListener("click", () => toggleMap(false));
  document.getElementById("btn-map-drive").addEventListener("click", () => toggleMap(false));
  document.getElementById("btn-map-clear").addEventListener("click", () => clearGPSDestination());
  document.getElementById("btn-gps-clear").addEventListener("click", () => clearGPSDestination());
  document.getElementById("minimap-panel").addEventListener("click", () => { if (!hudEditMode) toggleMap(true); });
  function samplePinSurface(px, pz, heading = 0) {
    const isSubseaPin =
      px >= 1515 && px <= 1545 &&
      pz >= -830 && pz <= -298;
    const isUnderwayPin =
      px >= 155 && px <= 175 &&
      pz >= -168 && pz <= 214 &&
      Math.abs(pz) > 14 &&
      Math.abs(pz - 60) > 14 &&
      Math.abs(pz - 120) > 12;

    if (isSubseaPin || isUnderwayPin) {
      let surf = world.sampleSurface(px, pz, isSubseaPin ? -3.0 : -2.0, heading);
      if (!surf.onRoad) {
        const rampSurf = world.sampleSurface(px, pz, 1.5, heading);
        if (rampSurf.onRoad) surf = rampSurf;
      }
      return surf;
    }
    return world.sampleSurface(px, pz, 60, heading);
  }

  if (btnMapWarp) {
    btnMapWarp.addEventListener("click", () => {
      if (!gpsDest) return;
      const matchedWp = WARP_POINTS.find((w) => Math.hypot(w.x - gpsDest.x, w.z - gpsDest.z) < 45);
      const matchedTg = world.tireGarageZones ? world.tireGarageZones.find((tg) => Math.hypot(tg.x - gpsDest.x, tg.z - gpsDest.z) < 40) : null;
      const warpHeading = matchedTg ? (matchedTg.z < gpsDest.z ? 0 : Math.PI) : matchedWp ? matchedWp.heading : car.heading;
      const surf = samplePinSurface(gpsDest.x, gpsDest.z, warpHeading);
      const spawnY = surf.onRoad ? surf.height + 0.2 : Math.max(0.2, surf.height + 0.2);
      teleportCar(gpsDest.x, spawnY, gpsDest.z, warpHeading, `ARRIVED: ${gpsDest.name}`);
      clearGPSDestination(true);
      toggleMap(false);
    });
  }

  function updateGPS(dt, elapsed) {
    if (!gpsDest) return;

    const distToDest = Math.hypot(gpsDest.x - car.x, gpsDest.z - car.z);
    const destYDiff = activeSpec.isAircraft ? 0 : Math.abs((gpsDest.y ?? car.y) - car.y);
    if (distToDest < 18.0 && destYDiff < 6.5) {
      audio.playChime(987, 1318);
      showBanner(`ARRIVED: ${gpsDest.name}`);
      clearGPSDestination(true);
      return;
    }

    while (
      gpsPath.length > 1 &&
      Math.hypot(gpsPath[0].x - car.x, gpsPath[0].z - car.z) < 24.0 &&
      (activeSpec.isAircraft || Math.abs((gpsPath[0].y ?? car.y) - car.y) < 6.5)
    ) {
      gpsPath.shift();
    }

    gpsRerouteTimer -= dt;
    if (gpsRerouteTimer <= 0) {
      gpsRerouteTimer = 1.6;
      gpsPath = world.computeGPSRoute(car.x, car.z, gpsDest.x, gpsDest.z, car.y, gpsDest.y);
    }

    let totalRouteDist = 0;
    let prevX = car.x;
    let prevZ = car.z;
    for (let i = 0; i < gpsPath.length; i++) {
      totalRouteDist += Math.hypot(gpsPath[i].x - prevX, gpsPath[i].z - prevZ);
      prevX = gpsPath[i].x;
      prevZ = gpsPath[i].z;
    }

    const nextWp = gpsPath[0] || gpsDest;
    const distToTurn = Math.hypot(nextWp.x - car.x, nextWp.z - car.z);
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    const rx = Math.cos(car.heading);
    const rz = -Math.sin(car.heading);

    const toWpX = (nextWp.x - car.x) / Math.max(0.01, distToTurn);
    const toWpZ = (nextWp.z - car.z) / Math.max(0.01, distToTurn);
    const dotFwd = fx * toWpX + fz * toWpZ;
    const dotRight = rx * toWpX + rz * toWpZ;

    let turnDotRight = dotRight;
    let turnDotFwd = dotFwd;
    if (gpsPath.length >= 2 && distToTurn < 55) {
      const segDx = gpsPath[1].x - nextWp.x;
      const segDz = gpsPath[1].z - nextWp.z;
      const segL = Math.hypot(segDx, segDz) || 1;
      turnDotFwd = fx * (segDx / segL) + fz * (segDz / segL);
      turnDotRight = rx * (segDx / segL) + rz * (segDz / segL);
    }

    let arrowChar = "↑";
    let instrText = "CONTINUE STRAIGHT";
    if (distToDest < 55) {
      arrowChar = "🏁";
      instrText = "DESTINATION AHEAD";
    } else if (turnDotFwd < -0.35) {
      arrowChar = "↩";
      instrText = "MAKE A U-TURN";
    } else if (turnDotRight > 0.42) {
      arrowChar = "↱";
      instrText = distToTurn < 45 ? "TURN RIGHT NOW" : `TURN RIGHT IN ${Math.round(distToTurn)}M`;
    } else if (turnDotRight < -0.42) {
      arrowChar = "↰";
      instrText = distToTurn < 45 ? "TURN LEFT NOW" : `TURN LEFT IN ${Math.round(distToTurn)}M`;
    } else if (turnDotRight > 0.16) {
      arrowChar = "↗";
      instrText = "KEEP RIGHT";
    } else if (turnDotRight < -0.16) {
      arrowChar = "↖";
      instrText = "KEEP LEFT";
    }

    if (gpsArrowEl) gpsArrowEl.textContent = arrowChar;
    if (gpsInstrEl) gpsInstrEl.textContent = instrText;
    if (gpsDistEl) {
      gpsDistEl.textContent = totalRouteDist >= 1000 ? `${(totalRouteDist / 1000).toFixed(2)} km` : `${Math.round(totalRouteDist)} m`;
    }

    const spacing = 14.0;
    const flowOffset = (elapsed * 18.0) % spacing;
    let chevIdx = 0;
    let segStartX = car.x;
    let segStartZ = car.z;
    let segStartY = car.y;
    let segAccum = 0;

    for (let i = 0; i < gpsPath.length && chevIdx < MAX_GPS_CHEVRONS; i++) {
      const endX = gpsPath[i].x;
      const endZ = gpsPath[i].z;
      const endY = typeof gpsPath[i].y === "number" ? gpsPath[i].y : segStartY;
      const segLen = Math.hypot(endX - segStartX, endZ - segStartZ);
      if (segLen > 1.0) {
        const yaw = Math.atan2(-(endX - segStartX), -(endZ - segStartZ));
        let d = (((flowOffset - (segAccum % spacing)) % spacing) + spacing) % spacing;
        if (i === 0 && d < 6.0) d += spacing;
        while (d < segLen && chevIdx < MAX_GPS_CHEVRONS) {
          const t = d / segLen;
          const cx = segStartX + (endX - segStartX) * t;
          const cz = segStartZ + (endZ - segStartZ) * t;
          const interpY = segStartY + (endY - segStartY) * t;
          const surf = world.sampleSurface(cx, cz, interpY + 1.6, yaw);
          const m = gpsChevrons[chevIdx++];
          m.visible = true;
          m.position.set(cx, surf.height + 0.34, cz);
          m.rotation.set(surf.slopePitch, yaw, 0, "YXZ");
          d += spacing;
        }
        segAccum += segLen;
      }
      segStartX = endX;
      segStartZ = endZ;
      segStartY = endY;
    }

    for (let i = chevIdx; i < MAX_GPS_CHEVRONS; i++) {
      gpsChevrons[i].visible = false;
    }

    const destSurf = samplePinSurface(gpsDest.x, gpsDest.z, 0);
    destBeaconGroup.visible = true;
    destBeaconGroup.position.set(gpsDest.x, destSurf.onRoad ? destSurf.height : Math.max(0, destSurf.height), gpsDest.z);
    const pulse = 0.88 + 0.24 * Math.sin(elapsed * 5.0);
    destRing.scale.set(pulse, pulse, 1);
  }

  // =========================================================================
  // 7. GRADE 1 GRAND PRIX CIRCUIT LIVE LAP & 3-SECTOR TIMING ENGINE
  // =========================================================================
  const circuitHud = document.getElementById("circuit-hud");
  const lapNumEl = document.getElementById("lap-num");
  const lapCurrentEl = document.getElementById("lap-current");
  const lapBestEl = document.getElementById("lap-best");
  const lapLastEl = document.getElementById("lap-last");
  const secEls = [
    document.getElementById("sec-1"),
    document.getElementById("sec-2"),
    document.getElementById("sec-3"),
  ];

  const circuitState = {
    active: false,
    lapNumber: 0,
    lapTime: 0,
    sectorStartTime: 0,
    sectorIdx: 0,
    prevRelDist: null,
    lastLap: null,
    bestLapsByCar: {},
    bestSectorsByCar: {},
  };

  function formatLapTime(sec) {
    if (sec === null || sec === undefined || !isFinite(sec)) return "--:--.--";
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const whole = Math.floor(rem);
    const hundredths = Math.floor((rem - whole) * 100);
    return `${mins}:${String(whole).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
  }

  function formatSecTime(sec) {
    return `${sec.toFixed(1)}s`;
  }

  function resetSectorPills() {
    secEls.forEach((el, idx) => {
      if (!el) return;
      el.textContent = `S${idx + 1} --.-`;
      el.className = "sec-pill";
    });
  }

  onCarSwapped = (carId) => {
    const best = circuitState.bestLapsByCar[carId] || null;
    if (lapBestEl) lapBestEl.textContent = formatLapTime(best);
    circuitState.lastLap = null;
    if (lapLastEl) lapLastEl.textContent = formatLapTime(null);
    circuitState.lapNumber = 0;
    circuitState.lapTime = 0;
    circuitState.sectorStartTime = 0;
    circuitState.sectorIdx = 0;
    circuitState.prevRelDist = null;
    if (lapNumEl) lapNumEl.textContent = "OUT LAP";
    resetSectorPills();
    if (profileStore.autoSwitchAirSpeedo && typeof setSpeedoStyle === "function") {
      const targetSp = VEHICLE_SPECS[carId];
      if (targetSp && targetSp.isAircraft) {
        const airChoice = VALID_SPEEDO_IDS.includes(profileStore.airSpeedoStyle) ? profileStore.airSpeedoStyle : "airpro";
        if (activeSpeedoStyle !== airChoice) setSpeedoStyle(airChoice, false);
      } else if (targetSp && !targetSp.isAircraft) {
        const carChoice = VALID_SPEEDO_IDS.includes(profileStore.carSpeedoStyle) ? profileStore.carSpeedoStyle : "modern";
        if (activeSpeedoStyle !== carChoice) setSpeedoStyle(carChoice, false);
      }
    }
  };

  function updateCircuitTiming(dt) {
    const cd = world.circuitData;
    if (!cd) return;

    const prog = cd.getTrackProgress(car.x, car.z);
    if (!prog.onTrack) {
      if (circuitState.active) {
        circuitState.active = false;
        circuitState.prevRelDist = null;
        if (circuitHud) circuitHud.classList.add("hidden");
      }
      return;
    }

    if (!circuitState.active) {
      circuitState.active = true;
      circuitState.lapNumber = 0;
      circuitState.lapTime = 0;
      circuitState.sectorStartTime = 0;
      circuitState.sectorIdx = 0;
      circuitState.prevRelDist = null;
      if (circuitHud) circuitHud.classList.remove("hidden");
      if (lapNumEl) lapNumEl.textContent = "OUT LAP";
      if (lapBestEl) lapBestEl.textContent = formatLapTime(circuitState.bestLapsByCar[activeCarId]);
      if (lapLastEl) lapLastEl.textContent = formatLapTime(circuitState.lastLap);
      resetSectorPills();
      showBanner("APEXIA GRAND PRIX CIRCUIT · GRADE 1");
    }

    const totalLen = cd.totalLength;
    const relDist = (prog.dist - cd.startDist + totalLen) % totalLen;
    const relS1 = (cd.s1Dist - cd.startDist + totalLen) % totalLen;
    const relS2 = (cd.s2Dist - cd.startDist + totalLen) % totalLen;

    if (circuitState.lapNumber > 0) {
      circuitState.lapTime += dt;
    }

    if (circuitState.prevRelDist !== null) {
      const prev = circuitState.prevRelDist;

      if (prev > totalLen * 0.8 && relDist < totalLen * 0.2) {
        if (circuitState.lapNumber >= 1 && circuitState.sectorIdx === 2 && circuitState.lapTime > 12.0) {
          const s3Time = circuitState.lapTime - circuitState.sectorStartTime;
          const bestSecs = circuitState.bestSectorsByCar[activeCarId] || [Infinity, Infinity, Infinity];
          const isBestS3 = s3Time < bestSecs[2];
          if (isBestS3) bestSecs[2] = s3Time;
          circuitState.bestSectorsByCar[activeCarId] = bestSecs;
          if (secEls[2]) {
            secEls[2].textContent = `S3 ${formatSecTime(s3Time)}`;
            secEls[2].className = `sec-pill ${isBestS3 ? "sec-purple" : "sec-green"}`;
          }

          const completed = circuitState.lapTime;
          circuitState.lastLap = completed;
          if (lapLastEl) lapLastEl.textContent = formatLapTime(completed);

          const cpLap = getCarProfile(activeCarId);
          cpLap.bestSectors = [...bestSecs];
          const prevBest = circuitState.bestLapsByCar[activeCarId];
          if (!prevBest || completed < prevBest) {
            circuitState.bestLapsByCar[activeCarId] = completed;
            cpLap.bestLapSec = completed;
            if (lapBestEl) lapBestEl.textContent = formatLapTime(completed);
            audio.playChime(987, 1480);
            showBanner(`NEW BEST LAP: ${formatLapTime(completed)}!`);
          } else {
            audio.playChime(784, 1046);
            showBanner(`LAP ${circuitState.lapNumber}: ${formatLapTime(completed)}`);
          }
          circuitState.lapNumber += 1;
          saveProfile();
        } else if (circuitState.lapNumber === 0) {
          audio.playChime(660, 990);
          showBanner("LAP 1 STARTED — GO!");
          circuitState.lapNumber = 1;
        } else {
          showBanner("LAP INVALID — RESTARTED");
        }

        circuitState.lapTime = 0;
        circuitState.sectorStartTime = 0;
        circuitState.sectorIdx = 0;
        if (lapNumEl) lapNumEl.textContent = `LAP ${circuitState.lapNumber}`;
        if (window._sectorResetTimer) clearTimeout(window._sectorResetTimer);
        window._sectorResetTimer = setTimeout(() => {
          window._sectorResetTimer = null;
          const _tPaused = garageOpen || mapOpen || speedoOpen || guiOpen || hudEditMode || pitOpen;
          if (circuitState.lapTime < 2.2 && !_tPaused) resetSectorPills();
        }, 1800);
      }

      if (circuitState.lapNumber >= 1 && circuitState.sectorIdx === 0 && prev < relS1 && relDist >= relS1) {
        const s1Time = circuitState.lapTime - circuitState.sectorStartTime;
        circuitState.sectorStartTime = circuitState.lapTime;
        circuitState.sectorIdx = 1;

        const bestSecs = circuitState.bestSectorsByCar[activeCarId] || [Infinity, Infinity, Infinity];
        const isBest = s1Time < bestSecs[0];
        if (isBest) {
          bestSecs[0] = s1Time;
          getCarProfile(activeCarId).bestSectors = [...bestSecs];
          profileDirty = true;
        }
        circuitState.bestSectorsByCar[activeCarId] = bestSecs;

        if (secEls[0]) {
          secEls[0].textContent = `S1 ${formatSecTime(s1Time)}`;
          secEls[0].className = `sec-pill ${isBest ? "sec-purple" : "sec-green"}`;
        }
      }

      if (circuitState.lapNumber >= 1 && circuitState.sectorIdx === 1 && prev < relS2 && relDist >= relS2) {
        const s2Time = circuitState.lapTime - circuitState.sectorStartTime;
        circuitState.sectorStartTime = circuitState.lapTime;
        circuitState.sectorIdx = 2;

        const bestSecs = circuitState.bestSectorsByCar[activeCarId] || [Infinity, Infinity, Infinity];
        const isBest = s2Time < bestSecs[1];
        if (isBest) {
          bestSecs[1] = s2Time;
          getCarProfile(activeCarId).bestSectors = [...bestSecs];
          profileDirty = true;
        }
        circuitState.bestSectorsByCar[activeCarId] = bestSecs;

        if (secEls[1]) {
          secEls[1].textContent = `S2 ${formatSecTime(s2Time)}`;
          secEls[1].className = `sec-pill ${isBest ? "sec-purple" : "sec-green"}`;
        }
      }
    }

    circuitState.prevRelDist = relDist;
    if (lapCurrentEl) {
      lapCurrentEl.textContent = circuitState.lapNumber === 0 ? "0:00.00" : formatLapTime(circuitState.lapTime);
    }
  }

  // =========================================================================
  // 8. TRAUMA-SHAKE TUNNEL-SAFE CAMERA & LIVE 512px RT REFLECTION PASSES
  // =========================================================================
  function clampTunnelCam(desiredPos) {
    if (world.isPointInTunnel(desiredPos.x, desiredPos.z, car.y)) {
      if (Math.abs(desiredPos.x) < 25) {
        desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, -9.8, 9.8);
        desiredPos.y = Math.min(desiredPos.y, 8.8);
      } else {
        desiredPos.y = Math.min(desiredPos.y, Math.min(-1.55, car.y + 3.4));
      }
    } else if (car.y < -1.2) {
      const underMetroDeck =
        Math.abs(desiredPos.x - 165) < 16 &&
        (Math.abs(desiredPos.z) < 24 || Math.abs(desiredPos.z - 120) < 22);
      if (underMetroDeck) {
        desiredPos.y = Math.min(desiredPos.y, Math.min(-1.5, car.y + 3.0));
      } else {
        desiredPos.y = Math.min(desiredPos.y, car.y + 3.4);
      }
    }
  }

  const _camDesiredPos = new THREE.Vector3();
  const _camDesiredLook = new THREE.Vector3();
  const _cockpitLocalPos = new THREE.Vector3();
  const _cockpitLocalLook = new THREE.Vector3();

  let freeLookYaw = 0;
  let freeLookPitch = 0;
  let freeLookIdleTimer = 0;
  let isMouseLooking = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let wasLookingBack = false;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || garageOpen || mapOpen || speedoOpen || guiOpen || pitOpen || hudEditMode) return;
    isMouseLooking = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    freeLookIdleTimer = 0;
    container.classList.add("freelook-drag");
  });

  window.addEventListener("pointermove", (e) => {
    if (!isMouseLooking) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    freeLookYaw = THREE.MathUtils.clamp(freeLookYaw - dx * 0.0055, -2.35, 2.35);
    freeLookPitch = THREE.MathUtils.clamp(freeLookPitch + dy * 0.004, -0.35, 0.55);
    freeLookIdleTimer = 0;
  });

  const endMouseLook = () => {
    if (!isMouseLooking) return;
    isMouseLooking = false;
    container.classList.remove("freelook-drag");
  };
  window.addEventListener("pointerup", endMouseLook);
  window.addEventListener("pointercancel", endMouseLook);
  window.addEventListener("blur", endMouseLook);

  function updateCamera(dt, speed, usingNitro, elapsed) {
    const mode = CAMERA_MODES[cameraModeIdx];
    const inCockpit = !garageOpen && mode === "COCKPIT";

    if (cockpitGroup) cockpitGroup.visible = inCockpit;
    for (let i = 0; i < cockpitHideMeshes.length; i++) {
      cockpitHideMeshes[i].visible = !inCockpit;
    }

    const desiredNear = inCockpit ? 0.10 : 0.45;
    if (camera.near !== desiredNear) {
      camera.near = desiredNear;
      camera.updateProjectionMatrix();
    }

    if (garageOpen) {
      const orbitR = activeSpec.isAircraft ? 14.8 : activeSpec.isSixWheel ? 10.6 : 7.8;
      const orbitH = activeSpec.isAircraft ? 4.8 : activeSpec.isSixWheel ? 3.8 : 2.6;
      const ang = car.heading + elapsed * 0.45;
      _camDesiredPos.set(car.x + Math.sin(ang) * orbitR, car.y + orbitH, car.z + Math.cos(ang) * orbitR);
      clampTunnelCam(_camDesiredPos);
      _camDesiredLook.set(car.x, car.y + (activeSpec.isSixWheel ? 1.6 : 1.0), car.z);
      camPosCurrent.lerp(_camDesiredPos, 1 - Math.exp(-5 * dt));
      clampTunnelCam(camPosCurrent);
      camLookCurrent.lerp(_camDesiredLook, 1 - Math.exp(-6 * dt));
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
      return;
    }

    const ext = controls ? controls.getInput() : { lookX: 0, lookY: 0, lookBack: false };
    if (Math.abs(ext.lookX) > 0.02 || Math.abs(ext.lookY) > 0.02) {
      freeLookYaw = THREE.MathUtils.clamp(freeLookYaw - ext.lookX * 2.5 * dt, -2.35, 2.35);
      freeLookPitch = THREE.MathUtils.clamp(freeLookPitch - ext.lookY * 1.45 * dt, -0.35, 0.55);
      freeLookIdleTimer = 0;
    } else if (!isMouseLooking) {
      freeLookIdleTimer += dt;
      const recenterDelay = Math.abs(speed) > 1.5 ? 1.8 : 3.5;
      if (freeLookIdleTimer > recenterDelay) {
        const k = 1 - Math.exp(-5.5 * dt);
        freeLookYaw = THREE.MathUtils.lerp(freeLookYaw, 0, k);
        freeLookPitch = THREE.MathUtils.lerp(freeLookPitch, 0, k);
      }
    }

    const lookBackActive = !mapOpen && !garageOpen && !speedoOpen && !guiOpen && !pitOpen && !hudEditMode && (Boolean(keys.KeyK) || Boolean(ext.lookBack));
    const lookBackToggled = lookBackActive !== wasLookingBack;
    wasLookingBack = lookBackActive;

    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);

    const targetFov =
      mode === "COCKPIT"
        ? 68 + Math.min(14, Math.abs(speed) * 0.08) + (usingNitro ? 4.0 : 0)
        : mode === "HOOD"
        ? 74 + Math.min(8, Math.abs(speed) * 0.035)
        : activeSpec.id === "fighterjet"
        ? 62 + Math.min(19, Math.abs(speed) * 0.068) + (usingNitro ? 5.0 : 0)
        : 60 + Math.min(19, Math.abs(speed) * 0.135) + (usingNitro ? 4.5 : 0) + (car.aeroMode === "DRS" ? 1.8 : 0);
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 6 * dt);
    camera.updateProjectionMatrix();

    const viewYaw = freeLookYaw + (lookBackActive ? Math.PI : 0);
    const cosV = Math.cos(viewYaw);
    const sinV = Math.sin(viewYaw);

    if (mode === "CHASE") {
      const velSpeed = Math.hypot(car.vx, car.vz);
      let camDirX = fx;
      let camDirZ = fz;
      if (velSpeed > 10 && speed > 5 && car.drifting && !lookBackActive && Math.abs(freeLookYaw) < 0.08) {
        const vxN = car.vx / velSpeed;
        const vzN = car.vz / velSpeed;
        camDirX = THREE.MathUtils.lerp(fx, vxN, 0.28);
        camDirZ = THREE.MathUtils.lerp(fz, vzN, 0.28);
        const len = Math.hypot(camDirX, camDirZ) || 1;
        camDirX /= len;
        camDirZ /= len;
      }

      const orbitDirX = camDirX * cosV + camDirZ * sinV;
      const orbitDirZ = -camDirX * sinV + camDirZ * cosV;

      const baseDist =
        activeSpec.id === "fighterjet"
          ? 16.2
          : activeSpec.id === "bushplane"
          ? 14.0
          : activeSpec.isSixWheel
          ? 12.6
          : activeSpec.id === "monster"
          ? 11.4
          : activeSpec.id === "pickup" || activeSpec.id === "cybertruck"
          ? 9.8
          : activeSpec.id === "jetcar"
          ? 10.6
          : activeSpec.id === "formula" || activeSpec.id === "lmp" || activeSpec.id === "hyper" || activeSpec.id === "chiron" || activeSpec.id === "jesko" || activeSpec.id === "evhyper" || activeSpec.id === "vision"
          ? 8.7
          : 9.1;
      const dist = (car.inTunnel ? baseDist * 0.86 : baseDist) + Math.min(activeSpec.isAircraft ? 3.5 : 2.0, Math.abs(speed) * 0.024);
      const baseHeight = car.inTunnel
        ? activeSpec.isSixWheel || activeSpec.id === "monster" ? 4.2 : 3.0
        : activeSpec.id === "fighterjet"
        ? 5.4
        : activeSpec.id === "bushplane"
        ? 4.9
        : activeSpec.isSixWheel
        ? 5.1
        : activeSpec.id === "monster"
        ? 5.0
        : activeSpec.id === "suv" || activeSpec.id === "pickup" || activeSpec.id === "cybertruck"
        ? 4.2
        : activeSpec.id === "formula" || activeSpec.id === "lmp" || activeSpec.id === "hyper"
        ? 3.05
        : 3.65;
      const heightOff = Math.max(1.25, baseHeight + freeLookPitch * 5.2);

      _camDesiredPos.set(car.x - orbitDirX * dist, car.y + heightOff, car.z - orbitDirZ * dist);
      const airLookPitchOff = activeSpec.isAircraft && !car.grounded ? Math.sin(car.pitch) * 6.5 : Math.sin(car.slopePitch) * 3.2;
      _camDesiredLook.set(
        car.x + orbitDirX * (activeSpec.isAircraft ? 9.5 : 7.2),
        car.y + (activeSpec.isAircraft ? 2.2 : activeSpec.isSixWheel ? 2.1 : 1.35) + (lookBackActive ? 0 : airLookPitchOff),
        car.z + orbitDirZ * (activeSpec.isAircraft ? 9.5 : 7.2)
      );

      clampTunnelCam(_camDesiredPos);

      if (lookBackToggled) {
        camPosCurrent.copy(_camDesiredPos);
        camLookCurrent.copy(_camDesiredLook);
      } else {
        camPosCurrent.lerp(_camDesiredPos, 1 - Math.exp(-8.5 * dt));
        clampTunnelCam(camPosCurrent);
        camLookCurrent.lerp(_camDesiredLook, 1 - Math.exp(-11.5 * dt));
      }
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
    } else if (mode === "COCKPIT") {
      carGroup.updateMatrixWorld(true);
      _cockpitLocalPos.set(cockpitEye.x, cockpitEye.y, cockpitEye.z);
      camPosCurrent.copy(_cockpitLocalPos).applyMatrix4(carBodyGroup.matrixWorld);

      const lx = -Math.sin(viewYaw);
      const lz = -Math.cos(viewYaw);
      const ly = Math.sin(THREE.MathUtils.clamp(-freeLookPitch, -0.35, 0.35)) - 0.04;
      _cockpitLocalLook.set(cockpitEye.x + lx * 26, cockpitEye.y + ly * 26, cockpitEye.z + lz * 26);
      camLookCurrent.copy(_cockpitLocalLook).applyMatrix4(carBodyGroup.matrixWorld);

      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
    } else if (mode === "HOOD") {
      const lookDirX = fx * cosV + fz * sinV;
      const lookDirZ = -fx * sinV + fz * cosV;
      camPosCurrent.set(car.x + fx * 0.5, car.y + activeSpec.hoodEyeY + car.suspOffset, car.z + fz * 0.5);
      camLookCurrent.set(
        car.x + lookDirX * 28,
        car.y + activeSpec.hoodEyeY - 0.3 + (lookBackActive ? 0 : (car.slopePitch + car.pitch + car.hitPitch) * 14) - freeLookPitch * 18,
        car.z + lookDirZ * 28
      );
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
    } else {
      const orbitDirX = fx * cosV + fz * sinV;
      const orbitDirZ = -fx * sinV + fz * cosV;
      const orbitH = Math.max(5.5, (car.inTunnel ? 6.5 : activeSpec.isSixWheel ? 29 : 26) + freeLookPitch * 14);
      const orbitD = car.inTunnel ? 11 : activeSpec.isSixWheel ? 25 : 21;
      _camDesiredPos.set(car.x - orbitDirX * orbitD, car.y + orbitH, car.z - orbitDirZ * orbitD);
      clampTunnelCam(_camDesiredPos);
      camPosCurrent.lerp(_camDesiredPos, 1 - Math.exp(-5 * dt));
      clampTunnelCam(camPosCurrent);
      camLookCurrent.set(car.x, car.y + 1.1, car.z);
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
    }

    const shake = cameraTrauma * cameraTrauma;
    const speedVib = Math.abs(speed) > 62 ? ((Math.abs(speed) - 62) / 50) * 0.035 : 0;
    const totalAmp = shake * 0.55 + scrapeIntensity * 0.08 + speedVib;
    if (totalAmp > 0.002) {
      camera.position.x += Math.sin(elapsed * 47.0) * totalAmp;
      camera.position.y += Math.cos(elapsed * 53.0) * totalAmp * 0.72;
      camera.position.z += Math.sin(elapsed * 41.0 + 1.4) * totalAmp * 0.55;
      camera.rotation.z += Math.sin(elapsed * 39.0) * shake * 0.045;
    }
  }

  let frameCounter = 0;
  function renderRTPasses() {
    const rt = RT_PRESETS[rtLevelIdx];
    if (!rt.enabled) return;

    const prevRainVis = world.rainLines.visible;
    const prevSplashVis = world.rainSplashGroup.visible;
    const prevGpsVis = gpsChevronGroup.visible;
    const prevSparkVis = sparkGroup.visible;
    const prevPedVis = world.pedGroup ? world.pedGroup.visible : false;
    const prevTlVis = world.trafficLightsGroup ? world.trafficLightsGroup.visible : false;
    const prevPropsVis = world.streetPropsGroup ? world.streetPropsGroup.visible : false;
    const prevTrafficVis = world.trafficGroup ? world.trafficGroup.visible : false;
    const prevArchVis = world.archDetailGroup ? world.archDetailGroup.visible : false;
    const prevCloudSteps = world.skyUniforms.uCloudSteps.value;
    const prevShadowEnabled = renderer.shadowMap.enabled;
    const fpsMode = FPS_MODES[fpsModeIdx];
    const isTouch = Boolean(controls && controls.isTouchDevice);

    world.skyUniforms.uCloudSteps.value = 3.0;
    renderer.shadowMap.enabled = false;
    if (world.grassBladesMesh) world.grassBladesMesh.visible = false;
    if (world.pedGroup) world.pedGroup.visible = false;
    if (world.trafficLightsGroup) world.trafficLightsGroup.visible = false;
    if (world.streetPropsGroup) world.streetPropsGroup.visible = false;
    if (world.archDetailGroup) world.archDetailGroup.visible = false;

    let planarStep = rt.planarStep;
    if (planarStep > 0) {
      if (fpsMode === "MAX" || adaptivePerfTier >= 2) planarStep = Math.max(isTouch ? 4 : 3, planarStep + 1);
      else if (isTouch) planarStep = Math.max(3, planarStep + 1);
      else if (adaptivePerfTier >= 1) planarStep = Math.max(2, planarStep);
    }
    const runPlanar = planarStep > 0 && frameCounter % planarStep === 0 && !car.inTunnel && car.y > -1.2;

    if (runPlanar) {
      mirrorCamera.fov = camera.fov;
      mirrorCamera.aspect = camera.aspect;
      mirrorCamera.near = 0.85;
      mirrorCamera.far = 2600;
      mirrorCamera.updateProjectionMatrix();

      mirrorCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
      mirrorCamera.up.set(0, 1, 0);
      mirrorCamera.lookAt(camLookCurrent.x, -camLookCurrent.y, camLookCurrent.z);

      world.groundGroup.visible = false;
      world.waterGroup.visible = false;
      world.bridgeUndersideGroup.visible = false;
      world.roadGroup.visible = false;
      world.roadShadowGroup.visible = false;
      skidGroup.visible = false;
      gpsChevronGroup.visible = false;
      world.rainLines.visible = false;
      world.rainSplashGroup.visible = false;
      if (world.trafficGroup && (rtLevelIdx <= 2 || fpsMode === "MAX" || adaptivePerfTier >= 1)) {
        world.trafficGroup.visible = false;
      }

      renderer.setRenderTarget(reflTarget);
      renderer.clear();
      renderer.render(scene, mirrorCamera);
      renderer.setRenderTarget(null);

      world.groundGroup.visible = true;
      world.waterGroup.visible = true;
      world.bridgeUndersideGroup.visible = true;
      world.roadGroup.visible = true;
      world.roadShadowGroup.visible = rt.shadows;
      skidGroup.visible = true;
      gpsChevronGroup.visible = prevGpsVis;
      world.rainLines.visible = prevRainVis;
      world.rainSplashGroup.visible = prevSplashVis;
      if (world.trafficGroup) world.trafficGroup.visible = prevTrafficVis;
    }

    const cubeInterval = Math.max(
      isTouch ? 24 : rt.cubeInterval,
      fpsMode === "MAX" || adaptivePerfTier >= 2 ? (isTouch ? 40 : 24) : adaptivePerfTier === 1 ? (isTouch ? 30 : 16) : rt.cubeInterval
    );
    const movedDistSq = (car.x - lastCubeX) * (car.x - lastCubeX) + (car.z - lastCubeZ) * (car.z - lastCubeZ);
    const framesSinceCube = frameCounter - lastCubeFrame;
    const needInstantCube = !cubeBootstrapped || forceFullCubeRefresh || timeIndex !== lastCubeTimeIdx;

    const disableCubeEnv = () => {
      _savedEnvMats.length = 0;
      _savedEnvVals.length = 0;
      if (world.buildingMaterials) {
        for (let i = 0; i < world.buildingMaterials.length; i++) {
          const m = world.buildingMaterials[i];
          if (m.envMapIntensity > 0) {
            _savedEnvMats.push(m);
            _savedEnvVals.push(m.envMapIntensity);
            m.envMapIntensity = 0;
          }
        }
      }
      if (world.sidewalkMat && world.sidewalkMat.envMapIntensity > 0) {
        _savedEnvMats.push(world.sidewalkMat);
        _savedEnvVals.push(world.sidewalkMat.envMapIntensity);
        world.sidewalkMat.envMapIntensity = 0;
      }
      if (world.envReflectiveMats) {
        for (let i = 0; i < world.envReflectiveMats.length; i++) {
          const m = world.envReflectiveMats[i];
          if (m.envMapIntensity > 0) {
            _savedEnvMats.push(m);
            _savedEnvVals.push(m.envMapIntensity);
            m.envMapIntensity = 0;
          }
        }
      }
    };

    const restoreCubeEnv = () => {
      for (let i = 0; i < _savedEnvMats.length; i++) {
        _savedEnvMats[i].envMapIntensity = _savedEnvVals[i];
      }
      _savedEnvMats.length = 0;
      _savedEnvVals.length = 0;
    };

    if (needInstantCube) {
      lastCubeX = car.x;
      lastCubeZ = car.z;
      lastCubeFrame = frameCounter;
      lastCubeTimeIdx = timeIndex;
      cubeBootstrapped = true;
      forceFullCubeRefresh = false;
      cubePassActive = false;
      cubeFaceCursor = 0;

      carGroup.visible = false;
      if (world.trafficGroup) world.trafficGroup.visible = false;
      world.roadShadowGroup.visible = false;
      skidGroup.visible = false;
      sparkGroup.visible = false;
      gpsChevronGroup.visible = false;
      world.rainLines.visible = false;
      world.rainSplashGroup.visible = false;

      disableCubeEnv();
      const writeIdx = 1 - cubeReadIdx;
      const writeRig = cubeRigs[writeIdx];
      writeRig.rt.texture.generateMipmaps = true;
      writeRig.cam.position.set(car.x, car.y + 1.15, car.z);
      writeRig.cam.update(renderer, scene);
      renderer.setRenderTarget(null);
      restoreCubeEnv();

      cubeReadIdx = writeIdx;
      cubeRenderTarget = writeRig.rt;
      syncEnvMapTexture(cubeRenderTarget.texture);

      carGroup.visible = true;
      if (world.trafficGroup) world.trafficGroup.visible = prevTrafficVis;
      world.roadShadowGroup.visible = rt.shadows;
      skidGroup.visible = true;
      sparkGroup.visible = prevSparkVis;
      gpsChevronGroup.visible = prevGpsVis;
      world.rainLines.visible = prevRainVis;
      world.rainSplashGroup.visible = prevSplashVis;
    } else if (!(runPlanar && planarStep >= 2)) {
      if (!cubePassActive && ((framesSinceCube >= cubeInterval && movedDistSq > 1.5) || framesSinceCube >= 48)) {
        cubePassActive = true;
        cubeFaceCursor = 0;
        cubeCapturePos.set(car.x, car.y + 1.15, car.z);
      }

      if (cubePassActive) {
        carGroup.visible = false;
        if (world.trafficGroup) world.trafficGroup.visible = false;
        world.roadShadowGroup.visible = false;
        skidGroup.visible = false;
        sparkGroup.visible = false;
        gpsChevronGroup.visible = false;
        world.rainLines.visible = false;
        world.rainSplashGroup.visible = false;

        disableCubeEnv();
        const writeIdx = 1 - cubeReadIdx;
        const writeRig = cubeRigs[writeIdx];
        writeRig.cam.position.copy(cubeCapturePos);
        writeRig.cam.updateMatrixWorld(true);
        writeRig.rt.texture.generateMipmaps = cubeFaceCursor === 5;
        renderer.setRenderTarget(writeRig.rt, cubeFaceCursor);
        renderer.clear();
        renderer.render(scene, writeRig.cam.children[cubeFaceCursor]);
        renderer.setRenderTarget(null);
        restoreCubeEnv();

        carGroup.visible = true;
        if (world.trafficGroup) world.trafficGroup.visible = prevTrafficVis;
        world.roadShadowGroup.visible = rt.shadows;
        skidGroup.visible = true;
        sparkGroup.visible = prevSparkVis;
        gpsChevronGroup.visible = prevGpsVis;
        world.rainLines.visible = prevRainVis;
        world.rainSplashGroup.visible = prevSplashVis;

        cubeFaceCursor++;
        if (cubeFaceCursor >= 6) {
          cubePassActive = false;
          cubeFaceCursor = 0;
          lastCubeFrame = frameCounter;
          lastCubeX = car.x;
          lastCubeZ = car.z;
          cubeReadIdx = writeIdx;
          cubeRenderTarget = writeRig.rt;
          syncEnvMapTexture(cubeRenderTarget.texture);
        }
      }
    }

    world.skyUniforms.uCloudSteps.value = prevCloudSteps;
    renderer.shadowMap.enabled = prevShadowEnabled;
    if (world.pedGroup) world.pedGroup.visible = prevPedVis;
    if (world.trafficLightsGroup) world.trafficLightsGroup.visible = prevTlVis;
    if (world.streetPropsGroup) world.streetPropsGroup.visible = prevPropsVis;
    if (world.archDetailGroup) world.archDetailGroup.visible = prevArchVis;
    if (world.grassBladesMesh) {
      world.grassBladesMesh.visible = Boolean(rt.grass) && fpsMode !== "MAX" && adaptivePerfTier < 2 && car.y < 14.0;
    }
  }

  // =========================================================================
  // 9. HUD TELEMETRY & 6-CITY MINIMAP (WITH GP CIRCUIT, TUNNELS & GPS ROUTE)
  // =========================================================================
  const SPEEDO_STYLES = [
    { id: "modern",    label: "MODERN",    title: "Modern HUD",           cat: "car", tier: "basic" },
    { id: "analog",    label: "ANALOG",    title: "Analog GT",            cat: "car", tier: "basic" },
    { id: "minimal",   label: "MINIMAL",   title: "Minimal Clean",        cat: "car", tier: "basic" },
    { id: "cyber",     label: "CYBER",     title: "Cyber Neon",           cat: "car", tier: "intermediate" },
    { id: "f1",        label: "F1 RACE",   title: "F1 / GP Race",         cat: "car", tier: "intermediate" },
    { id: "retro",     label: "RETRO",     title: "80s Retro JDM",        cat: "car", tier: "intermediate" },
    { id: "sportint",  label: "TWIN GT",   title: "Sport Twin-Gauge",     cat: "car", tier: "intermediate" },
    { id: "gtpro",     label: "GT3 PRO",   title: "GT3 Telemetry Pro",    cat: "car", tier: "pro" },
    { id: "hyperdash", label: "HYPER PRO", title: "Hypercar Cockpit",     cat: "car", tier: "pro" },
    { id: "megacar",   label: "MEGA 640",  title: "Megacar 640 Dial",     cat: "car", tier: "pro" },
    { id: "dynopro",   label: "DYNO LAB",  title: "Dyno & Torque Lab",    cat: "car", tier: "pro" },
    { id: "rallypro",  label: "WRC RALLY", title: "WRC Rally Pace",       cat: "car", tier: "pro" },
    { id: "tracklab",  label: "TRACK LAB", title: "Telemetry Lab",        cat: "car", tier: "expert" },
    { id: "endurance", label: "THERMAL",   title: "Endurance Thermal",    cat: "car", tier: "expert" },
    { id: "holo3d",    label: "HOLO 3D",   title: "Holographic 3D",       cat: "car", tier: "expert" },
    { id: "f1expert",  label: "F1 ENG",    title: "F1 Race Engineer",     cat: "car", tier: "expert" },
    { id: "airint",    label: "SIX-PACK",  title: "SkyCub Six-Pack",      cat: "air", tier: "intermediate" },
    { id: "airpro",    label: "GLASS PFD", title: "Glass Cockpit PFD",    cat: "air", tier: "pro" },
    { id: "fighter",   label: "JET HUD",   title: "Fighter Jet HUD",      cat: "air", tier: "pro" },
    { id: "airexpert", label: "RAPTOR",    title: "Raptor Tactical MFD",  cat: "air", tier: "expert" },
  ];
  const ADVANCED_SPEEDO_SET = new Set([
    "gtpro", "hyperdash", "fighter", "tracklab", "megacar", "dynopro", "endurance", "holo3d",
    "sportint", "rallypro", "f1expert", "airint", "airpro", "airexpert",
  ]);
  let speedoCatFilter = "all";
  let speedoTierFilter = "all";

  function getSpeedUnitMult(unit) {
    return unit === "MPH" ? 2.23694 : unit === "KTS" ? 1.94384 : 3.6;
  }

  function applySpeedoModalFilters() {
    document.querySelectorAll(".speedo-card").forEach((el) => {
      const cat = el.dataset.cat || "car";
      const tier = el.dataset.tier || "basic";
      const show =
        (speedoCatFilter === "all" || cat === speedoCatFilter) &&
        (speedoTierFilter === "all" || tier === speedoTierFilter);
      el.classList.toggle("hidden", !show);
    });
    document.querySelectorAll(".speedo-cat-btn").forEach((b) => {
      b.classList.toggle("selected", b.dataset.speedoCat === speedoCatFilter);
    });
    document.querySelectorAll(".speedo-tier-btn").forEach((b) => {
      b.classList.toggle("selected", b.dataset.speedoTier === speedoTierFilter);
    });
  }
  let activeSpeedoStyle = profileStore.speedoStyle || "modern";
  let activeSpeedUnit = profileStore.speedUnit || "KM/H";
  let speedoOpen = false;
  let speedoNeedsRedraw = true;
  let lastSpeedoKey = "";

  // Zero-GC Live Telemetry Ring Buffers + 0-100 km/h (0-60 mph) Launch Timer
  const TELEM_LEN = 56;
  const telemThr = new Float32Array(TELEM_LEN);
  const telemBrk = new Float32Array(TELEM_LEN);
  const telemSpd = new Float32Array(TELEM_LEN);
  let telemHead = 0;

  const G_TRAIL_LEN = 22;
  const gTrailX = new Float32Array(G_TRAIL_LEN);
  const gTrailY = new Float32Array(G_TRAIL_LEN);
  let gTrailHead = 0;

  const launchState = {
    armed: true,
    running: false,
    startTime: 0,
    lastSec: null,
    bestSec: null,
    split200: null,
    split300: null,
    peakSpeed: 0,
    peakG: 0,
  };

  const thermalState = {
    tireTemp: [54, 54, 56, 56], // FL, FR, RL, RR (°C)
    brakeTemp: 95,              // °C
    frontSlip: 0,
    rearSlip: 0,
  };

  let _simDtStep = 0.016;
  function sampleAdvancedTelemetry(vLong, spdDisplay) {
    const absMs = Math.abs(vLong);
    const kmh = absMs * 3.6;
    const t100 = activeSpeedUnit === "MPH" ? 96.56 : activeSpeedUnit === "KTS" ? 111.12 : 100.0;
    const t200 = activeSpeedUnit === "MPH" ? 193.12 : activeSpeedUnit === "KTS" ? 222.24 : 200.0;
    const t300 = activeSpeedUnit === "MPH" ? 289.68 : activeSpeedUnit === "KTS" ? 333.36 : 300.0;
    const nowSec = performance.now() * 0.001;
    const dtScale = THREE.MathUtils.clamp(_simDtStep * 60, 0.1, 3.0);

    if (launchState.peakUnit && launchState.peakUnit !== activeSpeedUnit) {
      const conv = getSpeedUnitMult(activeSpeedUnit) / getSpeedUnitMult(launchState.peakUnit);
      launchState.peakSpeed *= conv;
    }
    launchState.peakUnit = activeSpeedUnit;
    if (spdDisplay > launchState.peakSpeed) launchState.peakSpeed = spdDisplay;
    const latG = THREE.MathUtils.clamp((car.accelLat || 0) / 9.81, -2.5, 2.5);
    const longG = THREE.MathUtils.clamp((car.accelLong || 0) / 9.81, -2.5, 2.5);
    const totG = Math.hypot(latG, longG);
    if (totG > launchState.peakG && kmh > 5) launchState.peakG = Math.min(3.8, totG);

    if (kmh < 1.5) {
      launchState.armed = true;
      launchState.running = false;
      launchState.got100 = false;
    } else if (launchState.armed && !launchState.running && kmh >= 2.2) {
      launchState.running = true;
      launchState.armed = false;
      launchState.got100 = false;
      launchState.startTime = nowSec;
      launchState.split200 = null;
      launchState.split300 = null;
    } else if (launchState.running) {
      const el = nowSec - launchState.startTime;
      if (kmh >= t100 && !launchState.got100) {
        launchState.got100 = true;
        launchState.lastSec = el;
        if (launchState.bestSec === null || el < launchState.bestSec) launchState.bestSec = el;
      }
      if (kmh >= t200 && launchState.split200 === null) launchState.split200 = el;
      if (kmh >= t300 && launchState.split300 === null) {
        launchState.split300 = el;
        launchState.running = false;
      }
      if (el > 28.0) launchState.running = false;
    }

    // Live Tire & Brake Disc Thermal Simulation (zero-GC)
    const slip = THREE.MathUtils.clamp(car.slipAmount || 0, 0, 1);
    const wetCool = (car.tireWetness || 0) * 0.25;
    const airCool = 0.014 + Math.min(0.06, kmh * 0.00012) + wetCool * 0.05;
    // Right turn (latG > 0) loads outside LEFT tires (0, 2); left turn (latG < 0) loads outside RIGHT tires (1, 3)
    const wheelLoad = [
      Math.max(0.2, 0.5 - longG * 0.22 + latG * 0.24),
      Math.max(0.2, 0.5 - longG * 0.22 - latG * 0.24),
      Math.max(0.2, 0.5 + longG * 0.22 + latG * 0.24),
      Math.max(0.2, 0.5 + longG * 0.22 - latG * 0.24),
    ];
    for (let i = 0; i < 4; i++) {
      const isRear = i >= 2;
      const heatIn = (kmh * 0.0018 + Math.abs(latG) * 0.35 + slip * (isRear ? 1.45 : 0.65) + (car.drifting && isRear ? 0.85 : 0)) * wheelLoad[i];
      const amb = 44 - wetCool * 16;
      thermalState.tireTemp[i] = THREE.MathUtils.clamp(
        thermalState.tireTemp[i] + (heatIn * 0.28 - (thermalState.tireTemp[i] - amb) * airCool * 0.22) * dtScale,
        32,
        122
      );
    }
    const brkHeat = (car.brakePedal || 0) * Math.min(1.8, kmh / 120) * 14.0;
    thermalState.brakeTemp = THREE.MathUtils.clamp(
      thermalState.brakeTemp + (brkHeat - (thermalState.brakeTemp - 72) * (0.015 + Math.min(0.06, kmh * 0.00018))) * dtScale,
      65,
      890
    );
    thermalState.frontSlip = THREE.MathUtils.clamp(slip * 0.45 + (car.absActive ? 0.35 : 0), 0, 1);
    thermalState.rearSlip = THREE.MathUtils.clamp(slip * 0.92 + (car.drifting ? 0.25 : 0) + (car.tcsActive ? 0.22 : 0), 0, 1);

    if (frameCounter % 2 === 0) {
      telemThr[telemHead] = THREE.MathUtils.clamp(car.throttlePedal || 0, 0, 1);
      telemBrk[telemHead] = THREE.MathUtils.clamp(car.brakePedal || 0, 0, 1);
      const maxDisp = Math.max(activeSpeedUnit === "MPH" ? 260 : activeSpeedUnit === "KTS" ? 240 : 420, Math.ceil((activeSpec.nitroTopSpeed * getSpeedUnitMult(activeSpeedUnit)) / 40) * 40);
      telemSpd[telemHead] = THREE.MathUtils.clamp(spdDisplay / maxDisp, 0, 1);
      telemHead = (telemHead + 1) % TELEM_LEN;

      gTrailX[gTrailHead] = latG;
      gTrailY[gTrailHead] = longG;
      gTrailHead = (gTrailHead + 1) % G_TRAIL_LEN;
    }
  }

  const telemetryPanelEl = document.getElementById("telemetry-panel");
  const speedoModernBody = document.getElementById("speedo-modern-body");
  const speedoCanvasWrap = document.getElementById("speedo-canvas-wrap");
  const speedoCanvas = document.getElementById("speedo-canvas");
  const speedoCtx = speedoCanvas ? speedoCanvas.getContext("2d") : null;
  const speedoLabelEl = document.getElementById("speedo-label");
  const speedUnitLabelEl = document.getElementById("speed-unit-label");
  const speedoModal = document.getElementById("speedo-modal");

  let trapFlashAlpha = 0;
  const _comboPillEl = document.getElementById("combo-pill");
  function updateGameplayEvents(dt) {
    if (trapFlashAlpha > 0) trapFlashAlpha = Math.max(0, trapFlashAlpha - dt * 3.8);
    if (typeof car === "undefined" || typeof activeSpec === "undefined") return;
    if (!activeSpec.isAircraft) {
      const kmhNow = Math.hypot(car.vx, car.vz) * 3.6;
      // 1) Speed Trap Radar Cameras (with altitude guard so elevated decks don't falsely trigger)
      if (world.speedTraps && kmhNow >= 80) {
        for (let ti = 0; ti < world.speedTraps.length; ti++) {
          const st = world.speedTraps[ti];
          if (st.cooldown <= 0 && Math.abs(car.y) < 10 && Math.hypot(car.x - st.x, car.z - st.z) < 22) {
            st.cooldown = 6.5;
            st.flashTimer = 0.28;
            trapFlashAlpha = 0.55;
            const spdInt = Math.round(kmhNow);
            const recs = profileStore.speedTrapRecords || (profileStore.speedTrapRecords = {});
            const prevBest = recs[st.id] || 0;
            const isRec = spdInt > prevBest;
            if (isRec) {
              recs[st.id] = spdInt;
              saveProfile();
            }
            audio.playChime(isRec ? 1046 : 784, isRec ? 1396 : 987);
            showBanner(`📸 ${st.name}: ${spdInt} KM/H${isRec ? " — NEW RECORD!" : ` (BEST ${prevBest})`}`);
            break;
          }
        }
      }
      // 2) Interactive Gas / EV Service Hubs (real dt, altitude guard, cools thermalState.tireTemp)
      car._hubCooldown = Math.max(0, (car._hubCooldown || 0) - dt);
      if (world.serviceHubs && kmhNow < 14 && car._hubCooldown <= 0 && Math.abs(car.y) < 8) {
        for (let hi = 0; hi < world.serviceHubs.length; hi++) {
          const hub = world.serviceHubs[hi];
          if (Math.hypot(car.x - hub.x, car.z - hub.z) < hub.r) {
            car._hubCooldown = 8.0;
            car.nitro = 100;
            for (let wi = 0; wi < 4; wi++) thermalState.tireTemp[wi] = 42;
            thermalState.brakeTemp = Math.min(thermalState.brakeTemp, 95);
            audio.playChime(659, 987);
            showBanner(`⚡ ${hub.name}: NITRO 100% & TIRES COOLED!`);
            break;
          }
        }
      }
      // 3) Live Drift Combo Score (uses real car.slipAmount & dt)
      const isDriftingNow = car.grounded && kmhNow > 32 && (car.drifting || Math.abs(car.slipAmount || 0) > 0.22);
      if (isDriftingNow) {
        car._driftScore = (car._driftScore || 0) + kmhNow * 27 * dt;
        car._driftHold = 1.4;
      } else if ((car._driftHold || 0) > 0) {
        car._driftHold -= dt;
        if (car._driftHold <= 0) car._driftScore = 0;
      }
      if (_comboPillEl) {
        const showDrift = (car._driftScore || 0) > 120 && (car._driftHold || 0) > 0;
        _comboPillEl.classList.toggle("hidden", !showDrift);
        if (showDrift) _comboPillEl.textContent = `🔥 DRIFT CHAIN: ${Math.round(car._driftScore).toLocaleString()} PTS`;
      }
    } else if (_comboPillEl) {
      _comboPillEl.classList.add("hidden");
    }
  }

  function syncSpeedoUI() {
    const def = SPEEDO_STYLES.find((s) => s.id === activeSpeedoStyle) || SPEEDO_STYLES[0];
    if (speedoLabelEl) speedoLabelEl.textContent = def.label;
    if (speedUnitLabelEl) speedUnitLabelEl.textContent = activeSpeedUnit;
    if (telemetryPanelEl) {
      SPEEDO_STYLES.forEach((s) => telemetryPanelEl.classList.remove(`speedo-style-${s.id}`));
      telemetryPanelEl.classList.add(`speedo-style-${def.id}`);
    }
    const isModern = def.id === "modern";
    if (speedoModernBody) speedoModernBody.classList.toggle("hidden", !isModern);
    if (speedoCanvasWrap) speedoCanvasWrap.classList.toggle("hidden", isModern);
    document.querySelectorAll(".speedo-card").forEach((el) => {
      el.classList.toggle("selected", el.dataset.speedo === def.id);
    });
    const btnKmh = document.getElementById("btn-unit-kmh");
    const btnMph = document.getElementById("btn-unit-mph");
    const btnKts = document.getElementById("btn-unit-kts");
    if (btnKmh) btnKmh.classList.toggle("selected", activeSpeedUnit === "KM/H");
    if (btnMph) btnMph.classList.toggle("selected", activeSpeedUnit === "MPH");
    if (btnKts) btnKts.classList.toggle("selected", activeSpeedUnit === "KTS");
    const autoAirCb = document.getElementById("chk-auto-air-speedo");
    if (autoAirCb) autoAirCb.checked = Boolean(profileStore.autoSwitchAirSpeedo);
    applySpeedoModalFilters();
    speedoNeedsRedraw = true;
    hudCache.speed = -1;
    if (activeSpeedoStyle !== "modern" && typeof car !== "undefined" && typeof activeSpec !== "undefined") {
      const unitMult = getSpeedUnitMult(activeSpeedUnit);
      const spd = Math.round(Math.hypot(car.vx || 0, car.vz || 0) * unitMult);
      const rpmMax = activeSpec.soundType === "ev" ? 15000 : 8000;
      const rpm = Math.round((car.rpm || 850) / 25) * 25;
      drawCustomSpeedometer(spd, activeSpeedUnit, rpm, rpmMax, car.gear || "N", Math.round(car.nitro ?? 100));
    }
  }

  function setSpeedoStyle(styleId, announce = true) {
    const def = SPEEDO_STYLES.find((s) => s.id === styleId);
    if (!def) return;
    activeSpeedoStyle = def.id;
    profileStore.speedoStyle = def.id;
    if (typeof activeSpec !== "undefined" && activeSpec) {
      if (activeSpec.isAircraft) profileStore.airSpeedoStyle = def.id;
      else profileStore.carSpeedoStyle = def.id;
    }
    saveProfile();
    syncSpeedoUI();
    if (announce) showBanner(`SPEEDOMETER: ${def.title.toUpperCase()}`);
  }

  function cycleSpeedoStyle() {
    const pool =
      typeof activeSpec !== "undefined" && activeSpec && activeSpec.isAircraft
        ? SPEEDO_STYLES.filter((s) => s.cat === "air")
        : SPEEDO_STYLES;
    const idx = pool.findIndex((s) => s.id === activeSpeedoStyle);
    const next = pool[(idx + 1) % pool.length];
    setSpeedoStyle(next.id, true);
  }

  function setSpeedUnit(unit) {
    activeSpeedUnit = unit === "MPH" ? "MPH" : unit === "KTS" ? "KTS" : "KM/H";
    profileStore.speedUnit = activeSpeedUnit;
    saveProfile();
    syncSpeedoUI();
    showBanner(`SPEED UNIT: ${activeSpeedUnit}`);
  }

  function toggleSpeedoModal(forceState = null) {
    speedoOpen = forceState !== null ? forceState : !speedoOpen;
    if (speedoOpen) {
      if (garageOpen) toggleGarage(false);
      if (mapOpen) toggleMap(false);
      if (guiOpen) toggleGuiModal(false);
      if (pitOpen) togglePitModal(false);
      if (hudEditMode) toggleHudEditMode(false);
    }
    if (speedoModal) speedoModal.classList.toggle("hidden", !speedoOpen);
    syncSpeedoUI();
  }

  function drawCustomSpeedometer(spd, unitLabel, rpm, rpmMax, gear, nitroPct) {
    if (!speedoCtx || activeSpeedoStyle === "modern") return;
    const W = speedoCanvas.width;
    const H = speedoCanvas.height;
    const ctx = speedoCtx;
    ctx.clearRect(0, 0, W, H);

    const rpmFrac = THREE.MathUtils.clamp(rpm / Math.max(1000, rpmMax), 0, 1);
    const carTopDisp = activeSpec.nitroTopSpeed * getSpeedUnitMult(unitLabel);
    const maxDispSpd = Math.max(unitLabel === "MPH" ? 260 : unitLabel === "KTS" ? 240 : 420, Math.ceil(carTopDisp / 40) * 40);
    const spdFrac = THREE.MathUtils.clamp(spd / maxDispSpd, 0, 1);
    const nitroFrac = THREE.MathUtils.clamp(nitroPct / 100, 0, 1);
    const isRedline = rpmFrac >= 0.85;

    if (activeSpeedoStyle === "analog") {
      // 1) ANALOG GT — Classic Circular Motorsport Dial with Sweeping Red Needle
      const cx = W * 0.5;
      const cy = H * 0.53;
      const R = 152;

      const bgGrad = ctx.createRadialGradient(cx, cy - 28, 12, cx, cy, R);
      bgGrad.addColorStop(0, "#1c2433");
      bgGrad.addColorStop(0.84, "#0b101b");
      bgGrad.addColorStop(1, "#05070d");
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Brushed chrome bezel
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#475569";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(226, 232, 240, 0.55)";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 7, 0, Math.PI * 2);
      ctx.stroke();

      const startA = Math.PI * 0.78;
      const endA = Math.PI * 2.22;
      const spanA = endA - startA;

      // Outer RPM tachometer arc (with crimson redline zone)
      ctx.lineCap = "round";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 18, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = "rgba(239, 68, 68, 0.36)";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 18, startA + spanA * 0.82, endA);
      ctx.stroke();

      if (rpmFrac > 0.01) {
        ctx.strokeStyle = isRedline ? "#ef4444" : rpmFrac > 0.65 ? "#f59e0b" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(cx, cy, R - 18, startA, startA + spanA * rpmFrac);
        ctx.stroke();
      }

      // Speed ticks & numerals around inner dial
      const stepCount = 14;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= stepCount * 2; i++) {
        const f = i / (stepCount * 2);
        const a = startA + f * spanA;
        const isMajor = i % 2 === 0;
        const rOut = R - 30;
        const rIn = isMajor ? R - 46 : R - 38;
        ctx.strokeStyle = f > 0.82 ? "#f87171" : isMajor ? "#e2e8f0" : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = isMajor ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        ctx.stroke();

        if (isMajor && (i / 2) % 2 === 0) {
          const val = Math.round((i / (stepCount * 2)) * maxDispSpd);
          ctx.fillStyle = f > 0.82 ? "#fca5a5" : "#cbd5e1";
          ctx.font = "700 15px Segoe UI, system-ui, sans-serif";
          ctx.fillText(String(val), cx + Math.cos(a) * (R - 63), cy + Math.sin(a) * (R - 63));
        }
      }

      // Recessed LCD digital readout box (speed + gear)
      ctx.fillStyle = "rgba(6, 12, 22, 0.92)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx - 58, cy + 44, 116, 62, 10) : ctx.rect(cx - 58, cy + 44, 116, 62);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 32px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(spd), cx - 14, cy + 68);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 11px Segoe UI, system-ui, sans-serif";
      ctx.fillText(unitLabel, cx - 14, cy + 93);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "900 28px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(gear), cx + 36, cy + 74);

      // Bottom nitro arc
      const nStart = Math.PI * 0.34;
      const nEnd = Math.PI * 0.66;
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(34, 211, 238, 0.18)";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 18, nStart, nEnd);
      ctx.stroke();
      if (nitroFrac > 0.01) {
        ctx.strokeStyle = "#22d3ee";
        ctx.beginPath();
        ctx.arc(cx, cy, R - 18, nEnd - (nEnd - nStart) * nitroFrac, nEnd);
        ctx.stroke();
      }

      // Sweeping luminous motorsport needle
      const needleA = startA + spdFrac * spanA;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needleA);
      ctx.fillStyle = "#ef4444";
      ctx.shadowColor = "rgba(239, 68, 68, 0.85)";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-22, -4.5);
      ctx.lineTo(R - 36, -1.6);
      ctx.lineTo(R - 36, 1.6);
      ctx.lineTo(-22, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Center cap
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Live indicator lamps (ABS / TCS / DRS / DRIFT)
      const lamps = [
        { txt: "ABS", on: car.absActive, col: "#ef4444", x: 52, y: 40 },
        { txt: "TCS", on: car.tcsActive, col: "#38bdf8", x: 52, y: 66 },
        { txt: "DRS", on: car.aeroMode === "DRS", col: "#22c55e", x: W - 52, y: 40 },
        { txt: "DRF", on: car.drifting, col: "#f59e0b", x: W - 52, y: 66 },
      ];
      lamps.forEach((l) => {
        ctx.fillStyle = l.on ? l.col : "rgba(148, 163, 184, 0.16)";
        ctx.font = "800 13px Segoe UI, system-ui, sans-serif";
        ctx.fillText(l.txt, l.x, l.y);
      });
    } else if (activeSpeedoStyle === "cyber") {
      // 2) CYBER NEON — Angled Vector HUD with Glowing Cyan/Magenta Segmented Arc
      const cx = W * 0.5;
      const cy = H * 0.58;
      const R = 148;
      const startA = Math.PI * 0.84;
      const endA = Math.PI * 2.16;
      const segs = 28;

      // Subtle holographic hex grid accent
      ctx.strokeStyle = "rgba(34, 211, 238, 0.10)";
      ctx.lineWidth = 1.5;
      for (let gx = 40; gx < W; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, 16); ctx.lineTo(gx - 24, H - 16); ctx.stroke();
      }

      // Segmented glowing RPM arc
      for (let i = 0; i < segs; i++) {
        const f0 = i / segs;
        const f1 = (i + 0.72) / segs;
        const a0 = startA + f0 * (endA - startA);
        const a1 = startA + f1 * (endA - startA);
        const lit = f0 < rpmFrac;
        ctx.lineWidth = lit ? 22 : 16;
        ctx.strokeStyle = lit
          ? f0 > 0.82 ? "#f43f5e" : f0 > 0.55 ? "#ec4899" : "#22d3ee"
          : "rgba(30, 41, 59, 0.75)";
        ctx.shadowColor = lit ? ctx.strokeStyle : "transparent";
        ctx.shadowBlur = lit ? 14 : 0;
        ctx.beginPath();
        ctx.arc(cx, cy, R - 18, a0, a1);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Center neon speed readout
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ecfeff";
      ctx.shadowColor = "rgba(34, 211, 238, 0.75)";
      ctx.shadowBlur = 16;
      ctx.font = "900 84px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(spd), cx, cy - 8);
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#22d3ee";
      ctx.font = "800 16px Segoe UI, system-ui, sans-serif";
      ctx.fillText(`${unitLabel}  ·  ${rpm} RPM`, cx, cy + 44);

      // Glowing hexagonal gear core
      const gx = cx;
      const gy = cy + 96;
      ctx.fillStyle = "rgba(236, 72, 153, 0.22)";
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ha = (k / 6) * Math.PI * 2 - Math.PI / 6;
        const px = gx + Math.cos(ha) * 32;
        const py = gy + Math.sin(ha) * 32;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 28px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(gear), gx, gy + 1);

      // Plasma nitro side bar
      const nx = 34, ny = H - 36, nw = W - 68, nh = 12;
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(nx, ny, nw, nh);
      const nGrad = ctx.createLinearGradient(nx, 0, nx + nw, 0);
      nGrad.addColorStop(0, "#06b6d4");
      nGrad.addColorStop(1, "#ec4899");
      ctx.fillStyle = nGrad;
      ctx.fillRect(nx, ny, nw * nitroFrac, nh);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 12px Segoe UI, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`NITRO ${nitroPct}%`, nx, ny - 10);
      ctx.textAlign = "right";
      ctx.fillStyle = car.drifting ? "#facc15" : "#a855f7";
      ctx.fillText(car.drifting ? "DRIFT OVERDRIVE" : car.aeroMode === "DRS" ? "DRS ACTIVE" : "SYSTEM ONLINE", nx + nw, ny - 10);
    } else if (activeSpeedoStyle === "f1") {
      // 3) F1 / GP RACE — Carbon Steering-Wheel Telemetry with 15 Sequential Shift LEDs
      ctx.fillStyle = "#090b10";
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(12, 12, W - 24, H - 24, 18) : ctx.rect(12, 12, W - 24, H - 24);
      ctx.fill();
      ctx.stroke();

      // Top 15 Sequential F1 Shift LEDs (5 Green -> 5 Red -> 5 Blue/Violet)
      const ledCount = 15;
      const ledSpan = W - 84;
      const flashRedline = isRedline && Math.floor(performance.now() / 85) % 2 === 0;
      for (let i = 0; i < ledCount; i++) {
        const f = i / (ledCount - 1);
        const lx = 42 + f * ledSpan;
        const ly = 44;
        const lit = flashRedline || rpmFrac >= 0.35 + f * 0.60;
        const col = i < 5 ? "#22c55e" : i < 10 ? "#ef4444" : "#38bdf8";
        ctx.fillStyle = lit ? col : "rgba(63, 63, 70, 0.55)";
        ctx.shadowColor = lit ? col : "transparent";
        ctx.shadowBlur = lit ? 12 : 0;
        ctx.beginPath();
        ctx.arc(lx, ly, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Central giant Gear Box + Flanking Speed & RPM boxes
      const drawCell = (x, y, w, h, title, value, valColor, fontPx) => {
        ctx.fillStyle = "#141821";
        ctx.strokeStyle = "#27272a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, w, h, 10) : ctx.rect(x, y, w, h);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 13px Segoe UI, system-ui, sans-serif";
        ctx.fillText(title, x + w * 0.5, y + 20);
        ctx.fillStyle = valColor;
        ctx.font = `900 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillText(value, x + w * 0.5, y + h * 0.62);
      };

      drawCell(26, 74, 166, 152, unitLabel, String(spd), "#f8fafc", 56);
      drawCell(204, 74, 132, 152, "GEAR", String(gear), "#facc15", 86);
      drawCell(348, 74, 166, 152, "RPM", String(rpm), isRedline ? "#f87171" : "#38bdf8", 38);

      // Bottom telemetry strip: DRS / ERS NITRO / AERO KG
      const drsOn = car.aeroMode === "DRS";
      const abOn = car.aeroMode === "AIRBRK";
      ctx.fillStyle = drsOn ? "#16a34a" : abOn ? "#ea580c" : "#1e293b";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(26, 244, 128, 86, 10) : ctx.rect(26, 244, 128, 86);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = drsOn || abOn ? "#ffffff" : "#64748b";
      ctx.font = "900 26px Segoe UI, system-ui, sans-serif";
      ctx.fillText(abOn ? "AIRBRK" : "DRS", 90, 288);

      // ERS / Nitro Bar
      ctx.fillStyle = "#141821";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(168, 244, 212, 86, 10) : ctx.rect(168, 244, 212, 86);
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 13px Segoe UI, system-ui, sans-serif";
      ctx.fillText(`ERS / NITRO  ${nitroPct}%`, 274, 266);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(184, 286, 180, 26);
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(184, 286, 180 * nitroFrac, 26);

      drawCell(392, 244, 122, 86, "DOWNFORCE", `${car.downforceKg}kg`, "#e2e8f0", 24);
    } else if (activeSpeedoStyle === "retro") {
      // 4) 80s RETRO JDM — Glowing Vacuum-Fluorescent Digital Cluster (AE86 / 300ZX vibe)
      ctx.fillStyle = "#050d08";
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(10, 10, W - 20, H - 20, 14) : ctx.rect(10, 10, W - 20, H - 20);
      ctx.fill();
      ctx.stroke();

      // Sweeping 24-bar VFD rising RPM curve across top half
      const bars = 24;
      for (let i = 0; i < bars; i++) {
        const f = i / (bars - 1);
        const bx = 30 + f * (W - 74);
        const barH = 26 + Math.pow(f, 0.72) * 86;
        const by = 150 - barH;
        const lit = f <= rpmFrac;
        const col = f > 0.82 ? "#ef4444" : f > 0.62 ? "#f59e0b" : "#22c55e";
        ctx.fillStyle = lit ? col : "rgba(34, 197, 94, 0.12)";
        ctx.shadowColor = lit ? col : "transparent";
        ctx.shadowBlur = lit ? 10 : 0;
        ctx.fillRect(bx, by, 14, barH);
      }
      ctx.shadowBlur = 0;

      // Retro scale markers
      ctx.fillStyle = "#86efac";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillText("x1000 RPM", 30, 34);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(`${rpm} RPM`, W - 30, 34);

      // Glowing 80s digital speed readout + amber gear display
      ctx.fillStyle = "#4ade80";
      ctx.shadowColor = "rgba(74, 222, 128, 0.7)";
      ctx.shadowBlur = 16;
      ctx.font = "900 96px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(String(spd).padStart(3, "0"), 340, 242);
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#22c55e";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillText(unitLabel, 352, 266);

      // Amber Gear VFD block
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(426, 184, 82, 92);
      ctx.fillStyle = "#fbbf24";
      ctx.shadowColor = "rgba(251, 191, 36, 0.7)";
      ctx.shadowBlur = 12;
      ctx.font = "900 58px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(gear), 467, 234);
      ctx.shadowBlur = 0;

      // Retro segmented nitro fuel gauge along bottom
      ctx.fillStyle = "#86efac";
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillText("BOOST / NITRO", 30, 316);
      for (let s = 0; s < 16; s++) {
        const lit = s / 16 < nitroFrac;
        ctx.fillStyle = lit ? "#38bdf8" : "rgba(56, 189, 248, 0.14)";
        ctx.fillRect(160 + s * 22, 304, 16, 20);
      }

      // Subtle CRT scanline sheen
      ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
      for (let sy = 14; sy < H - 14; sy += 6) ctx.fillRect(14, sy, W - 28, 2);
    } else if (activeSpeedoStyle === "minimal") {
      // 5) MINIMAL PRO — Ultra-Clean Floating Translucent Arc (Forza/GT vibe)
      const cx = W * 0.5;
      const cy = H * 0.62;
      const R = 148;
      const startA = Math.PI * 0.92;
      const endA = Math.PI * 2.08;
      const spanA = endA - startA;

      ctx.lineCap = "round";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.beginPath();
      ctx.arc(cx, cy, R, startA, endA);
      ctx.stroke();

      // Redline zone tint
      ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
      ctx.beginPath();
      ctx.arc(cx, cy, R, startA + spanA * 0.84, endA);
      ctx.stroke();

      if (rpmFrac > 0.01) {
        ctx.strokeStyle = isRedline ? "#ef4444" : "#ffffff";
        ctx.shadowColor = isRedline ? "rgba(239, 68, 68, 0.8)" : "rgba(255, 255, 255, 0.55)";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, R, startA, startA + spanA * rpmFrac);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Floating bold speed
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
      ctx.shadowBlur = 10;
      ctx.font = "900 94px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(spd), cx, cy - 12);

      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      ctx.font = "800 16px Segoe UI, system-ui, sans-serif";
      ctx.fillText(unitLabel, cx, cy + 44);
      ctx.shadowBlur = 0;

      // Floating circular gear badge
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy + 94, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.font = "900 24px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(gear), cx, cy + 95);

      // Slim nitro filament beneath arc
      const nw = 180;
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.fillRect(cx - nw * 0.5, cy + 132, nw, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - nw * 0.5, cy + 132, nw * nitroFrac, 5);
    }

    // Shared Advanced Physics Helpers for GT3 Pro / Hypercar / Fighter Jet / Track Lab
    const latG = THREE.MathUtils.clamp((car.accelLat || 0) / 9.81, -2.2, 2.2);
    const longG = THREE.MathUtils.clamp((car.accelLong || 0) / 9.81, -2.2, 2.2);
    const totalG = Math.hypot(latG, longG);
    const thr = THREE.MathUtils.clamp(car.throttlePedal || 0, 0, 1);
    const brk = THREE.MathUtils.clamp(car.brakePedal || 0, 0, 1);
    const steerNorm = THREE.MathUtils.clamp((car.steerAngle || 0) / 0.55, -1, 1);
    const hpProf = HANDLING_PROFILES[activeSpec.id] || HANDLING_PROFILES.gt;
    const speedMs = Math.hypot(car.vx || 0, car.vz || 0);
    const rawKw = Math.min(1400, (hpProf.maxDriveForce * thr * Math.max(4.5, speedMs) * (0.45 + 0.55 * rpmFrac)) / 1000);
    const powerVal = activeSpec.soundType === "ev" ? Math.round(rawKw) : Math.round(rawKw * 1.341);
    const powerUnit = activeSpec.soundType === "ev" ? "kW" : "HP";
    const boostBar = activeSpec.soundType === "ev"
      ? (thr > 0.05 ? (thr * 1.8).toFixed(1) : (-brk * 0.8).toFixed(1))
      : Math.max(-0.6, -0.45 + thr * rpmFrac * 2.65).toFixed(1);

    const drawGForceMeter = (cx, cy, r, withTrail) => {
      ctx.fillStyle = "rgba(7, 11, 20, 0.92)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Concentric 0.5G / 1.0G / 1.5G / 2.0G rings + crosshair
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1.2;
      [0.33, 0.66].forEach((f) => {
        ctx.beginPath(); ctx.arc(cx, cy, r * f, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
      ctx.stroke();

      if (withTrail) {
        for (let i = 0; i < G_TRAIL_LEN; i++) {
          const idx = (gTrailHead + i) % G_TRAIL_LEN;
          const frac = (i + 1) / G_TRAIL_LEN;
          const gx = cx + THREE.MathUtils.clamp(gTrailX[idx] / 2.0, -1, 1) * (r - 6);
          const gy = cy + THREE.MathUtils.clamp(gTrailY[idx] / 2.0, -1, 1) * (r - 6);
          ctx.fillStyle = `rgba(56, 189, 248, ${(frac * 0.42).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(gx, gy, 2.2 + frac * 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }

      const bx = cx + THREE.MathUtils.clamp(-latG / 2.0, -1, 1) * (r - 6);
      const by = cy + THREE.MathUtils.clamp(longG / 2.0, -1, 1) * (r - 6);
      ctx.fillStyle = totalG > 1.35 ? "#ef4444" : totalG > 0.75 ? "#f59e0b" : "#38bdf8";
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(bx, by, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    };

    const drawFourWheelDiagram = (cx, cy, scale = 1.0) => {
      // Dynamic weight transfer to each wheel from real longG & latG + slip heat
      const slip = THREE.MathUtils.clamp(car.slipAmount || 0, 0, 1);
      const wet = THREE.MathUtils.clamp(car.tireWetness || 0, 0, 1);
      const wheels = [
        { lbl: "FL", ox: -24 * scale, oy: -28 * scale, load: 0.5 - longG * 0.22 - latG * 0.22 },
        { lbl: "FR", ox:  24 * scale, oy: -28 * scale, load: 0.5 - longG * 0.22 + latG * 0.22 },
        { lbl: "RL", ox: -24 * scale, oy:  28 * scale, load: 0.5 + longG * 0.22 - latG * 0.22 },
        { lbl: "RR", ox:  24 * scale, oy:  28 * scale, load: 0.5 + longG * 0.22 + latG * 0.22 },
      ];

      // Chassis wireframe silhouette
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 20 * scale, cy - 28 * scale); ctx.lineTo(cx + 20 * scale, cy - 28 * scale);
      ctx.moveTo(cx - 20 * scale, cy + 28 * scale); ctx.lineTo(cx + 20 * scale, cy + 28 * scale);
      ctx.moveTo(cx, cy - 28 * scale); ctx.lineTo(cx, cy + 28 * scale);
      ctx.stroke();

      wheels.forEach((w, idx) => {
        const ld = THREE.MathUtils.clamp(w.load, 0.08, 1.0);
        const heat = THREE.MathUtils.clamp(ld * 0.55 + slip * (idx >= 2 ? 0.85 : 0.45), 0, 1);
        const col = wet > 0.55 && heat < 0.65
          ? "#38bdf8"
          : heat > 0.78 ? "#ef4444" : heat > 0.52 ? "#f59e0b" : "#22c55e";
        ctx.save();
        ctx.translate(cx + w.ox, cy + w.oy);
        if (idx < 2) ctx.rotate(-steerNorm * 0.42);
        const tw = 15 * scale, th = 26 * scale;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.fillRect(-tw * 0.5, -th * 0.5, tw, th);
        // Load fill inside tire block
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(-tw * 0.5 + 2, th * 0.5 - (th - 4) * ld - 2, tw - 4, (th - 4) * ld);
        ctx.globalAlpha = 1.0;
        ctx.strokeRect(-tw * 0.5, -th * 0.5, tw, th);
        ctx.restore();
      });
    };

    const drawTelemetryGraph = (x, y, w, h) => {
      ctx.fillStyle = "rgba(5, 9, 18, 0.92)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      for (let gy = 1; gy < 4; gy++) {
        const yy = y + (gy / 4) * h;
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
      }

      const plotLine = (arr, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = 0; i < TELEM_LEN; i++) {
          const idx = (telemHead + i) % TELEM_LEN;
          const px = x + (i / (TELEM_LEN - 1)) * w;
          const py = y + h - 4 - arr[idx] * (h - 8);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };
      plotLine(telemSpd, "rgba(56, 189, 248, 0.75)", 2.2);
      plotLine(telemThr, "#22c55e", 2.6);
      plotLine(telemBrk, "#ef4444", 2.6);
    };

    if (activeSpeedoStyle === "gtpro") {
      // 6) GT3 TELEMETRY PRO — Motorsport DDU (G-Meter, 4-Tire Load/Slip, Pedals & Boost)
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#080c15";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 14) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill();
      ctx.stroke();

      // Top 20-segment shift bar
      for (let i = 0; i < 20; i++) {
        const f = i / 19;
        const lit = f <= rpmFrac;
        ctx.fillStyle = lit
          ? f > 0.84 ? "#ef4444" : f > 0.62 ? "#f59e0b" : "#22c55e"
          : "rgba(51, 65, 85, 0.45)";
        ctx.fillRect(20 + i * 25.2, 18, 21, 14);
      }

      // Header Speed / Gear / RPM row
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 58px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(String(spd), 22, 78);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 13px Segoe UI, sans-serif";
      ctx.fillText(unitLabel, 24, 114);

      // Central Amber Gear Box
      ctx.fillStyle = "rgba(245, 158, 11, 0.14)";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(222, 46, 86, 78, 10) : ctx.rect(222, 46, 86, 78);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#fbbf24";
      ctx.font = "900 54px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(String(gear), 265, 87);

      // Right Power / Boost / RPM stack
      ctx.textAlign = "right";
      ctx.fillStyle = isRedline ? "#f87171" : "#38bdf8";
      ctx.font = "900 26px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`${rpm} RPM`, W - 22, 64);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`${powerVal} ${powerUnit}  ·  ${boostBar} BAR`, W - 22, 92);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.fillText(`DOWNFORCE ${car.downforceKg} kg · NITRO ${nitroPct}%`, W - 22, 116);

      // Divider
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(18, 136); ctx.lineTo(W - 18, 136); ctx.stroke();

      // Left: Live 2D G-Force Ball Meter
      drawGForceMeter(96, 232, 66, true);
      ctx.textAlign = "center";
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "800 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`G-FORCE ${totalG.toFixed(2)}G`, 96, 316);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`LAT ${latG.toFixed(1)}  LON ${longG.toFixed(1)}`, 96, 336);

      // Center: 4-Tire Dynamic Load / Slip / Wetness View + Steering Bar
      drawFourWheelDiagram(268, 224, 1.15);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "800 12px Segoe UI, sans-serif";
      ctx.fillText("4-TIRE LOAD / SLIP", 268, 306);
      // Steering angle bar
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fillRect(204, 322, 128, 12);
      ctx.fillStyle = "#38bdf8";
      const sDot = 268 - steerNorm * 56;
      ctx.fillRect(Math.min(268, sDot) - 2, 322, Math.abs(sDot - 268) + 4, 12);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.fillText("STEER ANGLE", 268, 348);

      // Right: Live Throttle / Brake / Nitro Vertical Telemetry Bars
      const bars = [
        { lbl: "THR", val: thr, col: "#22c55e", x: 382 },
        { lbl: "BRK", val: brk, col: "#ef4444", x: 432 },
        { lbl: "NOS", val: nitroFrac, col: "#38bdf8", x: 482 },
      ];
      bars.forEach((b) => {
        ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
        ctx.fillRect(b.x, 160, 32, 144);
        const fh = 144 * b.val;
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x, 160 + (144 - fh), 32, fh);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.lbl, b.x + 16, 322);
        ctx.fillStyle = b.col;
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.fillText(`${Math.round(b.val * 100)}`, b.x + 16, 340);
      });
    } else if (activeSpeedoStyle === "hyperdash") {
      // 7) HYPERCAR COCKPIT — Dual Concentric Arcs + 0-100 Launch Timer + Scrolling Telemetry Trace
      ctx.clearRect(0, 0, W, H);
      const cx = W * 0.5;
      const cy = 144;
      const R = 122;
      const startA = Math.PI * 0.82;
      const endA = Math.PI * 2.18;
      const spanA = endA - startA;

      ctx.fillStyle = "#070b14";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 16) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill();
      ctx.stroke();

      // Outer RPM plasma arc
      ctx.lineCap = "round";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "rgba(30, 41, 59, 0.8)";
      ctx.beginPath(); ctx.arc(cx, cy, R, startA, endA); ctx.stroke();
      ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
      ctx.beginPath(); ctx.arc(cx, cy, R, startA + spanA * 0.84, endA); ctx.stroke();
      if (rpmFrac > 0.01) {
        const gArc = ctx.createLinearGradient(cx - R, cy, cx + R, cy);
        gArc.addColorStop(0, "#38bdf8");
        gArc.addColorStop(0.7, "#a855f7");
        gArc.addColorStop(1, "#ef4444");
        ctx.strokeStyle = gArc;
        ctx.shadowColor = isRedline ? "#ef4444" : "#38bdf8";
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(cx, cy, R, startA, startA + spanA * rpmFrac); ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Inner Torque / Power arc
      const pwrFrac = THREE.MathUtils.clamp(thr * (0.35 + 0.65 * rpmFrac), 0, 1);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.beginPath(); ctx.arc(cx, cy, R - 20, startA, endA); ctx.stroke();
      if (pwrFrac > 0.01) {
        ctx.strokeStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(cx, cy, R - 20, startA, startA + spanA * pwrFrac); ctx.stroke();
      }

      // Center Speed + Gear + Power
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 72px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(spd), cx, cy - 10);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 15px Segoe UI, sans-serif";
      ctx.fillText(`${unitLabel}  ·  GEAR ${gear}`, cx, cy + 36);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.fillText(`${powerVal} ${powerUnit}  ·  ${boostBar} BAR`, cx, cy + 58);

      // Left Widget: Live 0-100 / 0-60 Launch Timer
      const targetLbl = activeSpeedUnit === "MPH" ? "0-60 MPH" : "0-100 KM/H";
      const curTimer = launchState.running
        ? `${(performance.now() * 0.001 - launchState.startTime).toFixed(2)}s`
        : launchState.lastSec !== null
        ? `${launchState.lastSec.toFixed(2)}s`
        : "READY";
      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.fillText(targetLbl, 20, 34);
      ctx.fillStyle = launchState.running ? "#22c55e" : "#f8fafc";
      ctx.font = "900 22px ui-monospace, monospace";
      ctx.fillText(curTimer, 20, 58);
      if (launchState.bestSec !== null) {
        ctx.fillStyle = "#facc15";
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.fillText(`BEST ${launchState.bestSec.toFixed(2)}s`, 20, 78);
      }

      // Right Widget: Peak Speed & Live G
      ctx.textAlign = "right";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.fillText("PEAK / G-LOAD", W - 20, 34);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "900 20px ui-monospace, monospace";
      ctx.fillText(`${launchState.peakSpeed} ${unitLabel}`, W - 20, 56);
      ctx.fillStyle = totalG > 1.2 ? "#f87171" : "#e2e8f0";
      ctx.font = "800 14px ui-monospace, monospace";
      ctx.fillText(`${totalG.toFixed(2)}G (MAX ${launchState.peakG.toFixed(1)}G)`, W - 20, 78);

      // Bottom Live Scrolling Telemetry Graph (Speed / Throttle / Brake)
      ctx.textAlign = "left";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.fillText("LIVE TRACE:  ", 20, 268);
      ctx.fillStyle = "#22c55e"; ctx.fillText("■ THR", 104, 268);
      ctx.fillStyle = "#ef4444"; ctx.fillText("■ BRK", 160, 268);
      ctx.fillStyle = "#38bdf8"; ctx.fillText("■ SPD", 216, 268);
      ctx.textAlign = "right";
      ctx.fillStyle = "#22d3ee";
      ctx.fillText(`NITRO ${nitroPct}%`, W - 20, 268);
      drawTelemetryGraph(18, 280, W - 36, 84);
    } else if (activeSpeedoStyle === "fighter") {
      // 8) FIGHTER JET HUD — Phosphor Green Avionics with Pitch Ladder, Compass & Mach
      ctx.clearRect(0, 0, W, H);
      const hudCol = "#4ade80";
      const hudDim = "rgba(74, 222, 128, 0.36)";
      const warnCol = isRedline ? "#ef4444" : "#facc15";
      ctx.strokeStyle = hudCol;
      ctx.fillStyle = hudCol;

      // Top Heading Compass Tape from car.heading
      let deg = ((-car.heading * 180) / Math.PI) % 360;
      if (deg < 0) deg += 360;
      const degInt = Math.round(deg) % 360;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(90, 44); ctx.lineTo(W - 90, 44); ctx.stroke();
      const cardinals = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 12px ui-monospace, monospace";
      for (let off = -60; off <= 60; off += 15) {
        const tickDeg = (Math.floor(deg / 15) * 15 + off + 360) % 360;
        const px = W * 0.5 + (tickDeg - deg + (tickDeg - deg > 180 ? -360 : tickDeg - deg < -180 ? 360 : 0)) * 2.6;
        if (px < 96 || px > W - 96) continue;
        ctx.beginPath(); ctx.moveTo(px, 44); ctx.lineTo(px, 34); ctx.stroke();
        ctx.fillText(cardinals[tickDeg] || String(tickDeg).padStart(3, "0"), px, 22);
      }
      // Center heading caret & readout
      ctx.fillStyle = "#052e16";
      ctx.fillRect(W * 0.5 - 32, 48, 64, 22);
      ctx.strokeRect(W * 0.5 - 32, 48, 64, 22);
      ctx.fillStyle = hudCol;
      ctx.font = "900 14px ui-monospace, monospace";
      ctx.fillText(`${String(degInt).padStart(3, "0")}°`, W * 0.5, 59);

      // Left Vertical Speed Tape
      ctx.strokeStyle = hudDim;
      ctx.strokeRect(16, 74, 96, 212);
      ctx.strokeStyle = hudCol;
      const baseSpdTick = Math.floor(spd / 20) * 20;
      ctx.font = "700 12px ui-monospace, monospace";
      ctx.textAlign = "right";
      for (let t = -3; t <= 3; t++) {
        const val = baseSpdTick + t * 20;
        if (val < 0) continue;
        const ty = 180 - (val - spd) * 1.45;
        if (ty < 84 || ty > 276) continue;
        ctx.beginPath(); ctx.moveTo(96, ty); ctx.lineTo(112, ty); ctx.stroke();
        ctx.fillText(String(val), 90, ty);
      }
      // Speed readout callout box
      ctx.fillStyle = "#042214";
      ctx.fillRect(14, 158, 92, 44);
      ctx.lineWidth = 2.4;
      ctx.strokeRect(14, 158, 92, 44);
      ctx.fillStyle = hudCol;
      ctx.textAlign = "center";
      ctx.font = "900 30px ui-monospace, monospace";
      ctx.fillText(String(spd), 60, 181);
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillText(unitLabel, 60, 298);

      // Right Vertical RPM / Altitude Tape
      ctx.strokeStyle = hudDim;
      ctx.lineWidth = 2;
      ctx.strokeRect(W - 112, 74, 96, 212);
      const rpmH = 204 * rpmFrac;
      ctx.fillStyle = isRedline ? "rgba(239, 68, 68, 0.38)" : "rgba(74, 222, 128, 0.28)";
      ctx.fillRect(W - 108, 282 - rpmH, 88, rpmH);
      ctx.fillStyle = "#042214";
      ctx.strokeStyle = isRedline ? "#ef4444" : hudCol;
      ctx.fillRect(W - 110, 158, 96, 44);
      ctx.strokeRect(W - 110, 158, 96, 44);
      ctx.fillStyle = isRedline ? "#f87171" : hudCol;
      ctx.font = "900 22px ui-monospace, monospace";
      ctx.fillText(String(rpm), W - 62, 180);
      ctx.fillStyle = hudCol;
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillText(`ALT ${Math.round(car.y)}M`, W - 62, 298);

      // Center Artificial Horizon & Pitch/Roll Ladder
      const hcx = W * 0.5;
      const hcy = 180;
      ctx.save();
      ctx.beginPath();
      ctx.rect(126, 80, W - 252, 200);
      ctx.clip();
      ctx.translate(hcx, hcy);
      const fRollRad = activeSpec.isAircraft ? car.flightRoll : (car.roll || 0) * 1.4 + steerNorm * 0.14;
      const fPitchRad = activeSpec.isAircraft ? car.flightPitch : (car.slopePitch || 0);
      ctx.rotate(-fRollRad);
      const pitchShift = THREE.MathUtils.clamp(fPitchRad * 140, -72, 72);
      ctx.strokeStyle = hudCol;
      ctx.lineWidth = 2.2;
      // Main horizon bar
      ctx.beginPath();
      ctx.moveTo(-90, pitchShift); ctx.lineTo(-24, pitchShift);
      ctx.moveTo(24, pitchShift); ctx.lineTo(90, pitchShift);
      ctx.stroke();
      // Pitch rungs
      ctx.strokeStyle = hudDim;
      ctx.lineWidth = 1.6;
      [-40, 40].forEach((py) => {
        ctx.beginPath();
        ctx.moveTo(-44, pitchShift + py); ctx.lineTo(-18, pitchShift + py);
        ctx.moveTo(18, pitchShift + py); ctx.lineTo(44, pitchShift + py);
        ctx.stroke();
      });
      ctx.restore();

      // Fixed Aircraft Watermark Reticle + Center Gear
      ctx.strokeStyle = hudCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hcx - 26, hcy); ctx.lineTo(hcx - 10, hcy); ctx.lineTo(hcx, hcy + 10);
      ctx.lineTo(hcx + 10, hcy); ctx.lineTo(hcx + 26, hcy);
      ctx.stroke();

      // Bottom Avionics Telemetry Strip: Mach, G-Load, AoA, Flaps, Gear, Afterburner
      const flObj = car.flight;
      const mach = (activeSpec.isAircraft ? flObj.mach : speedMs / 343).toFixed(2);
      const dispG = activeSpec.isAircraft ? flObj.gLoad : totalG;
      const flapStr = ["F0", "F15", "F30"][flObj.flapsStage] || "F0";
      ctx.fillStyle = activeSpec.isAircraft && flObj.stallWarning ? "#ef4444" : hudCol;
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.textAlign = "left";
      if (activeSpec.isAircraft) {
        ctx.fillText(`M ${mach}  ${dispG.toFixed(1)}G  α ${flObj.aoaDeg.toFixed(0)}°  ${flapStr}  ${flObj.gearDown ? "GR:DN" : "GR:UP"}`, 20, 332);
      } else {
        ctx.fillText(`M ${mach}   ${dispG.toFixed(1)}G   GEAR ${gear}`, 20, 332);
      }
      ctx.textAlign = "right";
      ctx.fillStyle = activeSpec.isAircraft && flObj.stallWarning ? "#ef4444" : nitroPct < 20 ? warnCol : hudCol;
      const modeTag = activeSpec.isAircraft
        ? (flObj.stallWarning ? "STALL!" : flObj.vsiMs >= 0 ? `+${Math.round(flObj.vsiMs)}M/S` : `${Math.round(flObj.vsiMs)}M/S`)
        : (car.aeroMode === "DRS" ? "DRS" : car.drifting ? "DRIFT" : "NAV");
      ctx.fillText(`AB ${nitroPct}%  ${modeTag}`, W - 20, 332);

      // Bottom Thrust/Afterburner bar
      ctx.strokeStyle = hudDim;
      ctx.strokeRect(20, 348, W - 40, 14);
      ctx.fillStyle = hudCol;
      ctx.fillRect(22, 350, (W - 44) * thr, 10);
    } else if (activeSpeedoStyle === "tracklab") {
      // 9) TELEMETRY LAB PRO — All-in-One Race Engineer Data Logger
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#060913";
      ctx.strokeStyle = "rgba(168, 85, 247, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(5, 5, W - 10, H - 10, 14) : ctx.rect(5, 5, W - 10, H - 10);
      ctx.fill();
      ctx.stroke();

      // Top 16-LED shift bar
      for (let i = 0; i < 16; i++) {
        const f = i / 15;
        const lit = f <= rpmFrac;
        ctx.fillStyle = lit
          ? f > 0.82 ? "#ef4444" : f > 0.6 ? "#a855f7" : "#38bdf8"
          : "rgba(51, 65, 85, 0.4)";
        ctx.fillRect(16 + i * 32, 14, 26, 10);
      }

      // Row 1: Speed + Gear + 0-100 Timer + Power/Boost
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 48px ui-monospace, monospace";
      ctx.fillText(String(spd), 18, 58);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 12px Segoe UI, sans-serif";
      ctx.fillText(`${unitLabel} · MAX ${launchState.peakSpeed}`, 18, 88);

      ctx.fillStyle = "rgba(168, 85, 247, 0.2)";
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(172, 34, 60, 62, 8) : ctx.rect(172, 34, 60, 62);
      ctx.fill(); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#e9d5ff";
      ctx.font = "900 42px ui-monospace, monospace";
      ctx.fillText(String(gear), 202, 66);

      const tLbl = activeSpeedUnit === "MPH" ? "0-60" : "0-100";
      const tVal = launchState.running
        ? `${(performance.now() * 0.001 - launchState.startTime).toFixed(2)}s`
        : launchState.lastSec !== null ? `${launchState.lastSec.toFixed(2)}s` : "--.--s";
      ctx.textAlign = "left";
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 15px ui-monospace, monospace";
      ctx.fillText(`${tLbl}: ${tVal}`, 248, 46);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "800 14px ui-monospace, monospace";
      ctx.fillText(`${powerVal} ${powerUnit} · ${boostBar}B`, 248, 68);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 12px ui-monospace, monospace";
      ctx.fillText(`RPM ${rpm} · DF ${car.downforceKg}kg`, 248, 88);

      // Middle Row: G-Force with Trail (Left) | 4-Wheel Slip Diagram (Center) | Pedal Bars (Right)
      drawGForceMeter(84, 178, 58, true);
      ctx.textAlign = "center";
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillText(`${totalG.toFixed(2)}G / PK ${launchState.peakG.toFixed(1)}`, 84, 248);

      drawFourWheelDiagram(242, 174, 0.98);
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fillRect(190, 238, 104, 10);
      ctx.fillStyle = "#a855f7";
      const stP = 242 - steerNorm * 46;
      ctx.fillRect(Math.min(242, stP) - 1.5, 238, Math.abs(stP - 242) + 3, 10);

      // Pedal / Nitro Bars on right
      const pBars = [
        { lbl: "T", val: thr, col: "#22c55e", x: 356 },
        { lbl: "B", val: brk, col: "#ef4444", x: 400 },
        { lbl: "N", val: nitroFrac, col: "#38bdf8", x: 444 },
        { lbl: "R", val: rpmFrac, col: "#a855f7", x: 488 },
      ];
      pBars.forEach((b) => {
        ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
        ctx.fillRect(b.x, 118, 28, 114);
        const fh = 114 * b.val;
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x, 118 + (114 - fh), 28, fh);
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "800 12px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(b.lbl, b.x + 14, 246);
      });

      // Bottom Row: Live Scrolling Telemetry Oscilloscope
      drawTelemetryGraph(16, 264, W - 32, 100);
    } else if (activeSpeedoStyle === "megacar") {
      // 10) MEGACAR 640 DIAL — Non-Linear Dual-Scale 640 km/h Hypercar Master Dial + 0-100/200/300 Splits
      ctx.clearRect(0, 0, W, H);
      const cx = W * 0.5;
      const cy = 186;
      const R = 160;
      const megaMax = unitLabel === "MPH" ? 400 : unitLabel === "KTS" ? 360 : 640;
      const midMark = unitLabel === "MPH" ? 180 : 300;
      // Non-linear scale: 0..300 takes first 55%, 300..640 takes remaining 45% (classic Chiron/Jesko dial!)
      const mapMegaFrac = (v) =>
        v <= midMark ? (v / midMark) * 0.55 : 0.55 + Math.min(1, (v - midMark) / (megaMax - midMark)) * 0.45;

      const bgG = ctx.createRadialGradient(cx, cy - 30, 18, cx, cy, R + 8);
      bgG.addColorStop(0, "#172033");
      bgG.addColorStop(0.82, "#070b14");
      bgG.addColorStop(1, "#02040a");
      ctx.fillStyle = bgG;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

      const accent = (profileStore.guiConfig && profileStore.guiConfig.accentHex) || "#38bdf8";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#334155";
      ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = accent;
      ctx.beginPath(); ctx.arc(cx, cy, R - 8, 0, Math.PI * 2); ctx.stroke();

      const startA = Math.PI * 0.78;
      const endA = Math.PI * 2.22;
      const spanA = endA - startA;

      // Outer Power/RPM halo ring
      ctx.lineCap = "round";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.beginPath(); ctx.arc(cx, cy, R - 18, startA, endA); ctx.stroke();
      if (rpmFrac > 0.01) {
        ctx.strokeStyle = isRedline ? "#ef4444" : accent;
        ctx.beginPath(); ctx.arc(cx, cy, R - 18, startA, startA + spanA * rpmFrac); ctx.stroke();
      }

      // Dual-scale speed markings (0..640 km/h or 0..400 mph)
      const marks = unitLabel === "MPH"
        ? [0, 30, 60, 90, 120, 150, 180, 220, 260, 300, 350, 400]
        : [0, 50, 100, 150, 200, 250, 300, 360, 420, 480, 560, 640];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      marks.forEach((mv) => {
        const f = mapMegaFrac(mv);
        const a = startA + f * spanA;
        const isVmaxZone = mv >= (unitLabel === "MPH" ? 260 : 420);
        ctx.strokeStyle = isVmaxZone ? "#f87171" : "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (R - 44), cy + Math.sin(a) * (R - 44));
        ctx.lineTo(cx + Math.cos(a) * (R - 28), cy + Math.sin(a) * (R - 28));
        ctx.stroke();
        ctx.fillStyle = isVmaxZone ? "#fca5a5" : "#cbd5e1";
        ctx.font = "800 14px ui-monospace, monospace";
        ctx.fillText(String(mv), cx + Math.cos(a) * (R - 60), cy + Math.sin(a) * (R - 60));
      });

      // VMAX KEY Active Pill above center when > 380 km/h
      const vmaxActive = speedMs * 3.6 >= 380;
      ctx.fillStyle = vmaxActive ? "rgba(239, 68, 68, 0.28)" : "rgba(30, 41, 59, 0.65)";
      ctx.strokeStyle = vmaxActive ? "#ef4444" : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx - 56, cy - 68, 112, 22, 11) : ctx.rect(cx - 56, cy - 68, 112, 22);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = vmaxActive ? "#fca5a5" : "#94a3b8";
      ctx.font = "900 11px Segoe UI, sans-serif";
      ctx.fillText(vmaxActive ? "★ VMAX KEY ON ★" : `${powerVal} ${powerUnit} · ${boostBar}B`, cx, cy - 57);

      // Sweeping glowing titanium needle
      const nAng = startA + mapMegaFrac(spd) * spanA;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(nAng);
      ctx.fillStyle = vmaxActive ? "#ef4444" : accent;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-20, -4.5); ctx.lineTo(R - 34, -1.6); ctx.lineTo(R - 34, 1.6); ctx.lineTo(-20, 4.5);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Center digital speed + gear core
      ctx.fillStyle = "#0b1120";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 30px ui-monospace, monospace";
      ctx.fillText(String(spd), cx, cy - 5);
      ctx.fillStyle = accent;
      ctx.font = "800 12px Segoe UI, sans-serif";
      ctx.fillText(`${unitLabel} · G${gear}`, cx, cy + 20);

      // Bottom 0-100 / 0-200 / 0-300 Multi-Milestone Acceleration Strip
      const m1 = unitLabel === "MPH" ? "0-60" : unitLabel === "KTS" ? "0-60k" : "0-100";
      const m2 = unitLabel === "MPH" ? "0-120" : "0-200";
      const m3 = unitLabel === "MPH" ? "0-180" : "0-300";
      const fmtS = (v) => (v !== null ? `${v.toFixed(2)}s` : "--.--");
      ctx.fillStyle = "rgba(8, 12, 22, 0.92)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.26)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(14, H - 56, W - 28, 46, 10) : ctx.rect(14, H - 56, W - 28, 46);
      ctx.fill(); ctx.stroke();

      [
        [m1, fmtS(launchState.lastSec), 98, "#22c55e"],
        [m2, fmtS(launchState.split200), 270, "#38bdf8"],
        [m3, fmtS(launchState.split300), 442, "#f59e0b"],
      ].forEach(([lbl, val, mx, col]) => {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 10.5px Segoe UI, sans-serif";
        ctx.fillText(lbl, mx, H - 41);
        ctx.fillStyle = col;
        ctx.font = "900 16px ui-monospace, monospace";
        ctx.fillText(val, mx, H - 22);
      });
    } else if (activeSpeedoStyle === "dynopro") {
      // 11) DYNO & TORQUE LAB — Live Engine HP/Torque Curve + Gear Ratio Ladder + F/R Wheel-Slip Bars
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#090b10";
      ctx.strokeStyle = "rgba(251, 146, 60, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 14) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill(); ctx.stroke();

      // Header: Speed, Gear, Live Power & Peak Torque
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 46px ui-monospace, monospace";
      ctx.fillText(`${spd}`, 20, 44);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 12px Segoe UI, sans-serif";
      ctx.fillText(`${unitLabel}  ·  GEAR ${gear}  ·  ${rpm} RPM`, 20, 74);

      ctx.textAlign = "right";
      ctx.fillStyle = "#fb923c";
      ctx.font = "900 28px ui-monospace, monospace";
      ctx.fillText(`${powerVal} ${powerUnit}`, W - 20, 40);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.fillText(`BOOST ${boostBar} BAR · NOS ${nitroPct}%`, W - 20, 68);

      // Live Engine Torque (Amber) & Horsepower (Cyan) Dyno Curve Box
      const gx = 18, gy = 94, gw = 330, gh = 166;
      ctx.fillStyle = "#05070c";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.26)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeRect(gx, gy, gw, gh);

      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(gx, gy + (gh * i) / 4); ctx.lineTo(gx + gw, gy + (gh * i) / 4); ctx.stroke();
      }
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const f = i / 40;
        const tq = activeSpec.soundType === "ev" ? 0.92 - f * 0.16 : 0.42 + 0.52 * Math.sin(f * Math.PI * 0.88);
        const px = gx + f * gw;
        const py = gy + gh - 12 - tq * (gh - 28);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const f = i / 40;
        const tq = activeSpec.soundType === "ev" ? 0.92 - f * 0.16 : 0.42 + 0.52 * Math.sin(f * Math.PI * 0.88);
        const hpNorm = Math.min(1, tq * (0.2 + f * 0.95));
        const px = gx + f * gw;
        const py = gy + gh - 12 - hpNorm * (gh - 28);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Live Operating RPM Vertical Line + Glowing HP Dot
      const curX = gx + rpmFrac * gw;
      const curTq = activeSpec.soundType === "ev" ? 0.92 - rpmFrac * 0.16 : 0.42 + 0.52 * Math.sin(rpmFrac * Math.PI * 0.88);
      const curHpY = gy + gh - 12 - Math.min(1, curTq * (0.2 + rpmFrac * 0.95)) * (gh - 28);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(curX, gy); ctx.lineTo(curX, gy + gh); ctx.stroke();
      ctx.fillStyle = isRedline ? "#ef4444" : "#38bdf8";
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(curX, curHpY, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      ctx.textAlign = "left";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.fillStyle = "#38bdf8"; ctx.fillText("— POWER", gx + 8, gy + 14);
      ctx.fillStyle = "#f59e0b"; ctx.fillText("— TORQUE", gx + 76, gy + 14);

      // Right Panel: 6-Gear Ratio Ladder
      const lx = 364, ly = 94, lw = 158, lh = 166;
      ctx.fillStyle = "#05070c";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
      ctx.fillRect(lx, ly, lw, lh); ctx.strokeRect(lx, ly, lw, lh);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.fillText("GEAR RATIO LADDER", lx + 10, ly + 15);
      for (let g = 1; g <= 6; g++) {
        const isAct = String(gear) === String(g);
        const by = ly + 30 + (g - 1) * 22;
        const barW = (lw - 46) * (1.0 - (g - 1) * 0.11);
        ctx.fillStyle = isAct ? "#fb923c" : "#64748b";
        ctx.font = "800 12px ui-monospace, monospace";
        ctx.fillText(`G${g}`, lx + 10, by + 7);
        ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
        ctx.fillRect(lx + 34, by, lw - 44, 14);
        ctx.fillStyle = isAct ? (isRedline ? "#ef4444" : "#fb923c") : "rgba(148, 163, 184, 0.28)";
        ctx.fillRect(lx + 34, by, isAct ? barW * Math.max(0.25, rpmFrac) : barW * 0.5, 14);
      }

      // Bottom: Front vs Rear Wheel-Slip % Bars + 0-100/200/300 Splits
      const drawSlipBar = (label, val, bx, by, bw) => {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`${label} SLIP ${Math.round(val * 100)}%`, bx, by);
        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        ctx.fillRect(bx, by + 8, bw, 14);
        ctx.fillStyle = val > 0.6 ? "#ef4444" : val > 0.3 ? "#f59e0b" : "#22c55e";
        ctx.fillRect(bx, by + 8, bw * val, 14);
      };
      drawSlipBar("FRONT", thermalState.frontSlip, 18, 282, 242);
      drawSlipBar("REAR", thermalState.rearSlip, 280, 282, 242);

      const fmtD = (v) => (v !== null ? `${v.toFixed(2)}s` : "--.--");
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 12px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        `${unitLabel === "MPH" ? "0-60" : "0-100"}: ${fmtD(launchState.lastSec)}   |   ${unitLabel === "MPH" ? "0-120" : "0-200"}: ${fmtD(launchState.split200)}   |   ${unitLabel === "MPH" ? "0-180" : "0-300"}: ${fmtD(launchState.split300)}`,
        W * 0.5,
        348
      );
    } else if (activeSpeedoStyle === "endurance") {
      // 12) ENDURANCE THERMAL — WEC Hypercar Pit-Wall Screen with Live Tire °C, Brake °C & Nitro Sec
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#080b12";
      ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 14) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill(); ctx.stroke();

      // Top WEC Shift Strip
      for (let i = 0; i < 18; i++) {
        const f = i / 17;
        ctx.fillStyle = f <= rpmFrac ? (f > 0.84 ? "#ef4444" : f > 0.62 ? "#facc15" : "#22c55e") : "rgba(51, 65, 85, 0.42)";
        ctx.fillRect(18 + i * 28.2, 16, 23, 12);
      }

      // Left: Speed + Gear + Downforce + Nitro Seconds Remaining
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 56px ui-monospace, monospace";
      ctx.fillText(String(spd), 20, 74);
      ctx.fillStyle = "#facc15";
      ctx.font = "900 44px ui-monospace, monospace";
      ctx.fillText(`G${gear}`, 174, 76);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 12px ui-monospace, monospace";
      const nitroSec = (nitroPct / 24).toFixed(1);
      ctx.fillText(`${unitLabel}  ·  ${rpm} RPM  ·  ERS ${nitroSec}s`, 20, 114);

      // Right: Live Brake Disc Temperature Glow Gauge
      const bTemp = Math.round(thermalState.brakeTemp);
      const bFrac = THREE.MathUtils.clamp((bTemp - 65) / 800, 0, 1);
      const bCol = bTemp > 520 ? "#ef4444" : bTemp > 280 ? "#f97316" : "#38bdf8";
      ctx.fillStyle = "#111827";
      ctx.strokeStyle = bCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(334, 42, 186, 82, 10) : ctx.rect(334, 42, 186, 82);
      ctx.fill(); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 11px Segoe UI, sans-serif";
      ctx.fillText("BRAKE DISC TEMP", 427, 58);
      ctx.fillStyle = bCol;
      ctx.shadowColor = bTemp > 350 ? bCol : "transparent";
      ctx.shadowBlur = bTemp > 350 ? 12 : 0;
      ctx.font = "900 28px ui-monospace, monospace";
      ctx.fillText(`${bTemp}°C`, 427, 86);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fillRect(352, 106, 150, 8);
      ctx.fillStyle = bCol;
      ctx.fillRect(352, 106, 150 * bFrac, 8);

      // Bottom-Left: 4-Wheel Thermal Tire Temperature Map (°C)
      const tempCol = (t) => (t > 98 ? "#ef4444" : t > 82 ? "#f59e0b" : t > 58 ? "#22c55e" : "#38bdf8");
      const tPos = [
        { lbl: "FL", x: 52, y: 170, t: thermalState.tireTemp[0] },
        { lbl: "FR", x: 186, y: 170, t: thermalState.tireTemp[1] },
        { lbl: "RL", x: 52, y: 274, t: thermalState.tireTemp[2] },
        { lbl: "RR", x: 186, y: 274, t: thermalState.tireTemp[3] },
      ];
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.lineWidth = 2;
      ctx.strokeRect(102, 180, 74, 134);
      tPos.forEach((tp) => {
        const tc = tempCol(tp.t);
        ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
        ctx.strokeStyle = tc;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(tp.x - 30, tp.y - 24, 72, 62, 8) : ctx.rect(tp.x - 30, tp.y - 24, 72, 62);
        ctx.fill(); ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(tp.lbl, tp.x + 6, tp.y - 8);
        ctx.fillStyle = tc;
        ctx.font = "900 20px ui-monospace, monospace";
        ctx.fillText(`${Math.round(tp.t)}°`, tp.x + 6, tp.y + 18);
      });

      // Bottom-Right: Live 2D G-Circle + Aero / Slipstream Badges
      drawGForceMeter(368, 224, 62, true);
      ctx.textAlign = "center";
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.fillText(`${totalG.toFixed(2)}G  ·  DF ${car.downforceKg}kg`, 368, 308);

      const flags = [
        { txt: "DRS", on: car.aeroMode === "DRS", col: "#22c55e", y: 168 },
        { txt: "ABK", on: car.aeroMode === "AIRBRK", col: "#f97316", y: 204 },
        { txt: "DRF", on: car.drifting, col: "#f59e0b", y: 240 },
        { txt: "SLP", on: car.drafting, col: "#a855f7", y: 276 },
      ];
      flags.forEach((fl) => {
        ctx.fillStyle = fl.on ? fl.col : "rgba(30, 41, 59, 0.7)";
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(454, fl.y - 13, 66, 26, 6) : ctx.rect(454, fl.y - 13, 66, 26);
        ctx.fill();
        ctx.fillStyle = fl.on ? "#020617" : "#475569";
        ctx.font = "900 12px Segoe UI, sans-serif";
        ctx.fillText(fl.txt, 487, fl.y + 1);
      });
    } else if (activeSpeedoStyle === "holo3d") {
      // 13) HOLOGRAPHIC 3D — Perspective Tilted Arc, Animated Warp Ticks & Mach Shock-Ring
      ctx.clearRect(0, 0, W, H);
      const cx = W * 0.5;
      const cy = 204;
      const accent = (profileStore.guiConfig && profileStore.guiConfig.accentHex) || "#22d3ee";
      const machVal = speedMs / 343;
      const shockOn = speedMs * 3.6 >= 380;

      // Perspective-foreshortened 3D holographic base ellipse rings
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1.0, 0.52);

      // Outer floating warp ring with animated speed ticks
      const phase = (performance.now() * 0.001 * (1 + speedMs * 0.06)) % (Math.PI * 2);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.25)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 224, 0, Math.PI * 2); ctx.stroke();

      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + phase * 0.15;
        const lit = i / 36 <= rpmFrac;
        ctx.strokeStyle = lit ? (isRedline ? "#f43f5e" : accent) : "rgba(148, 163, 184, 0.22)";
        ctx.lineWidth = lit ? 6 : 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 184, Math.sin(a) * 184);
        ctx.lineTo(Math.cos(a) * 212, Math.sin(a) * 212);
        ctx.stroke();
      }

      // Mach shock-wave glowing ring above 380 km/h
      if (shockOn) {
        const pulse = 152 + Math.sin(performance.now() * 0.018) * 12;
        ctx.strokeStyle = "rgba(250, 204, 21, 0.78)";
        ctx.lineWidth = 5;
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.arc(0, 0, pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Inner nitro ring
      ctx.strokeStyle = "rgba(168, 85, 247, 0.24)";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, 140, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#a855f7";
      ctx.beginPath(); ctx.arc(0, 0, 140, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * nitroFrac); ctx.stroke();
      ctx.restore();

      // Floating holographic speed & gear core above the 3D ellipse
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = accent;
      ctx.shadowBlur = 20;
      ctx.font = "900 88px Segoe UI, system-ui, sans-serif";
      ctx.fillText(String(spd), cx, 114);
      ctx.shadowBlur = 0;

      ctx.fillStyle = accent;
      ctx.font = "800 16px ui-monospace, monospace";
      ctx.fillText(`${unitLabel}  ·  GEAR ${gear}  ·  M ${machVal.toFixed(2)}`, cx, 166);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 14px ui-monospace, monospace";
      ctx.fillText(`${rpm} RPM  ·  ${powerVal} ${powerUnit}  ·  ${totalG.toFixed(2)}G`, cx, 214);

      // Floating 0-100 / 200 / 300 chips along bottom
      const fmtH = (v) => (v !== null ? `${v.toFixed(2)}s` : "--.--");
      ctx.fillStyle = "rgba(6, 14, 28, 0.72)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(22, 316, W - 44, 46, 12) : ctx.rect(22, 316, W - 44, 46);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#bae6fd";
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.fillText(
        `${activeSpeedUnit === "MPH" ? "0-60" : activeSpeedUnit === "KTS" ? "0-60k" : "0-100"}: ${fmtH(launchState.lastSec)}   ${activeSpeedUnit === "MPH" ? "0-120" : activeSpeedUnit === "KTS" ? "0-120k" : "0-200"}: ${fmtH(launchState.split200)}   ${activeSpeedUnit === "MPH" ? "0-180" : activeSpeedUnit === "KTS" ? "0-180k" : "0-300"}: ${fmtH(launchState.split300)}`,
        cx,
        339
      );
    } else if (activeSpeedoStyle === "sportint") {
      // 15) SPORT TWIN-GAUGE (CAR · INTERMEDIATE) — Dual Interlocking Speed + Tachometer Dials
      ctx.fillStyle = "#080d18";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 18) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill(); ctx.stroke();

      const drawRingDial = (cx, cy, r, frac, colA, colB, valStr, subStr, ticks, maxTickVal) => {
        const g = ctx.createRadialGradient(cx, cy - 18, 8, cx, cy, r);
        g.addColorStop(0, "#172033");
        g.addColorStop(1, "#060912");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#334155";
        ctx.stroke();

        const sA = Math.PI * 0.78;
        const eA = Math.PI * 2.22;
        const span = eA - sA;
        ctx.lineCap = "round";
        ctx.lineWidth = 11;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
        ctx.beginPath(); ctx.arc(cx, cy, r - 14, sA, eA); ctx.stroke();

        const arcG = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
        arcG.addColorStop(0, colA);
        arcG.addColorStop(1, colB);
        ctx.strokeStyle = arcG;
        ctx.beginPath(); ctx.arc(cx, cy, r - 14, sA, sA + span * frac); ctx.stroke();

        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (let i = 0; i <= ticks; i++) {
          const f = i / ticks;
          const a = sA + span * f;
          ctx.strokeStyle = f > 0.85 ? "#ef4444" : "#94a3b8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * (r - 24), cy + Math.sin(a) * (r - 24));
          ctx.lineTo(cx + Math.cos(a) * (r - 32), cy + Math.sin(a) * (r - 32));
          ctx.stroke();
          ctx.fillStyle = f > 0.85 ? "#fca5a5" : "#cbd5e1";
          ctx.font = "800 10px Segoe UI, sans-serif";
          ctx.fillText(String(Math.round(maxTickVal * f)), cx + Math.cos(a) * (r - 44), cy + Math.sin(a) * (r - 44));
        }

        // Crisp needle
        const na = sA + span * frac;
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(na) * 14, cy - Math.sin(na) * 14);
        ctx.lineTo(cx + Math.cos(na) * (r - 24), cy + Math.sin(na) * (r - 24));
        ctx.stroke();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "900 34px ui-monospace, monospace";
        ctx.fillText(valStr, cx, cy + 18);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(subStr, cx, cy + 44);
      };

      drawRingDial(148, 178, 118, spdFrac, "#38bdf8", "#818cf8", String(spd), unitLabel, 8, maxDispSpd);
      drawRingDial(392, 178, 118, rpmFrac, "#22c55e", isRedline ? "#ef4444" : "#f59e0b", (rpm / 1000).toFixed(1), "x1000 RPM", 8, Math.round(rpmMax / 1000));

      // Center Gear Shield & Nitro Bar
      ctx.fillStyle = isRedline ? "#7f1d1d" : "#0f172a";
      ctx.strokeStyle = isRedline ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(W * 0.5 - 30, 146, 60, 62, 12) : ctx.rect(W * 0.5 - 30, 146, 60, 62);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 32px ui-monospace, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(gear), W * 0.5, 178);

      // Bottom Status Lamps + Nitro bar
      const lamps = [
        { lbl: "ABS", on: car.absActive, col: "#f59e0b" },
        { lbl: "TCS", on: car.tcsActive, col: "#38bdf8" },
        { lbl: "DRIFT", on: car.drifting, col: "#ec4899" },
        { lbl: "DRS", on: car.aeroMode === "DRS", col: "#22c55e" },
      ];
      lamps.forEach((l, idx) => {
        const lx = 30 + idx * 72;
        ctx.fillStyle = l.on ? l.col : "rgba(148,163,184,0.14)";
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(lx, 326, 62, 24, 6) : ctx.rect(lx, 326, 62, 24);
        ctx.fill();
        ctx.fillStyle = l.on ? "#020617" : "#64748b";
        ctx.font = "900 11px Segoe UI, sans-serif";
        ctx.fillText(l.lbl, lx + 31, 338);
      });
      ctx.fillStyle = "rgba(148,163,184,0.18)";
      ctx.fillRect(334, 332, 178, 12);
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(334, 332, 178 * nitroFrac, 12);
      ctx.fillStyle = "#bae6fd";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.textAlign = "right";
      ctx.fillText(`NOS ${nitroPct}%`, 512, 322);
    } else if (activeSpeedoStyle === "rallypro") {
      // 16) WRC RALLY PACE (CAR · PRO) — Stage DDU with Shift Strip, Steering Angle, Grip & Surface Telemetry
      ctx.fillStyle = "#0b0d12";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 14) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill(); ctx.stroke();

      // 16-LED Rally Shift Bar
      for (let i = 0; i < 16; i++) {
        const f = i / 15;
        const lit = f <= rpmFrac;
        ctx.fillStyle = lit ? (f > 0.82 ? "#ef4444" : f > 0.56 ? "#f59e0b" : "#22c55e") : "#1f2937";
        ctx.beginPath();
        ctx.arc(32 + i * 31.6, 28, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Giant Center Gear + Speed & Surface Banner
      ctx.fillStyle = "#181c24";
      ctx.fillRect(20, 52, 146, 152);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 52, 146, 152);
      ctx.fillStyle = "#facc15";
      ctx.font = "900 108px ui-monospace, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(gear), 93, 134);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 76px ui-monospace, monospace";
      ctx.textAlign = "right";
      ctx.fillText(String(spd), 400, 120);
      ctx.fillStyle = "#f59e0b";
      ctx.font = "800 16px Segoe UI, sans-serif";
      ctx.fillText(unitLabel, 400, 166);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.fillText(`${rpm} RPM`, 400, 190);

      // Right G-Force mini meter
      drawGForceMeter(468, 128, 52, true);

      // Live Steering Lock Bar
      ctx.fillStyle = "#141820";
      ctx.fillRect(20, 218, W - 40, 32);
      ctx.strokeStyle = "rgba(148,163,184,0.28)";
      ctx.strokeRect(20, 218, W - 40, 32);
      const stMid = W * 0.5;
      const stPx = -steerNorm * 220;
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(Math.min(stMid, stMid + stPx), 224, Math.abs(stPx), 20);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(stMid - 1.5, 218, 3, 32);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`STEER ${Math.round(-steerNorm * 100)}%`, 28, 235);
      ctx.textAlign = "right";
      ctx.fillText(`SURFACE: ${car.surfaceLabel || "ASPHALT"}`, W - 28, 235);

      // Grip, Wetness, Throttle & Brake horizontal telemetry bars
      const rBars = [
        { lbl: "GRIP", val: THREE.MathUtils.clamp((car.currentGrip || 1.6) / 2.6, 0, 1), col: "#22c55e", txt: `${(car.currentGrip || 1.6).toFixed(2)}μ` },
        { lbl: "WET",  val: THREE.MathUtils.clamp(car.wetUnderCar || 0, 0, 1), col: "#38bdf8", txt: `${Math.round((car.wetUnderCar || 0) * 100)}%` },
        { lbl: "THR",  val: thr, col: "#4ade80", txt: `${Math.round(thr * 100)}%` },
        { lbl: "BRK",  val: brk, col: "#ef4444", txt: `${Math.round(brk * 100)}%` },
      ];
      rBars.forEach((b, idx) => {
        const y = 266 + idx * 25;
        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 11px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.fillText(b.lbl, 24, y + 7);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(72, y, 360, 14);
        ctx.fillStyle = b.col;
        ctx.fillRect(72, y, 360 * b.val, 14);
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "right";
        ctx.fillText(b.txt, W - 24, y + 7);
      });
    } else if (activeSpeedoStyle === "f1expert") {
      // 17) F1 RACE ENGINEER (CAR · EXPERT) — Full Motorsport Telemetry Matrix
      ctx.fillStyle = "#05070e";
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(5, 5, W - 10, H - 10, 14) : ctx.rect(5, 5, W - 10, H - 10);
      ctx.fill(); ctx.stroke();

      // Top 18-LED F1 Shift Strip
      for (let i = 0; i < 18; i++) {
        const f = i / 17;
        const lit = f <= rpmFrac;
        ctx.fillStyle = lit ? (i < 6 ? "#22c55e" : i < 12 ? "#ef4444" : "#3b82f6") : "#1e293b";
        ctx.fillRect(18 + i * 28.2, 16, 22, 11);
      }

      // Left: 4-Corner Tire Thermal + Load Matrix
      const tNames = ["FL", "FR", "RL", "RR"];
      for (let i = 0; i < 4; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const tx = 18 + col * 68;
        const ty = 44 + row * 68;
        const tc = thermalState.tireTemp[i] || 60;
        const heatCol = tc > 102 ? "#ef4444" : tc > 78 ? "#22c55e" : "#38bdf8";
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = heatCol;
        ctx.lineWidth = 2;
        ctx.fillRect(tx, ty, 60, 58);
        ctx.strokeRect(tx, ty, 60, 58);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "800 10px ui-monospace, monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(tNames[i], tx + 30, ty + 14);
        ctx.fillStyle = heatCol;
        ctx.font = "900 14px ui-monospace, monospace";
        ctx.fillText(`${Math.round(tc)}°`, tx + 30, ty + 32);
        const hPct = Math.round((car.tireHealth[i] ?? 1) * 100);
        ctx.fillStyle = hPct <= 20 ? "#ef4444" : hPct <= 45 ? "#f59e0b" : "#94a3b8";
        ctx.font = "800 10px ui-monospace, monospace";
        ctx.fillText(`${hPct}%`, tx + 30, ty + 48);
      }
      ctx.fillStyle = "#fca5a5";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`BRK ${Math.round(thermalState.brakeTemp)}°C`, 18, 194);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`DF ${car.downforceKg || 0} KG`, 18, 212);

      // Center: Giant Gear, Speed, Power, DRS/Airbrake
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(164, 42, 206, 174);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.48)";
      ctx.strokeRect(164, 42, 206, 174);
      ctx.fillStyle = "#facc15";
      ctx.font = "900 66px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(gear), 214, 102);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 50px ui-monospace, monospace";
      ctx.fillText(String(spd), 306, 98);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillText(unitLabel, 306, 132);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 13px ui-monospace, monospace";
      ctx.fillText(`${powerVal} ${powerUnit}  ·  ${boostBar} BAR`, 267, 162);

      const drsOn = car.aeroMode === "DRS";
      const abOn = car.aeroMode === "AIRBRK";
      ctx.fillStyle = drsOn ? "#22c55e" : abOn ? "#ef4444" : "#1e293b";
      ctx.fillRect(176, 180, 86, 26);
      ctx.fillStyle = drsOn || abOn ? "#020617" : "#64748b";
      ctx.font = "900 12px Segoe UI, sans-serif";
      ctx.fillText(abOn ? "AIRBRK" : "DRS", 219, 193);

      ctx.fillStyle = "#0891b2";
      ctx.fillRect(272, 180, 86 * nitroFrac, 26);
      ctx.strokeStyle = "#22d3ee";
      ctx.strokeRect(272, 180, 86, 26);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(`ERS ${nitroPct}%`, 315, 193);

      // Right: G-G Friction Circle + Peak G
      drawGForceMeter(452, 114, 68, true);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${totalG.toFixed(2)}G (PK ${launchState.peakG.toFixed(1)})`, 452, 202);

      // Bottom: Live Scrolling Pedal/Speed Trace + 0-100 / 200 / 300 Splits
      drawTelemetryGraph(18, 228, W - 36, 98);
      const fmtE = (v) => (v !== null ? `${v.toFixed(2)}s` : "--.--");
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 12px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${activeSpeedUnit === "MPH" ? "0-60" : activeSpeedUnit === "KTS" ? "0-60k" : "0-100"}: ${fmtE(launchState.lastSec)}   ${activeSpeedUnit === "MPH" ? "0-120" : activeSpeedUnit === "KTS" ? "0-120k" : "0-200"}: ${fmtE(launchState.split200)}   ${activeSpeedUnit === "MPH" ? "0-180" : activeSpeedUnit === "KTS" ? "0-180k" : "0-300"}: ${fmtE(launchState.split300)}   SLIP: ${Math.round(thermalState.rearSlip * 100)}%`, W * 0.5, 350);
    } else if (activeSpeedoStyle === "airint") {
      // 18) SKYCUB SIX-PACK (AIRPLANE · INTERMEDIATE) — Classic Aviation Airspeed, Horizon & Altimeter Cluster
      const fl = car.flight;
      ctx.fillStyle = "#0b111c";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 16) : ctx.rect(6, 6, W - 12, H - 12);
      ctx.fill(); ctx.stroke();

      // 1) Left Dial: Airspeed Indicator with V-speed color arcs (White Flaps / Green Cruise / Yellow Caution / Red Vne)
      const acx = 98, acy = 148, ar = 78;
      ctx.fillStyle = "#060912";
      ctx.beginPath(); ctx.arc(acx, acy, ar, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 3; ctx.stroke();
      const sA = Math.PI * 0.75, span = Math.PI * 1.5;
      const drawArcSeg = (f0, f1, col) => {
        ctx.strokeStyle = col; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(acx, acy, ar - 10, sA + span * f0, sA + span * f1); ctx.stroke();
      };
      drawArcSeg(0.08, 0.28, "#f8fafc");
      drawArcSeg(0.20, 0.72, "#22c55e");
      drawArcSeg(0.72, 0.90, "#facc15");
      drawArcSeg(0.90, 1.00, "#ef4444");
      const airMax = activeSpec.isAircraft ? Math.ceil((activeSpec.nitroTopSpeed * getSpeedUnitMult(unitLabel)) / 40) * 40 : maxDispSpd;
      const aFrac = THREE.MathUtils.clamp(spd / Math.max(80, airMax), 0, 1);
      const ana = sA + span * aFrac;
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(acx, acy); ctx.lineTo(acx + Math.cos(ana) * (ar - 18), acy + Math.sin(ana) * (ar - 18)); ctx.stroke();
      ctx.fillStyle = "#f8fafc"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "900 22px ui-monospace, monospace";
      ctx.fillText(String(spd), acx, acy + 28);
      ctx.fillStyle = "#94a3b8"; ctx.font = "800 10px Segoe UI, sans-serif";
      ctx.fillText(`IAS ${unitLabel}`, acx, acy - 26);

      // 2) Center Dial: Classic Blue-Sky / Brown-Earth Artificial Horizon
      const hcx = 270, hcy = 148, hr = 82;
      ctx.save();
      ctx.beginPath(); ctx.arc(hcx, hcy, hr, 0, Math.PI * 2); ctx.clip();
      ctx.translate(hcx, hcy);
      ctx.rotate(-(activeSpec.isAircraft ? car.flightRoll : car.roll));
      const pOff = THREE.MathUtils.clamp((activeSpec.isAircraft ? car.flightPitch : car.slopePitch) * 115, -62, 62);
      ctx.fillStyle = "#0284c7"; ctx.fillRect(-130, -130 + pOff, 260, 130);
      ctx.fillStyle = "#78350f"; ctx.fillRect(-130, pOff, 260, 130);
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-110, pOff); ctx.lineTo(110, pOff); ctx.stroke();
      [-28, 28].forEach((py) => {
        ctx.beginPath(); ctx.moveTo(-26, pOff + py); ctx.lineTo(26, pOff + py); ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(hcx, hcy, hr, 0, Math.PI * 2); ctx.stroke();
      // Fixed orange aircraft symbol
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(hcx - 32, hcy); ctx.lineTo(hcx - 10, hcy); ctx.lineTo(hcx, hcy + 8); ctx.lineTo(hcx + 10, hcy); ctx.lineTo(hcx + 32, hcy);
      ctx.stroke();

      // 3) Right Dial: Altimeter + Vertical Speed Readout
      const lcx = 442, lcy = 148, lr = 78;
      ctx.fillStyle = "#060912";
      ctx.beginPath(); ctx.arc(lcx, lcy, lr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 3; ctx.stroke();
      const altHand = -Math.PI * 0.5 + ((car.y % 100) / 100) * Math.PI * 2;
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lcx, lcy); ctx.lineTo(lcx + Math.cos(altHand) * (lr - 16), lcy + Math.sin(altHand) * (lr - 16)); ctx.stroke();
      ctx.fillStyle = "#f8fafc"; ctx.font = "900 22px ui-monospace, monospace";
      ctx.fillText(`${Math.round(car.y)}m`, lcx, lcy + 24);
      ctx.fillStyle = "#94a3b8"; ctx.font = "800 10px Segoe UI, sans-serif";
      ctx.fillText("ALTITUDE", lcx, lcy - 28);
      ctx.fillStyle = fl.vsiMs >= 0 ? "#4ade80" : "#fb923c";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillText(`VSI ${fl.vsiMs >= 0 ? "+" : ""}${Math.round(fl.vsiMs)}m/s`, lcx, lcy + 48);

      // Bottom Aviation Annunciator Strip: Throttle, Flaps (J), Gear (Z), Heading & Stall Lamp
      ctx.fillStyle = "#111827";
      ctx.fillRect(18, 250, W - 36, 108);
      ctx.strokeStyle = "rgba(148,163,184,0.28)";
      ctx.strokeRect(18, 250, W - 36, 108);

      const thrPct = Math.round((activeSpec.isAircraft ? fl.throttleCmd : thr) * 100);
      ctx.fillStyle = "#94a3b8"; ctx.textAlign = "left"; ctx.font = "800 12px ui-monospace, monospace";
      ctx.fillText(`THROTTLE ${thrPct}%`, 32, 274);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(156, 266, 220, 14);
      ctx.fillStyle = thrPct > 100 ? "#f59e0b" : "#38bdf8";
      ctx.fillRect(156, 266, Math.min(220, 220 * (thrPct / 100)), 14);
      ctx.fillStyle = "#e2e8f0"; ctx.textAlign = "right";
      ctx.fillText(`HDG ${String(Math.round(fl.headingDeg) % 360).padStart(3, "0")}°`, W - 32, 274);

      const flLbls = ["UP 0°", "T/O 15°", "LDG 30°"];
      const pills = [
        { lbl: `FLAPS [J]: ${flLbls[fl.flapsStage] || "UP"}`, bg: fl.flapsStage > 0 ? "#0ea5e9" : "#1e293b", fg: fl.flapsStage > 0 ? "#020617" : "#cbd5e1" },
        { lbl: `GEAR [Z]: ${fl.gearDown ? "DOWN" : "UP"}`, bg: fl.gearDown ? "#22c55e" : "#475569", fg: fl.gearDown ? "#020617" : "#f8fafc" },
        { lbl: fl.stallWarning ? "STALL WARN!" : "LIFT OK", bg: fl.stallWarning ? "#ef4444" : "#14532d", fg: "#f8fafc" },
      ];
      pills.forEach((p, idx) => {
        const px = 30 + idx * 164;
        ctx.fillStyle = p.bg;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(px, 304, 152, 34, 8) : ctx.rect(px, 304, 152, 34);
        ctx.fill();
        ctx.fillStyle = p.fg; ctx.textAlign = "center"; ctx.font = "900 12px ui-monospace, monospace";
        ctx.fillText(p.lbl, px + 76, 321);
      });
    } else if (activeSpeedoStyle === "airpro") {
      // 19) GLASS COCKPIT PFD (AIRPLANE · PRO) — Modern Garmin/Airbus Primary Flight Display
      const fl = car.flight;
      ctx.fillStyle = "#040812";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(5, 5, W - 10, H - 10, 14) : ctx.rect(5, 5, W - 10, H - 10);
      ctx.fill(); ctx.stroke();

      // Center Full-Width Attitude Indicator (clipped box)
      const ax = 114, ay = 46, aw = 312, ah = 248;
      const acx = ax + aw * 0.5, acy = ay + ah * 0.5;
      ctx.save();
      ctx.beginPath(); ctx.rect(ax, ay, aw, ah); ctx.clip();
      ctx.translate(acx, acy);
      ctx.rotate(-(activeSpec.isAircraft ? car.flightRoll : car.roll));
      const pShift = THREE.MathUtils.clamp((activeSpec.isAircraft ? car.flightPitch : car.slopePitch) * 185, -105, 105);
      const skyG = ctx.createLinearGradient(0, -240 + pShift, 0, pShift);
      skyG.addColorStop(0, "#0369a1"); skyG.addColorStop(1, "#38bdf8");
      ctx.fillStyle = skyG; ctx.fillRect(-260, -260 + pShift, 520, 260);
      const gndG = ctx.createLinearGradient(0, pShift, 0, 240 + pShift);
      gndG.addColorStop(0, "#92400e"); gndG.addColorStop(1, "#451a03");
      ctx.fillStyle = gndG; ctx.fillRect(-260, pShift, 520, 260);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-240, pShift); ctx.lineTo(240, pShift); ctx.stroke();

      // Pitch ladder every 10°
      ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      [-30, -20, -10, 10, 20, 30].forEach((degL) => {
        const y = pShift - degL * 3.2;
        const wL = degL % 20 === 0 ? 44 : 26;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-wL, y); ctx.lineTo(wL, y); ctx.stroke();
        ctx.textAlign = "right"; ctx.fillText(String(Math.abs(degL)), -wL - 6, y);
        ctx.textAlign = "left"; ctx.fillText(String(Math.abs(degL)), wL + 6, y);
      });
      ctx.restore();

      // Bank arc + pointer & fixed yellow Flight Director chevron
      ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(acx, acy, 106, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke();
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(acx - 42, acy); ctx.lineTo(acx - 14, acy); ctx.lineTo(acx, acy + 10);
      ctx.lineTo(acx + 14, acy); ctx.lineTo(acx + 42, acy);
      ctx.stroke();

      // Left Scrolling Airspeed Tape
      ctx.fillStyle = "rgba(6, 12, 24, 0.9)";
      ctx.fillRect(14, 46, 94, 248);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)"; ctx.lineWidth = 1.6;
      ctx.strokeRect(14, 46, 94, 248);
      const baseS = Math.floor(spd / 20) * 20;
      ctx.fillStyle = "#e2e8f0"; ctx.font = "700 12px ui-monospace, monospace"; ctx.textAlign = "right";
      for (let t = -4; t <= 4; t++) {
        const v = baseS + t * 20;
        if (v < 0) continue;
        const ty = 170 - (v - spd) * 1.4;
        if (ty < 54 || ty > 286) continue;
        ctx.fillText(String(v), 94, ty);
      }
      ctx.fillStyle = "#020617"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.2;
      ctx.fillRect(12, 148, 96, 44); ctx.strokeRect(12, 148, 96, 44);
      ctx.fillStyle = "#f8fafc"; ctx.font = "900 28px ui-monospace, monospace"; ctx.textAlign = "center";
      ctx.fillText(String(spd), 60, 171);
      ctx.fillStyle = "#38bdf8"; ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`IAS ${unitLabel}`, 60, 32);

      // Right Scrolling Altitude Tape + VSI Bar
      ctx.fillStyle = "rgba(6, 12, 24, 0.9)";
      ctx.fillRect(432, 46, 94, 248);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)"; ctx.lineWidth = 1.6;
      ctx.strokeRect(432, 46, 94, 248);
      const altVal = Math.round(car.y);
      const baseA = Math.floor(altVal / 20) * 20;
      ctx.fillStyle = "#e2e8f0"; ctx.font = "700 12px ui-monospace, monospace"; ctx.textAlign = "left";
      for (let t = -4; t <= 4; t++) {
        const v = baseA + t * 20;
        if (v < 0) continue;
        const ty = 170 - (v - altVal) * 1.6;
        if (ty < 54 || ty > 286) continue;
        ctx.fillText(`${v}m`, 444, ty);
      }
      // VSI green/amber trend ribbon on far right edge
      const vsiH = THREE.MathUtils.clamp(fl.vsiMs * 2.6, -108, 108);
      ctx.fillStyle = fl.vsiMs >= 0 ? "#22c55e" : "#f97316";
      ctx.fillRect(518, vsiH >= 0 ? 170 - vsiH : 170, 6, Math.abs(vsiH));

      ctx.fillStyle = "#020617"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.2;
      ctx.fillRect(432, 148, 92, 44); ctx.strokeRect(432, 148, 92, 44);
      ctx.fillStyle = "#f8fafc"; ctx.font = "900 24px ui-monospace, monospace"; ctx.textAlign = "center";
      ctx.fillText(`${altVal}m`, 478, 171);
      ctx.fillStyle = "#38bdf8"; ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`VSI ${fl.vsiMs >= 0 ? "+" : ""}${Math.round(fl.vsiMs)}`, 478, 32);

      // Top Heading Strip
      ctx.fillStyle = "#0f172a"; ctx.fillRect(184, 14, 172, 26);
      ctx.strokeStyle = "#38bdf8"; ctx.strokeRect(184, 14, 172, 26);
      ctx.fillStyle = "#f8fafc"; ctx.font = "900 13px ui-monospace, monospace";
      ctx.fillText(`HDG ${String(Math.round(fl.headingDeg) % 360).padStart(3, "0")}°   M ${fl.mach.toFixed(2)}`, acx, 27);

      // Bottom PFD Status Bar: Flaps, Gear, AoA, G-Load, Stall Alert
      ctx.fillStyle = "#0b1222"; ctx.fillRect(14, 304, W - 28, 62);
      ctx.strokeStyle = fl.stallWarning ? "#ef4444" : "rgba(56,189,248,0.4)"; ctx.strokeRect(14, 304, W - 28, 62);
      ctx.font = "900 12px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText(`FLAPS: ${["UP", "15° T/O", "30° LDG"][fl.flapsStage]}   GEAR: ${fl.gearDown ? "DOWN" : "UP"}`, 26, 325);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(`AOA: ${fl.aoaDeg.toFixed(1)}°   LOAD: ${fl.gLoad.toFixed(1)}G   THR: ${Math.round(fl.throttleCmd * 100)}%`, 26, 349);
      ctx.textAlign = "right";
      ctx.fillStyle = fl.stallWarning ? "#ef4444" : fl.pullUpWarning ? "#f59e0b" : "#22c55e";
      ctx.font = "900 15px ui-monospace, monospace";
      ctx.fillText(fl.stallWarning ? "⚠ STALL!" : fl.pullUpWarning ? "⚠ PULL UP" : fl.mach >= 1.0 ? "MACH 1+" : "FLIGHT OK", W - 26, 336);
    } else if (activeSpeedoStyle === "airexpert") {
      // 20) RAPTOR TACTICAL MFD (AIRPLANE · EXPERT) — 5th-Gen Supersonic Avionics & Velocity Vector HUD
      const fl = car.flight;
      const hudG = fl.stallWarning ? "#ef4444" : fl.mach >= 1.0 ? "#22d3ee" : "#4ade80";
      const hudDim = fl.mach >= 1.0 ? "rgba(34, 211, 238, 0.34)" : "rgba(74, 222, 128, 0.34)";

      ctx.fillStyle = "rgba(2, 12, 14, 0.90)";
      ctx.strokeStyle = hudG;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(5, 5, W - 10, H - 10, 12) : ctx.rect(5, 5, W - 10, H - 10);
      ctx.fill(); ctx.stroke();

      // Top Compass Tape + Heading Box
      const deg = fl.headingDeg || 0;
      ctx.strokeStyle = hudG; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(118, 36); ctx.lineTo(W - 118, 36); ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "800 11px ui-monospace, monospace";
      ctx.fillStyle = hudG;
      const card = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
      for (let off = -60; off <= 60; off += 15) {
        const td = (Math.floor(deg / 15) * 15 + off + 360) % 360;
        const dDiff = td - deg + (td - deg > 180 ? -360 : td - deg < -180 ? 360 : 0);
        const px = W * 0.5 + dDiff * 2.4;
        if (px < 124 || px > W - 124) continue;
        ctx.beginPath(); ctx.moveTo(px, 36); ctx.lineTo(px, 28); ctx.stroke();
        ctx.fillText(card[td] || String(td).padStart(3, "0"), px, 18);
      }
      ctx.fillStyle = "#031b1a"; ctx.fillRect(W * 0.5 - 30, 40, 60, 20);
      ctx.strokeRect(W * 0.5 - 30, 40, 60, 20);
      ctx.fillStyle = hudG; ctx.font = "900 13px ui-monospace, monospace";
      ctx.fillText(`${String(Math.round(deg) % 360).padStart(3, "0")}°`, W * 0.5, 50);

      // Center Pitch Ladder + True Velocity Vector (Flight Path Marker shifted by AoA!)
      const hcx = W * 0.5, hcy = 178;
      ctx.save();
      ctx.beginPath(); ctx.rect(116, 66, W - 232, 220); ctx.clip();
      ctx.translate(hcx, hcy);
      ctx.rotate(-(activeSpec.isAircraft ? car.flightRoll : car.roll));
      const pShift = THREE.MathUtils.clamp((activeSpec.isAircraft ? car.flightPitch : car.slopePitch) * 155, -85, 85);
      ctx.strokeStyle = hudG; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(-98, pShift); ctx.lineTo(-24, pShift); ctx.moveTo(24, pShift); ctx.lineTo(98, pShift); ctx.stroke();
      ctx.strokeStyle = hudDim; ctx.lineWidth = 1.5;
      [-45, -22, 22, 45].forEach((py) => {
        ctx.setLineDash(py > 0 ? [5, 4] : []);
        ctx.beginPath();
        ctx.moveTo(-54, pShift + py); ctx.lineTo(-18, pShift + py);
        ctx.moveTo(18, pShift + py); ctx.lineTo(54, pShift + py);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();

      // Fixed Boresight Cross + Velocity Vector (Flight Path Marker displaced vertically by true AoA!)
      ctx.strokeStyle = hudDim; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hcx - 10, hcy); ctx.lineTo(hcx + 10, hcy); ctx.moveTo(hcx, hcy - 10); ctx.lineTo(hcx, hcy + 10); ctx.stroke();
      const vvY = THREE.MathUtils.clamp(hcy + fl.aoaDeg * 2.8, 86, 266);
      ctx.strokeStyle = hudG; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(hcx, vvY, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hcx - 24, vvY); ctx.lineTo(hcx - 9, vvY);
      ctx.moveTo(hcx + 9, vvY); ctx.lineTo(hcx + 24, vvY);
      ctx.moveTo(hcx, vvY - 9); ctx.lineTo(hcx, vvY - 19);
      ctx.stroke();

      // Left Column: Speed Box + Mach + Live AoA Bracket & G-Load Bar
      ctx.fillStyle = "#031b1a"; ctx.strokeStyle = hudG; ctx.lineWidth = 2;
      ctx.fillRect(14, 70, 92, 46); ctx.strokeRect(14, 70, 92, 46);
      ctx.fillStyle = hudG; ctx.font = "900 28px ui-monospace, monospace";
      ctx.fillText(String(spd), 60, 91);
      ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`${unitLabel} · ${Math.round(fl.iasKt)}KT`, 60, 108);

      ctx.fillStyle = hudG; ctx.font = "900 14px ui-monospace, monospace"; ctx.textAlign = "left";
      ctx.fillText(`M ${fl.mach.toFixed(2)}`, 16, 136);
      ctx.fillStyle = fl.gLoad > 5.5 ? "#f59e0b" : hudG;
      ctx.fillText(`${fl.gLoad.toFixed(1)}G`, 16, 158);
      ctx.fillStyle = hudDim; ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`PK ${fl.peakG.toFixed(1)}G`, 16, 174);

      // Vertical AoA Gauge Bracket (0°..25°)
      ctx.strokeStyle = hudDim; ctx.strokeRect(16, 190, 22, 92);
      const aoaFrac = THREE.MathUtils.clamp((fl.aoaDeg + 5) / 30, 0, 1);
      ctx.fillStyle = fl.stallWarning ? "#ef4444" : fl.aoaDeg > 13 ? "#f59e0b" : hudG;
      ctx.fillRect(19, 280 - aoaFrac * 86, 16, aoaFrac * 86);
      ctx.fillStyle = hudG; ctx.font = "900 12px ui-monospace, monospace";
      ctx.fillText(`α ${fl.aoaDeg.toFixed(1)}°`, 44, 212);
      ctx.fillStyle = hudDim; ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`GE ${Math.round(fl.groundEffect * 100)}%`, 44, 232);
      ctx.fillText(`P ${Math.round(fl.pitchDeg)}°`, 44, 250);
      ctx.fillText(`R ${Math.round(fl.rollDeg)}°`, 44, 268);

      // Right Column: Radar Altimeter (MSL/AGL), VSI & Engine N1/AB Bar
      ctx.fillStyle = "#031b1a"; ctx.strokeStyle = hudG; ctx.lineWidth = 2;
      ctx.fillRect(W - 106, 70, 92, 46); ctx.strokeRect(W - 106, 70, 92, 46);
      ctx.fillStyle = hudG; ctx.textAlign = "center"; ctx.font = "900 24px ui-monospace, monospace";
      ctx.fillText(`${Math.round(fl.altM)}m`, W - 60, 90);
      ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`AGL ${Math.round(fl.altAglM)}m`, W - 60, 108);

      ctx.textAlign = "right"; ctx.font = "800 12px ui-monospace, monospace";
      ctx.fillStyle = fl.vsiMs >= 0 ? hudG : "#fb923c";
      ctx.fillText(`${fl.vsiMs >= 0 ? "+" : ""}${Math.round(fl.vsiMs)} M/S`, W - 16, 136);
      ctx.fillStyle = hudDim; ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(`${Math.round(fl.vsiFpm)} FPM`, W - 16, 152);
      ctx.fillText(`${Math.round(fl.altFt)} FT`, W - 16, 168);

      // Engine N1 / Afterburner Vertical Column
      ctx.strokeStyle = hudDim; ctx.strokeRect(W - 42, 186, 24, 96);
      const abFrac = THREE.MathUtils.clamp(fl.throttleCmd / 1.15, 0, 1);
      ctx.fillStyle = fl.throttleCmd > 1.0 ? "#f59e0b" : hudG;
      ctx.fillRect(W - 39, 280 - abFrac * 90, 18, abFrac * 90);
      ctx.fillStyle = hudG; ctx.font = "900 11px ui-monospace, monospace";
      ctx.fillText(fl.throttleCmd > 1.0 ? "AB" : `N1`, W - 48, 210);
      ctx.fillText(`${Math.round(fl.throttleCmd * 100)}%`, W - 48, 228);
      ctx.fillText(`NOS`, W - 48, 250);
      ctx.fillText(`${nitroPct}%`, W - 48, 268);

      // Bottom Tactical Master Annunciator Matrix
      const tags = [
        { txt: `FLP ${["0°", "15°", "30°"][fl.flapsStage]}`, on: fl.flapsStage > 0, col: "#38bdf8" },
        { txt: fl.gearDown ? "GEAR DN" : "GEAR UP", on: fl.gearDown, col: "#22c55e" },
        { txt: car.aeroMode === "AIRBRK" ? "SPD BRK" : "BRK IN", on: car.aeroMode === "AIRBRK", col: "#f59e0b" },
        { txt: fl.stallWarning ? "STALL!" : fl.pullUpWarning ? "PULL UP!" : fl.mach >= 1.0 ? "SUPERSONIC" : "SYSTEMS OK", on: fl.stallWarning || fl.pullUpWarning || fl.mach >= 1.0, col: fl.stallWarning || fl.pullUpWarning ? "#ef4444" : "#22d3ee" },
      ];
      tags.forEach((t, i) => {
        const bx = 14 + i * 129;
        ctx.fillStyle = t.on ? t.col : "rgba(15, 23, 42, 0.8)";
        ctx.strokeStyle = t.on ? t.col : hudDim;
        ctx.lineWidth = 1.4;
        ctx.fillRect(bx, 316, 122, 40);
        ctx.strokeRect(bx, 316, 122, 40);
        ctx.fillStyle = t.on ? "#020617" : hudG;
        ctx.textAlign = "center"; ctx.font = "900 12px ui-monospace, monospace";
        ctx.fillText(t.txt, bx + 61, 336);
      });
    }
  }

  const speedEl = document.getElementById("speed-value");
  const gearEl = document.getElementById("gear-value");
  const rpmFill = document.getElementById("rpm-fill");
  const rpmText = document.getElementById("rpm-text");
  const nitroFill = document.getElementById("nitro-fill");
  const nitroText = document.getElementById("nitro-text");
  const wetnessFill = document.getElementById("wetness-fill");
  const wetnessText = document.getElementById("wetness-text");
  const wetnessTrendEl = document.getElementById("wetness-trend");
  const coordsEl = document.getElementById("coords-display");
  const zoneEl = document.getElementById("status-zone");
  const surfacePill = document.getElementById("surface-pill");
  const gripReadout = document.getElementById("grip-readout");
  const badgeAbs = document.getElementById("badge-abs");
  const badgeDrift = document.getElementById("badge-drift");
  const badgeTcs = document.getElementById("badge-tcs");
  const badgeAero = document.getElementById("badge-aero");
  const badgeDraft = document.getElementById("badge-draft");
  const aeroDfText = document.getElementById("aero-df-text");
  const odoValueEl = document.getElementById("odo-value");
  const dirtPillEl = document.getElementById("dirt-pill");
  const tireHealthRowEl = document.getElementById("tire-health-row");
  const tireHealthFillEl = document.getElementById("tire-health-fill");
  const tireHealthTextEl = document.getElementById("tire-health-text");
  const tireCompoundTagEl = document.getElementById("tire-compound-tag");
  const tireHudDotEl = document.getElementById("tire-hud-dot");
  const tireDegBadgeEl = document.getElementById("tire-deg-badge");
  const tireMiniEls = ["tire-mini-fl", "tire-mini-fr", "tire-mini-rl", "tire-mini-rr"].map((id) => document.getElementById(id));

  const minimapCanvas = document.getElementById("minimap");
  const mapCtx = minimapCanvas.getContext("2d");
  const MAP_CSS_SIZE = 196;
  const MAP_DPR = 2;
  minimapCanvas.width = MAP_CSS_SIZE * MAP_DPR;
  minimapCanvas.height = MAP_CSS_SIZE * MAP_DPR;

  const minimapSeaGrad = mapCtx.createRadialGradient(
    MAP_CSS_SIZE * 0.5, MAP_CSS_SIZE * 0.5, 10,
    MAP_CSS_SIZE * 0.5, MAP_CSS_SIZE * 0.5, MAP_CSS_SIZE * 0.72
  );
  minimapSeaGrad.addColorStop(0, "#0b3b5c");
  minimapSeaGrad.addColorStop(1, "#061e33");

  const minimapConeGrad = mapCtx.createRadialGradient(0, 0, 2, 0, -14, 24);
  minimapConeGrad.addColorStop(0, "rgba(56, 189, 248, 0.36)");
  minimapConeGrad.addColorStop(1, "rgba(56, 189, 248, 0.0)");

  const _visRoads = [];
  const _visBucketCity = [];
  const _visBucketHwy = [];
  const _visBucketTun = [];
  const _visBucketVia = [];
  const _visBucketBr = [];
  const _visBucketCir = [];
  const _visBucketDirt = [];
  const _visBucketSnow = [];
  const _visBucketCobble = [];
  const _visBucketConc = [];
  const _visBucketHK = [];

  function signalColorHex(state) {
    return state === "GREEN" ? "#22c55e" : state === "YELLOW" ? "#facc15" : "#ef4444";
  }

  function drawMinimap() {
    const w = MAP_CSS_SIZE;
    const h = MAP_CSS_SIZE;
    const scale = 0.165;

    mapCtx.setTransform(MAP_DPR, 0, 0, MAP_DPR, 0, 0);
    mapCtx.clearRect(0, 0, w, h);

    // Rich ocean gradient backdrop
    mapCtx.fillStyle = minimapSeaGrad;
    mapCtx.fillRect(0, 0, w, h);

    mapCtx.save();
    mapCtx.translate(w / 2, h / 2);

    // 1) City Islands with crisp coastal outline
    for (let i = 0; i < ISLANDS.length; i++) {
      const isl = ISLANDS[i];
      const ix = (isl.minX - car.x) * scale;
      const iz = (isl.minZ - car.z) * scale;
      const iw = (isl.maxX - isl.minX) * scale;
      const id = (isl.maxZ - isl.minZ) * scale;
      mapCtx.fillStyle =
        isl.id === "palm" ? "#1c3b30"
          : isl.id === "pinecrest" ? "#152b24"
          : isl.id === "kuroshio" ? "#1b1533"
          : isl.id === "solara" ? "#292d22"
          : isl.id === "apexia" ? "#121f38"
          : isl.id === "redrock" ? "#3b2219"
          : isl.id === "glacier" ? "#243a4d"
          : isl.id === "portwest" ? "#192633"
          : isl.id === "aeroport" ? "#1a2433"
          : isl.id === "emerald" ? "#1c3d2d"
          : isl.id === "obsidian" ? "#231f28"
          : isl.id === "hk_kowloon" ? "#272e3a"
          : (isl.id === "hk_island" || isl.id === "hk_lantau" || isl.id === "hk_nt") ? "#1b3329"
          : "#111b2e";
      mapCtx.fillRect(ix, iz, iw, id);
      mapCtx.strokeStyle = "rgba(125, 211, 252, 0.25)";
      mapCtx.lineWidth = 1;
      mapCtx.strokeRect(ix, iz, iw, id);

      if (isl.hole) {
        mapCtx.fillStyle = "#063b5c";
        mapCtx.fillRect(
          (isl.hole.minX - car.x) * scale,
          (isl.hole.minZ - car.z) * scale,
          (isl.hole.maxX - isl.hole.minX) * scale,
          (isl.hole.maxZ - isl.hole.minZ) * scale
        );
      }
    }

    mapCtx.fillStyle = "rgba(71, 85, 105, 0.52)";
    mapCtx.fillRect((-290 - car.x) * scale, (-870 - car.z) * scale, 580 * scale, 520 * scale);

    // 2) Batched 2-pass vector roads (grouped casings + 6 grouped surface paths)
    mapCtx.lineCap = "round";
    const roadViewRange = (w * 0.65) / scale;
    _visRoads.length = 0;
    _visBucketCity.length = 0;
    _visBucketHwy.length = 0;
    _visBucketTun.length = 0;
    _visBucketVia.length = 0;
    _visBucketBr.length = 0;
    _visBucketCir.length = 0;
    _visBucketDirt.length = 0;
    _visBucketSnow.length = 0;
    _visBucketCobble.length = 0;
    _visBucketConc.length = 0;
    _visBucketHK.length = 0;

    for (let i = 0; i < world.roadSegments.length; i++) {
      const s = world.roadSegments[i];
      if (
        (s.x1 < car.x - roadViewRange && s.x2 < car.x - roadViewRange) ||
        (s.x1 > car.x + roadViewRange && s.x2 > car.x + roadViewRange) ||
        (s.z1 < car.z - roadViewRange && s.z2 < car.z - roadViewRange) ||
        (s.z1 > car.z + roadViewRange && s.z2 > car.z + roadViewRange)
      ) {
        continue;
      }
      _visRoads.push(s);
      if (s.kind === "circuit") _visBucketCir.push(s);
      else if (s.kind === "bridge") _visBucketBr.push(s);
      else if (s.kind === "viaduct") _visBucketVia.push(s);
      else if (s.kind === "tunnel" || s.kind === "underpass") _visBucketTun.push(s);
      else if (s.kind === "dirt") _visBucketDirt.push(s);
      else if (s.kind === "snow") _visBucketSnow.push(s);
      else if (s.kind === "cobble" || s.kind === "boardwalk") _visBucketCobble.push(s);
      else if (s.kind === "concrete") _visBucketConc.push(s);
      else if (s.kind === "hk") _visBucketHK.push(s);
      else if (s.kind === "highway") _visBucketHwy.push(s);
      else _visBucketCity.push(s);
    }

    // Outer sidewalk/curb border pass (2 batched paths: city width vs highway width)
    mapCtx.strokeStyle = "rgba(203, 213, 225, 0.22)";
    for (let pass = 0; pass < 2; pass++) {
      const widePass = pass === 1;
      mapCtx.lineWidth = Math.max(3.6, (widePass ? 22 : 16) * scale + 1.5);
      mapCtx.beginPath();
      let any = false;
      for (let i = 0; i < _visRoads.length; i++) {
        const s = _visRoads[i];
        if ((s.w >= 20) !== widePass) continue;
        any = true;
        mapCtx.moveTo((s.x1 - car.x) * scale, (s.z1 - car.z) * scale);
        mapCtx.lineTo((s.x2 - car.x) * scale, (s.z2 - car.z) * scale);
      }
      if (any) mapCtx.stroke();
    }

    // Inner road surface pass (6 batched category paths)
    const strokeBucket = (bucket, color, width) => {
      if (!bucket.length) return;
      mapCtx.strokeStyle = color;
      mapCtx.lineWidth = Math.max(2.1, width * scale);
      mapCtx.beginPath();
      for (let i = 0; i < bucket.length; i++) {
        const s = bucket[i];
        mapCtx.moveTo((s.x1 - car.x) * scale, (s.z1 - car.z) * scale);
        mapCtx.lineTo((s.x2 - car.x) * scale, (s.z2 - car.z) * scale);
      }
      mapCtx.stroke();
    };
    strokeBucket(_visBucketCity, "#3b475c", 16);
    strokeBucket(_visBucketTun, "#a855f7", 16);
    strokeBucket(_visBucketHwy, "#64748b", 22);
    strokeBucket(_visBucketVia, "#38bdf8", 22);
    strokeBucket(_visBucketDirt, "#b87440", 16);
    strokeBucket(_visBucketSnow, "#93c5fd", 20);
    strokeBucket(_visBucketCobble, "#c8a97e", 16);
    strokeBucket(_visBucketConc, "#94a3b8", 26);
    strokeBucket(_visBucketHK, "#eab308", 18);
    strokeBucket(_visBucketBr, "#f97316", 22);
    strokeBucket(_visBucketCir, "#ef4444", 22);

    // 3) Crisp buildings
    mapCtx.fillStyle = "rgba(148, 163, 184, 0.38)";
    const viewRange = (w * 0.62) / scale;
    for (let i = 0; i < world.minimapBuildings.length; i++) {
      const b = world.minimapBuildings[i];
      if (Math.abs(b.x - car.x) > viewRange || Math.abs(b.z - car.z) > viewRange) continue;
      mapCtx.fillRect((b.minX - car.x) * scale, (b.minZ - car.z) * scale, b.w * scale, b.d * scale);
    }

    // 4) Live traffic signals
    if (world.trafficLights) {
      for (let i = 0; i < world.trafficLights.length; i++) {
        const tl = world.trafficLights[i];
        const lx = (tl.x - car.x) * scale;
        const lz = (tl.z - car.z) * scale;
        if (Math.abs(lx) > w * 0.55 || Math.abs(lz) > h * 0.55) continue;
        mapCtx.fillStyle = signalColorHex(tl.nsState);
        mapCtx.fillRect(lx - 1.1, lz - 3.8, 2.2, 7.6);
        mapCtx.fillStyle = signalColorHex(tl.ewState);
        mapCtx.fillRect(lx - 3.8, lz - 1.1, 7.6, 2.2);
      }
    }

    // 5) Stunt ramps
    mapCtx.fillStyle = "#fb923c";
    for (let i = 0; i < world.ramps.length; i++) {
      const r = world.ramps[i];
      mapCtx.fillRect((r.x - car.x) * scale - 2.5, (r.z - car.z) * scale - 2.5, 5, 5);
    }

    // 6) AI traffic & boats
    if (trafficEnabled) {
      mapCtx.fillStyle = "#fde047";
      for (let i = 0; i < world.trafficCars.length; i++) {
        const ai = world.trafficCars[i];
        const tx = (ai.x - car.x) * scale;
        const tz = (ai.z - car.z) * scale;
        if (Math.abs(tx) > w * 0.55 || Math.abs(tz) > h * 0.55) continue;
        mapCtx.beginPath();
        mapCtx.arc(tx, tz, 1.8, 0, Math.PI * 2);
        mapCtx.fill();
      }

      mapCtx.fillStyle = "#e0f2fe";
      for (let i = 0; i < world.boats.length; i++) {
        const b = world.boats[i];
        const bx = (b.x - car.x) * scale;
        const bz = (b.z - car.z) * scale;
        if (Math.abs(bx) > w * 0.55 || Math.abs(bz) > h * 0.55) continue;
        mapCtx.beginPath();
        mapCtx.arc(bx, bz, b.kind === "ship" ? 3.2 : 2.1, 0, Math.PI * 2);
        mapCtx.fill();
      }
    }

    // 6B) World Tire Garages (amber pit icons on minimap)
    if (world.tireGarageZones) {
      for (let i = 0; i < world.tireGarageZones.length; i++) {
        const tg = world.tireGarageZones[i];
        const gx = (tg.x - car.x) * scale;
        const gz = (tg.z - car.z) * scale;
        if (Math.abs(gx) > w * 0.65 || Math.abs(gz) > h * 0.65) continue;
        mapCtx.fillStyle = "#f59e0b";
        mapCtx.strokeStyle = "#ffffff";
        mapCtx.lineWidth = 1.2;
        mapCtx.fillRect(gx - 3.5, gz - 3.5, 7, 7);
        mapCtx.strokeRect(gx - 3.5, gz - 3.5, 7, 7);
      }
    }

    // 7) Active GPS route line
    if (gpsDest && gpsPath.length > 0) {
      mapCtx.strokeStyle = "#10b981";
      mapCtx.lineWidth = 3.0;
      mapCtx.lineJoin = "round";
      mapCtx.beginPath();
      mapCtx.moveTo(0, 0);
      for (let i = 0; i < gpsPath.length; i++) {
        mapCtx.lineTo((gpsPath[i].x - car.x) * scale, (gpsPath[i].z - car.z) * scale);
      }
      mapCtx.stroke();

      const dx = (gpsDest.x - car.x) * scale;
      const dz = (gpsDest.z - car.z) * scale;
      mapCtx.fillStyle = "#10b981";
      mapCtx.strokeStyle = "#ffffff";
      mapCtx.lineWidth = 1.5;
      mapCtx.beginPath();
      mapCtx.arc(dx, dz, 4.2, 0, Math.PI * 2);
      mapCtx.fill();
      mapCtx.stroke();
    }

    // 8) Player heading cone + crisp outlined arrow
    mapCtx.rotate(-car.heading);
    mapCtx.fillStyle = minimapConeGrad;
    mapCtx.beginPath();
    mapCtx.moveTo(0, 0);
    mapCtx.arc(0, 0, 24, -Math.PI * 0.72, -Math.PI * 0.28);
    mapCtx.closePath();
    mapCtx.fill();

    mapCtx.fillStyle = "#38bdf8";
    mapCtx.strokeStyle = "#ffffff";
    mapCtx.lineWidth = 1.4;
    mapCtx.beginPath();
    mapCtx.moveTo(0, -8.5);
    mapCtx.lineTo(5.8, 6);
    mapCtx.lineTo(0, 3);
    mapCtx.lineTo(-5.8, 6);
    mapCtx.closePath();
    mapCtx.fill();
    mapCtx.stroke();

    mapCtx.restore();

    // Subtle North compass badge
    mapCtx.fillStyle = "rgba(10, 15, 28, 0.72)";
    mapCtx.beginPath();
    mapCtx.arc(w - 14, 14, 9, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.fillStyle = "#f87171";
    mapCtx.font = "bold 9px Segoe UI, sans-serif";
    mapCtx.textAlign = "center";
    mapCtx.textBaseline = "middle";
    mapCtx.fillText("N", w - 14, 14.5);
  }

  const hudCache = {
    speed: -1,
    gear: "",
    rpm: -1,
    nitro: -1,
    wetPct: -1,
    trend: "",
    surface: "",
    grip: -1,
    zone: "",
    aeroMode: "",
    dfKg: -1,
    coords: "",
    odo: "",
    dirt: "",
  };

  function updateHUD(vLong) {
    const unitMult = getSpeedUnitMult(activeSpeedUnit);
    const spd = Math.round(Math.abs(vLong) * unitMult);
    if (spd !== hudCache.speed) {
      hudCache.speed = spd;
      speedEl.textContent = spd;
    }
    if (car.gear !== hudCache.gear) {
      hudCache.gear = car.gear;
      gearEl.textContent = car.gear;
    }

    const rpmMax = activeSpec.soundType === "ev" ? 15000 : 8000;
    const rpm = Math.round(car.rpm / 25) * 25;
    if (rpm !== hudCache.rpm) {
      hudCache.rpm = rpm;
      rpmText.textContent = rpm;
      rpmFill.style.width = `${Math.min(100, (rpm / rpmMax) * 100)}%`;
    }

    const nitroInt = Math.round(car.nitro);
    if (nitroInt !== hudCache.nitro) {
      hudCache.nitro = nitroInt;
      nitroFill.style.width = `${nitroInt}%`;
      nitroText.textContent = `${nitroInt}%`;
    }

    const _hudPaused = garageOpen || mapOpen || speedoOpen || guiOpen || hudEditMode || pitOpen;
    if (!_hudPaused) sampleAdvancedTelemetry(vLong, spd);
    if (activeSpeedoStyle !== "modern") {
      const isAdv = ADVANCED_SPEEDO_SET.has(activeSpeedoStyle);
      const sKey = `${activeSpeedoStyle}:${activeSpeedUnit}:${spd}:${rpm}:${car.gear}:${nitroInt}:${car.aeroMode}:${car.drifting}:${car.absActive}:${car.tcsActive}:${Math.round(car.downforceKg || 0)}`;
      if (
        speedoNeedsRedraw ||
        (isAdv && frameCounter % 2 === 0) ||
        sKey !== lastSpeedoKey ||
        (activeSpeedoStyle === "f1" && rpm / rpmMax >= 0.85)
      ) {
        speedoNeedsRedraw = false;
        lastSpeedoKey = sKey;
        drawCustomSpeedometer(spd, activeSpeedUnit, rpm, rpmMax, car.gear, nitroInt);
      }
    }

    if (frameCounter % 4 === 0) {
      const displayWet = moistureTrend === "PUDDLES" ? puddleLevel : Math.max(roadMoisture, puddleLevel * 0.6);
      const wetPct = Math.round(displayWet * 100);
      if (wetPct !== hudCache.wetPct) {
        hudCache.wetPct = wetPct;
        wetnessFill.style.width = `${wetPct}%`;
        wetnessText.textContent = `${wetPct}%`;
      }
      if (moistureTrend !== hudCache.trend) {
        hudCache.trend = moistureTrend;
        wetnessTrendEl.textContent = moistureTrend;
        wetnessTrendEl.className =
          moistureTrend === "WETTING" || moistureTrend === "POOLING" || moistureTrend === "WET" || moistureTrend === "PUDDLES"
            ? "trend-tag wetting"
            : moistureTrend === "DRYING"
            ? "trend-tag drying"
            : "trend-tag";
      }

      badgeAbs.classList.toggle("active-abs", car.absActive);
      badgeDrift.classList.toggle("active-drift", car.drifting);
      badgeTcs.classList.toggle("active-tcs", car.tcsActive);

      if (badgeAero && car.aeroMode !== hudCache.aeroMode) {
        hudCache.aeroMode = car.aeroMode;
        badgeAero.textContent = car.aeroMode === "AIRBRK" ? "AIRBRK" : "DRS";
        badgeAero.classList.toggle("active-drs", car.aeroMode === "DRS");
        badgeAero.classList.toggle("active-airbrk", car.aeroMode === "AIRBRK");
      }
      if (badgeDraft) badgeDraft.classList.toggle("active-draft", car.drafting);
      if (aeroDfText && car.downforceKg !== hudCache.dfKg) {
        hudCache.dfKg = car.downforceKg;
        aeroDfText.textContent = `${car.downforceKg} kg`;
      }

      if (odoValueEl) {
        const odoStr = `ODO ${getCarProfile(activeCarId).odometerKm.toFixed(1)} km`;
        if (odoStr !== hudCache.odo) {
          hudCache.odo = odoStr;
          odoValueEl.textContent = odoStr;
        }
      }
      if (tireHealthRowEl) {
        const showTires = !activeSpec.isAircraft;
        tireHealthRowEl.classList.toggle("hidden", !showTires);
        if (showTires) {
          const avgH = Math.round(((car.tireHealth[0] + car.tireHealth[1] + car.tireHealth[2] + car.tireHealth[3]) * 25));
          const minH = Math.round(Math.min(car.tireHealth[0], car.tireHealth[1], car.tireHealth[2], car.tireHealth[3]) * 100);
          const tc = TIRE_COMPOUNDS[profileStore.tireCompound] || TIRE_COMPOUNDS.medium;
          if (tireCompoundTagEl) {
            tireCompoundTagEl.textContent = tc.short;
            tireCompoundTagEl.style.color = tc.color;
          }
          if (tireHudDotEl) tireHudDotEl.style.background = tc.color;
          if (tireDegBadgeEl) {
            tireDegBadgeEl.textContent = profileStore.tireDegEnabled ? `DEG ${profileStore.tireDegRate || 1}x` : "DEG OFF";
            tireDegBadgeEl.classList.toggle("deg-off", !profileStore.tireDegEnabled);
          }
          if (tireHealthFillEl) {
            tireHealthFillEl.style.width = `${profileStore.tireDegEnabled ? avgH : 100}%`;
            tireHealthFillEl.style.background = !profileStore.tireDegEnabled
              ? "#38bdf8"
              : minH <= 20
              ? "#ef4444"
              : minH <= 45
              ? "#f59e0b"
              : "#22c55e";
          }
          if (tireHealthTextEl) {
            tireHealthTextEl.textContent = profileStore.tireDegEnabled ? (minH <= 18 ? `${minH}% PIT!` : `${avgH}%`) : "100%";
          }
          for (let ti = 0; ti < 4; ti++) {
            const mEl = tireMiniEls[ti];
            if (!mEl) continue;
            const pct = profileStore.tireDegEnabled ? Math.round((car.tireHealth[ti] ?? 1) * 100) : 100;
            mEl.style.width = `${pct}%`;
            mEl.style.background = !profileStore.tireDegEnabled ? "#38bdf8" : pct <= 20 ? "#ef4444" : pct <= 45 ? "#f59e0b" : "#22c55e";
          }
        }
      }
      if (dirtPillEl) {
        const dPct = Math.round(car.dirtLevel * 100);
        const dCls = car.washing ? "washing" : dPct >= 55 ? "muddy" : dPct >= 12 ? "dusty" : "clean";
        const dTxt = car.washing ? `WASHING ${dPct}%` : dPct >= 55 ? `MUDDY ${dPct}%` : dPct >= 12 ? `DUSTY ${dPct}%` : "CLEAN";
        const dKey = `${dCls}:${dTxt}`;
        if (dKey !== hudCache.dirt) {
          hudCache.dirt = dKey;
          dirtPillEl.textContent = dTxt;
          dirtPillEl.className = `dirt-pill ${dCls}`;
        }
      }

      const coordsStr = `X: ${Math.round(car.x)} | Z: ${Math.round(car.z)} | ALT: ${Math.round(car.y)}m`;
      if (coordsStr !== hudCache.coords) {
        hudCache.coords = coordsStr;
        coordsEl.textContent = coordsStr;
      }

      if (car.surfaceLabel !== hudCache.surface) {
        hudCache.surface = car.surfaceLabel;
        surfacePill.textContent = car.surfaceLabel;
        surfacePill.className = `surface-pill ${car.surfaceClass}`;
      }
      const gripPct = Math.round(Math.min(140, (car.currentGrip / 1.9) * 100));
      if (gripPct !== hudCache.grip) {
        hudCache.grip = gripPct;
        gripReadout.textContent = `GRIP ${gripPct}%`;
      }

      const zName = world.getZoneName(car.x, car.z, car.y);
      if (zName !== hudCache.zone) {
        hudCache.zone = zName;
        zoneEl.textContent = zName;
      }

      if (!profileStore.guiConfig || !profileStore.guiConfig.vis || profileStore.guiConfig.vis.minimap !== false) drawMinimap();
      if (mapOpen) drawFullMap();
    }
  }

  // =========================================================================
  // 10. BUTTONS, RESIZE & FXAA + BLOOM POST-PROCESSED MAIN LOOP
  // =========================================================================
  function bindButton(id, handler) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", (e) => {
      e.currentTarget.blur();
      handler();
    });
  }

  bindButton("btn-map", () => toggleMap());
  bindButton("btn-garage", () => toggleGarage());
  bindButton("btn-siren", toggleSiren);
  // Auto-create FPS counter & Higher FPS Mode button if index.html didn't include them yet
  (function ensureFpsHudElements() {
    const bar = document.querySelector(".controls-bar") || document.querySelector(".toolbar");
    if (!bar) return;
    if (!document.getElementById("btn-fps")) {
      const boostBtn = document.createElement("button");
      boostBtn.id = "btn-fps";
      boostBtn.className = "hud-btn active";
      boostBtn.title = "Higher FPS Mode: OFF / AUTO 60 / MAX [B]";
      boostBtn.innerHTML = 'BOOST: <span id="fps-mode-label">AUTO</span>';
      bar.prepend(boostBtn);
    }
    if (!document.getElementById("fps-badge")) {
      const fpsBadge = document.createElement("span");
      fpsBadge.id = "fps-badge";
      fpsBadge.className = "hud-btn fps-badge fps-good";
      fpsBadge.title = "Live Frame Rate";
      fpsBadge.innerHTML = 'FPS: <span id="fps-value">60</span>';
      bar.prepend(fpsBadge);
    }
  })();

  bindButton("btn-fps", cycleFpsMode);
  bindButton("btn-rt", toggleRayTracing);
  bindButton("btn-traffic", toggleTraffic);
  bindButton("btn-weather", cycleWeather);
  bindButton("btn-time", cycleTimeOfDay);
  bindButton("btn-cycle", toggleDynamicCycle);
  bindButton("btn-trans", toggleTransmission);
  bindButton("touch-flaps", cycleAircraftFlaps);
  bindButton("touch-gear", toggleAircraftGear);
  bindButton("btn-camera", cycleCamera);
  bindButton("btn-speedo", () => toggleSpeedoModal());
  bindButton("btn-speedo-quick", () => toggleSpeedoModal());
  bindButton("btn-speedo-close", () => toggleSpeedoModal(false));
  bindButton("btn-speedo-done", () => toggleSpeedoModal(false));
  const speedoBackdropEl = document.getElementById("speedo-backdrop");
  if (speedoBackdropEl) speedoBackdropEl.addEventListener("click", () => toggleSpeedoModal(false));
  document.querySelectorAll(".speedo-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      e.currentTarget.blur();
      setSpeedoStyle(card.dataset.speedo, true);
    });
  });
  bindButton("btn-unit-kmh", () => setSpeedUnit("KM/H"));
  bindButton("btn-unit-mph", () => setSpeedUnit("MPH"));
  bindButton("btn-unit-kts", () => setSpeedUnit("KTS"));
  document.querySelectorAll(".speedo-cat-btn").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.currentTarget.blur();
      speedoCatFilter = b.dataset.speedoCat || "all";
      applySpeedoModalFilters();
    });
  });
  document.querySelectorAll(".speedo-tier-btn").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.currentTarget.blur();
      speedoTierFilter = b.dataset.speedoTier || "all";
      applySpeedoModalFilters();
    });
  });
  const chkAutoAirEl = document.getElementById("chk-auto-air-speedo");
  if (chkAutoAirEl) {
    chkAutoAirEl.addEventListener("change", () => {
      profileStore.autoSwitchAirSpeedo = chkAutoAirEl.checked;
      saveProfile();
      showBanner(chkAutoAirEl.checked ? "AUTO CAR/AIR HUD: ON" : "AUTO CAR/AIR HUD: OFF");
    });
  }
  syncSpeedoUI();

  // =========================================================================
  // 10B. CUSTOMISABLE GUI / HUD STUDIO + DRAG-TO-REPOSITION LAYOUT EDITOR
  // =========================================================================
  let guiOpen = false;
  let hudEditMode = false;
  let pitOpen = false;
  let activePitZone = null;
  let pitDismissedInside = false;
  let pendingPitCompound = profileStore.tireCompound || "medium";
  const pitModal = document.getElementById("pit-modal");

  function syncTireSettingsUI() {
    const enabled = Boolean(profileStore.tireDegEnabled);
    const rate = profileStore.tireDegRate || 1;
    const comp = TIRE_COMPOUNDS[profileStore.tireCompound] ? profileStore.tireCompound : "medium";

    ["chk-tire-deg-gui", "chk-tire-deg-pit"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.checked = enabled;
    });
    document.querySelectorAll(".tire-rate-btn").forEach((b) => {
      b.classList.toggle("selected", Number(b.dataset.tireRate) === rate && enabled);
    });
    document.querySelectorAll(".pit-compound-card").forEach((c) => {
      c.classList.toggle("selected", c.dataset.compound === pendingPitCompound);
    });
    const activeTc = TIRE_COMPOUNDS[comp] || TIRE_COMPOUNDS.medium;
    if (compoundStripeMat) {
      compoundStripeMat.color.setHex(activeTc.hex);
      compoundStripeMat.emissive.setHex(activeTc.hex);
    }
    if (tireCompoundTagEl) {
      tireCompoundTagEl.textContent = activeTc.short;
      tireCompoundTagEl.style.color = activeTc.color;
    }
    if (tireHudDotEl) tireHudDotEl.style.background = activeTc.color;
    if (tireDegBadgeEl) {
      tireDegBadgeEl.textContent = enabled ? `DEG ${rate}x` : "DEG OFF";
      tireDegBadgeEl.classList.toggle("deg-off", !enabled);
    }
    const gTireEl = document.getElementById("garage-tire-summary");
    if (gTireEl) {
      const avgPct = enabled ? Math.round((car.tireHealth[0] + car.tireHealth[1] + car.tireHealth[2] + car.tireHealth[3]) * 25) : 100;
      gTireEl.textContent = `TIRES: ${activeTc.name.toUpperCase()} · ${enabled ? `${avgPct}% HEALTH (DEG ${rate}x)` : "DEG OFF (100%)"} · Swap at any 🔧 World Tire Garage`;
    }
    const cornerIds = ["pit-h-fl", "pit-h-fr", "pit-h-rl", "pit-h-rr"];
    const barIds = ["pit-b-fl", "pit-b-fr", "pit-b-rl", "pit-b-rr"];
    for (let i = 0; i < 4; i++) {
      const pct = Math.round((car.tireHealth[i] ?? 1) * 100);
      const col = pct <= 20 ? "#ef4444" : pct <= 45 ? "#f59e0b" : "#22c55e";
      const tEl = document.getElementById(cornerIds[i]);
      const bEl = document.getElementById(barIds[i]);
      if (tEl) { tEl.textContent = `${pct}%`; tEl.style.color = col; }
      if (bEl) { bEl.style.width = `${pct}%`; bEl.style.background = col; }
    }
  }

  function setTireDegEnabled(on, announce = true) {
    profileStore.tireDegEnabled = Boolean(on);
    if (!profileStore.tireDegEnabled) {
      car.tireHealth = [1, 1, 1, 1];
      car.tireWarnStage = 0;
    }
    saveProfile();
    syncTireSettingsUI();
    if (announce) showBanner(profileStore.tireDegEnabled ? `TIRE DEGRADATION: ON (${profileStore.tireDegRate}x)` : "TIRE DEGRADATION: OFF");
  }

  function setTireDegRate(rate, announce = true) {
    profileStore.tireDegRate = [1, 2, 4].includes(rate) ? rate : 1;
    profileStore.tireDegEnabled = true;
    saveProfile();
    syncTireSettingsUI();
    if (announce) showBanner(`TIRE WEAR RATE: ${profileStore.tireDegRate}x`);
  }

  function performPitTireChange() {
    const tc = TIRE_COMPOUNDS[pendingPitCompound] || TIRE_COMPOUNDS.medium;
    profileStore.tireCompound = tc.id;
    car.vx = 0;
    car.vz = 0;
    car.yawRate = 0;
    car.reverseHoldTimer = 0;
    car.tireHealth = [1, 1, 1, 1];
    for (let wi = 0; wi < 4; wi++) thermalState.tireTemp[wi] = 42;
    thermalState.brakeTemp = 72;
    car.tireWarnStage = 0;
    car.tireGrassDebris = 0;
    for (let i = 0; i < wheelDebrisGroups.length; i++) wheelDebrisGroups[i].visible = false;
    car.nitro = 100;
    saveProfile();
    syncTireSettingsUI();
    audio.playPitWheelGun();
    showBanner(`FRESH ${tc.name} FITTED · 100% GRIP!`);
    pitDismissedInside = true;
    togglePitModal(false);
  }

  function togglePitModal(forceState = null, garageTitle = null) {
    pitOpen = forceState !== null ? forceState : !pitOpen;
    if (pitOpen) {
      if (garageOpen) toggleGarage(false);
      if (mapOpen) toggleMap(false);
      if (speedoOpen) toggleSpeedoModal(false);
      if (guiOpen) toggleGuiModal(false);
      if (hudEditMode) toggleHudEditMode(false);
      pendingPitCompound = profileStore.tireCompound || "medium";
      const ttl = document.getElementById("pit-garage-title");
      if (ttl && garageTitle) ttl.textContent = garageTitle;
      syncTireSettingsUI();
    } else if (activePitZone) {
      pitDismissedInside = true;
    }
    if (pitModal) pitModal.classList.toggle("hidden", !pitOpen);
  }
  const guiModal = document.getElementById("gui-modal");
  const hudEditBar = document.getElementById("hud-edit-bar");
  const controlsBarEl = document.getElementById("controls-bar");
  const brandCardEl = document.getElementById("brand-card");
  const minimapPanelEl = document.getElementById("minimap-panel");
  const btnToolbarToggle = document.getElementById("btn-toolbar-toggle");

  function hexToRgbTuple(hex) {
    const clean = (hex || "#38bdf8").replace("#", "");
    const n = parseInt(clean, 16);
    if (!isFinite(n)) return "56, 189, 248";
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }

  const GUI_PRESETS = {
    default: () => createDefaultGuiConfig(),
    minimal: () => ({
      ...createDefaultGuiConfig(),
      glass: "clear",
      opacity: 44,
      blur: 6,
      hudScale: 90,
      speedoScale: 95,
      minimapSize: 156,
      minimapShape: "circle",
      vis: { brand: false, toolbar: true, compactToolbar: true, minimap: true, coords: false, speedo: true, fps: false, banners: true },
    }),
    proracing: () => ({
      ...createDefaultGuiConfig(),
      accentHex: "#f59e0b",
      glass: "oled",
      opacity: 92,
      blur: 14,
      hudScale: 105,
      speedoScale: 110,
      minimapSize: 212,
      minimapShape: "circle",
      vis: { brand: true, toolbar: true, compactToolbar: true, minimap: true, coords: true, speedo: true, fps: true, banners: true },
    }),
    cinematic: () => ({
      ...createDefaultGuiConfig(),
      glass: "clear",
      opacity: 24,
      blur: 0,
      hudScale: 85,
      speedoScale: 85,
      minimapSize: 140,
      minimapShape: "circle",
      vis: { brand: false, toolbar: true, compactToolbar: true, minimap: false, coords: false, speedo: true, fps: false, banners: false },
    }),
  };

  guiInitialized = true;
  function applyGuiConfig() {
    const cfg = profileStore.guiConfig || createDefaultGuiConfig();
    const root = document.documentElement;
    const glassMap = {
      dark:    { rgb: "10, 15, 28", alphaMult: 1.0 },
      frosted: { rgb: "26, 38, 60", alphaMult: 0.82 },
      oled:    { rgb: "2, 4, 8",    alphaMult: 1.08 },
      clear:   { rgb: "8, 12, 22",  alphaMult: 0.42 },
    };
    const gm = glassMap[cfg.glass] || glassMap.dark;
    const effAlpha = THREE.MathUtils.clamp((cfg.opacity / 100) * gm.alphaMult, 0.12, 0.98);

    root.style.setProperty("--hud-accent", cfg.accentHex);
    root.style.setProperty("--hud-accent-rgb", hexToRgbTuple(cfg.accentHex));
    root.style.setProperty("--hud-bg-rgb", gm.rgb);
    root.style.setProperty("--hud-bg-alpha", effAlpha.toFixed(2));
    root.style.setProperty("--hud-blur", `${cfg.blur}px`);
    root.style.setProperty("--hud-scale", (cfg.hudScale / 100).toFixed(2));
    root.style.setProperty("--speedo-scale", (cfg.speedoScale / 100).toFixed(2));
    root.style.setProperty("--minimap-size", `${cfg.minimapSize}px`);

    if (brandCardEl) brandCardEl.classList.toggle("hidden", !cfg.vis.brand);
    const autoMobileCompact =
      document.body.classList.contains("touch-mode") ||
      window.innerWidth <= 920 ||
      window.innerHeight <= 480;
    const effCompact = Boolean(cfg.vis.compactToolbar || autoMobileCompact);
    if (controlsBarEl) {
      controlsBarEl.classList.toggle("hidden", !cfg.vis.toolbar);
      controlsBarEl.classList.toggle("toolbar-compact", effCompact);
      if (!effCompact) controlsBarEl.classList.remove("toolbar-expanded");
    }
    if (btnToolbarToggle) {
      btnToolbarToggle.classList.toggle("hidden", !effCompact);
      const isExp = Boolean(controlsBarEl && controlsBarEl.classList.contains("toolbar-expanded"));
      btnToolbarToggle.classList.toggle("active", isExp);
      btnToolbarToggle.textContent = isExp ? "CLOSE ✕" : "MENU ▾";
    }
    if (minimapPanelEl) {
      minimapPanelEl.classList.toggle("hidden", !cfg.vis.minimap);
      minimapPanelEl.classList.toggle("minimap-circle", cfg.minimapShape === "circle");
    }
    if (coordsEl) coordsEl.classList.toggle("hidden", !cfg.vis.coords);
    if (telemetryPanelEl) telemetryPanelEl.classList.toggle("hidden", !cfg.vis.speedo);
    const fpsEl = document.getElementById("fps-badge");
    if (fpsEl) fpsEl.classList.toggle("hidden", !cfg.vis.fps);

    // Apply saved drag offsets
    ["brand-card", "minimap-panel", "telemetry-panel", "gps-bar", "circuit-hud"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const p = cfg.positions && cfg.positions[id];
      el.style.setProperty("--drag-x", p ? `${Math.round(p.x)}px` : "0px");
      el.style.setProperty("--drag-y", p ? `${Math.round(p.y)}px` : "0px");
    });

    // Sync GUI modal controls
    document.querySelectorAll(".gui-swatch").forEach((sw) => {
      sw.classList.toggle("selected", (sw.dataset.accent || "").toLowerCase() === cfg.accentHex.toLowerCase());
    });
    const picker = document.getElementById("gui-accent-picker");
    if (picker) picker.value = cfg.accentHex;
    document.querySelectorAll(".gui-glass-btn").forEach((b) => b.classList.toggle("selected", b.dataset.glass === cfg.glass));
    document.querySelectorAll(".gui-mapshape-btn").forEach((b) => b.classList.toggle("selected", b.dataset.mapshape === cfg.minimapShape));

    const bindVal = (rid, vid, val, suffix) => {
      const r = document.getElementById(rid);
      const v = document.getElementById(vid);
      if (r) r.value = String(val);
      if (v) v.textContent = `${val}${suffix}`;
    };
    bindVal("gui-range-scale", "gui-val-scale", cfg.hudScale, "%");
    bindVal("gui-range-opacity", "gui-val-opacity", cfg.opacity, "%");
    bindVal("gui-range-blur", "gui-val-blur", cfg.blur, "px");
    bindVal("gui-range-speedo", "gui-val-speedo", cfg.speedoScale, "%");
    bindVal("gui-range-map", "gui-val-map", cfg.minimapSize, "px");

    document.querySelectorAll('input[data-gui-vis]').forEach((cb) => {
      cb.checked = Boolean(cfg.vis[cb.dataset.guiVis]);
    });

    speedoNeedsRedraw = true;
    if (activeSpeedoStyle !== "modern") syncSpeedoUI();
  }

  function toggleGuiModal(forceState = null) {
    guiOpen = forceState !== null ? forceState : !guiOpen;
    if (guiOpen) {
      if (hudEditMode) toggleHudEditMode(false);
      if (garageOpen) toggleGarage(false);
      if (mapOpen) toggleMap(false);
      if (speedoOpen) toggleSpeedoModal(false);
      if (pitOpen) togglePitModal(false);
      applyGuiConfig();
    }
    if (guiModal) guiModal.classList.toggle("hidden", !guiOpen);
  }

  function toggleHudEditMode(forceState = null) {
    hudEditMode = forceState !== null ? forceState : !hudEditMode;
    if (hudEditMode) {
      if (guiOpen) toggleGuiModal(false);
      if (garageOpen) toggleGarage(false);
      if (mapOpen) toggleMap(false);
      if (speedoOpen) toggleSpeedoModal(false);
      if (pitOpen) togglePitModal(false);
    }
    document.body.classList.toggle("hud-edit-mode", hudEditMode);
    if (hudEditBar) hudEditBar.classList.toggle("hidden", !hudEditMode);
    if (hudEditMode) showBanner("DRAG ANY HUD PANEL TO MOVE");
  }

  (function initHudDragEditor() {
    const draggables = ["brand-card", "minimap-panel", "telemetry-panel", "gps-bar", "circuit-hud"];
    let activeDrag = null;

    draggables.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        if (!hudEditMode) return;
        e.preventDefault();
        e.stopPropagation();
        const cfg = profileStore.guiConfig;
        const cur = (cfg.positions && cfg.positions[id]) || { x: 0, y: 0 };
        activeDrag = { id, el, startX: e.clientX, startY: e.clientY, baseX: cur.x, baseY: cur.y, pointerId: e.pointerId };
        el.classList.add("hud-dragging");
        if (el.setPointerCapture) {
          try { el.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });
    });

    window.addEventListener("pointermove", (e) => {
      if (!activeDrag || !hudEditMode || e.pointerId !== activeDrag.pointerId) return;
      const nx = THREE.MathUtils.clamp(activeDrag.baseX + (e.clientX - activeDrag.startX), -window.innerWidth * 0.85, window.innerWidth * 0.85);
      const ny = THREE.MathUtils.clamp(activeDrag.baseY + (e.clientY - activeDrag.startY), -window.innerHeight * 0.85, window.innerHeight * 0.85);
      activeDrag.el.style.setProperty("--drag-x", `${Math.round(nx)}px`);
      activeDrag.el.style.setProperty("--drag-y", `${Math.round(ny)}px`);
      profileStore.guiConfig.positions[activeDrag.id] = { x: Math.round(nx), y: Math.round(ny) };
    });

    const endDrag = (e) => {
      if (!activeDrag || (e && e.pointerId !== undefined && e.pointerId !== activeDrag.pointerId)) return;
      activeDrag.el.classList.remove("hud-dragging");
      activeDrag = null;
      saveProfile();
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
  })();

  // Bind GUI Customizer Modal controls
  bindButton("btn-gui", () => toggleGuiModal());
  bindButton("btn-gui-close", () => toggleGuiModal(false));
  bindButton("btn-gui-done", () => toggleGuiModal(false));
  bindButton("btn-pit-close", () => togglePitModal(false));
  bindButton("btn-pit-drive", () => togglePitModal(false));
  bindButton("btn-pit-change-tires", performPitTireChange);
  const pitBackdropEl = document.getElementById("pit-backdrop");
  if (pitBackdropEl) pitBackdropEl.addEventListener("click", () => togglePitModal(false));
  document.querySelectorAll(".pit-compound-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      e.currentTarget.blur();
      pendingPitCompound = card.dataset.compound || "medium";
      syncTireSettingsUI();
    });
  });
  ["chk-tire-deg-gui", "chk-tire-deg-pit"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", () => setTireDegEnabled(el.checked, true));
  });
  document.querySelectorAll(".tire-rate-btn").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.currentTarget.blur();
      setTireDegRate(Number(b.dataset.tireRate) || 1, true);
    });
  });
  syncTireSettingsUI();
  bindButton("btn-gui-drag-mode", () => toggleHudEditMode(true));
  bindButton("btn-hud-edit-done", () => toggleHudEditMode(false));
  bindButton("btn-hud-edit-reset", () => {
    profileStore.guiConfig.positions = {};
    saveProfile();
    applyGuiConfig();
    showBanner("HUD POSITIONS RESET");
  });
  bindButton("btn-gui-reset-pos", () => {
    profileStore.guiConfig.positions = {};
    saveProfile();
    applyGuiConfig();
    showBanner("HUD POSITIONS RESET");
  });
  bindButton("btn-gui-reset-all", () => {
    profileStore.guiConfig = createDefaultGuiConfig();
    saveProfile();
    applyGuiConfig();
    showBanner("GUI RESET TO DEFAULTS");
  });
  function setToolbarExpanded(open) {
    if (!controlsBarEl) return;
    const next = typeof open === "boolean" ? open : !controlsBarEl.classList.contains("toolbar-expanded");
    controlsBarEl.classList.toggle("toolbar-expanded", next);
    if (btnToolbarToggle) {
      btnToolbarToggle.classList.toggle("active", next);
      btnToolbarToggle.textContent = next ? "CLOSE ✕" : "MENU ▾";
    }
  }
  bindButton("btn-toolbar-toggle", () => setToolbarExpanded());
  const canvasWrapEl = document.getElementById("canvas-container");
  if (canvasWrapEl) {
    canvasWrapEl.addEventListener("pointerdown", () => {
      if (controlsBarEl && controlsBarEl.classList.contains("toolbar-expanded")) setToolbarExpanded(false);
    });
  }
  const guiBackdropEl = document.getElementById("gui-backdrop");
  if (guiBackdropEl) guiBackdropEl.addEventListener("click", () => toggleGuiModal(false));

  document.querySelectorAll(".gui-preset-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      const fn = GUI_PRESETS[btn.dataset.guiPreset];
      if (!fn) return;
      const keepPos = profileStore.guiConfig.positions || {};
      profileStore.guiConfig = { ...fn(), positions: btn.dataset.guiPreset === "default" ? {} : keepPos };
      if (!activeSpec.isAircraft) {
        if (btn.dataset.guiPreset === "proracing") setSpeedoStyle("tracklab", false);
        else if (btn.dataset.guiPreset === "minimal" || btn.dataset.guiPreset === "cinematic") setSpeedoStyle("minimal", false);
      }
      saveProfile();
      applyGuiConfig();
      showBanner(`GUI PRESET: ${btn.textContent.toUpperCase()}`);
    });
  });

  document.querySelectorAll(".gui-swatch").forEach((sw) => {
    sw.addEventListener("click", (e) => {
      e.currentTarget.blur();
      profileStore.guiConfig.accentHex = sw.dataset.accent;
      saveProfile();
      applyGuiConfig();
    });
  });

  const guiAccentPicker = document.getElementById("gui-accent-picker");
  if (guiAccentPicker) {
    guiAccentPicker.addEventListener("input", () => {
      profileStore.guiConfig.accentHex = guiAccentPicker.value;
      saveProfile();
      applyGuiConfig();
    });
  }

  document.querySelectorAll(".gui-glass-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      profileStore.guiConfig.glass = btn.dataset.glass;
      saveProfile();
      applyGuiConfig();
    });
  });

  document.querySelectorAll(".gui-mapshape-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.currentTarget.blur();
      profileStore.guiConfig.minimapShape = btn.dataset.mapshape;
      saveProfile();
      applyGuiConfig();
    });
  });

  [
    ["gui-range-scale", "hudScale"],
    ["gui-range-opacity", "opacity"],
    ["gui-range-blur", "blur"],
    ["gui-range-speedo", "speedoScale"],
    ["gui-range-map", "minimapSize"],
  ].forEach(([elId, key]) => {
    const r = document.getElementById(elId);
    if (!r) return;
    r.addEventListener("input", () => {
      profileStore.guiConfig[key] = Number(r.value);
      saveProfile();
      applyGuiConfig();
    });
  });

  document.querySelectorAll("input[data-gui-vis]").forEach((cb) => {
    cb.addEventListener("change", () => {
      profileStore.guiConfig.vis[cb.dataset.guiVis] = cb.checked;
      saveProfile();
      applyGuiConfig();
    });
  });

  applyGuiConfig();
  bindButton("btn-warp", cycleWarp);
  syncTransmissionUI();
  bindButton("btn-sound", () => audio.toggle());
  bindButton("btn-reset", resetCar);

  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 1 || h < 1) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);

    const rt = RT_PRESETS[rtLevelIdx];
    if (rt.enabled && rt.planarScale > 0) {
      const activeReflScale = (controls && controls.isTouchDevice ? Math.min(0.5, rt.planarScale) : rt.planarScale) * Math.min(1, dynScale);
      reflTarget.setSize(
        Math.max(256, Math.floor(w * activeReflScale)),
        Math.max(256, Math.floor(h * activeReflScale))
      );
    }
    renderer.getDrawingBufferSize(drawingBufferSize);
    postProcess.resize(drawingBufferSize.x, drawingBufferSize.y);
    world.setRoadUniform("uResolution", drawingBufferSize);
    world.setWaterUniform("uResolution", drawingBufferSize);
  });

  function restoreSavedSession() {
    rtLevelIdx = profileStore.rtLevelIdx;
    fpsModeIdx = profileStore.fpsModeIdx;
    manualTransmission = profileStore.transmission === "MANUAL";
    dynamicCycle = Boolean(profileStore.dynamicCycle);

    Object.keys(profileStore.cars).forEach((cid) => {
      const cp = profileStore.cars[cid];
      if (cp.bestLapSec && isFinite(cp.bestLapSec)) {
        circuitState.bestLapsByCar[cid] = cp.bestLapSec;
      }
      if (Array.isArray(cp.bestSectors) && cp.bestSectors.length === 3) {
        circuitState.bestSectorsByCar[cid] = cp.bestSectors.map((v) => (v === null ? Infinity : v));
      }
    });

    selectGarageCar(profileStore.activeCarId || "gt", true);
  }

  window.addEventListener("beforeunload", () => {
    if (profileDirty) saveProfile();
  });

  restoreSavedSession();
  const clock = new THREE.Clock();
  let elapsed = 0;
  const _sunWorld = new THREE.Vector3();
  const _camFwd = new THREE.Vector3();
  const _sunScreenPos = new THREE.Vector2();
  const _gradeWarm = new THREE.Color(1.03, 1.0, 0.96);
  const _gradeCool = new THREE.Color(0.95, 0.98, 1.04);
  let lastShadowX = -99999;
  let lastShadowZ = -99999;
  const fpsBadgeEl = document.getElementById("fps-badge");
  const fpsValEl = document.getElementById("fps-value");

  function updateFpsAndScaler(rawDt) {
    fpsFrames++;
    fpsTimeAccum += rawDt;
    if (fpsTimeAccum < 0.4) return;

    liveFps = Math.round(fpsFrames / fpsTimeAccum);
    fpsFrames = 0;
    fpsTimeAccum = 0;

    if (fpsValEl) fpsValEl.textContent = liveFps;
    if (fpsBadgeEl) {
      fpsBadgeEl.classList.toggle("fps-good", liveFps >= 52);
      fpsBadgeEl.classList.toggle("fps-mid", liveFps >= 32 && liveFps < 52);
      fpsBadgeEl.classList.toggle("fps-low", liveFps < 32);
    }

    const rStats = postProcess.getRenderStats();
    window.__vc3dFlight = activeSpec.isAircraft ? { ...car.flight, grounded: car.grounded, speedKmh: Math.hypot(car.vx, car.vz) * 3.6 } : null;
    window.__vc3dPerf = {
      fps: liveFps,
      calls: rStats.calls,
      triangles: rStats.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      dpr: renderer.getPixelRatio(),
      dynScale,
      adaptivePerfTier,
      rtPreset: RT_PRESETS[rtLevelIdx].name,
      fpsMode: FPS_MODES[fpsModeIdx],
      tireGrassDebris: Number((car.tireGrassDebris || 0).toFixed(3)),
      surfaceClass: car.surfaceClass,
      tireDegEnabled: Boolean(profileStore.tireDegEnabled),
      tireCompound: profileStore.tireCompound,
      tireHealth: car.tireHealth.map((h) => Number(h.toFixed(3))),
      currentGrip: Number((car.currentGrip || 0).toFixed(3)),
      pitOpen: Boolean(pitOpen),
    };

    if (FPS_MODES[fpsModeIdx] === "AUTO") {
      let nextScale = dynScale;
      let nextTier = adaptivePerfTier;

      if (liveFps < 34) {
        fpsGoodStreak = 0;
        nextScale = Math.max((controls && controls.isTouchDevice) ? 0.55 : 0.62, dynScale - 0.09);
        nextTier = 2;
      } else if (liveFps < 48) {
        fpsGoodStreak = 0;
        nextScale = Math.max(0.68, dynScale - 0.05);
        nextTier = Math.max(adaptivePerfTier, 1);
      } else if (liveFps >= 57) {
        fpsGoodStreak++;
        if (fpsGoodStreak >= 3) {
          fpsGoodStreak = 0;
          nextScale = Math.min(1.0, dynScale + 0.05);
          nextTier = Math.max(0, adaptivePerfTier - 1);
        }
      } else {
        fpsGoodStreak = 0;
      }

      if (Math.abs(nextScale - dynScale) >= 0.04 || nextTier !== adaptivePerfTier) {
        dynScale = nextScale;
        adaptivePerfTier = nextTier;
        applyDynamicResolution();
      }
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    frameCounter++;
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    elapsed += dt;
    _simDtStep = dt;
    updateFpsAndScaler(THREE.MathUtils.clamp(rawDt, 0.001, 0.25));

    if (controls) controls.poll(dt);

    const modalPaused = garageOpen || mapOpen || speedoOpen || guiOpen || hudEditMode || pitOpen;

    if (!modalPaused) {
      updateDynamicCycle(dt);
      updateLiveWeather(dt);
    }
    syncDynamicEnvironment();

    const weather = liveWeather;
    const timePreset = activeTimeState;

    world.skyUniforms.uTime.value = elapsed;
    world.setRoadUniform("uTime", elapsed);
    world.setWaterUniform("uTime", elapsed);

    let vLong = 0;
    let usingNitro = false;
    if (!modalPaused) {
      updateRoadMoisture(dt);
      const effectiveRoadWet = Math.max(roadMoisture, puddleLevel * 0.65);
      world.updateTrafficAndBoats(dt, elapsed, car, weather.waveStrength, effectiveRoadWet, trafficEnabled);
      if (world.updatePedestrians) {
        world.updatePedestrians(dt, elapsed, car, trafficEnabled, activeSpec, weather.rainIntensity);
      }
      if (world.updateLivingWorld) {
        world.updateLivingWorld(dt, elapsed, car, activeSpec, (propKind, hitSpd) => {
          if (propKind === "hydrant") {
            audio.playWaterSplash(Math.max(12, hitSpd));
            showBanner("HYDRANT GEYSER!");
          } else {
            audio.playImpact(Math.max(6, hitSpd * 0.45));
          }
          if (controls) controls.rumble(0.28, 0.42, 90);
        });
      }
      const phys = updatePhysics(dt, elapsed);
      vLong = phys.vLong;
      usingNitro = phys.usingNitro;
      updateGPS(dt, elapsed);
      updateCircuitTiming(dt);
      updateGameplayEvents(dt);
      updateSparks(dt);
      updateDroplets(dt);
    } else {
      world.skyDome.position.set(car.x, 0, car.z);
      updateTexelSnappedSun(car.x, car.y, car.z, timePreset.sunPos);
      audio.update(activeSpec.idleRpm || 850, 0, 0, 0, false, false, false, weather.rainAudio, 0, car.inTunnel, elapsed, 0);
    }
    updateCamera(dt, vLong, usingNitro, elapsed);
    camera.updateMatrixWorld();

    const flash = world.updateWeather(dt, weather, camera.position, car, car.inTunnel, () => audio.playThunder());
    const _combinedFlash = car.inTunnel ? trapFlashAlpha : Math.max(flash * 0.65, trapFlashAlpha);
    flashOverlay.style.opacity = _combinedFlash.toFixed(3);

    renderRTPasses();
    updateHUD(vLong);

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) eventBanner.classList.remove("visible");
    }

    world.setRoadUniform("uHasTrails", elapsed - lastTrailStampTime < 9.0 ? 1.0 : 0.0);

    const rt = RT_PRESETS[rtLevelIdx];
    const baseBloom = timePreset.name === "NIGHT" ? 0.54 : timePreset.name === "SUNSET" ? 0.50 : 0.34;
    const bloomStrength = baseBloom * (rt.bloomMult !== undefined ? rt.bloomMult : 1.0);
    const speedChroma = usingNitro ? 0.0055 : Math.abs(vLong) > 68 ? ((Math.abs(vLong) - 68) / 50) * 0.0025 : 0;
    const crashChroma = cameraTrauma * cameraTrauma * 0.014;

    const sunDir = world.skyUniforms.uSunDir.value;
    _sunWorld.copy(camera.position).addScaledVector(sunDir, 2500).project(camera);
    camera.getWorldDirection(_camFwd);
    const facingSun = THREE.MathUtils.smoothstep(_camFwd.dot(sunDir), 0.08, 0.58);
    const timeRayMult = timePreset.name === "SUNSET" ? 1.15 : timePreset.name === "DAY" ? 0.85 : 0.24;
    const weatherRayMult = (1.0 - weather.cloudCover * 0.42) * Math.max(0.25, weather.sunMult);
    const sunRayStrength = car.inTunnel || _sunWorld.z >= 1.0
      ? 0.0
      : rt.godRays * facingSun * timeRayMult * weatherRayMult;
    _sunScreenPos.set(_sunWorld.x * 0.5 + 0.5, _sunWorld.y * 0.5 + 0.5);

    const fpsMode = FPS_MODES[fpsModeIdx];
    const baseShadowStep = controls && controls.isTouchDevice ? Math.max(3, rt.shadowStep) : rt.shadowStep;
    const shadowStep = rt.shadowStep > 0
      ? Math.max(baseShadowStep, fpsMode === "MAX" || adaptivePerfTier >= 2 ? 3 : baseShadowStep)
      : 0;
    const carMovedForShadow = Math.hypot(car.x - lastShadowX, car.z - lastShadowZ) > 0.2 || Math.abs(car.y - (window._lastShadowY || 0)) > 0.4;
    if (rt.shadows && shadowStep > 0 && frameCounter % shadowStep === 0 && (carMovedForShadow || frameCounter % (shadowStep * 4) === 0 || (shadowStep === 3 && frameCounter % 6 === 0))) {
      lastShadowX = car.x;
      lastShadowZ = car.z;
      window._lastShadowY = car.y;
      renderer.shadowMap.needsUpdate = true;
    }

    if (timePreset.name === "NIGHT") {
      _gradeWarm.setRGB(1.04, 1.01, 0.97);
      _gradeCool.setRGB(0.92, 0.97, 1.07);
    } else if (timePreset.name === "DAY") {
      _gradeWarm.setRGB(1.02, 1.01, 0.99);
      _gradeCool.setRGB(0.97, 0.99, 1.03);
    } else {
      _gradeWarm.setRGB(1.05, 0.99, 0.94);
      _gradeCool.setRGB(0.94, 0.96, 1.05);
    }
    const absSpd = Math.abs(vLong);
    const speedBlur = usingNitro ? 0.42 : absSpd > 62 ? Math.min(0.32, ((absSpd - 62) / 55) * 0.32) : 0.0;

    postProcess.render(scene, camera, {
      bloomStrength: rt.ultraFX ? bloomStrength * 1.22 : bloomStrength,
      chroma: speedChroma + crashChroma,
      speedBlur,
      sharpness: rt.sharpness !== undefined ? rt.sharpness : 0.14,
      vignette: car.inTunnel ? 0.36 : timePreset.name === "NIGHT" ? 0.28 : 0.18,
      sunScreenPos: _sunScreenPos,
      sunRayStrength,
      sunColor: world.skyUniforms.uSunColor.value,
      gradeWarm: _gradeWarm,
      gradeCool: _gradeCool,
      ultraFX: Boolean(rt.ultraFX),
      enabled: rt.post,
    });
  }


  // =========================================================================
  // PWA SERVICE WORKER & INSTALL PROMPT (ANDROID / DESKTOP / IOS SAFARI)
  // =========================================================================
  (function initPwaSupport() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      const regSW = () => navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
      if (document.readyState === "complete") regSW();
      else window.addEventListener("load", regSW);
    }

    const installBtn = document.getElementById("btn-pwa-install");
    const pwaModal = document.getElementById("pwa-install-modal");
    const pwaClose = document.getElementById("btn-pwa-close");
    const pwaDone = document.getElementById("btn-pwa-done");
    const isStandalone =
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      (window.matchMedia && window.matchMedia("(display-mode: fullscreen)").matches) ||
      window.navigator.standalone === true;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let deferredInstallPrompt = null;

    if (isStandalone) {
      document.body.classList.add("pwa-standalone");
      if (installBtn) installBtn.classList.add("hidden");
    } else if (isIOS && installBtn) {
      installBtn.classList.remove("hidden");
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn && !isStandalone) installBtn.classList.remove("hidden");
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      if (installBtn) installBtn.classList.add("hidden");
      if (pwaModal) pwaModal.classList.add("hidden");
      showBanner("VELOCITY COAST 3D INSTALLED");
    });

    const closePwaModal = () => { if (pwaModal) pwaModal.classList.add("hidden"); };
    if (pwaClose) pwaClose.addEventListener("click", closePwaModal);
    if (pwaDone) pwaDone.addEventListener("click", closePwaModal);
    const pwaBackdrop = document.getElementById("pwa-backdrop");
    if (pwaBackdrop) pwaBackdrop.addEventListener("click", closePwaModal);

    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (typeof setToolbarExpanded === "function") setToolbarExpanded(false);
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          try {
            const res = await deferredInstallPrompt.userChoice;
            if (res && res.outcome === "accepted") installBtn.classList.add("hidden");
          } catch (_) {}
          deferredInstallPrompt = null;
        } else if (pwaModal) {
          pwaModal.classList.remove("hidden");
        }
      });
    }

    window.addEventListener("resize", () => {
      if (typeof applyGuiConfig === "function") applyGuiConfig();
    });
    window.addEventListener("orientationchange", () => {
      setTimeout(() => { if (typeof applyGuiConfig === "function") applyGuiConfig(); }, 180);
    });
  })();

  animate();
})();