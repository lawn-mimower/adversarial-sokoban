import copy
import time
import hashlib
from typing import List, Tuple, Optional, Dict, Set
from collections import defaultdict
import heapq

EMPTY = '.'
WALL = '#'
BOX = 'B'
GOAL = 'G'
BOX_ON_GOAL = '*'
AI_PLAYER = 'A'
HUMAN_PLAYER = 'H'

DIRECTIONS = [(-1, 0), (1, 0), (0, -1), (0, 1)]  # UP, DOWN, LEFT, RIGHT
DIRECTION_NAMES = ['UP', 'DOWN', 'LEFT', 'RIGHT']

# WASD mapping to direction indices
WASD_TO_DIRECTION = {
    'W': 0, 'w': 0,  # UP
    'S': 1, 's': 1,  # DOWN  
    'A': 2, 'a': 2,  # LEFT
    'D': 3, 'd': 3   # RIGHT
}
WASD_KEYS = ['W', 'S', 'A', 'D']

# Performance and evaluation constants
MAX_SEARCH_TIME = 5.0  # Maximum search time in seconds
TRANSPOSITION_TABLE_SIZE = 1000000
DEADLOCK_PENALTY = -50000
MOBILITY_WEIGHT = 5
CLUSTERING_PENALTY = 10
HUNGARIAN_WEIGHT = 100

