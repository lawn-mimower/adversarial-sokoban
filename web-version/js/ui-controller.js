/**
 * UI Controller for managing the web interface
 * Handles DOM updates, user interactions, and visual feedback
 */

class UIController {
    constructor() {
        this.gameBoard = null;
        this.currentState = null;
        this.animationsEnabled = true;
        this.soundEnabled = true;
        this.showCoordinates = false;
        this.validMoveCells = [];
        
        this.initializeElements();
        this.setupEventListeners();
    }

    initializeElements() {
        // Game board and controls
        this.boardElement = document.getElementById('gameBoard');
        this.currentPlayerElement = document.getElementById('currentPlayer');
        this.gameMessageElement = document.getElementById('gameMessage');
        this.aiThinkingElement = document.getElementById('aiThinking');
        
        // Info panel elements
        this.boardSizeElement = document.getElementById('boardSize');
        this.boxCountElement = document.getElementById('boxCount');
        this.goalCountElement = document.getElementById('goalCount');
        
        // Stats panel elements
        this.movesPlayedElement = document.getElementById('movesPlayed');
        this.aiThinkTimeElement = document.getElementById('aiThinkTime');
        this.nodesSearchedElement = document.getElementById('nodesSearched');
        this.cacheHitsElement = document.getElementById('cacheHits');
        
        // Control buttons
        this.newGameBtn = document.getElementById('newGameBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.hintBtn = document.getElementById('hintBtn');
        this.skipBtn = document.getElementById('skipBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        
        // Selectors
        this.levelSelect = document.getElementById('levelSelect');
        this.difficultySelect = document.getElementById('difficultySelect');
        
        // Modals
        this.settingsModal = document.getElementById('settingsModal');
        this.helpModal = document.getElementById('helpModal');
        this.gameOverModal = document.getElementById('gameOverModal');
        
        // Valid moves display
        this.validMovesElement = document.getElementById('validMoves');
        this.movesListElement = document.getElementById('movesList');
    }

    setupEventListeners() {
        // Control buttons
        this.newGameBtn?.addEventListener('click', () => this.onNewGame());
        this.undoBtn?.addEventListener('click', () => this.onUndo());
        this.hintBtn?.addEventListener('click', () => this.onHint());
        this.skipBtn?.addEventListener('click', () => this.onSkip());
        this.pauseBtn?.addEventListener('click', () => this.onPause());
        
        // Modal controls
        document.getElementById('settingsBtn')?.addEventListener('click', () => this.showModal('settings'));
        document.getElementById('helpBtn')?.addEventListener('click', () => this.showModal('help'));
        
        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => this.closeModal(e.target.closest('.modal')));
        });
        
        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal);
                }
            });
        });
        
        // Settings controls
        document.getElementById('saveSettings')?.addEventListener('click', () => this.saveSettings());
        document.getElementById('cancelSettings')?.addEventListener('click', () => this.closeModal(this.settingsModal));
        
        // Help modal
        document.getElementById('closeHelp')?.addEventListener('click', () => this.closeModal(this.helpModal));
        
        // Game over modal
        document.getElementById('playAgainBtn')?.addEventListener('click', () => this.onPlayAgain());
        document.getElementById('mainMenuBtn')?.addEventListener('click', () => this.closeModal(this.gameOverModal));
        
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.onKeyPress(e));
        
        // Settings sliders
        const maxThinkTimeSlider = document.getElementById('maxThinkTime');
        if (maxThinkTimeSlider) {
            maxThinkTimeSlider.addEventListener('input', (e) => {
                document.getElementById('maxThinkTimeValue').textContent = e.target.value + 's';
            });
        }
        
        const maxDepthSlider = document.getElementById('maxDepth');
        if (maxDepthSlider) {
            maxDepthSlider.addEventListener('input', (e) => {
                document.getElementById('maxDepthValue').textContent = e.target.value;
            });
        }
    }

    getResponsiveCellSize() {
        // Match the CSS media query breakpoints
        const width = window.innerWidth;
        if (width <= 480) return 25;      // Mobile
        if (width <= 768) return 30;      // Tablet
        if (width <= 1200) return 35;     // Small desktop
        return 40;                        // Large desktop
    }

    updateGameBoard(state) {
        this.currentState = state;
        
        if (!this.boardElement) return;
        
        // Clear existing board
        this.boardElement.innerHTML = '';
        
        // Get responsive cell size
        const cellSize = this.getResponsiveCellSize();
        this.boardElement.style.gridTemplateColumns = `repeat(${state.cols}, ${cellSize}px)`;
        
        // Create display board
        const displayBoard = state.createDisplayBoard();
        
        // Create cells
        for (let row = 0; row < state.rows; row++) {
            for (let col = 0; col < state.cols; col++) {
                const cell = this.createBoardCell(displayBoard[row][col], row, col);
                this.boardElement.appendChild(cell);
            }
        }
        
        // Update board info
        this.updateBoardInfo(state);
        this.updateValidMoves(state);
    }

    createBoardCell(cellType, row, col) {
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.dataset.row = row;
        cell.dataset.col = col;
        
        // Set cell content and styling
        switch (cellType) {
            case EMPTY:
                cell.className += ' cell-empty';
                cell.textContent = '';
                break;
            case WALL:
                cell.className += ' cell-wall';
                cell.textContent = '#';
                break;
            case GOAL:
                cell.className += ' cell-goal';
                cell.textContent = 'G';
                break;
            case BOX:
                cell.className += ' cell-box';
                cell.textContent = 'B';
                break;
            case BOX_ON_GOAL:
                cell.className += ' cell-box-on-goal';
                cell.textContent = '★';
                break;
            case AI_PLAYER:
                cell.className += ' cell-ai';
                cell.textContent = 'A';
                break;
            case HUMAN_PLAYER:
                cell.className += ' cell-human';
                cell.textContent = 'H';
                break;
        }
        
        // Add click handler for human moves
        if (this.currentState && this.currentState.currentPlayer === 'HUMAN') {
            cell.addEventListener('click', () => this.onCellClick(row, col));
        }
        
        // Show coordinates if enabled
        if (this.showCoordinates) {
            cell.title = `(${row}, ${col})`;
        }
        
        return cell;
    }

    updateBoardInfo(state) {
        if (this.boardSizeElement) {
            this.boardSizeElement.textContent = `${state.rows}×${state.cols}`;
        }
        
        if (this.boxCountElement) {
            this.boxCountElement.textContent = state.boxes.size;
        }
        
        if (this.goalCountElement) {
            this.goalCountElement.textContent = state.goals.size;
        }
        
        // Update current player indicator
        this.updateCurrentPlayer(state.currentPlayer);
    }

    updateCurrentPlayer(player) {
        if (!this.currentPlayerElement) return;
        
        this.currentPlayerElement.className = `player-indicator ${player.toLowerCase()}`;
        
        if (player === 'AI') {
            this.currentPlayerElement.innerHTML = '<i class="fas fa-robot"></i> AI';
        } else {
            this.currentPlayerElement.innerHTML = '<i class="fas fa-user"></i> Human';
        }
    }

    updateValidMoves(state) {
        if (!this.movesListElement) return;
        
        const moves = state.getValidMoves(state.currentPlayer);
        this.movesListElement.innerHTML = '';
        
        // Clear previous valid move highlighting
        this.clearValidMoveHighlighting();
        
        // Enable/disable skip button based on current player
        if (this.skipBtn) {
            this.skipBtn.disabled = state.currentPlayer !== 'HUMAN';
        }
        
        if (moves.length === 0) {
            this.movesListElement.innerHTML = '<span class="no-moves">No valid moves</span>';
            return;
        }
        
        // Analyze moves for better display
        const analysis = MoveAnalyzer.analyzeMoves(state, moves);
        
        analysis.forEach((moveAnalysis, index) => {
            const moveElement = document.createElement('div');
            moveElement.className = `move-option ${moveAnalysis.effectiveness}`;
            moveElement.textContent = moveAnalysis.description;
            moveElement.title = `Evaluation change: ${moveAnalysis.evaluationChange > 0 ? '+' : ''}${moveAnalysis.evaluationChange}`;
            
            moveElement.addEventListener('click', () => {
                this.onMoveSelected(moveAnalysis.move);
            });
            
            this.movesListElement.appendChild(moveElement);
        });
        
        // Highlight valid move positions on board
        this.highlightValidMoves(state, moves);
    }

    highlightValidMoves(state, moves) {
        const pos = state.currentPlayer === 'AI' ? state.aiPos : state.humanPos;
        
        moves.forEach(([moveType, direction]) => {
            const [dr, dc] = DIRECTIONS[direction];
            const targetRow = pos[0] + dr;
            const targetCol = pos[1] + dc;
            
            const cell = this.boardElement.querySelector(
                `[data-row="${targetRow}"][data-col="${targetCol}"]`
            );
            
            if (cell) {
                cell.classList.add('cell-valid-move');
                this.validMoveCells.push(cell);
            }
        });
    }

    clearValidMoveHighlighting() {
        this.validMoveCells.forEach(cell => {
            cell.classList.remove('cell-valid-move');
        });
        this.validMoveCells = [];
    }

    updateGameStats(stats) {
        if (this.movesPlayedElement) {
            this.movesPlayedElement.textContent = stats.movesPlayed || 0;
        }
        
        if (this.aiThinkTimeElement) {
            this.aiThinkTimeElement.textContent = (stats.aiThinkTime || 0).toFixed(1) + 's';
        }
        
        if (this.nodesSearchedElement) {
            this.nodesSearchedElement.textContent = (stats.nodesSearched || 0).toLocaleString();
        }
        
        if (this.cacheHitsElement) {
            const hitRate = stats.cacheHitRate || 0;
            this.cacheHitsElement.textContent = (hitRate * 100).toFixed(1) + '%';
        }
    }

    showAIThinking(isThinking, stats = {}) {
        if (!this.aiThinkingElement) return;
        
        if (isThinking) {
            this.aiThinkingElement.classList.remove('hidden');
            
            // Update thinking stats if provided
            const thinkingTimeElement = document.getElementById('thinkingTime');
            const thinkingNodesElement = document.getElementById('thinkingNodes');
            
            if (thinkingTimeElement && stats.searchTime !== undefined) {
                thinkingTimeElement.textContent = (stats.searchTime / 1000).toFixed(1) + 's';
            }
            
            if (thinkingNodesElement && stats.nodesSearched !== undefined) {
                thinkingNodesElement.textContent = stats.nodesSearched.toLocaleString() + ' nodes';
            }
        } else {
            this.aiThinkingElement.classList.add('hidden');
        }
    }

    updateGameMessage(message, type = 'info') {
        if (!this.gameMessageElement) return;
        
        this.gameMessageElement.textContent = message;
        this.gameMessageElement.className = `game-message ${type}`;
    }

    showGameOver(winner, stats) {
        if (!this.gameOverModal) return;
        
        const titleElement = document.getElementById('gameOverTitle');
        const contentElement = document.getElementById('gameOverContent');
        
        // Set title and content based on winner
        if (winner === 'AI') {
            titleElement.textContent = '🤖 BOTWins!';
            titleElement.style.color = 'var(--primary-color)';
            contentElement.innerHTML = `
                <div class="winner-message">
                    <h3>The BOTsuccessfully solved the puzzle!</h3>
                    <p>All boxes have been placed on their goals.</p>
                </div>
            `;
        } else if (winner === 'HUMAN') {
            titleElement.textContent = '👤 Human Wins!';
            titleElement.style.color = 'var(--success-color)';
            contentElement.innerHTML = `
                <div class="winner-message">
                    <h3>Excellent strategy! You've defeated the AI!</h3>
                    <p>The BOTcannot solve the puzzle due to your interference.</p>
                </div>
            `;
        } else {
            titleElement.textContent = '🤝 Draw!';
            titleElement.style.color = 'var(--warning-color)';
            contentElement.innerHTML = `
                <div class="winner-message">
                    <h3>Game ended in a draw</h3>
                    <p>No more moves are possible for either player.</p>
                </div>
            `;
        }
        
        // Show stats
        const statsSummary = document.querySelector('.stats-summary');
        if (statsSummary && stats) {
            statsSummary.innerHTML = `
                <div><strong>Total Moves:</strong> ${stats.movesPlayed || 0}</div>
                <div><strong>BOTThink Time:</strong> ${(stats.aiThinkTime || 0).toFixed(1)}s</div>
                <div><strong>Nodes Searched:</strong> ${(stats.nodesSearched || 0).toLocaleString()}</div>
                <div><strong>Cache Hit Rate:</strong> ${((stats.cacheHitRate || 0) * 100).toFixed(1)}%</div>
            `;
        }
        
        this.showModal('gameOver');
    }

    showModal(modalType) {
        const modals = {
            'settings': this.settingsModal,
            'help': this.helpModal,
            'gameOver': this.gameOverModal
        };
        
        const modal = modals[modalType];
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    closeModal(modal) {
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    // Event handlers
    onNewGame() {
        if (window.gameController) {
            window.gameController.startNewGame();
        }
    }

    onUndo() {
        if (window.gameController) {
            window.gameController.undoMove();
        }
    }

    onHint() {
        if (!this.currentState) return;
        
        const hint = MoveAnalyzer.getBestMoveHint(this.currentState);
        if (hint) {
            this.updateGameMessage(`Hint: ${hint.description}`, 'info');
            
            // Highlight the suggested move
            setTimeout(() => {
                this.updateGameMessage('Your turn to move!', 'info');
            }, 3000);
        } else {
            this.updateGameMessage('No hints available', 'warning');
        }
    }

    onSkip() {
        if (window.gameController) {
            window.gameController.skipHumanTurn();
        }
    }

    onPause() {
        // Toggle pause state
        if (window.gameController) {
            window.gameController.togglePause();
        }
    }

    onKeyPress(event) {
        if (!this.currentState) {
            return;
        }
        
        // Space bar to skip turn (only when it's human's turn)
        if (event.code === 'Space' && this.currentState.currentPlayer === 'HUMAN') {
            event.preventDefault();
            this.onSkip();
            return;
        }
        
        // WASD movement (only when it's human's turn)
        if (this.currentState.currentPlayer !== 'HUMAN') {
            return;
        }
        
        const key = event.key.toUpperCase();
        if (key in WASD_TO_DIRECTION) {
            event.preventDefault();
            const direction = WASD_TO_DIRECTION[key];
            
            if (window.gameController) {
                window.gameController.attemptHumanMove(['MOVE', direction]) || 
                window.gameController.attemptHumanMove(['PUSH', direction]);
            }
        }
    }

    onCellClick(row, col) {
        if (!this.currentState || this.currentState.currentPlayer !== 'HUMAN') {
            return;
        }
        
        const pos = this.currentState.humanPos;
        const dr = row - pos[0];
        const dc = col - pos[1];
        
        // Find matching direction
        for (let i = 0; i < DIRECTIONS.length; i++) {
            const [dirR, dirC] = DIRECTIONS[i];
            if (dirR === dr && dirC === dc) {
                if (window.gameController) {
                    window.gameController.attemptHumanMove(['MOVE', i]) || 
                    window.gameController.attemptHumanMove(['PUSH', i]);
                }
                break;
            }
        }
    }

    onMoveSelected(move) {
        if (window.gameController) {
            window.gameController.attemptHumanMove(move);
        }
    }

    onPlayAgain() {
        this.closeModal(this.gameOverModal);
        this.onNewGame();
    }

    saveSettings() {
        // Get settings values
        this.animationsEnabled = document.getElementById('animationsEnabled')?.checked ?? true;
        this.soundEnabled = document.getElementById('soundEnabled')?.checked ?? true;
        this.showCoordinates = document.getElementById('showCoordinates')?.checked ?? false;
        
        const maxThinkTime = parseInt(document.getElementById('maxThinkTime')?.value) || 5;
        const maxDepth = parseInt(document.getElementById('maxDepth')?.value) || 6;
        
        // Apply settings
        if (window.gameController) {
            window.gameController.updateAISettings(maxThinkTime * 1000, maxDepth);
        }
        
        // Save to localStorage
        const settings = {
            animationsEnabled: this.animationsEnabled,
            soundEnabled: this.soundEnabled,
            showCoordinates: this.showCoordinates,
            maxThinkTime,
            maxDepth
        };
        
        localStorage.setItem('sokobanSettings', JSON.stringify(settings));
        
        this.closeModal(this.settingsModal);
        this.updateGameMessage('Settings saved!', 'success');
        
        // Refresh board if coordinate setting changed
        if (this.currentState) {
            this.updateGameBoard(this.currentState);
        }
    }

    loadSettings() {
        try {
            const settings = JSON.parse(localStorage.getItem('sokobanSettings') || '{}');
            
            this.animationsEnabled = settings.animationsEnabled ?? true;
            this.soundEnabled = settings.soundEnabled ?? true;
            this.showCoordinates = settings.showCoordinates ?? false;
            
            // Update UI elements
            const animationsCheckbox = document.getElementById('animationsEnabled');
            if (animationsCheckbox) animationsCheckbox.checked = this.animationsEnabled;
            
            const soundCheckbox = document.getElementById('soundEnabled');
            if (soundCheckbox) soundCheckbox.checked = this.soundEnabled;
            
            const coordinatesCheckbox = document.getElementById('showCoordinates');
            if (coordinatesCheckbox) coordinatesCheckbox.checked = this.showCoordinates;
            
            const maxThinkTimeSlider = document.getElementById('maxThinkTime');
            if (maxThinkTimeSlider) {
                maxThinkTimeSlider.value = settings.maxThinkTime || 5;
                document.getElementById('maxThinkTimeValue').textContent = (settings.maxThinkTime || 5) + 's';
            }
            
            const maxDepthSlider = document.getElementById('maxDepth');
            if (maxDepthSlider) {
                maxDepthSlider.value = settings.maxDepth || 6;
                document.getElementById('maxDepthValue').textContent = settings.maxDepth || 6;
            }
            
        } catch (error) {
            console.warn('Failed to load settings:', error);
        }
    }

    // Initialize UI with default state
    initialize() {
        this.loadSettings();
        this.updateGameMessage('Welcome to Adversarial Sokoban! Click "New Game" to start.', 'info');
    }
}