// Menjalankan server dan client sekaligus. Jika salah satu berhenti, yang lain ikut dihentikan.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = (path) => fileURLToPath(new URL(path, import.meta.url));

const processes = [
  spawn(process.execPath, ['--watch', 'index.js'], { cwd: dir('../server'), stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { cwd: dir('../client'), stdio: 'inherit' }),
];

const stopAll = () => processes.forEach((child) => child.kill());

processes.forEach((child) => {
  child.on('exit', (code) => {
    process.exitCode ||= code ?? 0;
    stopAll();
  });
});

process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);
