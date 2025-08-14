import copy
import os
from typing import List, Tuple, Optional, Dict, Set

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

class AdversarialSokobanState:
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
    
    def copy(self):
        return AdversarialSokobanState(
            copy.deepcopy(self.board),
            self.ai_pos,
            self.human_pos,
            self.boxes.copy(),
            self.goals.copy(),
            self.current_player
        )
    
    def __hash__(self):
        return hash((
            tuple(tuple(row) for row in self.board),
            self.ai_pos,
            self.human_pos,
            tuple(sorted(self.boxes)),
            self.current_player
        ))
    
    def __eq__(self, other):
        if not isinstance(other, AdversarialSokobanState):
            return False
        return (self.board == other.board and 
                self.ai_pos == other.ai_pos and
                self.human_pos == other.human_pos and
                self.boxes == other.boxes and
                self.current_player == other.current_player)
    
    def is_valid_position(self, row: int, col: int) -> bool:
        return (0 <= row < self.rows and 
                0 <= col < self.cols and 
                self.board[row][col] != WALL)
    
    def is_terminal(self) -> Tuple[bool, str]:
        if self.boxes <= self.goals:
            return True, 'AI'
        
        if not self.get_valid_moves('AI') and not self.get_valid_moves('HUMAN'):
            return True, 'DRAW'
        
        boxes_unreachable = True
        for box in self.boxes:
            if box not in self.goals:
                if self._can_box_be_pushed(box):
                    boxes_unreachable = False
                    break
        
        if boxes_unreachable:
            return True, 'HUMAN'
        
        return False, ''
    
    def _can_box_be_pushed(self, box_pos: Tuple[int, int]) -> bool:
        box_row, box_col = box_pos
        for dr, dc in DIRECTIONS:
            push_to_row, push_to_col = box_row + dr, box_col + dc
            push_from_row, push_from_col = box_row - dr, box_col - dc
            
            if (self.is_valid_position(push_to_row, push_to_col) and 
                (push_to_row, push_to_col) not in self.boxes and
                self.is_valid_position(push_from_row, push_from_col) and
                (push_from_row, push_from_col) not in self.boxes):
                return True
        return False
    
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
    
    def apply_move(self, move: Tuple[str, int]) -> 'AdversarialSokobanState':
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
        score = 0
        
        for box in self.boxes:
            if box in self.goals:
                score += 1000
            else:
                min_dist = min(abs(box[0] - goal[0]) + abs(box[1] - goal[1]) 
                             for goal in self.goals)
                score -= 10 * min_dist
        
        return score

class MinimaxAgent:
    def __init__(self, max_depth: int = 4):
        self.max_depth = max_depth
    
    def get_best_move(self, state: AdversarialSokobanState) -> Optional[Tuple[str, int]]:
        _, best_move = self.minimax(state, self.max_depth, True)
        return best_move
    
    def minimax(self, state: AdversarialSokobanState, depth: int, 
                maximizing_player: bool) -> Tuple[int, Optional[Tuple[str, int]]]:
        is_terminal, winner = state.is_terminal()
        
        if is_terminal:
            if winner == 'AI':
                return 10000, None
            elif winner == 'HUMAN':
                return -10000, None
            else:
                return 0, None
        
        if depth == 0:
            return state.evaluate(), None
        
        player = 'AI' if maximizing_player else 'HUMAN'
        valid_moves = state.get_valid_moves(player)
        
        if not valid_moves:
            return state.evaluate(), None
        
        best_move = None
        
        if maximizing_player:
            max_eval = float('-inf')
            for move in valid_moves:
                new_state = state.apply_move(move)
                eval_score, _ = self.minimax(new_state, depth - 1, False)
                if eval_score > max_eval:
                    max_eval = eval_score
                    best_move = move
            return max_eval, best_move
        else:
            min_eval = float('inf')
            for move in valid_moves:
                new_state = state.apply_move(move)
                eval_score, _ = self.minimax(new_state, depth - 1, True)
                if eval_score < min_eval:
                    min_eval = eval_score
                    best_move = move
            return min_eval, best_move

