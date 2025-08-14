/**
 * Main Game Controller - Orchestrates the entire game
 * Manages game state, AI/Human turns, and coordinates with UI
 */

class GameController {
    constructor() {
        this.currentState = null;
        this.aiAgent = null;
        this.uiController = new UIController();
        this.gameHistory = [];
        this.gameStats = {
            movesPlayed: 0,
            aiThinkTime: 0,
            nodesSearched: 0,
            cacheHits: 0,
            cacheHitRate: 0,
            gameStartTime: null,
            isPaused: false
        };
        
        this.levelConfigs = {
            'small': { size: [6, 6], boxes: 2 },
            'standard': { size: [8, 8], boxes: 3 },
            'large': { size: [10, 10], boxes: 4 },
            'complex': { size: [10, 10], boxes: 5 }
        };
        
        this.difficultyConfigs = {
            'easy': { maxTime: 3000, maxDepth: 4 },
            'medium': { maxTime: 5000, maxDepth: 6 },
            'hard': { maxTime: 8000, maxDepth: 8 },
            'expert': { maxTime: 10000, maxDepth: 10 }
        };
        
        // Game ending thresholds
        this.maxAllowedThinkTime = 15000; // 15 seconds max before auto-ending game
        this.consecutiveSlowMoves = 0;    // Track consecutive slow moves
        this.maxConsecutiveSlowMoves = 3; // Max allowed slow moves before ending
        
        this.initialize();
    }

    initialize() {
        // Initialize BOTagent with default settings
        this.aiAgent = new EnhancedMinimaxAgent(5000, 6);
        
        // Initialize UI
        this.uiController.initialize();
        
        // Setup level and difficulty change handlers
        this.setupLevelControls();
        
        // Make this globally accessible for UI event handlers
        window.gameController = this;
        
        console.log('🎮 Adversarial Sokoban initialized!');
    }

    setupLevelControls() {
        const levelSelect = document.getElementById('levelSelect');
        const difficultySelect = document.getElementById('difficultySelect');
        
        if (levelSelect) {
            levelSelect.addEventListener('change', () => {
                if (this.currentState && !this.gameStats.isPaused) {
                    this.startNewGame();
                }
            });
        }
        
        if (difficultySelect) {
            difficultySelect.addEventListener('change', () => {
                const difficulty = difficultySelect.value;
                const config = this.difficultyConfigs[difficulty];
                if (config) {
                    this.updateAISettings(config.maxTime, config.maxDepth);
                }
            });
        }
    }

    startNewGame() {
        console.log('🚀 Starting new game...');
        
        // Get level configuration
        const levelSelect = document.getElementById('levelSelect');
        const levelType = levelSelect ? levelSelect.value : 'standard';
        const config = this.levelConfigs[levelType] || this.levelConfigs['standard'];
        
        // Create new game state
        this.currentState = LevelGenerator.createMazeLevel(config.size, config.boxes);
        
        // Reset game stats
        this.gameStats = {
            movesPlayed: 0,
            aiThinkTime: 0,
            nodesSearched: 0,
            cacheHits: 0,
            cacheHitRate: 0,
            gameStartTime: Date.now(),
            isPaused: false
        };
        
        // Reset consecutive slow moves counter
        this.consecutiveSlowMoves = 0;
        
        // Clear game history
        this.gameHistory = [this.currentState.copy()];
        
        // Reset BOTagent
        this.aiAgent.reset();
        
        // Update UI
        this.uiController.updateGameBoard(this.currentState);
        this.uiController.updateGameStats(this.gameStats);
        this.uiController.updateGameMessage(
            `New ${levelType} game started! ${this.currentState.currentPlayer}'s turn.`,
            'success'
        );
        
        // Start game loop
        this.gameLoop();
    }

    async gameLoop() {
        while (this.currentState && !this.gameStats.isPaused) {
            const terminal = this.currentState.isTerminal();
            
            if (terminal.isTerminal) {
                this.handleGameOver(terminal.winner);
                return;
            }
            
            if (this.currentState.currentPlayer === 'AI') {
                await this.handleAITurn();
            } else {
                // Human turn - wait for user input
                this.uiController.updateGameMessage('Your turn! Use WASD keys or click to move.', 'info');
                break;
            }
            
            // Small delay to allow UI updates
            await this.sleep(100);
        }
    }

