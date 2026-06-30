const logger = require('../utils/logger');
const ChatHandler = require('../ai/chatHandler');
const { formatCoords } = require('../utils/helpers');

function handleMinecraftEvents(botState) {
    const bot = botState.bot;
    let chatHandler = null;
    
    bot.once('spawn', () => {
        chatHandler = new ChatHandler(botState);
        botState.chatHandler = chatHandler;
    });
    
    bot.on('chat', async (username, message) => {
        if (username === bot.username) return;
        
        logger.info(`[CHAT] ${username}: ${message}`);
        
        if (botState.discord) {
            botState.discord.relayChatToDiscord(username, message);
        }
        
        if (chatHandler) {
            const response = await chatHandler.handleMessage(username, message);
            if (response) {
                bot.chat(response);
                logger.info(`[RESPONSE] ${response}`);
            }
        }
    });
    
    bot.on('playerJoined', (player) => {
        logger.info(`Player joined: ${player.username}`);
        
        if (botState.discord) {
            botState.discord.notifyPlayerJoin(player.username);
        }
        
        setTimeout(() => {
            bot.chat(`Hello ${player.username}!`);
        }, 2000);
    });
    
    bot.on('playerLeft', (player) => {
        logger.info(`Player left: ${player.username}`);
        
        if (botState.discord) {
            botState.discord.notifyPlayerLeave(player.username);
        }
    });
    
    bot.on('death', () => {
        logger.warn('Bot died!');
        
        const deathPos = bot.entity?.position;
        if (deathPos) {
            logger.info(`Death location: ${formatCoords(deathPos)}`);
        }
        
        if (botState.discord) {
            botState.discord.notifyDeath(deathPos);
        }
        
        botState.currentTask = null;
        botState.isFollowing = false;
    });
    
    bot.on('health', () => {
        if (bot.health < 5) {
            logger.warn(`Low health: ${bot.health}/20`);
        }
    });
    
    bot.on('message', (jsonMsg) => {
        const message = jsonMsg.toString();
        if (message.includes('whispers to you') || message.includes('whispers:')) {
            logger.info(`[WHISPER] ${message}`);
        }
    });
    
    bot.on('entityHurt', (entity) => {
        if (entity === bot.entity) {
            logger.warn(`Bot took damage! Health: ${bot.health}/20`);
        }
    });
}

module.exports = { handleMinecraftEvents };