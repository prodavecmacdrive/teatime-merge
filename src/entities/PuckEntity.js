import TransformComponent from '../components/TransformComponent';
import PhysicsComponent from '../components/PhysicsComponent';
import PuckComponent from '../components/PuckComponent';
import RenderComponent from '../components/RenderComponent';

export default class PuckEntity {
    constructor(scene, parentContainer, {
        x = 0,
        y = 0,
        level = 1,
        isShooter = false,
        cocktailNames = {},
        depth = 40,
        radius = 32,
        friction = 0.985
    } = {}) {
        this.scene = scene;
        this.parentContainer = parentContainer;
        this.id = 'puck_' + Math.random().toString(36).substr(2, 9);

        const name = cocktailNames[level] || `cocktail_${level}`;

        // Initialize Components
        this.baseRadius = radius;
        this.transform = new TransformComponent({ x, y, depth });
        this.physics = new PhysicsComponent({ radius, friction });
        this.puck = new PuckComponent({ level, name, isShooter, state: isShooter ? 'READY' : 'SLIDING' });
        this.render = new RenderComponent();

        this._buildVisuals(level);
    }

    _buildVisuals(level) {
        const container = this.scene.add.container(this.transform.x, this.transform.y);
        container.setDepth(1000 + this.transform.y);

        // Ground drop shadow right at the cocktail bottom contact point (0, 0)
        const shadow = this.scene.add.graphics();
        container.add(shadow);

        // Cocktail Puck Sprite - anchor point at center of the bottom edge (0.5, 1.0)
        const textureKey = `puck_lvl_${level}`;
        const sprite = this.scene.add.sprite(0, 0, textureKey);
        sprite.setOrigin(0.5, 1.0);
        
        // Base scale adjustment for consistent puck sizes (Compensate for 50% texture: 2.0x)
        const baseScale = 0.65 * 2.0;
        sprite.setScale(baseScale);
        container.add(sprite);

        this.baseScale = baseScale;
        this.render.container = container;
        this.render.sprite = sprite;
        this.render.shadow = shadow;
        this.render.textureKey = textureKey;

        this._drawShadow();

        this.parentContainer.add(container);
        this.syncTransform();
    }

    _drawShadow() {
        if (!this.render.shadow || !this.render.sprite) return;
        const r = this.baseRadius || 32;

        this.render.shadow.clear();

        // Single subtle shadow object attached directly to the bottom edge
        this.render.shadow.fillStyle(0x1a0a03, 0.28);
        this.render.shadow.fillEllipse(0, -4, r * 2.0, r * 0.45);
    }

    syncTransform(bounds) {
        if (!this.render.container) return;
        this.render.container.x = this.transform.x;
        this.render.container.y = this.transform.y;

        const tableBounds = bounds || (this.scene && this.scene.SETTINGS && this.scene.SETTINGS.tableBounds);
        if (tableBounds) {
            const top = tableBounds.top !== undefined ? tableBounds.top : -190;
            const bottom = tableBounds.bottom !== undefined ? tableBounds.bottom : 200;
            const t = Math.max(0, Math.min(1, (this.transform.y - top) / Math.max(1, bottom - top)));

            const minScale = tableBounds.perspectiveScaleTop !== undefined ? tableBounds.perspectiveScaleTop : 0.80;
            const maxScale = tableBounds.perspectiveScaleBottom !== undefined ? tableBounds.perspectiveScaleBottom : 1.05;
            const perspectiveFactor = minScale + t * (maxScale - minScale);

            // Apply perspective scaling to the container
            this.render.container.setScale(perspectiveFactor);

            // Perspective-adjusted collision radius
            if (this.baseRadius) {
                this.physics.radius = this.baseRadius * perspectiveFactor;
            }
        }

        // Arrange Z-index based on Y-axis position: lower on the Y-axis (larger Y) -> higher Z-index
        this.render.container.setDepth(1000 + this.transform.y);
    }

    setLevel(newLevel, cocktailNames = {}) {
        this.puck.setLevel(newLevel, cocktailNames);
        const textureKey = `puck_lvl_${newLevel}`;
        this.render.setTexture(textureKey);
        if (this.render.sprite) {
            this.render.sprite.setOrigin(0.5, 1.0);
        }

        // Adjust base radius slightly based on level progression
        this.baseRadius = Math.min(48, 32 + (newLevel - 1) * 1.5);
        this._drawShadow();
        this.syncTransform();

        // Play pop/upgrade bounce animation
        this.animateLevelUp();
    }

    animateLevelUp() {
        if (!this.render.sprite) return;
        this.scene.tweens.killTweensOf(this.render.sprite);
        this.render.sprite.setScale(this.baseScale * 1.4, this.baseScale * 0.7);

        this.scene.tweens.add({
            targets: this.render.sprite,
            scaleX: this.baseScale,
            scaleY: this.baseScale,
            duration: 350,
            ease: 'Back.Out'
        });
    }

    animateSpawn(onComplete) {
        if (!this.render.container) return;
        const currentScale = this.render.container.scaleX || 1;
        this.render.container.setScale(0);

        this.scene.tweens.add({
            targets: this.render.container,
            scaleX: currentScale,
            scaleY: currentScale,
            duration: 350,
            ease: 'Back.Out',
            onComplete: () => {
                if (onComplete) onComplete();
            }
        });

        // Play the exact scale/pop squash & stretch bounce animation used when merging/leveling up
        this.animateLevelUp();
    }

    destroy() {
        this.puck.state = 'DESTROYED';
        if (this.render) {
            this.render.destroy();
        }
    }
}
