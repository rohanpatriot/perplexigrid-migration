import { Widget, Prisma } from '@prisma/client';
import { BaseRepository } from './base';
import { ProjectRepository } from './project';

/**
 * Repository for Widget CRUD operations with position management
 * Maintains compatibility with original PerplexiGrid WidgetsAPI
 */
export class WidgetRepository extends BaseRepository {
  /**
   * Get all widgets for a project, ordered by position
   */
  static async findByProjectId(projectId: string): Promise<Widget[]> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.widget.findMany({
        where: { projectId },
        orderBy: { position: 'asc' },
      });
    } catch (error) {
      this.handleError(error, 'fetching widgets');
    }
  }

  /**
   * Get widget by ID
   */
  static async findById(id: string): Promise<Widget | null> {
    try {
      return await this.prisma.widget.findUnique({
        where: { id },
      });
    } catch (error) {
      this.handleError(error, 'fetching widget by ID');
    }
  }

  /**
   * Create a new widget
   */
  static async create(data: {
    name: string;
    type: string;
    data: any;
    position: number;
    projectId: string;
  }): Promise<Widget> {
    this.validateProjectId(data.projectId);

    try {
      // Use transaction to ensure widget creation and count update are atomic
      return await this.prisma.$transaction(async (tx) => {
        // Create the widget
        const widget = await tx.widget.create({
          data: {
            name: data.name,
            type: data.type,
            data: data.data as any,
            position: data.position,
            projectId: data.projectId,
          },
        });

        // Update project widgets count
        try {
          await ProjectRepository.incrementWidgetsCount(data.projectId);
        } catch (countError) {
          console.error('Failed to update project widgets count:', countError);
          // Continue execution even if count update fails
        }

        return widget;
      });
    } catch (error) {
      this.handleError(error, 'creating widget');
    }
  }

  /**
   * Update widget
   */
  static async update(
    id: string,
    data: {
      name?: string;
      type?: string;
      data?: any;
      position?: number;
    }
  ): Promise<Widget> {
    try {
      const updateData: any = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.type !== undefined) updateData.type = data.type;
      if (data.data !== undefined) updateData.data = data.data;
      if (data.position !== undefined) updateData.position = data.position;

      return await this.prisma.widget.update({
        where: { id },
        data: updateData,
      });
    } catch (error) {
      this.handleError(error, 'updating widget');
    }
  }

  /**
   * Delete widget
   */
  static async delete(id: string): Promise<void> {
    try {
      // Use transaction to ensure widget deletion and count update are atomic
      await this.prisma.$transaction(async (tx) => {
        // First get the widget to know which project to update
        const widget = await tx.widget.findUnique({
          where: { id },
          select: { projectId: true },
        });

        if (!widget) {
          throw new Error('Widget not found');
        }

        // Delete the widget
        await tx.widget.delete({
          where: { id },
        });

        // Update project widgets count
        try {
          await ProjectRepository.decrementWidgetsCount(widget.projectId);
        } catch (countError) {
          console.error('Failed to update project widgets count:', countError);
          // Continue execution even if count update fails
        }
      });
    } catch (error) {
      this.handleError(error, 'deleting widget');
    }
  }

  /**
   * Update widget positions in bulk
   * This is critical for drag-and-drop functionality
   */
  static async updatePositions(updates: { id: string; position: number }[]): Promise<void> {
    try {
      // Use transaction to ensure all position updates are atomic
      await this.prisma.$transaction(async (tx) => {
        for (const update of updates) {
          await tx.widget.update({
            where: { id: update.id },
            data: { position: update.position },
          });
        }
      });
    } catch (error) {
      this.handleError(error, 'updating widget positions');
    }
  }

  /**
   * Duplicate a widget
   */
  static async duplicate(id: string): Promise<Widget> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // First get the widget to duplicate
        const widget = await tx.widget.findUnique({
          where: { id },
        });

        if (!widget) {
          throw new Error('Widget not found');
        }

        // Get the highest position in the project to place the duplicate at the end
        const maxPosition = await tx.widget.aggregate({
          where: { projectId: widget.projectId },
          _max: { position: true },
        });

        const newPosition = (maxPosition._max.position || 0) + 1;

        // Create the duplicate widget
        const duplicateWidget = await tx.widget.create({
          data: {
            name: `${widget.name} (Copy)`,
            type: widget.type,
            data: widget.data as any,
            position: newPosition,
            projectId: widget.projectId,
          },
        });

        // Update project widgets count
        try {
          await ProjectRepository.incrementWidgetsCount(widget.projectId);
        } catch (countError) {
          console.error('Failed to update project widgets count:', countError);
          // Continue execution even if count update fails
        }

        return duplicateWidget;
      });
    } catch (error) {
      this.handleError(error, 'duplicating widget');
    }
  }

  /**
   * Get next available position for a project
   */
  static async getNextPosition(projectId: string): Promise<number> {
    this.validateProjectId(projectId);

    try {
      const maxPosition = await this.prisma.widget.aggregate({
        where: { projectId },
        _max: { position: true },
      });

      return (maxPosition._max.position || 0) + 1;
    } catch (error) {
      this.handleError(error, 'getting next position');
    }
  }

  /**
   * Reorder widgets after deletion to maintain sequential positions
   */
  static async reorderAfterDeletion(projectId: string): Promise<void> {
    this.validateProjectId(projectId);

    try {
      // Get all widgets for the project ordered by position
      const widgets = await this.prisma.widget.findMany({
        where: { projectId },
        orderBy: { position: 'asc' },
        select: { id: true },
      });

      // Update positions to be sequential starting from 1
      const updates = widgets.map((widget, index) => ({
        id: widget.id,
        position: index + 1,
      }));

      await this.updatePositions(updates);
    } catch (error) {
      this.handleError(error, 'reordering widgets after deletion');
    }
  }

  /**
   * Move widget to specific position and adjust other widgets accordingly
   */
  static async moveToPosition(id: string, newPosition: number): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Get the widget being moved
        const widget = await tx.widget.findUnique({
          where: { id },
          select: { projectId: true, position: true },
        });

        if (!widget) {
          throw new Error('Widget not found');
        }

        const oldPosition = widget.position;

        if (oldPosition === newPosition) {
          return; // No change needed
        }

        // Get all widgets in the project
        const allWidgets = await tx.widget.findMany({
          where: { projectId: widget.projectId },
          orderBy: { position: 'asc' },
          select: { id: true, position: true },
        });

        // Calculate new positions for all widgets
        const updates: { id: string; position: number }[] = [];

        if (oldPosition < newPosition) {
          // Moving down: shift widgets between old and new position up
          for (const w of allWidgets) {
            if (w.id === id) {
              updates.push({ id: w.id, position: newPosition });
            } else if (w.position > oldPosition && w.position <= newPosition) {
              updates.push({ id: w.id, position: w.position - 1 });
            }
          }
        } else {
          // Moving up: shift widgets between new and old position down
          for (const w of allWidgets) {
            if (w.id === id) {
              updates.push({ id: w.id, position: newPosition });
            } else if (w.position >= newPosition && w.position < oldPosition) {
              updates.push({ id: w.id, position: w.position + 1 });
            }
          }
        }

        // Apply all updates
        for (const update of updates) {
          await tx.widget.update({
            where: { id: update.id },
            data: { position: update.position },
          });
        }
      });
    } catch (error) {
      this.handleError(error, 'moving widget to position');
    }
  }
}