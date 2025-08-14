/**
 * Main Application Entry Point
 * Initializes the Adversarial Sokoban Web Game
 */

// Global game instance
let gameController = null;

// Application initialization
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎮 Initializing Adversarial Sokoban Web Edition...');
    
    try {
        // Initialize the main game controller
        gameController = new GameController();
        
        // Make it globally accessible
        window.gameController = gameController;
        
        // Setup global error handling
        setupErrorHandling();
        
        // Setup performance monitoring
        setupPerformanceMonitoring();
        
        // Setup service worker for offline support (optional)
        // setupServiceWorker();
        
        console.log('✅ Game initialized successfully!');
        
        // Show welcome message
        showWelcomeMessage();
        
    } catch (error) {
        console.error('❌ Failed to initialize game:', error);
        showErrorMessage('Failed to initialize the game. Please refresh the page.');
    }
});

/**
 * Show welcome message with instructions
 */
function showWelcomeMessage() {
    const gameMessage = document.getElementById('gameMessage');
    if (gameMessage) {
        gameMessage.innerHTML = `
            <strong>Welcome to Adversarial Sokoban!</strong><br>
            BOT tries to solve puzzles while you interfere<br>
            Click "New Game" to start playing
        `;
        gameMessage.className = 'game-message info';
    }
}

/**
 * Show error message to user
 */
function showErrorMessage(message) {
    const gameMessage = document.getElementById('gameMessage');
    if (gameMessage) {
        gameMessage.textContent = message;
        gameMessage.className = 'game-message error';
    }
    
    // Also show in modal if available
    alert(message);
}

/**
 * Setup global error handling
 */
function setupErrorHandling() {
    // Handle JavaScript errors
    window.addEventListener('error', function(event) {
        console.error('Global error:', event.error);
        
        // Don't show error to user for minor issues
        if (event.error && event.error.message && 
            !event.error.message.includes('ResizeObserver') &&
            !event.error.message.includes('Non-Error promise rejection')) {
            
            showErrorMessage('An error occurred. The game may not work correctly.');
        }
    });
    
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', function(event) {
        console.error('Unhandled promise rejection:', event.reason);
        
        // Prevent default browser behavior
        event.preventDefault();
        
        // Show user-friendly message for BOTsearch timeouts
        if (event.reason && event.reason.message === 'Search time exceeded') {
            if (gameController && gameController.uiController) {
                gameController.uiController.updateGameMessage(
                    'BOTsearch took too long and was interrupted.',
                    'warning'
                );
            }
        }
    });
}

/**
 * Setup performance monitoring
 */
function setupPerformanceMonitoring() {
    // Monitor memory usage
    if (window.performance && window.performance.memory) {
        setInterval(() => {
            const memory = window.performance.memory;
            const used = Math.round(memory.usedJSHeapSize / 1048576);
            const total = Math.round(memory.totalJSHeapSize / 1048576);
            
            // Log memory usage occasionally
            if (used > 50) { // More than 50MB
                console.log(`📊 Memory usage: ${used}MB / ${total}MB`);
            }
            
            // Warn if memory usage is high
            if (used > 100) { // More than 100MB
                console.warn('⚠️ High memory usage detected');
            }
        }, 30000); // Check every 30 seconds
    }
    
    // Monitor frame rate
    let frameCount = 0;
    let lastTime = performance.now();
    
    function checkFrameRate() {
        frameCount++;
        const currentTime = performance.now();
        
        if (currentTime - lastTime >= 5000) { // Every 5 seconds
            const fps = Math.round(frameCount / ((currentTime - lastTime) / 1000));
            
            if (fps < 30) {
                console.warn(`⚠️ Low frame rate detected: ${fps} FPS`);
            }
            
            frameCount = 0;
            lastTime = currentTime;
        }
        
        requestAnimationFrame(checkFrameRate);
    }
    
    // Start frame rate monitoring
    requestAnimationFrame(checkFrameRate);
}

/**
 * Setup service worker for offline support
 */
function setupServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function() {
            navigator.serviceWorker.register('/sw.js')
                .then(function(registration) {
                    console.log('✅ ServiceWorker registration successful');
                })
                .catch(function(error) {
                    console.log('❌ ServiceWorker registration failed:', error);
                });
        });
    }
}

/**
 * Utility functions for game debugging
 */
window.debugGame = {
    logState: () => gameController?.logGameState(),
    logAI: () => gameController?.logAIStats(),
    getState: () => gameController?.getCurrentGameState(),
    
    // Quick game setup functions
    newEasyGame: () => {
        const levelSelect = document.getElementById('levelSelect');
        const difficultySelect = document.getElementById('difficultySelect');
        if (levelSelect) levelSelect.value = 'small';
        if (difficultySelect) difficultySelect.value = 'easy';
        gameController?.startNewGame();
    },
    
    newHardGame: () => {
        const levelSelect = document.getElementById('levelSelect');
        const difficultySelect = document.getElementById('difficultySelect');
        if (levelSelect) levelSelect.value = 'complex';
        if (difficultySelect) difficultySelect.value = 'expert';
        gameController?.startNewGame();
    },
    
    // Performance testing
    benchmarkAI: async (iterations = 5) => {
        if (!gameController) return;
        
        console.log(`🔬 Benchmarking BOT(${iterations} iterations)...`);
        const results = [];
        
        for (let i = 0; i < iterations; i++) {
            gameController.startNewGame();
            const startTime = performance.now();
            
            // Let BOTmake one move
            if (gameController.currentState && 
                gameController.currentState.currentPlayer === 'AI') {
                
                const bestMove = await gameController.aiAgent.getBestMove(gameController.currentState);
                const endTime = performance.now();
                const stats = gameController.aiAgent.getStats();
                
                results.push({
                    iteration: i + 1,
                    searchTime: endTime - startTime,
                    nodesSearched: stats.nodesSearched,
                    cacheHitRate: stats.cacheHitRate,
                    foundMove: !!bestMove
                });
            }
        }
        
        // Calculate averages
        const avgTime = results.reduce((sum, r) => sum + r.searchTime, 0) / results.length;
        const avgNodes = results.reduce((sum, r) => sum + r.nodesSearched, 0) / results.length;
        const avgCacheRate = results.reduce((sum, r) => sum + r.cacheHitRate, 0) / results.length;
        
        console.log('📊 Benchmark Results:');
        console.log(`Average search time: ${avgTime.toFixed(2)}ms`);
        console.log(`Average nodes searched: ${avgNodes.toFixed(0)}`);
        console.log(`Average cache hit rate: ${(avgCacheRate * 100).toFixed(1)}%`);
        console.log('Detailed results:', results);
        
        return results;
    }
};

/**
 * Analytics and user tracking (optional)
 */
function setupAnalytics() {
    // Track game starts
    window.addEventListener('gameStart', (event) => {
        console.log('📈 Game started:', event.detail);
    });
    
    // Track game completions
    window.addEventListener('gameEnd', (event) => {
        console.log('📈 Game ended:', event.detail);
    });
}

// Development mode helpers
if (window.location.hostname === 'localhost' || 
    window.location.hostname === '127.0.0.1') {
    
    console.log('🔧 Development mode active');
    
    // Add debug styles
    document.documentElement.style.setProperty('--debug-mode', '1');
    
    // Expose debug functions globally
    window.debug = window.debugGame;
    
    // Add keyboard shortcuts for development
    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey) {
            switch (event.key) {
                case '1':
                    event.preventDefault();
                    window.debugGame.newEasyGame();
                    break;
                case '2':
                    event.preventDefault();
                    window.debugGame.newHardGame();
                    break;
                case 'l':
                    event.preventDefault();
                    window.debugGame.logState();
                    break;
            }
        }
    });
    
    console.log('🔧 Debug shortcuts: Ctrl+1 (easy game), Ctrl+2 (hard game), Ctrl+L (log state)');
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        gameController: () => gameController
    };
}