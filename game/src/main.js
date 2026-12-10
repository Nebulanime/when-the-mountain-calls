// Main game logic and game loop

// Global state
let gameState = {
    world: null,
    player: null,
    gearSystem: null,
    encounterSystem: null,
    renderer: null,
    inputHandler: null,
    running: false,
    clueFound: false,
    regionsVisited: new Set(),
    maxRegionsReached: 0
};

// Player class
class Player {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.hp = CONFIG.MAX_HP;
        this.maxHp = CONFIG.MAX_HP;
        this.stamina = CONFIG.MAX_STAMINA;
        this.maxStamina = CONFIG.MAX_STAMINA;
        this.stones = CONFIG.START_STONES;
        this.turns = 0;
        this.kills = 0;
    }
    
    reset() {
        this.hp = CONFIG.MAX_HP;
        this.stamina = CONFIG.MAX_STAMINA;
        this.stones = CONFIG.START_STONES;
        this.turns = 0;
        this.kills = 0;
    }
}

// Initialize the game
function initGame(seed) {
    // Create RNG
    seedRNG(seed);
    
    // Create world
    gameState.world = new World(seed);
    
    // Create player
    gameState.player = new Player();
    
    // Create systems
    gameState.gearSystem = new GearSystem();
    gameState.encounterSystem = new EncounterSystem();
    
    // Initialize renderer if not already done
    if (!gameState.renderer) {
        gameState.renderer = new Renderer();
    }
    
    // Initialize input handler if not already done
    if (!gameState.inputHandler) {
        gameState.inputHandler = getInputHandler();
    }
    
    // Get starting region
    const region = gameState.world.getCurrentRegion();
    
    // Place player at start
    gameState.player.x = region.playerStart.x;
    gameState.player.y = region.playerStart.y;
    
    // Place quest goal in goal region
    gameState.world.placeQuestGoal(region);
    
    // Reset state
    gameState.clueFound = false;
    gameState.regionsVisited = new Set([0]);
    gameState.maxRegionsReached = 1;
    
    // Initial render
    gameState.renderer.clear();
    gameState.renderer.renderMap(region, gameState.player, gameState.gearSystem, gameState.world);
    gameState.renderer.updateHUD(gameState.player, gameState.world, gameState.gearSystem, gameState);
    
    // Add initial message
    gameState.renderer.addMessage(`Seed: ${seed}`, 'info');
    gameState.renderer.addMessage(`QUEST: ${gameState.world.getQuest()}`, 'info');
    gameState.renderer.addMessage('Find the clue stone to learn where to go!', 'info');
    
    // Mark as running
    gameState.running = true;
    
    // Check if we need to show title screen
    if (!CONFIG.isShot) {
        gameState.renderer.showTitleScreen(seed, gameState.world.getQuest());
    }
}

// Start the game (from title screen)
function startGame() {
    const seedParam = CONFIG.seedParam;
    const seed = seedParam || Math.floor(Math.random() * 0x100000000).toString();
    
    // Hide all screens
    if (gameState.renderer) {
        gameState.renderer.hideTitleScreen();
        gameState.renderer.hideDeathScreen();
        gameState.renderer.hideVictoryScreen();
    }
    
    // Show container
    const container = document.getElementById('container');
    if (container) {
        container.style.display = 'flex';
    }
    
    // Initialize game
    initGame(seed);
    
    // If in shot mode, don't show title screen
    if (CONFIG.isShot) {
        // For shot modes, we need to set up the scene
        handleShotMode();
    }
}

// Handle shot mode
function handleShotMode() {
    const shot = CONFIG.shotMode;
    const seed = CONFIG.seedParam || '1';
    
    switch (shot) {
        case 'start':
            // Show title screen
            if (gameState.renderer) {
                gameState.renderer.showTitleScreen(seed, gameState.world.getQuest());
            }
            const container = document.getElementById('container');
            if (container) {
                container.style.display = 'none';
            }
            setTimeout(() => {
                window.__shotReady = true;
            }, 100);
            break;
            
        case 'play':
            // Set up a play scene with encounter menu
            setupPlayShot();
            break;
            
        case 'return':
            // Set up return journey scene
            setupReturnShot();
            break;
            
        case 'end':
            // Set up death scene
            setupEndShot();
            break;
    }
}

// Set up play shot with encounter

