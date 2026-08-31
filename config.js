module.exports = {
    'name': 'bwj_mip_grknopa_burger_01_en',
    // 'networks': ['Facebook', 'Google'],
    'networks': ['Facebook', 'Google'],
    'mirrors': {
        'Facebook': 'fb',
        'Google': 'gg'
    },
    'customPhaser': true,
    'compressAtlas': true,
    'compressTexture': true,
    'compressAudio': true,
    'ios': 'https://apps.apple.com/',
    'android': 'https://play.google.com/store/apps/details?id=com.JollifyGames.TeatimeMerge',

    // Dev mode previews scene-1 only; override to test other flows.
    'currentVersion': 's1',

    // ── 11 combinatorial build variants ─────────────────────────────────────
    // Each entry defines the ordered pool of scenes for that build.
    // Assets are identical across all variants; only the injected flow differs.
    // levelSelect: true  →  start with TransitionScene (level-selection screen).
    // A choice stage is represented by an array of scene ids.
    'versions': {
        // single-scene builds (3)
        'full': { flow: ['scene-1'], audio: [], fonts: [], sheets: [], textures: [] },

        // 't(s1)':        { flow: [['scene-1']],                      levelSelect: true, audio: [], fonts: [], sheets: [], textures: [] },
        'clicks10': { flow: ['scene-2'], audio: [], fonts: [], sheets: [], textures: [] },
        // 't(s2)':        { flow: [['scene-2']],                      levelSelect: true, audio: [], fonts: [], sheets: [], textures: [] },
        'clicks2': { flow: ['scene-3'], audio: [], fonts: [], sheets: [], textures: [] },
        // 't(s3)':        { flow: [['scene-3']],                      levelSelect: true, audio: [], fonts: [], sheets: [], textures: [] },

        // one forced level, then choose two remaining levels (6)

        // 's1-t(s2-s3)':  { flow: ['scene-1', ['scene-2', 'scene-3']],    audio: [], fonts: [], sheets: [], textures: [] },
        // 't(s1)-t(s2-s3)': { flow: [['scene-1'], ['scene-2', 'scene-3']], levelSelect: true, audio: [], fonts: [], sheets: [], textures: [] },
        // 's2-t(s1-s3)':  { flow: ['scene-2', ['scene-1', 'scene-3']],    audio: [], fonts: [], sheets: [], textures: [] },
        // 't(s2)-t(s1-s3)': { flow: [['scene-2'], ['scene-1', 'scene-3']], levelSelect: true, audio: [], fonts: [], sheets: [], textures: [] },
        // 's3-t(s1-s2)':  { flow: ['scene-3', ['scene-1', 'scene-2']],    audio: [], fonts: [], sheets: [], textures: [] },
        // 't(s3)-t(s1-s2)': { flow: [['scene-3'], ['scene-1', 'scene-2']], levelSelect: true, audio: [], fonts: [], sheets: [], textures: [] },
    }
};