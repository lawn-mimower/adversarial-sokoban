/**
 * Enhanced Minimax BOTAgent with Alpha-Beta Pruning and Optimizations
 * JavaScript port of the enhanced Python BOTagent
 */

class EnhancedMinimaxAgent {
    constructor(maxTime = MAX_SEARCH_TIME, maxDepth = 6) {
        this.maxTime = maxTime; // in milliseconds
        this.maxDepth = maxDepth;
        this.transpositionTable = new TranspositionTable();
        this.nodesSearched = 0;
        this.cacheHits = 0;
        this.startTime = 0;
        this.isThinking = false;
    }

    async getBestMove(state) {
        this.startTime = Date.now();
        this.nodesSearched = 0;
        this.cacheHits = 0;
        this.isThinking = true;
        
        let bestMove = null;
        
        try {
            // Iterative deepening
            for (let depth = 1; depth <= this.maxDepth; depth++) {
                if (Date.now() - this.startTime > this.maxTime * 0.8) {
                    break;
                }
                
                const result = await this.alphaBeta(state, depth, -Infinity, Infinity, true);
                if (result.move !== null) {
                    bestMove = result.move;
                }
                
                // Allow UI to update during search
                if (depth % 2 === 0) {
                    await this.sleep(1);
                }
            }
        } catch (error) {
            console.warn('Search interrupted:', error.message);
        }
        
        this.isThinking = false;
        return bestMove;
    }

    async alphaBeta(state, depth, alpha, beta, maximizingPlayer) {
        // Time check
        if (Date.now() - this.startTime > this.maxTime) {
            throw new Error("Search time exceeded");
        }
        
        this.nodesSearched++;
        
        // Check transposition table
        const stateHash = state.getHash();
        const cachedValue = this.transpositionTable.lookup(stateHash, depth, alpha, beta);
        if (cachedValue !== null) {
            this.cacheHits++;
            return { value: cachedValue, move: null };
        }
        
        // Terminal check
        const terminal = state.isTerminal();
        if (terminal.isTerminal) {
            let value;
            if (terminal.winner === 'AI') {
                value = 10000 + depth; // Prefer quicker wins
            } else if (terminal.winner === 'HUMAN') {
                value = -10000 - depth; // Prefer longer losses
            } else {
                value = 0;
            }
            
            this.transpositionTable.store(stateHash, value, depth, 0);
            return { value, move: null };
        }
        
        // Depth limit check
        if (depth === 0) {
            const value = state.evaluate();
            this.transpositionTable.store(stateHash, value, depth, 0);
            return { value, move: null };
        }
        
        // Get and order moves
        const player = maximizingPlayer ? 'AI' : 'HUMAN';
        const moves = this.orderMoves(state, state.getValidMoves(player));
        
        if (moves.length === 0) {
            const value = state.evaluate();
            this.transpositionTable.store(stateHash, value, depth, 0);
            return { value, move: null };
        }
        
        let bestMove = null;
        const originalAlpha = alpha;
        
        if (maximizingPlayer) {
            let maxEval = -Infinity;
            
            for (const move of moves) {
                const newState = state.applyMove(move);
                const result = await this.alphaBeta(newState, depth - 1, alpha, beta, false);
                const evalScore = result.value;
                
                if (evalScore > maxEval) {
                    maxEval = evalScore;
                    bestMove = move;
                }
                
                alpha = Math.max(alpha, evalScore);
                if (beta <= alpha) {
                    break; // Beta cutoff
                }
                
                // Allow UI updates during long searches
                if (this.nodesSearched % 100 === 0) {
                    await this.sleep(0);
                }
            }
            
            // Store in transposition table
            let flag;
            if (maxEval <= originalAlpha) {
                flag = 2; // Upper bound
            } else if (maxEval >= beta) {
                flag = 1; // Lower bound
            } else {
                flag = 0; // Exact
            }
            
            this.transpositionTable.store(stateHash, maxEval, depth, flag);
            return { value: maxEval, move: bestMove };
            
        } else {
            let minEval = Infinity;
            
            for (const move of moves) {
                const newState = state.applyMove(move);
                const result = await this.alphaBeta(newState, depth - 1, alpha, beta, true);
                const evalScore = result.value;
                
                if (evalScore < minEval) {
                    minEval = evalScore;
                    bestMove = move;
                }
                
                beta = Math.min(beta, evalScore);
                if (beta <= alpha) {
                    break; // Alpha cutoff
                }
                
                // Allow UI updates during long searches
                if (this.nodesSearched % 100 === 0) {
                    await this.sleep(0);
                }
            }
            
            // Store in transposition table
            let flag;
            if (minEval <= originalAlpha) {
                flag = 2; // Upper bound
            } else if (minEval >= beta) {
                flag = 1; // Lower bound
            } else {
                flag = 0; // Exact
            }
            
            this.transpositionTable.store(stateHash, minEval, depth, flag);
            return { value: minEval, move: bestMove };
        }
    }

