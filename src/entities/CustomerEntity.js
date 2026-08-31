import Utils from '../../core/framework/Utils';

export default class CustomerEntity {
    constructor(scene, parentContainer, {
        px = -90,
        py = -790,
        lx = -90,
        ly = -790,
        pScale = 0.82,
        lScale = 0.82,
        depth = 10,
        spineKey = 'cat 2',
        skin = 'default',
        idleAnimation = 'Idle',
        happyAnimation = 'Happy',
        sadAnimation = 'Sad',
        smileAnimation = 'Smile',
        moodAnimations = ['Happy', 'Smile', 'Sad'],
        initialMoves = 37,
        maxMoves = 37,
        moodIntervalMin = 2000,
        moodIntervalMax = 6000
    } = {}) {
        this.scene = scene;
        this.parentContainer = parentContainer;
        this.targetPx = px;
        this.targetPy = py;
        this.spineKey = spineKey;
        this.skin = skin;
        this.idleAnimation = idleAnimation || 'Idle';
        this.happyAnimation = happyAnimation || 'Happy';
        this.sadAnimation = sadAnimation || 'Sad';
        this.smileAnimation = smileAnimation || 'Smile';
        this.moodAnimations = Array.isArray(moodAnimations) && moodAnimations.length > 0
            ? moodAnimations
            : ['Happy', 'Smile', 'Sad'];
        this.initialMoves = initialMoves;
        this.maxMoves = maxMoves || initialMoves;
        this.moodIntervalMin = moodIntervalMin;
        this.moodIntervalMax = moodIntervalMax;

        this._isPlayingReaction = false;
        this._isPeriodicRunning = false;
        this._periodicTimer = null;

        this.currentMoodAnimation = this.getMoodAnimation(this.initialMoves, this.maxMoves);

        const hasSpine = !!(window.SpinePlugin && this.scene.spine && (
            this.scene.cache.custom?.spine?.has(this.spineKey) ||
            this.scene.cache.json?.has(this.spineKey)
        ));

        if (hasSpine) {
            const spineContainer = new window.SpinePlugin.SpineContainer(scene, scene.spine, 0, 0);
            const spineObj = new window.SpinePlugin.SpineGameObject(
                scene,
                scene.spine,
                25,
                213.5,
                this.spineKey,
                this.idleAnimation,
                true
            );

            spineContainer.add(spineObj);
            if (scene.sys.updateList) {
                scene.sys.updateList.add(spineObj);
            }

            try {
                spineObj.setSkinByName(this.skin);
                spineObj.skeleton.setSlotsToSetupPose();
                if (typeof spineObj.setAnimation === 'function') {
                    spineObj.setAnimation(0, this.idleAnimation, true);
                } else if (spineObj.animationState) {
                    spineObj.animationState.setAnimation(0, this.idleAnimation, true);
                }
            } catch (e) {}

            this.spineObj = spineObj;
            this.spineContainer = spineContainer;
            this.sprite = spineContainer;
        } else {
            this.sprite = this.scene.add.sprite(0, 0, 'customer');
            this.sprite.setOrigin(0.5, 0.5);
            this.spineObj = null;
            this.spineContainer = null;
        }

        this.sprite.setDepth(depth);
        Utils.addDefaultProperties(this.sprite);
        this.sprite.addProperties(['pos', 'scale']);
        this.sprite.setAlign('Bottom');

        this.sprite.px = px;
        this.sprite.py = py;
        this.sprite.lx = lx;
        this.sprite.ly = ly;
        this.sprite.pScaleX = this.sprite.pScaleY = pScale;
        this.sprite.lScaleX = this.sprite.lScaleY = lScale;

        this.parentContainer.add(this.sprite);
    }

    getMoodAnimation(remainingMoves, maxMoves) {
        const total = maxMoves || this.maxMoves || 37;
        const current = Math.max(0, remainingMoves !== undefined ? remainingMoves : total);
        const count = this.moodAnimations.length;

        if (count === 0) return this.happyAnimation || 'Happy';
        if (count === 1) return this.moodAnimations[0];
        if (current <= 0) return this.moodAnimations[count - 1];

        const tierSize = total / count;
        const tierIndex = Math.min(count - 1, Math.max(0, Math.floor((total - current) / tierSize)));
        return this.moodAnimations[tierIndex];
    }

    updateMoves(remainingMoves, maxMoves) {
        if (maxMoves) {
            this.maxMoves = maxMoves;
        }
        this.currentMoodAnimation = this.getMoodAnimation(remainingMoves, this.maxMoves);
    }

    hideOffscreen() {
        this._stopPeriodicMood();
        this.scene.tweens.killTweensOf(this.sprite);
        this.sprite.px = -600;
        this.sprite.lx = -600;
        if (this.sprite.setCustomPosition) {
            this.sprite.setCustomPosition(this.sprite.px, this.sprite.py);
        }
    }

    slideIn(onComplete) {
        this.hideOffscreen();

        this.scene.tweens.add({
            targets: this.sprite,
            px: this.targetPx,
            lx: this.targetPx,
            duration: 650,
            ease: 'Back.Out',
            onUpdate: () => {
                if (this.sprite.setCustomPosition) {
                    this.sprite.setCustomPosition(this.sprite.px, this.sprite.py);
                }
            },
            onComplete: () => {
                this.sprite.px = this.targetPx;
                this.sprite.lx = this.targetPx;
                this._playEntranceSequence(() => {
                    if (onComplete) onComplete();
                });
            }
        });
    }

