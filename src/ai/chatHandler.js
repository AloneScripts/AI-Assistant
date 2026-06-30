const GeminiClient = require('./geminiClient');
const GroqClient = require('./groqClient');
const logger = require('../utils/logger');
const permissions = require('../utils/permissions');

class ChatHandler {
    constructor(botState) {
        this.botState = botState;
        this.cooldowns = new Map();
        this.conversationContexts = new Map();
        
        const provider = process.env.AI_PROVIDER || 'gemini';
        
        try {
            if (provider === 'groq') {
                this.aiClient = new GroqClient();
                logger.info('Using Groq AI provider');
            } else {
                this.aiClient = new GeminiClient();
                logger.info('Using Gemini AI provider');
            }
        } catch (error) {
            logger.error('Failed to initialize AI client:', error.message);
            throw error;
        }
    }
    
    async handleMessage(username, message) {
        const botName = this.botState.bot.username.toLowerCase();
        const shouldRespond = 
            message.toLowerCase().includes(botName) ||
            message.startsWith('!') ||
            permissions.isOwner(username);
        
        if (!shouldRespond) {
            return null;
        }
        
        if (this.isOnCooldown(username)) {
            return null;
        }
        
        this.setCooldown(username);
        
        try {
            const context = await this.buildContext(username, message);
            const response = await this.aiClient.chat(message, context);
            
            await this.botState.memory.addConversation(username, message, response);
            this.updateContext(username, message, response);
            
            return response;
            
        } catch (error) {
            logger.error('Chat handler error:', error);
            return 'Sorry, I had trouble processing that.';
        }
    }
    
    async buildContext(username, message) {
        const context = [];
        
        const memories = await this.botState.memory.getPlayerMemories(username, 3);
        if (memories.length > 0) {
            const memoryText = memories.map(m => m.content).join('. ');
            context.push({
                role: 'system',
                content: `Player memories: ${memoryText}`
            });
        }
        
        const history = await this.botState.memory.getConversationHistory(username, 3);
        history.forEach(conv => {
            context.push({ role: 'user', content: conv.message });
            context.push({ role: 'assistant', content: conv.response });
        });
        
        const botInfo = this.getBotStatus();
        context.push({
            role: 'system',
            content: `Current bot status: ${botInfo}`
        });
        
        return context;
    }
    
    getBotStatus() {
        const bot = this.botState.bot;
        const status = [];
        
        if (this.botState.currentTask) {
            status.push(`Currently: ${this.botState.currentTask}`);
        }
        
        if (bot.entity) {
            const pos = bot.entity.position;
            status.push(`Position: X:${Math.floor(pos.x)} Y:${Math.floor(pos.y)} Z:${Math.floor(pos.z)}`);
        }
        
        if (bot.health !== undefined) {
            status.push(`Health: ${bot.health}/20`);
        }
        
        return status.join(', ') || 'Idle';
    }
    
    updateContext(username, message, response) {
        if (!this.conversationContexts.has(username)) {
            this.conversationContexts.set(username, []);
        }
        
        const context = this.conversationContexts.get(username);
        context.push({ role: 'user', content: message });
        context.push({ role: 'assistant', content: response });
        
        if (context.length > 10) {
            context.splice(0, 2);
        }
    }
    
    isOnCooldown(username) {
        const cooldownTime = parseInt(process.env.RESPONSE_COOLDOWN) || 3000;
        const lastTime = this.cooldowns.get(username) || 0;
        return Date.now() - lastTime < cooldownTime;
    }
    
    setCooldown(username) {
        this.cooldowns.set(username, Date.now());
    }
    
    async parseTaskInstruction(instruction, requester) {
        const botContext = {
            position: this.botState.bot.entity?.position || { x: 0, y: 0, z: 0 },
            health: this.botState.bot.health || 20,
            nearbyPlayers: Object.keys(this.botState.bot.players).slice(0, 5).join(', ')
        };
        
        return await this.aiClient.parseTask(instruction, botContext);
    }
    
    getStats() {
        return this.aiClient.getStats();
    }
}

module.exports = ChatHandler;