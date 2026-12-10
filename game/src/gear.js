// Gear system and gating rules

class GearSystem {
    constructor() {
        this.inventory = [];
        this.equipped = null;
    }
    
    addGear(gearType) {
        const gearDef = CONFIG.GEAR_TYPES.find(g => g.id === gearType);
        if (!gearDef) return false;
        
        // Check if we already have this gear
        if (this.inventory.some(g => g.gearType === gearType)) {
            return false; // Already have it
        }
        
        this.inventory.push({
            gearType: gearType,
            name: gearDef.name,
            char: gearDef.char,
            description: gearDef.description
        });
        
        return true;
    }
    
    hasGear(gearType) {
        return this.inventory.some(g => g.gearType === gearType);
    }
    
    equip(gearType) {
        const gear = this.inventory.find(g => g.gearType === gearType);
        if (gear) {
            this.equipped = gear;
            return true;
        }
        return false;
    }
    
    unequip() {
        this.equipped = null;
    }
    
    getEquipped() {
        return this.equipped;
    }
    
    getInventory() {
        return [...this.inventory];
    }
    
    // Check if player can pass through a tile
    canPass(x, y, region, world) {
        const tile = region.getTile(x, y);
        const currentRegionIndex = world.currentRegionIndex;
        const regionProps = CONFIG.REGION_PROPERTIES[currentRegionIndex];
        
        switch (tile) {
            case CONFIG.TILES.WALL:
                return false;
            
            case CONFIG.TILES.CHASM:
                // Need rope to cross chasms
                return this.hasGear('rope');
            
            case CONFIG.TILES.WATER:
                // Water is passable but may have other effects
                return true;
            
            case CONFIG.TILES.ROCK:
                // Need climbing picks for rocks
                return this.hasGear('picks');
            
            default:
                return true;
        }
    }
    
    // Check if player takes damage from environment
    checkEnvironmentDamage(region, world) {
        const currentRegionIndex = world.currentRegionIndex;
        const regionProps = CONFIG.REGION_PROPERTIES[currentRegionIndex];
        
        let damage = 0;
        let message = null;
        
        // Blizzard damage
        if (regionProps.blizzard && !this.hasGear('cloak')) {
            damage = 1;
            message = 'Blizzard bites at your skin! (-1 HP)';
        }
        
        // Dark region visibility
        if (regionProps.dark && !this.hasGear('torch')) {
            message = message ? message + ' | ' + 'It is dark...' : 'It is dark...';
        }
        
        return { damage, message };
    }
    
    // Check if player can see clearly
    canSeeClearly(region, world) {
        const currentRegionIndex = world.currentRegionIndex;
        const regionProps = CONFIG.REGION_PROPERTIES[currentRegionIndex];
        
        if (regionProps.dark && !this.hasGear('torch')) {
            return false; // Dark and no torch
        }
        return true;
    }
    
    // Get visibility range
    getVisibilityRange(region, world) {
        if (this.canSeeClearly(region, world)) {
            return 10; // Full visibility
        }
        return 2; // Limited visibility in dark without torch
    }
    
    // Check if beasts wake when adjacent
    beastsWakeOnAdjacent() {
        // With Charm of Quiet, beasts don't wake unless attacked
        return !this.hasGear('charm');
    }
}
