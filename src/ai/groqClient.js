const Groq = require('groq-sdk');
const logger = require('../utils/logger');
const config = require('../../config.json');

class GroqClient {
    constructor() {
        if (!process.env.GROQ_API_KEY) {
            throw new Error('GROQ_API_KEY not found in environment');
        }
        
        this.client = new Groq({ apiKey: process.env.GROQ_API_KEY });
        this.requestCount = 0;
        this.errorCount = 0;
    }
    
    async chat(prompt, context = []) {
        try {
            this.requestCount++;
            
            const messages = [
                { role: 'system', content: this.buildSystemPrompt() }
            ];
            
            context.forEach(msg => {
                messages.push({ role: msg.role, content: msg.content });
            });
            
            messages.push({ role: 'user', content: prompt });
            
            const completion = await this.client.chat.completions.create({
                messages: messages,
                model: 'mixtral-8x7b-32768',
                temperature: config.ai.temperature,
                max_tokens: config.ai.maxTokens
            });
            
            const response = completion.choices[0]?.message?.content || 'No response generated.';
            logger.info(`Groq response generated (${response.length} chars)`);
            return response;
            
        } catch (error) {
            this.errorCount++;
            logger.error('Groq API error:', error.message);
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
            
            const completion = await this.client.chat.completions.create({
                messages: [
                    { role: 'system', content: 'You are a task parser. Respond only with valid JSON.' },
                    { role: 'user', content: prompt }
                ],
                model: 'mixtral-8x7b-32768',
                temperature: 0.3,
                max_tokens: 500
            });
            
            const response = completion.choices[0]?.message?.content || '{}';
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
            logger.error('Groq task parsing error:', error.message);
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
            provider: 'groq'
        };
    }
}

module.exports = GroqClient;