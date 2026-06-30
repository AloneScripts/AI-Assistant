const mineflayer = require('mineflayer');
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder');
const logger = require('./utils/logger');
const { handleMinecraftEvents } = require('./events/eventHandler');
const { initializeMemory } = require('./memory/memoryManager');
const { TaskManager } = require('./tasks/taskManager');
const config = require('../config.json');

let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;

async function createMinecraftBot() {
    const botOptions = {
        host: process.env.MINECRAFT_HOST,
        port: parseInt(process.env.MINECRAFT_PORT) || 25565,
        username: process.env.MINECRAFT_USERNAME,
        auth: process.env.MINECRAFT_PASSWORD ? 'microsoft' : 'offline',
        version: false
    };
    
    if (process.env.MINECRAFT_PASSWORD) {
        botOptions.password = process.env.MINECRAFT_PASSWORD;
    }
    
    const bot = mineflayer.createBot(botOptions);
    
    bot.loadPlugin(pathfinder);
    
    const botState = {
        bot: bot,
        startTime: Date.now(),
        currentTask: null,
        isFollowing: false,
        followTarget: null,
        memory: null,
        taskManager: null,
        movements: null,
        discord: null
    };
    
    bot.once('spawn', async () => {
        logger.info(`Bot spawned in ${bot.game.dimension}`);
        
        const mcData = require('minecraft-data')(bot.version);
        botState.movements = new Movements(bot, mcData);
        bot.pathfinder.setMovements(botState.movements);
        
        botState.memory = await initializeMemory();
        botState.taskManager = new TaskManager(botState);
        
        reconnectAttempts = 0;
        logger.info('Bot ready and initialized');
    });
    
    bot.on('end', () => {
        logger.warn('Bot disconnected from server');
        
        if (process.env.AUTO_RECONNECT === 'true' && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttempts++;
            const delay = Math.min(5000 * reconnectAttempts, 30000);
            logger.info(`Reconnecting in ${delay / 1000} seconds... (Attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
            
            setTimeout(() => {
                createMinecraftBot().catch(err => {
                    logger.error('Reconnection failed:', err);
                });
            }, delay);
        }
    });
    
    bot.on('error', (err) => {
        logger.error('Bot error:', err.message);
    });
    
    bot.on('kicked', (reason) => {
        logger.warn(`Bot kicked: ${reason}`);
    });
    
    handleMinecraftEvents(botState);
    
    return botState;
}

module.exports = { createMinecraftBot };