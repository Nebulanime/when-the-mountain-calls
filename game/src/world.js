// World generation and region management
console.log("World.js loaded, CONFIG:", typeof CONFIG, CONFIG ? "defined" : "undefined");

class Region {
    constructor(index, seed, visitCount = 0) {
        this.index = index;
        this.name = CONFIG.REGION_NAMES[index];
        this.properties = CONFIG.REGION_PROPERTIES[index];
        this.visitCount = visitCount;
        
        // Create a seeded RNG for this region
        // Combine the base seed with region index and visit count
        const regionSeed = `${seed}-${index}-${visitCount}`;
        this.rng = new Mulberry32(regionSeed);
        
        // Generate the map
        this.width = CONFIG.MAP_WIDTH;
        this.height = CONFIG.MAP_HEIGHT;
        this.grid = this.generateMap();

        // State containers MUST be initialized before placeExits(),
        // which records exits via this.exits.push(...)
        this.entities = [];
        this.items = [];
        this.playerStart = null;
        this.exits = [];

        // Place exits
        this.placeExits();
        
        // Place player start
        this.placePlayerStart();
        
        // Place enemies
        this.placeEnemies();
        
        // Place gear
        this.placeGear();
        
        // Place clue stone if this is the starting region
        if (index === 0 && visitCount === 0) {
            this.placeClueStone();
        }
        
        // Track changes for return journey
        this.changes = [];
    }
    