    async handleAITurn() {
        console.log('🤖 BOTturn starting...');
        
        this.uiController.updateGameMessage('BOTis thinking...', 'info');
        this.uiController.showAIThinking(true);
        
        const validMoves = this.currentState.getValidMoves('AI');
        if (validMoves.length === 0) {
            console.log('BOThas no valid moves');
            this.currentState.currentPlayer = 'HUMAN';
            this.uiController.updateGameBoard(this.currentState);
            return;
        }
        
        try {
            // Get AI's best move
            const startTime = Date.now();
            const bestMove = await this.aiAgent.getBestMove(this.currentState);
            const thinkTime = Date.now() - startTime;
            
            // Check if AI took too long to think
            if (thinkTime > this.maxAllowedThinkTime) {
                this.consecutiveSlowMoves++;
                console.log(`⏰ BOTthink time exceeded: ${thinkTime}ms (consecutive slow moves: ${this.consecutiveSlowMoves})`);
                
                // Check if we should end the game due to excessive think time
                if (this.consecutiveSlowMoves >= this.maxConsecutiveSlowMoves) {
                    this.uiController.showAIThinking(false);
                    this.handleGameOver('HUMAN', `BOTtook too long to think (${(thinkTime/1000).toFixed(2)}s)`);
                    return;
                }
                
                this.uiController.updateGameMessage(
                    `BOTis taking too long... (${this.consecutiveSlowMoves}/${this.maxConsecutiveSlowMoves} slow moves)`,
                    'warning'
                );
            } else {
                // Reset consecutive slow moves counter
                this.consecutiveSlowMoves = 0;
            }
            
            // Update BOTstats
            const aiStats = this.aiAgent.getStats();
            this.gameStats.aiThinkTime += thinkTime / 1000;
            this.gameStats.nodesSearched += aiStats.nodesSearched;
            this.gameStats.cacheHits += aiStats.cacheHits;
            this.gameStats.cacheHitRate = this.gameStats.nodesSearched > 0 ? 
                (this.gameStats.cacheHits / this.gameStats.nodesSearched) : 0;
            
            this.uiController.showAIThinking(false);
            
            if (bestMove) {
                const [moveType, direction] = bestMove;
                const directionName = DIRECTION_NAMES[direction];
                
                console.log(`🤖 BOTplays: ${moveType} ${directionName} (${thinkTime}ms, ${aiStats.nodesSearched} nodes)`);
                
                // Apply the move
                await this.applyMove(bestMove);
                
                const thinkTimeDisplay = thinkTime > this.maxAllowedThinkTime ? 
                    `${(thinkTime/1000).toFixed(2)}s ⚠️` : `${(thinkTime/1000).toFixed(2)}s`;
                
                this.uiController.updateGameMessage(
                    `BOTplayed: ${moveType} ${directionName} (${thinkTimeDisplay})`,
                    thinkTime > this.maxAllowedThinkTime ? 'warning' : 'info'
                );
            } else {
                console.log('BOTcould not find a move');
                this.currentState.currentPlayer = 'HUMAN';
                this.uiController.updateGameBoard(this.currentState);
                this.uiController.updateGameMessage('BOTcannot move. Your turn!', 'warning');
            }
            
        } catch (error) {
            console.error('BOTturn error:', error);
            this.uiController.showAIThinking(false);
            this.uiController.updateGameMessage('BOTencountered an error. Skipping turn.', 'error');
            this.currentState.currentPlayer = 'HUMAN';
            this.uiController.updateGameBoard(this.currentState);
        }
    }

    attemptHumanMove(move) {
        if (!this.currentState || this.currentState.currentPlayer !== 'HUMAN' || this.gameStats.isPaused) {
            return false;
        }
        
        const validMoves = this.currentState.getValidMoves('HUMAN');
        const isValidMove = validMoves.some(([type, dir]) => 
            move[0] === type && move[1] === dir
        );
        
        if (!isValidMove) {
            console.log('Invalid human move:', move);
            const [moveType, direction] = move;
            const directionName = DIRECTION_NAMES[direction];
            this.uiController.updateGameMessage(
                `Invalid move: ${moveType} ${directionName}`, 
                'error'
            );
            return false;
        }
        
        console.log(`👤 Human plays:`, move);
        
        // Apply the move
        this.applyMove(move);
        
        // Continue game loop
        setTimeout(() => this.gameLoop(), 100);
        
        return true;
    }

    async applyMove(move) {
        if (!this.currentState) return;
        
        // Store current state in history
        this.gameHistory.push(this.currentState.copy());
        
        // Apply the move
        this.currentState = this.currentState.applyMove(move);
        this.gameStats.movesPlayed++;
        
        // Update UI
        this.uiController.updateGameBoard(this.currentState);
        this.uiController.updateGameStats(this.gameStats);
        
        // Check for immediate terminal state
        const terminal = this.currentState.isTerminal();
        if (terminal.isTerminal) {
            this.handleGameOver(terminal.winner);
            return;
        }
        
        // Add animation delay if enabled
        if (this.uiController.animationsEnabled) {
            await this.sleep(300);
        }
    }