    _playEntranceSequence(onComplete) {
        if (!this.spineObj) {
            this._startIdleAnimation();
            this._startPeriodicMood();
            if (onComplete) onComplete();
            return;
        }

        try {
            this._isPlayingReaction = true;
            if (typeof this.spineObj.setAnimation === 'function') {
                this.spineObj.setAnimation(0, this.happyAnimation, false);
                this.spineObj.addAnimation(0, this.idleAnimation, true, 0);
            } else if (this.spineObj.animationState) {
                this.spineObj.animationState.setAnimation(0, this.happyAnimation, false);
                this.spineObj.animationState.addAnimation(0, this.idleAnimation, true, 0);
            }
        } catch (e) {}

        this.scene.time.delayedCall(1600, () => {
            this._isPlayingReaction = false;
            this._startPeriodicMood();
            if (onComplete) onComplete();
        });
    }

    _startPeriodicMood() {
        this._stopPeriodicMood();
        this._isPeriodicRunning = true;
        this._scheduleNextPeriodicMood();
    }

    _stopPeriodicMood() {
        this._isPeriodicRunning = false;
        if (this._periodicTimer) {
            this._periodicTimer.remove(false);
            this._periodicTimer = null;
        }
    }

    _scheduleNextPeriodicMood() {
        if (!this._isPeriodicRunning || !this.scene || this.scene.gameOver) {
            return;
        }

        const min = this.moodIntervalMin || 2000;
        const max = this.moodIntervalMax || 6000;
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;
        this._periodicTimer = this.scene.time.delayedCall(delay, () => {
            this._triggerPeriodicMood();
        });
    }

    _triggerPeriodicMood() {
        if (!this._isPeriodicRunning || !this.scene || this.scene.gameOver) {
            return;
        }

        if (this._isPlayingReaction || !this.spineObj) {
            this._scheduleNextPeriodicMood();
            return;
        }

        try {
            const moodAnim = this.currentMoodAnimation || this.happyAnimation || 'Happy';
            if (typeof this.spineObj.setAnimation === 'function') {
                this.spineObj.setAnimation(0, moodAnim, false);
                this.spineObj.addAnimation(0, this.idleAnimation, true, 0);
            } else if (this.spineObj.animationState) {
                this.spineObj.animationState.setAnimation(0, moodAnim, false);
                this.spineObj.animationState.addAnimation(0, this.idleAnimation, true, 0);
            }
        } catch (e) {}

        this.scene.time.delayedCall(1500, () => {
            this._scheduleNextPeriodicMood();
        });
    }

    _startIdleAnimation() {
        if (this.spineObj) {
            try {
                if (typeof this.spineObj.setAnimation === 'function') {
                    this.spineObj.setAnimation(0, this.idleAnimation, true);
                } else if (this.spineObj.animationState) {
                    this.spineObj.animationState.setAnimation(0, this.idleAnimation, true);
                }
            } catch (e) {}
            return;
        }

        this.scene.tweens.killTweensOf(this.sprite);
        this.scene.tweens.add({
            targets: this.sprite,
            y: '-=5',
            duration: 1400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut'
        });
    }

    reactHappy(onComplete) {
        this._stopPeriodicMood();

        if (this.spineObj) {
            try {
                this._isPlayingReaction = true;
                const animName = this.happyAnimation || 'Happy';
                if (typeof this.spineObj.setAnimation === 'function') {
                    this.spineObj.setAnimation(0, animName, false);
                    this.spineObj.addAnimation(0, this.idleAnimation, true, 0);
                } else if (this.spineObj.animationState) {
                    this.spineObj.animationState.setAnimation(0, animName, false);
                    this.spineObj.animationState.addAnimation(0, this.idleAnimation, true, 0);
                }
            } catch (e) {}

            this.scene.time.delayedCall(1500, () => {
                this._isPlayingReaction = false;
                if (!this.scene?.gameOver) {
                    this._startPeriodicMood();
                }
                if (onComplete) onComplete();
            });
            return;
        }

        this.scene.tweens.killTweensOf(this.sprite);
        this.scene.tweens.add({
            targets: this.sprite,
            y: '-=18',
            pScaleX: this.sprite.pScaleX * 1.08,
            pScaleY: this.sprite.pScaleY * 1.08,
            duration: 220,
            yoyo: true,
            repeat: 3,
            ease: 'Back.Out',
            onComplete: () => {
                this._startIdleAnimation();
                if (onComplete) onComplete();
            }
        });
    }

    reactSad(onComplete) {
        this._stopPeriodicMood();

        if (this.spineObj) {
            try {
                this._isPlayingReaction = true;
                const animName = this.sadAnimation || 'Sad';
                if (typeof this.spineObj.setAnimation === 'function') {
                    this.spineObj.setAnimation(0, animName, false);
                    this.spineObj.addAnimation(0, this.idleAnimation, true, 0);
                } else if (this.spineObj.animationState) {
                    this.spineObj.animationState.setAnimation(0, animName, false);
                    this.spineObj.animationState.addAnimation(0, this.idleAnimation, true, 0);
                }
            } catch (e) {}

            this.scene.time.delayedCall(1500, () => {
                this._isPlayingReaction = false;
                if (onComplete) onComplete();
            });
        }
    }
}
