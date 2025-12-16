import React, { useState, useCallback, useMemo } from 'react';
import { 
  Step, 
  SessionData, 
  QuestionItem, 
  CognitiveTaskResult, 
  ScaleType
} from './types';
import { 
  QUESTIONS, 
  LIKERT_AGREEMENT_OPTIONS, 
  FREQUENCY_OPTIONS, 
  BINARY_OPTIONS 
} from './constants';
import { CognitiveTask } from './components/CognitiveTask';
import { saveSessionData, calculateRawScore } from './services/dataService';
import { ArrowRight, ArrowLeft, CheckCircle, Brain, ClipboardList, Lock, Play } from 'lucide-react';

export default function App() {
  const [step, setStep] = useState<Step>('consent');
  const [isSaving, setIsSaving] = useState(false);
  
  // Session State
  const [participantId, setParticipantId] = useState('');
  // Defaulting condition to 'pre' internally since UI was removed, 
  // or this could be handled by URL params in a future update.
  const [condition, setCondition] = useState<'pre'|'post'|'seguimiento'>('pre');
  const [sleepHours, setSleepHours] = useState<number>(7);
  const [stressLevel, setStressLevel] = useState<number>(5);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [taskResult, setTaskResult] = useState<CognitiveTaskResult | undefined>(undefined);

  // Dynamic Survey State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]); // To track path for "Back" button

  // Generate ID helper
  const generateId = () => {
    const id = 'P-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    setParticipantId(id);
  };

  // --- ADAPTIVE LOGIC ENGINE ---

  const checkCondition = useCallback((question: QuestionItem): boolean => {
    if (!question.condition) return true;

    const { dependsOnId, operator, value } = question.condition;
    const prevAnswer = responses[dependsOnId];

    // If dependent question hasn't been answered yet (shouldn't happen in linear flow, but for safety), hide it
    if (prevAnswer === undefined) return false;

    switch (operator) {
      case 'equals': return prevAnswer === value;
      case 'notEquals': return prevAnswer !== value;
      case 'greaterThan': return prevAnswer >= value;
      case 'lessThan': return prevAnswer <= value;
      default: return true;
    }
  }, [responses]);

  const getNextValidIndex = (startIndex: number, direction: 'forward' | 'backward'): number => {
    let index = startIndex;
    while (index >= 0 && index < QUESTIONS.length) {
      if (checkCondition(QUESTIONS[index])) {
        return index;
      }
      index += (direction === 'forward' ? 1 : -1);
    }
    return index; // Should trigger end of survey if out of bounds
  };

  const handleAnswer = (questionId: string, value: number) => {
    // 1. Save response
    setResponses(prev => ({ ...prev, [questionId]: value }));

    // 2. Calculate next index adaptively
    const nextIndex = getNextValidIndex(currentQuestionIndex + 1, 'forward');

    // 3. Update history and move
    if (nextIndex < QUESTIONS.length) {
      // Add a small delay for UI smoothness
      setTimeout(() => {
        setHistory(prev => [...prev, currentQuestionIndex]);
        setCurrentQuestionIndex(nextIndex);
      }, 250);
    } else {
      // Survey Complete
      setStep('task-intro');
    }
  };

  const handleBack = () => {
    if (history.length === 0) return;
    const prevIndex = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setCurrentQuestionIndex(prevIndex);
  };

  const finishSession = async () => {
    setIsSaving(true);
    const data: SessionData = {
      participantId,
      timestamp: new Date().toISOString(),
      condition,
      hoursOfSleep: sleepHours,
      stressLevel,
      responses,
      taskResult
    };

    await saveSessionData(data);
    setIsSaving(false);
    setStep('summary');
  };

  // --- RENDER HELPERS ---

  const renderDynamicOptions = (question: QuestionItem) => {
    let options = LIKERT_AGREEMENT_OPTIONS;
    if (question.type === ScaleType.FREQUENCY) options = FREQUENCY_OPTIONS;
    if (question.type === ScaleType.BINARY) options = BINARY_OPTIONS;

    return (
      <div className="flex flex-col gap-3 w-full mt-6">
        {options.map((opt) => {
           const isSelected = responses[question.id] === opt.value;
           return (
            <button
              key={opt.value}
              onClick={() => handleAnswer(question.id, opt.value)}
              className={`
                relative p-4 rounded-xl text-left border-2 transition-all duration-200 group
                ${isSelected 
                  ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-md' 
                  : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-gray-50 text-gray-700'
                }
              `}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-lg">{opt.label}</span>
                {isSelected && <CheckCircle className="w-5 h-5 text-blue-600" />}
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  // --- VIEWS ---

  if (step === 'consent') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <Brain className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-800">Estudio NeuroCognitivo</h1>
          </div>
          
          <div className="prose text-gray-600 mb-8">
            <h3 className="font-semibold text-black">Consentimiento Informado</h3>
            <p>
              Usted está siendo invitado/a a participar en un estudio experimental sobre funciones ejecutivas y regulación emocional.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Sus datos serán <strong>completamente anónimos</strong>.</li>
              <li>La información se utilizará exclusivamente con fines de investigación académica.</li>
              <li>No recibirá diagnóstico clínico ni retroalimentación terapéutica.</li>
              <li>Puede retirar su participación en cualquier momento sin consecuencias.</li>
            </ul>
          </div>

          <button 
            onClick={() => setStep('setup')}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2"
          >
            Acepto Participar <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (step === 'setup') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-md">
          <h2 className="text-xl font-bold mb-6 text-gray-800">Configuración de Sesión</h2>
          
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID Participante</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  placeholder="Ingrese ID o genere uno"
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                />
                <button 
                  onClick={generateId}
                  className="bg-gray-100 px-3 py-2 rounded-md hover:bg-gray-200 text-sm"
                >
                  Generar
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Horas de sueño (anoche)</label>
              <input 
                type="number" 
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                min={0} max={24}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nivel de Estrés (1-10)</label>
              <input 
                type="range" 
                min="1" max="10" 
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>1 (Bajo)</span>
                <span>10 (Alto)</span>
              </div>
            </div>

            <button 
              disabled={!participantId}
              onClick={() => setStep('survey')}
              className="w-full bg-blue-600 disabled:bg-gray-300 text-white font-bold py-3 rounded-lg mt-4"
            >
              Continuar a Encuesta
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'survey') {
    const currentQuestion = QUESTIONS[currentQuestionIndex];
    // Calculate approximate progress based on index (not perfect due to skips, but good enough for UX)
    const progress = ((currentQuestionIndex) / QUESTIONS.length) * 100;

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <header className="bg-white shadow-sm sticky top-0 z-10 px-4 py-4">
          <div className="max-w-2xl mx-auto flex flex-col gap-2">
            <div className="flex justify-between items-center text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                <span>Pregunta {currentQuestionIndex + 1} de ~{QUESTIONS.length}</span>
              </div>
              <span>{Math.round(progress)}% completado</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-600 transition-all duration-500 ease-out" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-2xl w-full mx-auto p-6 flex flex-col justify-center animate-in fade-in duration-300">
          {currentQuestion ? (
            <div key={currentQuestion.id} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-4 tracking-wide uppercase">
                {currentQuestion.type === ScaleType.FREQUENCY ? 'Frecuencia' : 
                 currentQuestion.type === ScaleType.BINARY ? 'Selección' : 'Acuerdo'}
              </span>
              
              <h2 className="text-2xl font-bold text-gray-800 leading-tight mb-2">
                {currentQuestion.text}
              </h2>
              
              {currentQuestion.condition && (
                 <p className="text-xs text-orange-600 mt-2 bg-orange-50 inline-block px-2 py-1 rounded">
                   * Pregunta de seguimiento basada en su respuesta anterior.
                 </p>
              )}

              {renderDynamicOptions(currentQuestion)}

              <div className="mt-8 flex justify-start">
                <button 
                  onClick={handleBack}
                  disabled={history.length === 0}
                  className="text-gray-400 hover:text-gray-600 text-sm flex items-center gap-1 disabled:opacity-0 transition-opacity"
                >
                  <ArrowLeft className="w-4 h-4" /> Volver a anterior
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center">Cargando pregunta...</div>
          )}
        </main>
      </div>
    );
  }

  if (step === 'task-intro' || step === 'task') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex flex-col">
        {step === 'task-intro' ? (
           <div className="flex-1 flex items-center justify-center p-8">
             <div className="max-w-md text-center animate-in zoom-in duration-300">
               <div className="bg-blue-500/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                 <Brain className="w-12 h-12 text-blue-400" />
               </div>
               <h2 className="text-3xl font-bold mb-4">Evaluación Cognitiva</h2>
               <p className="text-gray-300 mb-8 text-lg leading-relaxed">
                 A continuación, realizaremos un ejercicio breve (aprox. 2 minutos) para medir su 
                 <strong className="text-white"> atención sostenida</strong> y 
                 <strong className="text-white"> control inhibitorio</strong>.
               </p>
               <div className="bg-gray-800 p-4 rounded-lg mb-8 text-left text-sm text-gray-400">
                 <p className="mb-2">📋 <strong>Instrucciones:</strong></p>
                 <ul className="list-disc pl-5 space-y-1">
                    <li>Responda rápido ante estímulos correctos.</li>
                    <li>Evite responder ante estímulos incorrectos.</li>
                 </ul>
               </div>
               <button 
                 onClick={() => setStep('task')}
                 className="group bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 px-8 rounded-full text-lg transition-all shadow-lg shadow-blue-900/50 flex items-center justify-center gap-3 w-full"
               >
                 <Play className="w-5 h-5 fill-current" />
                 Comenzar Ejercicio
               </button>
             </div>
           </div>
        ) : (
          <CognitiveTask onComplete={(res) => {
            setTaskResult(res);
            finishSession();
          }} />
        )}
      </div>
    );
  }

  if (step === 'summary') {
    const rawScore = calculateRawScore(responses);

    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="max-w-2xl w-full bg-white p-8 rounded-xl shadow-lg">
          {isSaving ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Guardando datos en la nube de forma segura...</p>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h2 className="text-3xl font-bold text-gray-800">¡Sesión Completada!</h2>
                <p className="text-gray-600 mt-2">Sus datos han sido registrados exitosamente.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-blue-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                    <Brain className="w-4 h-4" /> Desempeño Cognitivo
                  </h3>
                  <div className="space-y-2 text-sm text-blue-900">
                    <p className="flex justify-between">
                      <span>Precisión:</span>
                      <span className="font-bold">{((taskResult?.accuracy || 0) * 100).toFixed(0)}%</span>
                    </p>
                    <p className="flex justify-between">
                      <span>Tiempo Reacción Promedio:</span>
                      <span className="font-bold">{taskResult?.reactionTimeAvg.toFixed(0)} ms</span>
                    </p>
                    <p className="flex justify-between">
                      <span>Errores de Comisión:</span>
                      <span className="font-bold">{taskResult?.commissionErrors}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-purple-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-purple-800 mb-2 flex items-center gap-2">
                    <Lock className="w-4 h-4" /> Registro de Sesión
                  </h3>
                  <div className="space-y-2 text-sm text-purple-900">
                     <p className="flex justify-between">
                      <span>ID:</span>
                      <span className="font-mono">{participantId}</span>
                    </p>
                    <p className="flex justify-between">
                      <span>Condición:</span>
                      <span className="capitalize">{condition}</span>
                    </p>
                    <p className="flex justify-between">
                      <span>Puntaje Bruto (Invertido):</span>
                      <span className="font-bold">{rawScore.totalScore} / {rawScore.maxScore}</span>
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-400 text-center border-t pt-4">
                 Los datos brutos han sido formateados para Google Sheets (long-format). 
                 En una implementación real, esto se enviaría a un Google App Script endpoint.
              </p>

              <button 
                onClick={() => window.location.reload()}
                className="w-full mt-6 bg-gray-800 hover:bg-gray-900 text-white font-bold py-3 rounded-lg transition"
              >
                Iniciar Nueva Sesión
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return null;
}
