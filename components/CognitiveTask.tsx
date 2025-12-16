import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CognitiveTaskResult } from '../types';

interface Props {
  onComplete: (result: CognitiveTaskResult) => void;
}

const TOTAL_TRIALS = 20;
const NO_GO_PROBABILITY = 0.3; // 30% are "No Go" (Inhibition needed)

export const CognitiveTask: React.FC<Props> = ({ onComplete }) => {
  const [gameState, setGameState] = useState<'intro' | 'waiting' | 'stimulus' | 'finished'>('intro');
  const [stimulusType, setStimulusType] = useState<'GO' | 'NOGO'>('GO'); // GO = Green, NOGO = Red
  const [trialCount, setTrialCount] = useState(0);
  
  // Metrics
  const reactionTimes = useRef<number[]>([]);
  const commissions = useRef(0); // Clicked on NOGO
  const omissions = useRef(0); // Missed GO
  const correctGo = useRef(0);
  const correctNoGo = useRef(0);
  
  const trialStartTime = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);

  const endTask = useCallback(() => {
    const avgRT = reactionTimes.current.length > 0 
      ? reactionTimes.current.reduce((a, b) => a + b, 0) / reactionTimes.current.length 
      : 0;

    const totalAccuracy = (correctGo.current + correctNoGo.current) / TOTAL_TRIALS;

    onComplete({
      reactionTimeAvg: avgRT,
      accuracy: totalAccuracy,
      commissionErrors: commissions.current,
      omissionErrors: omissions.current,
      totalTrials: TOTAL_TRIALS
    });
    setGameState('finished');
  }, [onComplete]);

  const nextTrial = useCallback(() => {
    if (trialCount >= TOTAL_TRIALS) {
      endTask();
      return;
    }

    setGameState('waiting');
    
    // Random wait between 1s and 3s
    const waitTime = Math.floor(Math.random() * 2000) + 1000;

    timeoutRef.current = window.setTimeout(() => {
      const isNoGo = Math.random() < NO_GO_PROBABILITY;
      setStimulusType(isNoGo ? 'NOGO' : 'GO');
      setGameState('stimulus');
      trialStartTime.current = performance.now();
      
      // Auto-fail if too slow (2 seconds max)
      timeoutRef.current = window.setTimeout(() => {
        handleTimeout(isNoGo);
      }, 2000);

    }, waitTime);
    
    setTrialCount(prev => prev + 1);
  }, [trialCount, endTask]);

  const handleTimeout = (isNoGo: boolean) => {
    if (!isNoGo) {
      // Should have clicked
      omissions.current += 1;
    } else {
      // Correctly did nothing
      correctNoGo.current += 1;
    }
    nextTrial();
  };

  const handleClick = () => {
    if (gameState !== 'stimulus') return;

    // Clear the auto-fail timeout
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const rt = performance.now() - trialStartTime.current;

    if (stimulusType === 'GO') {
      reactionTimes.current.push(rt);
      correctGo.current += 1;
    } else {
      // Commission error (clicked on Red)
      commissions.current += 1;
    }

    // Brief feedback or immediate next
    nextTrial();
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  if (gameState === 'intro') {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center space-y-6">
        <h2 className="text-2xl font-bold text-gray-800">Tarea de Control Inhibitorio</h2>
        <p className="text-gray-600 max-w-md">
          Aparecerán círculos en la pantalla.
        </p>
        <ul className="text-left text-gray-700 space-y-2 bg-white p-6 rounded-lg shadow-sm border">
          <li className="flex items-center"><span className="w-4 h-4 rounded-full bg-green-500 mr-2"></span> <strong>VERDE:</strong> Toca la pantalla o haz clic lo más rápido posible.</li>
          <li className="flex items-center"><span className="w-4 h-4 rounded-full bg-red-500 mr-2"></span> <strong>ROJO:</strong> NO hagas nada. Espera.</li>
        </ul>
        <button 
          onClick={() => nextTrial()}
          className="bg-blue-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-blue-700 transition"
        >
          Comenzar Ejercicio
        </button>
      </div>
    );
  }

  if (gameState === 'finished') {
    return <div className="text-center text-xl mt-10">Calculando resultados...</div>;
  }

  return (
    <div 
      className="flex flex-col items-center justify-center h-[60vh] w-full select-none cursor-pointer"
      onMouseDown={handleClick}
      onTouchStart={handleClick}
    >
      <div className="mb-8 text-gray-400 font-mono text-sm">
        Ensayo {trialCount} / {TOTAL_TRIALS}
      </div>

      {gameState === 'waiting' && (
        <div className="text-gray-400 text-4xl">+</div> 
      )}

      {gameState === 'stimulus' && (
        <div 
          className={`w-48 h-48 rounded-full shadow-xl transform transition-transform duration-75 active:scale-95 ${
            stimulusType === 'GO' ? 'bg-green-500' : 'bg-red-500'
          }`}
        />
      )}
      
      {gameState === 'stimulus' && (
        <p className="mt-8 text-gray-500 text-sm">Toca ahora si es verde</p>
      )}
    </div>
  );
};
