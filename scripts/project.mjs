#!/usr/bin/env node

import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUNTIME_DIR = path.join(ROOT, '.runtime');
const LOG_DIR = path.join(RUNTIME_DIR, 'logs');
const STATE_FILE = path.join(RUNTIME_DIR, 'processes.json');
const command = (process.argv[2] || 'start').toLowerCase();
const flags = new Set(process.argv.slice(3));
const useDocker = flags.has('--docker');
const production = flags.has('--production');
const forceInstall = flags.has('--install');

const color = process.stdout.isTTY
  ? { green: '\x1b[32m', blue: '\x1b[34m', yellow: '\x1b[33m', red: '\x1b[31m', reset: '\x1b[0m' }
  : { green: '', blue: '', yellow: '', red: '', reset: '' };

function say(message, tone = 'blue') {
  process.stdout.write(`${color[tone]}${message}${color.reset}\n`);
}

function fail(message) {
  say(`خطا: ${message}`, 'red');
  process.exitCode = 1;
}

function ensureRuntime() {
  mkdirSync(LOG_DIR, { recursive: true });
}

function readState() {
  try { return JSON.parse(readFileSync(STATE_FILE, 'utf8')); } catch { return null; }
}

function writeState(state) {
  ensureRuntime();
  writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
}

function removeState() {
  rmSync(STATE_FILE, { force: true });
}

function isAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function commandLine(pid) {
  if (!isAlive(pid)) return '';
  if (process.platform === 'win32') {
    const script = `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`;
    const result = spawnSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true });
    return result.status === 0 ? result.stdout.trim() : '';
  }
  const result = spawnSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : '';
}

function belongsToProject(entry) {
  return commandLine(entry.pid).replaceAll('\\', '/').includes(entry.marker);
}

