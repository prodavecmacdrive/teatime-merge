export default class TutorialHelperSystem {
    constructor(scene, mainContainer, tableContainer, bounds, timeoutMs = 3000, depth = 999) {
        this.scene = scene;
        this.mainContainer = mainContainer;
        this.tableContainer = tableContainer;
        this.bounds = bounds;
        this.timeoutMs = timeoutMs;
        this.depth = depth;

        this.helperSprite = null;
        this.idleTimer = null;
        this.isShowing = false;
        this.swipeTween = null;

        this._createHelperSprite();
    }

    _createHelperSprite() {
        this.helperSprite = this.scene.add.sprite(0, 0, 'helper');
        this.helperSprite.setOrigin(0.3, 0.15); // Pivot at fingertip
        this.helperSprite.setDepth(this.depth);
        this.helperSprite.setScale(0.25 * (830 / 166));
        this.helperSprite.setAlpha(0);
        this.helperSprite.setVisible(false);

        // Add directly to mainContainer at highest z-index
        this.mainContainer.add(this.helperSprite);
    }

    resetTimer() {
        this.hideHelper();

        if (this.idleTimer) {
            this.idleTimer.remove(false);
            this.idleTimer = null;
        }

        if (!this.scene.gameOver) {
            this.idleTimer = this.scene.time.delayedCall(this.timeoutMs, () => {
                this.showHelper();
            });
        }
    }

    showHelper() {
        if (this.isShowing || this.scene.gameOver) return;
        this.isShowing = true;

        const tableScale = (this.tableContainer && this.tableContainer.scaleX) || 1;
        const tableX = (this.tableContainer && this.tableContainer.x) || 0;
        const tableY = (this.tableContainer && this.tableContainer.y) || 0;
        const localStartY = this.bounds.shooterSpawnY !== undefined
            ? this.bounds.shooterSpawnY
            : (this.bounds.startLineY !== undefined ? this.bounds.startLineY : 115);

        const startY = tableY + localStartY * tableScale;
        const leftX = tableX - 80 * tableScale;
        const rightX = tableX + 80 * tableScale;
        const centerX = tableX;
        const baseScale = 0.25 * (830 / 166) * tableScale;
        const pressedScale = baseScale * 0.82;

        this.helperSprite.setDepth(this.depth);
        this.helperSprite.setPosition(centerX, startY + 25 * tableScale);
        this.helperSprite.setScale(baseScale);
        this.helperSprite.setAlpha(0);
        this.helperSprite.setVisible(true);

        this.scene.tweens.killTweensOf(this.helperSprite);

        // 1. Fade in and slide to shooter position
        this.scene.tweens.add({
            targets: this.helperSprite,
            alpha: 1,
            y: startY,
            duration: 300,
            ease: 'Power2.Out',
            onComplete: () => {
                // 2. Simulate Press-and-Hold (press down without releasing)
                this.scene.tweens.add({
                    targets: this.helperSprite,
                    scaleX: pressedScale,
                    scaleY: pressedScale,
                    duration: 180,
                    ease: 'Power2.Out',
                    onComplete: () => {
                        // 3. Continuous swipe/drag back and forth while remaining pressed
                        this._startPressedSwipeLoop(leftX, rightX, centerX, pressedScale);
                    }
                });
            }
        });
    }

    _startPressedSwipeLoop(leftX, rightX, centerX, pressedScale) {
        if (!this.isShowing) return;

        if (this.swipeTween) {
            this.swipeTween.stop();
            this.swipeTween = null;
        }

        // Continuous press-and-hold drag back and forth
        this.swipeTween = this.scene.tweens.timeline({
            loop: -1,
            tweens: [
                {
                    targets: this.helperSprite,
                    x: rightX,
                    duration: 700,
                    ease: 'Sine.InOut'
                },
                {
                    targets: this.helperSprite,
                    x: leftX,
                    duration: 1000,
                    ease: 'Sine.InOut'
                },
                {
                    targets: this.helperSprite,
                    x: centerX,
                    duration: 500,
                    ease: 'Sine.InOut'
                }
            ]
        });
    }

    hideHelper() {
        if (!this.isShowing) return;
        this.isShowing = false;

        this.scene.tweens.killTweensOf(this.helperSprite);
        if (this.swipeTween) {
            this.swipeTween.stop();
            this.swipeTween = null;
        }

        this.scene.tweens.add({
            targets: this.helperSprite,
            alpha: 0,
            duration: 150,
            onComplete: () => {
                if (this.helperSprite) {
                    this.helperSprite.setVisible(false);
                }
            }
        });
    }

    destroy() {
        if (this.idleTimer) {
            this.idleTimer.remove(false);
            this.idleTimer = null;
        }
        if (this.swipeTween) {
            this.swipeTween.stop();
            this.swipeTween = null;
        }
        if (this.helperSprite) {
            this.helperSprite.destroy();
            this.helperSprite = null;
        }
    }
}
