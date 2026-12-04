const assets = require('./puzzle-assets');

class PuzzleAudio {
  constructor(sounds, music) {
    this.sounds = sounds;
    this.music = music;
    this.musicId = null;
    this.muted = false;
    this.playingEffects = new Set();
    this.effectGeneration = 0;
    this.disposed = false;
  }

  loadClip(asset) {
    return assets.load(asset, cc.AudioClip).catch(() => null);
  }

  play(key) {
    const sound = this.sounds[key];
    if (this.disposed || this.muted || !sound) {
      return;
    }
    const generation = this.effectGeneration;
    this.loadClip(sound.asset).then((clip) => {
      if (!clip || this.disposed || this.muted || generation !== this.effectGeneration) {
        return;
      }
      const id = cc.audioEngine.play(clip, false, sound.volume);
      if (id >= 0) {
        this.playingEffects.add(id);
        cc.audioEngine.setFinishCallback(id, () => this.playingEffects.delete(id));
      }
    });
  }

  startMusic() {
    if (this.disposed || this.muted || !this.music || this.musicId !== null) {
      return;
    }
    this.loadClip(this.music.asset).then((clip) => {
      if (!clip || this.disposed || this.muted || this.musicId !== null) {
        return;
      }
      const id = cc.audioEngine.play(clip, true, this.music.volume);
      if (id >= 0) {
        this.musicId = id;
      }
    });
  }

  toggle() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopEffects();
    }
    if (this.musicId !== null) {
      cc.audioEngine.setVolume(this.musicId, this.muted ? 0 : this.music.volume);
    } else if (!this.muted) {
      this.startMusic();
    }
    return !this.muted;
  }

  stopEffects() {
    this.effectGeneration += 1;
    this.playingEffects.forEach((id) => cc.audioEngine.stop(id));
    this.playingEffects.clear();
  }

  dispose() {
    this.disposed = true;
    if (this.musicId !== null) {
      cc.audioEngine.stop(this.musicId);
      this.musicId = null;
    }
    this.stopEffects();
  }
}

module.exports = PuzzleAudio;
