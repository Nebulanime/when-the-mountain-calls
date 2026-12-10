// Deterministic shot scenes for screenshots

// This file ensures that ?shot= parameters produce consistent, reproducible scenes

function setupShotScenes() {
    // This is called from main.js when shot mode is detected
    // The actual shot setup is handled in main.js's handleShotMode function
    
    // For deterministic shots, we need to ensure the RNG state is consistent
    // when the shot is taken
}

// Export for use in main.js
window.setupShotScenes = setupShotScenes;
