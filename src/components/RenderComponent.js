export default class RenderComponent {
    constructor({
        container = null,
        sprite = null,
        shadow = null,
        textureKey = ''
    } = {}) {
        this.container = container;
        this.sprite = sprite;
        this.shadow = shadow;
        this.textureKey = textureKey;
    }

    setTexture(textureKey) {
        this.textureKey = textureKey;
        if (this.sprite) {
            this.sprite.setTexture(textureKey);
        }
    }

    setVisible(visible) {
        if (this.container) {
            this.container.setVisible(visible);
        }
    }

    destroy() {
        if (this.container) {
            this.container.destroy();
            this.container = null;
            this.sprite = null;
            this.shadow = null;
        }
    }
}
