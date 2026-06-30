const logger = require('../utils/logger');
const PathfinderController = require('../navigation/pathfinder');
const LocationManager = require('../navigation/locationManager');
const { formatCoords } = require('../utils/helpers');

class TaskExecutor {
    constructor(botState) {
        this.botState = botState;
        this.bot = botState.bot;
        this.pathfinder = new PathfinderController(botState);
        this.locationManager = new LocationManager(botState);
        this.cancelled = false;
    }
    
    async executeTask(task) {
        this.cancelled = false;
        const instruction = task.instruction.toLowerCase();
        
        if (instruction.includes('follow')) {
            return await this.handleFollow(task);
        }
        
        if (instruction.includes('come') || instruction.includes('come here')) {
            return await this.handleCome(task);
        }
        
        if (instruction.includes('stop')) {
            return await this.handleStop(task);
        }
        
        if (instruction.includes('explore')) {
            return await this.handleExplore(task);
        }
        
        if (instruction.includes('save location') || instruction.includes('remember location')) {
            return await this.handleSaveLocation(task);
        }
        
        if (instruction.includes('go to') || instruction.includes('goto')) {
            return await this.handleGoTo(task);
        }
        
        if (instruction.includes('look at')) {
            return await this.handleLookAt(task);
        }
        
        if (instruction.includes('status') || instruction.includes('info')) {
            return await this.handleStatus(task);
        }
        
        return await this.handleGenericTask(task);
    }
    
    async handleFollow(task) {
        const playerName = task.requester;
        const result = this.pathfinder.startFollowing(playerName);
        
        if (result.success) {
            return { success: true, message: `Following ${playerName}` };
        }
        
        return { success: false, message: result.error };
    }
    
    async handleCome(task) {
        const playerName = task.requester;
        const result = await this.pathfinder.goToPlayer(playerName);
        
        if (result.success) {
            return { success: true, message: `Arrived at ${playerName}` };
        }
        
        return { success: false, message: result.error };
    }
    
    async handleStop(task) {
        this.pathfinder.stop();
        return { success: true, message: 'Stopped all movement' };
    }
    
    async handleExplore(task) {
        const instruction = task.instruction.toLowerCase();
        let direction = 'random';
        
        if (instruction.includes('north')) direction = 'north';
        else if (instruction.includes('south')) direction = 'south';
        else if (instruction.includes('east')) direction = 'east';
        else if (instruction.includes('west')) direction = 'west';
        
        const result = await this.pathfinder.exploreDirection(direction, 50);
        
        if (result.success) {
            return { success: true, message: `Explored ${direction}` };
        }
        
        return { success: false, message: result.error };
    }
    
    async handleSaveLocation(task) {
        const words = task.instruction.split(/\s+/);
        const nameIndex = words.findIndex(w => w.toLowerCase() === 'location') + 1;
        const locationName = words[nameIndex] || `location_${Date.now()}`;
        
        const result = await this.locationManager.saveCurrentLocation(locationName, task.requester);
        
        if (result.success) {
            return { success: true, message: `Saved location: ${locationName}` };
        }
        
        return { success: false, message: result.error };
    }
    
    async handleGoTo(task) {
        const words = task.instruction.split(/\s+/);
        const toIndex = words.findIndex(w => w.toLowerCase() === 'to') + 1;
        const target = words.slice(toIndex).join(' ');
        
        const coordMatch = target.match(/(-?\d+)\s+(-?\d+)\s+(-?\d+)/);
        if (coordMatch) {
            const [, x, y, z] = coordMatch;
            const result = await this.pathfinder.goToCoordinates(parseInt(x), parseInt(y), parseInt(z));
            
            if (result.success) {
                return { success: true, message: `Arrived at coordinates` };
            }
            return { success: false, message: result.error };
        }
        
        const locationResult = await this.locationManager.goToSavedLocation(target, this.pathfinder);
        
        if (locationResult.success) {
            return { success: true, message: `Arrived at ${target}` };
        }
        
        return { success: false, message: 'Invalid coordinates or location not found' };
    }
    
    async handleLookAt(task) {
        const playerName = task.requester;
        const result = await this.pathfinder.lookAtPlayer(playerName);
        
        if (result.success) {
            return { success: true, message: `Looking at ${playerName}` };
        }
        
        return { success: false, message: result.error };
    }
    
    async handleStatus(task) {
        const pos = this.bot.entity.position;
        const status = [
            `Position: ${formatCoords(pos)}`,
            `Health: ${this.bot.health}/20`,
            `Food: ${this.bot.food}/20`,
            `Current task: ${this.botState.currentTask || 'None'}`
        ].join('\n');
        
        this.bot.chat(status);
        return { success: true, message: 'Status reported' };
    }
    
    async handleGenericTask(task) {
        if (this.botState.chatHandler) {
            const parsedTask = await this.botState.chatHandler.parseTaskInstruction(task.instruction, task.requester);
            
            if (parsedTask && parsedTask.taskType !== 'other') {
                logger.info(`AI parsed task type: ${parsedTask.taskType}`);
            }
        }
        
        this.bot.chat(`I'll try: ${task.instruction}`);
        return { success: true, message: 'Task acknowledged' };
    }
    
    cancel() {
        this.cancelled = true;
        this.pathfinder.stop();
        logger.info('Task execution cancelled');
    }
}

module.exports = TaskExecutor;