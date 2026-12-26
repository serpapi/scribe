import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { saveFile, saveLibraryBook, getYtdlpVideoInfo } from '../src/main.js';

// Stand-ins exercise the real child-process pipes without YouTube or an API key.
async function fixture(t) {
    const dir = await mkdtemp(path.join(tmpdir(), 'scribe-'));
    const previous = process.env.PATH;
    t.after(async () => {
        process.env.PATH = previous;
        await rm(dir, { recursive: true, force: true });
    });
    process.env.PATH = dir + path.delimiter + previous;
    return {
        dir,
        command: (name, body) => writeFile(path.join(dir, name),
            '#!/usr/bin/env node\n' + body, { mode: 0o755 })
    };
}

test('yt-dlp yields to other requests and preserves the video ID', async (t) => {
    const { command } = await fixture(t);
    await command('yt-dlp', 'console.log(JSON.stringify({ title: process.argv.at(-1) }))');
    let ran = false;
    setImmediate(() => { ran = true; });
    const info = await getYtdlpVideoInfo('-abcdefghij');
    assert.equal(ran, true);
    assert.equal(info.videoTitle, '-abcdefghij');
});

test('Pandoc yields to other requests and receives the entire transcript', async (t) => {
    const { dir, command } = await fixture(t);
    await command('pandoc', "process.stdin.pipe(require('fs').createWriteStream(process.argv.at(-1)))");
    const outputPath = path.join(dir, 'A book.html');
    const text = 'Hello 世界\n'.repeat(150000);
    let ran = false;
    setImmediate(() => { ran = true; });
    const saved = await saveFile({ outputPath, outputFormat: 'html' }, text);
    assert.equal(ran, true);
    assert.equal(saved, outputPath);
    assert.equal(await readFile(saved, 'utf8'), text);
});

test('failed conversion preserves the previous book and releases the queue', async (t) => {
    const { dir, command } = await fixture(t);
    await command('pandoc', `
        require('fs').writeFileSync(process.argv.at(-1), 'partial');
        process.stderr.write('conversion failed');
        process.exitCode = 1;
    `);
    await command('yt-dlp', 'console.log(JSON.stringify({ title: "Next" }))');
    const outputPath = path.join(dir, 'book.html');
    await writeFile(outputPath, 'original');
    const before = await readdir(dir);
    await assert.rejects(saveLibraryBook({ outputPath, outputFormat: 'html' },
        'x'.repeat(2_000_000)), /conversion failed/);
    assert.equal(await readFile(outputPath, 'utf8'), 'original');
    assert.deepEqual(await readdir(dir), before);
    assert.equal((await getYtdlpVideoInfo('next')).videoTitle, 'Next');
});

test('simultaneous conversions publish complete files without overlapping children', async (t) => {
    const { dir, command } = await fixture(t);
    await command('pandoc', `
        const fs = require('fs');
        const lock = __filename + '.lock';
        fs.writeFileSync(lock, '', { flag: 'wx' });
        const output = fs.createWriteStream(process.argv.at(-1));
        output.on('finish', () => fs.unlinkSync(lock));
        process.stdin.pipe(output);
    `);
    const outputPath = path.join(dir, 'book.html');
    const settings = { outputPath, outputFormat: 'html' };
    await Promise.all(['first', 'second'].map(text => saveLibraryBook(settings, text)));
    assert.ok(['first', 'second'].includes(await readFile(outputPath, 'utf8')));
    assert.deepEqual((await readdir(dir)).sort(), ['book.html', 'pandoc']);
});

test('Markdown is published without invoking Pandoc', async (t) => {
    const { dir } = await fixture(t);
    const outputPath = path.join(dir, 'book.md');
    assert.equal(await saveLibraryBook({ outputPath, outputFormat: 'md' }, 'text'), outputPath);
    assert.equal(await readFile(outputPath, 'utf8'), 'text');
    assert.deepEqual(await readdir(dir), ['book.md']);
});
