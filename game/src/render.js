// Rendering system for the game

class Renderer {
    constructor() {
        this.mapElement = document.getElementById('map');
        this.seedDisplay = document.getElementById('seedDisplay');
        this.regionDisplay = document.getElementById('regionDisplay');
        this.questDisplay = document.getElementById('questDisplay');
        this.clueDisplay = document.getElementById('clueDisplay');
        this.gearDisplay = document.getElementById('gearDisplay');
        this.hpDisplay = document.getElementById('hpDisplay');
        this.staminaDisplay = document.getElementById('staminaDisplay');
        this.stonesDisplay = document.getElementById('stonesDisplay');
        this.turnsDisplay = document.getElementById('turnsDisplay');
        this.killsDisplay = document.getElementById('killsDisplay');
        this.messageLog = document.getElementById('messageLog');
        this.banner = document.getElementById('banner');
        this.encounterMenu = document.getElementById('encounterMenu');
        this.encounterTitle = document.getElementById('encounterTitle');
        this.encounterOptions = document.getElementById('encounterOptions');
        this.helpOverlay = document.getElementById('helpOverlay');
        this.titleScreen = document.getElementById('titleScreen');
        this.deathScreen = document.getElementById('deathScreen');
        this.victoryScreen = document.getElementById('victoryScreen');
        this.titleSeed = document.getElementById('titleSeed');
        this.titleQuest = document.getElementById('titleQuest');
        
        this.messages = [];
    }
    
    renderMap(region, player, gearSystem, world) {
        const visibilityRange = gearSystem.getVisibilityRange(region, world);
        const currentRegionIndex = world.currentRegionIndex;
        const regionProps = CONFIG.REGION_PROPERTIES[currentRegionIndex];
        const isDark = regionProps.dark && !gearSystem.hasGear('torch');
        
        let html = '';
        
        for (let y = 0; y < region.height; y++) {
            for (let x = 0; x < region.width; x++) {
                const tile = region.getTile(x, y);
                let char = tile;
                let className = this.getTileClass(tile);
                
                // Check if tile is in visibility range
                const dx = Math.abs(x - player.x);
                const dy = Math.abs(y - player.y);
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                // Always show player position
                if (x === player.x && y === player.y) {
                    char = CONFIG.TILES.PLAYER;
                    className = 'player';
                }
                // Check for entities at this position
                else {
                    const entity = region.entities.find(e => e.x === x && e.y === y);
                    const item = region.items.find(i => i.x === x && i.y === y);
                    
                    if (entity) {
                        char = entity.char;
                        className = 'enemy';
                    } else if (item) {
                        char = item.char;
                        className = item.type === 'goal' ? 'gear' : 'gear';
                        if (item.type === 'clue') className = 'clue';
                    }
                }
                
                // Apply darkness
                if (isDark && distance > visibilityRange) {
                    className += ' hidden';
                } else if (isDark && distance > 2) {
                    className += ' dark';
                }
                
                // Check if player can see this tile
                if (isDark && distance > visibilityRange) {
                    char = ' ';
                }
                
                html += `<span class="tile ${className}">${this.escapeHtml(char)}</span>`;
            }
            html += '\n';
        }
        
        this.mapElement.innerHTML = html;
    }
    
    getTileClass(tile) {
        switch (tile) {
            case CONFIG.TILES.WALL: return 'wall';
            case CONFIG.TILES.FLOOR: return 'floor';
            case CONFIG.TILES.TRAIL: return 'trail';
            case CONFIG.TILES.ROCK: return 'rock';
            case CONFIG.TILES.WATER: return 'water';
            case CONFIG.TILES.CHASM: return 'chasm';
            case CONFIG.TILES.EXIT: return 'exit';
            default: return '';
        }
    }
    
