export default class OrderBoardEntity {
    constructor(scene, parentContainer, {
        px = 85,
        py = -765,
        lx = 85,
        ly = -765,
        pScale = 0.72,
        lScale = 0.72,
        depth = 60,
        targetLevel = 6,
        orderText = 'ORDER #1',
        cocktailNames = {},
        config = {}
    } = {}) {
        this.scene = scene;
        this.parentContainer = parentContainer;
        this.targetLevel = targetLevel;
        this.cocktailNames = cocktailNames;
        this.config = config;

        this.container = this.scene.add.container(0, 0);
        this.container.setDepth(depth);
        this.container.addProperties(['pos', 'scale']);
        this.container.setAlign('Bottom');

        this.container.px = px;
        this.container.py = py;
        this.container.lx = lx;
        this.container.ly = ly;
        this.container.pScaleX = this.container.pScaleY = pScale;
        this.container.lScaleX = this.container.lScaleY = lScale;

        this._buildBoard(orderText);
        this.parentContainer.add(this.container);
    }

    _buildBoard(orderText) {
        const headerCfg = this.config.headerText || {};
        const iconCfg = this.config.targetIcon || {};
        const recipeCfg = this.config.recipeText || {};

        // Board Background Sprite (Compensate for 30% texture size: 261 / 78)
        this.bg = this.scene.add.sprite(0, 0, 'order_bg');
        this.bg.setOrigin(0.5, 0.5);
        this.bg.setScale(261 / 78);
        this.container.add(this.bg);

        // Header Text: "ORDER #1"
        const headerX = headerCfg.offsetX !== undefined ? headerCfg.offsetX : 0;
        const headerY = headerCfg.offsetY !== undefined ? headerCfg.offsetY : -90;
        const headerAngle = headerCfg.angle !== undefined ? headerCfg.angle : 0;
        const headerStr = headerCfg.text || orderText || 'ORDER #1';
        this.headerText = this.scene.add.text(headerX, headerY, headerStr, {
            fontFamily: headerCfg.fontFamily || 'inter_18pt-regular, Inter_18pt-Regular, Inter, sans-serif',
            fontSize: headerCfg.fontSize || '17px',
            color: headerCfg.color || '#462711',
            fontStyle: headerCfg.fontStyle || 'bold',
            align: 'center'
        }).setOrigin(0.5, 0.5);
        this.headerText.setAngle(headerAngle);
        this.headerText.setAlpha(0);
        this.container.add(this.headerText);

        // Target Cocktail Icon (Compensate for 50% puck texture size: 2.0x)
        const textureKey = `puck_lvl_${this.targetLevel}`;
        const iconX = iconCfg.offsetX !== undefined ? iconCfg.offsetX : 0;
        const iconY = iconCfg.offsetY !== undefined ? iconCfg.offsetY : -30;
        const iconAngle = iconCfg.angle !== undefined ? iconCfg.angle : 0;
        this.targetIconScale = (iconCfg.scale !== undefined ? iconCfg.scale : 0.65) * 2.0;

        this.targetIcon = this.scene.add.sprite(iconX, iconY, textureKey);
        this.targetIcon.setOrigin(0.5, 0.5);
        this.targetIcon.setScale(0);
        this.targetIcon.setAlpha(0);
        this.targetIcon.setAngle(iconAngle);
        this.container.add(this.targetIcon);

        // Target Recipe Name Text: "1x hibiscus"
        const name = this.cocktailNames[this.targetLevel] || 'hibiscus';
        const recipeX = recipeCfg.offsetX !== undefined ? recipeCfg.offsetX : 0;
        const recipeY = recipeCfg.offsetY !== undefined ? recipeCfg.offsetY : 28;
        const recipeAngle = recipeCfg.angle !== undefined ? recipeCfg.angle : 0;
        this.recipeText = this.scene.add.text(recipeX, recipeY, `1x ${name}`, {
            fontFamily: recipeCfg.fontFamily || 'inter_18pt-regular, Inter_18pt-Regular, Inter, sans-serif',
            fontSize: recipeCfg.fontSize || '15px',
            color: recipeCfg.color || '#462711',
            fontStyle: recipeCfg.fontStyle || 'bold',
            align: 'center'
        }).setOrigin(0.5, 0.5);
        this.recipeText.setAngle(recipeAngle);
        this.recipeText.setAlpha(0);
        this.container.add(this.recipeText);
    }

    hideContent() {
        if (this.headerText) this.headerText.setAlpha(0);
        if (this.recipeText) this.recipeText.setAlpha(0);
        if (this.targetIcon) {
            this.targetIcon.setAlpha(0);
            this.targetIcon.setScale(0);
        }
    }

    hideOffscreen() {
        this.hideContent();
    }

    revealOrder(onComplete) {
        this.scene.tweens.killTweensOf([this.headerText, this.recipeText, this.targetIcon]);

        // Step 1: Text appears on the order board
        this.scene.tweens.add({
            targets: [this.headerText, this.recipeText],
            alpha: 1,
            duration: 300,
            ease: 'Power2.Out',
            onComplete: () => {
                // Step 2: Target cocktail image pops in
                this.targetIcon.setAlpha(1);
                this.scene.tweens.add({
                    targets: this.targetIcon,
                    scaleX: this.targetIconScale,
                    scaleY: this.targetIconScale,
                    duration: 380,
                    ease: 'Back.Out',
                    onComplete: () => {
                        if (onComplete) onComplete();
                    }
                });
            }
        });
    }

    updateTarget(newTargetLevel) {
        this.targetLevel = newTargetLevel;
        const textureKey = `puck_lvl_${newTargetLevel}`;
        this.targetIcon.setTexture(textureKey);

        const name = this.cocktailNames[newTargetLevel] || 'cocktail';
        this.recipeText.setText(`1x ${name}`);
    }

    animateComplete(onDone) {
        this.scene.tweens.add({
            targets: this.container,
            pScaleX: this.container.pScaleX * 1.15,
            pScaleY: this.container.pScaleY * 1.15,
            duration: 220,
            yoyo: true,
            repeat: 2,
            ease: 'Back.Out',
            onComplete: () => {
                if (onDone) onDone();
            }
        });
    }
}
