export default class StartLineEntity {
    constructor(scene, parentContainer, {
        x = 0,
        y = 185,
        depth = 30
    } = {}) {
        this.scene = scene;
        this.parentContainer = parentContainer;

        this.sprite = this.scene.add.sprite(x, y, 'start_line');
        this.sprite.setOrigin(0.5, 0.5);
        this.sprite.setDepth(depth);
        this.sprite.setScale(0.53 * (731 / 219), 0.53 * (11 / 3));
        this.sprite.setAlpha(0.9);

        this.parentContainer.add(this.sprite);
    }
}
