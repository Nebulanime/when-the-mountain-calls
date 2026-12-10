import { buildDossier } from './vendor/makefun-game.ts';
import { rmSync, mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Configuration
const OUTPUT_DIR = '/output';
const GAME_DIR = './game';
const SCREENSHOTS_DIR = './screenshots';

// Dossier configuration
const dossierConfig = {
    text_max_bytes: 163840,
    screenshots: {
        max: 4,
        max_bytes: 262144
    },
    game_max_files: 993,
    game_max_bytes: 50331648
};

function main() {
    console.log('Building When the Mountain Calls...');
    
    // Get the directory of this file
    const __dirname = fileURLToPath(new URL('.', import.meta.url));
    
    // Clean and create output directory
    console.log('Cleaning output directory...');
    try {
        rmSync(OUTPUT_DIR, { recursive: true, force: true });
    } catch (e) {
        console.log('No existing output directory to clean');
    }
    mkdirSync(OUTPUT_DIR, { recursive: true });
    
    // Copy game files
    console.log('Copying game files...');
    const gamePath = resolve(__dirname, GAME_DIR);
    const outputGamePath = join(OUTPUT_DIR, 'game');
    cpSync(gamePath, outputGamePath, { recursive: true });
    
    // Copy screenshots
    console.log('Copying screenshots...');
    const screenshotsPath = resolve(__dirname, SCREENSHOTS_DIR);
    const outputScreenshotsPath = join(OUTPUT_DIR, 'screenshots');
    cpSync(screenshotsPath, outputScreenshotsPath, { recursive: true });
    
    // Build dossier
    console.log('Building dossier...');
    const dossier = buildDossier(OUTPUT_DIR, dossierConfig);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
    
    console.log('Build complete!');
}

main();
