import Utils from '../../core/framework/Utils';

export default class PhysicsSystem {
    constructor(scene, bounds, physicsConfig, onMergeRequest) {
        this.scene = scene;
        this.bounds = bounds;
        this.config = physicsConfig;
        this.onMergeRequest = onMergeRequest;
    }

    update(pucks, deltaFactor = 1) {
        const activePucks = pucks.filter(p => p.puck.state !== 'DESTROYED' && p.puck.state !== 'MERGING');

        // 1. Update movement and wall collisions for each puck
        for (const puck of activePucks) {
            if (puck.puck.state === 'READY' || puck.puck.state === 'DRAGGING') continue;

            const phys = puck.physics;
            const tf = puck.transform;

            if (phys.isMoving) {
                // Apply friction
                phys.vx *= Math.pow(phys.friction, deltaFactor);
                phys.vy *= Math.pow(phys.friction, deltaFactor);

                // Update position
                tf.x += phys.vx * deltaFactor;
                tf.y += phys.vy * deltaFactor;

                // Stop condition
                if (Math.hypot(phys.vx, phys.vy) < this.config.stopVelocity) {
                    phys.stop();
                    puck.puck.state = 'IDLE';
                }

                // Table boundary collision
                this._handleWallCollisions(puck);

                puck.syncTransform(this.bounds);
            }
        }

        // 2. Puck-to-puck collisions
        this._handlePuckCollisions(activePucks);
    }

    _handleWallCollisions(puck) {
        const phys = puck.physics;
        const tf = puck.transform;
        const r = phys.radius;

        const top = this.bounds.top;
        const bottom = this.bounds.bottom;
        const topLeftX = this.bounds.topLeftX !== undefined ? this.bounds.topLeftX : (this.bounds.left || -160);
        const topRightX = this.bounds.topRightX !== undefined ? this.bounds.topRightX : (this.bounds.right || 160);
        const bottomLeftX = this.bounds.bottomLeftX !== undefined ? this.bounds.bottomLeftX : (this.bounds.left || -210);
        const bottomRightX = this.bounds.bottomRightX !== undefined ? this.bounds.bottomRightX : (this.bounds.right || 210);

        let collided = false;

        // 1. Top Wall Collision
        if (tf.y - r < top) {
            tf.y = top + r;
            phys.vy = Math.abs(phys.vy) * phys.restitution;
            collided = true;
        }

        // 2. Bottom Wall Collision
        if (tf.y + r > bottom) {
            tf.y = bottom - r;
            phys.vy = -Math.abs(phys.vy) * phys.restitution;
            collided = true;
        }

        // 3. Slanted Left Wall
        const leftDx = bottomLeftX - topLeftX;
        const leftDy = bottom - top;
        const leftLen = Math.hypot(leftDx, leftDy);
        if (leftLen > 0) {
            const leftNormX = leftDy / leftLen;
            const leftNormY = -leftDx / leftLen;

            const relX = tf.x - topLeftX;
            const relY = tf.y - top;
            const dist = relX * leftNormX + relY * leftNormY;

            if (dist < r) {
                const penetration = r - dist;
                tf.x += leftNormX * penetration;
                tf.y += leftNormY * penetration;

                const dot = phys.vx * leftNormX + phys.vy * leftNormY;
                if (dot < 0) {
                    phys.vx -= (1 + phys.restitution) * dot * leftNormX;
                    phys.vy -= (1 + phys.restitution) * dot * leftNormY;
                }
                collided = true;
            }
        }

        // 4. Slanted Right Wall
        const rightDx = bottomRightX - topRightX;
        const rightDy = bottom - top;
        const rightLen = Math.hypot(rightDx, rightDy);
        if (rightLen > 0) {
            const rightNormX = -rightDy / rightLen;
            const rightNormY = rightDx / rightLen;

            const relX = tf.x - topRightX;
            const relY = tf.y - top;
            const dist = relX * rightNormX + relY * rightNormY;

            if (dist < r) {
                const penetration = r - dist;
                tf.x += rightNormX * penetration;
                tf.y += rightNormY * penetration;

                const dot = phys.vx * rightNormX + phys.vy * rightNormY;
                if (dot < 0) {
                    phys.vx -= (1 + phys.restitution) * dot * rightNormX;
                    phys.vy -= (1 + phys.restitution) * dot * rightNormY;
                }
                collided = true;
            }
        }

        // 5. Strict boundary clamp ensuring puck never escapes trapezoid bounds at any Y
        const tClamped = Math.max(0, Math.min(1, (tf.y - top) / Math.max(1, bottom - top)));
        const maxLeftX = topLeftX + tClamped * (bottomLeftX - topLeftX) + r;
        const maxRightX = topRightX + tClamped * (bottomRightX - topRightX) - r;

        if (tf.x < maxLeftX) {
            tf.x = maxLeftX;
            if (phys.vx < 0) phys.vx = Math.abs(phys.vx) * phys.restitution;
        } else if (tf.x > maxRightX) {
            tf.x = maxRightX;
            if (phys.vx > 0) phys.vx = -Math.abs(phys.vx) * phys.restitution;
        }

        if (collided && Math.hypot(phys.vx, phys.vy) > 2) {
            try { Utils.addAudio(this.scene, 'bubble_effect_pop', 0.4); } catch (e) { }
        }
    }

