import mysql from 'mysql2/promise';

const db = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'beat_inspiration',
};

const keysMinor = ['F minor', 'D minor', 'A minor', 'C minor', 'G minor', 'E minor'];
const keysPop = ['A minor', 'C major', 'G major', 'F major', 'D minor', 'E minor'];

function lines(items) {
  return items.join('\n');
}

function style({
  id, name, category, desc, bpm, range, keys = keysMinor, swing = 0,
  harmony, melody, bass, drums, progressions, production, instruments,
}) {
  return {
    id,
    name,
    parent_style: category,
    description: desc,
    bpm_default: bpm,
    bpm_min: range[0],
    bpm_max: range[1],
    recommended_keys: keys,
    swing,
    time_signature: '4/4',
    harmonic_character: lines(harmony),
    melodic_character: lines(melody),
    bass_character: lines(bass),
    drum_character: lines(drums),
    common_progressions: progressions,
    production_notes: lines(production),
    instrument_guidance: instruments.trim(),
    is_active: 1,
  };
}

const styles = [
  style({
    id: 'jazz-hiphop',
    name: 'Jazz Hip-Hop',
    category: 'boom-bap',
    desc: '爵士采样、松弛鼓点和温暖和声驱动的 classic hip-hop，适合 Nujabes、A Tribe Called Quest、J Dilla 式灵感。',
    bpm: 90, range: [78, 98], swing: 0.55,
    harmony: ['以 m7、maj7、m9、13 和弦为主，重视声部连接而不是流行套路。', '可以使用 ii-V、平行和弦、半音经过和弦，但不要像爵士练习题。', '很多时候和声来自 Rhodes/Guitar/Sample Chop 的 implied harmony。'],
    melody: ['短 jazz phrase、horn stab、Rhodes fragment 更自然。', '旋律要像采样片段，不要每小节重新作曲。', '可以使用蓝调音、9 音、11 音做轻微色彩。'],
    bass: ['Finger Bass 或 Upright Bass 可以做短 walking phrase。', '低频要跟鼓有 pocket，不要铺满。', '偶尔用半音经过音增加老派律动。'],
    drums: ['MPC/SP-1200 感的 swing 鼓点。', 'Snare 在 2/4，kick 有轻微推拉。', 'Hi-hat 有 swing，ghost notes 和轻微 velocity 差异重要。'],
    progressions: [['Dm9', 'G13', 'Cmaj7', 'Am7'], ['Fm9', 'Bb13', 'Ebmaj7', 'Cm7'], ['Am7', 'D9', 'Gmaj7', 'Gmaj7']],
    production: ['鼓和采样要有轻微 grit，不要太干净。', 'Rhodes/Guitar 加 tape warmth、room reverb。', '保留低频空间，让 bass 和 kick 各自呼吸。'],
    instruments: `
Instrument pool:
- Rhodes / Wurlitzer: chords, sparse stabs, warm support
- Jazz Guitar: sample-like chord fragments
- Upright Bass / Finger Bass: support bass
- Sax / Trumpet / Vibraphone: short lead or accent
Avoid: busy piano runs, cinematic pads, modern trap 808 dominance.
`,
  }),
  style({
    id: 'lofi-hiphop',
    name: 'Lo-Fi Hip-Hop',
    category: 'boom-bap',
    desc: '温暖、低保真、尘土感的 loop beat，核心是留白、短 motif、柔和采样和松弛鼓点。',
    bpm: 78, range: [68, 88], keys: ['D minor', 'A minor', 'F major', 'C major', 'E minor'], swing: 0.5,
    harmony: ['偏静态或慢速变化，m7、maj7、add9、sus2 很常见。', '和弦不需要复杂，但 voicing 要温暖、开放、低动态。', '允许一个 2 小节 loop 重复整段。'],
    melody: ['旋律像旧唱片里的碎片：短、柔、重复。', '常用 piano/Rhodes/guitar/vibraphone 的不完整句子。', '休止比音符更重要。'],
    bass: ['柔和 sub 或 finger bass，轻轻托住根音。', '避免复杂 bass solo。', '低频可以略糊，但不要盖住 kick。'],
    drums: ['松弛、带 swing、带灰尘的鼓。', 'Snare/Clap 可以偏后，ghost notes 很关键。', 'Hat 不要太亮，力度有自然波动。'],
    progressions: [['Dm9', 'Gm7', 'Cmaj7', 'Am7'], ['Fmaj7', 'Em7', 'Dm7', 'G7'], ['Am7', 'Dm7', 'G7', 'Cmaj7']],
    production: ['使用 tape saturation、wow/flutter、vinyl noise。', '高频柔化，避免现代锐利感。', '不要过度编曲，2-4 条音乐轨往往更好。'],
    instruments: `
Instrument pool:
- Felt Piano / Rhodes: sparse chords or short motif
- Nylon/Jazz Guitar: warm loop fragments
- Vibraphone / Music Box: tiny melodic hook
- Soft Pad: barely audible texture
- Finger Bass / Warm Sub: simple support
Avoid: full pop arrangement, dense lead lines, bright aggressive hats.
`,
  }),
  style({
    id: 'east-coast',
    name: 'East Coast Boom Bap',
    category: 'boom-bap',
    desc: '纽约街头感、硬朗采样和 punchy drums，适合 Nas、Mobb Deep、DJ Premier 式灵感。',
    bpm: 92, range: [84, 100], swing: 0.42,
    harmony: ['和声常来自 sample chop，不一定有完整 chord track。', '小调、阴暗 soul/jazz 片段、半音 bass movement 常见。', '可以只用一个 sample phrase 形成 harmonic identity。'],
    melody: ['Horn stab、string stab、piano chop 比长旋律更像这个风格。', '短句重复，强调头点和切片。', '避免甜美流行 lead。'],
    bass: ['低频短促、硬朗，常跟 kick 配合。', '可以用 filtered bass 或 sampled bass。', '不要太滑，不要现代 808 太主导。'],
    drums: ['Kick/snare punch 是核心。', 'Snare 要硬，hat 可简单。', '鼓点要像采样机敲出来，不要太平滑。'],
    progressions: [['Cm', 'Ab', 'Gm', 'Gm'], ['Fm', 'Db', 'Eb', 'Cm'], ['Dm', 'Dm', 'Bb', 'A7']],
    production: ['鼓要有中频存在感。', '采样可以有 grit 和窄频感。', '整体少混响，前冲、干脆。'],
    instruments: `
Instrument pool:
- Piano Chop / String Chop / Brass Stab: primary sample role
- Filtered Bass / Finger Bass: support bass
- Sparse Horn / Organ: accent
Avoid: lush pads, cloud textures, overly melodic lead writing.
`,
  }),
  style({
    id: 'hardcore-boom-bap',
    name: 'Hardcore Boom Bap',
    category: 'boom-bap',
    desc: '激进、粗粝、硬朗的地下 boom bap，适合战斗感、街头感和暗黑采样。',
    bpm: 95, range: [88, 106], swing: 0.35,
    harmony: ['小调和弦、diminished 色彩、tritone 紧张感。', '和声可以极简，重点是冲击力。', '常用 orchestra hit、string stab、dark piano。'],
    melody: ['短促、攻击性的 stab。', '旋律不需要漂亮，要有压迫感。', '重复 riff 比发展旋律更有效。'],
    bass: ['粗糙、短促、跟 kick 咬合。', '可以用 distorted bass 或 filtered sample bass。', '避免温柔 walking bass。'],
    drums: ['鼓很硬，snare 前冲，kick punchy。', 'Hat 简洁，percussion 少。', '可以用轻微 saturation/clip。'],
    progressions: [['Cm', 'Cm', 'Ab', 'G7'], ['Dm', 'Bb', 'Gm', 'A7']],
    production: ['鼓总线压缩明显。', '中频粗糙感保留。', '不要大气氛 pad，保持攻击性。'],
    instruments: `
Instrument pool:
- Distorted Piano / Orchestra Hit / String Stab: primary
- Brass / Saw Lead: accent
- Distorted Bass: support
Avoid: dreamy pads, soft keys, pop progressions.
`,
  }),
  style({
    id: 'sample-soul',
    name: 'Soul Sample',
    category: 'boom-bap',
    desc: '灵魂乐采样质感、温暖和声和人声切片，适合 Kanye 早期、Just Blaze 式 sample beat。',
    bpm: 88, range: [78, 98], keys: keysPop, swing: 0.45,
    harmony: ['来自 soul sample 的 rich harmony，可包含 maj7、dominant 7、gospel 色彩。', '不强求理论完整，sample loop 的情绪优先。', '可以有明亮大调和伤感小调混合。'],
    melody: ['Vocal chop、brass stab、guitar lick、organ phrase 都可做主角。', '旋律像采样 hook，不像新写的 lead。', 'call-and-response 很适合。'],
    bass: ['温暖 bassline，跟 sample root 走。', '可用 live bass 或 sampled bass。', '低频不要现代 808 化。'],
    drums: ['Boom bap base，但更有 soul groove。', 'Clap/snare 可 layered。', 'Hat 和 shaker 提供摇摆。'],
    progressions: [['Cmaj7', 'G7', 'Am7', 'Fmaj7'], ['Fmaj7', 'Em7', 'Dm7', 'G7']],
    production: ['保留 sample 的空气和噪声。', 'Vocal chop 加滤波和轻混响。', '鼓可以比 sample 更前。'],
    instruments: `
Instrument pool:
- Vocal Chop: primary hook or texture
- Organ / Electric Piano / Guitar: harmonic bed
- Brass Stab: accent
- Finger Bass: support
Avoid: synthetic rage leads, drill 808 slides.
`,
  }),
  style({
    id: 'nujabes-type',
    name: 'Nujabes Type Beat',
    category: 'type-beat',
    desc: '爵士嘻哈、温柔钢琴、轻盈鼓组和治愈感旋律，重点是流动感和诗意留白。',
    bpm: 88, range: [78, 96], keys: ['F minor', 'D minor', 'A minor', 'C major', 'F major'], swing: 0.52,
    harmony: ['爵士扩展和弦，maj7、m9、add9、sus2 常见。', '和声要有温柔的 voice leading。', '可以使用日系 jazz/soul 色彩，但不要炫技。'],
    melody: ['钢琴、flute、sax、guitar 的短旋律，清晰但克制。', '旋律要像一句话，有呼吸和停顿。', '重复 motif 时轻微变奏。'],
    bass: ['柔和 acoustic/finger bass，跟和声温柔移动。', '低频不要太重。', 'bassline 可以略 walking 但保持简洁。'],
    drums: ['轻 swing 的 boom bap，snare 温柔。', 'Hat/shaker 不抢，ghost notes 增加生命力。', '鼓点像现场感而不是 trap grid。'],
    progressions: [['Fm9', 'Bb13', 'Ebmaj7', 'Cm7'], ['Dm9', 'G13', 'Cmaj7', 'Am7']],
    production: ['温暖、干净、轻微 vinyl/tape。', '钢琴和旋律给中高频空间。', '不要过多层，保持清澈。'],
    instruments: `
Instrument pool:
- Piano / Rhodes: primary harmonic instrument
- Flute / Sax / Nylon Guitar: lead or counter
- Upright/Finger Bass: support
- Soft Pad: optional texture only
Avoid: aggressive 808, dense hats, dark trap bells.
`,
  }),
  style({
    id: 'cloud-rap',
    name: 'Cloud Rap',
    category: 'trap',
    desc: '漂浮、朦胧、低重力的氛围型 rap beat，适合 Yung Lean、Clams Casino、早期 A$AP Rocky 式灵感。',
    bpm: 130, range: [110, 145], keys: ['F minor', 'D minor', 'A minor', 'C minor', 'G minor'], swing: 0.08,
    harmony: ['和声可以静态或慢速漂移，不需要明确 functional progression。', '使用 add9、m7、maj7(no3)、sus2、open fifth 营造模糊感。', '允许 harmonic center 替代完整 chordProgression。'],
    melody: ['短 fragment，3-5 个音重复，结尾不解决。', 'Flute、bell、vocal texture、reverse sample 很合适。', '不要写强叙事旋律或游戏 OST 式 lead。'],
    bass: ['808/sub 温暖、持续、简单。', '低频支持氛围，不要过度炫技。', '可以只围绕根音和少量下行运动。'],
    drums: ['鼓稀疏、有空间。', 'Snare/clap 长混响，hat 不做 driving element。', 'Kick 软、下沉，少量位置即可。'],
    progressions: [['F minor center', 'F minor center', 'C minor color', 'F minor center'], ['Fm(add9)', 'Fm7(no5)', 'Abmaj7', 'Cm11']],
    production: ['大混响、反向效果、低通自动化。', '留白比层数重要。', '音色边缘要模糊，避免太清晰的 MIDI 感。'],
    instruments: `
Instrument pool:
- Warm Pad / Cloud Pad: texture, long sustained bed
- Flute / Bell / Pluck: sparse floating motif
- Vocal Texture / Reverse Sample: atmosphere or accent
- 808 Sub: bass role, warm and sustained
Avoid: block chord track unless it is truly needed, busy lead lines, pop progressions.
`,
  }),
  style({
    id: 'dark-trap',
    name: 'Dark Trap',
    category: 'trap',
    desc: '阴暗、压迫、808 驱动的 trap，核心是少量旋律素材、重低频和紧张空间。',
    bpm: 140, range: [120, 160], swing: 0,
    harmony: ['小调、Phrygian/harmonic minor 色彩。', '和声通常极简，可只用一个暗色中心。', '避免复杂爵士和弦，低频运动更重要。'],
    melody: ['Bell、pluck、saw lead、choir hit 的短 riff。', '旋律重复、冷、紧张。', '少写长句，多写 hook fragment。'],
    bass: ['808 是主角，长音、滑音、失真可用。', '避免 traditional bass 与 808 冲突。', 'root movement 简洁有威胁感。'],
    drums: ['Half-time trap，snare/clap 在 3。', 'Hat 16 分为主，roll 要有目的。', 'Kick 与 808 强绑定。'],
    progressions: [['Cm', 'Ab', 'Cm', 'Bb'], ['Dm', 'Bb', 'Gm', 'A7']],
    production: ['808 saturation/soft clip。', '旋律用暗混响和 delay。', '保持低频强、上层稀疏。'],
    instruments: `
Instrument pool:
- Bell / Dark Pluck / Saw Lead: primary motif
- Choir Pad / Dark Pad: optional texture
- 808 Sub: required bass role
Avoid: piano ballad chords, bright pop hooks, too many layers.
`,
  }),
  style({
    id: 'drill',
    name: 'Drill',
    category: 'trap',
    desc: '冷硬、切分、滑音 808 驱动的 drill beat，重点是张力、空隙和低频线条。',
    bpm: 140, range: [130, 150], keys: ['C minor', 'D minor', 'F minor', 'G minor', 'C# minor'], swing: 0.03,
    harmony: ['和声极简，常只有一个暗色 loop。', 'Phrygian、harmonic minor、tritone 张力可用。', '808 运动比和弦更重要。'],
    melody: ['短促阴冷 motif，strings/bell/choir/pluck 常见。', '旋律要断裂、留空、紧张。', '避免流畅温柔的 pop lead。'],
    bass: ['808 slide 是核心。', '低频要有切分和突停。', '不需要 traditional bass。'],
    drums: ['Kick/808 与 snare 形成紧张对话。', 'Hat roll 和 snare roll 可激进但不能乱。', '鼓组要有突停和空间。'],
    progressions: [['D minor center', 'D minor center'], ['Cm', 'Db', 'Cm', 'Bb']],
    production: ['808 slide pitch 要清晰。', '旋律空间冷、干、暗。', '鼓 roll 要服务 bounce。'],
    instruments: `
Instrument pool:
- String / Bell / Choir / Pluck: cold primary motif
- 808 Sub: sliding bass role
- FX Hit / Riser: accent only
Avoid: lush pads, full chords, friendly melodic rap hooks.
`,
  }),
  style({
    id: 'memphis',
    name: 'Memphis Rap',
    category: 'underground',
    desc: '老派 Memphis 的黑暗循环、cowbell、lo-fi 808 和催眠式重复。',
    bpm: 145, range: [130, 160], keys: ['C minor', 'D minor', 'F minor', 'G minor'], swing: 0.08,
    harmony: ['常常只有一个小调中心。', '和声不发展，靠重复和音色制造上头感。', '可以用阴暗 piano/string 一两个音。'],
    melody: ['Cowbell、dark piano、string stab、vocal chant 是关键。', '2-4 音 loop 重复即可。', '不要写复杂旋律。'],
    bass: ['Raw 808，简单但有威胁感。', '根音重复和八度跳常见。', '低频可以粗糙。'],
    drums: ['快速 hats、808、clap/snare，带老派粗糙感。', 'Cowbell 常承担旋律/节奏双重功能。', '鼓不需要现代精修。'],
    progressions: [['C minor center'], ['F minor center']],
    production: ['Lo-fi、tape、粗糙失真。', 'Cowbell 要突出。', '整体保持邪典和地下感。'],
    instruments: `
Instrument pool:
- Cowbell: primary motif or rhythm hook
- Dark Piano / String Stab: texture
- 808 Sub: bass role
Avoid: clean pop mix, rich chord progression, lush pads.
`,
  }),
  style({
    id: 'rage',
    name: 'Rage',
    category: 'trap',
    desc: '高能、失真、saw synth 和夸张 808 的 moshpit 型 trap。',
    bpm: 150, range: [135, 165], swing: 0,
    harmony: ['和声很简单，synth texture 更重要。', '可用 power chord、open fifth、单中心循环。', '复杂和弦会削弱能量。'],
    melody: ['Saw lead、supersaw、video-game-like synth hook。', '旋律要短、亮、重复、上头。', '可以高音区密集但要有 hook。'],
    bass: ['808 失真、强压缩、跟 kick 紧贴。', '低频可以非常夸张。', '避免 acoustic bass。'],
    drums: ['高能 hats、重 clap/snare、强 808。', 'Pattern 要直接，少留白。', 'Roll 和停顿制造冲击。'],
    progressions: [['C minor center'], ['F minor center'], ['G minor center']],
    production: ['Synth 失真、宽声像、亮高频。', '808 soft clip。', '整体 loud，但不要糊。'],
    instruments: `
Instrument pool:
- Supersaw / Saw Lead / Charang Lead: primary hook
- 808 Sub: distorted bass
- Bright FX / Riser: transition
Avoid: jazzy Rhodes, soft lofi drums, slow pad-only texture.
`,
  }),
  style({
    id: 'plugg',
    name: 'Plugg',
    category: 'trap',
    desc: '轻盈、弹性、明亮 bell/pluck 和柔软 808 的互联网 trap 分支。',
    bpm: 135, range: [125, 148], keys: keysPop, swing: 0.06,
    harmony: ['明亮 maj7、m9、add9 和弦，带轻微 neo-soul 色彩。', '和声可以循环但要轻。', '不要厚重暗黑。'],
    melody: ['Bell、mallet、pluck 的弹性短句。', '旋律轻、跳、重复。', '可以有可爱或漂浮感。'],
    bass: ['808 弹性强，不要太重。', '低频跟旋律互动。', '可以用短音和八度跳。'],
    drums: ['鼓轻、弹、空间感强。', 'Hat 快但不攻击。', 'Clap/snare 更软。'],
    progressions: [['Fmaj7', 'Gm7', 'Am7', 'Am7'], ['Dm9', 'Gm9', 'Am7', 'Am7']],
    production: ['高频明亮但不刺。', '808 轻软。', '整体有空气感。'],
    instruments: `
Instrument pool:
- Bell / Pluck / Vibraphone: primary motif
- Rhodes / Soft Keys: chords or support
- 808 Sub: bouncy bass
Avoid: dark drill strings, aggressive rage synths, heavy boom bap drums.
`,
  }),
  style({
    id: 'pluggnb',
    name: 'PluggnB',
    category: 'melodic',
    desc: 'Plugg 与 R&B/neo-soul 和声结合，明亮电钢、复杂 voicing 和轻盈 808。',
    bpm: 140, range: [125, 155], keys: keysPop, swing: 0.04,
    harmony: ['更丰富的 R&B voicing：maj7、m9、13、sus。', '和声可以比 plugg 更有情绪。', '声部连接要柔顺，不要 block chord。'],
    melody: ['Bell/keys 的华丽但短小 motif。', '旋律有 R&B 感，但不要过度铺满。', '可以使用上行 arp 和回答句。'],
    bass: ['808 仍然是低频，但要跟和声根音精确配合。', '低频不要抢过 keys。', '可用短滑音。'],
    drums: ['轻 trap drums，hat 精致。', 'Clap/snare 柔。', '鼓空间要清爽。'],
    progressions: [['Fmaj7', 'Em7', 'Am9', 'G13'], ['Dm9', 'G13', 'Cmaj7', 'Am9']],
    production: ['Keys 要宽、亮、干净。', '808 控制低频，别糊。', '整体更甜、更现代。'],
    instruments: `
Instrument pool:
- Rhodes / Electric Piano / Bell Keys: primary harmonic instrument
- Pluck / Bell: lead or counter
- 808 Sub: bass role
Avoid: gritty boom bap samples, dark horror melodies.
`,
  }),
  style({
    id: 'jerk',
    name: 'Jerk / Nettspend Type',
    category: 'underground',
    desc: '互联网地下感、故意别扭的节奏、轻薄 synth 和不稳定 bounce。',
    bpm: 150, range: [135, 165], keys: ['C minor', 'D minor', 'A minor', 'F minor'], swing: 0.02,
    harmony: ['和声极简，往往靠 synth loop 和低频制造身份。', '不需要完整 chord track。', '可以故意空、薄、怪。'],
    melody: ['短 synth pluck、toy-like lead、别扭重复。', '旋律不必“好看”，要有 attitude。', '避免传统完整旋律。'],
    bass: ['808/短 sub 有弹跳感。', '低频可以断裂和突兀。', '不要传统 bassline。'],
    drums: ['鼓点有故意别扭的 bounce。', 'Hat/snare 可以 sparse。', 'Kick/808 位置有怪味但不能乱。'],
    progressions: [['A minor center'], ['D minor center']],
    production: ['音色可以轻薄、粗糙、internet demo 感。', '不要过度专业化。', '保留怪异空间。'],
    instruments: `
Instrument pool:
- Thin Synth / Toy Pluck / Bell: primary motif
- 808 Sub: bouncy low end
- FX Blip: accent
Avoid: polished pop trap, rich chords, cinematic pads.
`,
  }),
  style({
    id: 'detroit',
    name: 'Detroit / Flint',
    category: 'underground',
    desc: 'Detroit/Flint 式快嘴 bounce，怪异 timing、稀疏旋律和前冲鼓点。',
    bpm: 150, range: [135, 170], keys: ['C minor', 'D minor', 'F minor', 'G minor'], swing: 0.02,
    harmony: ['和声非常少，常是一个 sample 或 piano stab。', '功能和声不重要，bounce 重要。', '可以用怪异单音 loop。'],
    melody: ['Piano stab、bell hit、thin synth phrase。', '旋律短、怪、重复。', '避免长线条。'],
    bass: ['Sub/808 简短、跟 kick 推进。', '低频不要拖太长。', '节奏感比音高变化重要。'],
    drums: ['鼓前冲，snare/clap 直接。', 'Hi-hat 可少，空间给 rap flow。', '节奏要有地方性 bounce。'],
    progressions: [['C minor center'], ['F minor center']],
    production: ['干、直接、少修饰。', '鼓和 rap flow 优先。', '旋律保持怪味。'],
    instruments: `
Instrument pool:
- Piano Stab / Bell Hit / Thin Synth: primary loop
- Short Sub / 808: bass role
Avoid: lush pads, melodic storytelling, slow cinematic movement.
`,
  }),
  style({
    id: 'jersey-club-rap',
    name: 'Jersey Club Rap',
    category: 'underground',
    desc: 'Jersey club 节奏与 rap beat 融合，核心是 club kick pattern、vocal chop 和高动能。',
    bpm: 140, range: [130, 150], keys: keysPop, swing: 0,
    harmony: ['和声可极简，通常只需要一个明亮 loop。', 'Club bounce 比 progression 更重要。', '可以使用单 chord vamp。'],
    melody: ['Vocal chop、short synth hook、bright stab。', '旋律服务舞蹈节奏。', '重复和 call-response 很重要。'],
    bass: ['Sub short and punchy。', '跟 club kick pattern 配合。', '不要长 808 拖尾过多。'],
    drums: ['Jersey club kick triplet/bounce 是核心。', 'Clap/snare 简洁。', 'Perc/vocal chop 提供节奏 hook。'],
    progressions: [['C minor center'], ['F major center']],
    production: ['鼓要短促、弹。', 'Vocal chop 切得准。', '整体适合 club，不要太松。'],
    instruments: `
Instrument pool:
- Vocal Chop: rhythm hook
- Bright Synth / Stab: accent
- Short Sub: bass support
Avoid: slow pads, long chord progressions, lofi swing.
`,
  }),
  style({
    id: 'uk-garage-rap',
    name: 'UK Garage Rap',
    category: 'global',
    desc: '2-step garage 与 rap 的融合，跳跃鼓组、sub bass 和明亮 chord stab。',
    bpm: 132, range: [125, 140], keys: keysPop, swing: 0.12,
    harmony: ['House/garage 式 minor7/maj7 chord stab。', '和声可以短促切分。', '不要铺满 sustain chords。'],
    melody: ['Organ stab、Rhodes chord chop、vocal chop。', '旋律更像 rhythm hook。', '短句和切分优先。'],
    bass: ['Sub bass bouncy，跟 2-step kick 对话。', '低频短促有弹性。', '避免长 trap 808。'],
    drums: ['2-step kick/snare pattern。', 'Shuffled hats 和 ghost percussion。', 'Groove 比重拍更重要。'],
    progressions: [['Fm7', 'Abmaj7', 'Bbm7', 'Cm7'], ['Dm7', 'Gm7', 'Am7', 'Am7']],
    production: ['鼓要有 shuffle。', 'Sub 干净圆润。', 'Chord stab 可加 chorus/delay。'],
    instruments: `
Instrument pool:
- Organ / Rhodes / Chord Stab: harmonic rhythm
- Vocal Chop: accent
- Round Sub: bass role
Avoid: half-time trap hats, static pad bed.
`,
  }),
  style({
    id: 'phonk',
    name: 'Phonk',
    category: 'underground',
    desc: 'Memphis sample、cowbell、distorted 808 和漂移感能量的 phonk beat。',
    bpm: 150, range: [130, 170], keys: ['C minor', 'D minor', 'F minor', 'G minor'], swing: 0.03,
    harmony: ['极简暗色中心。', '采样/choir/cowbell 决定氛围。', '和弦发展不重要。'],
    melody: ['Cowbell 通常是主旋律。', 'Memphis vocal sample、dark pad、choir hit 可做 texture。', '旋律要重复、直接、邪气。'],
    bass: ['Distorted 808 / reese bass。', '低频强、可夸张。', '根音重复为主。'],
    drums: ['808 drums、hard clap、fast hats。', '节奏可以接近 drift phonk。', '鼓和 bass 要有 drive。'],
    progressions: [['C minor center'], ['F minor center']],
    production: ['Saturation、distortion、clip 明显。', 'Cowbell 要穿透。', '整体暗、硬、能量高。'],
    instruments: `
Instrument pool:
- Cowbell: primary melody
- Memphis Vocal Chop / Choir: texture
- Distorted 808: bass role
Avoid: soft lofi keys, rich jazzy harmony.
`,
  }),
  style({
    id: 'trap-metal',
    name: 'Trap Metal',
    category: 'alternative',
    desc: 'Trap drums、失真 808、金属吉他/噪声质感融合，适合攻击性和破坏感。',
    bpm: 145, range: [125, 165], keys: ['C minor', 'D minor', 'E minor', 'F# minor'], swing: 0,
    harmony: ['Power chords、tritone、chromatic riff。', '和声可以粗暴简单。', '吉他 riff 比 chord progression 更重要。'],
    melody: ['Distorted guitar riff、scream-like synth、industrial hit。', '短、重、攻击性。', '避免甜美旋律。'],
    bass: ['Distorted 808 与 guitar low end 要分开。', '低频强但别糊。', '可使用短爆发。'],
    drums: ['Trap hats + hard snare + metal-like impact。', 'Kick/808 强冲击。', '可加入 crash/impact。'],
    progressions: [['C5', 'Db5', 'C5', 'Bb5'], ['E5', 'G5', 'F#5', 'E5']],
    production: ['吉他失真、808 soft clip、鼓很硬。', '整体 aggressive。', '保留空间给人声吼叫。'],
    instruments: `
Instrument pool:
- Distorted Guitar / Power Chord: primary riff
- 808 Sub: bass role
- Industrial FX / Impact: accent
Avoid: smooth pads, jazzy chords, gentle flute leads.
`,
  }),
  style({
    id: 'emo-rap',
    name: 'Emo Rap',
    category: 'melodic',
    desc: '情绪化吉他/钢琴循环、柔和 808 和旋律型 hook，适合 Juice WRLD、Lil Peep 方向。',
    bpm: 140, range: [120, 160], keys: keysPop, swing: 0,
    harmony: ['流行朋克/emo 和弦，vi-IV-I-V、i-VI-III-VII 常见。', 'Open guitar chords、add9、sus4 很合适。', '和声要直接表达情绪。'],
    melody: ['Guitar loop、piano hook、vocal-like synth line。', '旋律要能让人哼，但不要过度复杂。', 'Hook 感强。'],
    bass: ['808 支撑情绪，不要抢。', '跟和弦根音走。', '可以在段尾加轻微滑音。'],
    drums: ['Trap drums 但情绪更柔。', 'Hat 不要太炫。', 'Snare/clap 可带空间。'],
    progressions: [['Am', 'F', 'C', 'G'], ['Em', 'C', 'G', 'D'], ['Dm', 'Bb', 'F', 'C']],
    production: ['Guitar 加 chorus/reverb。', '808 控制低频。', '为人声保留中频空间。'],
    instruments: `
Instrument pool:
- Clean/Steel Guitar: primary loop
- Piano / Soft Pad: support
- 808 Sub: bass role
Avoid: dark drill strings, jazz walking bass, over-busy hats.
`,
  }),
  style({
    id: 'lil-peep-type',
    name: 'Lil Peep Type Beat',
    category: 'type-beat',
    desc: 'emo guitar、lo-fi trap drums 和伤感旋律，重点是简单直接的情绪表达。',
    bpm: 132, range: [115, 150], keys: ['A minor', 'E minor', 'D minor', 'C major', 'G major'], swing: 0,
    harmony: ['emo/punk 吉他和弦，简单循环。', '大调与小调混合出 bittersweet 情绪。', '不要爵士复杂和声。'],
    melody: ['Guitar riff 是主角。', '旋律短、伤感、能反复。', '可以有简短 counter melody。'],
    bass: ['808 温和支撑。', '不要过度滑音。', '低频跟和弦 root。'],
    drums: ['Trap drums 简洁，snare/clap 空间感。', 'Hat 可以简单 16 分。', '鼓不要太现代炫技。'],
    progressions: [['Am', 'F', 'C', 'G'], ['Em', 'C', 'G', 'D']],
    production: ['Guitar 带 chorus/room。', '整体略 lo-fi。', '留人声空间。'],
    instruments: `
Instrument pool:
- Clean Electric Guitar / Steel Guitar: primary
- Soft Piano: support
- 808 Sub: bass support
Avoid: rage synths, drill slides, full orchestral pads.
`,
  }),
  style({
    id: 'xxxtentacion-type',
    name: 'XXXTentacion Type Beat',
    category: 'type-beat',
    desc: '暗色吉他/钢琴、极简鼓组和强烈情绪反差，可走 sad trap 或 aggressive distortion。',
    bpm: 140, range: [80, 160], keys: ['D minor', 'A minor', 'F minor', 'E minor'], swing: 0,
    harmony: ['小调、open guitar chords、简单钢琴循环。', '和声不复杂，但情绪要强。', '可用一个 melancholic loop 贯穿。'],
    melody: ['Guitar/piano motif 简单、抓心。', '可以极少音符，靠空间表达。', '攻击型版本可用 distorted synth/guitar stab。'],
    bass: ['808 可以很克制或很失真，取决于方向。', 'sad 版本低频少，aggressive 版本低频强。', '不要复杂 bassline。'],
    drums: ['sad 版本鼓稀疏，aggressive 版本硬。', 'Snare/clap 简洁。', '空间和停顿很重要。'],
    progressions: [['Dm', 'Bb', 'F', 'C'], ['Am', 'F', 'C', 'G']],
    production: ['根据 mood 选择 lo-fi 或 distorted。', '不要过度编曲。', '核心是情绪直接。'],
    instruments: `
Instrument pool:
- Guitar / Piano: primary emotional motif
- 808 Sub: optional bass support
- Distorted Guitar/Synth: aggressive accent
Avoid: polished pop trap, complex jazz harmony.
`,
  }),
  style({
    id: 'juice-wrld-type',
    name: 'Juice WRLD Type Beat',
    category: 'type-beat',
    desc: '旋律型 emo rap，吉他/钢琴 hook、清晰 808 和适合 freestyle 的空间。',
    bpm: 150, range: [130, 165], keys: keysPop, swing: 0,
    harmony: ['流行和弦进行，情绪直接。', 'vi-IV-I-V、i-VI-III-VII 常见。', '不要太复杂，方便人声旋律。'],
    melody: ['主旋律要能唱。', 'Guitar、piano、pluck 都可以。', '短 loop 反复，给 freestyle 空间。'],
    bass: ['808 清晰、支撑，段落间可变化。', '低频不要盖住人声。', '可有少量 slide。'],
    drums: ['Trap drums 标准但不过炫。', 'Hat roll 适量。', 'Clap/snare 清晰。'],
    progressions: [['Am', 'F', 'C', 'G'], ['Em', 'C', 'G', 'D'], ['Bm', 'G', 'D', 'A']],
    production: ['旋律轨要干净。', '808 与 kick 分明。', '为人声留中频。'],
    instruments: `
Instrument pool:
- Guitar / Piano / Pluck: primary hook
- 808 Sub: bass role
- Soft Pad: optional support
Avoid: dense counter melodies, jazzy reharm, aggressive drill bounce.
`,
  }),
  style({
    id: 'travis-scott-type',
    name: 'Travis Scott Type Beat',
    category: 'type-beat',
    desc: '迷幻 trap、宽大空间、dark synth、808 和氛围 FX，重点是声场和 hypnotic loop。',
    bpm: 140, range: [125, 155], keys: ['F minor', 'C minor', 'D minor', 'G minor'], swing: 0.02,
    harmony: ['暗色、静态、循环性强。', '和弦不复杂，texture 和声场更重要。', '可以使用 suspended/open voicing。'],
    melody: ['Dark synth、vocal chop、bell、guitar texture。', '短 motif 反复，带空间。', '不要太明亮欢快。'],
    bass: ['808 深、宽、带少量失真。', '低频是氛围的一部分。', 'Root movement 简洁。'],
    drums: ['Trap drums 精致，hat roll 克制。', 'Snare/clap 有空间。', '鼓与 FX 形成段落感。'],
    progressions: [['Fm', 'Db', 'Ab', 'Eb'], ['Cm', 'Ab', 'Eb', 'Bb']],
    production: ['大空间 reverb/delay。', 'Stereo texture 和反向 FX。', '低频要大但清楚。'],
    instruments: `
Instrument pool:
- Dark Pad / Synth Texture: atmosphere
- Bell / Vocal Chop / Guitar: primary motif
- 808 Sub: bass role
- FX/Riser: transition
Avoid: dry boom bap drums, bright pop piano.
`,
  }),
  style({
    id: 'metro-boomin-type',
    name: 'Metro Boomin Type Beat',
    category: 'type-beat',
    desc: '电影感暗黑 trap、精致鼓组、强 808 和简洁但有辨识度的主旋律。',
    bpm: 140, range: [125, 160], keys: ['C minor', 'F minor', 'D minor', 'G minor'], swing: 0,
    harmony: ['暗色小调，简单但有 cinematic 感。', '可以使用 string/choir pad 形成大片感。', '和声服务 808 和主旋律。'],
    melody: ['Bell、string、choir、pluck 的短 hook。', '旋律少而准。', '不要复杂炫技。'],
    bass: ['808 深且 punchy。', 'Kick 与 808 精确配合。', '可有少量 slide。'],
    drums: ['鼓干净、精准、现代。', 'Hat roll 精致。', 'Snare/clap 稳。'],
    progressions: [['Cm', 'Ab', 'Eb', 'Bb'], ['Fm', 'Db', 'Ab', 'Eb']],
    production: ['低频专业、干净。', '旋律留空间。', '鼓细节精致但不抢。'],
    instruments: `
Instrument pool:
- Bell / Pluck / String / Choir: primary motif
- Dark Pad: texture
- 808 Sub: bass role
Avoid: muddy lofi, over-busy melodies, boom bap swing.
`,
  }),
  style({
    id: 'pierre-bourne-type',
    name: 'Pi’erre Bourne Type Beat',
    category: 'type-beat',
    desc: '明亮、弹跳、卡通感 synth 和 plugg 式 808，旋律轻快又上头。',
    bpm: 150, range: [135, 165], keys: keysPop, swing: 0.03,
    harmony: ['明亮简单和声，常用 maj7/add9。', '和声循环轻快。', '不要太暗。'],
    melody: ['Toy synth、bell、pluck、lead 的俏皮 hook。', '旋律短而上头。', '重复和轻微变奏。'],
    bass: ['808 弹、短、轻。', '低频不要太重。', 'bounce 是核心。'],
    drums: ['Trap drums 轻快。', 'Hat lively 但不攻击。', 'Snare/clap 清楚。'],
    progressions: [['Fmaj7', 'G', 'Am', 'Am'], ['Cmaj7', 'G', 'Am7', 'Fmaj7']],
    production: ['音色亮、干净、有趣。', '808 弹性。', '整体不要沉重。'],
    instruments: `
Instrument pool:
- Toy Synth / Bell / Pluck: primary hook
- Soft Keys: support chords
- 808 Sub: bouncy bass
Avoid: dark drill atmosphere, heavy distortion, jazz sample grit.
`,
  }),
  style({
    id: 'playboi-carti-type',
    name: 'Playboi Carti Type Beat',
    category: 'type-beat',
    desc: '极简、重复、合成器主导的 trap，可走 baby voice plugg 或 rage 能量。',
    bpm: 150, range: [135, 165], keys: ['C minor', 'F minor', 'A minor', 'D minor'], swing: 0,
    harmony: ['和声极简，一两个 chord 或中心音即可。', 'texture 和 bounce 比 progression 重要。', '可用 open fifth/power chord。'],
    melody: ['短 synth hook 反复。', '可以 bright pluck 或 aggressive saw。', '不要复杂叙事旋律。'],
    bass: ['808 直接、有弹性或失真。', '低频跟 hook 形成催眠感。', '不需要传统 bass。'],
    drums: ['Trap hats、snare/clap 简洁但有能量。', '鼓点服务重复和 bounce。', '可用停顿制造反差。'],
    progressions: [['C minor center'], ['F minor center']],
    production: ['保留极简，不要填满。', 'synth 要有性格。', '808 可以大胆。'],
    instruments: `
Instrument pool:
- Pluck / Saw Lead / Toy Synth: primary hook
- 808 Sub: bass role
- FX Blip: accent
Avoid: rich chord tracks, full pads, traditional boom bap drums.
`,
  }),
  style({
    id: 'drake-type',
    name: 'Drake Type Beat',
    category: 'type-beat',
    desc: '情绪化、空间大、R&B 和 rap 之间的中速 beat，适合冷静旋律和留白。',
    bpm: 92, range: [80, 145], keys: ['A minor', 'F minor', 'C minor', 'D minor', 'C major'], swing: 0.06,
    harmony: ['R&B 式 m7、maj7、add9 和声。', '和声要克制、夜晚感。', '可以 slow chord loop。'],
    melody: ['Soft keys、pad、vocal chop、guitar 的简短 hook。', '旋律不要太花，要给人声空间。', '冷、淡、克制。'],
    bass: ['Sub/808 温和支撑。', '低频不抢。', '可简短滑动。'],
    drums: ['可以是 trap half-time 或 R&B bounce。', '鼓不要太满。', 'snare/clap 空间感。'],
    progressions: [['Am7', 'Fmaj7', 'Cmaj7', 'G'], ['Fm9', 'Dbmaj7', 'Abmaj7', 'Eb']],
    production: ['大空间但清楚。', '中频留给人声。', '旋律轨低调。'],
    instruments: `
Instrument pool:
- Rhodes / Soft Piano / Guitar: primary mood
- Vocal Chop / Pad: texture
- Warm Sub / 808: bass support
Avoid: aggressive hats, rage synth, busy melodies.
`,
  }),
  style({
    id: 'west-coast',
    name: 'West Coast / G-Funk',
    category: 'underground',
    desc: '西海岸 funk bass、synth lead、宽松鼓点和阳光/街头并存的 groove。',
    bpm: 96, range: [88, 105], keys: ['G minor', 'A minor', 'C minor', 'D minor'], swing: 0.16,
    harmony: ['Funk/R&B 和声，dominant 7、minor 7、sus 常见。', '和声循环稳定，groove 优先。', '可以使用 talkbox/synth chord 色彩。'],
    melody: ['High synth lead、whistle、funk guitar lick。', '旋律要滑、悠闲、可哼。', 'call-response 很适合。'],
    bass: ['Funk bassline 是核心。', '低频有 bounce，不是长 808。', '可用 slap/finger bass。'],
    drums: ['鼓松弛、groovy。', 'Clap/snare 明亮。', 'Hat/shaker 带 swing。'],
    progressions: [['Gm7', 'Cm7', 'D7', 'Gm7'], ['Am7', 'Dm7', 'E7', 'Am7']],
    production: ['Synth lead 加 glide。', 'Bass 前置但不轰。', '整体宽松。'],
    instruments: `
Instrument pool:
- Funk Bass / Finger Bass: primary groove
- Synth Lead / Whistle: lead
- Clean Guitar / EP: chords
Avoid: drill slides, cloud wash, dark horror bells.
`,
  }),
  style({
    id: 'southern-trap',
    name: 'Southern Trap',
    category: 'trap',
    desc: '南部 trap 基础形态：重 808、简短旋律、街头感和稳定 bounce。',
    bpm: 140, range: [125, 160], keys: ['C minor', 'D minor', 'F minor', 'G minor'], swing: 0,
    harmony: ['小调简洁和声。', '常用 bell/pluck loop。', '无需完整 chord track。'],
    melody: ['Bell、pluck、brass、choir 的短 riff。', '重复、直接、暗色。', 'Hook 不要复杂。'],
    bass: ['808 强、干净、稳定。', '根音为主，偶尔 slide。', '与 kick 精确。'],
    drums: ['标准 trap drums。', 'Hat roll 适量。', 'Snare/clap 在 3。'],
    progressions: [['Cm', 'Ab', 'Eb', 'Bb'], ['Fm', 'Db', 'Ab', 'Eb']],
    production: ['808 clean but heavy。', '旋律稀疏。', '鼓要稳。'],
    instruments: `
Instrument pool:
- Bell / Pluck / Brass: primary motif
- 808 Sub: bass role
- Dark Pad: optional
Avoid: jazz chords, lofi swing, too many counter melodies.
`,
  }),
  style({
    id: 'afro-trap',
    name: 'Afro Trap',
    category: 'global',
    desc: 'Afrobeats 律动与 trap 低频融合，轻快 percussion、温暖和声和跳跃 bass。',
    bpm: 104, range: [95, 115], keys: keysPop, swing: 0.1,
    harmony: ['温暖大调/小调循环，maj7/add9 可用。', '和声简单明亮。', '不要暗黑过重。'],
    melody: ['Marimba、guitar、pluck、flute 的短 hook。', '旋律跳跃、阳光、重复。', 'call-response 很适合。'],
    bass: ['Sub/bass bouncy，跟 afro groove。', '低频短、弹。', '不需要长 trap 808。'],
    drums: ['Afro percussion 是核心。', 'Kick pattern 跳跃。', 'Shaker、rim、clave 增加律动。'],
    progressions: [['Am', 'F', 'C', 'G'], ['Fmaj7', 'G', 'Am', 'Em']],
    production: ['Percussion 层次清楚。', '低频干净。', '整体轻快。'],
    instruments: `
Instrument pool:
- Guitar / Marimba / Kalimba / Flute: primary hook
- Warm Sub: bass role
- Shaker / Percussion: rhythm texture
Avoid: heavy drill 808, dark pads, dense trap hat rolls.
`,
  }),
  style({
    id: 'reggaeton-trap',
    name: 'Latin Trap / Reggaeton Rap',
    category: 'global',
    desc: '拉丁 dembow 律动与 trap/rap 融合，节奏直接、低频弹、旋律简洁。',
    bpm: 96, range: [88, 110], keys: keysPop, swing: 0.04,
    harmony: ['简单流行和弦，minor 或 major 都可。', 'Guitar/keys loop 常见。', '和声服务舞感。'],
    melody: ['Nylon guitar、pluck、flute、vocal chop。', '旋律短、性感、重复。', '避免复杂 jazz phrase。'],
    bass: ['Sub/bass 跟 dembow。', '低频短、弹、清楚。', '808 不要拖太长。'],
    drums: ['Dembow pattern 是核心。', 'Clap/snare 清楚。', 'Percussion 和 shaker 重要。'],
    progressions: [['Am', 'F', 'C', 'G'], ['Dm', 'Bb', 'F', 'C']],
    production: ['鼓要有舞感。', 'Guitar/pluck 干净。', '低频短促。'],
    instruments: `
Instrument pool:
- Nylon Guitar / Pluck / Flute: primary motif
- Short Sub: bass role
- Latin Percussion: rhythm texture
Avoid: boom bap swing, long cloud pads, complex chord changes.
`,
  }),
  style({
    id: 'grime',
    name: 'Grime',
    category: 'global',
    desc: 'UK grime 的冷硬 synth、140 BPM 能量、方波/弦乐 stabs 和 sparse drums。',
    bpm: 140, range: [135, 145], keys: ['C minor', 'D minor', 'F minor', 'G minor'], swing: 0,
    harmony: ['和声极简，常是单音/interval riff。', '暗色、冷、直接。', '不要 lush chords。'],
    melody: ['Square lead、string stab、siren、brass hit。', '旋律像 signal，不像歌唱。', '短促重复。'],
    bass: ['Sub/reese 简洁强。', '低频和 kick 分开。', '不需要 trap slide。'],
    drums: ['Sparse but hard。', 'Snare/clap 直接。', '节奏给 MC 空间。'],
    progressions: [['C minor center'], ['F minor center']],
    production: ['冷、干、前冲。', 'Synth stabs 穿透。', '低频稳。'],
    instruments: `
Instrument pool:
- Square Lead / String Stab / Brass Hit: primary
- Reese/Sub Bass: bass role
- Siren FX: accent
Avoid: warm lofi chords, pop trap polish.
`,
  }),
  style({
    id: 'abstract-hiphop',
    name: 'Abstract Hip-Hop',
    category: 'alternative',
    desc: '实验、碎片化、非标准循环的 hip-hop，强调纹理、采样切片和不稳定结构。',
    bpm: 86, range: [70, 105], keys: ['D minor', 'F minor', 'A minor', 'C minor'], swing: 0.25,
    harmony: ['和声可以模糊、非功能、甚至无明确调性。', '采样 texture 比 chord progression 重要。', '可以使用不完整和弦。'],
    melody: ['碎片、噪声、短 sample、prepared piano。', '旋律不必传统好听，但要有身份。', '重复可以不规则。'],
    bass: ['低频可极简或破碎。', '不要传统 bassline 限制。', '与鼓形成抽象 pulse。'],
    drums: ['鼓点可 broken、loose、非标准。', 'Ghost percussion 和 sample hit 重要。', '不要太网格化。'],
    progressions: [['D minor center'], ['No explicit progression']],
    production: ['保留怪异和不稳定。', '纹理层比旋律层重要。', '不要修得太干净。'],
    instruments: `
Instrument pool:
- Sample Chop / Noise Texture / Prepared Piano: primary
- Muted Bass / Sub Pulse: support
- Found Sound / FX: accent
Avoid: clean pop hooks, fixed trap template.
`,
  }),
  style({
    id: 'horrorcore',
    name: 'Horrorcore',
    category: 'alternative',
    desc: '恐怖电影感、阴暗采样、管风琴/弦乐和紧张低频的 horror rap beat。',
    bpm: 90, range: [75, 150], keys: ['C minor', 'D minor', 'F minor', 'G minor'], swing: 0.1,
    harmony: ['diminished、minor second、tritone、organ chords。', '和声要制造不安。', '可以静态阴暗中心。'],
    melody: ['Music box、organ、strings、choir、theremin-like lead。', '旋律短、诡异、重复。', '避免温暖流行旋律。'],
    bass: ['低频沉、慢、威胁感。', '可用 sub drone。', '不要明亮弹跳 bass。'],
    drums: ['Boom bap 或 trap 都可，取决于方向。', 'Snare 可带房间感。', '少量 impact 很有效。'],
    progressions: [['Cm', 'Dbdim', 'Cm', 'G7'], ['Fm', 'Bdim', 'Fm', 'C7']],
    production: ['暗混响、反向采样、低通。', '音色要阴冷。', '不要过度明亮。'],
    instruments: `
Instrument pool:
- Organ / Music Box / Choir / Strings: primary horror motif
- Sub Drone / 808: bass role
- Reverse FX / Impact: accent
Avoid: sunny guitars, cute bells, pop trap polish.
`,
  }),
  style({
    id: 'rnb-trap',
    name: 'R&B Trap',
    category: 'melodic',
    desc: 'R&B 和声、柔和 trap drums、温暖 keys 和适合人声旋律的空间。',
    bpm: 125, range: [90, 145], keys: keysPop, swing: 0.06,
    harmony: ['R&B extended chords：m9、maj7、13、sus。', 'Voice leading 要顺。', '和声比普通 trap 更重要。'],
    melody: ['Keys、guitar、vocal chop 的柔和 hook。', '旋律克制，留给人声。', 'Counter melody 可很少。'],
    bass: ['Sub/808 柔和，跟和声。', '低频不要太硬。', '可有 glide 但不抢。'],
    drums: ['Trap drums 柔化。', 'Snare/clap 空间感。', 'Hat 轻、细。'],
    progressions: [['Am9', 'Fmaj7', 'Cmaj7', 'G13'], ['Fm9', 'Dbmaj7', 'Abmaj7', 'Eb13']],
    production: ['空间丝滑。', 'Keys 宽、柔。', '为人声留出中频。'],
    instruments: `
Instrument pool:
- Rhodes / Soft Piano / Guitar: harmonic bed
- Vocal Chop / Pluck: accent
- Warm Sub / 808: bass support
Avoid: aggressive rage leads, gritty boom bap drums.
`,
  }),
  style({
    id: 'hyperpop-rap',
    name: 'Hyperpop Rap',
    category: 'alternative',
    desc: '高亮 synth、失真、甜腻与爆裂并存的 rap/hyperpop 融合。',
    bpm: 160, range: [145, 180], keys: keysPop, swing: 0,
    harmony: ['明亮大调或 bittersweet 进行。', '可用夸张 supersaw chords。', '和声要直接、夸张。'],
    melody: ['Bright lead、chiptune、vocal chop、glitch pluck。', '旋律高、亮、重复。', '可以故意糖分过高。'],
    bass: ['Distorted 808 或 bright sub。', '低频可以夸张但要紧。', '与 kick 同步。'],
    drums: ['Fast trap/pop drums。', 'Glitch percussion 可用。', '能量高。'],
    progressions: [['C', 'G', 'Am', 'F'], ['F', 'G', 'Am', 'Em']],
    production: ['亮、高、宽、失真。', 'Glitch FX 和 pitch detail。', '不要传统温和混音。'],
    instruments: `
Instrument pool:
- Supersaw / Chiptune Lead / Bright Pluck: primary
- Distorted 808: bass role
- Glitch FX: accent
Avoid: dusty boom bap samples, dark minimal drill.
`,
  }),
  style({
    id: 'ambient-trap',
    name: 'Ambient Trap',
    category: 'electronic',
    desc: '氛围音乐与 trap 的交界，长 pad、少量鼓、深低频和空间感。',
    bpm: 120, range: [95, 140], keys: ['F minor', 'D minor', 'A minor', 'C minor'], swing: 0.04,
    harmony: ['静态、开放、长 sustain。', 'sus2、add9、open fifth、no3 很适合。', '不需要明确 chord progression。'],
    melody: ['很少旋律，更多是 texture 和微小 motif。', 'Bell、vocal pad、granular texture。', '留白极多。'],
    bass: ['Sub 长、深、慢。', '低频像地基，不像 riff。', '少量 movement。'],
    drums: ['鼓稀疏，可半隐身。', 'Hat 少，snare 带长空间。', 'Kick 下沉。'],
    progressions: [['F minor center'], ['D minor center']],
    production: ['巨大空间、长尾、低通。', '细节在 texture，不在音符数量。', '避免鼓太忙。'],
    instruments: `
Instrument pool:
- Ambient Pad / Granular Texture / Vocal Pad: primary atmosphere
- Bell / Pluck: sparse accent
- Deep Sub: bass support
Avoid: dense hats, full chord comping, busy melodies.
`,
  }),
  style({
    id: 'house-rap',
    name: 'House Rap',
    category: 'electronic',
    desc: 'House groove 与 rap 的融合，四拍 kick、chord stab、sub bass 和 club-friendly bounce。',
    bpm: 124, range: [118, 130], keys: keysPop, swing: 0.05,
    harmony: ['House chord stabs，m7/maj7/sus 常见。', '和声短促、有节奏。', '不要长 pad 铺满。'],
    melody: ['Piano/organ stab、vocal chop、short synth riff。', '旋律服务 groove。', 'call-response 很好。'],
    bass: ['House bassline 弹跳。', 'Sub clean and rhythmic。', '不要拖尾 808。'],
    drums: ['Four-on-the-floor kick。', 'Clap on 2/4，open hat offbeat。', 'Percussion layer 重要。'],
    progressions: [['Am7', 'Dm7', 'G7', 'Cmaj7'], ['Fm7', 'Bbm7', 'Eb7', 'Abmaj7']],
    production: ['Club low end clean。', 'Chord stab 加 sidechain。', '鼓要稳定。'],
    instruments: `
Instrument pool:
- Piano / Organ / Chord Stab: harmonic rhythm
- Vocal Chop: hook
- House Bass / Sub: bass role
Avoid: half-time trap drums, dark drill 808 slides.
`,
  }),
];

