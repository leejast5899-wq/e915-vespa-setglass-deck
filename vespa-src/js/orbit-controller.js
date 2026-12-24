// Zero-dependency mobile-first orbit/pinch/pan controller using Pointer Events.
import * as THREE from 'three';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export class VespaOrbitController {
  constructor(camera, domElement, options = {}) {
    this.camera = camera;
    this.el = domElement;
    this.minDistance = options.minDistance ?? 1.25;
    this.maxDistance = options.maxDistance ?? 9.5;
    this.minPolar = options.minPolar ?? 0.14;
    this.maxPolar = options.maxPolar ?? Math.PI / 2 - 0.04;
    this.rotateSpeed = options.rotateSpeed ?? 0.0072;
    this.panSpeed = options.panSpeed ?? 0.0022;
    this.damping = options.damping ?? 9.5;
    this.onInteractStart = options.onInteractStart || (() => {});
    this.onDoubleTap = options.onDoubleTap || (() => {});
    // A short press without movement. Reported after the double-tap window, so the two never clash.
    this.onTap = options.onTap || (() => {});
    this.enabled = true;
    this.tapTimer = 0;
    this.pressAt = 0;
    this.pressMoved = 0;
    // Called whenever input moves a goal, so a render-on-demand loop can wake up.
    this.onChange = options.onChange || (() => {});

    this.target = new THREE.Vector3(0, 0.66, 0);
    this.targetGoal = this.target.clone();

    this.spherical = new THREE.Spherical();
    this.sphericalGoal = new THREE.Spherical();

    const offset = camera.position.clone().sub(this.target);
    this.spherical.setFromVector3(offset);
    this.sphericalGoal.copy(this.spherical);

    this.flying = false;
    this.atRest = false;
    this.pointers = new Map();
    this.lastPinchDist = 0;
    this.lastMid = { x: 0, y: 0 };
    this.lastTapTime = 0;
    this.lastTapPos = { x: 0, y: 0 };
    this.dragging = false;

    this._rightVec = new THREE.Vector3();
    this._upVec = new THREE.Vector3();
    this._offset = new THREE.Vector3();

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onContextMenu = (e) => e.preventDefault();

    this.el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove, { passive: false });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.el.addEventListener('wheel', this._onWheel, { passive: false });
    this.el.addEventListener('contextmenu', this._onContextMenu);
  }

  _interruptFlight() {
    if (this.flying) this.flying = false;
  }

  _handlePointerDown(e) {
    if (e.button === 1 || !this.enabled) return;
    this._interruptFlight();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button });
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without capture support
    }

    if (this.pointers.size === 1) {
      // Detect double tap / double click
      const now = performance.now();
      const dx = e.clientX - this.lastTapPos.x;
      const dy = e.clientY - this.lastTapPos.y;
      if (now - this.lastTapTime < 290 && Math.hypot(dx, dy) < 28 && e.button === 0) {
        this.lastTapTime = 0;
        this.pressMoved = 99;
        clearTimeout(this.tapTimer);
        this.onDoubleTap();
      } else {
        this.lastTapTime = now;
        this.lastTapPos = { x: e.clientX, y: e.clientY };
        this.pressAt = now;
        this.pressMoved = 0;
      }
      this.dragging = true;
      this.onInteractStart();
    } else if (this.pointers.size === 2) {
      this.pressMoved = 99;
      const [a, b] = Array.from(this.pointers.values());
      this.lastPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      this.lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.onInteractStart();
    }
    this.onChange();
  }

  _panBy(dx, dy) {
    const scale = this.sphericalGoal.radius * this.panSpeed;
    this.camera.matrix.extractBasis(this._rightVec, this._upVec, this._offset);
    this.targetGoal.addScaledVector(this._rightVec, -dx * scale);
    this.targetGoal.addScaledVector(this._upVec, dy * scale);
    this.targetGoal.x = clamp(this.targetGoal.x, -1.6, 1.6);
    this.targetGoal.y = clamp(this.targetGoal.y, 0.12, 1.65);
    this.targetGoal.z = clamp(this.targetGoal.z, -1.6, 1.6);
  }

  _handlePointerMove(e) {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    if (e.cancelable) e.preventDefault();

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;
    this.pressMoved += Math.abs(dx) + Math.abs(dy);

    if (this.pointers.size === 1) {
      const isPan = prev.button === 2 || e.shiftKey;
      if (isPan) {
        this._panBy(dx, dy);
      } else {
        const scale = e.pointerType === 'touch' ? 1.15 : 1.0;
        this.sphericalGoal.theta -= dx * this.rotateSpeed * scale;
        this.sphericalGoal.phi = clamp(
          this.sphericalGoal.phi - dy * this.rotateSpeed * scale,
          this.minPolar,
          this.maxPolar
        );
      }
    } else if (this.pointers.size >= 2) {
      const [a, b] = Array.from(this.pointers.values());
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

      if (this.lastPinchDist > 4) {
        const factor = this.lastPinchDist / Math.max(4, dist);
        this.sphericalGoal.radius = clamp(
          this.sphericalGoal.radius * factor,
          this.minDistance,
          this.maxDistance
        );
      }
      this._panBy(mid.x - this.lastMid.x, mid.y - this.lastMid.y);

      this.lastPinchDist = dist;
      this.lastMid = mid;
    }
    this.onChange();
  }

  _handlePointerUp(e) {
    if (!this.pointers.delete(e.pointerId)) return;
    if (this.pointers.size < 2) this.lastPinchDist = 0;
    if (this.pointers.size === 0) this.dragging = false;
    if (e.type === 'pointerup' && this.pressMoved < 9 && performance.now() - this.pressAt < 350) {
      const { clientX, clientY } = e;
      clearTimeout(this.tapTimer);
      this.tapTimer = setTimeout(() => this.onTap(clientX, clientY), 230);
    }
    this.onChange();
  }

  _handleWheel(e) {
    if (e.cancelable) e.preventDefault();
    if (!this.enabled) return;
    this._interruptFlight();
    const factor = Math.exp(e.deltaY * 0.0012);
    this.sphericalGoal.radius = clamp(
      this.sphericalGoal.radius * factor,
      this.minDistance,
      this.maxDistance
    );
    this.onChange();
  }

  flyTo(posArr, lookArr, instant = false) {
    const targetVec = new THREE.Vector3(lookArr[0], lookArr[1], lookArr[2]);
    const posVec = new THREE.Vector3(posArr[0], posArr[1], posArr[2]);
    const offset = posVec.sub(targetVec);
    const goalSph = new THREE.Spherical().setFromVector3(offset);
    goalSph.radius = clamp(goalSph.radius, this.minDistance, this.maxDistance);
    goalSph.phi = clamp(goalSph.phi, this.minPolar, this.maxPolar);

    // Shortest angular delta for theta so camera never spins the long way around
    let deltaTheta = goalSph.theta - this.spherical.theta;
    while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
    while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;
    goalSph.theta = this.spherical.theta + deltaTheta;

    this.targetGoal.copy(targetVec);
    this.sphericalGoal.copy(goalSph);
    this.flying = !instant;
    this.atRest = false;

    if (instant) {
      this.target.copy(targetVec);
      this.spherical.copy(goalSph);
      this._apply();
    }
    this.onChange();
  }

  goalOffset() {
    this._offset.setFromSpherical(this.sphericalGoal);
    return [this._offset.x, this._offset.y, this._offset.z];
  }

  targetToVector(out) { return out.copy(this.target); }

  // Takes over from wherever something else left the camera.
  syncFromCamera() {
    this.camera.getWorldDirection(this._offset);
    const reach = Math.max(1, this.camera.position.length() * 0.8);
    this.target.copy(this.camera.position).addScaledVector(this._offset, reach);
    this.targetGoal.copy(this.target);
    this.spherical.setFromVector3(this._offset.multiplyScalar(-reach));
    this.sphericalGoal.copy(this.spherical);
    this.atRest = false;
  }

  _apply() {
    this._offset.setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(this._offset);
    this.camera.lookAt(this.target);
  }

  // Advances the damped camera. Returns false once the camera has settled exactly on its goal,
  // so the caller can stop rendering until the next input.
  update(dt) {
    const s = this.spherical;
    const g = this.sphericalGoal;
    const dRadius = g.radius - s.radius;
    const dPhi = g.phi - s.phi;
    const dTheta = g.theta - s.theta;
    const settled =
      this.target.distanceToSquared(this.targetGoal) < 1e-8 &&
      Math.abs(dRadius) < 1e-4 &&
      Math.abs(dPhi) < 1e-4 &&
      Math.abs(dTheta) < 1e-4;

    if (settled) {
      if (this.atRest) return false;
      this.target.copy(this.targetGoal);
      s.radius = g.radius;
      s.phi = g.phi;
      s.theta = g.theta;
      this.flying = false;
      this.atRest = true;
      this._apply();
      return true;
    }

    this.atRest = false;
    const alpha = 1 - Math.exp(-this.damping * dt);
    this.target.lerp(this.targetGoal, alpha);
    s.radius += dRadius * alpha;
    s.phi += dPhi * alpha;
    s.theta += dTheta * alpha;

    if (this.flying) {
      const done =
        this.target.distanceToSquared(this.targetGoal) < 0.0001 &&
        Math.abs(s.radius - g.radius) < 0.005 &&
        Math.abs(s.phi - g.phi) < 0.003 &&
        Math.abs(s.theta - g.theta) < 0.003;
      if (done) this.flying = false;
    }

    this._apply();
    return true;
  }

  dispose() {
    this.el.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.el.removeEventListener('wheel', this._onWheel);
    this.el.removeEventListener('contextmenu', this._onContextMenu);
  }
}
