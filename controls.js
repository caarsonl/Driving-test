window.HorizonControls = (() => {
  "use strict";

  const isTouchDevice =
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  const touchState = {
    steer: 0,
    steerPointerId: null,
    left: false,
    right: false,
    gas: false,
    brake: false,
    drift: false,
    nitro: false,
    horn: false,
    lookBack: false,
  };

  const padState = {
    connected: false,
    id: "",
    accel: 0,
    brake: 0,
    steer: 0,
    lookX: 0,
    lookY: 0,
    handbrake: false,
    nitro: false,
    horn: false,
    lookBack: false,
    prevButtons: [],
    prevStickX: 0,
    prevStickY: 0,
    rumbleCooldown: 0,
  };

  let touchVisible = isTouchDevice;
  let actions = {};
  const touchPointerSets = [];
  let blockNitroUntilRelease = false;
  let blockHandbrakeUntilRelease = false;

  // =========================================================================
  // 1. TOUCH CONTROLS UI BINDING (MULTI-TOUCH POINTER EVENTS)
  // =========================================================================
  function setTouchVisible(visible) {
    touchVisible = Boolean(visible);
    const el = document.getElementById("touch-controls");
    const btn = document.getElementById("btn-touch");
    const lbl = document.getElementById("touch-label");

    if (el) el.classList.toggle("hidden", !touchVisible);
    document.body.classList.toggle("touch-mode", touchVisible);
    if (btn) btn.classList.toggle("active", touchVisible);
    if (lbl) lbl.textContent = touchVisible ? "ON" : "OFF";

    if (!touchVisible) resetTouchInputs();
    if (actions && typeof actions.onTouchModeChange === "function") actions.onTouchModeChange(touchVisible);
  }

  function resetTouchInputs() {
    touchState.steer = 0;
    touchState.steerPointerId = null;
    touchState.left = false;
    touchState.right = false;
    touchState.gas = false;
    touchState.brake = false;
    touchState.drift = false;
    touchState.nitro = false;
    touchState.horn = false;
    touchState.lookBack = false;

    for (let i = 0; i < touchPointerSets.length; i++) {
      touchPointerSets[i].clear();
    }

    [
      "touch-left",
      "touch-right",
      "touch-gas",
      "touch-brake",
      "touch-handbrake",
      "touch-nitro",
      "touch-horn",
      "touch-lookback",
      "touch-shift-down",
      "touch-shift-up",
      "touch-siren",
      "touch-flaps",
      "touch-gear",
    ].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.classList.remove("pressed");
    });
  }

  function setupTouchControls() {
    function bindHoldButton(id, stateKey) {
      const btn = document.getElementById(id);
      if (!btn) return;
      const activePointers = new Set();
      touchPointerSets.push(activePointers);

      const onDown = (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        if (actions.unlockAudio) actions.unlockAudio();
        activePointers.add(e.pointerId);
        if (btn.setPointerCapture) {
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        }
        touchState[stateKey] = true;
        btn.classList.add("pressed");
      };

      const onUp = (e) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          touchState[stateKey] = false;
          btn.classList.remove("pressed");
        }
      };

      btn.addEventListener("pointerdown", onDown);
      btn.addEventListener("pointerup", onUp);
      btn.addEventListener("pointercancel", onUp);
      btn.addEventListener("lostpointercapture", onUp);
    }

    bindHoldButton("touch-left", "left");
    bindHoldButton("touch-right", "right");
    bindHoldButton("touch-gas", "gas");
    bindHoldButton("touch-brake", "brake");
    bindHoldButton("touch-handbrake", "drift");
    bindHoldButton("touch-nitro", "nitro");
    bindHoldButton("touch-horn", "horn");
    bindHoldButton("touch-lookback", "lookBack");

    function bindTapButton(id, fnName) {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        if (actions.unlockAudio) actions.unlockAudio();
        btn.classList.add("pressed");
        if (actions[fnName]) actions[fnName]();
      });
      const clear = () => btn.classList.remove("pressed");
      btn.addEventListener("pointerup", clear);
      btn.addEventListener("pointercancel", clear);
      btn.addEventListener("pointerleave", clear);
      btn.addEventListener("lostpointercapture", clear);
    }

    bindTapButton("touch-shift-down", "shiftDown");
    bindTapButton("touch-shift-up", "shiftUp");

    const touchSiren = document.getElementById("touch-siren");
    if (touchSiren) {
      touchSiren.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        if (actions.unlockAudio) actions.unlockAudio();
        touchSiren.classList.add("pressed");
        if (actions.toggleSiren) actions.toggleSiren();
      });
      const clearSiren = () => touchSiren.classList.remove("pressed");
      touchSiren.addEventListener("pointerup", clearSiren);
      touchSiren.addEventListener("pointercancel", clearSiren);
      touchSiren.addEventListener("pointerleave", clearSiren);
      touchSiren.addEventListener("lostpointercapture", clearSiren);
    }

    const toggleBtn = document.getElementById("btn-touch");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", (e) => {
        e.currentTarget.blur();
        setTouchVisible(!touchVisible);
      });
    }

    window.addEventListener("blur", resetTouchInputs);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) resetTouchInputs();
    });

    setTouchVisible(touchVisible);
  }

  // =========================================================================
  // 2. CONSOLE GAMEPAD ENGINE (XBOX / PLAYSTATION / SWITCH / BLUETOOTH)
  // =========================================================================
  function updatePadBadge(connected, name = "") {
    const badge = document.getElementById("btn-pad");
    const label = document.getElementById("pad-label");
    if (!badge || !label) return;
    badge.classList.toggle("connected", connected);
    label.textContent = connected ? "READY" : "OFF";
    badge.title = connected && name ? `Connected: ${name}` : "Controller Status";
  }

  function applyStickDeadzone(val, dz = 0.12) {
    const clamped = Math.max(-1, Math.min(1, val || 0));
    const abs = Math.abs(clamped);
    const safeDz = Math.min(0.95, Math.max(0, dz));
    if (abs < safeDz) return 0;
    const norm = (abs - safeDz) / (1 - safeDz);
    return Math.sign(clamped) * Math.pow(norm, 1.3);
  }

  function readBtnValue(btn) {
    if (!btn) return 0;
    const raw = typeof btn === "number" ? btn : typeof btn.value === "number" ? btn.value : btn.pressed ? 1 : 0;
    return Math.max(0, Math.min(1, raw));
  }

  function isBtnPressed(btn) {
    if (!btn) return false;
    if (typeof btn === "number") return btn > 0.5;
    return Boolean(btn.pressed || btn.value > 0.5);
  }

  function resetPadDrivingState() {
    padState.accel = 0;
    padState.brake = 0;
    padState.steer = 0;
    padState.lookX = 0;
    padState.lookY = 0;
    padState.handbrake = false;
    padState.nitro = false;
    padState.horn = false;
    padState.lookBack = false;
  }

  function resetPadEdgeState() {
    padState.prevButtons.length = 0;
    padState.prevStickX = 0;
    padState.prevStickY = 0;
    blockNitroUntilRelease = false;
    blockHandbrakeUntilRelease = false;
  }

  function getActiveGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) return pads[i];
    }
    return null;
  }

  window.addEventListener("gamepadconnected", (e) => {
    padState.connected = true;
    padState.id = e.gamepad.id || "Controller";
    updatePadBadge(true, padState.id);
    if (actions.onBanner) actions.onBanner("CONTROLLER CONNECTED");
  });

  window.addEventListener("gamepaddisconnected", () => {
    const remaining = getActiveGamepad();
    padState.connected = Boolean(remaining);
    padState.id = remaining ? (remaining.id || "Controller") : "";
    updatePadBadge(padState.connected, padState.id);
    if (!padState.connected) {
      resetPadDrivingState();
      resetPadEdgeState();
    }
  });

  function poll(dt) {
    if (padState.rumbleCooldown > 0 && Number.isFinite(dt) && dt > 0) padState.rumbleCooldown -= dt;

    const gp = getActiveGamepad();
    if (!gp) {
      if (padState.connected) {
        padState.connected = false;
        padState.id = "";
        updatePadBadge(false);
      }
      resetPadDrivingState();
      resetPadEdgeState();
      return;
    }

    if (!padState.connected) {
      padState.connected = true;
      padState.id = gp.id || "Controller";
      updatePadBadge(true, padState.id);
      if (actions.onBanner) actions.onBanner("CONTROLLER CONNECTED");
    }

    const btns = gp.buttons || [];
    const axes = gp.axes || [];

    const justPressed = (idx) => {
      const cur = isBtnPressed(btns[idx]);
      const prev = Boolean(padState.prevButtons[idx]);
      return cur && !prev;
    };

    for (let i = 0; i < btns.length; i++) {
      if (isBtnPressed(btns[i])) {
        if (actions.unlockAudio) actions.unlockAudio();
        break;
      }
    }

    const garageOpen = actions.isGarageOpen ? actions.isGarageOpen() : false;
    const mapOpen = actions.isMapOpen ? actions.isMapOpen() : false;

    if (justPressed(9) && actions.toggleGarage) {
      actions.toggleGarage();
      resetPadDrivingState();
    } else if (mapOpen) {
      if (justPressed(0) && actions.toggleMap) {
        blockNitroUntilRelease = true;
        actions.toggleMap(false);
      } else if (justPressed(1) && actions.toggleMap) {
        blockHandbrakeUntilRelease = true;
        actions.toggleMap(false);
      } else if (justPressed(8) && actions.toggleMap) {
        actions.toggleMap(false);
      }
      resetPadDrivingState();
    } else if (garageOpen) {
      const stickX = axes[0] || 0;
      const stickY = axes[1] || 0;
      const stickUp = stickY < -0.6 && padState.prevStickY >= -0.6;
      const stickDown = stickY > 0.6 && padState.prevStickY <= 0.6;
      const stickLeft = stickX < -0.6 && padState.prevStickX >= -0.6;
      const stickRight = stickX > 0.6 && padState.prevStickX <= 0.6;

      if ((justPressed(12) || stickUp) && actions.stepGarageCar) actions.stepGarageCar(-1);
      if ((justPressed(13) || stickDown) && actions.stepGarageCar) actions.stepGarageCar(1);
      if ((justPressed(14) || stickLeft) && actions.stepGaragePaint) actions.stepGaragePaint(-1);
      if ((justPressed(15) || stickRight) && actions.stepGaragePaint) actions.stepGaragePaint(1);
      if (justPressed(0) && actions.toggleGarage) {
        blockNitroUntilRelease = true;
        actions.toggleGarage(false);
      } else if (justPressed(1) && actions.toggleGarage) {
        blockHandbrakeUntilRelease = true;
        actions.toggleGarage(false);
      }

      resetPadDrivingState();
    } else {
      const rawStickX = axes[0] || 0;
      padState.steer = -applyStickDeadzone(rawStickX, 0.12);

      const rt = readBtnValue(btns[7]);
      const lt = readBtnValue(btns[6]);
      padState.accel = rt > 0.04 ? rt : 0;
      padState.brake = lt > 0.04 ? lt : 0;

      padState.lookX = applyStickDeadzone(axes[2] || 0, 0.16);
      padState.lookY = applyStickDeadzone(axes[3] || 0, 0.16);
      padState.lookBack = isBtnPressed(btns[11]);

      const btn0Down = isBtnPressed(btns[0]);
      const btn1Down = isBtnPressed(btns[1]);
      if (!btn0Down) blockNitroUntilRelease = false;
      if (!btn1Down) blockHandbrakeUntilRelease = false;
      padState.nitro = !blockNitroUntilRelease && btn0Down;
      padState.handbrake = (!blockHandbrakeUntilRelease && btn1Down) || isBtnPressed(btns[2]);

      const manualOn = actions.isManualMode ? actions.isManualMode() : false;
      if (manualOn) {
        padState.horn = isBtnPressed(btns[10]);
        if (justPressed(4) && actions.shiftDown) actions.shiftDown();
        if (justPressed(5) && actions.shiftUp) actions.shiftUp();
      } else {
        padState.horn = isBtnPressed(btns[4]);
        if (justPressed(5) && actions.toggleSiren) actions.toggleSiren();
      }

      if (justPressed(3) && actions.cycleCamera) actions.cycleCamera();
      if (justPressed(8) && actions.resetCar) actions.resetCar();
      if (justPressed(12) && actions.cycleWeather) actions.cycleWeather();
      if (justPressed(13) && actions.cycleTimeOfDay) actions.cycleTimeOfDay();
      if (justPressed(14) && actions.cycleWarp) actions.cycleWarp();
      if (justPressed(15) && actions.toggleRayTracing) actions.toggleRayTracing();
    }

    padState.prevButtons.length = btns.length;
    for (let i = 0; i < btns.length; i++) {
      padState.prevButtons[i] = isBtnPressed(btns[i]);
    }
    padState.prevStickX = axes[0] || 0;
    padState.prevStickY = axes[1] || 0;
  }

  function rumble(strong = 0.5, weak = 0.4, durationMs = 120) {
    if (padState.rumbleCooldown > 0) return;

    const gp = getActiveGamepad();
    if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === "function") {
      padState.rumbleCooldown = Math.min(0.16, durationMs / 1000);
      try {
        Promise.resolve(
          gp.vibrationActuator.playEffect("dual-rumble", {
            startDelay: 0,
            duration: durationMs,
            weakMagnitude: Math.min(1, Math.max(0, weak)),
            strongMagnitude: Math.min(1, Math.max(0, strong)),
          })
        ).catch(() => {});
      } catch (_) {}
    } else if (touchVisible && navigator.vibrate && strong > 0.35) {
      padState.rumbleCooldown = Math.min(0.16, durationMs / 1000);
      try {
        navigator.vibrate(Math.min(70, Math.round(durationMs * 0.45)));
      } catch (_) {}
    }
  }

  function syncPoliceSirenUI(isPolice, sirenOn) {
    const el = document.getElementById("touch-siren");
    if (!el) return;
    el.classList.toggle("hidden", !isPolice);
    el.classList.toggle("siren-on", Boolean(isPolice && sirenOn));
  }

  function syncManualShiftUI(isManual, isEV) {
    const show = Boolean(isManual && !isEV);
    const downBtn = document.getElementById("touch-shift-down");
    const upBtn = document.getElementById("touch-shift-up");
    if (downBtn) downBtn.classList.toggle("hidden", !show);
    if (upBtn) upBtn.classList.toggle("hidden", !show);
  }

  function getInput() {
    const touchAccel = touchState.gas ? 1 : 0;
    const touchBrake = touchState.brake ? 1 : 0;
    const btnSteer = (touchState.left ? 1 : 0) - (touchState.right ? 1 : 0);

    let steer = 0;
    let isAnalogSteer = false;
    if (Math.abs(padState.steer) > 0.01) {
      steer = padState.steer;
      isAnalogSteer = true;
    } else if (Math.abs(touchState.steer) > 0.01) {
      steer = touchState.steer;
      isAnalogSteer = true;
    } else if (btnSteer !== 0) {
      steer = btnSteer;
      isAnalogSteer = false;
    }

    return {
      accel: Math.max(padState.accel, touchAccel),
      brake: Math.max(padState.brake, touchBrake),
      steer,
      isAnalogSteer,
      lookX: padState.lookX,
      lookY: padState.lookY,
      lookBack: padState.lookBack || touchState.lookBack,
      handbrake: padState.handbrake || touchState.drift,
      nitro: padState.nitro || touchState.nitro,
      horn: padState.horn || touchState.horn,
      gamepadConnected: padState.connected,
      touchVisible,
    };
  }

  function setupMobileZoomLock() {
    document.addEventListener(
      "dblclick",
      (e) => {
        e.preventDefault();
      },
      { passive: false }
    );

    ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
      document.addEventListener(
        evt,
        (e) => {
          e.preventDefault();
        },
        { passive: false }
      );
    });

    document.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches && e.touches.length > 1) {
          const target = e.target;
          if (!target || !target.closest || !target.closest("#touch-controls")) {
            e.preventDefault();
          }
        }
      },
      { passive: false }
    );

    let lastTouchEnd = 0;
    let lastTouchTarget = null;
    document.addEventListener(
      "touchend",
      (e) => {
        const now = Date.now();
        const target = e.target;
        const dt = now - lastTouchEnd;
        const sameTarget = target && target === lastTouchTarget;
        lastTouchEnd = now;
        lastTouchTarget = target;
        if (sameTarget && dt > 0 && dt < 340 && (!e.touches || e.touches.length === 0)) {
          const isNativeClickEl =
            target &&
            target.closest &&
            target.closest("button, a, input, select, textarea, label");
          if (!isNativeClickEl) {
            e.preventDefault();
          }
        }
      },
      { passive: false }
    );

    if (window.visualViewport) {
      let resetPending = false;
      window.visualViewport.addEventListener("resize", () => {
        if (resetPending || window.visualViewport.scale <= 1.02) return;
        resetPending = true;
        requestAnimationFrame(() => {
          const meta = document.querySelector('meta[name="viewport"]');
          if (meta) {
            meta.setAttribute(
              "content",
              "width=device-width, initial-scale=1.0, maximum-scale=1.01, user-scalable=no, viewport-fit=cover"
            );
            setTimeout(() => {
              meta.setAttribute(
                "content",
                "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
              );
              resetPending = false;
            }, 40);
          } else {
            resetPending = false;
          }
        });
      });
    }
  }

  function init(actionHooks) {
    actions = actionHooks || {};
    setupTouchControls();
    setupMobileZoomLock();
  }

  return {
    isTouchDevice,
    init,
    poll,
    getInput,
    rumble,
    syncPoliceSirenUI,
    syncManualShiftUI,
    setTouchVisible,
  };
})();