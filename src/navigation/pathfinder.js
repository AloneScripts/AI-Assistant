const { goals } = require('mineflayer-pathfinder');
const logger = require('../utils/logger');
const { getDistance } = require('../utils/helpers');

class PathfinderController {
    constructor(botState) {
        this.botState = botState;
        this.bot = botState.bot;
        this.currentGoal = null;
        this.isNavigating = false;
    }
    
    async goToPlayer(playerName) {
        try {
            const player = this.bot.players[playerName]?.entity;
            if (!player) {
                logger.warn(`Player ${playerName} not found`);
                return { success: false, error: 'Player not found or out of range' };
            }
            
            this.isNavigating = true;
            const goal = new goals.GoalNear(player.position.x, player.position.y, player.position.z, 2);
            
            await this.bot.pathfinder.goto(goal);
            this.isNavigating = false;
            
            logger.info(`Reached player ${playerName}`);
            return { success: true };
            
        } catch (error) {
            this.isNavigating = false;
            logger.error(`Navigation error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    async goToCoordinates(x, y, z) {
        try {
            this.isNavigating = true;
            const goal = new goals.GoalBlock(Math.floor(x), Math.floor(y), Math.floor(z));
            
            await this.bot.pathfinder.goto(goal);
            this.isNavigating = false;
            
            logger.info(`Reached coordinates ${x}, ${y}, ${z}`);
            return { success: true };
            
        } catch (error) {
            this.isNavigating = false;
            logger.error(`Navigation error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    startFollowing(playerName) {
        try {
            const player = this.bot.players[playerName]?.entity;
            if (!player) {
                return { success: false, error: 'Player not found' };
            }
            
            this.stopFollowing();
            
            this.botState.isFollowing = true;
            this.botState.followTarget = playerName;
            
            const followLoop = () => {
                if (!this.botState.isFollowing || this.botState.followTarget !== playerName) {
                    return;
                }
                
                const target = this.bot.players[playerName]?.entity;
                if (!target) {
                    this.stopFollowing();
                    return;
                }
                
                const distance = getDistance(this.bot.entity.position, target.position);
                
                if (distance > 4) {
                    const goal = new goals.GoalNear(target.position.x, target.position.y, target.position.z, 3);
                    this.bot.pathfinder.setGoal(goal, true);
                }
                
                setTimeout(followLoop, 1000);
            };
            
            followLoop();
            logger.info(`Started following ${playerName}`);
            return { success: true };
            
        } catch (error) {
            logger.error(`Follow error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    stopFollowing() {
        this.botState.isFollowing = false;
        this.botState.followTarget = null;
        this.bot.pathfinder.setGoal(null);
        logger.info('Stopped following');
    }
    
    stop() {
        this.stopFollowing();
        this.bot.pathfinder.setGoal(null);
        this.isNavigating = false;
        logger.info('Navigation stopped');
    }
    
    async lookAtPlayer(playerName) {
        try {
            const player = this.bot.players[playerName]?.entity;
            if (!player) {
                return { success: false, error: 'Player not found' };
            }
            
            await this.bot.lookAt(player.position.offset(0, player.height, 0));
            return { success: true };
            
        } catch (error) {
            logger.error(`Look at error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    
    async exploreDirection(direction, distance = 50) {
        try {
            const currentPos = this.bot.entity.position;
            let targetX = currentPos.x;
            let targetZ = currentPos.z;
            
            switch (direction.toLowerCase()) {
                case 'north':
                    targetZ -= distance;
                    break;
                case 'south':
                    targetZ += distance;
                    break;
                case 'east':
                    targetX += distance;
                    break;
                case 'west':
                    targetX -= distance;
                    break;
                default:
                    const angle = Math.random() * Math.PI * 2;
                    targetX += Math.cos(angle) * distance;
                    targetZ += Math.sin(angle) * distance;
            }
            
            return await this.goToCoordinates(targetX, currentPos.y, targetZ);
            
        } catch (error) {
            logger.error(`Exploration error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
}

module.exports = PathfinderController;