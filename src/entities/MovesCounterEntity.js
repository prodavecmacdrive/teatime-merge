export default class MovesCounterEntity {
    constructor(scene, parentContainer, {
        px = 0,
        py = -1040,
        lx = 0,
        ly = -1040,
        pScale = 0.78,
        lScale = 0.78,
        depth = 60,
        initialMoves = 37,
        config = {}
    } = {}) {
        this.scene = scene;
        this.parentContainer = parentContainer;
        this.moves = initialMoves;
        this.basePy = py;
        this.targetPy = py;
        this.config = config;
        this.isOffscreen = false;
        this.isDroppedIn = false;

        this.container = this.scene.add.container(0, 0);
        this.container.setDepth(depth);
        this.container.addProperties(['pos', 'scale']);
        this.container.setAlign('Bottom');

        const offscreenY = py - 600;
        this.container.px = px;
        this.container.py = offscreenY;
        this.container.lx = lx;
        this.container.ly = offscreenY;
        this.container.pScaleX = this.container.pScaleY = pScale;
        this.container.lScaleX = this.container.lScaleY = lScale;
        this.container.setAlpha(0);

        this._buildSign();
        this.parentContainer.add(this.container);
    }

    _buildSign() {
        const countCfg = this.config.countText || {};
        const labelCfg = this.config.labelText || {};

        const textureKey = this.scene.textures.exists('movies_bg')
            ? 'movies_bg'
            : (this.scene.textures.exists('movies-bg') ? 'movies-bg' : 'movies_bg');

        this.bg = this.scene.add.sprite(0, 0, textureKey);
        this.bg.setOrigin(0.5, 0.5);
        this.bg.setScale(309 / 93);
        this.container.add(this.bg);

        // Number text placed in the plaque area beneath ropes
        const countX = countCfg.offsetX !== undefined ? countCfg.offsetX : -32;
        const countY = countCfg.offsetY !== undefined ? countCfg.offsetY : 12;
        this.countText = this.scene.add.text(countX, countY, `${this.moves}`, {
            fontFamily: countCfg.fontFamily || 'inter_18pt-regular, Inter_18pt-Regular, Inter, sans-serif',
            fontSize: countCfg.fontSize || '34px',
            color: countCfg.color || '#462711',
            fontStyle: countCfg.fontStyle || 'bold',
            align: 'center'
        }).setOrigin(0.5, 0.5);
        this.container.add(this.countText);

        // Label text
        const labelX = labelCfg.offsetX !== undefined ? labelCfg.offsetX : 30;
        const labelY = labelCfg.offsetY !== undefined ? labelCfg.offsetY : 15;
        const labelStr = labelCfg.text !== undefined ? labelCfg.text : 'moves';
        this.label = this.scene.add.text(labelX, labelY, labelStr, {
            fontFamily: labelCfg.fontFamily || 'inter_18pt-regular, Inter_18pt-Regular, Inter, sans-serif',
            fontSize: labelCfg.fontSize || '20px',
            color: labelCfg.color || '#5a3418',
            fontStyle: labelCfg.fontStyle || 'bold',
            align: 'center'
        }).setOrigin(0.5, 0.5);
        this.container.add(this.label);
    }

    hideOffscreen() {
        this.isOffscreen = true;
        this.isDroppedIn = false;
        this.scene.tweens.killTweensOf(this.container);

        const offY = this.targetPy - 600;
        this.container.py = offY;
        this.container.ly = offY;
        this.container.setAlpha(0);
        if (this.container.setCustomPosition) {
            this.container.setCustomPosition(this.container.px || 0, offY);
        }
        this.countText.setText('0');
        this.label.setAlpha(0);
    }

    dropIn(onComplete) {
        this.scene.tweens.killTweensOf(this.container);
        const startY = this.targetPy - 600;
        this.container.py = startY;
        this.container.ly = startY;
        this.container.setAlpha(1);
        if (this.container.setCustomPosition) {
            this.container.setCustomPosition(this.container.px || 0, startY);
        }

        this.scene.tweens.add({
            targets: this.container,
            py: this.targetPy,
            ly: this.targetPy,
            alpha: 1,
            duration: 600,
            ease: 'Back.Out',
            onUpdate: () => {
                if (this.container.setCustomPosition) {
                    this.container.setCustomPosition(this.container.px || 0, this.container.py);
                }
            },
            onComplete: () => {
                this.isOffscreen = false;
                this.isDroppedIn = true;
                this.container.py = this.targetPy;
                this.container.ly = this.targetPy;
                if (this.container.setCustomPosition) {
                    this.container.setCustomPosition(this.container.px || 0, this.targetPy);
                }
                if (onComplete) onComplete();
            }
        });
    }

    animateRollUp(targetMoves, onComplete) {
        this.scene.tweens.killTweensOf([this.label, this.countText]);

        // Fade in "moves" text
        this.scene.tweens.add({
            targets: this.label,
            alpha: 1,
            duration: 250,
            ease: 'Power2.Out'
        });

        // Count up from 0 to target number of moves
        const counterObj = { val: 0 };
        this.scene.tweens.add({
            targets: counterObj,
            val: targetMoves,
            duration: 650,
            ease: 'Cubic.Out',
            onUpdate: () => {
                this.moves = Math.floor(counterObj.val);
                this.countText.setText(`${this.moves}`);
            },
            onComplete: () => {
                this.moves = targetMoves;
                this.countText.setText(`${this.moves}`);
                this.animatePulse();
                if (this.scene.customerEntity) {
                    this.scene.customerEntity.updateMoves(this.moves, targetMoves);
                }
                if (onComplete) onComplete();
            }
        });
    }

    decrement() {
        if (this.moves > 0) {
            this.moves--;
            this.countText.setText(`${this.moves}`);
            this.animatePulse();
        }
        return this.moves;
    }

    getMoves() {
        return this.moves;
    }

    animatePulse() {
        this.scene.tweens.add({
            targets: this.countText,
            scaleX: 1.25,
            scaleY: 1.25,
            duration: 100,
            yoyo: true,
            ease: 'Back.Out'
        });
    }
}