    _handlePuckCollisions(pucks) {
        for (let i = 0; i < pucks.length; i++) {
            for (let j = i + 1; j < pucks.length; j++) {
                const a = pucks[i];
                const b = pucks[j];

                const aIsStatic = (a.puck.state === 'READY' || a.puck.state === 'DRAGGING');
                const bIsStatic = (b.puck.state === 'READY' || b.puck.state === 'DRAGGING');

                if (aIsStatic && bIsStatic) continue;

                const dx = b.transform.x - a.transform.x;
                const dy = b.transform.y - a.transform.y;
                const dist = Math.hypot(dx, dy);
                const minDist = a.physics.radius + b.physics.radius;

                if (dist < minDist && dist > 0.001) {
                    if (aIsStatic || bIsStatic) {
                        // Push moving puck away from static shooter puck
                        const staticPuck = aIsStatic ? a : b;
                        const movingPuck = aIsStatic ? b : a;
                        const dirSign = aIsStatic ? 1 : -1;

                        const nx = (dx / dist) * dirSign;
                        const ny = (dy / dist) * dirSign;
                        const overlap = minDist - dist + 2;

                        movingPuck.transform.x += nx * overlap;
                        movingPuck.transform.y += ny * overlap;
                        movingPuck.syncTransform();

                        const dot = movingPuck.physics.vx * nx + movingPuck.physics.vy * ny;
                        if (dot < 0) {
                            movingPuck.physics.vx -= 1.5 * dot * nx;
                            movingPuck.physics.vy -= 1.5 * dot * ny;
                        }
                        continue;
                    }

                    // Check if same level for merge
                    if (a.puck.level === b.puck.level && a.puck.canMerge && b.puck.canMerge) {
                        this.onMergeRequest(a, b);
                        return; // Handle one merge per physics step to prevent multi-collision glitches
                    }

                    // Otherwise, resolve 2D elastic collision
                    this._resolveElasticCollision(a, b, dx, dy, dist, minDist);
                }
            }
        }
    }

    _resolveElasticCollision(a, b, dx, dy, dist, minDist) {
        const nx = dx / dist;
        const ny = dy / dist;

        // Separate overlapping bodies
        const overlap = minDist - dist;
        const separationX = nx * (overlap * 0.5);
        const separationY = ny * (overlap * 0.5);

        a.transform.x -= separationX;
        a.transform.y -= separationY;
        b.transform.x += separationX;
        b.transform.y += separationY;

        a.syncTransform();
        b.syncTransform();

        // Normal velocity components
        const kx = a.physics.vx - b.physics.vx;
        const ky = a.physics.vy - b.physics.vy;
        const p = 2 * (nx * kx + ny * ky) / (a.physics.mass + b.physics.mass);

        const restitution = Math.min(a.physics.restitution, b.physics.restitution);

        a.physics.vx -= p * b.physics.mass * nx * restitution;
        a.physics.vy -= p * b.physics.mass * ny * restitution;
        b.physics.vx += p * a.physics.mass * nx * restitution;
        b.physics.vy += p * a.physics.mass * ny * restitution;

        a.physics.isMoving = true;
        b.physics.isMoving = true;
        a.puck.state = 'SLIDING';
        b.puck.state = 'SLIDING';

        if (Math.hypot(kx, ky) > 2) {
            try { Utils.addAudio(this.scene, 'bubble_effect_bang', 0.4); } catch (e) { }
        }
    }
}
