const fs = require('fs');
const path = require('path');

const candidates = [
  '../node_modules/spessasynth_lib/dist/spessasynth_processor.min.js',
  '../node_modules/spessasynth_lib/dist/spessasynth_processor.js',
  'node_modules/spessasynth_lib/dist/spessasynth_processor.min.js',
  'node_modules/spessasynth_lib/dist/spessasynth_processor.js',
  'node_modules/spessasynth_lib/synthetizer/worklet_system/worklet_processor.js',
  'node_modules/spessasynth_lib/src/synthetizer/worklet_system/worklet_processor.js',
].map(p => path.resolve(__dirname, '..', p));

const outDir = path.resolve(__dirname, '..', 'public', 'spessasynth');
const outFile = path.join(outDir, 'spessasynth_processor.js');

const source = candidates.find(file => fs.existsSync(file));
if (!source) {
  console.warn('[spessasynth] Worklet processor not found. GM SoundFont preview will fall back to built-in synth.');
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(source, outFile);
console.log(`[spessasynth] Copied worklet processor to ${path.relative(process.cwd(), outFile)}`);
