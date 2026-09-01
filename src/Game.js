import ParentScene from '../core/framework/components/Scene';
import Utils from '../core/framework/Utils';
import FinalWindow from './FinalWindow';
import BASE_SETTINGS from '../game-settings.json';

import PuckEntity from './entities/PuckEntity';
import CustomerEntity from './entities/CustomerEntity';
import OrderBoardEntity from './entities/OrderBoardEntity';
import MovesCounterEntity from './entities/MovesCounterEntity';
import InstructionBarEntity from './entities/InstructionBarEntity';
import StartLineEntity from './entities/StartLineEntity';

import PhysicsSystem from './systems/PhysicsSystem';
import MergeSystem from './systems/MergeSystem';
import ShootingSystem from './systems/ShootingSystem';
import OrderSystem from './systems/OrderSystem';
import TutorialHelperSystem from './systems/TutorialHelperSystem';

export default class Game extends ParentScene {
    init(data) {
        this.SETTINGS = JSON.parse(JSON.stringify(BASE_SETTINGS.game || {}));
        this.totalMoves = (this.SETTINGS.movesCounter && this.SETTINGS.movesCounter.initialMoves !== undefined)
            ? this.SETTINGS.movesCounter.initialMoves
            : (this.SETTINGS.movesCount || 37);
    }

    create() {
        this.gameOver = false;
        this.pucks = [];

        this._buildBackgroundLayers();
        this._buildTableContainer();
        this._buildGameEntities();
        this._initSystems();
        this._buildFinalWindow();

        if (this.mainContainer && typeof this.mainContainer.sort === 'function') {
            this.mainContainer.sort('depth');
        }

        this._setupResizeHandler();

        if (!window.App.hasGameStarted) {
            window.App.hasGameStarted = true;
        }

        if (!this.scene.isActive('TimerScene')) {
            this.scene.launch('TimerScene');
        }

        // Start 7-step intro animation sequence
        this._startIntroSequence();
    }

    _buildBackgroundLayers() {
        const depths = this.SETTINGS.depths || {};

        // 1. Window Background (visible through room_bg window arch)
        const windowBgScale = 0.95 * (1058 / 227);
        this.windowBg = this.add.sprite(0, 0, 'window_bg');
        this.windowBg.setOrigin(0.5, 0.5);
        this.windowBg.setDepth(depths.windowBg || 5);
        this.windowBg.addProperties(['pos', 'scale']);
        this.windowBg.setAlign('Bottom');
        this.windowBg.px = 0;
        this.windowBg.py = -770;
        this.windowBg.lx = 0;
        this.windowBg.ly = -770;
        this.windowBg.pScaleX = this.windowBg.pScaleY = windowBgScale;
        this.windowBg.lScaleX = this.windowBg.lScaleY = windowBgScale;
        this.mainContainer.add(this.windowBg);

        // 2. Customer Cat (inside window, behind room_bg wall)
        const customerCfg = this.SETTINGS.customer || {};
        this.customerEntity = new CustomerEntity(this, this.mainContainer, {
            px: customerCfg.px !== undefined ? customerCfg.px : -90,
            py: customerCfg.py !== undefined ? customerCfg.py : -790,
            lx: customerCfg.lx !== undefined ? customerCfg.lx : -90,
            ly: customerCfg.ly !== undefined ? customerCfg.ly : -790,
            pScale: customerCfg.scale !== undefined ? customerCfg.scale : 0.82,
            lScale: customerCfg.scale !== undefined ? customerCfg.scale : 0.82,
            depth: depths.customer || 10,
            spineKey: customerCfg.spineKey || 'cat 2',
            skin: customerCfg.skin || 'default',
            idleAnimation: customerCfg.idleAnimation || 'Idle',
            happyAnimation: customerCfg.happyAnimation || 'Happy',
            sadAnimation: customerCfg.sadAnimation || 'Sad',
            smileAnimation: customerCfg.smileAnimation || 'Smile',
            moodAnimations: customerCfg.moodAnimations || ['Happy', 'Smile', 'Sad'],
            moodIntervalMin: customerCfg.moodIntervalMin || 2000,
            moodIntervalMax: customerCfg.moodIntervalMax || 6000,
            initialMoves: this.totalMoves,
            maxMoves: this.totalMoves
        });

        // 3. Room Background (Main background filling entire height, anchored to bottom-center)
        this.roomBg = this.add.sprite(0, 0, 'room_bg');
        this.roomBg.setOrigin(0.5, 1.0);
        this.roomBg.setDepth(depths.roomBg || 20);
        this.roomBg.addProperties(['pos', 'scale']);
        this.roomBg.setAlign('Bottom');
        this.roomBg.px = 0;
        this.roomBg.py = 0;
        this.roomBg.lx = 0;
        this.roomBg.ly = 0;
        const initialBgScale = 1011 / 584;
        this.roomBg.pScaleX = this.roomBg.pScaleY = initialBgScale;
        this.roomBg.lScaleX = this.roomBg.lScaleY = initialBgScale;
        this.mainContainer.add(this.roomBg);
    }

