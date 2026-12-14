import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { EventLog } from './eventLog.js';

describe('EventLog', () => {
  it('menulis satu baris JSON per event di file sesi', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ssi-log-'));
    try {
      const log = new EventLog(join(dir, 'nested'), () => 1000);
      const file = log.start('../budi/../x');
      assert.match(file, /events-.._budi_.._x-1000\.log$/);
      log.write({ type: 'comment', userId: '1', username: 'a', avatarUrl: '', value: '1' });
      log.write({ type: 'follow', userId: '2', username: 'b', avatarUrl: '', value: null });
      log.stop();
      log.write({ type: 'share' }); // sesudah stop tidak ditulis
      const lines = readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
      assert.equal(lines.length, 2);
      assert.deepEqual(lines[0], { t: 1000, type: 'comment', userId: '1', username: 'a', avatarUrl: '', value: '1' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('gagal menulis tidak melempar error', () => {
    const log = new EventLog('Z:/folder/tidak/ada\0');
    assert.doesNotThrow(() => {
      log.start('budi');
      log.write({ type: 'like' });
    });
  });
});
