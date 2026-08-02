import dotenv from 'dotenv';
import path from 'path';

const env = process.env.NODE_ENV || 'development';
// 生产桌面包只使用 Electron 注入的环境变量，禁止读取安装目录中的任何 .env 文件。
if (env !== 'production' || process.env.LOAD_ENV_FILES === 'true') {
  dotenv.config({ path: path.resolve(__dirname, `../.env.${env}`) });
  dotenv.config({ path: path.resolve(__dirname, '../.env.local'), override: true });
}
