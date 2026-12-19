export const periods = [5, 10, 20];
export const names = ["InputTask", "LightTask", "DiagTask"];
export const budgets = [1, 3, 5];
export function simulate(cost: number[], preempt: boolean) {
  const load = cost.reduce((u, n, i) => u + n / periods[i], 0);
  const jobs: {
    i: number;
    start: number;
    due: number;
    left: number;
    finish: number;
  }[] = [];
  const slots: number[] = [];
  let running = -1;
  for (let t = 0; t < 40; t++) {
    periods.forEach((p, i) => {
      if (t % p === 0)
        jobs.push({ i, start: t, due: t + p, left: cost[i], finish: -1 });
    });
    if (preempt || running < 0)
      running = jobs.findIndex(
        (j) =>
          j.left &&
          j.i === Math.min(...jobs.filter((j) => j.left).map((j) => j.i)),
      );
    const j = jobs[running];
    slots.push(j?.i ?? -1);
    if (j && --j.left === 0) {
      j.finish = t + 1;
      running = -1;
    }
  }
  return {
    slots,
    jobs,
    load: Math.round(load * 100),
    missed: jobs.filter((j) => j.finish === -1 || j.finish > j.due),
  };
}
