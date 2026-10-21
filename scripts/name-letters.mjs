/**
 * Regenerates the big physical name letters of the landing area.
 *
 * The letters live in static/areas/areas.glb (and its -compressed twin) as
 * "refLettersPhysicalDynamic.*" nodes inside "landing", each with a "cuboid"
 * child that becomes its Rapier collider and a `mass` extra (see
 * sources/Game/Objects.js and sources/Game/World/Areas/LandingArea.js).
 *
 * This script removes whatever letters are there and builds new ones for TEXT
 * with the same look (Pally Bold, extruded, flat shaded, palette colour) and the
 * same physics setup, laid out on the same line and ground as the originals.
 * It is idempotent: run it again after changing TEXT.
 *
 * Usage: node scripts/name-letters.mjs [file.glb ...]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'
import draco3d from 'draco3dgltf'

const TEXT = 'CAK3D_Creations'
const CAP_HEIGHT = 1.45 // Height of the original capital letters
const DEPTH = 0.46 // Extrusion depth of the original letters
const GAP = 0.14 // Space between two letter boxes, like the originals
const MASS = 0.2 // Mass of each original letter
const FALLBACK_UV = [ 0.736, 0.5 ] // Palette colour of the original letters

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = process.argv.length > 2
    ? process.argv.slice(2)
    : [ 'static/areas/areas.glb', 'static/areas/areas-compressed.glb' ]

// Font
const fontBuffer = fs.readFileSync(path.join(root, 'static/fonts/Pally-Bold.ttf'))
const fontJson = new TTFLoader().parse(fontBuffer.buffer.slice(fontBuffer.byteOffset, fontBuffer.byteOffset + fontBuffer.byteLength))
const font = new FontLoader().parse(fontJson)

// Size so that a capital letter is as tall as the originals
const capProbe = new TextGeometry('N', { font, size: 1, depth: DEPTH, curveSegments: 4 })
capProbe.computeBoundingBox()
const size = CAP_HEIGHT / (capProbe.boundingBox.max.y - capProbe.boundingBox.min.y)

// Glyphs (centered geometry + box size)
const glyphs = [...TEXT].map((char) =>
{
    const geometry = new TextGeometry(char, { font, size, depth: DEPTH, curveSegments: 4, bevelEnabled: false })
    geometry.computeBoundingBox()
    const box = geometry.boundingBox
    const dimensions = new THREE.Vector3().subVectors(box.max, box.min)
    geometry.center()
    geometry.deleteAttribute('normal')
    geometry.computeVertexNormals() // Non-indexed => flat shading like the originals
    return { char, geometry, dimensions }
})

const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
        'draco3d.decoder': await draco3d.createDecoderModule(),
        'draco3d.encoder': await draco3d.createEncoderModule(),
    })

for(const file of files)
{
    const filePath = path.resolve(root, file)
    const document = await io.read(filePath)
    const docRoot = document.getRoot()
    const scene = docRoot.getDefaultScene() || docRoot.listScenes()[0]
    const landing = scene.listChildren().find((node) => node.getName() === 'landing')

    if(!landing)
        throw new Error(`${file}: no "landing" node at the scene root`)

    // Read the layout from the current letters, then remove them
    const letters = landing.listChildren().filter((node) => /^refLetters/.test(node.getName()))

    if(!letters.length)
        throw new Error(`${file}: no letters found to take the layout from`)

    const rotation = letters[0].getRotation()
    const quaternion = new THREE.Quaternion(...rotation)
    const direction = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion)
    let ground = Infinity
    let minAlong = Infinity
    let maxAlong = -Infinity
    let minPoint = null
    let maxPoint = null
    let uv = null
    let palette = null

    for(const letter of letters)
    {
        const position = new THREE.Vector3(...letter.getTranslation())
        const cuboid = letter.listChildren().find((child) => /^cuboid/i.test(child.getName()))
        const halfWidth = cuboid ? cuboid.getScale()[0] * 0.5 : 0
        const halfHeight = cuboid ? cuboid.getScale()[1] * 0.5 : 0
        ground = Math.min(ground, position.y - halfHeight)

        const along = position.dot(direction)
        if(along - halfWidth < minAlong) { minAlong = along - halfWidth; minPoint = position.clone().addScaledVector(direction, -halfWidth) }
        if(along + halfWidth > maxAlong) { maxAlong = along + halfWidth; maxPoint = position.clone().addScaledVector(direction, halfWidth) }

        const primitive = letter.getMesh()?.listPrimitives()[0]
        if(primitive)
        {
            palette = palette || primitive.getMaterial()
            uv = uv || primitive.getAttribute('TEXCOORD_0')?.getElement(0, [])
        }
    }
    uv = uv || FALLBACK_UV
    palette = palette || docRoot.listMaterials().find((material) => material.getName() === 'palette')
    const center = minPoint.clone().add(maxPoint).multiplyScalar(0.5)

    for(const letter of letters)
    {
        for(const node of [ letter, ...letter.listChildren() ])
        {
            const mesh = node.getMesh()
            if(mesh)
            {
                for(const primitive of mesh.listPrimitives())
                {
                    const accessors = [ ...primitive.listAttributes(), primitive.getIndices() ].filter(Boolean)
                    primitive.dispose()
                    for(const accessor of accessors)
                        if(accessor.listParents().length <= 1)
                            accessor.dispose()
                }
                mesh.dispose()
            }
        }
        for(const child of letter.listChildren())
            child.dispose()
        letter.dispose()
    }

    // Build the new letters along the same line, centred on the old text
    const buffer = docRoot.listBuffers()[0]
    const totalWidth = glyphs.reduce((sum, glyph) => sum + glyph.dimensions.x, 0) + GAP * (glyphs.length - 1)
    let cursor = - totalWidth * 0.5

    glyphs.forEach((glyph, index) =>
    {
        const { geometry, dimensions } = glyph
        const count = geometry.attributes.position.count

        const uvs = new Float32Array(count * 2)
        for(let i = 0; i < count; i++)
        {
            uvs[i * 2 + 0] = uv[0]
            uvs[i * 2 + 1] = uv[1]
        }
        const indices = new Uint16Array(count)
        for(let i = 0; i < count; i++)
            indices[i] = i

        const primitive = document.createPrimitive()
            .setAttribute('POSITION', document.createAccessor().setType('VEC3').setArray(new Float32Array(geometry.attributes.position.array)).setBuffer(buffer))
            .setAttribute('NORMAL', document.createAccessor().setType('VEC3').setArray(new Float32Array(geometry.attributes.normal.array)).setBuffer(buffer))
            .setAttribute('TEXCOORD_0', document.createAccessor().setType('VEC2').setArray(uvs).setBuffer(buffer))
            .setIndices(document.createAccessor().setType('SCALAR').setArray(indices).setBuffer(buffer))
            .setMaterial(palette)

        const name = `${String(100 + index)}`
        const mesh = document.createMesh(`Letter${name}`).addPrimitive(primitive)

        const along = cursor + dimensions.x * 0.5
        const position = center.clone().addScaledVector(direction, along)
        position.y = ground + dimensions.y * 0.5

        const collider = document.createNode(`cuboid.L${name}`)
            .setScale([ dimensions.x, dimensions.y, dimensions.z * 0.96 ])

        const node = document.createNode(`refLettersPhysicalDynamic.${name}`)
            .setTranslation(position.toArray())
            .setRotation(rotation)
            .setMesh(mesh)
            .setExtras({ mass: MASS, char: glyph.char })
            .addChild(collider)

        landing.addChild(node)
        cursor += dimensions.x + GAP
    })

    // Keep Draco settings in line with scripts/compress.js
    const draco = document.getRoot().listExtensionsUsed().find((extension) => extension.extensionName === KHRDracoMeshCompression.EXTENSION_NAME)
    if(draco)
    {
        draco.setRequired(true).setEncoderOptions({
            method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
            quantizationVolume: 'mesh',
            quantizationBits: { POSITION: 12, NORMAL: 6, TEX_COORD: 6, COLOR: 2, GENERIC: 2 },
        })
    }

    await io.write(filePath, document)
    console.log(`${file}: replaced ${letters.length} letters with "${TEXT}" (${glyphs.length} letters, ${totalWidth.toFixed(2)} units long)`)
}