    generateMap() {
        const grid = [];
        const rng = this.rng;
        
        // Fill with floor initially (mostly open)
        for (let y = 0; y < this.height; y++) {
            grid[y] = [];
            for (let x = 0; x < this.width; x++) {
                grid[y][x] = CONFIG.TILES.FLOOR;
            }
        }
        
        // Create border walls around the edges
        for (let x = 0; x < this.width; x++) {
            grid[0][x] = CONFIG.TILES.WALL;
            grid[this.height - 1][x] = CONFIG.TILES.WALL;
        }
        for (let y = 0; y < this.height; y++) {
            grid[y][0] = CONFIG.TILES.WALL;
            grid[y][this.width - 1] = CONFIG.TILES.WALL;
        }
        
        // Create some internal wall sections to break up the space
        // Add vertical wall sections
        const numVerticalWalls = rng.nextInt(2, 4);
        for (let i = 0; i < numVerticalWalls; i++) {
            const wallX = rng.nextInt(5, this.width - 6);
            const wallStartY = rng.nextInt(2, this.height - 8);
            const wallHeight = rng.nextInt(3, 8);
            const gapY = rng.nextInt(wallStartY + 1, wallStartY + wallHeight - 1);
            
            for (let y = wallStartY; y < wallStartY + wallHeight; y++) {
                if (y !== gapY && grid[y][wallX] === CONFIG.TILES.FLOOR) {
                    grid[y][wallX] = CONFIG.TILES.WALL;
                }
            }
        }
        
        // Add horizontal wall sections
        const numHorizontalWalls = rng.nextInt(2, 4);
        for (let i = 0; i < numHorizontalWalls; i++) {
            const wallY = rng.nextInt(5, this.height - 6);
            const wallStartX = rng.nextInt(2, this.width - 8);
            const wallWidth = rng.nextInt(3, 8);
            const gapX = rng.nextInt(wallStartX + 1, wallStartX + wallWidth - 1);
            
            for (let x = wallStartX; x < wallStartX + wallWidth; x++) {
                if (x !== gapX && grid[wallY][x] === CONFIG.TILES.FLOOR) {
                    grid[wallY][x] = CONFIG.TILES.WALL;
                }
            }
        }
        
        // Create room-like structures (open areas with wall borders)
        const numRooms = rng.nextInt(2, 5);
        for (let i = 0; i < numRooms; i++) {
            const roomWidth = rng.nextInt(8, 18);
            const roomHeight = rng.nextInt(6, 12);
            const roomX = rng.nextInt(2, this.width - roomWidth - 2);
            const roomY = rng.nextInt(2, this.height - roomHeight - 2);
            
            // Draw room walls
            for (let x = roomX; x < roomX + roomWidth; x++) {
                if (grid[roomY][x] === CONFIG.TILES.FLOOR) grid[roomY][x] = CONFIG.TILES.WALL;
                if (grid[roomY + roomHeight - 1][x] === CONFIG.TILES.FLOOR) grid[roomY + roomHeight - 1][x] = CONFIG.TILES.WALL;
            }
            for (let y = roomY; y < roomY + roomHeight; y++) {
                if (grid[y][roomX] === CONFIG.TILES.FLOOR) grid[y][roomX] = CONFIG.TILES.WALL;
                if (grid[y][roomX + roomWidth - 1] === CONFIG.TILES.FLOOR) grid[y][roomX + roomWidth - 1] = CONFIG.TILES.WALL;
            }
            
            // Ensure at least one entrance to the room
            // Try to find an existing floor tile on the border and make it an entrance
            const entranceSide = rng.nextInt(0, 4);
            if (entranceSide === 0 && roomX + roomWidth / 2 < this.width - 1) {
                grid[roomY][Math.floor(roomX + roomWidth / 2)] = CONFIG.TILES.FLOOR;
            } else if (entranceSide === 1 && roomX + roomWidth / 2 < this.width - 1) {
                grid[roomY + roomHeight - 1][Math.floor(roomX + roomWidth / 2)] = CONFIG.TILES.FLOOR;
            } else if (entranceSide === 2 && roomY + roomHeight / 2 < this.height - 1) {
                grid[Math.floor(roomY + roomHeight / 2)][roomX] = CONFIG.TILES.FLOOR;
            } else if (entranceSide === 3 && roomY + roomHeight / 2 < this.height - 1) {
                grid[Math.floor(roomY + roomHeight / 2)][roomX + roomWidth - 1] = CONFIG.TILES.FLOOR;
            }
        }
        
        // Add trails connecting open areas
        for (let i = 0; i < 8; i++) {
            const trailX = rng.nextInt(2, this.width - 3);
            const trailY = rng.nextInt(2, this.height - 3);
            const trailLen = rng.nextInt(8, 20);
            const isHorizontal = rng.next() < 0.5;
            
            for (let j = 0; j < trailLen; j++) {
                const tx = isHorizontal ? Math.min(Math.max(2, trailX + j - Math.floor(trailLen / 2)), this.width - 3) : trailX;
                const ty = isHorizontal ? trailY : Math.min(Math.max(2, trailY + j - Math.floor(trailLen / 2)), this.height - 3);
                if (grid[ty][tx] === CONFIG.TILES.WALL) {
                    grid[ty][tx] = CONFIG.TILES.TRAIL;
                }
            }
        }
        
        // Add scattered rocks as features
        for (let i = 0; i < 20; i++) {
            const rx = rng.nextInt(1, this.width - 2);
            const ry = rng.nextInt(1, this.height - 2);
            if (grid[ry][rx] === CONFIG.TILES.FLOOR || grid[ry][rx] === CONFIG.TILES.TRAIL) {
                grid[ry][rx] = CONFIG.TILES.ROCK;
            }
        }
        
        // Add water in some regions
        if (this.index === 5 || rng.next() < 0.3) { // Riverbend always has water
            for (let i = 0; i < 10; i++) {
                const wx = rng.nextInt(1, this.width - 2);
                const wy = rng.nextInt(1, this.height - 2);
                if (grid[wy][wx] === CONFIG.TILES.FLOOR || grid[wy][wx] === CONFIG.TILES.TRAIL) {
                    grid[wy][wx] = CONFIG.TILES.WATER;
                }
            }
        }
        
        // Add chasms in some regions
        if (this.index === 3 || this.index === 6 || rng.next() < 0.2) {
            for (let i = 0; i < 6; i++) {
                const cx = rng.nextInt(1, this.width - 2);
                const cy = rng.nextInt(1, this.height - 2);
                if (grid[cy][cx] === CONFIG.TILES.FLOOR || grid[cy][cx] === CONFIG.TILES.TRAIL) {
                    grid[cy][cx] = CONFIG.TILES.CHASM;
                }
            }
        }
        
        return grid;
    }
    
