import Utils from '../../core/framework/Utils';

export default class OrderSystem {
    constructor(scene, targetLevel, callbacks) {
        this.scene = scene;
        this.targetLevel = targetLevel;
        this.callbacks = typeof callbacks === 'function'
            ? { onWin: (winPuck) => callbacks(true, winPuck), onLoss: () => callbacks(false) }
            : (callbacks || {});
        this.onGameComplete = typeof callbacks === 'function' ? callbacks : null;
        this.isOrderFulfilled = false;
    }

    checkPuck(puckLevel, puckEntity) {
        if (this.isOrderFulfilled) return;

        if (puckLevel >= this.targetLevel) {
            this.isOrderFulfilled = true;
            this._handleWin(puckEntity);
        }
    }

    _handleWin(winningPuck) {
        try {
            Utils.addAudio(this.scene, 'well_done', 1.0);
            this.scene.time.delayedCall(400, () => {
                try { Utils.addAudio(this.scene, 'say_splendid', 1.0); } catch (e) {}
            });
        } catch (e) {}

        if (this.callbacks && typeof this.callbacks.onWin === 'function') {
            this.callbacks.onWin(winningPuck);
        } else if (this.onGameComplete) {
            this.onGameComplete(true, winningPuck);
        }
    }

    handleOutOfMoves() {
        if (this.isOrderFulfilled) return;

        try {
            Utils.addAudio(this.scene, 'you_lose', 0.8);
        } catch (e) {}

        if (this.callbacks && typeof this.callbacks.onLoss === 'function') {
            this.callbacks.onLoss();
        } else if (this.onGameComplete) {
            this.onGameComplete(false);
        }
    }
}