    orderMoves(state, moves) {
        if (moves.length === 0) return moves;
        
        // Simple move ordering: prioritize pushes and moves toward goals
        const moveScores = moves.map(move => {
            const [moveType, direction] = move;
            let priority = 0;
            
            // Pushes are generally more important
            if (moveType === 'PUSH') {
                priority += 10;
            }
            
            // Moves toward goals are better
            const pos = state.currentPlayer === 'AI' ? state.aiPos : state.humanPos;
            const [dr, dc] = DIRECTIONS[direction];
            const newPos = [pos[0] + dr, pos[1] + dc];
            
            // Distance to nearest goal
            if (state.goals.size > 0) {
                const goalsArray = Array.from(state.goals).map(pos => pos.split(',').map(Number));
                const minDist = Math.min(...goalsArray.map(goal => 
                    Math.abs(newPos[0] - goal[0]) + Math.abs(newPos[1] - goal[1])
                ));
                priority -= minDist;
            }
            
            return { move, priority };
        });
        
        // Sort by priority (highest first)
        moveScores.sort((a, b) => b.priority - a.priority);
        return moveScores.map(item => item.move);
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Get search statistics
    getStats() {
        return {
            nodesSearched: this.nodesSearched,
            cacheHits: this.cacheHits,
            cacheHitRate: this.nodesSearched > 0 ? (this.cacheHits / this.nodesSearched) : 0,
            searchTime: Date.now() - this.startTime,
            isThinking: this.isThinking
        };
    }

    // Reset the agent state
    reset() {
        this.transpositionTable.clear();
        this.nodesSearched = 0;
        this.cacheHits = 0;
        this.isThinking = false;
    }

    // Update settings
    updateSettings(maxTime, maxDepth) {
        this.maxTime = maxTime;
        this.maxDepth = maxDepth;
    }
}

/**
 * Move Analysis Helper for providing hints and move evaluation
 */
class MoveAnalyzer {
    static analyzeMoves(state, moves) {
        const analysis = [];
        
        for (const move of moves) {
            const [moveType, direction] = move;
            const directionName = DIRECTION_NAMES[direction];
            const newState = state.applyMove(move);
            const evaluation = newState.evaluate();
            
            let description = `${moveType} ${directionName}`;
            let effectiveness = 'neutral';
            
            // Analyze move effectiveness
            if (moveType === 'PUSH') {
                // Check if push brings box closer to goal
                const pos = state.currentPlayer === 'AI' ? state.aiPos : state.humanPos;
                const [dr, dc] = DIRECTIONS[direction];
                const boxPos = [pos[0] + dr, pos[1] + dc];
                const pushPos = [pos[0] + 2*dr, pos[1] + 2*dc];
                
                // Check if pushing to a goal
                if (state.goals.has(`${pushPos[0]},${pushPos[1]}`)) {
                    effectiveness = 'excellent';
                    description += ' (pushes box to goal!)';
                } else {
                    // Check if getting closer to any goal
                    const goalsArray = Array.from(state.goals).map(pos => pos.split(',').map(Number));
                    const currentDist = Math.min(...goalsArray.map(goal => 
                        Math.abs(boxPos[0] - goal[0]) + Math.abs(boxPos[1] - goal[1])
                    ));
                    const newDist = Math.min(...goalsArray.map(goal => 
                        Math.abs(pushPos[0] - goal[0]) + Math.abs(pushPos[1] - goal[1])
                    ));
                    
                    if (newDist < currentDist) {
                        effectiveness = 'good';
                        description += ' (closer to goal)';
                    } else if (newDist > currentDist) {
                        effectiveness = 'poor';
                        description += ' (farther from goal)';
                    }
                }
                
                // Check for deadlock creation
                const deadlocks = newState.detectDeadlocks();
                if (deadlocks.size > state.detectDeadlocks().size) {
                    effectiveness = state.currentPlayer === 'HUMAN' ? 'excellent' : 'terrible';
                    description += ' (creates deadlock!)';
                }
            }
            
            analysis.push({
                move,
                moveType,
                direction,
                directionName,
                description,
                effectiveness,
                evaluation,
                evaluationChange: evaluation - state.evaluate()
            });
        }
        
        // Sort by effectiveness and evaluation
        const effectivenessOrder = { excellent: 3, good: 2, neutral: 1, poor: 0, terrible: -1 };
        analysis.sort((a, b) => {
            const effDiff = effectivenessOrder[b.effectiveness] - effectivenessOrder[a.effectiveness];
            if (effDiff !== 0) return effDiff;
            
            // For AI, higher evaluation is better; for Human, lower is better
            if (state.currentPlayer === 'AI') {
                return b.evaluationChange - a.evaluationChange;
            } else {
                return a.evaluationChange - b.evaluationChange;
            }
        });
        
        return analysis;
    }

    static getBestMoveHint(state) {
        const moves = state.getValidMoves(state.currentPlayer);
        if (moves.length === 0) return null;
        
        const analysis = this.analyzeMoves(state, moves);
        return analysis[0];
    }

    static getStrategicAdvice(state) {
        const advice = [];
        
        // Analyze current situation
        const deadlocks = state.detectDeadlocks();
        const aiMobility = state.calculateMobility('AI');
        const humanMobility = state.calculateMobility('HUMAN');
        const boxesOnGoals = Array.from(state.boxes).filter(pos => state.goals.has(pos)).length;
        const totalBoxes = state.boxes.size;
        
        if (state.currentPlayer === 'AI') {
            if (boxesOnGoals > totalBoxes / 2) {
                advice.push("You're doing well! Focus on the remaining boxes.");
            }
            
            if (deadlocks.size > 0) {
                advice.push("Warning: Some boxes are in deadlock positions!");
            }
            
            if (aiMobility < humanMobility) {
                advice.push("Consider moves that increase your mobility.");
            }
            
            advice.push("Look for opportunities to push boxes toward goals.");
        } else {
            advice.push("Try to create deadlocks by pushing boxes into corners.");
            advice.push("Block the AI's access to boxes and goals.");
            
            if (humanMobility > aiMobility) {
                advice.push("Good! You have better mobility than the AI.");
            }
            
            if (boxesOnGoals === 0) {
                advice.push("Prevent any boxes from reaching goals.");
            }
        }
        
        return advice;
    }
}