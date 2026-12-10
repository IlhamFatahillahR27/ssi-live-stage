// Uji suara di TikTok LIVE Studio: halaman memutar satu MP3 lalu TTS bahasa Indonesia tiap 10 detik.
// Pakai: node scripts/probe-tts.js, lalu buka http://localhost:3999
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const PORT = 3999;
const sfx = new URL('../client/public/assets/audio/sfx/global/follow.mp3', import.meta.url);

const page = `<!doctype html>
<html lang="id">
<meta charset="utf-8">
<title>Uji TTS</title>
<body style="background:#1E242B;color:#fff;font:24px sans-serif;padding:24px">
<h1 style="color:#FAF50A">Uji TTS</h1>
<button id="play" style="font-size:28px;padding:12px 32px">Putar sekarang</button>
<div id="log"></div>
<script>
const log = (message) => {
  const line = document.createElement('p');
  line.textContent = message;
  document.getElementById('log').prepend(line);
  fetch('/log', { method: 'POST', body: message });
};

const playSfx = () =>
  new Audio('/sfx.mp3').play()
    .then(() => log('MP3: diputar'))
    .catch((error) => log('MP3: gagal, ' + error.name));

const speak = () => {
  if (!('speechSynthesis' in window)) return log('TTS: speechSynthesis tidak tersedia');
  const voices = speechSynthesis.getVoices();
  const indonesian = voices.filter((voice) => voice.lang.toLowerCase().startsWith('id'));
  log('TTS: ' + voices.length + ' suara terpasang, bahasa Indonesia: ' +
    (indonesian.map((voice) => voice.name).join(', ') || 'tidak ada'));
  const utterance = new SpeechSynthesisUtterance('Halo, ini uji suara. Selamat datang di Paris.');
  utterance.lang = 'id-ID';
  if (indonesian[0]) utterance.voice = indonesian[0];
  utterance.onstart = () => log('TTS: mulai bicara');
  utterance.onend = () => log('TTS: selesai bicara');
  utterance.onerror = (event) => log('TTS: error, ' + event.error);
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
};

const run = () => {
  playSfx();
  setTimeout(speak, 2500);
};

document.getElementById('play').onclick = run;
log(navigator.userAgent);
run();
setInterval(run, 10000);
</script>
</body>
</html>`;

createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/log') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      console.log(body.slice(0, 300));
      res.end();
    });
    return;
  }
  if (req.url === '/sfx.mp3') {
    res.writeHead(200, { 'content-type': 'audio/mpeg' });
    res.end(readFileSync(sfx));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(page);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Halaman uji TTS di http://localhost:${PORT}`);
});
