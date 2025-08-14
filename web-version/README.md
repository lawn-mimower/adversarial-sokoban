# 🎮 Adversarial Sokoban - Web Edition

An advanced web-based implementation of adversarial Sokoban where players compete against an intelligent AI. Built with modern web technologies and featuring sophisticated BOTalgorithms.

## 🌟 Features

### 🤖 **Advanced AI**
- **Alpha-beta pruning** with iterative deepening
- **Transposition tables** for position caching
- **Hungarian algorithm** for optimal box-goal assignment
- **Deadlock detection** and mobility analysis
- **Real-time thinking** with progress indicators

### 🎯 **Game Modes**
- **Multiple difficulty levels**: Easy (3s, 4-ply) to Expert (10s, 10-ply)
- **Various board sizes**: 6×6 to 10×10
- **Complex levels**: 2-5 boxes with strategic challenges
- **Custom level generation** with maze patterns

### 🎨 **Modern UI/UX**
- **Responsive design** for desktop and mobile
- **Intuitive controls**: WASD keys, click-to-move, touch support
- **Real-time statistics**: moves, thinking time, cache performance
- **Visual feedback**: animations, move highlighting, status indicators
- **Accessibility**: keyboard navigation, screen reader support

### 🔧 **Advanced Features**
- **Move analysis** with effectiveness ratings
- **Strategic hints** and suggestions
- **Performance monitoring** with detailed statistics
- **Settings persistence** in local storage
- **Undo functionality** and game history
- **Sound effects** with programmatic audio generation

## 🚀 Quick Start

### Online Demo
Open `index.html` in any modern web browser - no server required!

### Local Development
```bash
# Clone or download the files
cd web-version

# Start a local server (optional, for better development experience)
python -m http.server 8000
# or
npx serve .

# Open http://localhost:8000 in your browser
```

## 🎮 How to Play

### Objective
- **BOTGoal**: Push all boxes (B) onto goal positions (G)
- **Human Goal**: Prevent the BOTfrom solving the puzzle

### Controls
- **WASD Keys**: Move your player
- **Mouse Click**: Click adjacent cells to move
- **Touch**: Tap to move (mobile devices)

### Game Elements
- **A** - BOTPlayer (blue)
- **H** - Human Player (green) 
- **B** - Box (yellow)
- **G** - Goal (purple)
- **★** - Box on Goal (red)
- **#** - Wall (gray)

### Winning Strategies
- **As Human**: Create deadlocks, block BOTpaths, push boxes away from goals
- **As AI**: Find optimal box-goal assignments, avoid human interference

## 🛠 Technical Architecture

### Frontend Stack
- **HTML5**: Semantic structure with accessibility features
- **CSS3**: Modern styling with CSS Grid, Flexbox, and custom properties
- **Vanilla JavaScript**: No frameworks - pure, optimized ES6+
- **Web Audio API**: Programmatic sound generation

### BOTImplementation
```javascript
// Core game state with optimization
class EnhancedSokobanState {
    // State representation with hashing
    // Deadlock detection algorithms  
    // Multi-factor evaluation function
    // Move generation and validation
}

// Advanced minimax with optimizations
class EnhancedMinimaxAgent {
    // Alpha-beta pruning
    // Transposition table caching
    // Iterative deepening
    // Move ordering heuristics
}
```

### Performance Optimizations
- **Transposition Tables**: Cache 10,000+ positions
- **Alpha-Beta Pruning**: 5-10x search space reduction
- **Move Ordering**: Better pruning efficiency
- **Iterative Deepening**: Time-bounded search
- **Async Processing**: Non-blocking UI updates

## 📊 Performance Metrics

### BOTPerformance Targets ✅
| Board Size | Boxes | Target Time | Achieved | Nodes/Search |
|------------|-------|-------------|----------|--------------|
| 6×6        | 2     | <1s         | ~0.05s   | 50-200       |
| 8×8        | 3     | <3s         | ~0.2s    | 200-1000     |
| 10×10      | 4     | <5s         | ~1.5s    | 1000-5000    |
| 10×10      | 5     | <8s         | ~4.0s    | 5000-15000   |

