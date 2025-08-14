/**
 * Core Sokoban Game Logic - JavaScript Port of Enhanced Python Version
 * Implements adversarial Sokoban with advanced features
 */

// Game Constants
const EMPTY = '.';
const WALL = '#';
const BOX = 'B';
const GOAL = 'G';
const BOX_ON_GOAL = '*';
const AI_PLAYER = 'A';
const HUMAN_PLAYER = 'H';

const DIRECTIONS = [
    [-1, 0],  // UP
    [1, 0],   // DOWN
    [0, -1],  // LEFT
    [0, 1]    // RIGHT
];

const DIRECTION_NAMES = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

const WASD_TO_DIRECTION = {
    'W': 0, 'w': 0,  // UP
    'S': 1, 's': 1,  // DOWN
    'A': 2, 'a': 2,  // LEFT
    'D': 3, 'd': 3   // RIGHT
};

// Performance Constants
const MAX_SEARCH_TIME = 5000; // 5 seconds in milliseconds
const TRANSPOSITION_TABLE_SIZE = 10000; // Smaller for web performance
const DEADLOCK_PENALTY = -50000;
const MOBILITY_WEIGHT = 5;
const CLUSTERING_PENALTY = 10;
const HUNGARIAN_WEIGHT = 100;

/**
 * Transposition Table for caching game positions
 */
class TranspositionTable {
    constructor(maxSize = TRANSPOSITION_TABLE_SIZE) {
        this.table = new Map();
        this.maxSize = maxSize;
    }

    store(stateHash, value, depth, flag) {
        if (this.table.size >= this.maxSize) {
            // Simple LRU: remove oldest entries
            const oldKeys = Array.from(this.table.keys()).slice(0, Math.floor(this.maxSize / 10));
            oldKeys.forEach(key => this.table.delete(key));
        }
        
        this.table.set(stateHash, { value, depth, flag });
    }

    lookup(stateHash, depth, alpha, beta) {
        const entry = this.table.get(stateHash);
        if (!entry) return null;
        
        const { value, cachedDepth, flag } = entry;
        
        if (cachedDepth >= depth) {
            if (flag === 0) return value; // Exact value
            if (flag === 1 && value >= beta) return value; // Lower bound
            if (flag === 2 && value <= alpha) return value; // Upper bound
        }
        
        return null;
    }

    clear() {
        this.table.clear();
    }
}

/**
 * Hungarian Assignment Algorithm (simplified greedy version)
 */
class HungarianAssignment {
    static minCostAssignment(boxes, goals) {
        if (boxes.length === 0 || goals.length === 0) return 0;
        
        // Create cost matrix (Manhattan distances)
        const costs = [];
        for (let i = 0; i < boxes.length; i++) {
            const row = [];
            for (let j = 0; j < goals.length; j++) {
                const dist = Math.abs(boxes[i][0] - goals[j][0]) + Math.abs(boxes[i][1] - goals[j][1]);
                row.push(dist);
            }
            costs.push(row);
        }
        
        // Simple greedy assignment
        const usedGoals = new Set();
        let totalCost = 0;
        
        for (let i = 0; i < boxes.length; i++) {
            let bestCost = Infinity;
            let bestGoal = -1;
            
            for (let j = 0; j < goals.length; j++) {
                if (!usedGoals.has(j) && costs[i][j] < bestCost) {
                    bestCost = costs[i][j];
                    bestGoal = j;
                }
            }
            
            if (bestGoal !== -1) {
                usedGoals.add(bestGoal);
                totalCost += bestCost;
            }
        }
        
        return totalCost;
    }
}

/**
 * Enhanced Sokoban State with optimization features
 */
class EnhancedSokobanState {
    constructor(board, aiPos, humanPos, boxes, goals, currentPlayer = 'AI') {
        this.board = board.map(row => [...row]); // Deep copy
        this.aiPos = [...aiPos];
        this.humanPos = [...humanPos];
        this.boxes = new Set(boxes.map(pos => `${pos[0]},${pos[1]}`));
        this.goals = new Set(goals.map(pos => `${pos[0]},${pos[1]}`));
        this.currentPlayer = currentPlayer;
        this.rows = board.length;
        this.cols = board[0].length;
        this._hash = null;
        this._deadlocks = null;
    }

