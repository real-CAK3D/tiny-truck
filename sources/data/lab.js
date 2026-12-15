// CAK3D's other builds: firmware, Android apps and works in progress (source: the app hub, cak3dcreations.vercel.app)
// Links go to each build's hub page (installs / downloads live there) or the firmware flasher, never to source repos.
// Images live in static/lab/images (PNG source + KTX2 encoded with scripts/encode-ktx.mjs)
const hub = (slug) => `https://cak3dcreations.vercel.app/app.html?id=${slug}`
const flash = 'https://cak3dcreations.vercel.app/flash.html'
const entry = (title, url, file) => ({ title, url, urlLabel: 'cak3dcreations.vercel.app', image: `${file}.ktx`, imageMini: `${file}-mini.ktx` })

export default [
    // RF & Sensing
    entry('Flocked Up', flash, 'flocked-up'),
    entry('Flying Flocks', hub('flying-flocks'), 'flying-flocks'),
    entry('What the Flock!', hub('what-the-flock'), 'what-the-flock'),
    entry('MaurCAK3D', flash, 'maurcak3d'),
    entry('wtBLEep', flash, 'wtbleep'),
    entry('CAK3Dvision', hub('cak3dvision'), 'cak3dvision'),
    entry('Spac3-Gh0st', hub('spac3-gh0st'), 'spac3-gh0st'),

    // Field & Everyday
    entry('MapPI3', hub('mappi3'), 'mappi3'),
    entry('GTA-Watch', hub('gta-watch'), 'gta-watch'),
    entry('TorqueClock', hub('torqueclock'), 'torqueclock'),
    entry('Cell-u-Lure', hub('cell-u-lure'), 'cell-u-lure'),
    entry('AlarmMEing', hub('alarmmeing'), 'alarmmeing'),
    entry('Sullivan Connect Bot', hub('sullivan-connect'), 'sullivan-connect-bot'),
    entry('Onstell', hub('onstell'), 'onstell'),

    // Games & Pets
    entry('Scanimal', hub('scanimal'), 'scanimal'),
    entry('Pokédex', hub('pokedex'), 'pokedex'),
    entry('CYD Buddy', hub('cyd-buddy'), 'cyd-buddy'),

    // Music & Media
    entry('Foldman', hub('foldman'), 'foldman'),
    entry('Classipod', hub('classipod'), 'classipod'),
    entry('The Corner Chronicle', hub('the-corner-chronicle'), 'the-corner-chronicle'),

    // 3D & Sim
    entry('NeuroLab', hub('neurolab'), 'neurolab'),
]
