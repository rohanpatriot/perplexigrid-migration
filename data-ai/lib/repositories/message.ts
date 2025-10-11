import { Message } from '@prisma/client';
import { BaseRepository } from './base';

export class MessageRepository extends BaseRepository {
  static async findByProjectId(projectId: string, limit?: number): Promise<Message[]> {
    this.validateProjectId(projectId);
    try {
      return await this.prisma.message.findMany({
        where: { projectId },
        orderBy: { createdAt: 'asc' },
        ...(limit && { take: limit }),
      });
    } catch (error) {
      this.handleError(error, 'fetching messages');
    }
  }

  static async create(data: {
    content: string;
    projectId: string;
    fromUser: boolean;
  }): Promise<Message> {
    this.validateProjectId(data.projectId);
    try {
      return await this.prisma.message.create({ data });
    } catch (error) {
      this.handleError(error, 'creating message');
    }
  }

  static async createUserMessage(projectId: string, content: string): Promise<Message> {
    return this.create({ content, projectId, fromUser: true });
  }

  static async createAIMessage(projectId: string, content: string): Promise<Message> {
    return this.create({ content, projectId, fromUser: false });
  }
}