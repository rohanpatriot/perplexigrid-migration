import { VertexAI } from '@google-cloud/vertexai';
import { AIRequest, AIResponse, GeminiResponse } from './types';
import { APIError } from '../api-response';

export class GeminiService {
  private static readonly PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT_ID;
  private static readonly LOCATION = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
  private static readonly MODEL_NAME = 'gemini-1.5-flash';

  private static vertexAI: VertexAI | null = null;

  /**
   * Initialize Vertex AI client
   */
  private static getVertexAI(): VertexAI {
    if (!this.PROJECT_ID) {
      throw new APIError('Google Cloud Project ID not configured', 500);
    }

    if (!this.vertexAI) {
      this.vertexAI = new VertexAI({
        project: this.PROJECT_ID,
        location: this.LOCATION,
      });
    }

    return this.vertexAI;
  }

  /**
   * Generate dashboard content using Vertex AI Gemini as fallback
   */
  static async generateDashboard(request: AIRequest): Promise<AIResponse> {
    try {
      const vertexAI = this.getVertexAI();
      const model = vertexAI.getGenerativeModel({
        model: this.MODEL_NAME,
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
        },
      });

      const prompt = this.buildPrompt(request);
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      const response = result.response;
      return this.parseResponse(response, request.mode);
    } catch (error) {
      console.error('Gemini API error:', error);
      
      if (error instanceof APIError) {
        throw error;
      }
      
      throw new APIError(
        `Gemini API request failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        500
      );
    }
  }

  /**
   * Build prompt for Gemini based on request context
   */
  private static buildPrompt(request: AIRequest): string {
    const { mode, query, context } = request;
    
    let prompt = `You are an AI assistant that generates dashboard widgets in JSON format. 
Mode: ${mode}
User Query: ${query}

Available Data Sources: ${JSON.stringify(context?.dataSources || [], null, 2)}`;

    if (context?.chatHistory && context.chatHistory.length > 0) {
      prompt += `\n\nChat History: ${JSON.stringify(context.chatHistory, null, 2)}`;
    }

    if (context?.currentWidgets && context.currentWidgets.length > 0) {
      prompt += `\n\nCurrent Widgets: ${JSON.stringify(context.currentWidgets, null, 2)}`;
    }

    if (context?.referencedWidget) {
      prompt += `\n\nReferenced Widget: ${JSON.stringify(context.referencedWidget, null, 2)}`;
    }

    prompt += `\n\nGenerate a JSON response with the following structure:
{
  "widgets": [...],
  "message": "...",
  "sources": [...]
}

Widget types supported: LineChart, BarChart, PieChart, KPI, Table, Text, etc.
Return ONLY valid JSON, no additional text.`;

    return prompt;
  }

  /**
   * Parse Gemini response and convert to standard format
   */
  private static parseResponse(response: any, mode: string): AIResponse {
    try {
      const content = response.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) {
        throw new Error('No content in Gemini response');
      }

      // Clean and parse JSON response
      const cleanContent = content.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleanContent);

      // Validate response structure
      if (!parsed.widgets || !Array.isArray(parsed.widgets)) {
        // Fallback: create a simple text widget with the response
        return {
          message: 'Generated fallback response',
          widgets: [
            {
              type: 'Text',
              data: {
                title: 'AI Response',
                content: content.substring(0, 500) + (content.length > 500 ? '...' : ''),
              },
            },
          ],
          sources: [],
          mode: mode as any,
        };
      }

      return {
        message: parsed.message || 'Dashboard generated with Gemini',
        widgets: parsed.widgets,
        sources: parsed.sources || [],
        mode: mode as any,
      };
    } catch (error) {
      console.error('Failed to parse Gemini response:', error);
      
      // Return a fallback response instead of throwing
      return {
        message: 'Unable to generate dashboard widgets',
        widgets: [
          {
            type: 'Text',
            data: {
              title: 'Error',
              content: 'Failed to generate dashboard content. Please try again with a different query.',
            },
          },
        ],
        sources: [],
        mode: mode as any,
      };
    }
  }

  /**
   * Test connection to Vertex AI
   */
  static async testConnection(): Promise<boolean> {
    try {
      const vertexAI = this.getVertexAI();
      const model = vertexAI.getGenerativeModel({ model: this.MODEL_NAME });
      
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: 'Hello, respond with "OK"' }] }],
      });

      const response = result.response;
      const content = response.candidates?.[0]?.content?.parts?.[0]?.text;
      
      return content?.toLowerCase().includes('ok') || false;
    } catch (error) {
      console.error('Gemini connection test failed:', error);
      return false;
    }
  }
}
