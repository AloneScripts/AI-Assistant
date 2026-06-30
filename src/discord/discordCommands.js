const { EmbedBuilder } = require('discord.js');
const permissions = require('../utils/permissions');
const { formatDuration, formatCoords } = require('../utils/helpers');
const logger = require('../utils/logger');

function registerCommands(client, discordState) {
    client.on('messageCreate', async (message) => {
        if (message.author.bot) return;
        if (!message.content.startsWith('/')) return;
        
        const args = message.content.slice(1).trim().split(/\s+/);
        const command = args[0].toLowerCase();
        const commandArgs = args.slice(1);
        
        const isOwner = permissions.isOwnerDiscord(message.author.id);
        
        if (!isOwner && ['restart', 'reload', 'memory', 'logs', 'stats'].includes(command)) {
            return message.reply('⛔ This command is owner-only.');
        }
        
        try {
            switch (command) {
                case 'status':
                    await handleStatus(message, discordState);
                    break;
                
                case 'task':
                    await handleTask(message, commandArgs, discordState);
                    break;
                
                case 'taskstatus':
                    await handleTaskStatus(message, discordState);
                    break;
                
                case 'taskhistory':
                    await handleTaskHistory(message, discordState);
                    break;
                
                case 'taskqueue':
                    await handleTaskQueue(message, discordState);
                    break;
                
                case 'canceltask':
                    await handleCancelTask(message, discordState);
                    break;
                
                case 'follow':
                    await handleFollow(message, commandArgs, discordState);
                    break;
                
                case 'stop':
                    await handleStop(message, discordState);
                    break;
                
                case 'explore':
                    await handleExplore(message, commandArgs, discordState);
                    break;
                
                case 'inventory':
                    await handleInventory(message, discordState);
                    break;
                
                case 'coords':
                    await handleCoords(message, discordState);
                    break;
                
                case 'ask':
                    await handleAsk(message, commandArgs, discordState);
                    break;
                
                case 'stats':
                    if (isOwner) await handleStats(message, discordState);
                    break;
                
                case 'memory':
                    if (isOwner) await handleMemory(message, commandArgs, discordState);
                    break;
                
                case 'help':
                    await handleHelp(message, isOwner);
                    break;
                
                default:
                    message.reply('Unknown command. Use `/help` for available commands.');
            }
        } catch (error) {
            logger.error('Discord command error:', error);
            message.reply('❌ An error occurred while executing the command.');
        }
    });
}

async function handleStatus(message, discordState) {
    const bot = discordState.minecraftBot.bot;
    const uptime = Date.now() - discordState.minecraftBot.startTime;
    
    const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('🤖 Bot Status')
        .addFields(
            { name: 'Server', value: process.env.MINECRAFT_HOST, inline: true },
            { name: 'Username', value: bot.username, inline: true },
            { name: 'Uptime', value: formatDuration(uptime), inline: true },
            { name: 'Health', value: `${bot.health}/20`, inline: true },
            { name: 'Food', value: `${bot.food}/20`, inline: true },
            { name: 'Players Online', value: `${Object.keys(bot.players).length}`, inline: true }
        )
        .setTimestamp();
    
    if (bot.entity) {
        embed.addFields({ name: 'Position', value: formatCoords(bot.entity.position) });
    }
    
    if (discordState.minecraftBot.currentTask) {
        embed.addFields({ name: 'Current Task', value: discordState.minecraftBot.currentTask });
    }
    
    await message.reply({ embeds: [embed] });
}

async function handleTask(message, args, discordState) {
    if (args.length === 0) {
        return message.reply('Usage: `/task <instruction>`\nExample: `/task follow me`');
    }
    
    const instruction = args.join(' ');
    const requester = message.author.username;
    const isOwner = permissions.isOwnerDiscord(message.author.id);
    
    const task = await discordState.minecraftBot.taskManager.addTask({
        instruction: instruction,
        requester: requester,
        priority: isOwner ? 10 : 0
    });
    
    const embed = new EmbedBuilder()
        .setColor('#FFFF00')
        .setTitle('📋 Task Queued')
        .setDescription(instruction)
        .addFields({ name: 'Task ID', value: `${task.id}`, inline: true })
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
}

