import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
const candidates = process.platform === 'win32'
  ? [path.join(root, 'backend', '.venv', 'Scripts', 'python.exe'), 'py', 'python']
  : [path.join(root, 'backend', '.venv', 'bin', 'python3'), path.join(root, 'backend', '.venv', 'bin', 'python'), 'python3', 'python'];
const executable = candidates.find((item) => item.includes(path.sep) ? existsSync(item) : true);
if (!executable) throw new Error('Python 3 یافت نشد. ابتدا اسکریپت راه‌انداز سیستم‌عامل را اجرا کنید.');
const ingestMode = process.argv[2] === '--ingest';
const args = executable === 'py' ? ['-3'] : [];
if (ingestMode) {
  args.push('-m', 'backend.ingest_cli', ...process.argv.slice(3));
} else {
  args.push('-m', 'uvicorn', 'backend.main:app', '--host', '0.0.0.0', '--port', process.env.API_PORT || '4000');
}
const child = spawn(executable, args, { cwd: root, stdio: 'inherit', env: process.env, shell: false });
child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
