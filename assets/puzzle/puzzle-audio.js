class PuzzleAudio {
  constructor(sounds) {
    this.sounds = sounds;
    this.clips = new Map();
    this.playingEffects = new Set();
    this.disposed = false;

    Object.entries(sounds).forEach(([key, sound]) => {
      cc.resources.load(sound.asset, cc.AudioClip, (error, clip) => {
        if (!error && !this.disposed) {
          this.clips.set(key, clip);
        }
      });
    });
  }

  play(key) {
    const clip = this.clips.get(key);
    if (!clip) {
      return;
    }

    const id = cc.audioEngine.play(clip, false, this.sounds[key].volume);
    this.playingEffects.add(id);
    cc.audioEngine.setFinishCallback(id, () => this.playingEffects.delete(id));
  }

  dispose() {
    this.disposed = true;
    this.playingEffects.forEach((id) => cc.audioEngine.stop(id));
    this.playingEffects.clear();
    this.clips.clear();
  }
}

module.exports = PuzzleAudio;
