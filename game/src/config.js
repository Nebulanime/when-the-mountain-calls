// Configuration constants for When the Mountain Calls

const CONFIG = {
    // Map dimensions
    MAP_WIDTH: 64,
    MAP_HEIGHT: 28,
    
    // Number of regions
    NUM_REGIONS: 9,
    
    // Player stats
    MAX_HP: 30,
    MAX_STAMINA: 20,
    START_STONES: 3,
    
    // Movement costs
    MOVE_COST: 1,
    FIGHT_COST: 3,
    SNEAK_COST: 2,
    LURE_COST: 1,
    RESTORE_STAMINA: 5,
    
    // Damage ranges
    PLAYER_DAMAGE: { min: 2, max: 5 },
    
    // Quest types
    QUEST_TYPES: [
        { id: 'relic', name: 'Recover the Sunken Relic', goal: 'Find and retrieve the ancient relic' },
        { id: 'curse', name: 'Break the Curse of the White Pass', goal: 'Destroy the curse stone' },
        { id: 'beast', name: 'Drive Out the Beast of the Ninth Shelf', goal: 'Defeat the beast' }
    ],
    
    // Region names
    REGION_NAMES: [
        'Pine Gate',
        'Goat Trail',
        'Whispering Ridge',
        'The Howling Shelf',
        'Frostfang Pass',
        'Riverbend',
        'Stonewatch',
        'White Pass',
        'Ninth Shelf'
    ],
    
    // Region connections (index -> [neighbors])
    REGION_CONNECTIONS: [
        [1, 2],      // Pine Gate -> Goat Trail, Whispering Ridge
        [0, 2, 3],   // Goat Trail -> Pine Gate, Whispering Ridge, Howling Shelf
        [0, 1, 4],   // Whispering Ridge -> Pine Gate, Goat Trail, Frostfang Pass
        [1, 4, 5],   // Howling Shelf -> Goat Trail, Frostfang Pass, Riverbend
        [2, 3, 5, 6], // Frostfang Pass -> Whispering Ridge, Howling Shelf, Riverbend, Stonewatch
        [3, 4, 7],   // Riverbend -> Howling Shelf, Frostfang Pass, White Pass
        [4, 7, 8],   // Stonewatch -> Frostfang Pass, White Pass, Ninth Shelf
        [5, 6, 8],   // White Pass -> Riverbend, Stonewatch, Ninth Shelf
        [6, 7]       // Ninth Shelf -> Stonewatch, White Pass
    ],
    
    // Region special properties
    REGION_PROPERTIES: [
        { dark: false, blizzard: false, hasClue: true },
        { dark: false, blizzard: false, hasClue: false },
        { dark: true, blizzard: false, hasClue: false },
        { dark: false, blizzard: true, hasClue: false },
        { dark: true, blizzard: false, hasClue: false },
        { dark: false, blizzard: false, hasClue: false },
        { dark: true, blizzard: false, hasClue: false },
        { dark: false, blizzard: true, hasClue: false },
        { dark: true, blizzard: false, hasClue: false }
    ],
    
    // Clue texts (true clue + red herrings)
    CLUES: {
        relic: {
            true: 'The relic sleeps where the river bends — Region 6',
            herrings: [
                'Beware the howling winds of the north',
                'The path is treacherous for the unprepared'
            ]
        },
        curse: {
            true: 'The curse stone lies in the White Pass — Region 8',
            herrings: [
                'Darkness hides many secrets',
                'Only the worthy may pass'
            ]
        },
        beast: {
            true: 'The beast lairs on the Ninth Shelf — Region 9',
            herrings: [
                'Silence is your greatest ally',
                'The mountain watches all'
            ]
        }
    },
    
    // Quest goal locations by quest type (0-indexed)
    QUEST_GOALS: {
        relic: 5,   // Riverbend (Region 6, 0-indexed as 5)
        curse: 7,   // White Pass (Region 8, 0-indexed as 7)
        beast: 8    // Ninth Shelf (Region 9, 0-indexed as 8)
    },
    
    // Tile types
    TILES: {
        WALL: '#',
        FLOOR: '.',
        TRAIL: ',',
        ROCK: '^',
        WATER: '~',
        CHASM: '=',
        EXIT: '>',
        PLAYER: '@',
        CLUE_STONE: '?',
        RELIC: '*',
        CURSE_STONE: '&',
        BEAST: 'B'
    },
    
    // Enemy types
    ENEMY_TYPES: [
        { id: 'bat', char: 'b', name: 'Cave Bat', hp: 5, damage: { min: 1, max: 2 }, 
          fightHit: 0.8, sneakSuccess: 0.7, lureSuccess: 0.9, 
          description: 'Small but numerous. Easy to sneak past in light, dangerous in dark.' },
        { id: 'troll', char: 'T', name: 'Rock Troll', hp: 15, damage: { min: 3, max: 6 }, 
          fightHit: 0.5, sneakSuccess: 0.3, lureSuccess: 0.95, 
          description: 'Slow but deadly. Hard to fight, but easily lured with stones.' },
        { id: 'wolf', char: 'w', name: 'Frost Wolf', hp: 10, damage: { min: 2, max: 4 }, 
          fightHit: 0.65, sneakSuccess: 0.5, lureSuccess: 0.6, 
          description: 'Hunts in packs. Will chase you if you retreat.' },
        { id: 'spirit', char: 's', name: 'Mountain Spirit', hp: 8, damage: { min: 1, max: 3 }, 
          fightHit: 0.4, sneakSuccess: 0.8, lureSuccess: 0.2, 
          description: 'Ethereal and hard to hit. Best avoided or snuck past.' }
    ],
    
    // Gear types
    GEAR_TYPES: [
        { id: 'rope', name: 'Rope', char: 'R', description: 'Cross chasms safely' },
        { id: 'torch', name: 'Torch', char: 'T', description: 'See in dark regions' },
        { id: 'cloak', name: 'Warm Cloak', char: 'C', description: 'Survive blizzards' },
        { id: 'picks', name: 'Climbing Picks', char: 'P', description: 'Scale cliff tiles' },
        { id: 'charm', name: 'Charm of Quiet', char: 'Q', description: 'Beasts do not wake unless attacked' }
    ],
    
    // Message log max entries
    MAX_LOG_ENTRIES: 6
};

// Parse URL parameters
function getUrlParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

// Check if we're in a shot mode
const shotMode = getUrlParam('shot');
const seedParam = getUrlParam('seed');
CONFIG.shotMode = shotMode;
CONFIG.seedParam = seedParam;
CONFIG.isShot = !!shotMode;
