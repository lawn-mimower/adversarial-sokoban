#!/usr/bin/env python3

from adversarial_sokoban import SokobanGame

def demo_display():
    game = SokobanGame()
    state = game.create_simple_level()
    
    print("=== DISPLAY DEMO ===")
    print("Showing initial game state with proper goal visibility:")
    print()
    
    game.print_board(state)
    
    print("Goals should now be visible as 'G' when empty!")
    print("Boxes show as 'B' when not on goals, '*' when on goals.")
    print("Players show as 'A' (AI) and 'H' (Human).")
    print("If a player is on the same position as a box, it will show the box and mention the player position below.")

if __name__ == "__main__":
    demo_display()