// Set up play shot with encounter
function setupPlayShot() {
    const seed = CONFIG.seedParam || '1';
    initGame(seed);
    
    const region = gameState.world.getCurrentRegion();
    const renderer = gameState.renderer;
    const player = gameState.player;
    const world = gameState.world;
    const gearSystem = gameState.gearSystem;
    
    // First, find and pick up the clue stone
    for (let i = 0; i < region.items.length; i++) {
        const item = region.items[i];
        if (item.type === 'clue') {
            // Move player to clue stone
            player.x = item.x;
            player.y = item.y;
            
            // Pick it up
            gameState.clueFound = true;
            renderer.addMessage(`You read: "${world.getClue()}"`, 'success');
            region.items.splice(i, 1);
            region.setTile(item.x, item.y, CONFIG.TILES.FLOOR);
            break;
        }
    }
    
    // Find and pick up first gear item
    for (let i = 0; i < region.items.length; i++) {
        const item = region.items[i];
        if (item.type === 'gear') {
            // Move player to gear
            player.x = item.x;
            player.y = item.y;
            
            // Pick it up
            gearSystem.addGear(item.gearType);
            renderer.addMessage(`You picked up: ${item.name}`, 'success');
            region.items.splice(i, 1);
            region.setTile(item.x, item.y, CONFIG.TILES.FLOOR);
            break;
        }
    }
    
    // Find first enemy
    let targetEnemy = null;
    for (const entity of region.entities) {
        if (entity.type === 'enemy') {
            targetEnemy = entity;
            break;
        }
    }
    
    if (targetEnemy) {
        // Position player adjacent to enemy
        player.x = targetEnemy.x - 1;
        player.y = targetEnemy.y;
        
        // Open encounter menu
        const adjacentEnemies = gameState.encounterSystem.checkAdjacentEnemies(
            player.x, player.y, region, gearSystem
        );
        
        if (adjacentEnemies.length > 0) {
            const encounter = gameState.encounterSystem.openEncounterMenu(
                adjacentEnemies[0], player, gearSystem, region, world
            );
            renderer.showEncounterMenu(
                encounter.title,
                adjacentEnemies[0].description,
                encounter.options
            );
        }
    }
    
    // Render
    renderer.renderMap(region, player, gearSystem, world);
    renderer.updateHUD(player, world, gearSystem, gameState);
    
    setTimeout(() => {
        window.__shotReady = true;
    }, 100);
}

// Set up return shot
function setupReturnShot() {
    const seed = CONFIG.seedParam || '1';
    initGame(seed);
    
    const renderer = gameState.renderer;
    const player = gameState.player;
    const world = gameState.world;
    const gearSystem = gameState.gearSystem;
    
    // Move to region 1
    world.moveToRegion(1);
    
    // Move back to region 0 (this triggers regeneration)
    const result = world.moveToRegion(0);
    
    // Get the new region 0
    const newRegion0 = world.getCurrentRegion();
    
    // Position player at start
    player.x = newRegion0.playerStart.x;
    player.y = newRegion0.playerStart.y;
    
    if (result.changed) {
        // Show banner - make it visible
        renderer.showBanner('THE PASS HAS CHANGED BEHIND YOU', 5000);
        
        // Log the change
        renderer.addMessage('THE PASS HAS CHANGED BEHIND YOU', 'success');
        
        // Find what changed and log it
        if (result.changes && result.changes.length > 0) {
            const change = result.changes[0];
            renderer.addMessage(`Rockfall at (${change.x},${change.y}): ${change.from} -> ${change.to}`, 'info');
        }
    }
    
    // Render the changed region
    renderer.renderMap(newRegion0, player, gearSystem, world);
    renderer.updateHUD(player, world, gearSystem, gameState);
    
    setTimeout(() => {
        window.__shotReady = true;
    }, 100);
}

// Set up end shot (death)
function setupEndShot() {
    const seed = CONFIG.seedParam || '1';
    initGame(seed);
    
    // Kill the player
    gameState.player.hp = 0;
    
    // Hide container
    const container = document.getElementById('container');
    if (container) {
        container.style.display = 'none';
    }
    
    // Show death screen
    const regions = gameState.maxRegionsReached;
    gameState.renderer.showDeathScreen(
        'Killed by a Cave Bat',
        gameState.world.getQuest(),
        regions,
        gameState.player.turns,
        gameState.player.kills,
        seed
    );
    
    setTimeout(() => {
        window.__shotReady = true;
    }, 100);
}


