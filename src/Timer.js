import Utils from "../core/framework/Utils";
import SETTINGS from "../game-timer.json";

/**
 * Timer (Stopwatch)
 * -----------------
 * 1. Appears large in the center with a smooth scale-up & fade-in.
 * 2. Simulates crown button click and starts running/ticking.
 * 3. Smoothly animates and glides from the center into the top-right corner.
 * 4. Stays locked in the corner for the entire game without any abrupt jumping or snapping.
 */
export default class Timer extends Phaser.GameObjects.Container {
    constructor({ scene, container, onTimeout, gameFinalTime }) {
        super(scene, 0, 0);

        this._onTimeout = onTimeout;
        this._gameFinalTime = (typeof gameFinalTime === 'number' && gameFinalTime > 0)
            ? gameFinalTime
            : (SETTINGS.gameFinalTime || 3000);
        this._elapsedMs = 0;
        this._running = false;
        this._triggered = false;
        this._inCorner = false;

        this._build();

        container.add(this);
        this.setDepth(SETTINGS.depth || 10);

        this.addProperties(['pos', 'scale']);
        this.setAlign('Center');
        this.alpha = 0;

        // ── Per-frame tick ────────────────────────────────────────────────────
        const sceneRef = this.scene;
        sceneRef.events.on('update', this._tick, this);
        sceneRef.events.once('shutdown', () => {
            sceneRef.events.off('update', this._tick, this);
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Construction
    // ─────────────────────────────────────────────────────────────────────────

    _build() {
        const cfg = SETTINGS;
        const S = 582 / 175; // Texture compensation factor for 30% texture size

        // Background
        this._bg = this.scene.add.image(0, 0, 'timer_bg');
        this._bg.setScale(S);
        this._bg.setDepth((cfg.bg && cfg.bg.depth) || 0);
        this.add(this._bg);

        // Countdown text above the clock face (Uses project font: Inter)
        const textCfg = cfg.text || {};
        const textStyle = {
            fontFamily: textCfg.fontFamily || 'inter_18pt-regular, Inter_18pt-Regular, Inter, sans-serif',
            fontSize: `${textCfg.fontSize || 268}px`,
            color: textCfg.color || '#f51f1f',
            stroke: textCfg.stroke || '#999999',
            strokeThickness: textCfg.strokeThickness || 2,
            fontStyle: 'bold'
        };
        if (textCfg.backgroundColor) {
            textStyle.backgroundColor = textCfg.backgroundColor;
        }

        this._countdownText = this.scene.add.text(textCfg.offsetX || -15, textCfg.offsetY || 16, '', textStyle)
            .setOrigin(0.5, 0.5)
            .setDepth(textCfg.depth || 5);

        if (typeof textCfg.alpha === 'number') {
            this._countdownText.setAlpha(textCfg.alpha);
        }

        this.add(this._countdownText);

        // Crown button – bottom-centre anchored to the top edge of the bg
        const btnCfg = cfg.btn || {};
        this._btnBaseX = btnCfg.offsetX || -26;
        this._btnBaseY = -this._bg.displayHeight * 0.5 + (btnCfg.topOffsetY !== undefined ? btnCfg.topOffsetY : 16);
        this._btn = this.scene.add.image(this._btnBaseX, this._btnBaseY, 'timer_btn');
        this._btn.setOrigin(0.5, 1.0);
        this._btn.setScale(S);
        this._btn.setDepth(btnCfg.depth || 2);
        this.add(this._btn);

        // Seconds hand – rotate around its own center
        const clockCenterOffsetY = cfg.clockCenterOffsetY !== undefined ? cfg.clockCenterOffsetY : 50;
        const arrowSCfg = cfg.arrowS || {};
        this._arrowS = this.scene.add.image(arrowSCfg.offsetX || -24.5, (arrowSCfg.offsetY || -18) + clockCenterOffsetY, 'timer_arrow_s');
        this._arrowS.setOrigin(0.5, 0.5);
        this._arrowS.setScale(S);
        this._arrowS.setDepth(arrowSCfg.depth || 4);
        this.add(this._arrowS);

        // Milliseconds hand – rotate around its own center
        const arrowMsCfg = cfg.arrowMs || {};
        this._arrowMs = this.scene.add.image(arrowMsCfg.offsetX || -24.5, (arrowMsCfg.offsetY || -104) + clockCenterOffsetY, 'timer_arrow_ms');
        this._arrowMs.setOrigin(0.5, 0.5);
        this._arrowMs.setScale(S);
        this._arrowMs.setDepth(arrowMsCfg.depth || 3);
        this.add(this._arrowMs);

        this.sort('depth');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Public API
    // ─────────────────────────────────────────────────────────────────────────

    start(onStarted) {
        this._reset();
        this._playCenterAppearanceAndFlow(onStarted);
    }

    stop() {
        this._running = false;
    }

    stopAndReset() {
        this._running = false;
        this._reset();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Internals
    // ─────────────────────────────────────────────────────────────────────────

    _reset() {
        this._elapsedMs = 0;
        this._triggered = false;
        this._running = false;
        this._inCorner = false;
        const finalTime = this._gameFinalTime || SETTINGS.gameFinalTime || 3000;
        this._lastDisplayedSeconds = Math.ceil((finalTime * 10) / 1000);
        if (this._arrowS) this._arrowS.rotation = 0;
        if (this._arrowMs) this._arrowMs.rotation = 0;
        this.rotation = 0;
        this.setVisible(true);
        this._updateCountdownText(this._lastDisplayedSeconds);
        this.scene.tweens.killTweensOf(this._btn);
        this.scene.tweens.killTweensOf(this._countdownText);
        this.scene.tweens.killTweensOf(this);
        if (this._bg) this._bg.clearTint();
        if (this._btn) {
            this._btn.y = this._btnBaseY;
            this._btn.rotation = 0;
        }
    }

    _playCenterAppearanceAndFlow(onStarted) {
        const isPortrait = this.scene.game.size ? this.scene.game.size.isPortrait : true;
        const centerScale = isPortrait ? 0.72 : 0.85;

        // 1. Start centered on screen
        this.setAlign('Center');
        this.px = 0;
        this.py = 0;
        this.lx = 0;
        this.ly = 0;
        this.setCustomPosition(0, 0);

        this.setScale(centerScale * 0.45);
        this.setAlpha(0);

        // 2. Smooth scale-up and fade-in in the center
        this.scene.tweens.add({
            targets: this,
            alpha: 1,
            scaleX: centerScale,
            scaleY: centerScale,
            duration: 420,
            ease: 'Back.Out',
            onComplete: () => {
                // 3. Button press click & start countdown
                this._simulateButtonClick(() => {
                    this._running = true;
                    if (onStarted) onStarted();

                    // 4. Smoothly glide to the corner
                    this.scene.time.delayedCall(120, () => {
                        this._glideToCorner();
                    });
                });
            }
        });
    }

    _simulateButtonClick(onComplete) {
        const cfg = SETTINGS.btn || {};
        const origY = this._btnBaseY;

        this.scene.tweens.add({
            targets: this._btn,
            y: origY + (cfg.pressOffsetY || 10),
            duration: 100,
            ease: 'Cubic.Out',
            yoyo: true
        });

        this.scene.tweens.add({
            targets: this,
            rotation: -0.015,
            duration: 110,
            ease: 'Cubic.Out',
            yoyo: true,
            onComplete
        });
    }

    _glideToCorner(onComplete) {
        const size = this.scene.game.size;
        const isPortrait = size ? size.isPortrait : true;

        const orientationScale = SETTINGS.timerScale || { portrait: 0.7, landscape: 1.2 };
        const globalScale = SETTINGS.globalScale || 0.3;
        const targetScaleP = globalScale * orientationScale.portrait;
        const targetScaleL = globalScale * orientationScale.landscape;
        const targetCornerScale = isPortrait ? targetScaleP : targetScaleL;

        const targetAlign = (SETTINGS.container && (isPortrait ? (SETTINGS.container.pAlign || SETTINGS.container.align) : (SETTINGS.container.lAlign || SETTINGS.container.align))) || 'Top Right';
        const cleanAlign = targetAlign.replace('Rigth', 'Right');

        const targetPx = (SETTINGS.container && SETTINGS.container.portraitX) !== undefined ? SETTINGS.container.portraitX : -50;
        const targetPy = (SETTINGS.container && SETTINGS.container.portraitY) !== undefined ? SETTINGS.container.portraitY : 70;
        const targetLx = (SETTINGS.container && SETTINGS.container.landscapeX) !== undefined ? SETTINGS.container.landscapeX : -120;
        const targetLy = (SETTINGS.container && SETTINGS.container.landscapeY) !== undefined ? SETTINGS.container.landscapeY : 140;

        // Current world coords in center
        const startX = this.x;
        const startY = this.y;
        const startScale = this.scaleX;

        // Calculate target world position in corner
        const alignObj = { align: cleanAlign, scene: this.scene };
        const targetWorldX = Utils.getAlignX(alignObj) + (isPortrait ? targetPx : targetLx);
        const targetWorldY = Utils.getAlignY(alignObj) + (isPortrait ? targetPy : targetLy);

        const tweenProgress = { t: 0 };
        this.scene.tweens.add({
            targets: tweenProgress,
            t: 1,
            duration: 680,
            ease: 'Cubic.InOut',
            onUpdate: () => {
                const t = tweenProgress.t;
                const currentWorldX = startX + (targetWorldX - startX) * t;
                const currentWorldY = startY + (targetWorldY - startY) * t;
                const currentScale = startScale + (targetCornerScale - startScale) * t;

                this.x = currentWorldX;
                this.y = currentWorldY;
                this.setScale(currentScale);
            },
            onComplete: () => {
                this._inCorner = true;
                this.setAlign(cleanAlign);
                this.px = targetPx;
                this.py = targetPy;
                this.lx = targetLx;
                this.ly = targetLy;
                this.pScaleX = this.pScaleY = targetScaleP;
                this.lScaleX = this.lScaleY = targetScaleL;
                this.setCustomPosition(isPortrait ? targetPx : targetLx, isPortrait ? targetPy : targetLy);
                this.setScale(targetCornerScale);

                if (onComplete) onComplete();
            }
        });
    }

    _tick(time, delta) {
        if (!this._running) return;

        this._elapsedMs += delta;

        // timer_arrow_ms : 1 full rotation (2π rad) every 1 000 ms
        if (this._arrowMs) this._arrowMs.rotation = (this._elapsedMs / 1000) * Math.PI * 2;
        // timer_arrow_s : 1 full rotation (2π rad) every 60 000 ms
        if (this._arrowS) this._arrowS.rotation = (this._elapsedMs / 60000) * Math.PI * 2;

        const finalTime = this._gameFinalTime || SETTINGS.gameFinalTime || 3000;
        const remainingMs = Math.max(0, finalTime * 10 - this._elapsedMs);
        const remainingSeconds = Math.ceil(remainingMs / 1000);

        if (remainingSeconds !== this._lastDisplayedSeconds) {
            this._lastDisplayedSeconds = remainingSeconds;
            this._updateCountdownText(remainingSeconds);
            if (remainingSeconds > 0) {
                this._twitchCountdownText();
            }

            const warnCfg = SETTINGS.warning || {};
            if (remainingSeconds > 0 && remainingSeconds <= (warnCfg.thresholdSeconds || 10)) {
                this._flashWarning();
                this._twitchTimer();
            }
        }

        if (!this._triggered && this._elapsedMs >= finalTime * 10) {
            this._triggered = true;
            this._running = false;
            this._startTimeoutSequence();
        }
    }

    _updateCountdownText(seconds) {
        if (this._countdownText) {
            this._countdownText.setText(`${seconds}`);
        }
    }

    _twitchCountdownText() {
        const cfg = SETTINGS.text || {};
        this.scene.tweens.killTweensOf(this._countdownText);
        this.scene.tweens.add({
            targets: this._countdownText,
            scaleX: cfg.twitchScale || 1.15,
            scaleY: cfg.twitchScale || 1.15,
            duration: cfg.twitchDurationMs || 80,
            ease: 'Power1',
            yoyo: true
        });
    }

    _twitchTimer() {
        if (!this._inCorner) return;
        const cfg = SETTINGS.warning || {};
        this.scene.tweens.killTweensOf(this);
        const isPortrait = this.scene.game.size ? this.scene.game.size.isPortrait : true;
        const orientationScale = SETTINGS.timerScale || { portrait: 0.7, landscape: 1.2 };
        const globalScale = SETTINGS.globalScale || 0.3;
        const baseScale = globalScale * (isPortrait ? orientationScale.portrait : orientationScale.landscape);

        this.scene.tweens.add({
            targets: this,
            scaleX: baseScale * (cfg.twitchScale || 1.08),
            scaleY: baseScale * (cfg.twitchScale || 1.08),
            duration: cfg.twitchDurationMs || 120,
            ease: 'Power1',
            yoyo: true
        });
    }

    _startTimeoutSequence() {
        const cfg = SETTINGS.finalCountdown || {};
        const pulseDurationMs = cfg.timeoutSequenceDurationMs || 800;
        const pulseHalfDurationMs = pulseDurationMs / 2;

        this.scene.tweens.killTweensOf(this);
        this.scene.tweens.killTweensOf(this._countdownText);
        this.rotation = 0;
        this._updateCountdownText(0);

        try {
            Utils.addAudio(this.scene, 'fail', cfg.failSoundVolume || 1);
        } catch(e) {}

        const isPortrait = this.scene.game.size ? this.scene.game.size.isPortrait : true;
        const orientationScale = SETTINGS.timerScale || { portrait: 0.7, landscape: 1.2 };
        const globalScale = SETTINGS.globalScale || 0.3;
        const baseScale = this._inCorner
            ? (globalScale * (isPortrait ? orientationScale.portrait : orientationScale.landscape))
            : this.scaleX;

        this.scene.tweens.add({
            targets: this,
            scaleX: baseScale * 1.15,
            scaleY: baseScale * 1.15,
            duration: pulseHalfDurationMs,
            ease: 'Sine.InOut',
            yoyo: true,
            onComplete: () => this._fadeOutAfterTimeout()
        });

        this.scene.tweens.add({
            targets: this._countdownText,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: pulseHalfDurationMs,
            ease: 'Sine.InOut',
            yoyo: true
        });
    }

    _fadeOutAfterTimeout() {
        const cfg = SETTINGS.finalCountdown || {};

        this.scene.tweens.add({
            targets: this,
            alpha: 0,
            duration: cfg.timeoutFadeDurationMs || 300,
            ease: 'Linear',
            onComplete: () => {
                this.setVisible(false);
                if (this._onTimeout) {
                    this._onTimeout();
                }
            }
        });
    }

    _flashWarning() {
        const cfg = SETTINGS.warning || {};
        const blinkColor = cfg.blinkColor || '#fbcdcd';
        const colorVal = typeof blinkColor === 'string' ? parseInt(blinkColor.replace('#', ''), 16) : blinkColor;
        if (this._bg) {
            this._bg.setTint(colorVal);
            this.scene.time.delayedCall(cfg.blinkDurationMs || 150, () => {
                if (this._bg && this._bg.clearTint) {
                    this._bg.clearTint();
                }
            });
        }
    }
}
