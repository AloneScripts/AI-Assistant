const logger = require('../utils/logger');

class LocationManager {
    constructor(botState) {
        this.botState = botState;
        this.memory = botState.memory;
    }
    
    async saveCurrentLocation(name, savedBy) {
        const bot = this.botState.bot;
        const pos = bot.entity.position;
        const dimension = bot.game.dimension;
        
        const result = await this.memory.saveLocation(
            name,
            pos.x,
            pos.y,
            pos.z,
            dimension,
            savedBy
        );
        
        if (result) {
            logger.info(`Location "${name}" saved by ${savedBy}`);
            return { success: true, location: { name, x: pos.x, y: pos.y, z: pos.z } };
        }
        
        return { success: false, error: 'Failed to save location' };
    }
    
    async getLocation(name) {
        const location = await this.memory.getLocation(name);
        
        if (location) {
            return { success: true, location: location };
        }
        
        return { success: false, error: 'Location not found' };
    }
    
    async listAllLocations() {
        const locations = await this.memory.getAllLocations();
        return locations;
    }
    
    async goToSavedLocation(name, pathfinder) {
        const locationResult = await this.getLocation(name);
        
        if (!locationResult.success) {
            return locationResult;
        }
        
        const loc = locationResult.location;
        return await pathfinder.goToCoordinates(loc.x, loc.y, loc.z);
    }
}

module.exports = LocationManager;