// Main game loop
function gameLoop() {
    if (!gameState.running) return;
    
    const input = gameState.inputHandler;
    const region = gameState.world.getCurrentRegion();
    const player = gameState.player;
    const gearSystem = gameState.gearSystem;
    const encounterSystem = gameState.encounterSystem;
    const renderer = gameState.renderer;
    
    if (!input || !region || !player || !gearSystem || !encounterSystem || !renderer) {
        return;
    }
    
    // Check for help
    if (input.isKeyPressed('?')) {
        renderer.showHelp();
    }
    
    // Check for restart — not while the encounter menu is open, where 'r'
    // means Retreat. The menu check comes first so the keypress is not
    // consumed here and stays queued for the encounter branch below.
    if (!encounterSystem.isMenuOpen() && input.isKeyPressed('r')) {
        startGame();
        return;
    }
    
    // If encounter menu is open, handle encounter actions
    if (encounterSystem.isMenuOpen()) {
        const actions = input.checkActionKeys();
        const encounter = encounterSystem.getCurrentEncounter();
        
        if (actions.fight) {
            const result = encounterSystem.resolveFight(
                encounter.enemy, player, gearSystem
            );
            handleEncounterResult(result, encounter, 'Fight');
        } else if (actions.sneak) {
            const result = encounterSystem.resolveSneak(
                encounter.enemy, player, gearSystem, region
            );
            handleEncounterResult(result, encounter, 'Sneak');
        } else if (actions.lure) {
            const result = encounterSystem.resolveLure(
                encounter.enemy, player, gearSystem, region
            );
            handleEncounterResult(result, encounter, 'Lure');
        } else if (actions.retreat) {
            const result = encounterSystem.resolveRetreat(
                encounter.enemy, player, gearSystem, region
            );
            handleEncounterResult(result, encounter, 'Retreat');
        }
        
        return;
    }
    
    // Check for movement
    const dir = input.getMovementDirection();
    if (dir) {
        movePlayer(dir.dx, dir.dy);
        return;
    }
    
    // Check for other actions
    const actions = input.checkActionKeys();
    
    if (actions.get) {
        pickupItem();
    }
    
    if (actions.use) {
        useGear();
    }
    
    if (actions.wait) {
        waitTurn();
    }
    
    // Check for adjacent enemies (auto-open encounter menu)
    if (!encounterSystem.isMenuOpen()) {
        const adjacentEnemies = encounterSystem.checkAdjacentEnemies(
            player.x, player.y, region, gearSystem
        );
        
        if (adjacentEnemies.length > 0) {
            // Open encounter menu for first enemy
            const encounter = encounterSystem.openEncounterMenu(
                adjacentEnemies[0], player, gearSystem, region, gameState.world
            );
            renderer.showEncounterMenu(
                encounter.title,
                adjacentEnemies[0].description,
                encounter.options
            );
        }
    }
}

function handleEncounterResult(result, encounter, action) {
    const renderer = gameState.renderer;
    const encounterSystem = gameState.encounterSystem;
    const region = gameState.world.getCurrentRegion();
    const player = gameState.player;
    
    if (!renderer || !encounterSystem || !region || !player) return;
    
    // Close menu
    encounterSystem.closeMenu();
    renderer.hideEncounterMenu();

    // Disengage: this enemy must not re-open the menu on the next tick
    // (it is still adjacent) — the player walks away or re-engages by moving.
    encounterSystem.disengage(encounter.enemy);
    
    // Add message
    renderer.addMessage(`${action}: ${result.message}`, result.success ? 'success' : 'error');
    
    // Handle enemy defeat
    if (result.enemyDefeated) {
        // Remove enemy from region
        const index = region.entities.findIndex(e => e === encounter.enemy);
        if (index !== -1) {
            region.entities.splice(index, 1);
            region.grid[encounter.enemy.y][encounter.enemy.x] = CONFIG.TILES.FLOOR;
        }
        player.kills++;
    }
    
    // Handle player damage
    if (result.playerDamage) {
        player.hp -= result.playerDamage;
        renderer.addMessage(`You take ${result.playerDamage} damage!`, 'error');
        
        // Check for death
        if (player.hp <= 0) {
            player.hp = 0;
            endGame('death');
            return;
        }
    }
    
    // End turn
    endTurn();

    // Re-render: a resolution can move the player (retreat) or remove an
    // enemy (kill), and the map must show the new positions at once.
    renderer.renderMap(region, player, gameState.gearSystem, gameState.world);
    renderer.updateHUD(player, gameState.world, gameState.gearSystem, gameState);
}

