// The owner's rule for browser runs: load < 12 and swap free > 500 MB, otherwise sleep 60 s and re-check. Never give up.
import { execFileSync } from 'node:child_process';
export function machineState() {
  const load = Number(execFileSync('sysctl', ['-n', 'vm.loadavg'], { encoding: 'utf8' }).trim().replace(/[{}]/g, '').trim().split(/\s+/)[0]);
  const swap = execFileSync('sysctl', ['-n', 'vm.swapusage'], { encoding: 'utf8' });
  const free = Number((swap.match(/free = ([\d.]+)M/) ?? [])[1] ?? 0);
  return { load, free };
}
export async function gate(label = '') {
  for (;;) {
    const { load, free } = machineState();
    if (load < 12 && free > 500) return;
    console.log(`gate ${label}: load ${load} swap free ${free} MB; sleeping 60 s`);
    await new Promise(r => setTimeout(r, 60000));
  }
}
