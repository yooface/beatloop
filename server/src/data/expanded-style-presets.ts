import type { SubStylePreset } from '../types/composition';

/**
 * 从旧版管理端恢复的扩展风格。这里保留的是公开的风格知识，不包含账号、
 * API Key、生成历史或任何用户数据。字段用统一的默认值补齐，方便和新版
 * prompt/SQLite 结构共用。
 */
type ExtraStyleDefinition = {
  id: string;
  name: string;
  parentStyle: string;
  description: string;
  bpm: number;
  range: [number, number];
  keys?: string[];
  swing?: number;
  harmony: string[];
  melody: string[];
  bass: string[];
  drums: string[];
  progressions?: string[][];
  production?: string[];
  instruments?: string;
  isActive?: boolean;
  isFeatured?: boolean;
};

function makePreset(definition: ExtraStyleDefinition): SubStylePreset {
  return {
    id: definition.id,
    name: definition.name,
    description: definition.description,
    parentStyle: definition.parentStyle,
    bpm: { default: definition.bpm, range: definition.range },
    keys: definition.keys || ['F minor', 'D minor', 'A minor', 'C minor'],
    timeSignature: { numerator: 4, denominator: 4 },
    swing: definition.swing ?? 0.03,
    harmonicCharacter: definition.harmony,
    melodicCharacter: definition.melody,
    bassCharacter: definition.bass,
    drumCharacter: definition.drums,
    commonProgressions: definition.progressions || [['i', 'VI', 'III', 'VII']],
    recommendedInstruments: {
      chords: ['5: Electric Piano', '0: Acoustic Piano'],
      melody: ['10: Music Box', '81: Lead Synth'],
      bass: ['38: Synth Bass 1', '33: Finger Bass'],
      pads: ['89: Warm Pad', '95: Halo Pad'],
    },
    productionNotes: definition.production || ['留出人声空间，保持低频干净。', '让鼓组和主旋律形成清晰层次。'],
    instrumentGuidance: definition.instruments || '',
    isActive: definition.isActive,
    isFeatured: definition.isFeatured,
    drumPatterns: {
      kick: definition.drums[0] || '底鼓跟随主律动，适当留白。',
      snare: definition.drums[1] || '军鼓/拍手固定在主要反拍。',
      hihat: definition.drums[2] || '踩镲使用 1/8 或 1/16，并加入少量变化。',
      percussion: definition.drums[3] || '打击乐只做轻量点缀。',
    },
  };
}

