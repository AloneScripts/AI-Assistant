const { Client, GatewayIntentBits, EmbedBuilder, ActivityType } = require('discord.js');
const logger = require('../utils/logger');
const { registerCommands } = require('./discordCommands');
const config = require('../../config.json');

async function createDiscordBot(minecraftBot) {
    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent
        ]
    });
    
    const discordState = {
        client: client,
        minecraftBot: minecraftBot,
        chatChannel: null
    };
    
    client.once('ready', () => {
        logger.info(`Discord bot ready! Logged in as ${client.user.tag}`);
        
        client.user.setActivity('Minecraft', { type: ActivityType.Playing });
        
        const channelId = process.env.DISCORD_CHANNEL_ID;
        if (channelId) {
            discordState.chatChannel = client.channels.cache.get(channelId);
            if (discordState.chatChannel) {
                const embed = new EmbedBuilder()
                    .setColor(config.discord.embedColor)
                    .setTitle('🤖 AI Assistant Online')
                    .setDescription('Minecraft bot connected and ready!')
                    .setTimestamp();
                
                discordState.chatChannel.send({ embeds: [embed] });
            }
        }
    });
    
    registerCommands(client, discordState);
    
    discordState.relayChatToDiscord = (username, message) => {
        if (discordState.chatChannel) {
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setAuthor({ name: username })
                .setDescription(message)
                .setTimestamp();
            
            discordState.chatChannel.send({ embeds: [embed] }).catch(err => {
                logger.error('Failed to relay chat to Discord:', err);
            });
        }
    };
    
    discordState.notifyPlayerJoin = (username) => {
        if (discordState.chatChannel) {
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ **${username}** joined the game`)
                .setTimestamp();
            
            discordState.chatChannel.send({ embeds: [embed] });
        }
    };
    
    discordState.notifyPlayerLeave = (username) => {
        if (discordState.chatChannel) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setDescription(`❌ **${username}** left the game`)
                .setTimestamp();
            
            discordState.chatChannel.send({ embeds: [embed] });
        }
    };
    
    discordState.notifyDeath = (position) => {
        if (discordState.chatChannel) {
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('💀 Bot Died')
                .setDescription(position ? `Death location: X:${Math.floor(position.x)} Y:${Math.floor(position.y)} Z:${Math.floor(position.z)}` : 'Unknown location')
                .setTimestamp();
            
            discordState.chatChannel.send({ embeds: [embed] });
        }
    };
    
    discordState.notifyTaskStart = (task) => {
        if (discordState.chatChannel) {
            const embed = new EmbedBuilder()
                .setColor('#FFFF00')
                .setTitle('⚙️ Task Started')
                .setDescription(task.instruction)
                .addFields({ name: 'Requester', value: task.requester })
                .setTimestamp();
            
            discordState.chatChannel.send({ embeds: [embed] });
        }
    };
    
    discordState.notifyTaskComplete = (task) => {
        if (discordState.chatChannel) {
            const embed = new EmbedBuilder()
                .setColor(task.status === 'completed' ? '#00FF00' : '#FF0000')
                .setTitle(task.status === 'completed' ? '✅ Task Completed' : '❌ Task Failed')
                .setDescription(task.instruction)
                .addFields(
                    { name: 'Result', value: task.result || 'No details' },
                    { name: 'Duration', value: `${Math.floor((task.completedAt - task.startedAt) / 1000)}s` }
                )
                .setTimestamp();
            
            discordState.chatChannel.send({ embeds: [embed] });
        }
    };
    
    await client.login(process.env.DISCORD_TOKEN);
    
    return discordState;
}

module.exports = { createDiscordBot };