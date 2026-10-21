/**
 * Encodes PNG files to the KTX2 (.ktx) textures the game loads, without the
 * native toktx tool that scripts/compress.js needs (Basis Universal in WASM).
 *
 * Settings follow scripts/compress.js: ETC1S quality 255 + sRGB by default,
 * UASTC + sRGB for career labels.
 *
 * Usage: node scripts/encode-ktx.mjs [--uastc] file.png [file.png ...]
 */
import fs from 'node:fs'
import sharp from 'sharp'
import { encodeToKTX2 } from 'ktx2-encoder'

const args = process.argv.slice(2)
const uastc = args.includes('--uastc')
const files = args.filter((arg) => !arg.startsWith('--'))

const imageDecoder = async (buffer) =>
{
    const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    return { width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) }
}

for(const file of files)
{
    const input = new Uint8Array(fs.readFileSync(file))
    const output = await encodeToKTX2(input, {
        imageDecoder,
        isUASTC: uastc,
        qualityLevel: 255,
        isKTX2File: true,
        isSetKTX2SRGBTransferFunc: true,
        generateMipmap: false,
        needSupercompression: false,
    })
    const ktxFile = file.replace(/\.(png|jpg)$/, '.ktx')
    fs.writeFileSync(ktxFile, output)
    console.log(`${ktxFile} (${(output.byteLength / 1024).toFixed(1)} KB)`)
}
