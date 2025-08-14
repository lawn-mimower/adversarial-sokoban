#!/usr/bin/env python3

from adversarial_sokoban import SokobanGame, AdversarialSokobanState

def demo_wasd_controls():
    """Demo the WASD control system"""
    print("=== WASD CONTROLS DEMO ===")
    print("The game now uses WASD controls instead of numbered moves!")
    print()
    
    game = SokobanGame()
    
    # Create a state where human has multiple move options
    board = [
        ['#', '#', '#', '#', '#'],
        ['#', 'G', '.', '.', '#'],
        ['#', '.', 'H', 'B', '#'],
        ['#', '.', '.', '.', '#'],
        ['#', '#', '#', '#', '#']
    ]
    
    ai_pos = (3, 1)
    human_pos = (2, 2)  # Human in center with multiple options
    boxes = {(2, 3)}
    goals = {(1, 1)}
    
    state = AdversarialSokobanState(board, ai_pos, human_pos, boxes, goals, 'HUMAN')
    
    print("Example game state with WASD controls:")
    print()
    
    valid_moves = state.get_valid_moves('HUMAN')
    game.print_board(state, valid_moves)
    
    print("✨ NEW FEATURES:")
    print("• Use W/A/S/D keys for movement (UP/LEFT/DOWN/RIGHT)")
    print("• Works with both uppercase and lowercase")
    print("• Shows available moves with WASD keys")
    print("• Automatic move type detection (MOVE vs PUSH)")
    print("• Clear error messages for invalid moves")
    print()
    
    print("🎮 HOW TO PLAY:")
    print("1. Look at 'Valid moves' section to see available directions")
    print("2. Press W, A, S, or D followed by Enter")
    print("3. Game automatically detects if it's a MOVE or PUSH")
    print("4. Much more intuitive than numbered choices!")
    print()
    
    print("🚀 Ready to play! Run: python3 adversarial_sokoban.py")

if __name__ == "__main__":
    demo_wasd_controls()