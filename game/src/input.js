// Input handling system

class InputHandler {
    constructor() {
        this.keysDown = {};
        this.keysPressed = {};
        this.setupListeners();
    }
    
    setupListeners() {
        document.addEventListener('keydown', (e) => {
            this.keysDown[e.key] = true;
            this.keysPressed[e.key] = true;
            
            // Prevent default for game keys
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'h', 'j', 'k', 'l', 'g', 'u', 'r', '?', 'F', 'S', 'T', 'R', ' '].includes(e.key)) {
                e.preventDefault();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keysDown[e.key] = false;
        });
    }
    
    isKeyDown(key) {
        return this.keysDown[key] || false;
    }
    
    isKeyPressed(key) {
        if (this.keysPressed[key]) {
            this.keysPressed[key] = false;
            return true;
        }
        return false;
    }
    
    getMovementDirection() {
        // Arrow keys
        if (this.isKeyPressed('ArrowUp') || this.isKeyPressed('k')) return { dx: 0, dy: -1 };
        if (this.isKeyPressed('ArrowDown') || this.isKeyPressed('j')) return { dx: 0, dy: 1 };
        if (this.isKeyPressed('ArrowLeft') || this.isKeyPressed('h')) return { dx: -1, dy: 0 };
        if (this.isKeyPressed('ArrowRight') || this.isKeyPressed('l')) return { dx: 1, dy: 0 };
        
        // WASD
        if (this.isKeyPressed('w')) return { dx: 0, dy: -1 };
        if (this.isKeyPressed('s')) return { dx: 0, dy: 1 };
        if (this.isKeyPressed('a')) return { dx: -1, dy: 0 };
        if (this.isKeyPressed('d')) return { dx: 1, dy: 0 };
        
        return null;
    }
    
    checkActionKeys() {
        const actions = {};
        
        // Get item
        if (this.isKeyPressed('g')) actions.get = true;
        
        // Use gear
        if (this.isKeyPressed('u')) actions.use = true;
        
        // Wait/Rest — Space (WASD 'w' already means "move up", so Space rests)
        if (this.isKeyPressed('w') || this.isKeyPressed(' ')) actions.wait = true;
        
        // Help
        if (this.isKeyPressed('?')) actions.help = true;
        
        // NOTE: no 'restart' action here: 'r' is handled directly by the
        // game loop, and reading it here would consume the keypress before
        // the Retreat option below ever sees it.
        
        // Encounter menu options (accept both cases: players type lowercase)
        if (this.isKeyPressed('F') || this.isKeyPressed('f')) actions.fight = true;
        if (this.isKeyPressed('S') || this.isKeyPressed('s')) actions.sneak = true;
        if (this.isKeyPressed('T') || this.isKeyPressed('t')) actions.lure = true;
        if (this.isKeyPressed('R') || this.isKeyPressed('r')) actions.retreat = true;
        
        return actions;
    }
    
    reset() {
        this.keysDown = {};
        this.keysPressed = {};
    }
}

// Global input handler
let inputHandler = null;

function getInputHandler() {
    if (!inputHandler) {
        inputHandler = new InputHandler();
    }
    return inputHandler;
}

function handleMenuOption(key) {
    // This is called from the encounter menu onclick
    const event = new KeyboardEvent('keydown', { key: key, bubbles: true });
    document.dispatchEvent(event);
}
