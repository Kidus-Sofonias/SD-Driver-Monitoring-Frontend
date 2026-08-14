import { generateMockSensorBurstForScenario } from "../sensorCapture";

/**
 * Regression test for the phantom-dv bug: demo bursts used to backdate their
 * timestamps to `now - duration`, so bursts generated at irregular real-time
 * intervals OVERLAPPED and interleaved samples from different scenario
 * progress states — the live detector then saw fake ±9 m/s speed jumps and
 * stormed emergency-brake events. Bursts must form one continuous timeline.
 */

const SCENARIO = {
  route: [
    { lat: 9.0, lon: 38.7, altitude: 2000 },
    { lat: 9.01, lon: 38.71, altitude: 1990 },
    { lat: 9.02, lon: 38.72, altitude: 1980 },
  ],
  profile: "safe" as const,
  progress: 0.05,
};

function timestampsMs(samples: { timestamp: string }[]) {
  return samples.map((sample) => new Date(sample.timestamp).getTime());
}

test("burst timestamps start at the anchor, never backdated before it", () => {
  const anchor = 1_000_000;
  const { samples } = generateMockSensorBurstForScenario(SCENARIO, anchor);
  const firstTs = new Date(samples[0].timestamp).getTime();
  expect(firstTs).toBeGreaterThanOrEqual(anchor);
});

test("samples within one burst are strictly increasing (monotonic)", () => {
  const { samples } = generateMockSensorBurstForScenario(SCENARIO, 2_000_000);
  const ts = timestampsMs(samples);
  for (let i = 1; i < ts.length; i += 1) {
    expect(ts[i]).toBeGreaterThan(ts[i - 1]);
  }
});

test("consecutive bursts do not overlap — next burst starts after the previous ends", () => {
  const first = generateMockSensorBurstForScenario(SCENARIO, 3_000_000);
  const second = generateMockSensorBurstForScenario(first.nextScenario, first.endMs);

  const firstEnd = new Date(first.samples[first.samples.length - 1].timestamp).getTime();
  const secondStart = new Date(second.samples[0].timestamp).getTime();
  expect(secondStart).toBeGreaterThan(firstEnd);

  // The full timeline must be strictly increasing — no interleaving.
  const all = [...timestampsMs(first.samples), ...timestampsMs(second.samples)];
  for (let i = 1; i < all.length; i += 1) {
    expect(all[i]).toBeGreaterThan(all[i - 1]);
  }
});

test("chained bursts continue the scenario progress (smooth speeds, not resets)", () => {
  const first = generateMockSensorBurstForScenario(SCENARIO, 4_000_000);
  const second = generateMockSensorBurstForScenario(first.nextScenario, first.endMs);
  // Progress should have advanced, so the second burst's midpoint speed
  // should be in a similar band — and crucially the timestamps keep flowing.
  expect(second.nextScenario.progress).toBeGreaterThan(first.nextScenario.progress);
  expect(second.samples.length).toBe(first.samples.length);
});

test("scenario rollover blends speed — no phantom jump at the boundary", () => {
  // Previous scenario ended at 22 m/s; new scenario starts near its launch
  // ramp (~5 m/s). Without blending this is a -17 m/s discontinuity = phantom
  // emergency brake. The first samples must stay near the old speed and
  // converge gradually.
  const { samples } = generateMockSensorBurstForScenario(SCENARIO, 5_000_000, 22);
  const firstSpeed = samples[0].speed ?? 0;
  const lastSpeed = samples[samples.length - 1].speed ?? 0;
  expect(Math.abs(firstSpeed - 22)).toBeLessThanOrEqual(5);
  // The burst converges toward the scenario's own speeds by the end.
  expect(lastSpeed).toBeGreaterThan(4);
});
