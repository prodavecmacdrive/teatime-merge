export default class InstructionBarEntity {
    constructor(scene, parentContainer, {
        px = 0,
        py = -55,
        lx = 0,
        ly = -45,
        pScale = 0.58,
        lScale = 0.52,
        depth = 80
    } = {}) {
        this.scene = scene;
        this.parentContainer = parentContainer;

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

        this._buildBar();
        this.parentContainer.add(this.container);
    }

    _buildBar() {
        this.bg = this.scene.add.sprite(0, 0, 'intrustion_bg');
        this.bg.setOrigin(0.5, 0.5);
        this.bg.setScale(929 / 279);
        this.container.add(this.bg);

        // Display cocktails level 1 to 10 horizontally across the banner
        const totalLevels = 10;
        const startX = -390;
        const endX = 335;
        const stepX = (endX - startX) / (totalLevels - 1);

        for (let lvl = 1; lvl <= totalLevels; lvl++) {
            const textureKey = `puck_lvl_${lvl}`;
            if (this.scene.textures.exists(textureKey)) {
                const icon = this.scene.add.sprite(startX + (lvl - 1) * stepX, -2, textureKey);
                icon.setOrigin(0.5, 0.5);
                icon.setScale((0.32 + ((14 - lvl) * 0.02)) * 2.0);
                this.container.add(icon);
            }
        }
    }
}
