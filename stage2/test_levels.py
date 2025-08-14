#!/usr/bin/env python3

from enhanced_sokoban import EnhancedSokobanState, EnhancedSokobanGame, EnhancedMinimaxAgent
from typing import List, Tuple, Set

class TestLevelGenerator:
    """Generate complex test levels for performance testing"""
    
    @staticmethod
    def create_maze_level(size: Tuple[int, int] = (10, 10), num_boxes: int = 4) -> EnhancedSokobanState:
        """Create a maze-like level with strategic positioning"""
        rows, cols = size
        
        # Create maze walls
        board = [['.' for _ in range(cols)] for _ in range(rows)]
        
        # Perimeter walls
        for r in range(rows):
            for c in range(cols):
                if r == 0 or r == rows-1 or c == 0 or c == cols-1:
                    board[r][c] = '#'
        
        # Create maze pattern
        for r in range(2, rows-2, 2):
            for c in range(2, cols-2, 2):
                board[r][c] = '#'
                # Add some connecting walls
                if r > 2:
                    board[r-1][c] = '#'
                if c > 2:
                    board[r][c-1] = '#'
        
        # Strategic goal placement (corners and alcoves)
        goals = set()
        goal_positions = [
            (1, 1), (1, cols-2), (rows-2, 1), (rows-2, cols-2),
            (rows//2, 1), (1, cols//2), (rows-2, cols//2), (rows//2, cols-2)
        ]
        for i, pos in enumerate(goal_positions[:num_boxes]):
            if board[pos[0]][pos[1]] == '.':
                goals.add(pos)
        
        # Box placement (center area, requires coordination)
        boxes = set()
        center_r, center_c = rows // 2, cols // 2
        box_area = [
            (center_r, center_c), (center_r-1, center_c), (center_r+1, center_c),
            (center_r, center_c-1), (center_r, center_c+1),
            (center_r-1, center_c-1), (center_r+1, center_c+1)
        ]
        
        box_count = 0
        for pos in box_area:
            if box_count >= num_boxes:
                break
            if board[pos[0]][pos[1]] == '.':
                boxes.add(pos)
                box_count += 1
        
        # Player placement
        ai_pos = (rows-2, center_c)
        human_pos = (1, center_c)
        
        return EnhancedSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    
    @staticmethod
    def create_corridor_level(size: Tuple[int, int] = (8, 12), num_boxes: int = 3) -> EnhancedSokobanState:
        """Create a corridor level requiring long-term planning"""
        rows, cols = size
        
        board = [['.' for _ in range(cols)] for _ in range(rows)]
        
        # Perimeter walls
        for r in range(rows):
            for c in range(cols):
                if r == 0 or r == rows-1 or c == 0 or c == cols-1:
                    board[r][c] = '#'
        
        # Create corridor structure
        mid_row = rows // 2
        
        # Horizontal corridor walls
        for c in range(2, cols-2):
            if c != cols//2:  # Leave opening in middle
                board[mid_row-1][c] = '#'
                board[mid_row+1][c] = '#'
        
        # Vertical separators
        for r in range(1, rows-1):
            board[r][cols//3] = '#'
            board[r][2*cols//3] = '#'
        
        # Create openings
        board[1][cols//3] = '.'
        board[rows-2][cols//3] = '.'
        board[mid_row][2*cols//3] = '.'
        
        # Goal placement in end chambers
        goals = set()
        goal_positions = [(1, 1), (1, cols-2), (rows-2, cols-2)]
        for i, pos in enumerate(goal_positions[:num_boxes]):
            goals.add(pos)
        
        # Box placement in starting chamber
        boxes = set()
        box_positions = [(rows-2, 1), (rows-2, 2), (rows-3, 1)]
        for i, pos in enumerate(box_positions[:num_boxes]):
            boxes.add(pos)
        
        # Player placement
        ai_pos = (rows-2, 3)
        human_pos = (1, 3)
        
        return EnhancedSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')
    
    @staticmethod
    def create_symmetric_level(size: Tuple[int, int] = (9, 9), num_boxes: int = 4) -> EnhancedSokobanState:
        """Create a symmetric level with strategic complexity"""
        rows, cols = size
        
        board = [['.' for _ in range(cols)] for _ in range(rows)]
        
        # Perimeter walls
        for r in range(rows):
            for c in range(cols):
                if r == 0 or r == rows-1 or c == 0 or c == cols-1:
                    board[r][c] = '#'
        
        # Create symmetric pattern
        center = rows // 2
        
        # Cross pattern
        for i in range(1, rows-1):
            if i != center:
                board[i][center] = '#'
                board[center][i] = '#'
        
        # Corner obstacles
        for offset in [2, rows-3]:
            for c_offset in [2, cols-3]:
                board[offset][c_offset] = '#'
        
        # Symmetric goal placement
        goals = set()
        goal_positions = [(1, 1), (1, cols-2), (rows-2, 1), (rows-2, cols-2)]
        for i, pos in enumerate(goal_positions[:num_boxes]):
            goals.add(pos)
        
        # Symmetric box placement
        boxes = set()
        box_positions = [(center-1, 1), (center+1, 1), (center-1, cols-2), (center+1, cols-2)]
        for i, pos in enumerate(box_positions[:num_boxes]):
            boxes.add(pos)
        
        # Player placement
        ai_pos = (center, 1)
        human_pos = (center, cols-2)
        
        return EnhancedSokobanState(board, ai_pos, human_pos, boxes, goals, 'AI')

class LevelTester:
    """Test complex levels for BOTperformance"""
    
    def __init__(self):
        self.generator = TestLevelGenerator()
    
    def test_level_difficulty(self, state: EnhancedSokobanState, max_time: float = 5.0) -> dict:
        """Test a level's difficulty and BOTperformance"""
        agent = EnhancedMinimaxAgent(max_time=max_time)
        
        import time
        start_time = time.time()
        best_move = agent.get_best_move(state)
        end_time = time.time()
        
        return {
            'has_solution': best_move is not None,
            'search_time': end_time - start_time,
            'nodes_searched': agent.nodes_searched,
            'cache_hits': agent.cache_hits,
            'cache_hit_rate': agent.cache_hits / max(agent.nodes_searched, 1),
            'evaluation_score': state.evaluate(),
            'deadlocks': len(state.detect_deadlocks()),
            'ai_mobility': state.calculate_mobility('AI'),
            'human_mobility': state.calculate_mobility('HUMAN')
        }
    
    def run_level_test_suite(self):
        """Run comprehensive test suite on various level types"""
        print("=== COMPLEX LEVEL TEST SUITE ===\n")
        
        test_levels = [
            ("Maze Level (8x8, 3 boxes)", self.generator.create_maze_level((8, 8), 3)),
            ("Maze Level (10x10, 4 boxes)", self.generator.create_maze_level((10, 10), 4)),
            ("Corridor Level (8x12, 3 boxes)", self.generator.create_corridor_level((8, 12), 3)),
            ("Symmetric Level (9x9, 4 boxes)", self.generator.create_symmetric_level((9, 9), 4)),
            ("Large Maze (12x12, 5 boxes)", self.generator.create_maze_level((12, 12), 5)),
        ]
        
        results = []
        
        for level_name, state in test_levels:
            print(f"Testing: {level_name}")
            print(f"  Board: {state.rows}x{state.cols}, Boxes: {len(state.boxes)}, Goals: {len(state.goals)}")
            
            result = self.test_level_difficulty(state)
            result['name'] = level_name
            result['board_size'] = (state.rows, state.cols)
            result['num_boxes'] = len(state.boxes)
            
            results.append(result)
            
            # Print results
            status = "✅" if result['has_solution'] else "❌"
            print(f"  {status} Solution found: {result['has_solution']}")
            print(f"  ⏱️  Search time: {result['search_time']:.2f}s")
            print(f"  🔍 Nodes searched: {result['nodes_searched']}")
            print(f"  💾 Cache hit rate: {result['cache_hit_rate']:.1%}")
            print(f"  📊 Evaluation: {result['evaluation_score']}")
            print(f"  🚫 Deadlocks: {result['deadlocks']}")
            print(f"  🚶 Mobility (AI/Human): {result['ai_mobility']}/{result['human_mobility']}")
            print()
        
        # Summary
        self.print_test_summary(results)
        
        return results
    
    def print_test_summary(self, results: List[dict]):
        """Print summary of test results"""
        print("="*60)
        print("TEST SUMMARY")
        print("="*60)
        
        total_tests = len(results)
        solved_tests = sum(1 for r in results if r['has_solution'])
        fast_tests = sum(1 for r in results if r['search_time'] <= 5.0)
        
        avg_time = sum(r['search_time'] for r in results) / total_tests
        avg_nodes = sum(r['nodes_searched'] for r in results) / total_tests
        avg_cache_rate = sum(r['cache_hit_rate'] for r in results) / total_tests
        
        print(f"Tests run: {total_tests}")
        print(f"Solutions found: {solved_tests}/{total_tests} ({solved_tests/total_tests:.1%})")
        print(f"Completed within 5s: {fast_tests}/{total_tests} ({fast_tests/total_tests:.1%})")
        print(f"Average search time: {avg_time:.2f}s")
        print(f"Average nodes searched: {avg_nodes:.0f}")
        print(f"Average cache hit rate: {avg_cache_rate:.1%}")
        
        if fast_tests == total_tests and solved_tests == total_tests:
            print("\n🎉 PERFORMANCE TARGET ACHIEVED!")
            print("All complex levels solved within 5 seconds!")
        elif solved_tests == total_tests:
            print("\n✅ All levels solvable, working on speed optimization")
        else:
            print("\n📈 Performance improvements needed")

def demo_complex_level():
    """Demo a complex level for visualization"""
    generator = TestLevelGenerator()
    game = EnhancedSokobanGame()
    
    print("=== COMPLEX LEVEL DEMO ===")
    print("Showing a complex maze level...")
    
    state = generator.create_maze_level((10, 10), 4)
    game.print_board(state)
    
    print("This level features:")
    print("- 10x10 board with maze-like walls")
    print("- 4 boxes requiring coordinated movement")
    print("- Strategic goal placement in corners")
    print("- Complex pathfinding requirements")
    print("- Multiple possible solution paths")

def main():
    """Main test runner"""
    print("Enhanced Sokoban Level Testing Suite")
    print("=" * 40)
    print("1. Run full test suite")
    print("2. Demo complex level")
    print("3. Test specific level type")
    print("4. Exit")
    
    choice = input("\nEnter choice: ").strip()
    
    if choice == '1':
        tester = LevelTester()
        tester.run_level_test_suite()
    elif choice == '2':
        demo_complex_level()
    elif choice == '3':
        tester = LevelTester()
        generator = TestLevelGenerator()
        
        print("Level types:")
        print("1. Maze level")
        print("2. Corridor level") 
        print("3. Symmetric level")
        
        level_choice = input("Choose level type: ").strip()
        
        if level_choice == '1':
            state = generator.create_maze_level((10, 10), 4)
        elif level_choice == '2':
            state = generator.create_corridor_level((8, 12), 3)
        elif level_choice == '3':
            state = generator.create_symmetric_level((9, 9), 4)
        else:
            print("Invalid choice!")
            return
        
        result = tester.test_level_difficulty(state)
        print(f"Test result: {result}")
        
    elif choice == '4':
        print("Goodbye!")
    else:
        print("Invalid choice!")

if __name__ == "__main__":
    main()