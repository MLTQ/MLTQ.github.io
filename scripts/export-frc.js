#!/usr/bin/env node
// Export a bounded, lossless selection of the existing FRC saved-field viewer.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/export-frc.js /absolute/path/to/FRC');
const saved = path.join(source, 'outputs/material_experiment_volume_20mt_10ns_display');
const templates = path.join(source, 'visualizations/material_fields');
const target = path.join(root, 'static/frc');
const data = JSON.parse(fs.readFileSync(path.join(saved, 'display_data.json'), 'utf8'));
const originalCount = data.frames.length;
const selected = data.frames.filter((_, i) => i % 10 === 0 || i === originalCount - 1);
data.frames = selected;
data.initial_frame = Math.min(12, selected.length - 1);
data.playback_fps = 5;
data.display_interval_ns *= 10;
data.scope += ` Website edition: ${selected.length} of ${originalCount} saved states, every tenth state plus the endpoint. Original timestamps and field samples are unchanged; no intermediate states are synthesized.`;
const assets = [];
for (const frame of selected) {
  for (const ref of [frame, frame.volume]) {
    const original = fs.readFileSync(path.join(saved, ref.url));
    const zipped = gzipSync(original, { level: 9 });
    if (!gunzipSync(zipped).equals(original)) throw new Error('Lossless export failed');
    assets.push({ source: ref.url, sha256: createHash('sha256').update(original).digest('hex') });
    ref.url += '.gz';
    const destination = path.join(target, ref.url);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, zipped);
  }
}
fs.writeFileSync(path.join(target, 'display_data.json'), JSON.stringify(data));
fs.writeFileSync(path.join(target, 'provenance.json'), JSON.stringify({
  source: 'material_experiment_volume_20mt_10ns_display',
  original_states: originalCount, exported_states: selected.length,
  selection: 'Every tenth saved state plus final endpoint; original numeric arrays and timestamps.',
  assets,
}, null, 2) + '\n');
for (const name of ['material_experiment_3d.png', 'material_experiment_sections.png']) {
  fs.copyFileSync(path.join(saved, name), path.join(target, name));
}
fs.mkdirSync(path.join(root, 'static/media/frc'), { recursive: true });
fs.copyFileSync(path.join(saved, 'browser_view.jpg'), path.join(root, 'static/media/frc/field-viewer.jpg'));

let html = fs.readFileSync(path.join(templates, 'volume.html'), 'utf8');
const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
fs.writeFileSync(path.join(target, 'viewer.css'), style + '\n.archive-back{display:inline-block;margin-bottom:20px;font-size:12px;text-decoration:none}.archive-back:hover{text-decoration:underline}\n');
html = html.replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="viewer.css">')
  .replace('<title>FRC sandbox · Plasma volume</title>', '<title>FRC · Inside the plasma — AZOA ONLINE</title>')
  .replace('<main>', '<main><a class="archive-back" href="../projects/frc.html">← FRC / AZOA ONLINE</a>')
  .replace('FRC sandbox / saved simulation', 'Field-Reversed Configuration / saved simulation')
  .replace('<option value="4" selected>384</option>', '<option value="4">384</option>')
  .replace('<option value="1">96</option>', '<option value="1" selected>96</option>')
  .replace(/<script>[\s\S]*?<\/script>/, '<script type="module" src="viewer.js"></script><noscript><p>This interactive viewer needs JavaScript. <a href="material_experiment_3d.png">View the static scientific overview.</a></p></noscript>');
fs.writeFileSync(path.join(target, 'index.html'), html);
const volume = fs.readFileSync(path.join(templates, 'volume.js'), 'utf8').replace('function createVolumeRenderer', 'export function createVolumeRenderer');
fs.writeFileSync(path.join(target, 'volume.js'), volume);
let viewer = fs.readFileSync(path.join(templates, 'viewer.js'), 'utf8');
const originalLoader = "const response=await fetch(entry.url,{cache:'no-store'});if(!response.ok)throw new Error('Frame could not be loaded ('+response.status+').');const value={...await response.json(),...entry};if(entry.volume){const raw=await fetch(entry.volume.url);if(!raw.ok)throw new Error('Current volume could not be loaded ('+raw.status+').');value.volume_data=new Float32Array(await raw.arrayBuffer());";
if (!viewer.includes(originalLoader)) throw new Error('Upstream frame loader changed; review before exporting.');
viewer = viewer.replace(originalLoader, "const value={...JSON.parse(new TextDecoder().decode(await readAsset(entry.url))),...entry};if(entry.volume){value.volume_data=new Float32Array(await readAsset(entry.volume.url));");
fs.writeFileSync(path.join(target, 'viewer.js'), `import { createVolumeRenderer } from './volume.js';
import { readAsset } from './data-loader.js';
let DATA;
try {
  DATA = JSON.parse(new TextDecoder().decode(await readAsset('display_data.json')));
} catch (error) {
  document.getElementById('status').textContent = 'Unable to load saved fields. ' + error.message;
  throw error;
}
` + viewer + "\ndocument.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); });\n");
console.log(`Exported ${selected.length} original states (${selected[0].time_us}–${selected.at(-1).time_us} µs).`);
