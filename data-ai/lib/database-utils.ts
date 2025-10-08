import { prisma } from './db';

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

export async function getDatabaseStats(): Promise<{
  users: number;
  projects: number;
  widgets: number;
  dataSources: number;
  messages: number;
}> {
  try {
    const [users, projects, widgets, dataSources, messages] = await Promise.all([
      prisma.user.count(),
      prisma.project.count(),
      prisma.widget.count(),
      prisma.dataSource.count(),
      prisma.message.count(),
    ]);

    return { users, projects, widgets, dataSources, messages };
  } catch (error) {
    console.error('Failed to get database stats:', error);
    throw error;
  }
}