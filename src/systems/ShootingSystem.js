import Utils from '../../core/framework/Utils';

export default class ShootingSystem {
    constructor(scene, bounds, physicsConfig, onShotFired, onSpawnShooter) {
        this.scene = scene;
        this.bounds = bounds;
        this.config = physicsConfig;
        this.onShotFired = onShotFired;
        this.onSpawnShooter = onSpawnShooter;

        this.currentShooter = null;
        this.isDragging = false;
        this.pointerDownStartX = 0;
        this.puckStartX = 0;

        // Crosshair / Aiming Guide properties
        this.aimProgress = 0;
        this.aimAlpha = 0;
        this.aimGraphics = this.scene.add.graphics();
        this.scene.tableContainer.add(this.aimGraphics);
        this.aimGraphics.setDepth(900);

        this._setupInput();
    }

    setShooter(puckEntity) {
        this.currentShooter = puckEntity;
        if (puckEntity) {
            const spawnY = this.bounds.shooterSpawnY !== undefined ? this.bounds.shooterSpawnY : (this.bounds.startLineY || 115);
            puckEntity.transform.x = 0;
            puckEntity.transform.y = spawnY;
            puckEntity.syncTransform(this.bounds);
            puckEntity.puck.state = 'READY';
            puckEntity.puck.isShooter = true;
            puckEntity.animateSpawn();
        }
    }

    _getStartLineBounds() {
        const top = this.bounds.top;
        const bottom = this.bounds.bottom;
        const topLeftX = this.bounds.topLeftX !== undefined ? this.bounds.topLeftX : -145;
        const topRightX = this.bounds.topRightX !== undefined ? this.bounds.topRightX : 145;
        const bottomLeftX = this.bounds.bottomLeftX !== undefined ? this.bounds.bottomLeftX : -215;
        const bottomRightX = this.bounds.bottomRightX !== undefined ? this.bounds.bottomRightX : 215;
        const spawnY = this.bounds.shooterSpawnY !== undefined ? this.bounds.shooterSpawnY : (this.bounds.startLineY || 115);

        const t = Math.max(0, Math.min(1, (spawnY - top) / (bottom - top)));
        const leftAtStart = topLeftX + t * (bottomLeftX - topLeftX);
        const rightAtStart = topRightX + t * (bottomRightX - topRightX);
        const radius = (this.currentShooter && this.currentShooter.physics && this.currentShooter.physics.radius) || 32;

        const minX = this.bounds.startLineMinX !== undefined ? this.bounds.startLineMinX : (leftAtStart + radius);
        const maxX = this.bounds.startLineMaxX !== undefined ? this.bounds.startLineMaxX : (rightAtStart - radius);

        return { minX, maxX, leftAtStart, rightAtStart, startLineY: spawnY, top, topLeftX, topRightX };
    }

    _setupInput() {
        this.scene.input.on('pointerdown', (pointer) => {
            if (!this.currentShooter || this.currentShooter.puck.state !== 'READY') return;
            if (this.scene.gameOver) return;

            this.isDragging = true;
            this.currentShooter.puck.state = 'DRAGGING';
            this.pointerDownStartX = pointer.x;
            this.puckStartX = this.currentShooter.transform.x;

            // Animate crosshair appearance: fade in and stretch out gradually
            this.scene.tweens.killTweensOf(this);
            this.aimProgress = 0;
            this.aimAlpha = 0;
            this.scene.tweens.add({
                targets: this,
                aimProgress: 1,
                aimAlpha: 1,
                duration: 300,
                ease: 'Cubic.Out'
            });

            if (this.scene.onPlayerInteraction) {
                this.scene.onPlayerInteraction();
            }
        });

        this.scene.input.on('pointermove', (pointer) => {
            if (!this.isDragging || !this.currentShooter || this.currentShooter.puck.state !== 'DRAGGING') return;

            // Compute delta in container coordinate space
            const scale = (this.scene.game && this.scene.game.size && this.scene.game.size.scale) || 1;
            const tableScale = (this.scene.tableContainer && this.scene.tableContainer.scaleX) || 1;
            const deltaX = (pointer.x - this.pointerDownStartX) / (scale * tableScale);
            const targetX = this.puckStartX + deltaX;

            const { minX, maxX } = this._getStartLineBounds();
            this.currentShooter.transform.x = Math.max(minX, Math.min(maxX, targetX));
            this.currentShooter.syncTransform(this.bounds);

            if (this.scene.onPlayerInteraction) {
                this.scene.onPlayerInteraction();
            }
        });

        this.scene.input.on('pointerup', () => {
            if (this.isDragging) {
                if (this.currentShooter && this.currentShooter.puck.state === 'DRAGGING') {
                    this._launchCurrentShooter();
                }
                this.isDragging = false;

                // Fade out crosshair guide lines smoothly
                this.scene.tweens.killTweensOf(this);
                this.scene.tweens.add({
                    targets: this,
                    aimAlpha: 0,
                    aimProgress: 0,
                    duration: 180,
                    ease: 'Linear',
                    onComplete: () => {
                        if (this.aimGraphics) {
                            this.aimGraphics.clear();
                        }
                    }
                });
            }
        });
    }

