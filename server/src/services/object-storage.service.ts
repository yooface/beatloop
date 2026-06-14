import fs from 'fs/promises';
import path from 'path';
import TOS from '@volcengine/tos-sdk';

type UploadInput = {
  buffer: Buffer;
  filename: string;
  contentType?: string;
  localDir: string;
  localPublicPrefix: string;
  objectPrefix: string;
};

const provider = (process.env.OBJECT_STORAGE_PROVIDER || 'local').toLowerCase();

function trimSlashes(value: string) {
  return value.replace(/^\/+|\/+$/g, '');
}

function joinUrl(baseUrl: string, key: string) {
  return `${baseUrl.replace(/\/+$/g, '')}/${trimSlashes(key)}`;
}

function getTosClient() {
  const accessKeyId = process.env.TOS_ACCESS_KEY_ID;
  const accessKeySecret = process.env.TOS_ACCESS_KEY_SECRET;
  const bucket = process.env.TOS_BUCKET;
  const region = process.env.TOS_REGION || 'cn-beijing';
  const endpoint = process.env.TOS_ENDPOINT || 'tos-cn-beijing.volces.com';

  if (!accessKeyId || !accessKeySecret || !bucket) {
    throw new Error('TOS storage is enabled, but TOS_ACCESS_KEY_ID, TOS_ACCESS_KEY_SECRET or TOS_BUCKET is missing.');
  }

  return new TOS({
    accessKeyId,
    accessKeySecret,
    bucket,
    region,
    endpoint,
    secure: process.env.TOS_SECURE !== 'false',
  });
}

export function isTosStorageEnabled() {
  return provider === 'tos';
}

export function buildObjectKey(prefix: string, filename: string) {
  return `${trimSlashes(prefix)}/${filename}`;
}

export async function saveUploadedAsset(input: UploadInput): Promise<string> {
  if (isTosStorageEnabled()) {
    const key = buildObjectKey(input.objectPrefix, input.filename);
    const publicBaseUrl = process.env.TOS_PUBLIC_BASE_URL;
    if (!publicBaseUrl) {
      throw new Error('TOS storage is enabled, but TOS_PUBLIC_BASE_URL is missing.');
    }

    await getTosClient().putObject({
      key,
      body: input.buffer,
      contentLength: input.buffer.length,
      contentType: input.contentType || 'application/octet-stream',
      cacheControl: process.env.TOS_CACHE_CONTROL || 'public, max-age=31536000, immutable',
    });

    return joinUrl(publicBaseUrl, key);
  }

  await fs.mkdir(input.localDir, { recursive: true });
  await fs.writeFile(path.join(input.localDir, input.filename), input.buffer);
  return `${input.localPublicPrefix.replace(/\/+$/g, '')}/${input.filename}`;
}

export async function deleteUploadedAsset(filePath: string, objectPrefix: string, localDir: string) {
  const filename = path.basename(filePath);
  if (!filename) return;

  if (isTosStorageEnabled() || /^https?:\/\//i.test(filePath)) {
    try {
      await getTosClient().deleteObject({ key: buildObjectKey(objectPrefix, filename) });
    } catch {
      // 删除失败不阻塞数据库记录删除，避免云端配置问题影响后台操作。
    }
  }

  try {
    await fs.unlink(path.join(localDir, filename));
  } catch {
    // 本地文件可能不存在。
  }
}