    _buildTableContainer() {
        const depths = this.SETTINGS.depths || {};

        // Dedicated playfield table container anchored to Bottom
        this.tableContainer = this.add.container(0, 0);
        this.tableContainer.setDepth(depths.pucks || 75);
        this.tableContainer.addProperties(['pos', 'scale']);
        this.tableContainer.setAlign('Bottom');
        this.tableContainer.px = 0;
        this.tableContainer.py = -430;
        this.tableContainer.lx = 0;
        this.tableContainer.ly = -430;
        this.tableContainer.pScaleX = this.tableContainer.pScaleY = 1.0;
        this.tableContainer.lScaleX = this.tableContainer.lScaleY = 1.0;

        this.mainContainer.add(this.tableContainer);

        // Debug Table Bounds Highlight
        const bounds = this.SETTINGS.tableBounds || {};
        if (bounds.highlight || this.SETTINGS.highlightTableBounds) {
            const debugGfx = this.add.graphics();
            debugGfx.setDepth(depths.startLine ? depths.startLine - 5 : 25);
            const rawColor = bounds.highlightColor || '#00ff00';
            const color = typeof rawColor === 'string'
                ? parseInt(rawColor.replace('#', '0x'), 16)
                : rawColor;
            const alpha = bounds.highlightAlpha !== undefined ? bounds.highlightAlpha : 0.35;

            const top = bounds.top;
            const bottom = bounds.bottom;
            const topLeft = bounds.topLeftX !== undefined ? bounds.topLeftX : (bounds.left || -160);
            const topRight = bounds.topRightX !== undefined ? bounds.topRightX : (bounds.right || 160);
            const bottomLeft = bounds.bottomLeftX !== undefined ? bounds.bottomLeftX : (bounds.left || -210);
            const bottomRight = bounds.bottomRightX !== undefined ? bounds.bottomRightX : (bounds.right || 210);

            debugGfx.fillStyle(color, alpha);
            debugGfx.beginPath();
            debugGfx.moveTo(topLeft, top);
            debugGfx.lineTo(topRight, top);
            debugGfx.lineTo(bottomRight, bottom);
            debugGfx.lineTo(bottomLeft, bottom);
            debugGfx.closePath();
            debugGfx.fillPath();

            debugGfx.lineStyle(2, color, Math.min(1, alpha + 0.35));
            debugGfx.strokePath();

            this.tableContainer.add(debugGfx);
        }

        // Visual Start Line on the lower table
        this.startLineEntity = new StartLineEntity(this, this.tableContainer, {
            x: 0,
            y: this.SETTINGS.tableBounds.startLineY || 185,
            depth: depths.startLine || 30
        });
    }