/** 旧版素材库恢复与补齐的 20 个扩展风格。与基础风格合计 34 个。 */
export const EXTRA_STYLE_PRESETS: SubStylePreset[] = [
  // 从旧版 MySQL 素材库恢复的兼容风格。保留它们能让既有参考 MIDI 的
  // sub_style_id 继续有明确的风格入口；不包含模型、历史或其他个人数据。
  makePreset({
    id: 'trap', name: 'Trap', parentStyle: 'trap', description: '情感驱动的 Trap，以伤感旋律、吉他/钢琴和柔和的 808 为特色。', bpm: 135, range: [115, 150], keys: ['A minor', 'E minor', 'D minor', 'F minor'], swing: 0.03, isFeatured: true,
    harmony: ['以小调循环为主，常用 i-VI-III-VII、i-iv-VI-V 等情绪化进行。', '使用 add9、sus2 和开放转位，让和弦温暖但不拥挤。'], melody: ['吉他、钢琴、bell 或柔和 synth 的短动机，旋律有记忆点也要留出人声空间。', '2 到 4 小节内重复并做轻微变化。'], bass: ['温暖、圆润的 808 跟随根音移动，句尾可使用克制滑音。'], drums: ['Kick 和 clap 保持简洁、留出呼吸。', '军鼓或 clap 稳定落在主要反拍。', 'Hi-hat 以 1/16 为主，roll 只在句尾点缀。'],
    progressions: [['Am', 'F', 'C', 'G'], ['Em', 'C', 'G', 'D'], ['Dm', 'Bb', 'F', 'C']], production: ['旋律和 808 要有清晰层次，避免压过人声区域。', '保持低频温暖、动态自然。'],
  }),
  makePreset({
    id: 'dream-plugg', name: 'Dream Plugg', parentStyle: 'trap', description: '梦幻旋律驱动的 Trap 子风格，空灵合成器、柔和的 bell 与 pad，温暖 808 营造迷幻沉浸氛围。', bpm: 140, range: [120, 155], keys: ['F minor', 'D minor', 'A minor', 'C minor'], swing: 0.06, isActive: false,
    harmony: ['使用 maj7、min7、add9、sus2 和柔和转位，和声漂浮且带有 R&B 色彩。', '和弦变化不必频繁，用宽阔 voicing 维持梦幻感。'], melody: ['Bell、数字 pluck、软 EP 与 airy pad 构成轻盈短句。', '动机要有漂浮感，使用八度跳跃和少量延迟尾音。'], bass: ['圆润、温暖的 808 或 sub，跟随和弦根音做轻微滑动。'], drums: ['弹跳但不强硬的 Trap kick。', 'Clap/snare 轻而清晰。', 'Hi-hat 保持细腻，少量三连音或句尾 roll 制造漂浮感。'],
    progressions: [['Fm7', 'Dbmaj7', 'Abmaj7', 'Eb'], ['Am7', 'Fmaj7', 'Cmaj7', 'G'], ['Dm7', 'Bbmaj7', 'Fmaj7', 'C']], production: ['Pad 和 bell 使用宽阔混响，但低频保持干净。', '让旋律带有空气感，同时给主唱预留中频空间。'],
  }),
  makePreset({
    id: 'afro-trap', name: 'Afro Trap', parentStyle: 'global', description: '融合 Trap 低频、非洲打击乐和明亮切分旋律的舞感节拍。', bpm: 102, range: [95, 115], keys: ['A minor', 'D minor', 'G minor', 'C major'], swing: 0.07,
    harmony: ['使用简单小调或大调循环，让和声服务于律动。', '可用吉他、马林巴或键盘提示和弦。'], melody: ['短促、抓耳、带切分的旋律和 call-response。', '适合吉他、kalimba、长笛和 vocal chop。'], bass: ['圆润 808 或暖 sub，跟随舞蹈律动同步切分。'], drums: ['Trap kick/snare 与 Afro percussion 融合。', '反拍 clap 清晰，鼓点有舞池弹性。', '加入 shaker、conga 或 rim 的切分层次。'],
    production: ['低频保持结实但不过度失真。', '打击乐置于中高频，给主旋律留空间。'],
  }),
  makePreset({
    id: 'ambient-trap', name: 'Ambient Trap', parentStyle: 'trap', description: '由持续音、铺底、稀疏动机和深沉克制 808 构建的宽敞 Trap。', bpm: 130, range: [110, 145],
    harmony: ['使用 sus、add9 和未解决的氛围和声。', '和声可以静态或只保留 drone，不需要复杂进行。'], melody: ['长音、少量 motif、反向纹理和颗粒化 pluck。', '旋律退后，让空间和混响成为一部分。'], bass: ['深沉 sub 或柔和长音 808，少量滑音。'], drums: ['稀疏而深的 kick。', '半拍 snare/clap 轻轻落在第 3 拍。', '踩镲保持极简，偶尔用细小 roll。'],
    production: ['大空间混响和延迟，但避免糊住低频。', '让纹理、空气和留白成为主要氛围。'],
  }),
  makePreset({
    id: 'gunna-type', name: 'Gunna Type Beat', parentStyle: 'type-beat', description: '顺滑弹跳、干净 808 滑音和易唱旋律组成的现代 Melodic Trap。', bpm: 140, range: [130, 155],
    harmony: ['使用 m7、add9、sus2 等开放的小调循环。', '和声简单重复，为人声留出明确空间。'], melody: ['明亮 pluck、bell、干净吉他或柔和 mallet。', '2 到 4 小节抓耳 motif，适合哼唱。'], bass: ['温暖、顺滑的 808，在句尾使用可控滑音。'], drums: ['清晰的 kick 和 clap，律动留有弹性。', 'Hi-hat 以 1/16 为主，roll 只做句尾点缀。'],
    production: ['低频干净、动态受控。', '主旋律明亮但不过度拥挤。'],
  }),
  makePreset({
    id: 'hyperpop-rap', name: 'Hyperpop', parentStyle: 'electronic', description: '明亮、失真、快速切换的数字化说唱节拍。', bpm: 160, range: [145, 180], keys: ['F minor', 'C major', 'A minor', 'D minor'],
    harmony: ['使用夸张的流行和弦、sus 和 add9，允许大调/小调反差。'], melody: ['数字 lead、supersaw、glitch pluck 和变调 vocal chop。', '加入八度跳跃和快速装饰。'], bass: ['失真 808 或合成 sub，配合突然的停顿和跳跃。'], drums: ['Trap 鼓配合电子切分和快速 fill。', '密集 hat 与短促 kick 形成弹性。'],
    production: ['利用 bitcrush、pitch shift 和极端自动化制造冲击。', '主次频段要分明，避免所有轨道同时饱和。'],
  }),
  makePreset({
    id: 'jersey-club-rap', name: 'Jersey Club Rap', parentStyle: 'electronic', description: '快速俱乐部说唱律动，以三连音底鼓、切片人声和直接舞池节奏为驱动。', bpm: 145, range: [135, 160],
    harmony: ['和声从短 sample stab、vocal chop 或简单小调 synth 得到。'], melody: ['短 vocal chop、吱吱 synth、bell 作为节奏标点。', '旋律内容保持极简，让 bounce 占主导。'], bass: ['短促 808/sub 与 kick 同步，快速收尾。'], drums: ['三连音 kick pattern 是核心。', 'snare/clap 直接、明亮、有反弹。', '加入 open hat、rim 和 vocal chop 填充空隙。'],
    production: ['低频要快速收放，避免长尾拖慢舞步。'],
  }),
  makePreset({
    id: 'juice-wrld-type', name: 'Juice WRLD Type Beat', parentStyle: 'type-beat', description: '情绪化吉他/钢琴和弦、易唱旋律与顺滑 808 弹跳组成的 Emo Trap。', bpm: 125, range: [120, 150],
    harmony: ['使用简单、伤感、带 add9 或 sus2 的小调循环。', '和声应有流行记忆点，避免过度复杂。'], melody: ['吉他、钢琴、bell 或柔和 synth 的 2 小节 motif。', '旋律要易唱，给 freestyle 留出空位。'], bass: ['温暖、圆润的 808，跟随和弦根音移动。'], drums: ['轻盈 trap kick 和 clap。', 'hat 保持简单，句尾偶尔加 roll。'],
    production: ['吉他/钢琴使用适度混响和延迟。', '人声区域保持清晰、开阔。'],
  }),
  makePreset({
    id: 'lil-tjay-polo-g', name: 'Lil Tjay / Polo G Type Beat', parentStyle: 'type-beat', description: '情绪钢琴/吉他、干净 808 滑音和人声友好空间组成的 Melodic Emo Trap。', bpm: 120, range: [100, 140], keys: ['A minor', 'F minor', 'C minor', 'G minor'],
    harmony: ['使用 i-VI-III-VII 等清晰的小调进行。', '开放 voicing 和少量 add9/sus2 带来苦甜感。'], melody: ['钢琴、原声吉他、clean guitar 或 bell 的短句。', '保持重复、简单、有情绪的 2 小节动机。'], bass: ['干净 808 跟随根音，句尾可做滑音。'], drums: ['半拍感 kick/clap，给旋律和人声留出空间。', 'hat 简洁，少量三连音变化。'],
    production: ['旋律中高频清楚，低频不要压过人声。'],
  }),
  makePreset({
    id: 'metro-boomin-type', name: 'Metro Boomin Type Beat', parentStyle: 'type-beat', description: '暗黑、电影感、鼓点留白充足且 808 控制有力的现代 Trap。', bpm: 142, range: [125, 160],
    harmony: ['使用简单小调 loop、暗色音程和未解决的动机。', '和声可由 bell、string、choir 或 piano 暗示。'], melody: ['bell、暗钢琴、弦乐、choir 或反向 sample 的标志性短 motif。', '每 2 小节微小变化，避免填满。'], bass: ['深沉、干净且有控制力的 808，滑音服务于重拍。'], drums: ['kick 稀疏但有冲击力。', 'snare/clap 清晰，hat 留出停顿。'],
    production: ['鼓和 808 占据中心，旋律保持电影感空间。'],
  }),
  makePreset({
    id: 'pain-rap', name: 'Pain Rap', parentStyle: 'trap', description: '以悲伤旋律、柔和 808 和氛围铺底营造脆弱与沉思的 Trap。', bpm: 130, range: [115, 145], keys: ['A minor', 'E minor', 'D minor', 'F minor'],
    harmony: ['使用 i-VI-III-VII 或 i-iv-VI-V 等慢速小调进行。', '开放 voicing、7 音和 9 音增加温度。'], melody: ['clean guitar、piano、Rhodes 或 music box 的长混响短句。', '旋律像悲伤 hook，简单、反复、有留白。'], bass: ['柔和长音 808/sub，偶尔轻微滑音。'], drums: ['稀疏、偏后、情绪化的 trap 鼓。', 'hat 轻、松、有少量 swing。'],
    production: ['控制动态和高频，让人声空间保持亲密。'],
  }),
  makePreset({
    id: 'phonk', name: 'Phonk', parentStyle: 'underground', description: '受 Memphis 影响的失真说唱节拍，以 cowbell、粗粝 bass 和地下磁带能量为核心。', bpm: 150, range: [130, 170],
    harmony: ['和声由 cowbell 音阶、暗色 sample 和 bass 根音暗示。'], melody: ['cowbell 是主角，使用短促、重复、带半音张力的音型。', '可加入 chopped vocal 作为纹理。'], bass: ['失真、响亮、简单的 808 或 sub。'], drums: ['硬朗 kick 和 snare，留出 cowbell 的位置。', 'hat 可以密集但要有停顿和变化。'],
    production: ['磁带饱和、bitcrush 和适度失真营造地下质感。'],
  }),
  makePreset({
    id: 'playboi-carti-type', name: 'Playboi Carti Type Beat', parentStyle: 'type-beat', description: '极简、催眠、合成器驱动且为人声留出空间的 Hypnotic Trap。', bpm: 150, range: [135, 165],
    harmony: ['使用短小的 i、VI、VII 循环或 pedal tone，和声保持极简。'], melody: ['锯齿波、方波、三角波和柔和 pad 的重复短句。', '旋律更像氛围纹理，不要复杂独奏。'], bass: ['808 数量克制，根音短促有弹性。'], drums: ['kick 与 clap 简洁直接。', 'hat 以重复律动为主，变化少而有效。'],
    production: ['失真和空间效果服务于质感，不要盖住人声节奏。'],
  }),
  makePreset({
    id: 'pluggnb', name: 'PluggnB', parentStyle: 'underground', description: '带有 R&B 和弦、柔和数字音色和弹跳 Trap 鼓的浪漫 Plugg。', bpm: 142, range: [130, 155],
    harmony: ['使用 maj7、min7、add9、sus 和柔和转位。', '和声要光滑、感伤但保持循环感。'], melody: ['bell keys、soft EP、digital pluck 和梦幻 synth。', '使用 call-response 和少量情绪经过音。'], bass: ['温暖圆润的 808，跟随和弦根音轻微滑动。'], drums: ['弹跳的 trap kick，clap/snare 轻而清楚。', 'hat 保持轻快，留出 R&B 空间。'],
    production: ['和弦铺底宽而柔，主旋律置于中高频。'],
  }),
  makePreset({
    id: 'rnb-trap', name: 'R&B Trap', parentStyle: 'melodic', description: '柔和 Trap/R&B 混合风格，强调丰富和弦、温暖 bass 和人声空间。', bpm: 130, range: [95, 150],
    harmony: ['使用 min7、maj7、9、sus 和 add9，适当加入转位。', '和声浪漫、顺滑，为歌唱旋律服务。'], melody: ['Rhodes、柔和钢琴、muted guitar、vocal chop 或 warm synth。', '旋律克制、性感、短而有呼吸。'], bass: ['温暖 808 或 smooth sub，根音跟随和弦。'], drums: ['柔和 trap 鼓或 R&B-trap 混合。', 'kick 少而深，hat 轻且有 swing。'],
    production: ['鼓不要过硬，保留柔软的动态和人声空间。'],
  }),
  makePreset({
    id: 'trap-soul', name: 'Trap Soul', parentStyle: 'melodic', description: '缓慢性感的 Trap/R&B 节拍，带有忧郁和弦、稀疏鼓点和亲密人声空间。', bpm: 120, range: [95, 135],
    harmony: ['使用暗色 R&B 的 min7、maj7、add9 和 sus voicing。', '和弦节奏慢、留白多，营造深夜氛围。'], melody: ['Rhodes、muted guitar、soft piano、vocal chop 和氛围 pluck。', '旋律短小、克制、带有呼吸感。'], bass: ['深沉、柔和、稀疏的 sub 或 808。'], drums: ['半拍 snare/clap，kick 少而深。', 'hat 轻、松、略带 swing。'],
    production: ['保持低频温暖和中频亲密，避免过度压缩。'],
  }),
  makePreset({
    id: 'travis-scott-type', name: 'Travis Scott Type Beat', parentStyle: 'type-beat', description: '迷幻、宽阔、催眠且由重 808 推动的电影感 Trap。', bpm: 140, range: [120, 155],
    harmony: ['使用暗小调 loop、sus 和未解决的模态色彩。', '和声可由 synth pad、sample 或重复 motif 暗示。'], melody: ['暗色 synth pad、bell、反向 sample、吉他纹理和 eerie lead。', '旋律宽阔、催眠、重复中有微小变化。'], bass: ['深、宽、有冲击力的 808，重点突出落点。'], drums: ['稀疏但有重量的 kick。', 'clap/snare 直接，hat 用停顿和 roll 制造张力。'],
    production: ['制造深度和前后景，避免每一轨都占满立体声。'],
  }),
  makePreset({
    id: 'uk-drill', name: 'UK Drill', parentStyle: 'trap', description: '冷峻、稀疏、滑音 808 与精确切分鼓点组成的 Drill。', bpm: 142, range: [135, 150], keys: ['F minor', 'G minor', 'C minor', 'D# minor'],
    harmony: ['使用 eerie piano、strings、bells 或 vocal chop 的短动机。', '和声冷、空、带威胁感，不需要完整进行。'], melody: ['下降动机、半音音程和冰冷纹理。', '句子短而重复，给 flow 留空间。'], bass: ['808 滑音是核心，节奏切分且干净有力。'], drums: ['kick 避免只落在正拍，使用错位和留白。', 'snare/clap 锚定半拍，hat 加少量三连音 roll。'],
    production: ['低频滑音要清楚，控制失真和尾音。'],
  }),
  makePreset({
    id: 'uk-garage-rap', name: 'UK Garage Rap', parentStyle: 'electronic', description: '带有摇摆 Garage 鼓、切片和弦、温暖 bass 与切分人声空间的 UK Rap。', bpm: 132, range: [125, 140], swing: 0.16,
    harmony: ['使用 soulful 小调或 R&B 和弦 stab，强调切分而非长铺底。', '可用 min7、maj7、sus 和采样和弦切片。'], melody: ['chopped keys、organ stab、vocal chop 和 soft pluck。', '旋律围绕 shuffle 移动，像节奏打击乐。'], bass: ['温暖 sub、Reese 或圆润 synth bass，短音弹跳。'], drums: ['摇摆 Garage groove，kick 错位且富有弹性。', 'snare/clap 清晰，hat 和 percussion 形成 shuffle。'],
    production: ['把鼓点前推，给 bass 和和弦切片留出对话空间。'],
  }),
  makePreset({
    id: 'west-coast', name: 'West Coast / G-Funk', parentStyle: 'boom-bap', description: '松弛的西海岸律动、funk bass、顺滑和弦与 whistle synth lead。', bpm: 96, range: [88, 105], keys: ['G minor', 'C minor', 'A minor', 'D minor'], swing: 0.08,
    harmony: ['使用 funk/soul 小调或属和弦循环，和声明亮而有 groove。', '适合七和弦、dominant stab 和 talkbox 色彩。'], melody: ['高音 whistle、funky keys、clav、吉他 stab 或 synth lead。', '旋律松弛抓耳，使用简单 call-response。'], bass: ['贝斯线是核心，使用同步切分和八度跳跃。'], drums: ['snare/clap 置于稳定反拍，kick 保持 pocket。', 'hat 简单明亮，加入轻微 percussion。'],
    production: ['低频要有弹性，中高频保持阳光和清晰。'],
  }),
];