    copy() {
        const boxesArray = Array.from(this.boxes).map(pos => pos.split(',').map(Number));
        const goalsArray = Array.from(this.goals).map(pos => pos.split(',').map(Number));
        
        return new EnhancedSokobanState(
            this.board,
            this.aiPos,
            this.humanPos,
            boxesArray,
            goalsArray,
            this.currentPlayer
        );
    }

    getHash() {
        if (this._hash === null) {
            const stateStr = `${this.aiPos.join(',')}|${this.humanPos.join(',')}|${Array.from(this.boxes).sort().join(';')}|${this.currentPlayer}`;
            this._hash = this.simpleHash(stateStr);
        }
        return this._hash;
    }

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return hash.toString();
    }

    isValidPosition(row, col) {
        return row >= 0 && row < this.rows && 
               col >= 0 && col < this.cols && 
               this.board[row][col] !== WALL;
    }

    detectDeadlocks() {
        if (this._deadlocks !== null) return this._deadlocks;
        
        const deadlocks = new Set();
        
        for (const boxPosStr of this.boxes) {
            const [row, col] = boxPosStr.split(',').map(Number);
            
            if (this.goals.has(boxPosStr)) continue; // Box on goal is not deadlock
            
            // Corner deadlock detection
            let wallsAround = 0;
            for (const [dr, dc] of DIRECTIONS) {
                const newRow = row + dr;
                const newCol = col + dc;
                if (!this.isValidPosition(newRow, newCol)) {
                    wallsAround++;
                }
            }
            
            // If box is in corner (2+ walls) and not on goal, check for adjacent goals
            if (wallsAround >= 2) {
                let hasAdjacentGoal = false;
                for (const [dr, dc] of DIRECTIONS) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.goals.has(`${newRow},${newCol}`)) {
                        hasAdjacentGoal = true;
                        break;
                    }
                }
                
                if (!hasAdjacentGoal) {
                    deadlocks.add(boxPosStr);
                }
            }
        }
        
        this._deadlocks = deadlocks;
        return deadlocks;
    }

    calculateMobility(player) {
        const startPos = player === 'AI' ? this.aiPos : this.humanPos;
        const visited = new Set();
        const queue = [startPos];
        visited.add(`${startPos[0]},${startPos[1]}`);
        
        while (queue.length > 0) {
            const [row, col] = queue.shift();
            
            for (const [dr, dc] of DIRECTIONS) {
                const newRow = row + dr;
                const newCol = col + dc;
                const posStr = `${newRow},${newCol}`;
                
                if (!visited.has(posStr) &&
                    this.isValidPosition(newRow, newCol) &&
                    !this.boxes.has(posStr)) {
                    
                    visited.add(posStr);
                    queue.push([newRow, newCol]);
                }
            }
        }
        
        return visited.size;
    }

    calculateBoxClustering() {
        if (this.boxes.size <= 1) return 0;
        
        let clusteringScore = 0;
        const boxList = Array.from(this.boxes).map(pos => pos.split(',').map(Number));
        
        for (let i = 0; i < boxList.length; i++) {
            for (let j = i + 1; j < boxList.length; j++) {
                const dist = Math.abs(boxList[i][0] - boxList[j][0]) + Math.abs(boxList[i][1] - boxList[j][1]);
                if (dist <= 2) { // Adjacent or one space apart
                    clusteringScore++;
                }
            }
        }
        
        return clusteringScore;
    }

    isTerminal() {
        // Check if all boxes are on goals
        for (const boxPos of this.boxes) {
            if (!this.goals.has(boxPos)) {
                break;
            }
        }
        // If we get here without breaking, BOTwins
        if (Array.from(this.boxes).every(pos => this.goals.has(pos))) {
            return { isTerminal: true, winner: 'AI' };
        }
        
        // Check for deadlocks
        const deadlocks = this.detectDeadlocks();
        if (deadlocks.size > 0) {
            return { isTerminal: true, winner: 'HUMAN' };
        }
        
        // Check if no moves available
        if (this.getValidMoves('AI').length === 0 && this.getValidMoves('HUMAN').length === 0) {
            return { isTerminal: true, winner: 'DRAW' };
        }
        
        return { isTerminal: false, winner: '' };
    }

    getValidMoves(player) {
        const moves = [];
        const pos = player === 'AI' ? this.aiPos : this.humanPos;
        const otherPos = player === 'AI' ? this.humanPos : this.aiPos;
        const [row, col] = pos;
        
        for (let i = 0; i < DIRECTIONS.length; i++) {
            const [dr, dc] = DIRECTIONS[i];
            const newRow = row + dr;
            const newCol = col + dc;
            
            if (!this.isValidPosition(newRow, newCol)) continue;
            
            // Can't move to other player's position
            if (newRow === otherPos[0] && newCol === otherPos[1]) continue;
            
            const newPosStr = `${newRow},${newCol}`;
            
            if (this.boxes.has(newPosStr)) {
                // Try to push box
                const pushRow = newRow + dr;
                const pushCol = newCol + dc;
                const pushPosStr = `${pushRow},${pushCol}`;
                
                if (this.isValidPosition(pushRow, pushCol) &&
                    !this.boxes.has(pushPosStr) &&
                    !(pushRow === otherPos[0] && pushCol === otherPos[1])) {
                    moves.push(['PUSH', i]);
                }
            } else {
                moves.push(['MOVE', i]);
            }
        }
        
        return moves;
    }

    applyMove(move) {
        const newState = this.copy();
        const [moveType, direction] = move;
        const [dr, dc] = DIRECTIONS[direction];
        
        const currentPos = newState.currentPlayer === 'AI' ? newState.aiPos : newState.humanPos;
        const [row, col] = currentPos;
        const newRow = row + dr;
        const newCol = col + dc;
        
        if (moveType === 'PUSH') {
            const boxPosStr = `${newRow},${newCol}`;
            const pushRow = newRow + dr;
            const pushCol = newCol + dc;
            const pushPosStr = `${pushRow},${pushCol}`;
            
            newState.boxes.delete(boxPosStr);
            newState.boxes.add(pushPosStr);
        }
        
        if (newState.currentPlayer === 'AI') {
            newState.aiPos = [newRow, newCol];
            newState.currentPlayer = 'HUMAN';
        } else {
            newState.humanPos = [newRow, newCol];
            newState.currentPlayer = 'AI';
        }
        
        // Reset cached values
        newState._hash = null;
        newState._deadlocks = null;
        
        return newState;
    }

    evaluate() {
        let score = 0;
        
        // Convert sets to arrays for Hungarian algorithm
        const boxesArray = Array.from(this.boxes).map(pos => pos.split(',').map(Number));
        const goalsArray = Array.from(this.goals).map(pos => pos.split(',').map(Number));
        
        // Hungarian algorithm for optimal assignment
        const unmatchedBoxes = boxesArray.filter(box => !this.goals.has(`${box[0]},${box[1]}`));
        const unmatchedGoals = goalsArray.filter(goal => !this.boxes.has(`${goal[0]},${goal[1]}`));
        
        if (unmatchedBoxes.length > 0 && unmatchedGoals.length > 0) {
            const hungarianCost = HungarianAssignment.minCostAssignment(unmatchedBoxes, unmatchedGoals);
            score -= hungarianCost * HUNGARIAN_WEIGHT;
        }
        
        // Boxes on goals bonus
        let boxesOnGoals = 0;
        for (const boxPos of this.boxes) {
            if (this.goals.has(boxPos)) {
                boxesOnGoals++;
            }
        }
        score += boxesOnGoals * 1000;
        
        // Deadlock detection penalty
        const deadlocks = this.detectDeadlocks();
        score += deadlocks.size * DEADLOCK_PENALTY;
        
        // Player mobility
        const aiMobility = this.calculateMobility('AI');
        const humanMobility = this.calculateMobility('HUMAN');
        score += (aiMobility - humanMobility) * MOBILITY_WEIGHT;
        
        // Box clustering penalty
        const clustering = this.calculateBoxClustering();
        score -= clustering * CLUSTERING_PENALTY;
        
        return score;
    }

    // Utility method to create display board
    createDisplayBoard() {
        const display = this.board.map(row => [...row]);
        
        // Place goals
        for (const goalPos of this.goals) {
            const [row, col] = goalPos.split(',').map(Number);
            if (display[row][col] === EMPTY) {
                display[row][col] = GOAL;
            }
        }
        
        // Place boxes
        for (const boxPos of this.boxes) {
            const [row, col] = boxPos.split(',').map(Number);
            if (this.goals.has(boxPos)) {
                display[row][col] = BOX_ON_GOAL;
            } else {
                display[row][col] = BOX;
            }
        }
        
        // Place players (only if not on boxes)
        const [aiRow, aiCol] = this.aiPos;
        if (!this.boxes.has(`${aiRow},${aiCol}`)) {
            display[aiRow][aiCol] = AI_PLAYER;
        }
        
        const [humanRow, humanCol] = this.humanPos;
        if (!this.boxes.has(`${humanRow},${humanCol}`)) {
            display[humanRow][humanCol] = HUMAN_PLAYER;
        }
        
        return display;
    }
}

