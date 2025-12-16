import { QuestionItem, ScaleType } from './types';

export const LIKERT_AGREEMENT_OPTIONS = [
  { value: 1, label: "Totalmente en desacuerdo" },
  { value: 2, label: "En desacuerdo" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "De acuerdo" },
  { value: 5, label: "Totalmente de acuerdo" },
];

export const FREQUENCY_OPTIONS = [
  { value: 1, label: "Nunca" },
  { value: 2, label: "Rara vez" },
  { value: 3, label: "A veces" },
  { value: 4, label: "Casi siempre" },
  { value: 5, label: "Siempre" },
];

export const BINARY_OPTIONS = [
  { value: 0, label: "En desacuerdo" },
  { value: 1, label: "De acuerdo" },
];

export const QUESTIONS: QuestionItem[] = [
  // --- ATENCIÓN Y MEMORIA (CORE) ---
  { id: 'att_1', text: "Me cuesta mantener la atención en tareas.", type: ScaleType.LIKERT_AGREEMENT },
  { id: 'att_2', text: "Me distraigo fácilmente.", type: ScaleType.LIKERT_AGREEMENT },
  
  // ADAPTIVE: Si dice que se distrae fácilmente (>= 4), preguntamos especificamente sobre actividades largas.
  // Si no se distrae, asumimos que actividades largas tampoco son problema grave, o saltamos para optimizar.
  // (En este diseño mantenemos att_4 visible para consistencia, pero demostramos lógica en frecuencias abajo).
  { id: 'att_4', text: "Se me dificulta mantener la atención en actividades largas o aburridas.", type: ScaleType.LIKERT_AGREEMENT },

  { id: 'att_3_rev', text: "Puedo concentrarme en lo que hago.", type: ScaleType.LIKERT_AGREEMENT, isReverse: true },
  
  { id: 'mem_1_rev', text: "Recuerdo fácilmente lo que acabo de leer.", type: ScaleType.LIKERT_AGREEMENT, isReverse: true },
  { id: 'mem_2', text: "Olvido cosas que acaban de decirme.", type: ScaleType.LIKERT_AGREEMENT },
  
  // ADAPTIVE: Solo preguntamos detalles de conversaciones si admitió olvidar cosas recientemente (mem_2 >= 3)
  // Esto optimiza el flujo reduciendo frustración si el usuario tiene buena memoria.
  { 
    id: 'mem_3_rev', 
    text: "Puedo recordar detalles de conversaciones recientes.", 
    type: ScaleType.LIKERT_AGREEMENT, 
    isReverse: true,
    condition: { dependsOnId: 'mem_2', operator: 'greaterThan', value: 2 } 
  },

  // --- FUNCIONES EJECUTIVAS ---
  { id: 'exec_1', text: "Se me dificulta tomar decisiones simples.", type: ScaleType.LIKERT_AGREEMENT },
  { id: 'exec_2_rev', text: "Suelo pensar bien las cosas antes de actuar.", type: ScaleType.LIKERT_AGREEMENT, isReverse: true },
  
  // ADAPTIVE: Pregunta sobre impulsividad binaria al final dependerá de esta respuesta.
  { id: 'imp_1', text: "Tiendo a actuar de forma impulsiva, sin pensar.", type: ScaleType.LIKERT_AGREEMENT },

  // --- EMOCIÓN ---
  { id: 'emo_1', text: "Me siento ansioso/a o nervioso/a.", type: ScaleType.LIKERT_AGREEMENT },
  { id: 'emo_2_rev', text: "Me siento tranquilo/a y relajado/a.", type: ScaleType.LIKERT_AGREEMENT, isReverse: true },
  { id: 'emo_3', text: "Tengo cambios de humor frecuentes.", type: ScaleType.LIKERT_AGREEMENT },

  { id: 'plan_1_rev', text: "Puedo planificar mis actividades del día.", type: ScaleType.LIKERT_AGREEMENT, isReverse: true },
  { id: 'plan_2_rev', text: "Puedo resolver problemas con facilidad.", type: ScaleType.LIKERT_AGREEMENT, isReverse: true },

  // --- ESCALA DE FRECUENCIA (Profundización) ---
  
  // ADAPTIVE: Solo mostramos la dificultad en clases/trabajo si antes reportó problemas de atención (att_1 >= 3)
  { 
    id: 'freq_1', 
    text: "Me cuesta mantener la concentración en clases y/o el trabajo.", 
    type: ScaleType.FREQUENCY,
    condition: { dependsOnId: 'att_1', operator: 'greaterThan', value: 2 }
  },

  { id: 'freq_2', text: "Olvido las cosas que acabo de aprender o escuchar.", type: ScaleType.FREQUENCY },
  { id: 'freq_3', text: "Me resulta difícil organizar tareas o cumplir con los plazos.", type: ScaleType.FREQUENCY },
  
  // ADAPTIVE: Si tiene dificultad organizando tareas (freq_3 >= 3), preguntamos sobre prioridades y plazos cortos.
  { 
    id: 'freq_6', 
    text: "Se me dificulta ordenar prioridades o cumplir con los plazos cortos.", 
    type: ScaleType.FREQUENCY,
    condition: { dependsOnId: 'freq_3', operator: 'greaterThan', value: 2 }
  },

  { id: 'freq_4', text: "Me cuesta mantener el foco en lo que estaba haciendo.", type: ScaleType.FREQUENCY },
  { id: 'freq_5', text: "Se me dificulta recordar varios pasos al mismo tiempo.", type: ScaleType.FREQUENCY },

  // --- SUEÑO Y HÁBITOS ---
  { id: 'sleep_1', text: "Me cuesta quedarme dormido/a.", type: ScaleType.FREQUENCY },
  
  // ADAPTIVE: Si le cuesta dormirse (sleep_1 >= 3), preguntamos si despierta en la noche.
  { 
    id: 'sleep_3', 
    text: "Despierto durante la noche.", 
    type: ScaleType.FREQUENCY,
    condition: { dependsOnId: 'sleep_1', operator: 'greaterThan', value: 2 }
  },
  
  { id: 'sleep_2', text: "Me cuesta salir de la cama.", type: ScaleType.FREQUENCY },
  { id: 'motiv_1', text: "Me cuesta encontrar motivación para enfrentar mi día.", type: ScaleType.FREQUENCY },
  { id: 'motiv_2', text: "Frecuento actividades que disfruto hacer.", type: ScaleType.FREQUENCY },
  
  // Contexto de consumo
  { id: 'use_obj', text: "Consumo con un objetivo claro (relajación, creatividad, dolor).", type: ScaleType.FREQUENCY },
  { id: 'use_leisure', text: "Consumo por ocio.", type: ScaleType.FREQUENCY },
  { id: 'habit_nap', text: "Duermo siestas.", type: ScaleType.FREQUENCY },
  { id: 'habit_routine', text: "Mantengo una rutina constante.", type: ScaleType.FREQUENCY },
  { id: 'use_social', text: "Consumo junto a otras personas.", type: ScaleType.FREQUENCY },

  // --- ÍTEMS BINARIOS (Confirmación de hipótesis) ---
  
  // ADAPTIVE: Mostramos 'hilo de conversación' solo si reportó problemas de memoria/atención antes (att_2 >= 3)
  // Hipótesis: ¿El consumo exacerba la distracción existente?
  { 
    id: 'bin_conv', 
    text: "Tras consumir, me cuesta seguir el hilo de una conversación.", 
    type: ScaleType.BINARY,
    condition: { dependsOnId: 'att_2', operator: 'greaterThan', value: 2 }
  },

  // ADAPTIVE: Mostramos impulsividad bajo efectos solo si reportó impulsividad basal (imp_1 >= 3)
  { 
    id: 'bin_imp', 
    text: "Siento que reacciono de forma impulsiva cuando estoy bajo los efectos de la marihuana.", 
    type: ScaleType.BINARY,
    condition: { dependsOnId: 'imp_1', operator: 'greaterThan', value: 2 }
  },
];
