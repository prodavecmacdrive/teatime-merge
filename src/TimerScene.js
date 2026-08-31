import ParentScene from "../core/framework/components/Scene";
import Timer from "./Timer";
import SETTINGS from "../game-timer.json";

/**
 * TimerScene
 * ----------
 * A dedicated Phaser scene that hosts the global stopwatch timer.
 * It is launched once at the start of the first Game scene and is
 * NEVER stopped, so the timer persists across Game → TransitionScene
 * → Game transitions in multi-scene builds.
 *
 * Because TimerScene is registered last in the App scene list it
 * renders on top of both the Game scene and TransitionScene.
 */
export default class TimerScene extends ParentScene {
    constructor() {
        super('TimerScene');
        this._timer = null;
    }

    create() {
        window.App.timerScene = this;
    }

    /**
     * Launch or re-wire the timer.
     *
     * @param {function} onTimeout  – called when the countdown reaches zero
     * @param {function} [onStarted] – called when the timer is ready/ticking
     * @param {function} [onNearEnd] – optional callback
     * @param {number} [gameFinalTime] – time in centiseconds (e.g. 3000 = 30s)
     */
    launchTimer(onTimeout, onStarted, onNearEnd, gameFinalTime) {
        // Handle argument shifting if onNearEnd was omitted
        let finalTime = gameFinalTime;
        if (typeof onNearEnd === 'number' && finalTime === undefined) {
            finalTime = onNearEnd;
        }

        if (finalTime === undefined) {
            finalTime = SETTINGS.gameFinalTime;
        }

        if (typeof finalTime !== 'number' || finalTime <= 0) {
            this._timer?.stop();
            if (this._timer) this._timer.setVisible(false);
            if (onStarted) onStarted();
            return;
        }

        if (this._timer) {
            this._timer._onTimeout = onTimeout;
            this._timer._gameFinalTime = finalTime;
            if (onStarted) onStarted();
            return;
        }

        this._timer = new Timer({
            scene: this,
            container: this.mainContainer,
            onTimeout,
            gameFinalTime: finalTime
        });
        this._timer.start(onStarted);
    }

    /** Freeze the timer (game over without resetting). */
    stopTimer() {
        this._timer?.stop();
    }

    /** Freeze and reset hands to 12-o'clock (all scenes complete). */
    stopAndResetTimer() {
        this._timer?.stopAndReset();
    }

    /** Hide the timer (used just before FinalWindow appears). */
    hideTimer() {
        if (this._timer) this._timer.setVisible(false);
    }
}