async function handleTaskStatus(message, discordState) {
    const currentTask = discordState.minecraftBot.taskManager.getCurrentTask();
    
    if (!currentTask) {
        return message.reply('No task is currently running.');
    }
    
    const duration = Date.now() - currentTask.startedAt;
    
    const embed = new EmbedBuilder()
        .setColor('#FFFF00')
        .setTitle('⚙️ Current Task')
        .setDescription(currentTask.instruction)
        .addFields(
            { name: 'Requester', value: currentTask.requester, inline: true },
            { name: 'Duration', value: formatDuration(duration), inline: true },
            { name: 'Status', value: currentTask.status, inline: true }
        )
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
}

async function handleTaskHistory(message, discordState) {
    const history = discordState.minecraftBot.taskManager.getTaskHistory(5);
    
    if (history.length === 0) {
        return message.reply('No task history available.');
    }
    
    const embed = new EmbedBuilder()
        .setColor('#0099FF')
        .setTitle('📜 Task History (Last 5)');
    
    history.forEach((task, index) => {
        const duration = task.completedAt - task.startedAt;
        const statusEmoji = task.status === 'completed' ? '✅' : '❌';
        
        embed.addFields({
            name: `${statusEmoji} ${task.instruction.slice(0, 50)}`,
            value: `Requester: ${task.requester} | Duration: ${formatDuration(duration)}`
        });
    });
    
    await message.reply({ embeds: [embed] });
}

async function handleTaskQueue(message, discordState) {
    const queue = discordState.minecraftBot.taskManager.getTaskQueue();
    
    if (queue.length === 0) {
        return message.reply('Task queue is empty.');
    }
    
    const embed = new EmbedBuilder()
        .setColor('#FFFF00')
        .setTitle(`📋 Task Queue (${queue.length} tasks)`);
    
    queue.slice(0, 5).forEach((task, index) => {
        embed.addFields({
            name: `${index + 1}. ${task.instruction.slice(0, 50)}`,
            value: `Requester: ${task.requester} | Priority: ${task.priority}`
        });
    });
    
    await message.reply({ embeds: [embed] });
}

async function handleCancelTask(message, discordState) {
    const result = discordState.minecraftBot.taskManager.cancelCurrentTask();
    
    if (result.success) {
        await message.reply(`✅ ${result.message}`);
    } else {
        await message.reply(`❌ ${result.message}`);
    }
}

async function handleFollow(message, args, discordState) {
    const playerName = args[0] || process.env.OWNER_USERNAME;
    
    await discordState.minecraftBot.taskManager.addTask({
        instruction: `follow ${playerName}`,
        requester: message.author.username,
        priority: permissions.isOwnerDiscord(message.author.id) ? 10 : 0
    });
    
    await message.reply(`✅ Task queued: Follow ${playerName}`);
}

async function handleStop(message, discordState) {
    await discordState.minecraftBot.taskManager.addTask({
        instruction: 'stop',
        requester: message.author.username,
        priority: 10
    });
    
    await message.reply('✅ Stop command queued');
}

async function handleExplore(message, args, discordState) {
    const direction = args[0] || 'random';
    
    await discordState.minecraftBot.taskManager.addTask({
        instruction: `explore ${direction}`,
        requester: message.author.username,
        priority: 0
    });
    
    await message.reply(`✅ Task queued: Explore ${direction}`);
}

async function handleInventory(message, discordState) {
    const bot = discordState.minecraftBot.bot;
    const items = bot.inventory.items();
    
    if (items.length === 0) {
        return message.reply('Inventory is empty.');
    }
    
    const embed = new EmbedBuilder()
        .setColor('#0099FF')
        .setTitle('🎒 Bot Inventory');
    
    const itemList = items.slice(0, 15).map(item => 
        `${item.name} x${item.count}`
    ).join('\n');
    
    embed.setDescription(itemList || 'Empty');
    embed.setFooter({ text: `Total: ${items.length} item types` });
    
    await message.reply({ embeds: [embed] });
}

async function handleCoords(message, discordState) {
    const bot = discordState.minecraftBot.bot;
    
    if (!bot.entity) {
        return message.reply('Bot position unknown.');
    }
    
    const pos = bot.entity.position;
    
    const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('📍 Bot Coordinates')
        .setDescription(formatCoords(pos))
        .addFields({ name: 'Dimension', value: bot.game.dimension })
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
}

