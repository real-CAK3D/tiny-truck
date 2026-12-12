import * as THREE from 'three/webgpu'

const text = `
 ██████╗ █████╗ ██╗  ██╗██████╗ ██████╗ 
██╔════╝██╔══██╗██║ ██╔╝╚════██╗██╔══██╗
██║     ███████║█████╔╝  █████╔╝██║  ██║
██║     ██╔══██║██╔═██╗  ╚═══██╗██║  ██║
╚██████╗██║  ██║██║  ██╗██████╔╝██████╔╝
 ╚═════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ ╚═════╝ 
                                        
 ██████╗██████╗ ███████╗ █████╗ ████████╗██╗ ██████╗ ███╗   ██╗███████╗
██╔════╝██╔══██╗██╔════╝██╔══██╗╚══██╔══╝██║██╔═══██╗████╗  ██║██╔════╝
██║     ██████╔╝█████╗  ███████║   ██║   ██║██║   ██║██╔██╗ ██║███████╗
██║     ██╔══██╗██╔══╝  ██╔══██║   ██║   ██║██║   ██║██║╚██╗██║╚════██║
╚██████╗██║  ██║███████╗██║  ██║   ██║   ██║╚██████╔╝██║ ╚████║███████║
 ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝   ╚═╝   ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚══════╝

╔═ Intro ═══════════════╗
║ Thanks for stopping by CAK3D_Creations, you sneaky developer!
║ I go by ꧁ᙅᗣҜӠᙃ꧂ (CAK3D): I code custom Discord bots and tweak DayZ servers.
║ I also build web apps, Android apps and ESP32 / Raspberry Pi firmware.
╚═══════════════════════╝

╔═ Stack ═══════════════╗
║ Languages ⇒ JavaScript, TypeScript, Python, HTML/CSS, C++, C, Kotlin, Shell, PowerShell, SQL, Java, GLSL
║ Tools     ⇒ Node.js, Discord.js, React, Vite, Three.js, Electron, Arduino / ESP-IDF / PlatformIO, Unity, Unreal, Blender
║ Platforms ⇒ Web / PWA, Android, Windows, macOS, Linux, Raspberry Pi, ESP32, Discord
║ Services  ⇒ Vercel, GitHub Pages, GitHub Releases, Supabase, Tailscale, Nitrado
╚═══════════════════════╝

╔═ Socials ═══════════════╗
║ Website        ⇒ https://real-cak3d.github.io/
║ App hub        ⇒ https://cak3dcreations.vercel.app
║ Flasher        ⇒ https://cak3dcreations.vercel.app/flash.html
║ 3D worlds      ⇒ https://real-cak3d.github.io/platform-of-things/ , https://cak3d-pc.vercel.app
║ GitHub         ⇒ https://github.com/real-CAK3D
║ Discord        ⇒ https://discord.gg/mahQZmTZxJ
║ X              ⇒ https://x.com/_CAK3D_
║ Instagram      ⇒ http://www.instagram.com/real_cak3d
║ Youtube        ⇒ https://youtube.com/@real_cak3d
║ Twitch         ⇒ https://www.twitch.tv/real_cak3d
╚═══════════════════════╝

╔═ Debug ═══════════════╗
║ You can access the debug mode by adding #debug at the end of the URL and reloading.
║ Press [V] to toggle the free camera.
╚═══════════════════════╝

╔═ Credits ═════════════╗
║ This world is built on folio-2025, the open-source portfolio by Bruno Simon (MIT license).
║ https://github.com/brunosimon/folio-2025
║ This fork: https://github.com/real-CAK3D/tiny-truck
╚═══════════════════════╝

╔═ Three.js ════════════╗
║ Three.js renders this 3D world (release: ${THREE.REVISION})
║ https://threejs.org/
║ It was created by mr.doob (https://x.com/mrdoob, https://github.com/mrdoob),
║ followed by hundreds of awesome developers,
║ one of which being Sunag (https://x.com/sea3dformat, https://github.com/sunag) who added TSL,
║ enabling the use of both WebGL and WebGPU.
╚═══════════════════════╝

╔═ Musics ══════════════╗
║ The music was made for folio-2025 by the awesome Kounine (Linktree).
║ https://linktr.ee/Kounine
║ It is under CC0 license.
║ https://github.com/brunosimon/folio-2025/tree/main/static/sounds/musics
╚═══════════════════════╝

╔═ Some more links ═════╗
║ Rapier (Physics library)  ⇒ https://rapier.rs/
║ Howler.js (Audio library) ⇒ https://howlerjs.com/
║ Amatic SC (Fonts)         ⇒ https://fonts.google.com/specimen/Amatic+SC
║ Nunito (Fonts).           ⇒ https://fonts.google.com/specimen/Nunito?query=Nunito
╚═══════════════════════╝
`
let finalText = ''
let finalStyles = []
const stylesSet = {
    letter: 'color: #ffffff; font: 400 1em monospace;',
    pipe: 'color: #D66FFF; font: 400 1em monospace;',
}
let currentStyle = null
for(let i = 0; i < text.length; i++)
{
    const char = text[i]

    const style = char.match(/[╔║═╗╚╝╔╝]/) ? 'pipe' : 'letter'
    if(style !== currentStyle)
    {
        currentStyle = style
        finalText += '%c'

        finalStyles.push(stylesSet[currentStyle])
    }
    finalText += char
}

export default [finalText, ...finalStyles]