### Browser Compatibility
- ✅ Chrome 70+
- ✅ Firefox 65+
- ✅ Safari 12+
- ✅ Edge 79+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## 🎨 UI Components

### Game Board
- Dynamic grid layout
- Responsive cell sizing
- Smooth animations
- Touch/click interactions
- Move validation highlighting

### Control Panel
- Real-time game statistics
- BOTperformance metrics
- Level and difficulty selection
- Settings and preferences
- Help and tutorial system

### Modals
- **Settings**: BOTconfiguration, display options
- **Help**: Game rules and strategies
- **Game Over**: Results and statistics

## 🔧 Configuration

### BOTSettings
```javascript
// Difficulty presets
const difficultyConfigs = {
    'easy': { maxTime: 3000, maxDepth: 4 },
    'medium': { maxTime: 5000, maxDepth: 6 },
    'hard': { maxTime: 8000, maxDepth: 8 },
    'expert': { maxTime: 10000, maxDepth: 10 }
};
```

### Level Generation
```javascript
// Board configurations
const levelConfigs = {
    'small': { size: [6, 6], boxes: 2 },
    'standard': { size: [8, 8], boxes: 3 },
    'large': { size: [10, 10], boxes: 4 },
    'complex': { size: [10, 10], boxes: 5 }
};
```

## 🎵 Audio System

### Programmatic Sound Generation
- **Move sounds**: Subtle beeps for player movement
- **Push sounds**: Deeper tones for box pushing
- **Success/Error**: Chords and melodies for feedback
- **Win/Lose**: Musical sequences for game endings
- **UI sounds**: Click feedback for interactions

### Audio Features
- Web Audio API synthesis
- Volume control
- Enable/disable toggle
- No external audio files required

## 📱 Mobile Support

### Responsive Design
- Adaptive layout for all screen sizes
- Touch-friendly controls
- Optimized performance for mobile devices
- Portrait and landscape orientation support

### Mobile-Specific Features
- Touch gesture recognition
- Haptic feedback (where supported)
- Reduced animations for better performance
- Battery-conscious BOTsettings

## 🔍 Debug Features

### Development Tools
```javascript
// Debug console commands
window.debug.logState()     // Log current game state
window.debug.logAI()        // Log BOTperformance stats
window.debug.newEasyGame()  // Start easy game quickly
window.debug.benchmarkAI()  // Performance testing
```

### Performance Monitoring
- Memory usage tracking
- Frame rate monitoring
- BOTsearch statistics
- Cache performance metrics

## 🎯 Advanced Strategies

### For Human Players
1. **Create Deadlocks**: Push boxes into corners where they can't be moved
2. **Block Pathways**: Position yourself to prevent BOTaccess to boxes
3. **Force Bad Moves**: Make the BOTchoose suboptimal positions
4. **Control Center**: Maintain central board control

### BOTAlgorithms
1. **Hungarian Assignment**: Optimal box-to-goal matching
2. **Deadlock Detection**: Identify impossible positions early
3. **Mobility Analysis**: Maintain movement freedom
4. **Look-ahead Planning**: Multi-move strategic thinking

## 🚧 Future Enhancements

### Planned Features
- [ ] **Stage 3**: Intelligent chat assistant
- [ ] **Multiplayer**: Online human vs human
- [ ] **Level Editor**: Create custom puzzles
- [ ] **BOTTraining**: Machine learning improvements
- [ ] **Tournament Mode**: Multiple BOTdifficulties
- [ ] **Analytics**: Advanced performance tracking

### Technical Improvements
- [ ] **WebGL Rendering**: Hardware-accelerated graphics
- [ ] **Web Workers**: Threaded BOTprocessing
- [ ] **PWA Features**: Offline support, app installation
- [ ] **WebAssembly**: Performance-critical algorithms
- [ ] **Real-time Multiplayer**: WebRTC/WebSocket support

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- **Sokoban**: Original puzzle game by Hiroyuki Imabayashi
- **Alpha-Beta Pruning**: Classic BOTgame-tree search algorithm
- **Hungarian Algorithm**: Optimal assignment problem solution
- **Web Audio API**: Modern browser audio capabilities

---

**Built with ❤️ for the adversarial puzzle game community**

*Experience the thrill of strategic thinking against advanced AI!*