/**
 * Level Generator for creating complex test levels
 */
class LevelGenerator {
    static createMazeLevel(size = [8, 8], numBoxes = 3) {
        const [rows, cols] = size;
        
        // Create board with walls around perimeter
        const board = [];
        for (let r = 0; r < rows; r++) {
            const row = [];
            for (let c = 0; c < cols; c++) {
                if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
                    row.push(WALL);
                } else {
                    row.push(EMPTY);
                }
            }
            board.push(row);
        }
        
        // Add some internal walls for complexity
        for (let r = 2; r < rows - 2; r += 3) {
            for (let c = 2; c < cols - 2; c += 3) {
                board[r][c] = WALL;
            }
        }
        
        // Place goals in corners and strategic positions
        const goals = [];
        const goalPositions = [
            [1, 1], [1, cols - 2], [rows - 2, 1], [rows - 2, cols - 2]
        ];
        
        for (let i = 0; i < Math.min(numBoxes, goalPositions.length); i++) {
            goals.push(goalPositions[i]);
        }
        
        // Place boxes in center area
        const boxes = [];
        const centerR = Math.floor(rows / 2);
        const centerC = Math.floor(cols / 2);
        const boxPositions = [
            [centerR, centerC], [centerR - 1, centerC], [centerR, centerC - 1],
            [centerR + 1, centerC], [centerR, centerC + 1]
        ];
        
