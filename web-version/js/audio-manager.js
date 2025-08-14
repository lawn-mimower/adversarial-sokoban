/**
 * Audio Manager for game sounds and effects
 * Handles sound effects, background music, and audio settings
 */

class AudioManager {
    constructor() {
        this.sounds = {};
        this.isEnabled = true;
        this.masterVolume = 0.7;
        this.audioContext = null;
        
        this.initialize();
    }

    initialize() {
        // Try to create audio context
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (error) {
            console.warn('Audio not supported:', error);
            this.isEnabled = false;
        }
        
        // Generate programmatic sounds
        this.generateSounds();
    }

    generateSounds() {
        if (!this.audioContext || !this.isEnabled) return;
        
        // Generate simple beep sounds programmatically
        this.sounds = {
            move: this.createTone(200, 0.1, 'sine'),
            push: this.createTone(150, 0.2, 'square'),
            success: this.createChord([262, 330, 392], 0.5), // C major chord
            error: this.createTone(100, 0.3, 'sawtooth'),
            win: this.createMelody([262, 294, 330, 349, 392, 440, 494, 523], 0.1),
            lose: this.createMelody([200, 180, 160, 140, 120], 0.2),
            click: this.createTone(800, 0.05, 'sine'),
            thinking: this.createTone(300, 0.1, 'triangle')
        };
    }

    createTone(frequency, duration, waveType = 'sine') {
        if (!this.audioContext) return null;
        
        return () => {
            if (!this.isEnabled) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.type = waveType;
            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
            
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(this.masterVolume * 0.3, this.audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        };
    }

    createChord(frequencies, duration) {
        if (!this.audioContext) return null;
        
        return () => {
            if (!this.isEnabled) return;
            
            frequencies.forEach((frequency, index) => {
                setTimeout(() => {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);
                    
                    oscillator.type = 'sine';
                    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
                    
                    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
                    gainNode.gain.linearRampToValueAtTime(this.masterVolume * 0.2, this.audioContext.currentTime + 0.01);
                    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
                    
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + duration);
                }, index * 50);
            });
        };
    }

    createMelody(frequencies, noteDuration) {
        if (!this.audioContext) return null;
        
        return () => {
            if (!this.isEnabled) return;
            
            frequencies.forEach((frequency, index) => {
                setTimeout(() => {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);
                    
                    oscillator.type = 'sine';
                    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
                    
                    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
                    gainNode.gain.linearRampToValueAtTime(this.masterVolume * 0.25, this.audioContext.currentTime + 0.01);
                    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + noteDuration);
                    
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + noteDuration);
                }, index * noteDuration * 1000);
            });
        };
    }

    play(soundName) {
        if (!this.isEnabled || !this.sounds[soundName]) {
            return;
        }
        
        try {
            // Resume audio context if suspended (required by browsers)
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
            
            this.sounds[soundName]();
        } catch (error) {
            console.warn('Failed to play sound:', error);
        }
    }

    setEnabled(enabled) {
        this.isEnabled = enabled;
    }

    setVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
    }

    // Convenient methods for common game events
    playMove() { this.play('move'); }
    playPush() { this.play('push'); }
    playSuccess() { this.play('success'); }
    playError() { this.play('error'); }
    playWin() { this.play('win'); }
    playLose() { this.play('lose'); }
    playClick() { this.play('click'); }
    playThinking() { this.play('thinking'); }
}

// Create global audio manager instance
window.audioManager = new AudioManager();

// Add click sounds to buttons
document.addEventListener('DOMContentLoaded', () => {
    // Add click sound to all buttons
    document.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => {
            window.audioManager.playClick();
        });
    });
    
    // Add click sound to selectable elements
    document.querySelectorAll('select').forEach(select => {
        select.addEventListener('change', () => {
            window.audioManager.playClick();
        });
    });
});