class SokobanGame:
    def __init__(self):
        self.state = None
        self.ai_agent = MinimaxAgent(max_depth=3)
    
    def clear_screen(self):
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
        
        # Find a valid move in that direction
        for move_type, move_direction in valid_moves:
            if move_direction == direction_index:
                return (move_type, move_direction)
        
        direction_name = DIRECTION_NAMES[direction_index]
        print(f"No valid move in direction {direction_name} ({key})")
        return None
    
    def create_simple_level(self) -> AdversarialSokobanState:
        board = [
            ['#', '#', '#', '#', '#', '#'],
            ['#', '.', '.', '.', '.', '#'],
            ['#', '.', '$', '.', '.', '#'],
            ['#', '.', '.', '@', '.', '#'],
            ['#', '.', '.', '&', '.', '#'],
            ['#', '#', '#', '#', '#', '#']
        ]
        
        ai_pos = (3, 3)
        human_pos = (4, 3)
        boxes = {(2, 2)}
        goals = {(1, 1)}
        
        return AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    
    def print_board(self, state: AdversarialSokobanState, valid_moves: List = None):
        self.clear_screen()
        print("=== ADVERSARIAL SOKOBAN - STAGE 1 ===")
        print("Legend: A=AI, H=Human, B=Box, G=Goal, *=Box on Goal, #=Wall, .=Empty")
        print(f"Current Player: {state.current_player}")
        print()
        
        # Create fresh display board from scratch
        display_board = [[EMPTY for _ in range(state.cols)] for _ in range(state.rows)]
        
        # First place walls
        for r in range(state.rows):
            for c in range(state.cols):
                if state.board[r][c] == WALL:
                    display_board[r][c] = WALL
        
        # Place goals (empty goals show as 'G')
        for goal_pos in state.goals:
            r, c = goal_pos
            display_board[r][c] = GOAL
        
        # Place boxes (boxes on goals show as '*', otherwise 'B')
        for box_pos in state.boxes:
            r, c = box_pos
            if box_pos in state.goals:
                display_board[r][c] = BOX_ON_GOAL
            else:
                display_board[r][c] = BOX
        
        # Place players (they have priority over goals but not boxes)
        ai_r, ai_c = state.ai_pos
        human_r, human_c = state.human_pos
        
        # Only place BOTif not on a box
        if (ai_r, ai_c) not in state.boxes:
            display_board[ai_r][ai_c] = AI_PLAYER
        
        # Only place Human if not on a box  
        if (human_r, human_c) not in state.boxes:
            display_board[human_r][human_c] = HUMAN_PLAYER
        
        # Print the board
        for i, row in enumerate(display_board):
            print(f"{i} " + " ".join(row))
        print("  " + " ".join(str(i) for i in range(len(display_board[0]))))
        print()
        
        # Show player positions if they're on boxes
        if (ai_r, ai_c) in state.boxes:
            print(f"BOT(A) is at position ({ai_r},{ai_c}) - same as box!")
        if (human_r, human_c) in state.boxes:
            print(f"Human (H) is at position ({human_r},{human_c}) - same as box!")
        
        if valid_moves:
            print("Valid moves (use WASD):")
            available_directions = set()
            for move_type, direction in valid_moves:
                direction_name = DIRECTION_NAMES[direction]
                wasd_key = WASD_KEYS[direction]
                available_directions.add(f"{wasd_key}({move_type} {direction_name})")
            
            for direction in sorted(available_directions):
                print(f"  {direction}")
            print("Controls: W=UP, A=LEFT, S=DOWN, D=RIGHT")
        
        print()
    
    def play_game(self):
        self.state = self.create_simple_level()
        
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
                break
            
            valid_moves = self.state.get_valid_moves(self.state.current_player)
            
            if not valid_moves:
                self.state.current_player = 'HUMAN' if self.state.current_player == 'AI' else 'AI'
                continue
            
            self.print_board(self.state, valid_moves)
            
            if self.state.current_player == 'AI':
                print("BOTis thinking...")
                best_move = self.ai_agent.get_best_move(self.state)
                if best_move:
                    move_type, direction = best_move
                    print(f"BOTplays: {move_type} {DIRECTION_NAMES[direction]}")
                    self.state = self.state.apply_move(best_move)
                    input("Press Enter to continue...")
                else:
                    self.state.current_player = 'HUMAN'
            
            else:
                move = self.get_wasd_move(valid_moves)
                if move:
                    self.state = self.state.apply_move(move)
                else:
                    input("Press Enter to continue...")

def main():
    game = SokobanGame()
    
    while True:
        print("=== ADVERSARIAL SOKOBAN - STAGE 1 ===")
        print("1. Play Game")
        print("2. Exit")
        
        choice = input("Choose option: ").strip()
        
        if choice == '1':
            game.play_game()
        elif choice == '2':
            print("Goodbye!")
            break
        else:
            print("Invalid choice!")

if __name__ == "__main__":
    main()