        let boxCount = 0;
        for (const pos of boxPositions) {
            if (boxCount >= numBoxes) break;
            if (board[pos[0]][pos[1]] === EMPTY) {
                boxes.push(pos);
                boxCount++;
            }
        }
        
        // Place players
        const aiPos = [rows - 2, centerC];
        const humanPos = [1, centerC];
        
        return new EnhancedSokobanState(board, aiPos, humanPos, boxes, goals, 'AI');
    }

    static createSimpleLevel(size = [6, 6], numBoxes = 2) {
        const [rows, cols] = size;
        
        // Create simple board
        const board = [];
        for (let r = 0; r < rows; r++) {
            const row = [];
            for (let c = 0; c < cols; c++) {
                if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
                    row.push(WALL);
                } else {
                    row.push(EMPTY);
                }
            }
            board.push(row);
        }
        
        // Simple goal and box placement
        const goals = [[1, 1], [1, 2]].slice(0, numBoxes);
        const boxes = [[3, 2], [3, 3]].slice(0, numBoxes);
        
        const aiPos = [rows - 2, Math.floor(cols / 2)];
        const humanPos = [1, Math.floor(cols / 2)];
        
        return new EnhancedSokobanState(board, aiPos, humanPos, boxes, goals, 'AI');
    }
}