function run(executable, args) {
  const result = spawnSync(executable, args, { cwd: ROOT, stdio: 'inherit', shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`فرمان ${executable} با کد ${result.status} متوقف شد.`);
}

function hasCommand(executable, args = ['--version']) {
  const result = spawnSync(executable, args, { cwd: ROOT, stdio: 'ignore', shell: false, windowsHide: true });
  return !result.error && result.status === 0;
}

function systemPython() {
  const candidates = process.platform === 'win32'
    ? [{ bin: 'py', prefix: ['-3'] }, { bin: 'python', prefix: [] }]
    : [{ bin: 'python3', prefix: [] }, { bin: 'python', prefix: [] }];
  return candidates.find((candidate) => hasCommand(candidate.bin, [...candidate.prefix, '--version'])) || null;
}

function venvPython() {
  return process.platform === 'win32'
    ? path.join(ROOT, 'backend', '.venv', 'Scripts', 'python.exe')
    : path.join(ROOT, 'backend', '.venv', 'bin', 'python');
}

function digestFile(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function markerMatches(markerPath, expected) {
  try { return readFileSync(markerPath, 'utf8').trim() === expected; } catch { return false; }
}

function prepare() {
  if (Number(process.versions.node.split('.')[0]) < 18) {
    throw new Error(`نسخه Node.js فعلی ${process.versions.node} است؛ نسخه ۱۸ یا جدیدتر نصب کنید.`);
  }
  const pythonPath = venvPython();
  if (!existsSync(pythonPath)) {
    const python = systemPython();
    if (!python) throw new Error('Python 3.10 یا جدیدتر پیدا نشد.');
    say('ساخت محیط مجازی Python…', 'yellow');
    run(python.bin, [...python.prefix, '-m', 'venv', path.join('backend', '.venv')]);
  }
  const dependencyMarker = path.join(ROOT, 'backend', '.venv', '.dependencies-ready');
  const requirementsDigest = digestFile(path.join(ROOT, 'backend', 'requirements.txt'));
  const existingPythonReady = hasCommand(pythonPath, ['-c', 'import fastapi, uvicorn, httpx, pydantic, jwt, multipart, openai; from google import genai']);
  const pythonNeedsInstall = forceInstall || (!markerMatches(dependencyMarker, requirementsDigest) && (!existingPythonReady || existsSync(dependencyMarker)));
  if (pythonNeedsInstall) {
    say('نصب وابستگی‌های Python…', 'yellow');
    run(pythonPath, ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', '-r', path.join('backend', 'requirements.txt')]);
  }
  writeFileSync(dependencyMarker, `${requirementsDigest}\n`);
  ensureRuntime();
  const npmMarker = path.join(RUNTIME_DIR, '.npm-dependencies');
  const npmSource = existsSync(path.join(ROOT, 'package-lock.json')) ? path.join(ROOT, 'package-lock.json') : path.join(ROOT, 'package.json');
  const npmDigest = digestFile(npmSource);
  const nextExists = existsSync(path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next'));
  const npmNeedsInstall = forceInstall || (!markerMatches(npmMarker, npmDigest) && (!nextExists || existsSync(npmMarker)));
  if (npmNeedsInstall) {
    say('نصب وابستگی‌های Node.js…', 'yellow');
    run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install']);
  }
  writeFileSync(npmMarker, `${npmDigest}\n`);
  if (production) {
    say('ساخت نسخه production وب…', 'yellow');
    run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']);
  }
}

function portIsOpen(port) {
  return new Promise((resolve) => {
    const req = request({ hostname: '127.0.0.1', port, path: '/', method: 'HEAD', timeout: 700 }, () => resolve(true));
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

function urlIsReady(url) {
  return new Promise((resolve) => {
    const req = request(url, { method: 'GET', timeout: 1000 }, (res) => {
      res.resume();
      resolve(Boolean(res.statusCode && res.statusCode < 500));
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

async function waitFor(url, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await urlIsReady(url)) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

function startDetached(name, executable, args, marker) {
  ensureRuntime();
  const logPath = path.join(LOG_DIR, `${name}.log`);
  const fd = openSync(logPath, 'a');
  const child = spawn(executable, args, {
    cwd: ROOT,
    env: process.env,
    detached: true,
    stdio: ['ignore', fd, fd],
    windowsHide: true,
    shell: false,
  });
  child.unref();
  closeSync(fd);
  return { pid: child.pid, marker, log: path.relative(ROOT, logPath) };
}

async function terminate(entry) {
  if (!isAlive(entry.pid)) return;
  if (!belongsToProject(entry)) {
    say(`PID ${entry.pid} متعلق به پردازش ثبت‌شده پروژه نیست؛ برای ایمنی متوقف نشد.`, 'yellow');
    return;
  }
  if (process.platform === 'win32') {
    spawnSync('taskkill.exe', ['/PID', String(entry.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    return;
  }
  try { process.kill(-entry.pid, 'SIGTERM'); } catch { process.kill(entry.pid, 'SIGTERM'); }
  const deadline = Date.now() + 5_000;
  while (isAlive(entry.pid) && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 150));
  if (isAlive(entry.pid)) {
    try { process.kill(-entry.pid, 'SIGKILL'); } catch { process.kill(entry.pid, 'SIGKILL'); }
  }
}

function compose(args) {
  run(process.platform === 'win32' ? 'docker.exe' : 'docker', ['compose', ...args]);
}

async function start() {
  const current = readState();
  if (current?.mode === 'docker') {
    say('پروژه از قبل با Docker ثبت شده است.', 'yellow');
    return status();
  }
  if (current?.processes?.some((entry) => isAlive(entry.pid) && belongsToProject(entry))) {
    say('پروژه از قبل در حال اجراست.', 'yellow');
    return status();
  }
  removeState();
  if (useDocker) {
    if (!hasCommand(process.platform === 'win32' ? 'docker.exe' : 'docker', ['compose', 'version'])) {
      throw new Error('Docker Compose در دسترس نیست.');
    }
    compose(['up', '--build', '-d']);
    writeState({ mode: 'docker', startedAt: new Date().toISOString() });
  } else {
    if (await portIsOpen(3000) || await portIsOpen(4000)) {
      throw new Error('پورت ۳۰۰۰ یا ۴۰۰۰ در اختیار پردازش دیگری است. اسکریپت هیچ پردازش ناشناسی را نمی‌بندد.');
    }
    prepare();
    const api = startDetached('api', process.execPath, [path.join('scripts', 'start-api.mjs')], 'scripts/start-api.mjs');
    const nextBin = path.join('node_modules', 'next', 'dist', 'bin', 'next');
    const web = startDetached('web', process.execPath, [nextBin, production ? 'start' : 'dev', '-p', '3000'], 'next/dist/bin/next');
    writeState({ mode: 'native', production, startedAt: new Date().toISOString(), processes: [api, web] });
  }
  say('در انتظار آماده‌شدن API و وب…', 'yellow');
  const [apiReady, webReady] = await Promise.all([waitFor('http://127.0.0.1:4000/health'), waitFor('http://127.0.0.1:3000/login')]);
  if (!apiReady || !webReady) {
    await stop();
    throw new Error(`راه‌اندازی کامل نشد (API: ${apiReady ? 'آماده' : 'ناموفق'}، وب: ${webReady ? 'آماده' : 'ناموفق'}).`);
  }
  say('پروژه با موفقیت اجرا شد.', 'green');
  say('وب: http://localhost:3000');
  say('ورود مدیر: http://localhost:3000/admin/login');
  say('مستندات API: http://localhost:4000/docs');
  say('برای توقف: npm run project:stop');
}

async function stop() {
  const state = readState();
  if (useDocker || state?.mode === 'docker') {
    try { compose(['down']); } finally { removeState(); }
    say('سرویس‌های Docker متوقف شدند.', 'green');
    return;
  }
  if (!state?.processes?.length) {
    say('هیچ پردازش ثبت‌شده‌ای برای پروژه وجود ندارد.', 'yellow');
    return;
  }
  for (const entry of [...state.processes].reverse()) await terminate(entry);
  removeState();
  say('وب و API پروژه متوقف شدند.', 'green');
}

async function status() {
  const state = readState();
  const apiReady = await urlIsReady('http://127.0.0.1:4000/health');
  const webReady = await urlIsReady('http://127.0.0.1:3000/login');
  if (!state) {
    say(`وضعیت ثبت‌شده: متوقف | API: ${apiReady ? 'پاسخ‌گو' : 'خاموش'} | وب: ${webReady ? 'پاسخ‌گو' : 'خاموش'}`, apiReady || webReady ? 'yellow' : 'blue');
    return;
  }
  if (state.mode === 'docker') {
    say(`حالت Docker | API: ${apiReady ? 'آماده' : 'ناموفق'} | وب: ${webReady ? 'آماده' : 'ناموفق'}`, apiReady && webReady ? 'green' : 'yellow');
    return;
  }
  for (const entry of state.processes || []) {
    say(`${entry.marker}: ${isAlive(entry.pid) && belongsToProject(entry) ? 'در حال اجرا' : 'متوقف'} (PID ${entry.pid})`);
  }
  say(`سلامت API: ${apiReady ? 'آماده' : 'ناموفق'} | سلامت وب: ${webReady ? 'آماده' : 'ناموفق'}`, apiReady && webReady ? 'green' : 'yellow');
}

function logs() {
  ensureRuntime();
  for (const name of ['api', 'web']) {
    const logPath = path.join(LOG_DIR, `${name}.log`);
    say(`\n--- ${name.toUpperCase()} (${path.relative(ROOT, logPath)}) ---`, 'yellow');
    if (!existsSync(logPath)) { say('هنوز لاگی ثبت نشده است.'); continue; }
    const lines = readFileSync(logPath, 'utf8').trimEnd().split(/\r?\n/);
    process.stdout.write(`${lines.slice(-50).join('\n')}\n`);
  }
}

async function main() {
  process.chdir(ROOT);
  try {
    if (command === 'start') await start();
    else if (command === 'stop') await stop();
    else if (command === 'restart') { await stop(); await start(); }
    else if (command === 'status') await status();
    else if (command === 'logs') logs();
    else if (command === 'setup') { prepare(); say('وابستگی‌ها آماده‌اند.', 'green'); }
    else throw new Error('دستور معتبر نیست. از start، stop، restart، status، logs یا setup استفاده کنید.');
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}

await main();
