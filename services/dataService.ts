import { SessionData, QuestionItem } from '../types';
import { QUESTIONS } from '../constants';

// ---------------------------------------------------------------------------
// CONFIGURACIÓN OBLIGATORIA
// ---------------------------------------------------------------------------
// 1. Crea un Google Sheet > Extensiones > Apps Script.
// 2. Implementa como "Aplicación web" > Acceso: "Cualquier usuario".
// 3. Pega la URL generada aquí abajo:
const GOOGLE_SCRIPT_URL = ""; 
// Ejemplo: "https://script.google.com/macros/s/AKfycbx.../exec"
// ---------------------------------------------------------------------------

/**
 * Prepares data for Google Sheets.
 */
export const exportToGoogleSheetsFormat = (data: SessionData) => {
  // Flatten the object for a row-based format
  const flattened: Record<string, string | number> = {
    participantId: data.participantId,
    timestamp: data.timestamp,
    condition: data.condition,
    hoursOfSleep: data.hoursOfSleep,
    stressLevel: data.stressLevel,
    timeOfConsumption: data.timeOfConsumption || 'N/A',
    task_rt: data.taskResult ? data.taskResult.reactionTimeAvg.toFixed(2) : 'N/A',
    task_accuracy: data.taskResult ? (data.taskResult.accuracy * 100).toFixed(2) : 'N/A',
    task_omissions: data.taskResult ? data.taskResult.omissionErrors : 'N/A',
    task_commissions: data.taskResult ? data.taskResult.commissionErrors : 'N/A',
  };

  // Add all question responses
  QUESTIONS.forEach(q => {
    flattened[q.id] = data.responses[q.id] ?? '';
  });

  return flattened;
};

export const saveSessionData = async (data: SessionData): Promise<boolean> => {
  const payload = exportToGoogleSheetsFormat(data);
  
  // 1. If no URL is configured, fallback to simulation (console log)
  if (!GOOGLE_SCRIPT_URL) {
    console.warn("⚠️ GOOGLE_SCRIPT_URL is empty. Data will NOT be saved to cloud.");
    console.log("------------------------------------------------");
    console.log("SIMULATING UPLOAD (DEV MODE)");
    console.log("PAYLOAD:", JSON.stringify(payload, null, 2));
    console.log("------------------------------------------------");
    return new Promise((resolve) => setTimeout(() => resolve(true), 1500));
  }

  // 2. Real Upload
  try {
    // We use 'no-cors' mode often for GAS if not handling OPTIONS, 
    // but sending as text/plain ensures no preflight trigger in simple cases.
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors", // Important for Google Apps Script Web App simple endpoints
      headers: {
        "Content-Type": "text/plain", // Avoids CORS preflight OPTIONS request
      },
      body: JSON.stringify(payload),
    });

    console.log("Data sent to Google Sheets successfully");
    return true;

  } catch (error) {
    console.error("Error saving to Google Sheets:", error);
    alert("Hubo un error guardando los datos. Por favor avise al investigador.");
    return false;
  }
};

/**
 * Calculates a quick cognitive score based on reverse coding for the summary view.
 */
export const calculateRawScore = (responses: Record<string, number>) => {
  let totalScore = 0;
  let maxScore = 0;

  QUESTIONS.forEach(q => {
    if (q.type === 'BINARY') return; // Skip binary for sum score
    
    const val = responses[q.id];
    if (val) {
      if (q.isReverse) {
        totalScore += (6 - val); // 1 becomes 5, 5 becomes 1
      } else {
        totalScore += val;
      }
      maxScore += 5;
    }
  });

  return { totalScore, maxScore };
};
