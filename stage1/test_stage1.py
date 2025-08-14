#!/usr/bin/env python3

from adversarial_sokoban import AdversarialSokobanState, MinimaxAgent, SokobanGame

def test_basic_functionality():
    print("Testing basic AdversarialSokobanState functionality...")
    
    board = [
        ['#', '#', '#', '#'],
        ['#', '.', '.', '#'],
        ['#', '.', 'B', '#'],
        ['#', '#', '#', '#']
    ]
    
    ai_pos = (1, 1)
    human_pos = (1, 2)
    boxes = {(2, 2)}
    goals = {(2, 1)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    
    print(f"✓ State created - BOTat {state.ai_pos}, Human at {state.human_pos}")
    print(f"✓ Boxes: {state.boxes}, Goals: {state.goals}")
    
    valid_moves = state.get_valid_moves('AI')
    print(f"✓ BOTvalid moves: {valid_moves}")
    
    valid_moves = state.get_valid_moves('HUMAN')
    print(f"✓ Human valid moves: {valid_moves}")
    
    is_terminal, winner = state.is_terminal()
    print(f"✓ Terminal state: {is_terminal}, Winner: {winner}")
    
    evaluation = state.evaluate()
    print(f"✓ State evaluation: {evaluation}")
    print()

def test_game_scenarios():
    print("Testing game scenarios...")
    
    print("\n1. Single box puzzle test:")
    board = [
        ['#', '#', '#', '#', '#'],
        ['#', '.', '.', '.', '#'],
        ['#', '.', 'B', '.', '#'],
        ['#', '.', 'A', 'H', '#'],
        ['#', '#', '#', '#', '#']
    ]
    
    ai_pos = (3, 2)
    human_pos = (3, 3)
    boxes = {(2, 2)}
    goals = {(1, 1)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    print(f"   Initial evaluation: {state.evaluate()}")
    
    ai_agent = MinimaxAgent(max_depth=3)
    best_move = ai_agent.get_best_move(state)
    print(f"   BOTbest move: {best_move}")
    
    print("\n2. Path blocking scenario:")
    board = [
        ['#', '#', '#', '#', '#', '#'],
        ['#', '.', '.', 'B', '.', '#'],
        ['#', '.', 'A', '.', 'H', '#'],
        ['#', '.', '.', '.', '.', '#'],
        ['#', '#', '#', '#', '#', '#']
    ]
    
    ai_pos = (2, 2)
    human_pos = (2, 4)
    boxes = {(1, 3)}
    goals = {(3, 3)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    print(f"   Initial evaluation: {state.evaluate()}")
    
    best_move = ai_agent.get_best_move(state)
    print(f"   BOTbest move: {best_move}")
    
    print("\n3. Corner trap test:")
    board = [
        ['#', '#', '#', '#'],
        ['#', 'B', '.', '#'],
        ['#', 'A', 'H', '#'],
        ['#', '#', '#', '#']
    ]
    
    ai_pos = (2, 1)
    human_pos = (2, 2)
    boxes = {(1, 1)}
    goals = {(1, 2)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    print(f"   Initial evaluation: {state.evaluate()}")
    
    best_move = ai_agent.get_best_move(state)
    print(f"   BOTbest move: {best_move}")
    print()

def test_win_conditions():
    print("Testing win conditions...")
    
    print("\n1. BOTWin condition (box on goal):")
    board = [
        ['#', '#', '#', '#'],
        ['#', '*', '.', '#'],
        ['#', 'A', 'H', '#'],
        ['#', '#', '#', '#']
    ]
    
    ai_pos = (2, 1)
    human_pos = (2, 2)
    boxes = {(1, 1)}
    goals = {(1, 1)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    is_terminal, winner = state.is_terminal()
    print(f"   Terminal: {is_terminal}, Winner: {winner}")
    
    print("\n2. Human Win condition (box in corner, unpushable):")
    board = [
        ['#', '#', '#', '#'],
        ['#', 'B', '.', '#'],
        ['#', '.', '.', '#'],
        ['#', '#', '#', '#']
    ]
    
    ai_pos = (2, 1)
    human_pos = (2, 2)
    boxes = {(1, 1)}
    goals = {(2, 2)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    is_terminal, winner = state.is_terminal()
    print(f"   Terminal: {is_terminal}, Winner: {winner}")
    print()

if __name__ == "__main__":
    print("=== ADVERSARIAL SOKOBAN STAGE 1 TESTS ===\n")
    
    test_basic_functionality()
    test_game_scenarios()
    test_win_conditions()
    
    print("All tests completed! Run 'python3 adversarial_sokoban.py' to play the game.")