class TranspositionTable:
    """Caches evaluated positions to avoid redundant computation"""
    
    def __init__(self, max_size: int = TRANSPOSITION_TABLE_SIZE):
        self.table: Dict[str, Tuple[int, int, int]] = {}  # hash -> (value, depth, flag)
        self.max_size = max_size
        
    def store(self, state_hash: str, value: int, depth: int, flag: int):
        """Store evaluation result. Flag: 0=exact, 1=lower_bound, 2=upper_bound"""
        if len(self.table) >= self.max_size:
            # Simple LRU: remove oldest entries
            old_keys = list(self.table.keys())[:len(self.table)//10]
            for key in old_keys:
                del self.table[key]
        
        self.table[state_hash] = (value, depth, flag)
    
    def lookup(self, state_hash: str, depth: int, alpha: int, beta: int) -> Optional[int]:
        """Lookup cached evaluation if applicable"""
        if state_hash not in self.table:
            return None
        
        value, cached_depth, flag = self.table[state_hash]
        
        if cached_depth >= depth:
            if flag == 0:  # Exact value
                return value
            elif flag == 1 and value >= beta:  # Lower bound
                return value
            elif flag == 2 and value <= alpha:  # Upper bound
                return value
        
        return None

class HungarianAssignment:
    """Hungarian algorithm for optimal box-goal assignment"""
    
    @staticmethod
    def min_cost_assignment(boxes: Set[Tuple[int, int]], goals: Set[Tuple[int, int]]) -> int:
        """Calculate minimum cost assignment using simplified Hungarian algorithm"""
        if not boxes or not goals:
            return 0
        
        box_list = list(boxes)
        goal_list = list(goals)
        
        # Create cost matrix (Manhattan distances)
        costs = []
        for box in box_list:
            row = []
            for goal in goal_list:
                dist = abs(box[0] - goal[0]) + abs(box[1] - goal[1])
                row.append(dist)
            costs.append(row)
        
        # Simple greedy assignment for performance (not optimal but fast)
        used_goals = set()
        total_cost = 0
        
        for i, box in enumerate(box_list):
            best_cost = float('inf')
            best_goal = None
            
            for j, goal in enumerate(goal_list):
                if j not in used_goals and costs[i][j] < best_cost:
                    best_cost = costs[i][j]
                    best_goal = j
            
            if best_goal is not None:
                used_goals.add(best_goal)
                total_cost += best_cost
        
        return total_cost

class EnhancedSokobanState:
    """Enhanced state representation with performance optimizations"""
    
    def __init__(self, board: List[List[str]], ai_pos: Tuple[int, int], 
                 human_pos: Tuple[int, int], boxes: Set[Tuple[int, int]], 
                 goals: Set[Tuple[int, int]], current_player: str = 'AI'):
        self.board = board
        self.ai_pos = ai_pos
        self.human_pos = human_pos
        self.boxes = boxes
        self.goals = goals
        self.current_player = current_player
        self.rows = len(board)
        self.cols = len(board[0])
        self._hash = None
        self._deadlocks = None
    
    def copy(self):
        return EnhancedSokobanState(
            copy.deepcopy(self.board),
            self.ai_pos,
            self.human_pos,
            self.boxes.copy(),
            self.goals.copy(),
            self.current_player
        )
    
    def get_hash(self) -> str:
        """Compressed state hash for transposition table"""
        if self._hash is None:
            state_str = f"{self.ai_pos}|{self.human_pos}|{sorted(self.boxes)}|{self.current_player}"
            self._hash = hashlib.md5(state_str.encode()).hexdigest()
        return self._hash
    
    def is_valid_position(self, row: int, col: int) -> bool:
        return (0 <= row < self.rows and 
                0 <= col < self.cols and 
                self.board[row][col] != WALL)
    
    def detect_deadlocks(self) -> Set[Tuple[int, int]]:
        """Detect boxes in deadlock positions (corners, unreachable)"""
        if self._deadlocks is not None:
            return self._deadlocks
        
        deadlocks = set()
        
        for box in self.boxes:
            if box in self.goals:
                continue  # Box on goal is not deadlock
            
            row, col = box
            
            # Corner deadlock detection
            walls_around = 0
            for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                new_row, new_col = row + dr, col + dc
                if not self.is_valid_position(new_row, new_col):
                    walls_around += 1
            
            # If box is in corner (2+ walls) and not on goal, it's deadlock
            if walls_around >= 2:
                # Check if there's a goal adjacent to walls
                has_adjacent_goal = False
                for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    new_row, new_col = row + dr, col + dc
                    if (new_row, new_col) in self.goals:
                        has_adjacent_goal = True
                        break
                
                if not has_adjacent_goal:
                    deadlocks.add(box)
        
        self._deadlocks = deadlocks
        return deadlocks
    
    def calculate_mobility(self, player: str) -> int:
        """Calculate player mobility (number of accessible positions)"""
        if player == 'AI':
            start_pos = self.ai_pos
        else:
            start_pos = self.human_pos
        
        visited = set()
        queue = [start_pos]
        visited.add(start_pos)
        
        while queue:
            row, col = queue.pop(0)
            
            for dr, dc in DIRECTIONS:
                new_row, new_col = row + dr, col + dc
                
                if ((new_row, new_col) not in visited and
                    self.is_valid_position(new_row, new_col) and
                    (new_row, new_col) not in self.boxes):
                    
                    visited.add((new_row, new_col))
                    queue.append((new_row, new_col))
        
        return len(visited)
    
    def calculate_box_clustering(self) -> int:
        """Calculate penalty for box clustering"""
        if len(self.boxes) <= 1:
            return 0
        
        clustering_score = 0
        box_list = list(self.boxes)
        
        for i, box1 in enumerate(box_list):
            for j, box2 in enumerate(box_list[i+1:], i+1):
                dist = abs(box1[0] - box2[0]) + abs(box1[1] - box2[1])
                if dist <= 2:  # Adjacent or one space apart
                    clustering_score += 1
        
        return clustering_score
    
    def is_terminal(self) -> Tuple[bool, str]:
        if self.boxes <= self.goals:
            return True, 'AI'
        
        # Check for deadlocks
        deadlocks = self.detect_deadlocks()
        if deadlocks:
            return True, 'HUMAN'
        
        if not self.get_valid_moves('AI') and not self.get_valid_moves('HUMAN'):
            return True, 'DRAW'
        
        return False, ''
    
    def get_valid_moves(self, player: str) -> List[Tuple[str, int]]:
        moves = []
        
        if player == 'AI':
            pos = self.ai_pos
        else:
            pos = self.human_pos
        
        row, col = pos
        
        for i, (dr, dc) in enumerate(DIRECTIONS):
            new_row, new_col = row + dr, col + dc
            
            if not self.is_valid_position(new_row, new_col):
                continue
            
            if (new_row, new_col) == (self.human_pos if player == 'AI' else self.ai_pos):
                continue
            
            if (new_row, new_col) in self.boxes:
                push_row, push_col = new_row + dr, new_col + dc
                
                if (self.is_valid_position(push_row, push_col) and 
                    (push_row, push_col) not in self.boxes and
                    (push_row, push_col) != (self.human_pos if player == 'AI' else self.ai_pos)):
                    moves.append(('PUSH', i))
            else:
                moves.append(('MOVE', i))
        
        return moves
    
    def apply_move(self, move: Tuple[str, int]) -> 'EnhancedSokobanState':
        new_state = self.copy()
        move_type, direction = move
        dr, dc = DIRECTIONS[direction]
        
        if new_state.current_player == 'AI':
            current_pos = new_state.ai_pos
        else:
            current_pos = new_state.human_pos
        
        row, col = current_pos
        new_row, new_col = row + dr, col + dc
        
        if move_type == 'PUSH':
            box_pos = (new_row, new_col)
            push_row, push_col = new_row + dr, new_col + dc
            
            new_state.boxes.remove(box_pos)
            new_state.boxes.add((push_row, push_col))
        
        if new_state.current_player == 'AI':
            new_state.ai_pos = (new_row, new_col)
        else:
            new_state.human_pos = (new_row, new_col)
        
        new_state.current_player = 'HUMAN' if new_state.current_player == 'AI' else 'AI'
        return new_state
    
    def evaluate(self) -> int:
        """Enhanced multi-factor evaluation function"""
        score = 0
        
        # Hungarian algorithm for optimal assignment
        unmatched_boxes = self.boxes - self.goals
        unmatched_goals = self.goals - self.boxes
        
        if unmatched_boxes and unmatched_goals:
            hungarian_cost = HungarianAssignment.min_cost_assignment(unmatched_boxes, unmatched_goals)
            score -= hungarian_cost * HUNGARIAN_WEIGHT
        
        # Boxes on goals bonus
        boxes_on_goals = len(self.boxes & self.goals)
        score += boxes_on_goals * 1000
        
        # Deadlock detection penalty
        deadlocks = self.detect_deadlocks()
        score += len(deadlocks) * DEADLOCK_PENALTY
        
        # Player mobility
        ai_mobility = self.calculate_mobility('AI')
        human_mobility = self.calculate_mobility('HUMAN')
        score += (ai_mobility - human_mobility) * MOBILITY_WEIGHT
        
        # Box clustering penalty
        clustering = self.calculate_box_clustering()
        score -= clustering * CLUSTERING_PENALTY
        
        return score

class EnhancedMinimaxAgent:
    """Enhanced minimax with alpha-beta pruning, transposition tables, and iterative deepening"""
    
    def __init__(self, max_time: float = MAX_SEARCH_TIME):
        self.max_time = max_time
        self.transposition_table = TranspositionTable()
        self.nodes_searched = 0
        self.cache_hits = 0
        self.start_time = 0
    
    def get_best_move(self, state: EnhancedSokobanState) -> Optional[Tuple[str, int]]:
        """Get best move using iterative deepening"""
        self.start_time = time.time()
        self.nodes_searched = 0
        self.cache_hits = 0
        
        best_move = None
        
        # Iterative deepening
        for depth in range(1, 9):  # Try depths 1-8
            if time.time() - self.start_time > self.max_time * 0.8:
                break
            
            try:
                _, move = self.alpha_beta(state, depth, float('-inf'), float('inf'), True)
                if move is not None:
                    best_move = move
            except TimeoutError:
                break
        
        return best_move
    
    def alpha_beta(self, state: EnhancedSokobanState, depth: int, alpha: int, beta: int, 
                   maximizing_player: bool) -> Tuple[int, Optional[Tuple[str, int]]]:
        """Alpha-beta pruning with transposition table"""
        
        # Time check
        if time.time() - self.start_time > self.max_time:
            raise TimeoutError("Search time exceeded")
        
        self.nodes_searched += 1
        
        # Check transposition table
        state_hash = state.get_hash()
        cached_value = self.transposition_table.lookup(state_hash, depth, alpha, beta)
        if cached_value is not None:
            self.cache_hits += 1
            return cached_value, None
        
        # Terminal check
        is_terminal, winner = state.is_terminal()
        if is_terminal:
            if winner == 'AI':
                value = 10000 + depth  # Prefer quicker wins
            elif winner == 'HUMAN':
                value = -10000 - depth  # Prefer longer losses
            else:
                value = 0
            self.transposition_table.store(state_hash, value, depth, 0)
            return value, None
        
        # Depth limit check
        if depth == 0:
            value = state.evaluate()
            self.transposition_table.store(state_hash, value, depth, 0)
            return value, None
        
        # Get and order moves
        player = 'AI' if maximizing_player else 'HUMAN'
        moves = self.order_moves(state, state.get_valid_moves(player))
        
        if not moves:
            value = state.evaluate()
            self.transposition_table.store(state_hash, value, depth, 0)
            return value, None
        
        best_move = None
        original_alpha = alpha
        
        if maximizing_player:
            max_eval = float('-inf')
            for move in moves:
                new_state = state.apply_move(move)
                eval_score, _ = self.alpha_beta(new_state, depth - 1, alpha, beta, False)
                
                if eval_score > max_eval:
                    max_eval = eval_score
                    best_move = move
                
                alpha = max(alpha, eval_score)
                if beta <= alpha:
                    break  # Beta cutoff
            
            # Store in transposition table
            if max_eval <= original_alpha:
                flag = 2  # Upper bound
            elif max_eval >= beta:
                flag = 1  # Lower bound
            else:
                flag = 0  # Exact
            
            self.transposition_table.store(state_hash, max_eval, depth, flag)
            return max_eval, best_move
        
        else:
            min_eval = float('inf')
            for move in moves:
                new_state = state.apply_move(move)
                eval_score, _ = self.alpha_beta(new_state, depth - 1, alpha, beta, True)
                
                if eval_score < min_eval:
                    min_eval = eval_score
                    best_move = move
                
                beta = min(beta, eval_score)
                if beta <= alpha:
                    break  # Alpha cutoff
            
            # Store in transposition table
            if min_eval <= original_alpha:
                flag = 2  # Upper bound
            elif min_eval >= beta:
                flag = 1  # Lower bound
            else:
                flag = 0  # Exact
            
            self.transposition_table.store(state_hash, min_eval, depth, flag)
            return min_eval, best_move
    
    def order_moves(self, state: EnhancedSokobanState, moves: List[Tuple[str, int]]) -> List[Tuple[str, int]]:
        """Order moves for better alpha-beta pruning"""
        if not moves:
            return moves
        
        # Simple move ordering: prioritize pushes and moves toward goals
        def move_priority(move):
            move_type, direction = move
            priority = 0
            
            # Pushes are generally more important
            if move_type == 'PUSH':
                priority += 10
            
            # Moves toward goals are better
            if state.current_player == 'AI':
                pos = state.ai_pos
            else:
                pos = state.human_pos
            
            dr, dc = DIRECTIONS[direction]
            new_pos = (pos[0] + dr, pos[1] + dc)
            
            # Distance to nearest goal
            if state.goals:
                min_dist = min(abs(new_pos[0] - goal[0]) + abs(new_pos[1] - goal[1]) 
                             for goal in state.goals)
                priority -= min_dist
            
            return priority
        
        return sorted(moves, key=move_priority, reverse=True)

class EnhancedSokobanGame:
    """Enhanced game with performance optimizations and complex levels"""
    
    def __init__(self, max_search_time: float = MAX_SEARCH_TIME):
        self.state = None
        self.ai_agent = EnhancedMinimaxAgent(max_search_time)
        self.game_stats = {
            'moves_played': 0,
            'ai_thinking_time': 0,
            'nodes_searched': 0,
            'cache_hits': 0
        }
    
    def clear_screen(self):
        import os
        os.system('cls' if os.name == 'nt' else 'clear')
    
    def get_wasd_move(self, valid_moves: List[Tuple[str, int]]) -> Optional[Tuple[str, int]]:
        """Convert WASD input to a valid move if possible."""
        key = input("Enter direction (WASD): ").strip()
        
        if not key:
            return None
            
        if key not in WASD_TO_DIRECTION:
            print(f"Invalid key '{key}'! Use W(up), A(left), S(down), D(right)")
            return None
        
        direction_index = WASD_TO_DIRECTION[key]
        
        for move_type, move_direction in valid_moves:
            if move_direction == direction_index:
                return (move_type, move_direction)
        
        direction_name = DIRECTION_NAMES[direction_index]
        print(f"No valid move in direction {direction_name} ({key})")
        return None
    
    def create_complex_level(self, size: Tuple[int, int] = (8, 8), num_boxes: int = 3) -> EnhancedSokobanState:
        """Create complex test level for performance testing"""
        rows, cols = size
        
        # Create board with walls around perimeter
        board = [[WALL if r == 0 or r == rows-1 or c == 0 or c == cols-1 else EMPTY 
                 for c in range(cols)] for r in range(rows)]
        
        # Add some internal walls for complexity
        for r in range(2, rows-2, 3):
            for c in range(2, cols-2, 3):
                board[r][c] = WALL
        
        # Place goals in corners and strategic positions
        goals = set()
        goal_positions = [(1, 1), (1, cols-2), (rows-2, 1), (rows-2, cols-2)]
        for i, pos in enumerate(goal_positions[:num_boxes]):
            goals.add(pos)
        
        # Place boxes in center area
        boxes = set()
        center_r, center_c = rows // 2, cols // 2
        box_positions = [(center_r, center_c), (center_r-1, center_c), (center_r, center_c-1),
                        (center_r+1, center_c), (center_r, center_c+1)]
        for i, pos in enumerate(box_positions[:num_boxes]):
            if board[pos[0]][pos[1]] == EMPTY:
                boxes.add(pos)
        
        # Place players
        ai_pos = (rows-2, center_c)
        human_pos = (1, center_c)
        
        return EnhancedSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    
    def print_board(self, state: EnhancedSokobanState, valid_moves: List = None):
        self.clear_screen()
        print("=== ENHANCED ADVERSARIAL SOKOBAN - STAGE 2 ===")
        print("Legend: A=AI, H=Human, B=Box, G=Goal, *=Box on Goal, #=Wall, .=Empty")
        print(f"Current Player: {state.current_player}")
        print(f"Board Size: {state.rows}x{state.cols}, Boxes: {len(state.boxes)}, Goals: {len(state.goals)}")
        print()
        
        # Create display board
        display_board = [[EMPTY for _ in range(state.cols)] for _ in range(state.rows)]
        
        # Place walls
        for r in range(state.rows):
            for c in range(state.cols):
                if state.board[r][c] == WALL:
                    display_board[r][c] = WALL
        
        # Place goals
        for goal_pos in state.goals:
            r, c = goal_pos
            display_board[r][c] = GOAL
        
        # Place boxes
        for box_pos in state.boxes:
            r, c = box_pos
            if box_pos in state.goals:
                display_board[r][c] = BOX_ON_GOAL
            else:
                display_board[r][c] = BOX
        
        # Place players
        ai_r, ai_c = state.ai_pos
        human_r, human_c = state.human_pos
        
        if (ai_r, ai_c) not in state.boxes:
            display_board[ai_r][ai_c] = AI_PLAYER
        if (human_r, human_c) not in state.boxes:
            display_board[human_r][human_c] = HUMAN_PLAYER
        
        # Print board
        for i, row in enumerate(display_board):
            print(f"{i:2d} " + " ".join(row))
        print("   " + " ".join(f"{i:1d}" for i in range(min(10, state.cols))))
        if state.cols > 10:
            print("   " + " ".join(f"{i//10}" if i >= 10 else " " for i in range(state.cols)))
        print()
        
        # Show player positions if on boxes
        if (ai_r, ai_c) in state.boxes:
            print(f"BOT(A) is at position ({ai_r},{ai_c}) - same as box!")
        if (human_r, human_c) in state.boxes:
            print(f"Human (H) is at position ({human_r},{human_c}) - same as box!")
        
        # Show game statistics
        print(f"Game Stats: Moves={self.game_stats['moves_played']}, "
              f"BOTTime={self.game_stats['ai_thinking_time']:.2f}s")
        print(f"Search Stats: Nodes={self.game_stats['nodes_searched']}, "
              f"Cache Hits={self.game_stats['cache_hits']}")
        
        if valid_moves:
            print("\nValid moves (use WASD):")
            available_directions = set()
            for move_type, direction in valid_moves:
                direction_name = DIRECTION_NAMES[direction]
                wasd_key = WASD_KEYS[direction]
                available_directions.add(f"{wasd_key}({move_type} {direction_name})")
            
            for direction in sorted(available_directions):
                print(f"  {direction}")
            print("Controls: W=UP, A=LEFT, S=DOWN, D=RIGHT")
        
        print()
    
    def play_game(self, level_size: Tuple[int, int] = (8, 8), num_boxes: int = 3):
        self.state = self.create_complex_level(level_size, num_boxes)
        
        while True:
            is_terminal, winner = self.state.is_terminal()
            
            if is_terminal:
                self.print_board(self.state)
                if winner == 'AI':
                    print("🤖 BOTWINS! All boxes are on goals!")
                elif winner == 'HUMAN':
                    print("👤 HUMAN WINS! BOTcannot solve the puzzle!")
                else:
                    print("🤝 DRAW! No more moves possible!")
                
                print(f"\nFinal Stats:")
                print(f"Total Moves: {self.game_stats['moves_played']}")
                print(f"BOTTotal Thinking Time: {self.game_stats['ai_thinking_time']:.2f}s")
                print(f"Average Time per BOTMove: {self.game_stats['ai_thinking_time']/(self.game_stats['moves_played']/2 + 1):.2f}s")
                break
            
            valid_moves = self.state.get_valid_moves(self.state.current_player)
            
            if not valid_moves:
                self.state.current_player = 'HUMAN' if self.state.current_player == 'AI' else 'AI'
                continue
            
            self.print_board(self.state, valid_moves)
            
            if self.state.current_player == 'AI':
                print("BOTis thinking...")
                start_time = time.time()
                
                best_move = self.ai_agent.get_best_move(self.state)
                
                thinking_time = time.time() - start_time
                self.game_stats['ai_thinking_time'] += thinking_time
                self.game_stats['nodes_searched'] += self.ai_agent.nodes_searched
                self.game_stats['cache_hits'] += self.ai_agent.cache_hits
                
                if best_move:
                    move_type, direction = best_move
                    print(f"BOTplays: {move_type} {DIRECTION_NAMES[direction]} "
                          f"(thought for {thinking_time:.2f}s, searched {self.ai_agent.nodes_searched} nodes)")
                    self.state = self.state.apply_move(best_move)
                    self.game_stats['moves_played'] += 1
                    input("Press Enter to continue...")
                else:
                    self.state.current_player = 'HUMAN'
            
            else:
                move = self.get_wasd_move(valid_moves)
                if move:
                    self.state = self.state.apply_move(move)
                    self.game_stats['moves_played'] += 1
                else:
                    input("Press Enter to continue...")

def main():
    print("=== ENHANCED ADVERSARIAL SOKOBAN - STAGE 2 ===")
    print("Performance optimized with alpha-beta pruning and advanced evaluation")
    print()
    
    while True:
        print("Choose game configuration:")
        print("1. Standard (8x8, 3 boxes)")
        print("2. Large (10x10, 4 boxes)")
        print("3. Complex (10x10, 5 boxes)")
        print("4. Custom")
        print("5. Exit")
        
        choice = input("Choose option: ").strip()
        
        if choice == '1':
            game = EnhancedSokobanGame()
            game.play_game((8, 8), 3)
        elif choice == '2':
            game = EnhancedSokobanGame()
            game.play_game((10, 10), 4)
        elif choice == '3':
            game = EnhancedSokobanGame()
            game.play_game((10, 10), 5)
        elif choice == '4':
            try:
                size = int(input("Board size (e.g., 8 for 8x8): "))
                boxes = int(input("Number of boxes: "))
                game = EnhancedSokobanGame()
                game.play_game((size, size), boxes)
            except ValueError:
                print("Invalid input!")
        elif choice == '5':
            print("Goodbye!")
            break
        else:
            print("Invalid choice!")

if __name__ == "__main__":
    main()