    _buildGameEntities() {
        const depths = this.SETTINGS.depths || {};
        const targetLevel = this.SETTINGS.orderTargetLevel || 6;
        const cocktailNames = this.SETTINGS.cocktailNames || {};
        const orderBoardSettings = this.SETTINGS.orderBoard || {};
        const movesCounterSettings = this.SETTINGS.movesCounter || {};

        // Order Board on Easel (depth 70, anchored to Bottom)
        const obPx = orderBoardSettings.px !== undefined ? orderBoardSettings.px : 85;
        const obPy = orderBoardSettings.py !== undefined ? orderBoardSettings.py : -765;
        const obScale = orderBoardSettings.scale !== undefined ? orderBoardSettings.scale : 0.72;
        this.orderBoardEntity = new OrderBoardEntity(this, this.mainContainer, {
            px: obPx,
            py: obPy,
            lx: obPx,
            ly: obPy,
            pScale: obScale,
            lScale: obScale,
            depth: depths.orderBg !== undefined ? depths.orderBg : 70,
            targetLevel: targetLevel,
            orderText: (orderBoardSettings.headerText && orderBoardSettings.headerText.text) || this.SETTINGS.orderNumberText || 'ORDER #1',
            cocktailNames: cocktailNames,
            config: orderBoardSettings
        });

        // Moves Counter Hanging Sign (depth 60, anchored to Bottom on window arch)
        const mcPx = movesCounterSettings.px !== undefined ? movesCounterSettings.px : 0;
        const mcPy = movesCounterSettings.py !== undefined ? movesCounterSettings.py : -1180;
        const mcScale = movesCounterSettings.scale !== undefined ? movesCounterSettings.scale : 0.66;
        this.movesCounterEntity = new MovesCounterEntity(this, this.mainContainer, {
            px: mcPx,
            py: mcPy,
            lx: mcPx,
            ly: mcPy,
            pScale: mcScale,
            lScale: mcScale,
            depth: depths.moviesBg !== undefined ? depths.moviesBg : 60,
            initialMoves: movesCounterSettings.initialMoves !== undefined ? movesCounterSettings.initialMoves : (this.SETTINGS.movesCount || 37),
            config: movesCounterSettings
        });

        // Bottom Instruction Banner (depth 80, anchored to Bottom)
        this.instructionBarEntity = new InstructionBarEntity(this, this.mainContainer, {
            px: 0,
            py: -85,
            lx: 0,
            ly: -85,
            pScale: 0.58,
            lScale: 0.58,
            depth: depths.instructionBg || 80
        });
    }

    _initSystems() {
        const depths = this.SETTINGS.depths || {};
        const bounds = this.SETTINGS.tableBounds || {};
        const physicsConfig = this.SETTINGS.physics || {};
        const cocktailNames = this.SETTINGS.cocktailNames || {};
        const targetLevel = this.SETTINGS.orderTargetLevel || 6;

        // 1. Order System
        this.orderSystem = new OrderSystem(this, targetLevel, {
            onWin: (winningPuck) => {
                this.handleGameOver(true, winningPuck);
            },
            onLoss: () => {
                this.handleGameOver(false);
            },
            onCheckmark: (slotIndex) => {
                this.orderBoardEntity.showCheckmark(slotIndex);
            }
        });

        // 2. Merge System
        this.mergeSystem = new MergeSystem(this, cocktailNames, (newLevel, puckEntity) => {
            this.orderSystem.checkPuck(newLevel, puckEntity);
        });

        // 3. Physics System
        this.physicsSystem = new PhysicsSystem(this, bounds, physicsConfig, (puckA, puckB) => {
            this.mergeSystem.merge(puckA, puckB, this.pucks);
        });

        // 4. Shooting System
        this.shootingSystem = new ShootingSystem(
            this,
            bounds,
            physicsConfig,
            (firedPuck) => {
                this._onShotFired(firedPuck);
            },
            () => {
                this._spawnShooterPuck();
            }
        );

        // 5. Tutorial Helper System (3s idle timer, rendered at highest z-index)
        this.helperSystem = new TutorialHelperSystem(
            this,
            this.mainContainer,
            this.tableContainer,
            bounds,
            this.SETTINGS.helperTimeout || 3000,
            depths.helper || 999
        );
    }

