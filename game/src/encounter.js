// Enemy encounters and tactical choices

class EncounterSystem {
    constructor() {
        this.currentEncounter = null;
        this.menuOpen = false;
        // Enemies the player just resolved an encounter with: they do not
        // re-open the menu until the player moves, so a survived fight (or
        // a successful sneak/retreat) does not instantly re-trigger.
        this.cooldown = new Set();
    }

    // After a resolution, stop this enemy re-opening the menu until the player moves.
    disengage(enemy) {
        this.cooldown.add(enemy);
    }

    // The player moved: cleared, so walking back up to an enemy re-engages it.
    clearDisengage() {
        this.cooldown.clear();
    }

    // Check if player is adjacent to an enemy
    checkAdjacentEnemies(playerX, playerY, region, gearSystem) {
        const enemies = region.entities.filter(e => e.type === 'enemy');
        const adjacent = [];

        for (const enemy of enemies) {
            if (this.cooldown.has(enemy)) continue;
            const dx = Math.abs(enemy.x - playerX);
            const dy = Math.abs(enemy.y - playerY);
            if ((dx === 1 && dy === 0) || (dx === 0 && dy === 1)) {
                adjacent.push(enemy);
            }
        }

        return adjacent;
    }
    
    // Open encounter menu
    openEncounterMenu(enemy, player, gearSystem, region, world) {
        this.currentEncounter = { enemy, player, gearSystem, region, world };
        this.menuOpen = true;
        
        // Build menu options
        const options = this.buildEncounterOptions(enemy, player, gearSystem, region, world);
        
        return {
            title: `Encounter: ${enemy.name}`,
            description: enemy.description,
            options: options
        };
    }
    
    buildEncounterOptions(enemy, player, gearSystem, region, world) {
        const options = [];
        const currentRegionIndex = world.currentRegionIndex;
        const regionProps = CONFIG.REGION_PROPERTIES[currentRegionIndex];
        const isDark = regionProps.dark && !gearSystem.hasGear('torch');
        
        // Fight option
        const fightHit = enemy.fightHit * 100;
        const playerDmg = CONFIG.PLAYER_DAMAGE;
        const enemyDmg = enemy.damage;
        options.push({
            key: 'F',
            label: 'Fight',
            description: `${Math.round(fightHit)}% hit chance, deal ${playerDmg.min}-${playerDmg.max} dmg, take ${enemyDmg.min}-${enemyDmg.max} dmg`,
            action: () => this.resolveFight(enemy, player, gearSystem),
            disabled: player.stamina < CONFIG.FIGHT_COST
        });
        
        // Sneak option
        let sneakSuccess = enemy.sneakSuccess;
        let sneakDesc = '';
        
        if (isDark) {
            sneakSuccess *= 0.5; // Harder to sneak in dark without torch
            sneakDesc = 'Darkness makes sneaking harder! ';
        }
        if (gearSystem.hasGear('torch') && isDark) {
            sneakSuccess = enemy.sneakSuccess; // Torch helps
        }
        
        sneakDesc += `${Math.round(sneakSuccess * 100)}% chance to pass unseen`;
        if (isDark && !gearSystem.hasGear('torch')) {
            sneakDesc += ' (needs Torch for better odds)';
        }
        
        options.push({
            key: 'S',
            label: 'Sneak past',
            description: sneakDesc,
            action: () => this.resolveSneak(enemy, player, gearSystem, region),
            disabled: player.stamina < CONFIG.SNEAK_COST
        });
        
        // Lure option
        options.push({
            key: 'T',
            label: 'Throw stone',
            description: `${Math.round(enemy.lureSuccess * 100)}% chance, costs 1 stone, enemy moves 3 tiles away`,
            action: () => this.resolveLure(enemy, player, gearSystem, region),
            disabled: player.stones < 1 || player.stamina < CONFIG.LURE_COST
        });
        
        // Retreat option
        options.push({
            key: 'R',
            label: 'Retreat',
            description: 'Move away from enemy (costs 1 stamina)' + 
                         (enemy.name === 'Frost Wolf' ? ' - WARNING: Wolf will hunt you!' : ''),
            action: () => this.resolveRetreat(enemy, player, gearSystem, region),
            disabled: player.stamina < CONFIG.MOVE_COST
        });
        
        return options;
    }
    
    resolveFight(enemy, player, gearSystem) {
        const rng = getRNG();
        const hit = rng.next() < enemy.fightHit;
        
        player.stamina -= CONFIG.FIGHT_COST;
        
        if (hit) {
            // Player hits enemy
            const dmg = rng.nextInt(CONFIG.PLAYER_DAMAGE.min, CONFIG.PLAYER_DAMAGE.max);
            enemy.hp -= dmg;
            
            if (enemy.hp <= 0) {
                // Enemy defeated
                player.kills++;
                return {
                    success: true,
                    message: `You strike the ${enemy.name} for ${dmg} damage! It falls!`,
                    enemyDefeated: true,
                    xp: 1
                };
            } else {
                // Enemy still alive, counterattacks
                const enemyDmg = rng.nextInt(enemy.damage.min, enemy.damage.max);
                player.hp -= enemyDmg;
                return {
                    success: true,
                    message: `You strike the ${enemy.name} for ${dmg} damage! It hits you for ${enemyDmg} damage.`,
                    playerDamage: enemyDmg
                };
            }
        } else {
            // Player misses
            const enemyDmg = rng.nextInt(enemy.damage.min, enemy.damage.max);
            player.hp -= enemyDmg;
            return {
                success: false,
                message: `You miss! The ${enemy.name} hits you for ${enemyDmg} damage.`,
                playerDamage: enemyDmg
            };
        }
    }
    
