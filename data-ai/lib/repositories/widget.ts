import { Prisma, Widget } from '@prisma/client';
import { BaseRepository } from './base';
import { ProjectRepository } from './project';
import { WidgetConfig, WidgetType } from '@/lib/widgets/types';

export interface CreateWidgetData {
  projectId: string;
  name: string;
  type: WidgetType;
  data: unknown;
  position?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

export interface UpdateWidgetLayoutData {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface UpdateWidgetOrderData {
  id: string;
  position: number;
}

export type UpdateWidgetPositionData = UpdateWidgetLayoutData;

export type WidgetPositionUpdate =
  | UpdateWidgetLayoutData
  | UpdateWidgetOrderData
  | (UpdateWidgetOrderData & UpdateWidgetLayoutData);

export interface UpdateWidgetData {
  name?: string;
  type?: WidgetType;
  data?: unknown;
  position?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

/**
 * Repository for Widget CRUD operations with layout and ordering support.
 * Maintains compatibility with the legacy PerplexiGrid behavior while
 * consolidating prior duplicate implementations.
 */
export class WidgetRepository extends BaseRepository {
  /**
   * Get all widgets for a project, ordered by position.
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
   * Find widget by ID.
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
   * Find widget by ID constrained to a project (auth guard helper).
   */
  static async findByIdAndProjectId(
    id: string,
    projectId: string
  ): Promise<Widget | null> {
    this.validateProjectId(projectId);

    try {
      return await this.prisma.widget.findFirst({
        where: { id, projectId },
      });
    } catch (error) {
      this.handleError(error, 'fetching widget by ID and project ID');
    }
  }

  /**
   * Create a new widget, automatically calculating the next position when not provided.
   */
  static async create(data: CreateWidgetData): Promise<Widget> {
    this.validateProjectId(data.projectId);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const currentMax = await tx.widget.aggregate({
          where: { projectId: data.projectId },
          _max: { position: true },
        });

        const nextPosition =
          typeof data.position === 'number'
            ? data.position
            : (currentMax._max.position ?? 0) + 1;

        const widget = await tx.widget.create({
          data: {
            projectId: data.projectId,
            name: data.name,
            type: data.type,
            data: data.data as Prisma.JsonValue,
            position: nextPosition,
            x: data.x ?? 0,
            y: data.y ?? 0,
            w: data.w ?? 4,
            h: data.h ?? 6,
          },
        });

        try {
          await ProjectRepository.incrementWidgetsCount(data.projectId);
        } catch (countError) {
          console.error('Failed to update project widgets count:', countError);
        }

        return widget;
      });
    } catch (error) {
      this.handleError(error, 'creating widget');
    }
  }

  /**
   * Update widget fields.
   */
  static async update(id: string, data: UpdateWidgetData): Promise<Widget> {
    try {
      const updateData: Record<string, unknown> = {
        updatedAt: new Date(),
      };

      if (data.name !== undefined) updateData.name = data.name;
      if (data.type !== undefined) updateData.type = data.type;
      if (data.data !== undefined) {
        updateData.data = data.data as Prisma.JsonValue;
      }
      if (data.position !== undefined) updateData.position = data.position;
      if (data.x !== undefined) updateData.x = data.x;
      if (data.y !== undefined) updateData.y = data.y;
      if (data.w !== undefined) updateData.w = data.w;
      if (data.h !== undefined) updateData.h = data.h;

      return await this.prisma.widget.update({
        where: { id },
        data: updateData,
      });
    } catch (error) {
      this.handleError(error, 'updating widget');
    }
  }

