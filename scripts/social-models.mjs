/**
 * Rebrands the social area models in static/areas/areas.glb (and -compressed):
 * - the statue (and the figures around it) becomes a stone "CAK3D" totem with
 *   the same collider, so it can still be torn down (statueDown achievement)
 * - the Bluesky, Mail and LinkedIn icons become Instagram, Website (globe) and
 *   Spotify icons, built from simple shapes, with the same physics as the others
 *
 * The icons sit on the pedestals in the order of sources/data/social.js.
 * Idempotent: run it again after a change.
 *
 * Usage: node scripts/social-models.mjs [file.glb ...]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TTFLoader } from 'three/examples/jsm/loaders/TTFLoader.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'
import draco3d from 'draco3dgltf'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = process.argv.length > 2
    ? process.argv.slice(2)
    : [ 'static/areas/areas.glb', 'static/areas/areas-compressed.glb' ]

const ICON_UV = [ 0.42, 0.5 ] // Same palette colour as the other social icons
const ICON_DEPTH = 0.2
const ICON_BOTTOM = -2.58 // Bottom of the X icon, sitting on its pedestal

// Font
const fontBuffer = fs.readFileSync(path.join(root, 'static/fonts/Pally-Bold.ttf'))
const font = new FontLoader().parse(new TTFLoader().parse(fontBuffer.buffer.slice(fontBuffer.byteOffset, fontBuffer.byteOffset + fontBuffer.byteLength)))

/**
 * Shapes
 */
const circlePath = (path, x, y, radius, clockwise = false) =>
{
    path.absarc(x, y, radius, 0, Math.PI * 2, clockwise)
    return path
}

const ring = (x, y, outer, inner) =>
{
    const shape = circlePath(new THREE.Shape(), x, y, outer)
    shape.holes.push(circlePath(new THREE.Path(), x, y, inner, true))
    return shape
}

const roundedRect = (path, size, radius) =>
{
    const h = size / 2
    path.moveTo(- h + radius, - h)
    path.lineTo(h - radius, - h)
    path.quadraticCurveTo(h, - h, h, - h + radius)
    path.lineTo(h, h - radius)
    path.quadraticCurveTo(h, h, h - radius, h)
    path.lineTo(- h + radius, h)
    path.quadraticCurveTo(- h, h, - h, h - radius)
    path.lineTo(- h, - h + radius)
    path.quadraticCurveTo(- h, - h, - h + radius, - h)
    return path
}

const instagramShapes = () =>
{
    const frame = roundedRect(new THREE.Shape(), 1.3, 0.36)
    frame.holes.push(roundedRect(new THREE.Path(), 0.98, 0.22))
    const lens = ring(0, 0, 0.33, 0.2)
    const dot = circlePath(new THREE.Shape(), 0.31, 0.31, 0.075)
    return [ frame, lens, dot ]
}

const websiteShapes = () =>
{
    const bar = (x0, x1) =>
    {
        const shape = new THREE.Shape()
        shape.moveTo(x0, - 0.05).lineTo(x1, - 0.05).lineTo(x1, 0.05).lineTo(x0, 0.05).lineTo(x0, - 0.05)
        return shape
    }
    const outline = ring(0, 0, 0.65, 0.53)
    const meridian = new THREE.Shape().absellipse(0, 0, 0.25, 0.52, 0, Math.PI * 2, false)
    meridian.holes.push(new THREE.Path().absellipse(0, 0, 0.15, 0.42, 0, Math.PI * 2, true))
    return [ outline, meridian, bar(- 0.52, - 0.26), bar(0.26, 0.52), bar(- 0.14, 0.14) ]
}

const spotifyShapes = () =>
{
    const disc = circlePath(new THREE.Shape(), 0, 0, 0.68)
    const bars = [
        { radius: 1.25, halfWidth: 0.45, thickness: 0.13 },
        { radius: 1.02, halfWidth: 0.38, thickness: 0.11 },
        { radius: 0.8, halfWidth: 0.3, thickness: 0.09 },
    ]
    const centerY = - 1.0
    for(const bar of bars)
    {
        const angle = Math.asin(bar.halfWidth / bar.radius)
        const hole = new THREE.Path()
        hole.absarc(0, centerY, bar.radius + bar.thickness / 2, Math.PI / 2 + angle, Math.PI / 2 - angle, true)
        hole.absarc(0, centerY, bar.radius - bar.thickness / 2, Math.PI / 2 - angle, Math.PI / 2 + angle, false)
        disc.holes.push(hole)
    }
    return [ disc ]
}

const shapesGeometry = (shapes) =>
{
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: ICON_DEPTH, bevelEnabled: false, curveSegments: 12 })
    geometry.center()
    return geometry
}

const totemGeometry = (text, boxHeight, gap) =>
{
    const letterHeight = (boxHeight - gap * (text.length - 1)) / text.length
    const probe = new TextGeometry('N', { font, size: 1, depth: 0.5 })
    probe.computeBoundingBox()
    const size = letterHeight / (probe.boundingBox.max.y - probe.boundingBox.min.y)
    const parts = []
    let y = boxHeight / 2
    for(const char of text)
    {
        const geometry = new TextGeometry(char, { font, size, depth: 0.5, curveSegments: 4, bevelEnabled: false })
        geometry.center()
        geometry.translate(0, y - letterHeight / 2, 0)
        parts.push(geometry)
        y -= letterHeight + gap
    }
    return mergeGeometries(parts)
}