function movePlayer(dx, dy) {
    const player = gameState.player;
    const region = gameState.world.getCurrentRegion();
    const gearSystem = gameState.gearSystem;
    const renderer = gameState.renderer;
    
    if (!player || !region || !gearSystem || !renderer) return;
    
    const newX = player.x + dx;
    const newY = player.y + dy;
    
    // Check if new position is valid
    const tile = region.getTile(newX, newY);
    
    // Check if we can pass through this tile
    if (!gearSystem.canPass(newX, newY, region, gameState.world)) {
        renderer.addMessage(`You cannot pass through ${tile}!`, 'error');
        return;
    }
    
    // Check for exit
    if (tile === CONFIG.TILES.EXIT) {
        // Find which exit this is
        const exit = region.exits.find(e => e.x === newX && e.y === newY);
        if (exit) {
            // Move to new region
            const result = gameState.world.moveToRegion(exit.to);
            
            // Update regions visited
            gameState.regionsVisited.add(exit.to);
            gameState.maxRegionsReached = Math.max(gameState.maxRegionsReached, exit.to + 1);
            
            // If pass changed, show banner
            if (result.changed) {
                renderer.showBanner('THE PASS HAS CHANGED BEHIND YOU', 3000);
                renderer.addMessage('THE PASS HAS CHANGED BEHIND YOU', 'success');
                
                // Log specific changes
                if (result.changes && result.changes.length > 0) {
                    const change = result.changes[0];
                    renderer.addMessage(`Rockfall at (${change.x},${change.y})`, 'info');
                }
            }
            
            // Get new region
            const newRegion = gameState.world.getCurrentRegion();
            
            // Place player at start of new region
            player.x = newRegion.playerStart.x;
            player.y = newRegion.playerStart.y;

            // The player moved: disengaged enemies may re-engage.
            gameState.encounterSystem.clearDisengage();
            
            // Place quest goal if this is the goal region
            gameState.world.placeQuestGoal(newRegion);
            
            renderer.addMessage(`Entering ${newRegion.name}...`, 'info');
            
            // Cost stamina for moving
            player.stamina -= CONFIG.MOVE_COST;
            player.turns++;
            
            // Render new region
            renderer.renderMap(newRegion, player, gearSystem, gameState.world);
            renderer.updateHUD(player, gameState.world, gearSystem, gameState);
            
            // Check for environmental damage
            checkEnvironment();
            
            return;
        }
    }
    
    // Check for item pickup
    const item = region.items.find(i => i.x === newX && i.y === newY);
    if (item) {
        if (item.type === 'clue') {
            gameState.clueFound = true;
            renderer.addMessage(`You read: "${gameState.world.getClue()}"`, 'success');
        } else if (item.type === 'gear') {
            if (gearSystem.addGear(item.gearType)) {
                renderer.addMessage(`You picked up: ${item.name}`, 'success');
            } else {
                renderer.addMessage(`You already have ${item.name}`, 'info');
            }
        } else if (item.type === 'goal') {
            // Quest complete!
            renderer.addMessage(`You found the ${item.name}! Quest complete!`, 'success');
            endGame('victory');
            return;
        }
        
        // Remove item from region
        const itemIndex = region.items.findIndex(i => i === item);
        if (itemIndex !== -1) {
            region.items.splice(itemIndex, 1);
            region.setTile(newX, newY, CONFIG.TILES.FLOOR);
        }
    }
    
    // Move player
    player.x = newX;
    player.y = newY;

    // The player moved: disengaged enemies may re-engage.
    gameState.encounterSystem.clearDisengage();
    
    // Cost stamina
    player.stamina -= CONFIG.MOVE_COST;
    player.turns++;
    
    // Render
    renderer.renderMap(region, player, gearSystem, gameState.world);
    renderer.updateHUD(player, gameState.world, gearSystem, gameState);
    
    // Check for environmental damage
    checkEnvironment();
}

function pickupItem() {
    const player = gameState.player;
    const region = gameState.world.getCurrentRegion();
    const renderer = gameState.renderer;
    const gearSystem = gameState.gearSystem;
    
    if (!player || !region || !renderer || !gearSystem) return;
    
    // Check for item at player's feet
    const item = region.items.find(i => i.x === player.x && i.y === player.y);
    
    if (item) {
        if (item.type === 'clue') {
            gameState.clueFound = true;
            renderer.addMessage(`You read: "${gameState.world.getClue()}"`, 'success');
        } else if (item.type === 'gear') {
            if (gearSystem.addGear(item.gearType)) {
                renderer.addMessage(`You picked up: ${item.name}`, 'success');
            } else {
                renderer.addMessage(`You already have ${item.name}`, 'info');
            }
        } else if (item.type === 'goal') {
            renderer.addMessage(`You found the ${item.name}! Quest complete!`, 'success');
            endGame('victory');
            return;
        }
        
        // Remove item from region
        const itemIndex = region.items.findIndex(i => i === item);
        if (itemIndex !== -1) {
            region.items.splice(itemIndex, 1);
            region.setTile(player.x, player.y, CONFIG.TILES.FLOOR);
        }
        
        // Re-render
        renderer.renderMap(region, player, gearSystem, gameState.world);
    } else {
        renderer.addMessage('There is nothing here to pick up.', 'info');
    }
}

