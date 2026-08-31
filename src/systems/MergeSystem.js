import Utils from '../../core/framework/Utils';

export default class MergeSystem {
    constructor(scene, cocktailNames, onOrderCheck) {
        this.scene = scene;
        this.cocktailNames = cocktailNames;
        this.onOrderCheck = onOrderCheck;
    }

    merge(puckA, puckB, pucksList) {
        if (puckA.puck.state === 'MERGING' || puckB.puck.state === 'MERGING') return;
        if (puckA.puck.state === 'DESTROYED' || puckB.puck.state === 'DESTROYED') return;

        // Damped momentum transfer: combined mass causes the new cocktail to move slower than the incoming puck
        const momentumFactor = (this.scene && this.scene.SETTINGS && this.scene.SETTINGS.physics && this.scene.SETTINGS.physics.mergeMomentumFactor !== undefined)
            ? this.scene.SETTINGS.physics.mergeMomentumFactor
            : 0.45;

        const combinedVx = ((puckA.physics.vx + puckB.physics.vx) * 0.5) * momentumFactor;
        const combinedVy = ((puckA.physics.vy + puckB.physics.vy) * 0.5) * momentumFactor;

        puckA.puck.state = 'MERGING';
        puckB.puck.state = 'MERGING';
        puckA.physics.stop();
        puckB.physics.stop();

        const midX = (puckA.transform.x + puckB.transform.x) * 0.5;
        const midY = (puckA.transform.y + puckB.transform.y) * 0.5;
        const nextLevel = Math.min(10, puckA.puck.level + 1);

        try {
            Utils.addAudio(this.scene, 'bubble_effect_merge', 1.0);
        } catch (e) {}

        // Quick snap animation to collision point
        const mergeDuration = 100;

        this.scene.tweens.add({
            targets: puckB.render.container,
            x: midX,
            y: midY,
            scaleX: 0.2,
            scaleY: 0.2,
            alpha: 0.4,
            duration: mergeDuration,
            ease: 'Power2.In',
            onComplete: () => {
                puckB.destroy();
                const idx = pucksList.indexOf(puckB);
                if (idx !== -1) pucksList.splice(idx, 1);
            }
        });

        this.scene.tweens.add({
            targets: puckA.render.container,
            x: midX,
            y: midY,
            duration: mergeDuration,
            ease: 'Power2.In',
            onComplete: () => {
                puckA.transform.x = midX;
                puckA.transform.y = midY;
                puckA.setLevel(nextLevel, this.cocktailNames);

                // Transfer combined momentum to the new upgraded cocktail
                if (Math.hypot(combinedVx, combinedVy) > 0.25) {
                    puckA.puck.state = 'SLIDING';
                    puckA.physics.setVelocity(combinedVx, combinedVy);
                } else {
                    puckA.puck.state = 'IDLE';
                    puckA.physics.stop();
                }

                this._spawnMergeParticles(midX, midY);

                // Notify order system of the new cocktail created
                if (this.onOrderCheck) {
                    this.onOrderCheck(nextLevel, puckA);
                }
            }
        });
    }

    _spawnMergeParticles(x, y) {
        const depths = this.scene.SETTINGS.depths || {};
        const particleDepth = depths.particles !== undefined ? depths.particles : 76;

        // Floating celebratory rings/sparkles
        const ring = this.scene.add.graphics();
        ring.lineStyle(4, 0xffffff, 0.9);
        ring.strokeCircle(0, 0, 30);
        ring.x = x;
        ring.y = y;
        ring.setDepth(particleDepth);
        this.scene.mainContainer.add(ring);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 2.2,
            scaleY: 2.2,
            alpha: 0,
            duration: 350,
            ease: 'Power2.Out',
            onComplete: () => ring.destroy()
        });

        // 8 small sparkle particles
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const dist = 45;
            const spark = this.scene.add.graphics();
            spark.fillStyle(0xffeb3b, 1);
            spark.fillCircle(0, 0, 4);
            spark.x = x;
            spark.y = y;
            spark.setDepth(particleDepth);
            this.scene.mainContainer.add(spark);

            this.scene.tweens.add({
                targets: spark,
                x: x + Math.cos(angle) * dist,
                y: y + Math.sin(angle) * dist,
                scaleX: 0.1,
                scaleY: 0.1,
                alpha: 0,
                duration: 400,
                ease: 'Power2.Out',
                onComplete: () => spark.destroy()
            });
        }
    }
}
