import { streamText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { vertex } from "@ai-sdk/google-vertex";
import { DashboardMode } from "./types";
import { Logger, Metrics } from "../monitoring";
import { AIResponseHandler } from "./response-handler";

// Create Perplexity provider using OpenAI-compatible interface
const perplexity = createOpenAI({
  baseURL: "https://api.perplexity.ai",
  apiKey: process.env.PERPLEXITY_API_KEY,
});

export interface AIStreamOptions {
  mode: DashboardMode;
  systemPrompt: string;
  userPrompt: string;
  projectId: string;
  userId: string;
  requestId: string;
  abortSignal?: AbortSignal;
  onStart?: () => void;
  onFinish?: (result: any) => Promise<void>;
  onError?: (payload: { error: Error }) => void;
}

/**
 * AI Service with Perplexity -> Gemini fallback logic
 */
export class AIService {
  /**
   * Stream AI response with automatic fallback from Perplexity to Gemini
   */
  static async streamWithFallback(options: AIStreamOptions) {
    const {
      mode,
      systemPrompt,
      userPrompt,
      projectId,
      userId,
      requestId,
      abortSignal,
      onStart,
      onFinish,
      onError,
    } = options;

    // First attempt: Perplexity Sonar
    try {
      Logger.info(
        "Attempting Perplexity Sonar request",
        {
          mode,
          projectId,
          provider: "perplexity",
        },
        userId,
        requestId
      );

      Metrics.increment("ai.provider.attempt", {
        provider: "perplexity",
        mode,
      });

      const result = streamText({
        model: perplexity("sonar-pro"),
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
        abortSignal,
        onError({ error }) {
          Logger.error(
            "Perplexity streamText error",
            error instanceof Error ? error : undefined,
            {
              mode,
              projectId,
              provider: "perplexity",
            },
            userId,
            requestId
          );

          Metrics.increment("ai.provider.stream_error", {
            provider: "perplexity",
            mode,
            error: error instanceof Error ? error.name : "unknown",
          });

          // Call the custom onError callback if provided
          onError?.({
            error:
              error instanceof Error ? error : new Error(String(error)),
          });
        },
        onFinish: async (result) => {
          Metrics.increment("ai.provider.completed", {
            provider: "perplexity",
            mode,
          });
          Logger.info(
            "Perplexity request completed successfully",
            {
              mode,
              projectId,
              provider: "perplexity",
              responseLength: result.text.length,
            },
            userId,
            requestId
          );

          // Process and persist AI response with validation
          // Only process if not aborted to avoid partial data corruption
          if (!result.isAborted) {
            await AIResponseHandler.processAndPersist(result.text, {
              projectId,
              userId,
              requestId,
              mode,
            });
          } else {
            Logger.info(
              "Perplexity stream was aborted, skipping response processing",
              { mode, projectId, provider: "perplexity" },
              userId,
              requestId
            );
          }

          await onFinish?.(result);
        },
      });

      // Call onStart after successful creation
      onStart?.();
      Metrics.increment("ai.provider.started", {
        provider: "perplexity",
        mode,
      });

      return result;
    } catch (perplexityError) {
      // Log the Perplexity failure
      Logger.warn(
        "Perplexity failed, attempting Gemini fallback",
        {
          mode,
          projectId,
          perplexityError:
            perplexityError instanceof Error
              ? perplexityError.message
              : "Unknown error",
        },
        userId,
        requestId
      );

      Metrics.increment("ai.provider.error", {
        provider: "perplexity",
        mode,
        error:
          perplexityError instanceof Error ? perplexityError.name : "unknown",
      });
      Metrics.increment("ai.fallback.triggered", {
        from: "perplexity",
        to: "gemini",
        mode,
      });

      // Second attempt: Vertex AI Gemini fallback
      try {
        Logger.info(
          "Attempting Gemini fallback request",
          {
            mode,
            projectId,
            provider: "gemini",
          },
          userId,
          requestId
        );

        Metrics.increment("ai.provider.attempt", { provider: "gemini", mode });

        const result = streamText({
          model: vertex("gemini-2.0-flash-exp"),
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
          abortSignal,
          onError({ error }) {
            Logger.error(
              "Gemini streamText error",
              error instanceof Error ? error : undefined,
              {
                mode,
                projectId,
                provider: "gemini",
              },
              userId,
              requestId
            );

            Metrics.increment("ai.provider.stream_error", {
              provider: "gemini",
              mode,
              error: error instanceof Error ? error.name : "unknown",
            });

            // Call the custom onError callback if provided
            onError?.({
              error:
                error instanceof Error ? error : new Error(String(error)),
            });
          },
          onFinish: async (result) => {
            Metrics.increment("ai.provider.completed", {
              provider: "gemini",
              mode,
            });
            Metrics.increment("ai.fallback.success", {
              from: "perplexity",
              to: "gemini",
              mode,
            });

            Logger.info(
              "Gemini fallback completed successfully",
              {
                mode,
                projectId,
                provider: "gemini",
                responseLength: result.text.length,
              },
              userId,
              requestId
            );

            // Process and persist AI response with validation
            // Only process if not aborted to avoid partial data corruption
            if (!result.isAborted) {
              await AIResponseHandler.processAndPersist(result.text, {
                projectId,
                userId,
                requestId,
                mode,
              });
            } else {
              Logger.info(
                "Gemini stream was aborted, skipping response processing",
                { mode, projectId, provider: "gemini" },
                userId,
                requestId
              );
            }

            await onFinish?.(result);
          },
        });

        // Call onStart after successful creation
        onStart?.();
        Metrics.increment("ai.provider.started", { provider: "gemini", mode });

        return result;
      } catch (geminiError) {
        // Both providers failed
        const finalError = new Error(
          `Both AI providers failed. Perplexity: ${
            perplexityError instanceof Error
              ? perplexityError.message
              : "Unknown error"
          }. Gemini: ${
            geminiError instanceof Error ? geminiError.message : "Unknown error"
          }`
        );

        Metrics.increment("ai.provider.error", {
          provider: "gemini",
          mode,
          error: geminiError instanceof Error ? geminiError.name : "unknown",
        });
        Metrics.increment("ai.fallback.failed", {
          from: "perplexity",
          to: "gemini",
          mode,
        });
        Logger.error(
          "All AI providers failed",
          finalError,
          {
            mode,
            projectId,
            perplexityError:
              perplexityError instanceof Error
                ? perplexityError.message
                : "Unknown",
            geminiError:
              geminiError instanceof Error ? geminiError.message : "Unknown",
          },
          userId,
          requestId
        );

        onError?.({ error: finalError });
        throw finalError;
      }
    }
  }

  /**
   * Test both AI providers
   */
  static async testProviders(): Promise<{
    perplexity: boolean;
    gemini: boolean;
  }> {
    const results = {
      perplexity: false,
      gemini: false,
    };

    // Test Perplexity
    try {
      const perplexityResult = await streamText({
        model: perplexity("sonar-pro"),
        messages: [
          { role: "user", content: 'Respond with "OK" to test connection' },
        ],
      });

      // Convert to text and check response
      const response = await perplexityResult.text;
      results.perplexity = response.toLowerCase().includes("ok");
    } catch (error) {
      Logger.warn("Perplexity connection test failed", {
        error: error instanceof Error ? error.message : "Unknown",
      });
      results.perplexity = false;
    }

    // Test Gemini
    try {
      const geminiResult = await streamText({
        model: vertex("gemini-2.0-flash-exp"),
        messages: [
          { role: "user", content: 'Respond with "OK" to test connection' },
        ],
      });

      // Convert to text and check response
      const response = await geminiResult.text;
      results.gemini = response.toLowerCase().includes("ok");
    } catch (error) {
      Logger.warn("Gemini connection test failed", {
        error: error instanceof Error ? error.message : "Unknown",
      });
      results.gemini = false;
    }

    return results;
  }
}
