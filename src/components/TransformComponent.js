export default class TransformComponent {
    constructor({ x = 0, y = 0, scaleX = 1, scaleY = 1, rotation = 0, depth = 0 } = {}) {
        this.x = x;
        this.y = y;
        this.scaleX = scaleX;
        this.scaleY = scaleY;
        this.rotation = rotation;
        this.depth = depth;
    }

    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }

    setScale(scaleX, scaleY = scaleX) {
        this.scaleX = scaleX;
        this.scaleY = scaleY;
    }
}
