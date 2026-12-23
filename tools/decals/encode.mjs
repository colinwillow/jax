// one png -> KTX2 with mips (ETC1S). cd tools && npm i first; used by pack.py
import sharp from 'sharp'; import { encodeToKTX2 } from 'ktx2-encoder'; import { readFileSync, writeFileSync } from 'fs';
const [src, out] = process.argv.slice(2), imageDecoder = async b => { const { data, info } = await sharp(Buffer.from(b)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
const k = await encodeToKTX2(new Uint8Array(readFileSync(src)), { isUASTC: false, generateMipmap: true, qualityLevel: 255, compressionLevel: 2, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, imageDecoder }); writeFileSync(out, k); console.log(out, (k.length / 1024 | 0) + ' kB');
