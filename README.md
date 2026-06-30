# Minecraft AI Assistant Bot

An intelligent Minecraft bot powered by Gemini/Groq AI that connects to Minecraft servers, assists players through natural conversation, remembers player preferences, navigates autonomously, and integrates with Discord for remote control.

## Features

- 🤖 **AI-Powered Chat** - Natural conversation using Gemini or Groq API
- 🧠 **Memory System** - Remembers players, conversations, and preferences
- 🗺️ **Smart Navigation** - Pathfinding, following, and exploration
- 💬 **Discord Integration** - Full remote control via Discord
- 📋 **Task Management** - AI-driven task execution system
- 👑 **Owner Priority** - Owner commands take highest priority
- 📊 **Comprehensive Logging** - Track all activities and conversations

## Prerequisites

- Node.js 16.x or higher
- Minecraft Java Edition account (for online mode servers)
- Discord Bot Token
- Gemini API Key OR Groq API Key

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd minecraft-ai-assistant
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from template:
```bash
cp .env.example .env
```

4. Configure your `.env` file with:
   - Minecraft server details
   - Discord bot token
   - AI API key (Gemini or Groq)
   - Owner information

5. Start the bot:
```bash
npm start
```

## Configuration

### Environment Variables

Edit `.env` file:

```env
# Minecraft
MINECRAFT_HOST=localhost
MINECRAFT_PORT=25565
MINECRAFT_USERNAME=AIAssistant

# AI Provider (gemini or groq)
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GROQ_API_KEY=your_key_here

# Discord
DISCORD_TOKEN=your_discord_token
DISCORD_OWNER_ID=your_discord_user_id
DISCORD_CHANNEL_ID=your_channel_id

# Owner
OWNER_USERNAME=YourMinecraftUsername
```

### Bot Configuration

Edit `config.json` to customize:
- Bot personality
- Navigation settings
- Memory limits
- Logging preferences

## Discord Commands

### General Commands
- `/status` - Show bot status
- `/coords` - Show bot coordinates
- `/inventory` - Show bot inventory
- `/ask <question>` - Ask the AI a question
- `/help` - Show all commands

### Task Commands
- `/task <instruction>` - Execute an AI task
- `/taskstatus` - Show current task
- `/taskhistory` - Show task history
- `/taskqueue` - Show queued tasks
- `/canceltask` - Cancel current task

### Navigation Commands
- `/follow [player]` - Follow a player
- `/stop` - Stop all movement
- `/explore [direction]` - Explore an area

### Owner Commands
- `/stats` - Show detailed statistics
- `/memory` - View memory statistics
- `/memory clear <player>` - Clear player memories
- `/memory locations` - List saved locations

## Minecraft Commands

Players can interact with the bot in Minecraft chat:

### Natural Language
- "Come here" - Bot comes to you
- "Follow me" - Bot follows you
- "Stop" - Bot stops moving
- "Save this location home" - Save current location
- "Show status" - Display bot status

### Questions
- "How do I craft a diamond sword?"
- "What biome am I in?"
- "Tell me about enchantments"

## Task System

The bot uses AI to parse natural language instructions:

```
/task follow me
/task explore north
/task come to me
/task save this location base
/task go to home
```

Tasks are queued and executed in order. Owner tasks have highest priority.

## Memory System

The bot remembers:
- Player preferences
- Conversation history
- Saved locations
- Player interactions

Memory is stored in SQLite database (`./data/memory.db`).

## Owner Priority

The owner (configured in `.env`) has special privileges:
- Commands bypass queue
- Access to admin commands
- Can manage memories
- View statistics and logs

## Logging

Logs are stored in `./logs/` directory:
- `combined.log` - All activities
- `error.log` - Errors only

## Project Structure

```
minecraft-ai-assistant/
├── index.js              # Entry point
├── config.json           # Configuration
├── .env                  # Environment variables
├── src/
│   ├── bot.js           # Minecraft bot setup
│   ├── ai/              # AI clients and chat handler
│   ├── discord/         # Discord bot and commands
│   ├── events/          # Minecraft event handlers
│   ├── memory/          # Database and memory management
│   ├── navigation/      # Pathfinding and location management
│   ├── tasks/           # Task management and execution
│   └── utils/           # Helper functions and logging
├── data/                # Database storage
└── logs/                # Log files
```

## API Keys

### Gemini API
Get your key from: https://makersuite.google.com/app/apikey

### Groq API
Get your key from: https://console.groq.com

### Discord Bot
Create a bot at: https://discord.com/developers/applications

## Troubleshooting

### Bot won't connect to Minecraft
- Check server address and port
- Verify authentication mode (online/offline)
- Check server version compatibility

### AI not responding
- Verify API key is correct
- Check AI provider setting in `.env`
- Review logs for API errors

### Discord commands not working
- Verify bot has proper permissions
- Check Discord token is valid
- Ensure MESSAGE_CONTENT intent is enabled

## License

MIT

## Support

For issues and questions, please open a GitHub issue.