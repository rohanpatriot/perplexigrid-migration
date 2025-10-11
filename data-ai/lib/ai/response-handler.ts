import { AIResponseProcessor } from "./processor";
import { WidgetRepository } from "../repositories/widget";
import { DataSourceRepository } from "../repositories/data-source";
import { MessageRepository } from "../repositories/message";
import { Logger, Metrics } from "../monitoring";
import { ValidatedAIResponse } from "./validation";

export interface AIResponseHandlerOptions {
  projectId: string;
  userId: string;
  requestId: string;
  mode: string;
}

/**
 * Handles AI response validation, processing, and persistence
 * This ensures parity with the legacy implementation that validates and saves
 * widgets/data sources immediately after AI response
 */
export class AIResponseHandler {
  /**
   * Process and persist AI response with validation
   * This is called from the streaming onFinish callback
   */
  static async processAndPersist(
    rawResponse: string,
    options: AIResponseHandlerOptions
  ): Promise<ValidatedAIResponse | null> {
    const { projectId, userId, requestId, mode } = options;

    try {
      Logger.info(
        "Processing AI response for validation and persistence",
        {
          mode,
          projectId,
          responseLength: rawResponse.length,
        },
        userId,
        requestId
      );

      // Parse the raw response
      const parsedResponse = this.parseAIResponse(rawResponse);
      if (!parsedResponse) {
        Logger.warn(
          "Failed to parse AI response as JSON",
          { rawResponse: rawResponse.substring(0, 500) },
          userId,
          requestId
        );
        return null;
      }

      // Validate the response using AIResponseProcessor
      const validatedResponse = await AIResponseProcessor.processResponse(
        parsedResponse
      );

      Logger.info(
        "AI response validated successfully",
        {
          mode,
          projectId,
          widgetCount: validatedResponse.widgets.length,
          sourceCount: validatedResponse.sources.length,
        },
        userId,
        requestId
      );

      // Persist widgets to database
      if (validatedResponse.widgets.length > 0) {
        await this.persistWidgets(
          validatedResponse.widgets,
          projectId,
          userId,
          requestId
        );
      }

      // Persist data sources to database
      if (validatedResponse.sources.length > 0) {
        await this.persistDataSources(
          validatedResponse.sources,
          projectId,
          userId,
          requestId
        );
      }

      Metrics.increment("ai.response.processed", {
        mode,
        widgetCount: validatedResponse.widgets.length.toString(),
        sourceCount: validatedResponse.sources.length.toString(),
      });

      return validatedResponse;
    } catch (error) {
      Logger.error(
        "Failed to process AI response",
        error instanceof Error ? error : undefined,
        {
          mode,
          projectId,
          responseLength: rawResponse.length,
        },
        userId,
        requestId
      );

      Metrics.increment("ai.response.processing_error", { mode });

      // Try partial recovery
      try {
        const partialResponse = AIResponseProcessor.attemptPartialRecovery(
          this.parseAIResponse(rawResponse)
        );

        if (partialResponse && partialResponse.widgets.length > 0) {
          Logger.info(
            "Partial recovery successful",
            {
              mode,
              projectId,
              recoveredWidgets: partialResponse.widgets.length,
            },
            userId,
            requestId
          );

          // Persist recovered widgets
          await this.persistWidgets(
            partialResponse.widgets,
            projectId,
            userId,
            requestId
          );

          Metrics.increment("ai.response.partial_recovery", { mode });
          return partialResponse;
        }
      } catch (recoveryError) {
        Logger.warn(
          "Partial recovery also failed",
          recoveryError instanceof Error ? recoveryError : undefined,
          { mode, projectId },
          userId,
          requestId
        );
      }

      return null;
    }
  }

