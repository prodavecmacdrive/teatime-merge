export default class PuckComponent {
    constructor({
        level = 1,
        name = 'green tea',
        state = 'READY',
        isShooter = false,
        canMerge = true
    } = {}) {
        this.level = level;
        this.name = name;
        this.state = state; // 'READY', 'DRAGGING', 'SLIDING', 'MERGING', 'DESTROYED'
        this.isShooter = isShooter;
        this.canMerge = canMerge;
        this.lastCollisionTime = 0;
    }

    setLevel(newLevel, cocktailNames = {}) {
        this.level = newLevel;
        this.name = cocktailNames[newLevel] || `cocktail_${newLevel}`;
    }
}
