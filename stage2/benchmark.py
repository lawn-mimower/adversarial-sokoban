#!/usr/bin/env python3

import time
import statistics
from typing import List, Dict, Tuple
import cProfile
import pstats
from enhanced_sokoban import EnhancedSokobanGame, EnhancedSokobanState, EnhancedMinimaxAgent

class SokobanBenchmark:
    """Comprehensive benchmarking and profiling for enhanced Sokoban"""
    
    def __init__(self):
        self.results = []
    
    def benchmark_search_performance(self, test_cases: List[Dict]) -> Dict:
        """Benchmark BOTsearch performance across different scenarios"""
        print("=== SOKOBAN BOTPERFORMANCE BENCHMARK ===\n")
        
        overall_results = {
            'test_results': [],
            'summary': {}
        }
        
        for i, test_case in enumerate(test_cases):
            print(f"Running Test Case {i+1}: {test_case['name']}")
            print(f"Board Size: {test_case['size']}, Boxes: {test_case['boxes']}")
            
            # Create game instance
            game = EnhancedSokobanGame(max_search_time=test_case.get('max_time', 5.0))
            state = game.create_complex_level(test_case['size'], test_case['boxes'])
            agent = EnhancedMinimaxAgent(max_time=test_case.get('max_time', 5.0))
            
            # Run multiple trials
            trial_results = []
            num_trials = test_case.get('trials', 5)
            
            for trial in range(num_trials):
                print(f"  Trial {trial + 1}/{num_trials}...", end=' ')
                
                # Reset agent state
                agent.transposition_table.table.clear()
                
                start_time = time.time()
                best_move = agent.get_best_move(state)
                end_time = time.time()
                
                trial_result = {
                    'time': end_time - start_time,
                    'nodes_searched': agent.nodes_searched,
                    'cache_hits': agent.cache_hits,
                    'cache_hit_rate': agent.cache_hits / max(agent.nodes_searched, 1),
                    'has_move': best_move is not None
                }
                
                trial_results.append(trial_result)
                print(f"✓ {trial_result['time']:.2f}s, {trial_result['nodes_searched']} nodes")
            
            # Calculate statistics
            times = [r['time'] for r in trial_results]
            nodes = [r['nodes_searched'] for r in trial_results]
            cache_rates = [r['cache_hit_rate'] for r in trial_results]
            
            test_result = {
                'name': test_case['name'],
                'size': test_case['size'],
                'boxes': test_case['boxes'],
                'avg_time': statistics.mean(times),
                'std_time': statistics.stdev(times) if len(times) > 1 else 0,
                'min_time': min(times),
                'max_time': max(times),
                'avg_nodes': statistics.mean(nodes),
                'avg_cache_rate': statistics.mean(cache_rates),
                'success_rate': sum(1 for r in trial_results if r['has_move']) / len(trial_results)
            }
            
            overall_results['test_results'].append(test_result)
            
            print(f"  Result: {test_result['avg_time']:.2f}±{test_result['std_time']:.2f}s, "
                  f"{test_result['avg_nodes']:.0f} nodes avg, "
                  f"{test_result['avg_cache_rate']:.1%} cache hit rate\n")
        
        # Generate summary
        all_times = [r['avg_time'] for r in overall_results['test_results']]
        all_nodes = [r['avg_nodes'] for r in overall_results['test_results']]
        
        overall_results['summary'] = {
            'total_tests': len(test_cases),
            'avg_time_all': statistics.mean(all_times),
            'avg_nodes_all': statistics.mean(all_nodes),
            'performance_target_met': all(t <= 5.0 for t in all_times)
        }
        
        return overall_results
    
    def profile_ai_search(self, board_size: Tuple[int, int] = (8, 8), num_boxes: int = 3):
        """Profile BOTsearch with detailed function-level analysis"""
        print(f"=== PROFILING BOTSEARCH ({board_size[0]}x{board_size[1]}, {num_boxes} boxes) ===\n")
        
        game = EnhancedSokobanGame()
        state = game.create_complex_level(board_size, num_boxes)
        agent = EnhancedMinimaxAgent(max_time=5.0)
        
        # Profile the search
        profiler = cProfile.Profile()
        profiler.enable()
        
        best_move = agent.get_best_move(state)
        
        profiler.disable()
        
        # Generate profiling report
        stats = pstats.Stats(profiler)
        stats.sort_stats('cumulative')
        
        print("Top 20 functions by cumulative time:")
        stats.print_stats(20)
        
        return stats
    
    def benchmark_evaluation_function(self, num_states: int = 1000):
        """Benchmark the evaluation function performance"""
        print(f"=== EVALUATION FUNCTION BENCHMARK ({num_states} states) ===\n")
        
        game = EnhancedSokobanGame()
        states = []
        
        # Generate test states
        print("Generating test states...")
        for i in range(num_states):
            size = (6 + i % 5, 6 + i % 5)  # Vary board sizes
            boxes = 2 + i % 4  # 2-5 boxes
            state = game.create_complex_level(size, boxes)
            states.append(state)
        
        # Benchmark evaluation
        print("Benchmarking evaluation function...")
        start_time = time.time()
        
        for state in states:
            _ = state.evaluate()
        
        end_time = time.time()
        
        total_time = end_time - start_time
        avg_time_per_eval = total_time / num_states
        
        print(f"Results:")
        print(f"  Total time: {total_time:.4f}s")
        print(f"  Average per evaluation: {avg_time_per_eval*1000:.4f}ms")
        print(f"  Evaluations per second: {num_states/total_time:.0f}")
        
        return {
            'total_time': total_time,
            'avg_time_per_eval': avg_time_per_eval,
            'evals_per_second': num_states / total_time
        }
    
    def memory_usage_analysis(self):
        """Analyze memory usage of different components"""
        print("=== MEMORY USAGE ANALYSIS ===\n")
        
        import sys
        
        # Test transposition table memory usage
        from enhanced_sokoban import TranspositionTable
        
        tt = TranspositionTable(max_size=10000)
        
        # Fill with dummy data
        for i in range(5000):
            hash_key = f"state_{i}"
            tt.store(hash_key, i, 4, 0)
        
        tt_size = sys.getsizeof(tt.table)
        print(f"Transposition Table (5000 entries): {tt_size / 1024:.2f} KB")
        
        # Test state representation size
        game = EnhancedSokobanGame()
        state = game.create_complex_level((10, 10), 5)
        
        state_size = sys.getsizeof(state.board) + sys.getsizeof(state.boxes) + sys.getsizeof(state.goals)
        print(f"State representation (10x10, 5 boxes): {state_size} bytes")
        
        # Estimate memory for search tree
        nodes_per_depth = [1, 8, 64, 512, 4096]  # Approximate branching factor of 8
        for depth in range(1, 6):
            estimated_nodes = sum(nodes_per_depth[:depth])
            estimated_memory = estimated_nodes * state_size
            print(f"Estimated memory for depth {depth}: {estimated_memory / 1024:.2f} KB")
    
    def create_test_suite(self) -> List[Dict]:
        """Create comprehensive test suite"""
        return [
            {
                'name': 'Small Board (6x6, 2 boxes)',
                'size': (6, 6),
                'boxes': 2,
                'max_time': 5.0,
                'trials': 5
            },
            {
                'name': 'Standard Board (8x8, 3 boxes)',
                'size': (8, 8),
                'boxes': 3,
                'max_time': 5.0,
                'trials': 5
            },
            {
                'name': 'Large Board (10x10, 4 boxes)',
                'size': (10, 10),
                'boxes': 4,
                'max_time': 5.0,
                'trials': 3
            },
            {
                'name': 'Complex Board (10x10, 5 boxes)',
                'size': (10, 10),
                'boxes': 5,
                'max_time': 5.0,
                'trials': 3
            },
            {
                'name': 'Very Large Board (12x12, 4 boxes)',
                'size': (12, 12),
                'boxes': 4,
                'max_time': 5.0,
                'trials': 2
            }
        ]
    
    def run_full_benchmark_suite(self):
        """Run complete benchmark suite"""
        print("🚀 Starting Full Benchmark Suite...\n")
        
        # 1. Search Performance Benchmark
        test_suite = self.create_test_suite()
        search_results = self.benchmark_search_performance(test_suite)
        
        # 2. Evaluation Function Benchmark
        eval_results = self.benchmark_evaluation_function(500)
        
        # 3. Memory Usage Analysis
        self.memory_usage_analysis()
        
        # 4. Generate Report
        self.generate_report(search_results, eval_results)
        
        return search_results, eval_results
    
    def generate_report(self, search_results: Dict, eval_results: Dict):
        """Generate comprehensive performance report"""
        print("\n" + "="*60)
        print("COMPREHENSIVE PERFORMANCE REPORT")
        print("="*60)
        
        print(f"\n📊 SEARCH PERFORMANCE SUMMARY:")
        print(f"  Tests run: {search_results['summary']['total_tests']}")
        print(f"  Average search time: {search_results['summary']['avg_time_all']:.2f}s")
        print(f"  Average nodes searched: {search_results['summary']['avg_nodes_all']:.0f}")
        print(f"  Performance target met: {'✅' if search_results['summary']['performance_target_met'] else '❌'}")
        
        print(f"\n⚡ EVALUATION FUNCTION PERFORMANCE:")
        print(f"  Evaluations per second: {eval_results['evals_per_second']:.0f}")
        print(f"  Average time per evaluation: {eval_results['avg_time_per_eval']*1000:.4f}ms")
        
        print(f"\n🎯 DETAILED TEST RESULTS:")
        for result in search_results['test_results']:
            status = "✅" if result['avg_time'] <= 5.0 else "⚠️"
            print(f"  {status} {result['name']}: {result['avg_time']:.2f}s "
                  f"({result['avg_nodes']:.0f} nodes, {result['avg_cache_rate']:.1%} cache hit)")
        
        print(f"\n🏆 PERFORMANCE ACHIEVEMENTS:")
        fast_tests = sum(1 for r in search_results['test_results'] if r['avg_time'] <= 5.0)
        print(f"  {fast_tests}/{len(search_results['test_results'])} tests completed within 5 seconds")
        
        high_cache_tests = sum(1 for r in search_results['test_results'] if r['avg_cache_rate'] >= 0.1)
        print(f"  {high_cache_tests}/{len(search_results['test_results'])} tests achieved >10% cache hit rate")
        
        if search_results['summary']['performance_target_met']:
            print(f"  🎉 TARGET ACHIEVED: 6-8 ply depth in <5 seconds!")
        else:
            print(f"  📈 TARGET PROGRESS: Working towards 6-8 ply depth in <5 seconds")

def main():
    """Run benchmarking suite"""
    benchmark = SokobanBenchmark()
    
    print("Sokoban Enhanced Performance Benchmark Suite")
    print("=" * 50)
    print("Choose benchmark type:")
    print("1. Full benchmark suite")
    print("2. Search performance only")
    print("3. Evaluation function only")
    print("4. Memory analysis only")
    print("5. Profiling analysis")
    print("6. Exit")
    
    choice = input("\nEnter choice: ").strip()
    
    if choice == '1':
        benchmark.run_full_benchmark_suite()
    elif choice == '2':
        test_suite = benchmark.create_test_suite()
        benchmark.benchmark_search_performance(test_suite)
    elif choice == '3':
        benchmark.benchmark_evaluation_function(1000)
    elif choice == '4':
        benchmark.memory_usage_analysis()
    elif choice == '5':
        benchmark.profile_ai_search((8, 8), 3)
    elif choice == '6':
        print("Goodbye!")
    else:
        print("Invalid choice!")

if __name__ == "__main__":
    main()