function useGear() {
    const renderer = gameState.renderer;
    const gearSystem = gameState.gearSystem;
    
    if (!renderer || !gearSystem) return;
    
    const inventory = gearSystem.getInventory();
    
    if (inventory.length === 0) {
        renderer.addMessage('You have no gear to use.', 'info');
        return;
    }
    
    // Cycle through gear or equip next
    const equipped = gearSystem.getEquipped();
    let nextIndex = 0;
    
    if (equipped) {
        const currentIndex = inventory.findIndex(g => g.gearType === equipped.gearType);
        nextIndex = (currentIndex + 1) % inventory.length;
    }
    
    gearSystem.equip(inventory[nextIndex].gearType);
    renderer.addMessage(`Equipped: ${inventory[nextIndex].name}`, 'info');
    renderer.updateGearDisplay(gearSystem);
}

function waitTurn() {
    const player = gameState.player;
    const renderer = gameState.renderer;
    
    if (!player || !renderer) return;
    
    player.stamina = Math.min(player.stamina + CONFIG.RESTORE_STAMINA, player.maxStamina);
    player.turns++;
    
    renderer.addMessage('You rest and restore stamina.', 'info');
    renderer.updateHUD(player, gameState.world, gameState.gearSystem, gameState);
    
    // Check for environmental damage (time still passes)
    checkEnvironment();
}

function checkEnvironment() {
    const region = gameState.world.getCurrentRegion();
    const player = gameState.player;
    const gearSystem = gameState.gearSystem;
    const renderer = gameState.renderer;
    
    if (!region || !player || !gearSystem || !renderer) return;
    
    const result = gearSystem.checkEnvironmentDamage(region, gameState.world);
    
    if (result.damage > 0) {
        player.hp -= result.damage;
        renderer.addMessage(result.message, 'error');
        
        if (player.hp <= 0) {
            player.hp = 0;
            endGame('death');
        }
    } else if (result.message) {
        renderer.addMessage(result.message, 'info');
    }
    
    renderer.updateHUD(player, gameState.world, gearSystem, gameState);
}

function endTurn() {
    const player = gameState.player;
    const renderer = gameState.renderer;

    if (!player || !renderer) return;

    // An encounter resolution is a turn, like a step.
    player.turns++;

    // Restore some stamina at end of turn
    player.stamina = Math.min(player.stamina + 1, player.maxStamina);
    
    renderer.updateHUD(player, gameState.world, gameState.gearSystem, gameState);
    
    // Check for environmental damage
    checkEnvironment();
}

function endGame(result) {
    const player = gameState.player;
    const world = gameState.world;
    const renderer = gameState.renderer;
    
    if (!player || !world || !renderer) return;
    
    gameState.running = false;
    
    if (result === 'victory') {
        renderer.showVictoryScreen(
            world.getQuest(),
            gameState.maxRegionsReached,
            player.turns,
            player.kills,
            world.seed
        );
    } else {
        // Death
        let cause = 'Unknown';
        if (player.hp <= 0) {
            cause = 'HP reached 0';
        }
        
        renderer.showDeathScreen(
            cause,
            world.getQuest(),
            gameState.maxRegionsReached,
            player.turns,
            player.kills,
            world.seed
        );
    }
    
    // Hide game UI
    const container = document.getElementById('container');
    if (container) {
        container.style.display = 'none';
    }
}

// Set up the game loop
function setupGameLoop() {
    // Use requestAnimationFrame for smooth rendering
    function loop() {
        gameLoop();
        requestAnimationFrame(loop);
    }
    
    // Start the loop
    requestAnimationFrame(loop);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setupGameLoop();
        
        // Initialize renderer and input handler
        gameState.renderer = new Renderer();
        gameState.inputHandler = getInputHandler();
        
        // Check if we should start immediately (for shots)
        if (CONFIG.isShot) {
            startGame();
        } else {
            // Show title screen for normal play
            const seedParam = CONFIG.seedParam;
            const seed = seedParam || Math.floor(Math.random() * 0x100000000).toString();
            gameState.renderer.showTitleScreen(seed, '');
        }
    });
} else {
    setupGameLoop();
    
    // Initialize renderer and input handler
    gameState.renderer = new Renderer();
    gameState.inputHandler = getInputHandler();
    
    if (CONFIG.isShot) {
        startGame();
    }
}