    _startIntroSequence() {
        // Step 1: Hide all dynamic elements off-screen
        this.customerEntity.hideOffscreen();
        if (this.orderBoardEntity.hideContent) {
            this.orderBoardEntity.hideContent();
        } else if (this.orderBoardEntity.hideOffscreen) {
            this.orderBoardEntity.hideOffscreen();
        }
        this.movesCounterEntity.hideOffscreen();

        // Step 2: Customer Cat Entrance (slides in from left to behind window)
        this.customerEntity.slideIn(() => {
            // Step 3: Order Board Entrance (Easel drops down from top)
            this.time.delayedCall(200, () => {
                this.orderBoardEntity.revealOrder(() => {
                    // Step 4: Cocktails Spawn (Starting cocktails appear on table playfield)
                    this.time.delayedCall(250, () => {
                        this._spawnInitialPucks(() => {
                            // Step 5: Moves Counter Entrance (Moves counter drops down from top)
                            this.time.delayedCall(200, () => {
                                this.movesCounterEntity.dropIn(() => {
                                    // Step 6: Moves Animation (Move count rolls up from 0 to target number of moves, "moves" text appears)
                                    this.time.delayedCall(150, () => {
                                        const targetMoves = (this.SETTINGS.movesCounter && this.SETTINGS.movesCounter.initialMoves !== undefined)
                                            ? this.SETTINGS.movesCounter.initialMoves
                                            : (this.SETTINGS.movesCount || 37);

                                        this.movesCounterEntity.animateRollUp(targetMoves, () => {
                                            // Start countdown timer if configured
                                            this._startTimerIfEnabled();

                                            // Step 7: Helper Tutorial (Helper hand simulates press-and-hold + continuous swipe)
                                            this.time.delayedCall(300, () => {
                                                if (this.helperSystem) {
                                                    this.helperSystem.showHelper();
                                                }
                                            });
                                        });
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    }

    _spawnInitialPucks(onComplete) {
        const initialPucks = this.SETTINGS.initialTablePucks || this.SETTINGS.initialPucks || [];
        const cocktailNames = this.SETTINGS.cocktailNames || {};
        const depths = this.SETTINGS.depths || {};
        const physicsConfig = this.SETTINGS.physics || {};

        initialPucks.forEach((puckData, index) => {
            this.time.delayedCall(index * 80, () => {
                const puck = new PuckEntity(this, this.tableContainer, {
                    x: puckData.x,
                    y: puckData.y,
                    level: puckData.level,
                    isShooter: false,
                    cocktailNames: cocktailNames,
                    depth: depths.pucks || 75,
                    radius: physicsConfig.puckRadius || 32,
                    friction: physicsConfig.friction || 0.985
                });
                puck.animateSpawn();
                this.pucks.push(puck);
            });
        });

        // Spawn first shooter puck on start line
        this.time.delayedCall(initialPucks.length * 80 + 100, () => {
            this._spawnShooterPuck();
            if (onComplete) onComplete();
        });
    }

    _spawnShooterPuck() {
        if (this.gameOver) return;

        const movesLeft = this.movesCounterEntity.getMoves();
        if (movesLeft <= 0) {
            this.orderSystem.handleOutOfMoves();
            return;
        }

        const cocktailNames = this.SETTINGS.cocktailNames || {};
        const depths = this.SETTINGS.depths || {};
        const physicsConfig = this.SETTINGS.physics || {};
        const shooterLevel = this.SETTINGS.shooterLevel || 1;
        const spawnX = 0;
        const spawnY = this.SETTINGS.tableBounds.startLineY || 115;
        const puckRadius = physicsConfig.puckRadius || 32;
        const clearRadius = puckRadius * 2.2;

        // Push away any cocktail currently occupying or near the spawn spot
        for (let i = 0; i < this.pucks.length; i++) {
            const existingPuck = this.pucks[i];
            if (existingPuck.puck.state === 'DESTROYED' || existingPuck.puck.state === 'MERGING') continue;

            const dx = existingPuck.transform.x - spawnX;
            const dy = existingPuck.transform.y - spawnY;
            const dist = Math.hypot(dx, dy);

            if (dist < clearRadius) {
                // Determine push direction (nudge upward and slightly sideways onto the table)
                let pushDirX = dx === 0 ? (Math.random() > 0.5 ? 0.6 : -0.6) : (dx / (dist || 1));
                let pushDirY = dy < 0 ? (dy / (dist || 1)) : -0.85;

                const pushDist = clearRadius - dist + 35;
                const targetX = existingPuck.transform.x + pushDirX * pushDist;
                const targetY = existingPuck.transform.y + pushDirY * pushDist;

                existingPuck.puck.state = 'SLIDING';
                existingPuck.physics.setVelocity(pushDirX * 3.0, pushDirY * 5.0);

                this.tweens.add({
                    targets: existingPuck.render.container,
                    x: targetX,
                    y: targetY,
                    duration: 220,
                    ease: 'Power2.Out',
                    onUpdate: () => {
                        existingPuck.transform.x = existingPuck.render.container.x;
                        existingPuck.transform.y = existingPuck.render.container.y;
                    }
                });
            }
        }

        const shooter = new PuckEntity(this, this.tableContainer, {
            x: spawnX,
            y: spawnY,
            level: shooterLevel,
            isShooter: true,
            cocktailNames: cocktailNames,
            depth: depths.pucks || 75,
            radius: puckRadius,
            friction: physicsConfig.friction || 0.985
        });

        this.pucks.push(shooter);
        this.shootingSystem.setShooter(shooter);
    }

    _onShotFired(firedPuck) {
        if (this.helperSystem) {
            this.helperSystem.resetTimer();
        }

        const remainingMoves = this.movesCounterEntity.decrement();
        if (this.customerEntity) {
            this.customerEntity.updateMoves(remainingMoves, this.totalMoves);
        }

        if (remainingMoves === 0) {
            this.time.delayedCall(1800, () => {
                if (!this.gameOver && !this.orderSystem.isOrderFulfilled) {
                    this.orderSystem.handleOutOfMoves();
                }
            });
        }
    }

    onPlayerInteraction() {
        if (this.helperSystem) {
            this.helperSystem.resetTimer();
        }
    }

    update(time, delta) {
        if (this.gameOver) return;

        // Synchronous per-frame window resize check to eliminate any resize lag
        const curW = window.innerWidth;
        const curH = window.innerHeight;
        if (curW !== this._lastWinW || curH !== this._lastWinH) {
            this._lastWinW = curW;
            this._lastWinH = curH;
            if (window.App && typeof window.App.resize === 'function') {
                window.App.resize();
            }
            this._resize();
        }

        const deltaFactor = Math.min(2.0, delta / (1000 / 60));

        if (this.physicsSystem) {
            this.physicsSystem.update(this.pucks, deltaFactor);
        }

        if (this.shootingSystem) {
            this.shootingSystem.update();
        }

        // Sync transforms & update depth layer for all active cocktails every frame
        for (let i = 0; i < this.pucks.length; i++) {
            const puck = this.pucks[i];
            if (puck && puck.puck && puck.puck.state !== 'DESTROYED') {
                puck.syncTransform(this.SETTINGS.tableBounds);
            }
        }

        // Dynamic depth sorting: lower Y value (higher on screen) renders first, higher Y value (lower on screen) renders on top
        if (this.tableContainer && typeof this.tableContainer.sort === 'function') {
            this.tableContainer.sort('depth');
        }
        if (this.mainContainer && typeof this.mainContainer.sort === 'function') {
            this.mainContainer.sort('depth');
        }
    }

    handleGameOver(isWin, winningPuck) {
        if (this.gameOver) return;
        this.gameOver = true;

        if (window.App.timerScene) {
            window.App.timerScene.stopTimer();
            window.App.timerScene.hideTimer();
        }

        if (this.helperSystem) {
            this.helperSystem.destroy();
        }
        if (this.shootingSystem) {
            this.shootingSystem.destroy();
        }

        if (isWin) {
            this.customerEntity.reactHappy();
            this.orderBoardEntity.animateComplete();

            if (winningPuck && winningPuck.render && winningPuck.render.container) {
                this.tweens.add({
                    targets: winningPuck.render.container,
                    scaleX: 1.4,
                    scaleY: 1.4,
                    duration: 350,
                    yoyo: true,
                    repeat: 2,
                    ease: 'Back.Out'
                });
            }

            this.time.delayedCall(1000, () => {
                this.finalWindow.showWin();
            });
        } else {
            this.customerEntity.reactSad();
            this.time.delayedCall(300, () => {
                this.finalWindow.showLoss();
            });
        }
    }

    _startTimerIfEnabled() {
        const timeLimitSec = (this.SETTINGS.game && this.SETTINGS.game.timeLimit !== undefined)
            ? this.SETTINGS.game.timeLimit
            : ((this.SETTINGS.game && this.SETTINGS.game.gameFinalTime) ? this.SETTINGS.game.gameFinalTime / 100 : (this.SETTINGS.timeLimit || 0));

        if (timeLimitSec > 0) {
            const timerScene = this.scene.get('TimerScene');
            const onTimeout = () => {
                if (!this.gameOver) {
                    this.handleGameOver(false);
                }
            };
            if (timerScene) {
                timerScene.launchTimer(onTimeout, () => {}, timeLimitSec * 100);
            }
        }
    }

    _buildFinalWindow() {
        this.finalWindow = new FinalWindow({
            scene: this,
            container: this.mainContainer,
            onCta: () => {
                if (window.App.network) {
                    window.App.network.complete();
                    window.App.network.openStore();
                }
            }
        });
    }

    _setupResizeHandler() {
        this._lastWinW = window.innerWidth;
        this._lastWinH = window.innerHeight;

        this._onWindowResize = () => {
            if (window.App && typeof window.App.resize === 'function') {
                window.App.resize();
            }
            this._resize();
        };

        window.addEventListener('resize', this._onWindowResize, true);
        window.addEventListener('orientationchange', this._onWindowResize, true);

        this.scale.on('resize', () => {
            this._resize();
        });

        this.events.once('shutdown', () => {
            this.input.removeAllListeners();
            window.removeEventListener('resize', this._onWindowResize, true);
            window.removeEventListener('orientationchange', this._onWindowResize, true);
            this.scale.removeAllListeners('resize');
            if (this.helperSystem) this.helperSystem.destroy();
        });

        this._resize();
    }

    _resize() {
        if (!this.roomBg || !this.scene || !this.scene.key) return;

        const scale = this.game.size?.scale || 1;
        const scaledHeight = this.scale.height / scale;

        // Scale room_bg height to always exactly match the screen height (100% height) while maintaining aspect ratio
        const bgHeight = this.roomBg.height || 584;
        const bgFillScale = scaledHeight / bgHeight;
        this.roomBg.pScaleX = this.roomBg.pScaleY = bgFillScale;
        this.roomBg.lScaleX = this.roomBg.lScaleY = bgFillScale;
        this.roomBg.setScale(bgFillScale);

        // Scale factor relative to baseline design height (1011px)
        const relativeScale = scaledHeight / 1011;

        // 1. Table Container (and tableBounds, pucks, start line)
        if (this.tableContainer) {
            this.tableContainer.pScaleX = this.tableContainer.pScaleY = relativeScale;
            this.tableContainer.lScaleX = this.tableContainer.lScaleY = relativeScale;
            this.tableContainer.setScale(relativeScale);
            this.tableContainer.px = 0;
            this.tableContainer.py = -430 * relativeScale;
            this.tableContainer.lx = 0;
            this.tableContainer.ly = -430 * relativeScale;
            this.tableContainer.setCustomPosition(0, this.tableContainer.py);
        }

        // 2. Window Background
        if (this.windowBg) {
            const baseScale = 0.95 * (1058 / 227) * relativeScale;
            this.windowBg.pScaleX = this.windowBg.pScaleY = baseScale;
            this.windowBg.lScaleX = this.windowBg.lScaleY = baseScale;
            this.windowBg.setScale(baseScale);
            this.windowBg.px = this.windowBg.lx = 0;
            this.windowBg.py = this.windowBg.ly = -770 * relativeScale;
            this.windowBg.setCustomPosition(0, this.windowBg.py);
        }

        // 3. Customer Cat
        if (this.customerEntity && this.customerEntity.sprite) {
            const customerCfg = this.SETTINGS.customer || {};
            const baseScale = (customerCfg.scale !== undefined ? customerCfg.scale : 0.82) * relativeScale;
            const spr = this.customerEntity.sprite;
            spr.pScaleX = spr.pScaleY = baseScale;
            spr.lScaleX = spr.lScaleY = baseScale;
            spr.setScale(baseScale);
            spr.px = spr.lx = (customerCfg.px !== undefined ? customerCfg.px : -90) * relativeScale;
            spr.py = spr.ly = (customerCfg.py !== undefined ? customerCfg.py : -790) * relativeScale;
            spr.setCustomPosition(spr.px, spr.py);
        }

        // 4. Order Board Easel
        if (this.orderBoardEntity && this.orderBoardEntity.container) {
            const obSettings = this.SETTINGS.orderBoard || {};
            const obBaseScale = (obSettings.scale !== undefined ? obSettings.scale : 0.72) * relativeScale;
            const obPx = (obSettings.px !== undefined ? obSettings.px : 85) * relativeScale;
            const obPy = (obSettings.py !== undefined ? obSettings.py : -765) * relativeScale;
            const cnt = this.orderBoardEntity.container;
            cnt.pScaleX = cnt.pScaleY = obBaseScale;
            cnt.lScaleX = cnt.lScaleY = obBaseScale;
            cnt.setScale(obBaseScale);
            cnt.px = cnt.lx = obPx;
            cnt.py = cnt.ly = obPy;
            cnt.setCustomPosition(cnt.px, cnt.py);
        }

        // 5. Moves Counter Hanging Sign
        if (this.movesCounterEntity && this.movesCounterEntity.container) {
            const mcSettings = this.SETTINGS.movesCounter || {};
            const mcBaseScale = (mcSettings.scale !== undefined ? mcSettings.scale : 0.66) * relativeScale;
            const mcPx = (mcSettings.px !== undefined ? mcSettings.px : 0) * relativeScale;
            const mcPy = (mcSettings.py !== undefined ? mcSettings.py : -1180) * relativeScale;
            const cnt = this.movesCounterEntity.container;
            cnt.pScaleX = cnt.pScaleY = mcBaseScale;
            cnt.lScaleX = cnt.lScaleY = mcBaseScale;
            cnt.setScale(mcBaseScale);
            cnt.px = cnt.lx = mcPx;
            cnt.py = cnt.ly = mcPy;
            this.movesCounterEntity.targetPy = mcPy;
            if (!this.movesCounterEntity.isOffscreen) {
                cnt.setCustomPosition(cnt.px, cnt.py);
            }
        }

        // 6. Bottom Instruction Banner
        if (this.instructionBarEntity && this.instructionBarEntity.container) {
            const isPortrait = this.scale.width < this.scale.height;
            const baseScale = 0.58 * relativeScale * (isPortrait ? 0.85 : 1.0);
            const cnt = this.instructionBarEntity.container;
            cnt.pScaleX = cnt.pScaleY = baseScale;
            cnt.lScaleX = cnt.lScaleY = baseScale;
            cnt.setScale(baseScale);
            cnt.px = 0;
            cnt.py = -85 * relativeScale;
            cnt.lx = 0;
            cnt.ly = -85 * relativeScale;
            cnt.setCustomPosition(cnt.px, cnt.py);
        }
    }
}