    _launchCurrentShooter() {
        const shooter = this.currentShooter;
        this.currentShooter = null;

        shooter.puck.state = 'SLIDING';
        shooter.puck.isShooter = false;

        const { leftAtStart, rightAtStart, startLineY, top, topLeftX, topRightX } = this._getStartLineBounds();
        const centerAtStart = (leftAtStart + rightAtStart) / 2;
        const halfWidthAtStart = (rightAtStart - leftAtStart) / 2;

        const centerAtTop = (topLeftX + topRightX) / 2;
        const halfWidthAtTop = (topRightX - topLeftX) / 2;

        // Relative release offset on start line (-1.0 at far left, 0 at center, +1.0 at far right)
        const currentX = shooter.transform.x;
        const ratioX = halfWidthAtStart > 0 ? (currentX - centerAtStart) / halfWidthAtStart : 0;

        // Perspective target X position at the top boundary
        const targetXAtTop = centerAtTop + (ratioX * halfWidthAtTop);

        // Perspective direction vector towards the top vanishing column
        const perspectiveFactor = this.config.perspectiveThrowFactor !== undefined ? this.config.perspectiveThrowFactor : 1.0;
        const dirX = (targetXAtTop - currentX) * perspectiveFactor;
        const dirY = top - startLineY; // Upward (negative Y)

        const len = Math.hypot(dirX, dirY);
        const speed = this.config.shootSpeed || 16;
        const vx = (dirX / len) * speed;
        const vy = (dirY / len) * speed;

        shooter.physics.setVelocity(vx, vy);

        if (this.aimGraphics) {
            this.aimGraphics.clear();
        }

        try {
            Utils.addAudio(this.scene, 'bubble_effect_bang', 0.6);
        } catch (e) {}

        if (this.onShotFired) {
            this.onShotFired(shooter);
        }

        // Schedule spawn of next shooter puck
        this.scene.time.delayedCall(650, () => {
            if (!this.scene.gameOver && this.onSpawnShooter) {
                this.onSpawnShooter();
            }
        });
    }

    update() {
        if (!this.aimGraphics) return;

        this.aimGraphics.clear();

        if (this.isDragging && this.currentShooter && this.aimAlpha > 0) {
            const { leftAtStart, rightAtStart, startLineY, top, topLeftX, topRightX } = this._getStartLineBounds();
            const centerAtStart = (leftAtStart + rightAtStart) / 2;
            const halfWidthAtStart = (rightAtStart - leftAtStart) / 2;
            const centerAtTop = (topLeftX + topRightX) / 2;
            const halfWidthAtTop = (topRightX - topLeftX) / 2;

            const currentX = this.currentShooter.transform.x;
            const ratioX = halfWidthAtStart > 0 ? (currentX - centerAtStart) / halfWidthAtStart : 0;
            const targetXAtTop = centerAtTop + (ratioX * halfWidthAtTop);

            const perspectiveFactor = this.config.perspectiveThrowFactor !== undefined ? this.config.perspectiveThrowFactor : 1.0;
            const dirX = (targetXAtTop - currentX) * perspectiveFactor;
            const dirY = top - startLineY;

            // Target endpoint for current animation progress
            const endX = currentX + dirX * this.aimProgress;
            const endY = startLineY + dirY * this.aimProgress;

            const distance = Math.hypot(endX - currentX, endY - startLineY);
            if (distance > 5) {
                const dotSpacing = 22;
                const dotRadius = 4.5;
                const speed = 0.085; // sliding speed of the dots
                const timeOffset = (this.scene.time.now * speed) % dotSpacing;

                for (let d = timeOffset; d <= distance; d += dotSpacing) {
                    const t = d / distance;
                    // Interpolate position along the perspective aim line
                    const px = currentX + (dirX * this.aimProgress) * t;
                    const py = startLineY + (dirY * this.aimProgress) * t;

                    // Soft alpha fading as it reaches the top
                    const dotAlpha = this.aimAlpha * 0.75 * (1 - (t * this.aimProgress) * 0.45);
                    this.aimGraphics.fillStyle(0xffffff, dotAlpha);
                    this.aimGraphics.fillCircle(px, py, dotRadius);
                }
            }
        }
    }

    destroy() {
        this.isDragging = false;
        this.currentShooter = null;
        if (this.aimGraphics) {
            this.aimGraphics.destroy();
        }
    }
}