    updateHUD(player, world, gearSystem, gameState) {
        // Seed
        this.seedDisplay.textContent = world.seed;
        
        // Region
        const regionNum = world.getRegionNumber();
        const regionName = world.getRegionName();
        this.regionDisplay.textContent = `Region ${regionNum}/9 — ${regionName}`;
        
        // Quest
        this.questDisplay.textContent = `QUEST: ${world.getQuest()}`;
        
        // Clue
        if (gameState.clueFound) {
            this.clueDisplay.textContent = world.getClue();
        } else {
            this.clueDisplay.textContent = 'Find the clue stone...';
        }
        
        // Gear
        this.updateGearDisplay(gearSystem);
        
        // Stats
        this.hpDisplay.textContent = `${player.hp}/${player.maxHp}`;
        this.staminaDisplay.textContent = `${player.stamina}/${player.maxStamina}`;
        this.stonesDisplay.textContent = player.stones;
        this.turnsDisplay.textContent = player.turns;
        this.killsDisplay.textContent = player.kills;
    }
    
    updateGearDisplay(gearSystem) {
        const inventory = gearSystem.getInventory();
        const equipped = gearSystem.getEquipped();
        
        if (inventory.length === 0) {
            this.gearDisplay.textContent = 'No gear';
            return;
        }
        
        let html = '';
        for (const item of inventory) {
            const className = equipped && equipped.gearType === item.gearType ? 'gearItem active' : 'gearItem';
            html += `<div class="${className}" title="${item.description}">${item.name}</div>`;
        }
        
        this.gearDisplay.innerHTML = html;
    }
    
    addMessage(message, type = 'info') {
        this.messages.push({ text: message, type });
        if (this.messages.length > CONFIG.MAX_LOG_ENTRIES) {
            this.messages.shift();
        }
        this.updateMessageLog();
    }
    
    updateMessageLog() {
        let html = '';
        for (const msg of this.messages) {
            html += `<div class="logEntry ${msg.type}">${this.escapeHtml(msg.text)}</div>`;
        }
        this.messageLog.innerHTML = html;
        this.messageLog.scrollTop = this.messageLog.scrollHeight;
    }
    
    showBanner(text, duration = 3000) {
        this.banner.textContent = text;
        this.banner.style.display = 'block';
        
        setTimeout(() => {
            this.banner.style.display = 'none';
        }, duration);
    }
    
    showEncounterMenu(title, description, options) {
        this.encounterTitle.textContent = title;
        
        let html = `<p>${this.escapeHtml(description)}</p>`;
        for (const option of options) {
            const disabled = option.disabled ? 'disabled' : '';
            html += `<div class="menuOption ${disabled}" data-key="${option.key}" onclick="handleMenuOption('${option.key}')">`;
            html += `<strong>${option.key}</strong>: ${this.escapeHtml(option.description)}`;
            html += `</div>`;
        }
        
        this.encounterOptions.innerHTML = html;
        this.encounterMenu.style.display = 'block';
    }
    
    hideEncounterMenu() {
        this.encounterMenu.style.display = 'none';
    }
    
    showHelp() {
        this.helpOverlay.style.display = 'block';
    }
    
    hideHelp() {
        this.helpOverlay.style.display = 'none';
    }
    
    showTitleScreen(seed, quest) {
        this.titleSeed.textContent = `Seed: ${seed}`;
        this.titleQuest.textContent = `Quest: ${quest}`;
        this.titleScreen.style.display = 'block';
    }
    
    hideTitleScreen() {
        this.titleScreen.style.display = 'none';
    }
    
    showDeathScreen(cause, quest, regions, turns, kills, seed) {
        document.getElementById('deathCause').textContent = cause;
        document.getElementById('deathQuest').textContent = quest;
        document.getElementById('deathRegions').textContent = regions;
        document.getElementById('deathTurns').textContent = turns;
        document.getElementById('deathKills').textContent = kills;
        document.getElementById('deathSeed').textContent = seed;
        this.deathScreen.style.display = 'block';
    }
    
    hideDeathScreen() {
        this.deathScreen.style.display = 'none';
    }
    
    showVictoryScreen(quest, regions, turns, kills, seed) {
        document.getElementById('victoryQuest').textContent = quest;
        document.getElementById('victoryRegions').textContent = regions;
        document.getElementById('victoryTurns').textContent = turns;
        document.getElementById('victoryKills').textContent = kills;
        document.getElementById('victorySeed').textContent = seed;
        this.victoryScreen.style.display = 'block';
    }
    
    hideVictoryScreen() {
        this.victoryScreen.style.display = 'none';
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    clear() {
        this.mapElement.innerHTML = '';
        this.messageLog.innerHTML = '';
        this.messages = [];
    }
}