    placeExits() {
        const connections = CONFIG.REGION_CONNECTIONS[this.index];
        const rng = this.rng;
        
        // Place exit to next region (if exists)
        if (this.index < CONFIG.NUM_REGIONS - 1) {
            const exitY = this.height - 2;
            // Find a floor position for the exit
            for (let attempts = 0; attempts < 10; attempts++) {
                const exitX = rng.nextInt(1, this.width - 2);
                if (this.grid[exitY][exitX] === CONFIG.TILES.FLOOR || this.grid[exitY][exitX] === CONFIG.TILES.TRAIL) {
                    this.grid[exitY][exitX] = CONFIG.TILES.EXIT;
                    this.exits.push({ x: exitX, y: exitY, to: this.index + 1 });
                    break;
                }
            }
        }
        
        // Place exit to previous region (if exists)
        if (this.index > 0) {
            const exitY = 1;
            // Find a floor position for the exit
            for (let attempts = 0; attempts < 10; attempts++) {
                const exitX = rng.nextInt(1, this.width - 2);
                if (this.grid[exitY][exitX] === CONFIG.TILES.FLOOR || this.grid[exitY][exitX] === CONFIG.TILES.TRAIL) {
                    this.grid[exitY][exitX] = CONFIG.TILES.EXIT;
                    this.exits.push({ x: exitX, y: exitY, to: this.index - 1 });
                    break;
                }
            }
        }
        
        // Place shortcut exits
        for (const conn of connections) {
            if (conn !== this.index - 1 && conn !== this.index + 1) {
                // Place on a side wall
                const side = rng.nextInt(0, 2); // 0 = top/bottom, 1 = left/right
                let exitX, exitY;
                
                if (side === 0) {
                    exitY = rng.nextInt(1, this.height - 2);
                    exitX = rng.next() < 0.5 ? 1 : this.width - 2;
                } else {
                    exitX = rng.nextInt(1, this.width - 2);
                    exitY = rng.next() < 0.5 ? 1 : this.height - 2;
                }
                
                // Find a floor position
                for (let attempts = 0; attempts < 20; attempts++) {
                    if (side === 0) {
                        exitY = rng.nextInt(1, this.height - 2);
                    } else {
                        exitX = rng.nextInt(1, this.width - 2);
                    }
                    if (this.grid[exitY][exitX] === CONFIG.TILES.FLOOR || this.grid[exitY][exitX] === CONFIG.TILES.TRAIL) {
                        this.grid[exitY][exitX] = CONFIG.TILES.EXIT;
                        this.exits.push({ x: exitX, y: exitY, to: conn });
                        break;
                    }
                }
            }
        }
    }
    
    placePlayerStart() {
        const rng = this.rng;
        
        // Place player in a central open area
        for (let attempts = 0; attempts < 100; attempts++) {
            const x = rng.nextInt(5, this.width - 6);
            const y = rng.nextInt(5, this.height - 6);
            
            if (this.grid[y][x] === CONFIG.TILES.FLOOR || this.grid[y][x] === CONFIG.TILES.TRAIL) {
                // Check that there's some open space around
                let openCount = 0;
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        const nx = x + dx;
                        const ny = y + dy;
                        if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                            if (this.grid[ny][nx] !== CONFIG.TILES.WALL && this.grid[ny][nx] !== CONFIG.TILES.ROCK) {
                                openCount++;
                            }
                        }
                    }
                }
                
