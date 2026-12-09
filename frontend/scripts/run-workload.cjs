// Keep the npm-provided interpreter and CLI when forwarding user arguments.
const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const os = require('node:os');
const path = require('node:path');

const [memory, target, ...args] = process.argv.slice(2);
const npm = [process.execPath, process.env.npm_execpath, 'run', target, '--', ...args];
const managedHost = os.platform() === 'linux' && /microsoft/i.test(os.release())
  && os.homedir() === '/home/matth' && os.hostname() === 'DESKTOP-KIV4Q9R';

const queue = path.join(os.homedir(), '.local/bin/wsl-work');
if (target === '--check-scope') {
  if (!managedHost) process.exit(0);
  const check = spawnSync(queue, ['inside', '--memory', memory, '--cpus', '4'], { stdio: 'inherit' });
  process.exit(check.status ?? 1);
}

let command = npm;
let env = process.env;
if (managedHost) {
  const names = ['HOME', 'USER', 'PATH', 'LANG', 'LC_ALL', 'TZ', 'TERM', 'CI',
    'XDG_RUNTIME_DIR', 'DBUS_SESSION_BUS_ADDRESS', 'PUBLIC_FORMS_ENABLED',
    'PLAYWRIGHT_BROWSERS_PATH', 'PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH', 'NODE_ENV'];
  env = Object.fromEntries(names.filter(name => process.env[name] !== undefined)
    .map(name => [name, process.env[name]]));
  const operation = process.env.WSL_WORK_OPERATION || randomUUID();
  console.error(`Queue operation ${operation}`);
  command = [queue, 'run',
    '--operation', operation, '--memory', memory, '--cpus', '4',
    '--label', `${process.env.npm_package_name}: ${target}`, '--', ...npm];
}

const result = spawnSync(command[0], command.slice(1), { stdio: 'inherit', env });
if (result.error) console.error(`Workload launcher failed: ${result.error.code}`);
process.exitCode = result.status ?? (result.signal ? 128 + os.constants.signals[result.signal] : 1);
