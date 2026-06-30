const Database = require('./database');
const logger = require('../utils/logger');

class MemoryManager {
    constructor(db) {
        this.db = db;
    }
    
    async addMemory(playerName, memoryType, content, importance = 5) {
        try {
            await this.db.run(
                'INSERT INTO memories (player_name, memory_type, content, timestamp, importance) VALUES (?, ?, ?, ?, ?)',
                [playerName, memoryType, content, Date.now(), importance]
            );
            logger.info(`Memory saved for ${playerName}: ${memoryType}`);
            return true;
        } catch (error) {
            logger.error('Error saving memory:', error);
            return false;
        }
    }
    
    async getPlayerMemories(playerName, limit = 10) {
        try {
            const memories = await this.db.all(
                'SELECT * FROM memories WHERE player_name = ? ORDER BY importance DESC, timestamp DESC LIMIT ?',
                [playerName, limit]
            );
            return memories;
        } catch (error) {
            logger.error('Error retrieving memories:', error);
            return [];
        }
    }
    
    async searchMemories(playerName, keyword) {
        try {
            const memories = await this.db.all(
                'SELECT * FROM memories WHERE player_name = ? AND content LIKE ? ORDER BY importance DESC, timestamp DESC LIMIT 5',
                [playerName, `%${keyword}%`]
            );
            return memories;
        } catch (error) {
            logger.error('Error searching memories:', error);
            return [];
        }
    }
    
    async addConversation(playerName, message, response) {
        try {
            await this.db.run(
                'INSERT INTO conversations (player_name, message, response, timestamp) VALUES (?, ?, ?, ?)',
                [playerName, message, response, Date.now()]
            );
            return true;
        } catch (error) {
            logger.error('Error saving conversation:', error);
            return false;
        }
    }
    
    async getConversationHistory(playerName, limit = 5) {
        try {
            const history = await this.db.all(
                'SELECT * FROM conversations WHERE player_name = ? ORDER BY timestamp DESC LIMIT ?',
                [playerName, limit]
            );
            return history.reverse();
        } catch (error) {
            logger.error('Error retrieving conversation history:', error);
            return [];
        }
    }
    
    async saveLocation(name, x, y, z, dimension, savedBy) {
        try {
            await this.db.run(
                'INSERT OR REPLACE INTO locations (name, x, y, z, dimension, saved_by, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [name, x, y, z, dimension, savedBy, Date.now()]
            );
            logger.info(`Location saved: ${name}`);
            return true;
        } catch (error) {
            logger.error('Error saving location:', error);
            return false;
        }
    }
    
    async getLocation(name) {
        try {
            const location = await this.db.get(
                'SELECT * FROM locations WHERE name = ?',
                [name]
            );
            return location;
        } catch (error) {
            logger.error('Error retrieving location:', error);
            return null;
        }
    }
    
    async getAllLocations() {
        try {
            const locations = await this.db.all('SELECT * FROM locations ORDER BY timestamp DESC');
            return locations;
        } catch (error) {
            logger.error('Error retrieving locations:', error);
            return [];
        }
    }
    
    async clearPlayerMemories(playerName) {
        try {
            await this.db.run('DELETE FROM memories WHERE player_name = ?', [playerName]);
            await this.db.run('DELETE FROM conversations WHERE player_name = ?', [playerName]);
            logger.info(`Cleared memories for ${playerName}`);
            return true;
        } catch (error) {
            logger.error('Error clearing memories:', error);
            return false;
        }
    }
    
    async getMemoryStats() {
        try {
            const totalMemories = await this.db.get('SELECT COUNT(*) as count FROM memories');
            const totalConversations = await this.db.get('SELECT COUNT(*) as count FROM conversations');
            const totalLocations = await this.db.get('SELECT COUNT(*) as count FROM locations');
            
            return {
                memories: totalMemories.count,
                conversations: totalConversations.count,
                locations: totalLocations.count
            };
        } catch (error) {
            logger.error('Error getting memory stats:', error);
            return { memories: 0, conversations: 0, locations: 0 };
        }
    }
}

async function initializeMemory() {
    const db = new Database();
    await db.initialize();
    return new MemoryManager(db);
}

module.exports = { initializeMemory, MemoryManager };