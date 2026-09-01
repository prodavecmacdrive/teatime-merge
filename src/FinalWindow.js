import Utils from "../core/framework/Utils";
import SETTINGS from "../final-window-settings.json";

export default class FinalWindow {
    constructor({ scene, container, onCta }) {
        this._scene = scene;
        this._container = container;
        this._onCta = onCta;

        this.isShown = false;
        this._helperTimer = null;
        this._tapTween = null;
        this._buildElements();
        this.setVisible(false);
    }

    _buildElements() {
        const overlayCfg = SETTINGS.overlay || {};
        const failCfg = SETTINGS.failText || {};
        const btnCfg = SETTINGS.tryAgainButton || {};
        const helperCfg = SETTINGS.helper || {};

        // 1. Blurred / Dimmed Background Overlay (Depth 100)
        this._overlay = this._scene.add.graphics();
        this._overlay.fillStyle(0x0a0510, overlayCfg.fillAlpha !== undefined ? overlayCfg.fillAlpha : 0.78);
        this._overlay.fillRect(-3000, -3000, 6000, 6000);
        this._overlay.setCustomPosition(0, 0);
        this._overlay.setDepth(overlayCfg.depth || 100);
        this._overlay.setAlpha(0);
        this._overlay.setInteractive();
        this._overlay.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this._handleCtaClick();
        });
        this._container.add(this._overlay);

        // 2. Red "FAIL" Text (Depth 1005) for Loss Screen
        const failY = failCfg.y !== undefined ? failCfg.y : -140;
        this._failText = this._scene.add.text(0, failY, failCfg.text || 'FAIL', {
            fontFamily: failCfg.fontFamily || 'inter_18pt-regular, Inter_18pt-Regular, Inter, sans-serif',
            fontSize: failCfg.fontSize || '84px',
            color: failCfg.color || '#ff2a2a',
            fontStyle: 'bold',
            stroke: failCfg.stroke || '#2b0000',
            strokeThickness: failCfg.strokeThickness !== undefined ? failCfg.strokeThickness : 10,
            align: 'center'
        }).setOrigin(0.5, 0.5);
        this._failText.setDepth(failCfg.depth || 1005);
        this._failText.setAlpha(0);
        this._failText.addProperties(['pos', 'scale']);
        this._failText.setAlign('Center');
        this._failText.px = 0; this._failText.py = failY;
        this._failText.lx = 0; this._failText.ly = failY;
        this._container.add(this._failText);

        // 3. "Try Again" / "Play Now" Button (Depth 105, compensated for 20% texture size: 1238 / 248)
        const btnTexture = this._scene.textures.exists('try_again') ? 'try_again' : 'final_window_btn';
        this._tryAgainBtn = this._scene.add.sprite(0, 0, btnTexture);
        this._tryAgainBtn.setOrigin(0.5, 0.5);
        this._tryAgainBtn.setDepth(btnCfg.depth || 105);
        this._tryAgainBtn.setAlpha(0);
        this._tryAgainBtn.setScale(0);
        this._tryAgainBtn.addProperties(['pos', 'scale']);
        this._tryAgainBtn.setAlign('Center');
        this._tryAgainBtn.px = 0; this._tryAgainBtn.py = 0;
        this._tryAgainBtn.lx = 0; this._tryAgainBtn.ly = 0;
        const btnBaseScale = (btnCfg.scale !== undefined ? btnCfg.scale : 0.4) * (1238 / 248);
        this._tryAgainBtn.pScaleX = this._tryAgainBtn.pScaleY = btnBaseScale;
        this._tryAgainBtn.lScaleX = this._tryAgainBtn.lScaleY = btnBaseScale;
        this._tryAgainBtn.setInteractive();
        this._tryAgainBtn.on('pointerdown', (pointer) => {
            if (pointer && pointer.event) pointer.event.stopPropagation();
            this._handleCtaClick();
        });
        this._container.add(this._tryAgainBtn);

        // 4. Helper Hand Sprite on Endcard (Depth 1010, compensated for 20% texture size: 830 / 166)
        const helperBaseScale = (helperCfg.scale || 0.25) * (830 / 166);
        this._helperSprite = this._scene.add.sprite(0, 0, 'helper');
        this._helperSprite.setOrigin(-0.4, -0.2); // Pivot at fingertip
        this._helperSprite.setDepth(helperCfg.depth || 1010);
        this._helperSprite.setScale(helperBaseScale);
        this._helperSprite.setAlpha(0);
        this._helperSprite.addProperties(['pos', 'scale']);
        this._helperSprite.setAlign('Center');
        this._helperSprite.px = 0; this._helperSprite.py = 0;
        this._helperSprite.lx = 0; this._helperSprite.ly = 0;
        this._helperSprite.pScaleX = this._helperSprite.pScaleY = helperBaseScale;
        this._helperSprite.lScaleX = this._helperSprite.lScaleY = helperBaseScale;
        this._helperSprite.setVisible(false);
        this._container.add(this._helperSprite);
    }

    setVisible(visible) {
        if (this._helperTimer) {
            this._helperTimer.remove();
            this._helperTimer = null;
        }
        if (this._tapTween) {
            this._tapTween.stop();
            this._tapTween = null;
        }
        if (this._overlay) this._overlay.setVisible(visible);
        if (this._failText) this._failText.setVisible(visible);
        if (this._tryAgainBtn) this._tryAgainBtn.setVisible(visible);
        if (this._helperSprite) this._helperSprite.setVisible(visible);
    }

    showWin() {
        if (this.isShown) return;
        this.isShown = true;

        if (typeof window.trackAxonEvent === 'function') {
            window.trackAxonEvent('CHALLENGE_SOLVED');
            window.trackAxonEvent('ENDCARD_SHOWN');
        }

        try { Utils.addAudio(this._scene, 'final_window_opening', 1.0); } catch (e) { }

        this.setVisible(true);
        this._failText.setAlpha(0); // No FAIL text on win screen

        if (this._scene.textures.exists('play_now')) {
            this._tryAgainBtn.setTexture('play_now');
        } else if (this._scene.textures.exists('try_again')) {
            this._tryAgainBtn.setTexture('try_again');
        } else {
            this._tryAgainBtn.setTexture('final_window_btn');
        }

        const btnCfg = SETTINGS.tryAgainButton || {};
        const helperCfg = SETTINGS.helper || {};
        const winY = btnCfg.winY !== undefined ? btnCfg.winY : 0;
        const btnScale = (btnCfg.scale !== undefined ? btnCfg.scale : 0.4) * (1238 / 248);
        const helperDelay = helperCfg.delay !== undefined ? helperCfg.delay : 2000;

        // 1. Display blurred background overlay
        this._scene.tweens.add({
            targets: this._overlay,
            alpha: 1,
            duration: 400,
            ease: 'Power2.Out'
        });

        // 2. Show "Play Now" button
        this._tryAgainBtn.py = winY;
        this._tryAgainBtn.ly = winY;
        this._tryAgainBtn.setCustomPosition(0, winY);

        this._scene.tweens.add({
            targets: this._tryAgainBtn,
            alpha: 1,
            pScaleX: btnScale,
            pScaleY: btnScale,
            lScaleX: btnScale,
            lScaleY: btnScale,
            duration: 450,
            ease: 'Back.Out',
            onComplete: () => {
                // 3. Helper appears after 2 seconds delay and points/taps at the button
                this._helperTimer = this._scene.time.delayedCall(helperDelay, () => {
                    if (this.isShown) {
                        this._startHelperTapAnimation(0, winY, btnScale);
                    }
                });
            }
        });
    }

    showLoss() {
        if (this.isShown) return;
        this.isShown = true;

        if (typeof window.trackAxonEvent === 'function') {
            window.trackAxonEvent('CHALLENGE_FAILED');
            window.trackAxonEvent('ENDCARD_SHOWN');
        }

        try { Utils.addAudio(this._scene, 'final_window_opening', 1.0); } catch (e) { }

        this.setVisible(true);

        if (this._scene.textures.exists('try_again')) {
            this._tryAgainBtn.setTexture('try_again');
        } else {
            this._tryAgainBtn.setTexture('final_window_btn');
        }

        const btnCfg = SETTINGS.tryAgainButton || {};
        const helperCfg = SETTINGS.helper || {};
        const lossY = btnCfg.lossY !== undefined ? btnCfg.lossY : 110;
        const btnScale = (btnCfg.scale !== undefined ? btnCfg.scale : 0.4) * (1238 / 248);
        const helperDelay = helperCfg.delay !== undefined ? helperCfg.delay : 2000;

        // 1. Red "FAIL" text appears first
        this._failText.setAlpha(0);
        this._failText.setScale(0);

        this._scene.tweens.add({
            targets: this._failText,
            alpha: 1,
            scaleX: 1,
            scaleY: 1,
            duration: 400,
            ease: 'Back.Out',
            onComplete: () => {
                // 2. After that, blurred background overlay appears underneath it
                this._scene.tweens.add({
                    targets: this._overlay,
                    alpha: 1,
                    duration: 350,
                    ease: 'Power2.Out',
                    onComplete: () => {
                        // 3. Show "Try Again" button
                        this._tryAgainBtn.py = lossY;
                        this._tryAgainBtn.ly = lossY;
                        this._tryAgainBtn.setCustomPosition(0, lossY);

                        this._scene.tweens.add({
                            targets: this._tryAgainBtn,
                            alpha: 1,
                            pScaleX: btnScale,
                            pScaleY: btnScale,
                            lScaleX: btnScale,
                            lScaleY: btnScale,
                            duration: 400,
                            ease: 'Back.Out',
                            onComplete: () => {
                                // 4. Helper appears after 2 seconds delay and points/taps at the button
                                this._helperTimer = this._scene.time.delayedCall(helperDelay, () => {
                                    if (this.isShown) {
                                        this._startHelperTapAnimation(0, lossY, btnScale);
                                    }
                                });
                            }
                        });
                    }
                });
            }
        });
    }

    _startHelperTapAnimation(targetX, targetY, btnScale) {
        if (!this._helperSprite || !this._tryAgainBtn) return;

        const helperCfg = SETTINGS.helper || {};
        const baseHelperScale = (helperCfg.scale !== undefined ? helperCfg.scale : 0.25) * (830 / 166);
        const pressHelperScale = baseHelperScale * 0.82;
        const releaseHelperScale = baseHelperScale * 1.05;

        const baseBtnScale = btnScale !== undefined ? btnScale : (((SETTINGS.tryAgainButton && SETTINGS.tryAgainButton.scale) || 0.4) * (1238 / 248));
        const pressedBtnScale = baseBtnScale * 0.91;

        const startX = targetX + 25;
        const startY = targetY + 25;

        this._helperSprite.px = startX;
        this._helperSprite.py = startY;
        this._helperSprite.lx = startX;
        this._helperSprite.ly = startY;
        this._helperSprite.pScaleX = this._helperSprite.pScaleY = releaseHelperScale;
        this._helperSprite.lScaleX = this._helperSprite.lScaleY = releaseHelperScale;
        this._helperSprite.setCustomPosition(startX, startY);
        this._helperSprite.setScale(releaseHelperScale);
        this._helperSprite.setAlpha(0);
        this._helperSprite.setVisible(true);

        this._scene.tweens.killTweensOf([this._helperSprite, this._tryAgainBtn]);

        // 1. Initial fade-in of helper hand
        this._scene.tweens.add({
            targets: this._helperSprite,
            alpha: 1,
            px: targetX + 15,
            py: targetY + 15,
            lx: targetX + 15,
            ly: targetY + 15,
            duration: 350,
            ease: 'Power2.Out',
            onUpdate: () => {
                this._helperSprite.setCustomPosition(this._helperSprite.px, this._helperSprite.py);
            },
            onComplete: () => {
                // 2. Looping synchronized tap & button click animation
                this._tapTween = this._scene.tweens.timeline({
                    loop: -1,
                    tweens: [
                        // Press down (Click)
                        {
                            targets: this._helperSprite,
                            scaleX: pressHelperScale,
                            scaleY: pressHelperScale,
                            pScaleX: pressHelperScale,
                            pScaleY: pressHelperScale,
                            lScaleX: pressHelperScale,
                            lScaleY: pressHelperScale,
                            px: targetX,
                            py: targetY,
                            lx: targetX,
                            ly: targetY,
                            duration: 180,
                            ease: 'Power2.In',
                            onUpdate: () => {
                                this._helperSprite.setCustomPosition(this._helperSprite.px, this._helperSprite.py);
                            }
                        },
                        {
                            targets: this._tryAgainBtn,
                            pScaleX: pressedBtnScale,
                            pScaleY: pressedBtnScale,
                            lScaleX: pressedBtnScale,
                            lScaleY: pressedBtnScale,
                            scaleX: pressedBtnScale,
                            scaleY: pressedBtnScale,
                            duration: 180,
                            ease: 'Power2.In',
                            offset: '-=180'
                        },
                        // Release & Lift up
                        {
                            targets: this._helperSprite,
                            scaleX: releaseHelperScale,
                            scaleY: releaseHelperScale,
                            pScaleX: releaseHelperScale,
                            pScaleY: releaseHelperScale,
                            lScaleX: releaseHelperScale,
                            lScaleY: releaseHelperScale,
                            px: targetX + 18,
                            py: targetY + 18,
                            lx: targetX + 18,
                            ly: targetY + 18,
                            duration: 240,
                            ease: 'Back.Out',
                            onUpdate: () => {
                                this._helperSprite.setCustomPosition(this._helperSprite.px, this._helperSprite.py);
                            }
                        },
                        {
                            targets: this._tryAgainBtn,
                            pScaleX: baseBtnScale,
                            pScaleY: baseBtnScale,
                            lScaleX: baseBtnScale,
                            lScaleY: baseBtnScale,
                            scaleX: baseBtnScale,
                            scaleY: baseBtnScale,
                            duration: 240,
                            ease: 'Back.Out',
                            offset: '-=240'
                        },
                        // Idle pause before next simulated click
                        {
                            targets: this._helperSprite,
                            duration: 650
                        }
                    ]
                });
            }
        });
    }

    _handleCtaClick() {
        const now = performance.now();
        if (this._lastCtaTime && now - this._lastCtaTime < 500) return;
        this._lastCtaTime = now;

        if (this._helperTimer) {
            this._helperTimer.remove();
            this._helperTimer = null;
        }
        if (this._tapTween) {
            this._tapTween.stop();
            this._tapTween = null;
        }

        if (this._onCta) this._onCta();
    }
}