/**
 * glTF helpers
 */
const flat = (geometry) =>
{
    const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry
    nonIndexed.deleteAttribute('normal')
    nonIndexed.deleteAttribute('uv')
    nonIndexed.computeVertexNormals()
    nonIndexed.computeBoundingBox()
    return nonIndexed
}

const createMesh = (document, buffer, material, geometry, name, uv) =>
{
    const count = geometry.attributes.position.count
    const uvs = new Float32Array(count * 2)
    for(let i = 0; i < count; i++)
    {
        uvs[i * 2] = uv[0]
        uvs[i * 2 + 1] = uv[1]
    }
    const indices = new Uint32Array(count).map((_, i) => i)
    const primitive = document.createPrimitive()
        .setAttribute('POSITION', document.createAccessor().setType('VEC3').setArray(new Float32Array(geometry.attributes.position.array)).setBuffer(buffer))
        .setAttribute('NORMAL', document.createAccessor().setType('VEC3').setArray(new Float32Array(geometry.attributes.normal.array)).setBuffer(buffer))
        .setAttribute('TEXCOORD_0', document.createAccessor().setType('VEC2').setArray(uvs).setBuffer(buffer))
        .setIndices(document.createAccessor().setType('SCALAR').setArray(indices).setBuffer(buffer))
        .setMaterial(material)
    return document.createMesh(name).addPrimitive(primitive)
}

const disposeMesh = (mesh) =>
{
    if(!mesh)
        return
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

const disposeTree = (node) =>
{
    for(const child of node.listChildren())
        disposeTree(child)
    disposeMesh(node.getMesh())
    node.dispose()
}

const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
        'draco3d.decoder': await draco3d.createDecoderModule(),
        'draco3d.encoder': await draco3d.createEncoderModule(),
    })

const icons = [
    // [ slot node to replace (or already replaced), new name, shapes ]
    [ /^(blueskyPhysicalDynamic|instagramPhysicalDynamic)/, 'instagramPhysicalDynamic', instagramShapes ],
    [ /^(mailPhysicalDynamic|websitePhysicalDynamic)/, 'websitePhysicalDynamic', websiteShapes ],
    [ /^(linkedInPhysicalDynamic|spotifyPhysicalDynamic)/, 'spotifyPhysicalDynamic', spotifyShapes ],
]

for(const file of files)
{
    const filePath = path.resolve(root, file)
    const document = await io.read(filePath)
    const docRoot = document.getRoot()
    const scene = docRoot.getDefaultScene() || docRoot.listScenes()[0]
    const social = scene.listChildren().find((node) => node.getName() === 'social')
    const buffer = docRoot.listBuffers()[0]
    const palette = docRoot.listMaterials().find((material) => material.getName() === 'palette')

    // Figures around the statue
    for(const node of social.listChildren())
        if(/^(boy|baguira|sudo)PhysicalDynamic/.test(node.getName()))
            disposeTree(node)

    // Statue => CAK3D totem
    const statue = social.listChildren().find((node) => /^refStatue/.test(node.getName()))
    const colliders = statue.listChildren().filter((child) => /^cuboid/i.test(child.getName()))
    const body = colliders.reduce((a, b) => (a.getScale()[1] > b.getScale()[1] ? a : b))
    for(const collider of colliders)
        if(collider !== body)
            collider.dispose()
    const bodyScale = body.getScale()
    const totem = flat(totemGeometry('CAK3D', bodyScale[1], 0.1))
    totem.translate(...body.getTranslation())
    const oldStatueMesh = statue.getMesh()
    statue.setMesh(createMesh(document, buffer, palette, totem, 'statueTotem', ICON_UV))
    if(oldStatueMesh !== statue.getMesh())
        disposeMesh(oldStatueMesh)
    totem.computeBoundingBox()
    const totemSize = new THREE.Vector3().subVectors(totem.boundingBox.max, totem.boundingBox.min)
    body.setScale([ Math.max(totemSize.x, 0.6), bodyScale[1], 0.5 ])

    // Icons
    for(const [ pattern, name, shapes ] of icons)
    {
        const old = social.listChildren().find((node) => pattern.test(node.getName()))
        const translation = old.getTranslation()
        disposeTree(old)

        const geometry = flat(shapesGeometry(shapes()))
        const size = new THREE.Vector3().subVectors(geometry.boundingBox.max, geometry.boundingBox.min)
        const collider = document.createNode(`cuboid.${name.replace("PhysicalDynamic", "")}`).setScale([ size.x, size.y, 0.28 ])
        const node = document.createNode(name)
            .setTranslation([ translation[0], ICON_BOTTOM + size.y / 2, translation[2] ])
            .setMesh(createMesh(document, buffer, palette, geometry, name.replace('PhysicalDynamic', 'Icon'), ICON_UV))
            .addChild(collider)
        social.addChild(node)
    }

    const draco = docRoot.listExtensionsUsed().find((extension) => extension.extensionName === KHRDracoMeshCompression.EXTENSION_NAME)
    if(draco)
    {
        draco.setRequired(true).setEncoderOptions({
            method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
            quantizationVolume: 'mesh',
            quantizationBits: { POSITION: 12, NORMAL: 6, TEX_COORD: 6, COLOR: 2, GENERIC: 2 },
        })
    }

    await io.write(filePath, document)
    console.log(`${file}: social statue and icons rebranded`)
}
