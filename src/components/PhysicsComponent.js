export default class PhysicsComponent {
    constructor({
        vx = 0,
        vy = 0,
        friction = 0.985,
        mass = 1,
        radius = 32,
        isStatic = false,
        canCollide = true,
        restitution = 0.82
    } = {}) {
        this.vx = vx;
        this.vy = vy;
        this.friction = friction;
        this.mass = mass;
        this.radius = radius;
        this.isStatic = isStatic;
        this.canCollide = canCollide;
        this.restitution = restitution;
        this.isMoving = false;
    }

    setVelocity(vx, vy) {
        this.vx = vx;
        this.vy = vy;
        this.isMoving = (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05);
    }

    stop() {
        this.vx = 0;
        this.vy = 0;
        this.isMoving = false;
    }

    getSpeed() {
        return Math.hypot(this.vx, this.vy);
    }
}
