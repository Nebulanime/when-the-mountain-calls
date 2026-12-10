// Mulberry32 seeded RNG implementation (tiny public-domain-style PRNG algorithm,
// implemented here from its published description)

class Mulberry32 {
    constructor(seed) {
        // Convert seed to number if it's a string
        if (typeof seed === 'string') {
            let hash = 0;
            for (let i = 0; i < seed.length; i++) {
                const char = seed.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash; // Convert to 32-bit integer
            }
            seed = hash >>> 0; // Ensure unsigned
        }
        
        this.state = seed >>> 0;
        this.inc = 0x6c078965; // Fixed increment for mulberry32
    }
    
    // Generate next random number
    next() {
        let t = this.state + this.inc;
        t = Math.imul(t, 0xcc9e2d51);
        t = (t << 15) | (t >>> 17);
        t = Math.imul(t, 0x1b873593);
        t = (t << 13) | (t >>> 19);
        t = Math.imul(t, 0x85845dd1);
        t ^= t >>> 16;
        this.state = t >>> 0;
        return this.state / 0x100000000; // Return as float in [0, 1)
    }
    
    // Generate random integer in [min, max]
    nextInt(min, max) {
        return min + Math.floor(this.next() * (max - min + 1));
    }
    
    // Generate random float in [min, max)
    nextFloat(min, max) {
        return min + this.next() * (max - min);
    }
    
    // Choose random element from array
    choose(array) {
        return array[this.nextInt(0, array.length - 1)];
    }
    
    // Shuffle array in place (Fisher-Yates)
    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = this.nextInt(0, i);
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    
    // Get current state (for saving/restoring)
    getState() {
        return this.state;
    }
    
    // Set state
    setState(state) {
        this.state = state >>> 0;
    }
    
    // Create a new RNG with a derived seed
    branch(seedSuffix) {
        const newSeed = this.state ^ (seedSuffix >>> 0);
        return new Mulberry32(newSeed);
    }
}

// Global RNG instance (created by main.js)
let rng = null;

// Create or get RNG with seed
function createRNG(seed) {
    if (seed === undefined || seed === null || seed === '') {
        // Generate a random seed from Math.random
        seed = Math.floor(Math.random() * 0x100000000) >>> 0;
    }
    rng = new Mulberry32(seed);
    return rng;
}

// Get the global RNG
function getRNG() {
    if (!rng) {
        createRNG();
    }
    return rng;
}

// Seed the RNG
function seedRNG(seed) {
    rng = new Mulberry32(seed);
    return rng;
}
