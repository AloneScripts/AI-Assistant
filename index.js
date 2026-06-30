const { createMinecraftBot } = require('./src/bot');
const { createDiscordBot } = require('./src/discord/discordBot');
const logger = require('./src/utils/logger');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

function ensureDirectories() {
    const dirs = ['./logs', './data'];
    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    });
}

async function main() {
    try {
        ensureDirectories();
        
        logger.info('=== Minecraft AI Assistant Starting ===');
        logger.info(`Node version: ${process.version}`);
        logger.info(`AI Provider: ${process.env.AI_PROVIDER || 'gemini'}`);
        
        const minecraftBot = await createMinecraftBot();
        const discordBot = await createDiscordBot(minecraftBot);
        
        minecraftBot.discord = discordBot;
        discordBot.minecraftBot = minecraftBot;
        
        logger.info('=== AI Assistant Ready ===');
        
        process.on('SIGINT', async () => {
            logger.info('Shutting down gracefully...');
            if (minecraftBot.bot) minecraftBot.bot.quit();
            if (discordBot.client) discordBot.client.destroy();
            process.exit(0);
        });
        
        process.on('uncaughtException', (error) => {
            logger.error('Uncaught Exception:', error);
        });
        
        process.on('unhandledRejection', (reason, promise) => {
            logger.error('Unhandled Rejection:', reason);
        });
        
    } catch (error) {
        logger.error('Failed to start bot:', error);
        process.exit(1);
    }
}

main();