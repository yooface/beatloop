// 服务端配置：环境变量由 preload.ts 加载。
import path from 'path';

const dataDir = path.resolve(process.env.BEAT_LOOP_DATA_DIR || path.join(process.cwd(), 'data'));

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5273',
  nodeEnv: process.env.NODE_ENV || 'development',
  generateTimeoutMs: 120_000, // 2 minutes max for AI generation
  debugSavePrompts: process.env.NODE_ENV !== 'production' && process.env.DEBUG_SAVE_PROMPTS === 'true',
  dataDir,
  uploadDir: path.join(dataDir, 'samples'),
  debugDir: path.join(dataDir, 'debug'),

  // 本地素材库上传的参考 MIDI / Note DSL 是核心创作素材，默认参与生成。
  // 仅在明确设置为 false 时关闭，方便极少数需要进行无参考对比的情况。
  useMelodyDslReferences: process.env.USE_MELODY_DSL_REFERENCES !== 'false',

  db: {
    file: path.resolve(process.env.SQLITE_PATH || path.join(dataDir, 'beat-loop.sqlite')),
  },
};
