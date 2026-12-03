class PuzzleAudio {
  constructor(sounds, music) {
    this.sounds = sounds;
    this.music = music;
    this.musicId = null;
    this.musicRequested = false;
    this.muted = false;
    this.clips = new Map();
    this.playingEffects = new Set();
    this.disposed = false;
  }

  warmUp() {
    Object.entries({ ...this.sounds, music: this.music }).forEach(([key, sound]) => {
      cc.resources.load(sound.asset, cc.AudioClip, (error, clip) => {
        if (!error && !this.disposed) {
          this.clips.set(key, clip);
          if (key === 'music' && this.musicRequested) {
            this.startMusic();
          }
        }
      });
    });
  }

  play(key) {
    const clip = this.clips.get(key);
    const sound = this.sounds[key];
    if (this.muted || !clip || !sound) {
      return;
    }

    const id = cc.audioEngine.play(clip, false, sound.volume);
    if (id >= 0) {
      this.playingEffects.add(id);
      cc.audioEngine.setFinishCallback(id, () => this.playingEffects.delete(id));
    }
  }

  startMusic() {
    this.musicRequested = true;
    const clip = this.clips.get('music');
    if (this.disposed || !clip || this.musicId !== null) {
      return;
    }

    const id = cc.audioEngine.play(clip, true, this.muted ? 0 : this.music.volume);
    if (id >= 0) {
      this.musicId = id;
    }
  }

  toggle() {
    this.muted = !this.muted;
    if (this.musicId !== null) {
      cc.audioEngine.setVolume(this.musicId, this.muted ? 0 : this.music.volume);
    }
    return !this.muted;
  }

  dispose() {
    this.disposed = true;
    if (this.musicId !== null) {
      cc.audioEngine.stop(this.musicId);
      this.musicId = null;
    }
    this.playingEffects.forEach((id) => cc.audioEngine.stop(id));
    this.playingEffects.clear();
    this.clips.clear();
  }
}

module.exports = PuzzleAudio;
