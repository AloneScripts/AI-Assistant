function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}

function formatCoords(position) {
    return `X: ${Math.floor(position.x)}, Y: ${Math.floor(position.y)}, Z: ${Math.floor(position.z)}`;
}

function getDistance(pos1, pos2) {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function sanitizeInput(text) {
    return text.replace(/[^\w\s\-_.]/g, '').slice(0, 500);
}

function parseCommand(message) {
    const parts = message.trim().split(/\s+/);
    return {
        command: parts[0].toLowerCase(),
        args: parts.slice(1)
    };
}

function getBiomeAt(bot) {
    try {
        const biome = bot.blockAt(bot.entity.position)?.biome;
        return biome ? biome.name : 'Unknown';
    } catch (error) {
        return 'Unknown';
    }
}

function getHealthStatus(bot) {
    const health = bot.health;
    const food = bot.food;
    
    let status = 'Good';
    if (health < 10) status = 'Critical';
    else if (health < 15) status = 'Low';
    
    return {
        health: health,
        food: food,
        status: status
    };
}

module.exports = {
    formatDuration,
    formatCoords,
    getDistance,
    sanitizeInput,
    parseCommand,
    getBiomeAt,
    getHealthStatus
};