    handleGameOver(winner, reason = null) {
        console.log(`🏁 Game Over! Winner: ${winner}${reason ? ` (${reason})` : ''}`);
        
        // Calculate final stats
        const gameTime = (Date.now() - this.gameStats.gameStartTime) / 1000;
        this.gameStats.gameDuration = gameTime;
        this.gameStats.endReason = reason;
        
        // Update UI
        this.uiController.updateGameStats(this.gameStats);
        this.uiController.showGameOver(winner, this.gameStats, reason);
        
        // Log final stats
        console.log('📊 Final Game Stats:', this.gameStats);
    }

    undoMove() {
        if (this.gameHistory.length <= 1) {
            this.uiController.updateGameMessage('No moves to undo!', 'warning');
            return;
        }
        
        // Undo up to 2 moves (to get back to human's turn)
        const undoCount = Math.min(2, this.gameHistory.length - 1);
        
        for (let i = 0; i < undoCount; i++) {
            if (this.gameHistory.length > 1) {
                this.gameHistory.pop();
                this.gameStats.movesPlayed = Math.max(0, this.gameStats.movesPlayed - 1);
            }
        }
        
        this.currentState = this.gameHistory[this.gameHistory.length - 1].copy();
        
        // Ensure it's human's turn after undo
        if (this.currentState.currentPlayer === 'AI') {
            this.currentState.currentPlayer = 'HUMAN';
        }
        
        // Update UI
        this.uiController.updateGameBoard(this.currentState);
        this.uiController.updateGameStats(this.gameStats);
        this.uiController.updateGameMessage('Move(s) undone! Your turn.', 'info');
        
        console.log('↩️ Undo completed');
    }

    skipHumanTurn() {
        if (!this.currentState || this.currentState.currentPlayer !== 'HUMAN' || this.gameStats.isPaused) {
            return false;
        }
        
        console.log('⏭️ Human skipped turn');
        
        // Store current state in history (even though no move was made)
        this.gameHistory.push(this.currentState.copy());
        
        // Switch to BOTturn
        this.currentState.currentPlayer = 'AI';
        
        // Update UI
        this.uiController.updateGameBoard(this.currentState);
        this.uiController.updateGameMessage('Turn skipped! BOTwill continue playing...', 'info');
        
        // Play skip sound if audio is enabled
        if (window.audioManager) {
            window.audioManager.play('click');
        }
        
        // Continue game loop with BOTturn
        setTimeout(() => this.gameLoop(), 500);
        
        return true;
    }

    togglePause() {
        this.gameStats.isPaused = !this.gameStats.isPaused;
        
        const pauseBtn = document.getElementById('pauseBtn');
        if (pauseBtn) {
            if (this.gameStats.isPaused) {
                pauseBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
                this.uiController.updateGameMessage('Game paused', 'info');
            } else {
                pauseBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
                this.uiController.updateGameMessage('Game resumed', 'info');
                
                // Resume game loop if it was AI's turn
                if (this.currentState && this.currentState.currentPlayer === 'AI') {
                    setTimeout(() => this.gameLoop(), 100);
                }
            }
        }
        
        console.log(this.gameStats.isPaused ? '⏸️ Game paused' : '▶️ Game resumed');
    }

    updateAISettings(maxTime, maxDepth) {
        if (this.aiAgent) {
            this.aiAgent.updateSettings(maxTime, maxDepth);
            console.log(`🔧 BOTsettings updated: ${maxTime}ms max time, depth ${maxDepth}`);
        }
    }

    // Utility methods
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    getCurrentGameState() {
        return {
            state: this.currentState,
            stats: { ...this.gameStats },
            history: [...this.gameHistory]
        };
    }

    // Debug methods
    logGameState() {
        if (this.currentState) {
            console.log('🔍 Current Game State:');
            console.log('Board:', this.currentState.createDisplayBoard());
            console.log('BOTPosition:', this.currentState.aiPos);
            console.log('Human Position:', this.currentState.humanPos);
            console.log('Boxes:', Array.from(this.currentState.boxes));
            console.log('Goals:', Array.from(this.currentState.goals));
            console.log('Current Player:', this.currentState.currentPlayer);
            console.log('Evaluation:', this.currentState.evaluate());
        }
    }

    logAIStats() {
        if (this.aiAgent) {
            const stats = this.aiAgent.getStats();
            console.log('🤖 BOTStats:', stats);
        }
    }
}