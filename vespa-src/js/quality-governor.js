// Adaptive render-resolution governor. Pure logic (no DOM, no three.js) so it can be unit-tested
// in test/vespa-governor.test.mjs.
//
// Feed it the interval between two consecutive full-rate frames. When frames stay slow for several
// measurement windows in a row it steps the resolution down one level, then checks that the step
// actually helped. If it did not (frame rate capped by the OS such as iOS Low Power Mode, or the CPU
// is the bottleneck) it steps back up and stops adjusting, so sharpness is never given away for
// nothing. It never steps up on its own: with vsync there is no way to measure spare headroom.

export function createQualityGovernor(options = {}) {
  const levelCount = Math.max(1, options.levelCount ?? 4);
  const slowMs = options.slowMs ?? 22;               // average interval above this = dropping frames at 60 Hz
  const sampleFrames = options.sampleFrames ?? 45;   // frames per measurement window
  const confirmWindows = options.confirmWindows ?? 2; // slow windows in a row before the first step (ignores one-off jank)
  const warmupFrames = options.warmupFrames ?? 20;   // frames ignored after start / a level change / a resize
  const resumeFrames = options.resumeFrames ?? 4;    // frames ignored after an idle gap
  const spikeMs = options.spikeMs ?? 120;            // single hitches (tab switch, GC) are not evidence
  const minGain = options.minGain ?? 0.12;           // a step must make frames at least 12% faster to be kept
  const onChange = options.onChange || (() => {});

  let level = 0;
  let phase = 'steady'; // 'steady' | 'probing' | 'locked'
  let skip = warmupFrames;
  let sum = 0;
  let count = 0;
  let slowStreak = 0;
  let avgBeforeStep = 0;

  function restartWindow(skipFrames) {
    skip = skipFrames;
    sum = 0;
    count = 0;
  }

  function setLevel(next, reason) {
    level = next;
    restartWindow(warmupFrames);
    onChange(level, reason);
  }

  function sample(dtMs) {
    if (phase === 'locked') return level;
    if (!(dtMs > 0) || dtMs > spikeMs) return level;
    if (skip > 0) {
      skip--;
      return level;
    }
    sum += dtMs;
    count++;
    if (count < sampleFrames) return level;

    const avg = sum / count;
    restartWindow(0);

    if (phase === 'probing') {
      const helped = avg <= avgBeforeStep * (1 - minGain);
      if (!helped) {
        phase = 'locked';
        setLevel(level - 1, 'revert');
        return level;
      }
      phase = 'steady';
      slowStreak = confirmWindows; // sustained slowness was already established before this step
    }

    if (avg > slowMs) {
      slowStreak++;
      if (slowStreak < confirmWindows) return level;
      if (level >= levelCount - 1) {
        phase = 'locked';
        return level;
      }
      avgBeforeStep = avg;
      phase = 'probing';
      slowStreak = 0;
      setLevel(level + 1, 'slow');
    } else {
      slowStreak = 0;
    }
    return level;
  }

  return {
    sample,
    // Frames stopped being consecutive (idle, hidden tab). Keep what was measured, but do not trust
    // the first frames after the gap.
    interrupt() {
      if (skip < resumeFrames) skip = resumeFrames;
    },
    // The amount of work per frame changed (resize, context restore): measure from scratch.
    reset() {
      restartWindow(warmupFrames);
      slowStreak = 0;
      if (phase === 'probing') phase = 'steady';
    },
    getLevel: () => level,
    getPhase: () => phase
  };
}