                if (openCount >= 5) {
                    this.playerStart = { x, y };
                    return;
                }
            }
        }
        
        // Fallback: place on any floor/trail
        for (let y = 1; y < this.height - 1; y++) {
            for (let x = 1; x < this.width - 1; x++) {
                if (this.grid[y][x] === CONFIG.TILES.FLOOR || this.grid[y][x] === CONFIG.TILES.TRAIL) {
                    this.playerStart = { x, y };
                    return;
                }
            }
        }
        
        // Last resort
        this.playerStart = { x: Math.floor(this.width / 2), y: Math.floor(this.height / 2) };
    }
    
    placeEnemies() {
        const rng = this.rng;
        const numEnemies = rng.nextInt(3, 8);
        
        for (let i = 0; i < numEnemies; i++) {
            for (let attempts = 0; attempts < 50; attempts++) {
                const x = rng.nextInt(1, this.width - 2);
                const y = rng.nextInt(1, this.height - 2);
                
                // Don't place on walls, rocks, water, chasms, or exits
                const tile = this.grid[y][x];
                if (tile === CONFIG.TILES.FLOOR || tile === CONFIG.TILES.TRAIL) {
                    // Don't place too close to player start
                    if (this.playerStart) {
                        const dx = x - this.playerStart.x;
                        const dy = y - this.playerStart.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < 5) continue;
                    }
                    
                    // Don't place on top of other entities or items
                    const existingEntity = this.entities.find(e => e.x === x && e.y === y);
                    const existingItem = this.items.find(i => i.x === x && i.y === y);
                    if (existingEntity || existingItem) continue;
                    
                    const enemyType = rng.choose(CONFIG.ENEMY_TYPES);
                    this.entities.push({
                        type: 'enemy',
                        x: x,
                        y: y,
                        char: enemyType.char,
                        name: enemyType.name,
                        description: enemyType.description,
                        hp: enemyType.hp,
                        maxHp: enemyType.hp,
                        damage: enemyType.damage,
                        fightHit: enemyType.fightHit,
                        sneakSuccess: enemyType.sneakSuccess,
                        lureSuccess: enemyType.lureSuccess,
                        enemyId: enemyType.id
                    });
                    break;
                }
            }
        }
    }
    
    placeGear() {
        const rng = this.rng;
        const numGear = rng.nextInt(2, 5);
        
        for (let i = 0; i < numGear; i++) {
            for (let attempts = 0; attempts < 50; attempts++) {
                const x = rng.nextInt(1, this.width - 2);
                const y = rng.nextInt(1, this.height - 2);
                
                const tile = this.grid[y][x];
                if (tile === CONFIG.TILES.FLOOR || tile === CONFIG.TILES.TRAIL) {
                    // Don't place on player start
                    if (this.playerStart && x === this.playerStart.x && y === this.playerStart.y) continue;
                    
                    // Don't place on top of other entities or items
                    const existingEntity = this.entities.find(e => e.x === x && e.y === y);
                    const existingItem = this.items.find(i => i.x === x && i.y === y);
                    if (existingEntity || existingItem) continue;
                    
                    const gearType = rng.choose(CONFIG.GEAR_TYPES);
                    this.items.push({
                        type: 'gear',
                        x: x,
                        y: y,
                        char: gearType.char,
                        name: gearType.name,
                        description: gearType.description,
                        gearType: gearType.id
                    });
                    break;
                }
            }
        }
    }
    
    placeClueStone() {
        const rng = this.rng;
        
        for (let attempts = 0; attempts < 50; attempts++) {
            const x = rng.nextInt(3, this.width - 4);
            const y = rng.nextInt(3, this.height - 4);
            
            const tile = this.grid[y][x];
            if (tile === CONFIG.TILES.FLOOR || tile === CONFIG.TILES.TRAIL) {
                // Don't place on player start
                if (this.playerStart && x === this.playerStart.x && y === this.playerStart.y) continue;
                
                // Don't place on top of other entities or items
                const existingEntity = this.entities.find(e => e.x === x && e.y === y);
                const existingItem = this.items.find(i => i.x === x && i.y === y);
                if (existingEntity || existingItem) continue;
                
                this.items.push({
                    type: 'clue',
                    x: x,
                    y: y,
                    char: CONFIG.TILES.CLUE_STONE,
                    name: 'Clue Stone',
                    description: 'A stone with ancient writing'
                });
                return;
            }
        }
    }
    
    getTile(x, y) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            return this.grid[y][x];
        }
        return CONFIG.TILES.WALL;
    }
    
    setTile(x, y, tile) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.grid[y][x] = tile;
        }
    }
    
    // For return journey: regenerate with increased visit count
    regenerate(seed, visitCount) {
        this.visitCount = visitCount;
        // Re-seed from (seed, region, visitCount) so the changed pass is a
        // pure function of the run: same seed + same returns => same change.
        this.rng = new Mulberry32(`${seed}-${this.index}-${visitCount}`);
        const oldGrid = [...this.grid.map(row => [...row])];

        // Recreate with new visit count
        this.grid = this.generateMap();
        // Reset exits before re-placing: placeExits() pushes onto this.exits.
        this.exits = [];
        this.placeExits();
        this.entities = [];
        this.items = [];
        this.placePlayerStart();
        this.placeEnemies();
        this.placeGear();
        
        // Record what changed
        let changes = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (oldGrid[y][x] !== this.grid[y][x]) {
                    changes.push({ x, y, from: oldGrid[y][x], to: this.grid[y][x] });
                }
            }
        }
        this.changes = changes;
        
        return changes;
    }
}

