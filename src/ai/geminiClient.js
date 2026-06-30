const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');
const config = require('../../config.json');

class GeminiClient {
    constructor() {
        if (!process.env.GEMINI_API_KEY) {
            throw new Error('GEMINI_API_KEY not found in environment');
        }
        
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
        this.requestCount = 0;
        this.errorCount = 0;
    }
    
    async chat(prompt, context = []) {
        try {
            this.requestCount++;
            
            let fullPrompt = this.buildSystemPrompt();
            
            if (context.length > 0) {
                fullPrompt += '\n\nPrevious conversation:\n';
                context.forEach(msg => {
                    fullPrompt += `${msg.role}: ${msg.content}\n`;
                });
            }
            
            fullPrompt += `\n\nUser: ${prompt}\n\nAssistant:`;
            
            const result = await this.model.generateContent(fullPrompt);
            const response = result.response;
            const text = response.text();
            
            logger.info(`Gemini response generated (${text.length} chars)`);
            return text;
            
        } catch (error) {
            this.errorCount++;
            logger.error('Gemini API error:', error.message);
            return 'Sorry, I encountered an error processing your request.';
        }
    }
    
    async parseTask(instruction, botContext) {
        try {
            this.requestCount++;
            
            const prompt = `You are an AI assistant controlling a Minecraft bot. Parse the following instruction into actionable steps.

Instruction: "${instruction}"

Bot Context:
- Current position: ${botContext.position}
- Health: ${botContext.health}
- Nearby players: ${botContext.nearbyPlayers}

Analyze the instruction and respond with a JSON object containing:
{
    "taskType": "follow|explore|goto|stay|info|other",
    "target": "player name or coordinates if applicable",
    "steps": ["step 1", "step 2", ...],
    "duration": estimated duration in seconds,
    "requirements": ["requirement 1", "requirement 2", ...]
}

Respond ONLY with the JSON object, no additional text.`;
            
            const result = await this.model.generateContent(prompt);
            const response = result.response.text();
            
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            
            return {
                taskType: 'other',
                steps: [instruction],
                requirements: []
            };
            
        } catch (error) {
            this.errorCount++;
            logger.error('Gemini task parsing error:', error.message);
            return null;
        }
    }
    
    buildSystemPrompt() {
        return `You are an AI assistant for a Minecraft bot. Your personality is ${config.bot.personality}.

You have knowledge about:
- Minecraft mechanics, crafting, mobs, biomes, and gameplay
- How to help players with survival strategies
- Building tips and ideas
- Redstone basics
- Enchantments and potions

Keep responses concise (2-3 sentences max for simple questions). Be helpful and friendly.
If asked to perform actions, acknowledge the request clearly.`;
    }
    
    getStats() {
        return {
            requests: this.requestCount,
            errors: this.errorCount,
            provider: 'gemini'
        };
    }
}

module.exports = GeminiClient;