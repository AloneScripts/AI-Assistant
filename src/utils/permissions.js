const config = require('../../config.json');

class PermissionManager {
    constructor() {
        this.ownerUsername = process.env.OWNER_USERNAME;
        this.ownerDiscordId = process.env.DISCORD_OWNER_ID;
        this.trustedUsers = new Set(config.permissions.trustedUsers);
    }
    
    isOwner(username) {
        return username === this.ownerUsername;
    }
    
    isOwnerDiscord(userId) {
        return userId === this.ownerDiscordId;
    }
    
    isTrusted(username) {
        return this.trustedUsers.has(username);
    }
    
    canExecuteCommand(username, command) {
        if (this.isOwner(username)) return true;
        
        if (config.permissions.ownerOnlyCommands.includes(command)) {
            return false;
        }
        
        return true;
    }
    
    addTrustedUser(username) {
        this.trustedUsers.add(username);
        return true;
    }
    
    removeTrustedUser(username) {
        this.trustedUsers.delete(username);
        return true;
    }
    
    getTrustedUsers() {
        return Array.from(this.trustedUsers);
    }
}

module.exports = new PermissionManager();