class World {
    constructor(seed) {
        this.seed = seed;
        this.regions = [];
        this.visitCounts = new Array(CONFIG.NUM_REGIONS).fill(0);
        this.currentRegionIndex = 0;
        this.questType = null;
        this.questGoalRegion = null;
        this.clueFound = false;
        this.clueText = '';
        
        // Create RNG for world-level decisions
        this.rng = new Mulberry32(seed);
        
        // Determine quest type
        this.questType = this.rng.choose(CONFIG.QUEST_TYPES);
        this.questGoalRegion = CONFIG.QUEST_GOALS[this.questType.id];
        
        // Get clue text
        const clues = CONFIG.CLUES[this.questType.id];
        this.clueText = clues.true;
        this.redHerrings = clues.herrings;
    }
    
    getCurrentRegion() {
        if (!this.regions[this.currentRegionIndex] || 
            this.regions[this.currentRegionIndex].visitCount < this.visitCounts[this.currentRegionIndex]) {
            this.regions[this.currentRegionIndex] = new Region(
                this.currentRegionIndex, 
                this.seed, 
                this.visitCounts[this.currentRegionIndex]
            );
        }
        return this.regions[this.currentRegionIndex];
    }
    
    moveToRegion(newIndex) {
        // Check if we're moving back to a visited region. visitCounts only
        // grows inside moveToRegion, so the starting region (created by
        // getCurrentRegion at init) is visited but has count 0: an existing
        // region object counts as visited too.
        const wasVisited = this.visitCounts[newIndex] > 0 || !!this.regions[newIndex];
        
        // Increment visit count for the new region
        this.visitCounts[newIndex]++;
        
        // If moving back to a visited region, regenerate it
        if (wasVisited) {
            // Get the region and regenerate
            if (!this.regions[newIndex]) {
                this.regions[newIndex] = new Region(newIndex, this.seed, this.visitCounts[newIndex] - 1);
            }
            const changes = this.regions[newIndex].regenerate(this.seed, this.visitCounts[newIndex]);
            this.currentRegionIndex = newIndex;
            return { changed: true, changes };
        }
        
        this.currentRegionIndex = newIndex;
        return { changed: false };
    }
    
    getRegionName() {
        return CONFIG.REGION_NAMES[this.currentRegionIndex];
    }
    
    getRegionNumber() {
        return this.currentRegionIndex + 1;
    }
    
    getQuest() {
        return this.questType.name;
    }
    
    getClue() {
        return this.clueText;
    }
    
    getRedHerrings() {
        return this.redHerrings;
    }
    
    isGoalRegion() {
        return this.currentRegionIndex === this.questGoalRegion;
    }
    
    // Place the actual quest goal in the goal region
    placeQuestGoal(region) {
        if (this.currentRegionIndex !== this.questGoalRegion) return;
        
        const rng = new Mulberry32(`${this.seed}-goal`);
        const goalType = this.questType.id;
        let goalChar, goalName;
        
        switch (goalType) {
            case 'relic':
                goalChar = CONFIG.TILES.RELIC;
                goalName = 'Sunken Relic';
                break;
            case 'curse':
                goalChar = CONFIG.TILES.CURSE_STONE;
                goalName = 'Curse Stone';
                break;
            case 'beast':
                goalChar = CONFIG.TILES.BEAST;
                goalName = 'Beast';
                break;
        }
        
        // Find a good spot for the goal
        for (let i = 0; i < 100; i++) {
            const x = rng.nextInt(5, region.width - 5);
            const y = rng.nextInt(5, region.height - 5);
            const tile = region.getTile(x, y);
            if (tile === CONFIG.TILES.FLOOR || tile === CONFIG.TILES.TRAIL) {
                region.items.push({
                    type: 'goal',
                    goalType: goalType,
                    char: goalChar,
                    name: goalName,
                    x, y
                });
                region.setTile(x, y, goalChar);
                break;
            }
        }
    }
}
