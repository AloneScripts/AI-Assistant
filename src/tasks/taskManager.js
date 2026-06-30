const logger = require('../utils/logger');
const TaskExecutor = require('./taskExecutor');

class TaskManager {
    constructor(botState) {
        this.botState = botState;
        this.taskQueue = [];
        this.currentTask = null;
        this.taskHistory = [];
        this.executor = new TaskExecutor(botState);
    }
    
    async addTask(taskData) {
        const task = {
            id: Date.now(),
            type: taskData.type || 'unknown',
            instruction: taskData.instruction,
            requester: taskData.requester,
            priority: taskData.priority || 0,
            status: 'queued',
            createdAt: Date.now(),
            startedAt: null,
            completedAt: null,
            result: null
        };
        
        if (task.priority > 0) {
            this.taskQueue.unshift(task);
        } else {
            this.taskQueue.push(task);
        }
        
        logger.info(`Task queued: ${task.instruction} by ${task.requester}`);
        
        if (!this.currentTask) {
            this.processNextTask();
        }
        
        return task;
    }
    
    async processNextTask() {
        if (this.taskQueue.length === 0) {
            this.currentTask = null;
            this.botState.currentTask = null;
            return;
        }
        
        this.currentTask = this.taskQueue.shift();
        this.currentTask.status = 'running';
        this.currentTask.startedAt = Date.now();
        this.botState.currentTask = this.currentTask.instruction;
        
        logger.info(`Executing task: ${this.currentTask.instruction}`);
        
        if (this.botState.discord) {
            this.botState.discord.notifyTaskStart(this.currentTask);
        }
        
        try {
            const result = await this.executor.executeTask(this.currentTask);
            this.completeTask(result.success, result.message);
        } catch (error) {
            logger.error('Task execution error:', error);
            this.completeTask(false, error.message);
        }
    }
    
    completeTask(success, message) {
        if (!this.currentTask) return;
        
        this.currentTask.status = success ? 'completed' : 'failed';
        this.currentTask.completedAt = Date.now();
        this.currentTask.result = message;
        
        this.taskHistory.unshift(this.currentTask);
        if (this.taskHistory.length > 50) {
            this.taskHistory.pop();
        }
        
        logger.info(`Task ${this.currentTask.status}: ${message}`);
        
        if (this.botState.discord) {
            this.botState.discord.notifyTaskComplete(this.currentTask);
        }
        
        this.saveTaskToDatabase(this.currentTask);
        
        this.currentTask = null;
        this.botState.currentTask = null;
        
        setTimeout(() => this.processNextTask(), 1000);
    }
    
    async saveTaskToDatabase(task) {
        try {
            await this.botState.memory.db.run(
                'INSERT INTO task_history (task_type, instruction, requester, status, start_time, end_time, result) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [task.type, task.instruction, task.requester, task.status, task.startedAt, task.completedAt, task.result]
            );
        } catch (error) {
            logger.error('Error saving task to database:', error);
        }
    }
    
    cancelCurrentTask() {
        if (!this.currentTask) {
            return { success: false, message: 'No task is currently running' };
        }
        
        this.executor.cancel();
        this.completeTask(false, 'Task cancelled by user');
        
        return { success: true, message: 'Current task cancelled' };
    }
    
    clearQueue() {
        const count = this.taskQueue.length;
        this.taskQueue = [];
        return { success: true, message: `Cleared ${count} queued tasks` };
    }
    
    getCurrentTask() {
        return this.currentTask;
    }
    
    getTaskQueue() {
        return this.taskQueue;
    }
    
    getTaskHistory(limit = 10) {
        return this.taskHistory.slice(0, limit);
    }
}

module.exports = { TaskManager };