import { BitmapFont, Component, Game, JsonAsset, Node, Texture2D, _decorator, director, error as cc_error, game, isValid, view } from 'cc';
import * as __req_puzzle_audio from './puzzle-audio';
import * as __req_puzzle_presenter from './puzzle-presenter';
import * as __req_puzzle_view from './puzzle-view';
import * as __req_puzzle_ui from './puzzle-ui';
import * as __req_puzzle_config from './puzzle-config';
import * as __req_level_catalog from './level-catalog';
import * as __req_level_update from './level-update';
import '../default-assets-2d/scripts/legacy-node-compat';
const { ccclass, property } = _decorator;

const PuzzleAudio = ((__req_puzzle_audio as any).default ?? __req_puzzle_audio);
const PuzzlePresenter = ((__req_puzzle_presenter as any).default ?? __req_puzzle_presenter);
const PuzzleView = ((__req_puzzle_view as any).default ?? __req_puzzle_view);
const PuzzleUi = ((__req_puzzle_ui as any).default ?? __req_puzzle_ui);
const config = ((__req_puzzle_config as any).default ?? __req_puzzle_config);
const { loadCatalog, preparePrefabs } = ((__req_level_catalog as any).default ?? __req_level_catalog);
const { loadLevelUpdate } = ((__req_level_update as any).default ?? __req_level_update);

@ccclass('puzzle-game')
export default class PuzzleGame extends Component {
    // 2.x cc.Class instances accepted ad-hoc fields; keep that flexibility while porting.
    [key: string]: any;

    @property({ type: Texture2D })
    texture: Texture2D = null;

    @property
    levelUpdateUrl: string = "";

    @property({ type: BitmapFont })
    font: BitmapFont = null;

    @property({ type: BitmapFont })
    displayFont: BitmapFont = null;

    @property({ type: JsonAsset })
    displayMetrics: JsonAsset = null;

    onLoad () {
      if (game.renderType === Game.RENDER_TYPE_CANVAS) {
        throw new Error('Word Puzzle requires WebGL.');
      }

      this.audio = new PuzzleAudio(config.sounds, config.music);
      loadCatalog(config.mechanics).then(async (levels) => {
        await Promise.all([preparePrefabs(levels[0], true), PuzzleUi.prepareSkins(levels[0])]);
        if (!isValid(this, true)) {
          return;
        }
        this.openBoard({ ...config, levels });
      }).catch((error) => {
        cc_error(error);
        if (isValid(this, true)) {
          director.loadScene('loading');
        }
      });
    }

    openBoard (settings) {
      const displayMetrics = this.displayMetrics && this.displayMetrics.json;
      const ui = new PuzzleUi(this.texture, this.font, config.motion, this.displayFont, displayMetrics);
      this.view = new PuzzleView(this.node, settings, {
        reset: () => this.presenter.reset(),
        advance: () => this.presenter.advance(),
        toggleSound: () => this.audio.toggle(),
      }, ui);
      this.presenter = new PuzzlePresenter(settings, this.view, (cue, details) => {
        if (cue === 'button') {
          this.audio.startMusic();
        }
        this.view.showFeedback(cue, details);
        this.audio.play(cue);
      });
      this.scheduleOnce(() => {
        loadLevelUpdate(this.levelUpdateUrl, settings, (levels, version) => {
          if (isValid(this, true)) {
            this.presenter.updateLevels(levels, version);
          }
        });
      });
    }

    onEnable () {
      const { TOUCH_START, TOUCH_MOVE, TOUCH_END, TOUCH_CANCEL } = Node.EventType;
      this.node.on(TOUCH_START, this.onTouchStart, this);
      this.node.on(TOUCH_MOVE, this.onTouchMove, this);
      this.node.on(TOUCH_END, this.onTouchEnd, this);
      this.node.on(TOUCH_CANCEL, this.onTouchCancel, this);
      game.on(game.EVENT_HIDE, this.cancelDrag, this);
      view.on('canvas-resize', this.onResize, this);
    }

    onDisable () {
      const { TOUCH_START, TOUCH_MOVE, TOUCH_END, TOUCH_CANCEL } = Node.EventType;
      this.node.off(TOUCH_START, this.onTouchStart, this);
      this.node.off(TOUCH_MOVE, this.onTouchMove, this);
      this.node.off(TOUCH_END, this.onTouchEnd, this);
      this.node.off(TOUCH_CANCEL, this.onTouchCancel, this);
      game.off(game.EVENT_HIDE, this.cancelDrag, this);
      view.off('canvas-resize', this.onResize, this);
      this.cancelDrag();
    }

    onDestroy () {
      this.audio.dispose();
      if (this.presenter) {
        this.presenter.phase = 'disposed';
      }
    }

    onResize () {
      this.cancelDrag();
      if (this.view) {
        this.view.fitViewport();
      }
    }

    onTouchStart (event) {
      if (!this.presenter) {
        return;
      }
      this.audio.startMusic();
      this.presenter.beginDrag(event.getID(), event.getUILocation());
    }

    onTouchMove (event) {
      if (this.presenter) {
        this.presenter.moveDrag(event.getID(), event.getUILocation());
      }
    }

    onTouchEnd (event) {
      if (!this.presenter) {
        return;
      }
      this.onTouchMove(event);
      this.presenter.endDrag(event.getID(), false, event.getUILocation());
    }

    onTouchCancel (event) {
      if (this.presenter) {
        this.presenter.endDrag(event.getID(), true);
      }
    }

    cancelDrag () {
      if (this.presenter) {
        this.presenter.cancelDrag();
      }
    }
}