  /**
   * Parse raw AI response text to JSON
   */
  private static parseAIResponse(rawResponse: string): any | null {
    try {
      // Clean the response - remove markdown code blocks if present
      let cleanResponse = rawResponse.trim();

      // Remove markdown code blocks
      cleanResponse = cleanResponse
        .replace(/```json\s*/g, "")
        .replace(/```\s*$/g, "");

      // Try to find JSON in the response if it's mixed with other text
      const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanResponse = jsonMatch[0];
      }

      return JSON.parse(cleanResponse);
    } catch (error) {
      // Try to extract JSON from a larger text block
      try {
        const lines = rawResponse.split("\n");
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line.startsWith("{")) {
            // Found potential JSON start, try to parse from here
            const remainingText = lines.slice(i).join("\n");
            const jsonMatch = remainingText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              return JSON.parse(jsonMatch[0]);
            }
          }
        }
      } catch (secondError) {
        // Both attempts failed
      }

      return null;
    }
  }

  /**
   * Persist validated widgets to database
   */
  private static async persistWidgets(
    widgets: any[],
    projectId: string,
    userId: string,
    requestId: string
  ): Promise<void> {
    try {
      // Get the next position for widgets
      let position = await WidgetRepository.getNextPosition(projectId);

      for (const widget of widgets) {
        try {
          await WidgetRepository.create({
            name: widget.data.title || "Untitled Widget",
            type: widget.type,
            data: widget.data,
            position: position++,
            projectId,
          });

          Logger.debug(
            "Widget persisted successfully",
            {
              widgetType: widget.type,
              widgetTitle: widget.data.title,
              position: position - 1,
            },
            userId,
            requestId
          );
        } catch (widgetError) {
          Logger.error(
            "Failed to persist individual widget",
            widgetError instanceof Error ? widgetError : undefined,
            {
              widgetType: widget.type,
              widgetTitle: widget.data.title,
            },
            userId,
            requestId
          );
          // Continue with other widgets even if one fails
        }
      }

      Metrics.increment("ai.widgets.persisted", {
        count: widgets.length.toString(),
      });
    } catch (error) {
      Logger.error(
        "Failed to persist widgets",
        error instanceof Error ? error : undefined,
        { projectId, widgetCount: widgets.length },
        userId,
        requestId
      );
      throw error;
    }
  }

  /**
   * Persist data sources to database
   */
  private static async persistDataSources(
    sources: string[],
    projectId: string,
    userId: string,
    requestId: string
  ): Promise<void> {
    try {
      for (const source of sources) {
        try {
          // Extract name from URL
          const url = source.trim();
          const name = this.extractNameFromUrl(url);

          // Check if this data source already exists
          const exists = await DataSourceRepository.existsByPath(
            projectId,
            url
          );
          if (exists) {
            Logger.debug(
              "Data source already exists, skipping",
              { url, name },
              userId,
              requestId
            );
            continue;
          }

          await DataSourceRepository.createLink({
            name,
            url,
            projectId,
            addedByAI: true,
          });

          Logger.debug(
            "Data source persisted successfully",
            { url, name },
            userId,
            requestId
          );
        } catch (sourceError) {
          Logger.error(
            "Failed to persist individual data source",
            sourceError instanceof Error ? sourceError : undefined,
            { source },
            userId,
            requestId
          );
          // Continue with other sources even if one fails
        }
      }

      Metrics.increment("ai.sources.persisted", {
        count: sources.length.toString(),
      });
    } catch (error) {
      Logger.error(
        "Failed to persist data sources",
        error instanceof Error ? error : undefined,
        { projectId, sourceCount: sources.length },
        userId,
        requestId
      );
      throw error;
    }
  }

  /**
   * Extract a readable name from a URL
   */
  private static extractNameFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.replace(/^www\./, "");
      const pathParts = urlObj.pathname
        .split("/")
        .filter((part) => part.length > 0);

      if (pathParts.length > 0) {
        return `${hostname}/${pathParts[0]}`;
      }

      return hostname;
    } catch (error) {
      // If URL parsing fails, create a simple name
      return url.replace(/^https?:\/\//, "").split("/")[0] || "External Source";
    }
  }

  /**
   * Create a fallback response when AI processing fails
   */
  static createFallbackResponse(
    error: string,
    mode: string,
    projectId: string,
    userId: string,
    requestId: string
  ): ValidatedAIResponse {
    Logger.info(
      "Creating fallback response for failed AI processing",
      { error, mode, projectId },
      userId,
      requestId
    );

    return AIResponseProcessor.createFallbackResponse(error, mode);
  }
}