const sql = `
INSERT INTO style_presets (
  id, name, parent_style, description, bpm_default, bpm_min, bpm_max,
  recommended_keys, swing, time_signature, harmonic_character, melodic_character,
  bass_character, drum_character, common_progressions, production_notes,
  instrument_guidance, is_active
) VALUES (?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  parent_style = VALUES(parent_style),
  description = VALUES(description),
  bpm_default = VALUES(bpm_default),
  bpm_min = VALUES(bpm_min),
  bpm_max = VALUES(bpm_max),
  recommended_keys = VALUES(recommended_keys),
  swing = VALUES(swing),
  time_signature = VALUES(time_signature),
  harmonic_character = VALUES(harmonic_character),
  melodic_character = VALUES(melodic_character),
  bass_character = VALUES(bass_character),
  drum_character = VALUES(drum_character),
  common_progressions = VALUES(common_progressions),
  production_notes = VALUES(production_notes),
  instrument_guidance = VALUES(instrument_guidance),
  is_active = VALUES(is_active)
`;

const conn = await mysql.createConnection(db);
try {
  for (const s of styles) {
    await conn.execute(sql, [
      s.id, s.name, s.parent_style, s.description,
      s.bpm_default, s.bpm_min, s.bpm_max,
      JSON.stringify(s.recommended_keys), s.swing, s.time_signature,
      s.harmonic_character, s.melodic_character, s.bass_character, s.drum_character,
      JSON.stringify(s.common_progressions), s.production_notes, s.instrument_guidance, s.is_active,
    ]);
  }
  await conn.execute(
    `UPDATE style_presets
     SET is_active = 0
     WHERE id IN ('hardcore', 'new-boom-bap', 'melodic-rap', 'pop-trap')`,
  );
  console.log(`Seeded ${styles.length} expanded styles into ${db.database}.`);
} finally {
  await conn.end();
}
