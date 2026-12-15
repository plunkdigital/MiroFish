// Keep npm's own interpreter and CLI when forwarding user arguments.
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');

const [memory, target, ...args] = process.argv.slice(2);
const npm = [process.execPath, process.env.npm_execpath, 'run', target, '--', ...args];
const managedHost = os.platform() === 'linux' && /microsoft/i.test(os.release())
  && os.homedir() === '/home/matth' && os.hostname() === 'DESKTOP-KIV4Q9R';

if (managedHost) {
  const adapter = path.join(os.homedir(), '.local/lib/wsl-work-queue/npm-workload.cjs');
  process.exitCode = require(adapter)(memory, target, npm);
} else if (target !== '--check-scope') {
  const result = spawnSync(npm[0], npm.slice(1), { stdio: 'inherit' });
  if (result.error) console.error(`Workload launcher failed: ${result.error.code}`);
  process.exitCode = result.status ?? (result.signal ? 128 + os.constants.signals[result.signal] : 1);
}
