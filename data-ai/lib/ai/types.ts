// AI service types and interfaces
export type DashboardMode = "f1" | "l1" | "r1" | "r2";

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface DataSource {
  id: string;
  name: string;
  path: string;
  isLink: boolean;
  addedByAI: boolean;
  content?: string; // Processed content for AI context
}

export interface Widget {
  id: string;
  type: string;
  data: Record<string, any>;
  position: number;
}

export interface AIRequest {
  mode: DashboardMode;
  query: string;
  projectId: string;
  context?: {
    chatHistory?: Message[];
    currentWidgets?: Widget[];
    dataSources?: DataSource[];
    referencedWidget?: Widget;
  };
}

export interface AIResponse {
  message: string;
  widgets: Array<{
    type: string;
    data: Record<string, any>;
  }>;
  sources: string[];
  mode: DashboardMode;
}

export interface PerplexityAPIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
  }>;
}