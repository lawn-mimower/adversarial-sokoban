#!/usr/bin/env python3

from adversarial_sokoban import SokobanGame

def test_wasd_display():
    """Test the WASD control display"""
    game = SokobanGame()
    state = game.create_simple_level()
    
    print("=== WASD CONTROLS TEST ===")
    print("Testing the new WASD control system:")
    print()
    
    # Test with a human turn
    state.current_player = 'HUMAN'
    valid_moves = state.get_valid_moves('HUMAN')
    
    print("Sample display with WASD controls:")
    game.print_board(state, valid_moves)
    
    print("\n=== WASD MAPPING TEST ===")
    print("Testing WASD input mapping:")
    
    # Test the mapping
    from adversarial_sokoban import WASD_TO_DIRECTION, DIRECTION_NAMES
    
    for key, direction_index in WASD_TO_DIRECTION.items():
        if key.isupper():  # Only show uppercase keys
            direction_name = DIRECTION_NAMES[direction_index]
            print(f"{key} -> {direction_name} (index {direction_index})")

if __name__ == "__main__":
    test_wasd_display()