async function handleAsk(message, args, discordState) {
    if (args.length === 0) {
        return message.reply('Usage: `/ask <question>`');
    }
    
    const question = args.join(' ');
    
    if (!discordState.minecraftBot.chatHandler) {
        return message.reply('AI chat handler not initialized yet.');
    }
    
    await message.channel.sendTyping();
    
    try {
        const response = await discordState.minecraftBot.chatHandler.handleMessage(
            message.author.username,
            question
        );
        
        const embed = new EmbedBuilder()
            .setColor('#0099FF')
            .setAuthor({ name: message.author.username })
            .setDescription(`**Q:** ${question}\n**A:** ${response}`)
            .setTimestamp();
        
        await message.reply({ embeds: [embed] });
    } catch (error) {
        logger.error('Ask command error:', error);
        await message.reply('❌ Failed to get AI response.');
    }
}

async function handleStats(message, discordState) {
    const memoryStats = await discordState.minecraftBot.memory.getMemoryStats();
    const aiStats = discordState.minecraftBot.chatHandler.getStats();
    const uptime = Date.now() - discordState.minecraftBot.startTime;
    
    const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('📊 Bot Statistics')
        .addFields(
            { name: 'Uptime', value: formatDuration(uptime), inline: true },
            { name: 'AI Provider', value: aiStats.provider, inline: true },
            { name: 'AI Requests', value: `${aiStats.requests}`, inline: true },
            { name: 'Memories', value: `${memoryStats.memories}`, inline: true },
            { name: 'Conversations', value: `${memoryStats.conversations}`, inline: true },
            { name: 'Locations', value: `${memoryStats.locations}`, inline: true }
        )
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
}

async function handleMemory(message, args, discordState) {
    if (args.length === 0) {
        const stats = await discordState.minecraftBot.memory.getMemoryStats();
        return message.reply(`Memory Stats:\nMemories: ${stats.memories}\nConversations: ${stats.conversations}\nLocations: ${stats.locations}`);
    }
    
    const subcommand = args[0].toLowerCase();
    
    if (subcommand === 'clear' && args[1]) {
        const playerName = args[1];
        await discordState.minecraftBot.memory.clearPlayerMemories(playerName);
        return message.reply(`✅ Cleared memories for ${playerName}`);
    }
    
    if (subcommand === 'locations') {
        const locations = await discordState.minecraftBot.memory.getAllLocations();
        
        if (locations.length === 0) {
            return message.reply('No saved locations.');
        }
        
        const embed = new EmbedBuilder()
            .setColor('#0099FF')
            .setTitle('📍 Saved Locations');
        
        locations.slice(0, 10).forEach(loc => {
            embed.addFields({
                name: loc.name,
                value: `X:${Math.floor(loc.x)} Y:${Math.floor(loc.y)} Z:${Math.floor(loc.z)} | Saved by: ${loc.saved_by}`
            });
        });
        
        return message.reply({ embeds: [embed] });
    }
    
    message.reply('Usage: `/memory` | `/memory clear <player>` | `/memory locations`');
}

async function handleHelp(message, isOwner) {
    const embed = new EmbedBuilder()
        .setColor('#0099FF')
        .setTitle('🤖 Bot Commands')
        .setDescription('Available commands:')
        .addFields(
            { name: '/status', value: 'Show bot status' },
            { name: '/task <instruction>', value: 'Execute an AI task' },
            { name: '/taskstatus', value: 'Show current task' },
            { name: '/taskhistory', value: 'Show task history' },
            { name: '/taskqueue', value: 'Show queued tasks' },
            { name: '/canceltask', value: 'Cancel current task' },
            { name: '/follow [player]', value: 'Follow a player' },
            { name: '/stop', value: 'Stop movement' },
            { name: '/explore [direction]', value: 'Explore area' },
            { name: '/inventory', value: 'Show inventory' },
            { name: '/coords', value: 'Show coordinates' },
            { name: '/ask <question>', value: 'Ask the AI a question' },
            { name: '/help', value: 'Show this help message' }
        );
    
    if (isOwner) {
        embed.addFields(
            { name: '\n**Owner Commands**', value: '\u200b' },
            { name: '/stats', value: 'Show detailed statistics' },
            { name: '/memory [clear|locations]', value: 'Manage memory' }
        );
    }
    
    await message.reply({ embeds: [embed] });
}

module.exports = { registerCommands };