  /**
   * Delete a widget and adjust project counts.
   */
  static async delete(id: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const widget = await tx.widget.findUnique({
          where: { id },
          select: { projectId: true },
        });

        if (!widget) {
          throw new Error('Widget not found');
        }

        await tx.widget.delete({ where: { id } });

        try {
          await ProjectRepository.decrementWidgetsCount(widget.projectId);
        } catch (countError) {
          console.error('Failed to update project widgets count:', countError);
        }
      });
    } catch (error) {
      this.handleError(error, 'deleting widget');
    }
  }

  /**
   * Update widget order and/or grid layout in bulk.
   * Accepts updates containing either position or grid coordinates.
   */
  static async updatePositions(updates: WidgetPositionUpdate[]): Promise<void> {
    if (!Array.isArray(updates) || updates.length === 0) {
      return;
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        for (const update of updates) {
          const data: Record<string, unknown> = {
            updatedAt: new Date(),
          };

          if ('position' in update && typeof update.position === 'number') {
            data.position = update.position;
          }

          if ('x' in update && typeof update.x === 'number') data.x = update.x;
          if ('y' in update && typeof update.y === 'number') data.y = update.y;
          if ('w' in update && typeof update.w === 'number') data.w = update.w;
          if ('h' in update && typeof update.h === 'number') data.h = update.h;

          await tx.widget.update({
            where: { id: update.id },
            data,
          });
        }
      });
    } catch (error) {
      this.handleError(error, 'updating widget positions');
    }
  }

  /**
   * Duplicate a widget at the end of the order stack.
   */
  static async duplicate(id: string): Promise<Widget> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const widget = await tx.widget.findUnique({
          where: { id },
        });

        if (!widget) {
          throw new Error('Widget not found');
        }

        const maxPosition = await tx.widget.aggregate({
          where: { projectId: widget.projectId },
          _max: { position: true },
        });

        const newPosition = (maxPosition._max.position ?? 0) + 1;

        const duplicateWidget = await tx.widget.create({
          data: {
            name: `${widget.name} (Copy)`,
            type: widget.type,
            data: widget.data as Prisma.JsonValue,
            position: newPosition,
            projectId: widget.projectId,
            x: widget.x,
            y: widget.y,
            w: widget.w,
            h: widget.h,
          },
        });

        try {
          await ProjectRepository.incrementWidgetsCount(widget.projectId);
        } catch (countError) {
          console.error('Failed to update project widgets count:', countError);
        }

        return duplicateWidget;
      });
    } catch (error) {
      this.handleError(error, 'duplicating widget');
    }
  }

  /**
   * Determine the next available position for a project.
   */
  static async getNextPosition(projectId: string): Promise<number> {
    this.validateProjectId(projectId);

    try {
      const maxPosition = await this.prisma.widget.aggregate({
        where: { projectId },
        _max: { position: true },
      });

      return (maxPosition._max.position ?? 0) + 1;
    } catch (error) {
      this.handleError(error, 'getting next position');
    }
  }

  /**
   * Ensure positions remain sequential after deletion.
   */
  static async reorderAfterDeletion(projectId: string): Promise<void> {
    this.validateProjectId(projectId);

    try {
      const widgets = await this.prisma.widget.findMany({
        where: { projectId },
        orderBy: { position: 'asc' },
        select: { id: true },
      });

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
   * Move a widget to a specific order position and shift surrounding widgets.
   */
  static async moveToPosition(id: string, newPosition: number): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const widget = await tx.widget.findUnique({
          where: { id },
          select: { projectId: true, position: true },
        });

        if (!widget) {
          throw new Error('Widget not found');
        }

        const { projectId, position: oldPosition } = widget;

        if (oldPosition === newPosition) {
          return;
        }

        const allWidgets = await tx.widget.findMany({
          where: { projectId },
          orderBy: { position: 'asc' },
          select: { id: true, position: true },
        });

        const updates: WidgetPositionUpdate[] = [];

        if (oldPosition < newPosition) {
          for (const w of allWidgets) {
            if (w.id === id) {
              updates.push({ id: w.id, position: newPosition });
            } else if (w.position > oldPosition && w.position <= newPosition) {
              updates.push({ id: w.id, position: w.position - 1 });
            }
          }
        } else {
          for (const w of allWidgets) {
            if (w.id === id) {
              updates.push({ id: w.id, position: newPosition });
            } else if (w.position >= newPosition && w.position < oldPosition) {
              updates.push({ id: w.id, position: w.position + 1 });
            }
          }
        }

        await this.updatePositions(updates);
      });
    } catch (error) {
      this.handleError(error, 'moving widget to position');
    }
  }

  /**
   * Convert a database widget to a widget config shape for the grid.
   */
  static toWidgetConfig(widget: Widget): WidgetConfig {
    return {
      id: widget.id,
      name: widget.name,
      type: widget.type as WidgetType,
      data: widget.data as Prisma.JsonValue,
      x: widget.x ?? undefined,
      y: widget.y ?? undefined,
      w: widget.w ?? undefined,
      h: widget.h ?? undefined,
    };
  }

  /**
   * Convert multiple widgets to widget config shape.
   */
  static toWidgetConfigs(widgets: Widget[]): WidgetConfig[] {
    return widgets.map((widget) => this.toWidgetConfig(widget));
  }

  /**
   * Compact layout by removing vertical gaps.
   */
  static async compactLayout(projectId: string): Promise<Widget[]> {
    this.validateProjectId(projectId);

    try {
      const widgets = await this.findByProjectId(projectId);
      const sortedWidgets = widgets.sort((a, b) => {
        if (a.y !== b.y) return (a.y ?? 0) - (b.y ?? 0);
        return (a.x ?? 0) - (b.x ?? 0);
      });

      const updates: UpdateWidgetLayoutData[] = [];
      let currentY = 0;
      let rowHeight = 0;
      let currentRow: Widget[] = [];

      for (const widget of sortedWidgets) {
        const widgetY = widget.y ?? 0;
        const widgetHeight = widget.h ?? 6;

        if (widgetY > currentY + rowHeight) {
          currentRow.forEach((w) => {
            updates.push({
              id: w.id,
              x: w.x ?? 0,
              y: currentY,
              w: w.w ?? 4,
              h: w.h ?? 6,
            });
          });
          currentY += rowHeight;
          currentRow = [widget];
          rowHeight = widgetHeight;
        } else {
          currentRow.push(widget);
          rowHeight = Math.max(rowHeight, widgetHeight);
        }
      }

      currentRow.forEach((w) => {
        updates.push({
          id: w.id,
          x: w.x ?? 0,
          y: currentY,
          w: w.w ?? 4,
          h: w.h ?? 6,
        });
      });

      if (updates.length > 0) {
        await this.updatePositions(updates);
        return await this.findByProjectId(projectId);
      }

      return widgets;
    } catch (error) {
      this.handleError(error, 'compacting layout');
    }
  }
}