    resolveSneak(enemy, player, gearSystem, region) {
        const rng = getRNG();
        const currentRegionIndex = region.index;
        const regionProps = CONFIG.REGION_PROPERTIES[currentRegionIndex];
        const isDark = regionProps.dark && !gearSystem.hasGear('torch');
        
        player.stamina -= CONFIG.SNEAK_COST;
        
        let sneakSuccess = enemy.sneakSuccess;
        if (isDark) {
            sneakSuccess *= 0.5;
        }
        
        const success = rng.next() < sneakSuccess;
        
        if (success) {
            return {
                success: true,
                message: `You sneak past the ${enemy.name} unseen!`
            };
        } else {
            // Sneak failed - enemy attacks
            const enemyDmg = rng.nextInt(enemy.damage.min, enemy.damage.max);
            player.hp -= enemyDmg;
            return {
                success: false,
                message: `The ${enemy.name} spots you! It hits for ${enemyDmg} damage.`,
                playerDamage: enemyDmg
            };
        }
    }
    
    resolveLure(enemy, player, gearSystem, region) {
        const rng = getRNG();
        
        player.stones -= 1;
        player.stamina -= CONFIG.LURE_COST;
        
        const success = rng.next() < enemy.lureSuccess;
        
        if (success) {
            // Move enemy away
            const directions = [{dx: 0, dy: -3}, {dx: 0, dy: 3}, {dx: -3, dy: 0}, {dx: 3, dy: 0}];
            const dir = rng.choose(directions);
            const newX = enemy.x + dir.dx;
            const newY = enemy.y + dir.dy;
            
            // Check if new position is valid
            if (newX >= 0 && newX < region.width && newY >= 0 && newY < region.height) {
                const tile = region.getTile(newX, newY);
                if (tile !== CONFIG.TILES.WALL) {
                    region.grid[enemy.y][enemy.x] = region.entities.find(e => e.x === enemy.x && e.y === enemy.y && e.type === 'enemy') ? CONFIG.TILES.FLOOR : region.grid[enemy.y][enemy.x];
                    enemy.x = newX;
                    enemy.y = newY;
                    region.grid[enemy.y][enemy.x] = enemy.char;
                }
            }
            
            return {
                success: true,
                message: `You throw a stone! The ${enemy.name} is lured away.`
            };
        } else {
            // Lure failed - enemy attacks
            const enemyDmg = rng.nextInt(enemy.damage.min, enemy.damage.max);
            player.hp -= enemyDmg;
            return {
                success: false,
                message: `The stone misses! The ${enemy.name} attacks for ${enemyDmg} damage.`,
                playerDamage: enemyDmg
            };
        }
    }
    
    resolveRetreat(enemy, player, gearSystem, region) {
        player.stamina -= CONFIG.MOVE_COST;

        // Step one tile directly away from the enemy when the tile is open.
        const dx = Math.sign(player.x - enemy.x);
        const dy = Math.sign(player.y - enemy.y);
        const steps = [];
        if (dx !== 0) steps.push({ dx, dy: 0 });
        if (dy !== 0) steps.push({ dx: 0, dy });
        if (dx !== 0 && dy !== 0) steps.push({ dx, dy });
        let steppedBack = false;
        for (const s of steps) {
            const nx = player.x + s.dx;
            const ny = player.y + s.dy;
            if (nx < 0 || ny < 0 || nx >= region.width || ny >= region.height) continue;
            const tile = region.getTile(nx, ny);
            if (tile === CONFIG.TILES.FLOOR || tile === CONFIG.TILES.TRAIL) {
                player.x = nx;
                player.y = ny;
                steppedBack = true;
                break;
            }
        }
        const steppedNote = steppedBack ? ' You step back.' : ' No room to step back!';
        
        // Special behavior for Frost Wolf
        if (enemy.name === 'Frost Wolf') {
            // Wolf hunts you - move towards player
            const dx = Math.sign(player.x - enemy.x);
            const dy = Math.sign(player.y - enemy.y);
            
            const newX = enemy.x + dx;
            const newY = enemy.y + dy;
            
            if (newX >= 0 && newX < region.width && newY >= 0 && newY < region.height) {
                const tile = region.getTile(newX, newY);
                if (tile !== CONFIG.TILES.WALL) {
                    region.grid[enemy.y][enemy.x] = CONFIG.TILES.FLOOR;
                    enemy.x = newX;
                    enemy.y = newY;
                    region.grid[enemy.y][enemy.x] = enemy.char;
                }
            }
            
            return {
                success: true,
                message: `You retreat! The Frost Wolf hunts you and moves closer!${steppedNote}`,
                enemyMoved: true
            };
        }
        
        return {
            success: true,
            message: `You retreat from the ${enemy.name}.${steppedNote}`
        };
    }
    
    closeMenu() {
        this.menuOpen = false;
        this.currentEncounter = null;
    }
    
    isMenuOpen() {
        return this.menuOpen;
    }
    
    getCurrentEncounter() {
        return this.currentEncounter;
    }
}
