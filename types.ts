export enum ScaleType {
  LIKERT_AGREEMENT = 'LIKERT_AGREEMENT', // 1-5 De acuerdo
  FREQUENCY = 'FREQUENCY', // 1-5 Frecuencia
  BINARY = 'BINARY' // 0-1 Binario
}

export interface LogicCondition {
  dependsOnId: string;
  operator: 'equals' | 'greaterThan' | 'lessThan' | 'notEquals';
  value: number;
}

export interface QuestionItem {
  id: string;
  text: string;
  type: ScaleType;
  isReverse?: boolean;
  condition?: LogicCondition; // Adaptive logic: only show if this condition is met
}

export interface CognitiveTaskResult {
  reactionTimeAvg: number;
  accuracy: number;
  omissionErrors: number; // Missed a target
  commissionErrors: number; // Clicked a non-target
  totalTrials: number;
}

export interface SessionData {
  participantId: string;
  timestamp: string;
  condition: 'pre' | 'post' | 'seguimiento';
  hoursOfSleep: number;
  stressLevel: number; // 1-10
  timeOfConsumption?: string; // Optional if not consuming right now
  responses: Record<string, number>; // questionId -> value
  taskResult?: CognitiveTaskResult;
}

export type Step = 'consent' | 'setup' | 'survey' | 'task-intro' | 'task' | 'summary';
