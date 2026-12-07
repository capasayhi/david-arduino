export interface AuthorMember {
  role: string;
  shortRole: string;
  name: string;
  ci: string;
  email: string;
  orcid?: string;
  signatureSrc: string;
}

export interface AuthorMetadata {
  authors: string;
  firstAuthorLastName: string;
  firstAuthorInitial: string;
  hasMultipleAuthors: boolean;
  affiliation: string;
  department: string;
  course: string;
  professor: string;
  dateLabel: string;
  email: string;
  coauthorEmail: string;
  thirdAuthorEmail: string;
  orcid: string;
  area:
    | 'Mecánica'
    | 'Eléctrica'
    | 'Cibernética'
    | 'Civil'
    | 'Geofísica'
    | 'Geología'
    | 'Metalurgia'
    | 'Minas'
    | 'Petróleo'
    | 'Química'
    | 'Ciencias Aplicadas'
    | 'Educación y Tecnología';
  year: string;
  fundingStatement: string;
}

export interface UploadedBenchImage {
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export interface ExperimentalSlotsState {
  fig6BenchPhoto: UploadedBenchImage | null;
  fig7SerialPlotter: UploadedBenchImage | null;
}

export interface ManuscriptFigureMeta {
  number: number;
  id: string;
  src: string;
  caption: string;
  alt: string;
  widthPx: number;
  heightPx: number;
  sourceNote: string;
  slotKey?: keyof ExperimentalSlotsState;
}

export interface ReservedExperimentalSlot {
  number: number;
  slotKey: keyof ExperimentalSlotsState;
  title: string;
  caption: string;
  guidance: string;
  recommendedFormat: string;
}

export interface TableData {
  id: string;
  number: number;
  label: string; // e.g., "Tabla 1" or "Tabla A1"
  title: string;
  headers: string[];
  rows: string[][];
  note?: string;
}

export interface ReferenceItem {
  id: string;
  citationKeys: string[];
  apaHtml: string;
  apaPlain: string;
}

export interface PrivateReferenceNote {
  id: string;
  title: string;
  detail: string;
}

export const COVER_LOGOS = {
  ucv: {
    src: '/assets/manuscript/logo_ucv.png',
    alt: 'Escudo de la Universidad Central de Venezuela',
    widthPx: 275,
    heightPx: 274,
  },
  fiUcv: {
    src: '/assets/manuscript/logo_fi_ucv.png',
    alt: 'Logotipo de la Facultad de Ingeniería UCV',
    widthPx: 261,
    heightPx: 248,
  },
};

export const PROJECT_AUTHORS: AuthorMember[] = [
  {
    role: '1 (Correspondencia)',
    shortRole: 'Autor de correspondencia',
    name: 'Eduardo Moncada',
    ci: '18.751.366',
    email: 'emarcel90@gmail.com',
    orcid: '0009-0007-0434-1768',
    signatureSrc: '/assets/manuscript/firma_moncada.png',
  },
  {
    role: '2 (Coautor)',
    shortRole: 'Coautor',
    name: 'Alessandro Malaver',
    ci: '20.673.678',
    email: 'alessandro.malaver@gmail.com',
    signatureSrc: '/assets/manuscript/firma_malaver.png',
  },
  {
    role: '3 (Coautor)',
    shortRole: 'Coautor',
    name: 'J. David Almeida',
    ci: '23.639.424',
    email: 'almeida.9412@gmail.com',
    signatureSrc: '/assets/manuscript/firma_almeida.png',
  },
];

export const PUBLIC_METADATA: AuthorMetadata = {
  authors: 'Eduardo Moncada, Alessandro Malaver, J. David Almeida',
  firstAuthorLastName: 'Moncada',
  firstAuthorInitial: 'E',
  hasMultipleAuthors: true,
  affiliation:
    'Departamento de Automática, Escuela de Ingeniería Mecánica, Facultad de Ingeniería, Universidad Central de Venezuela, Ciudad Universitaria, Caracas, Venezuela.',
  department: 'Departamento de Automática',
  course: 'Laboratorio de Controles Automáticos',
  professor: 'Gabriel Nohra',
  dateLabel: 'Caracas, diciembre de 2026',
  email: '',
  coauthorEmail: '',
  thirdAuthorEmail: '',
  orcid: '',
  area: 'Mecánica',
  year: '2026',
  fundingStatement: 'Esta investigación no recibió ningún tipo de fuente de financiamiento.',
};

export const DEFAULT_METADATA: AuthorMetadata = {
  authors: 'Eduardo Moncada*, Alessandro Malaver, J. David Almeida',
  firstAuthorLastName: 'Moncada',
  firstAuthorInitial: 'E',
  hasMultipleAuthors: true,
  affiliation:
    'Departamento de Automática, Escuela de Ingeniería Mecánica, Facultad de Ingeniería, Universidad Central de Venezuela, Ciudad Universitaria, Caracas, Venezuela.',
  department: 'Departamento de Automática',
  course: 'Laboratorio de Controles Automáticos',
  professor: 'Gabriel Nohra',
  dateLabel: 'Caracas, diciembre de 2026',
  email: 'emarcel90@gmail.com',
  coauthorEmail: 'alessandro.malaver@gmail.com',
  thirdAuthorEmail: 'almeida.9412@gmail.com',
  orcid: '0009-0007-0434-1768',
  area: 'Mecánica',
  year: '2026',
  fundingStatement: 'Esta investigación no recibió ningún tipo de fuente de financiamiento.',
};

export const MANUSCRIPT_TITLES = {
  es: 'Diseño e implementación de un sistema de control digital con ganancia programada para levitación magnética bidimensional',
  en: 'Design and implementation of a gain-scheduled digital control system for two-dimensional magnetic levitation',
};

export const MANUSCRIPT_ABSTRACT = {
  // Exactamente 1 párrafo, <= 9 líneas en Times New Roman 12 pt, SIN acrónimos, siglas, fórmulas ni citas
  resumen:
    'Los sistemas de levitación magnética presentan inestabilidad intrínseca en lazo abierto y fuerte no linealidad electromagnética, limitando la cuenca de atracción de los reguladores analógicos de ganancia fija. Este trabajo diseña, modela e implementa una arquitectura dual conmutable para estabilización magnética bidimensional que conserva el circuito analógico original e integra un controlador proporcional-integral-derivativo discreto con programación de ganancias en tres regiones operativas y conmutación ultrasónica silenciosa. Evaluado mediante simulación numérica de cuarto orden y protocolo de verificación en banco, el controlador propuesto reduce el sobrepaso en ochenta coma cinco por ciento y el tiempo de establecimiento en sesenta y cinco coma siete por ciento frente a un regulador de ganancia fija, añadiendo rotación axial controlada.',
  palabrasClave: [
    'levitación magnética',
    'control digital discreto',
    'ganancia programada',
    'modulación por ancho de pulso',
    'rechazo de perturbaciones',
  ],
  abstract:
    'Magnetic levitation systems exhibit intrinsic open-loop instability and pronounced electromagnetic nonlinearity, limiting the attraction basin of fixed-gain analog regulators. This work designs, models, and implements a switchable dual-mode architecture for two-dimensional magnetic stabilization that preserves the original analog circuit while integrating a discrete proportional-integral-derivative controller with three-region gain scheduling and silent ultrasonic switching. Evaluated through fourth-order numerical simulation and a structured bench verification protocol, the proposed controller reduces overshoot by eighty point five percent and settling time by sixty-five point seven percent compared with a fixed-gain regulator, while enabling programmable axial rotation.',
  keywords: [
    'magnetic levitation',
    'discrete digital control',
    'gain scheduling',
    'pulse-width modulation',
    'disturbance rejection',
  ],
};

export const MANUSCRIPT_FIGURES: ManuscriptFigureMeta[] = [
  {
    number: 1,
    id: 'fig1',
    src: '/assets/manuscript/figura1_hcnt_placa.png',
    caption:
      'Figura 1. Fotografía de la placa electrónica HCNT-SIM-E-B-V1.1 con identificación de subsistemas de sensado, control analógico y etapa de potencia.',
    alt: 'Fotografía real anotada de la tarjeta electrónica HCNT-SIM-E-B-V1.1 con subsistemas numerados',
    widthPx: 1794,
    heightPx: 1358,
    sourceNote: 'Fotografía real del prototipo (reproducida del documento original).',
  },
  {
    number: 2,
    id: 'fig2',
    src: '/assets/manuscript/figura2_arquitectura_control.png',
    caption:
      'Figura 2. Arquitectura dual conmutable de control analógico y digital con programación de ganancias y telemetría serial.',
    alt: 'Diagrama de bloques de la arquitectura dual conmutable Modo 1 Analógico y Modo 2 Digital con selector 4PDT',
    widthPx: 1887,
    heightPx: 963,
    sourceNote: 'Diagrama de arquitectura del documento original.',
  },
  {
    number: 3,
    id: 'fig3',
    src: '/assets/manuscript/figura3_esquematico_4pdt.png',
    caption:
      'Figura 3. Diagrama esquemático de acondicionamiento RC, interconexión de potencia L298N y conmutación segura por selector 4PDT.',
    alt: 'Diagrama eléctrico de filtros RC, microcontrolador ATmega328P, driver L298N, fuente 12 V y selector 4PDT',
    widthPx: 1888,
    heightPx: 1109,
    sourceNote: 'Esquemático eléctrico del documento original.',
  },
  {
    number: 4,
    id: 'fig4',
    src: '/assets/manuscript/figura4_polos_estabilidad.png',
    caption:
      'Figura 4. (a) Migración de polos en el plano complejo s según régimen de operación; (b) Señales de excitación senoidal en cuadratura para rotación axial controlada (ω = 2,5 rad/s).',
    alt: 'Mapa de polos en plano complejo s y señales senoidales en cuadratura de amplitud 15 cuentas',
    widthPx: 1887,
    heightPx: 919,
    sourceNote: 'Gráfica de análisis de polos y cuadratura del documento original.',
  },
  {
    number: 5,
    id: 'fig5',
    src: '/assets/manuscript/figura5_simulacion_gs_vs_pd.png',
    caption:
      'Figura 5. Respuesta simulada ante desplazamiento inicial lateral (x₀ = 6,0 mm en t = 0,15 s): (a) desplazamiento radial x(t); (b) corriente de control iₓ(t).',
    alt: 'Comparación temporal de desplazamiento radial x(t) y corriente de bobina ix(t) entre PD fijo y PID con ganancia programada',
    widthPx: 1865,
    heightPx: 1303,
    sourceNote: 'Gráfica de simulación RK4 del documento original.',
  },
  {
    number: 6,
    id: 'fig6',
    src: '/assets/manuscript/figura6_cad_3d.png',
    caption:
      'Figura 6. Modelo CAD tridimensional de la plataforma dual conmutable en Autodesk Fusion 360, detallando la base magnética HCNT, el selector 4PDT, el driver L298N, la etapa microcontroladora y la baquelita de filtros RC.',
    alt: 'Modelo CAD 3D en Autodesk Fusion 360 de la plataforma dual conmutable con base HCNT, selector 4PDT, driver L298N, ESP32 DevKit V1 y baquelita de filtros RC',
    widthPx: 1244,
    heightPx: 883,
    sourceNote: 'Modelo CAD tridimensional integrado desde el informe final 2026.',
    slotKey: 'fig6BenchPhoto',
  },
  {
    number: 7,
    id: 'fig7',
    src: '/assets/manuscript/figura7_prototipo_banco.png',
    caption:
      'Figura 7. Prototipo físico integrado en banco de pruebas: (a) ensamblaje de la esfera lunar, placa base HCNT, driver L298N y etapa digital en protoboard; (b) ensayo de posicionamiento y calibración sobre las bobinas.',
    alt: 'Fotografías del prototipo físico en banco de pruebas mostrando la esfera lunar, base HCNT, driver L298N, ESP32 DevKit V1 y ensayo de posicionamiento',
    widthPx: 1380,
    heightPx: 836,
    sourceNote: 'Evidencia fotográfica real en banco de pruebas integrada desde el informe final 2026.',
    slotKey: 'fig7SerialPlotter',
  },
];

export const RESERVED_EXPERIMENTAL_SLOTS: ReservedExperimentalSlot[] = [
  {
    number: 6,
    slotKey: 'fig6BenchPhoto',
    title: 'Figura 6 — Modelo CAD tridimensional de la plataforma',
    caption:
      'Figura 6. Modelo CAD tridimensional de la plataforma dual conmutable en Autodesk Fusion 360, detallando la base magnética HCNT, el selector 4PDT, el driver L298N, la etapa microcontroladora y la baquelita de filtros RC.',
    guidance:
      'Se incluye el modelo CAD oficial en alta resolución. En Modo Autor puedes sustituirlo opcionalmente por una versión actualizada (PNG o JPG).',
    recommendedFormat: 'PNG / JPG horizontal (relación 4:3 o 16:9, ≥ 1.200 px de ancho)',
  },
  {
    number: 7,
    slotKey: 'fig7SerialPlotter',
    title: 'Figura 7 — Prototipo físico integrado en banco de pruebas',
    caption:
      'Figura 7. Prototipo físico integrado en banco de pruebas: (a) ensamblaje de la esfera lunar, placa base HCNT, driver L298N y etapa digital en protoboard; (b) ensayo de posicionamiento y calibración sobre las bobinas.',
    guidance:
      'Se incluye la fotografía oficial del prototipo físico en banco de pruebas. En Modo Autor puedes sustituirla opcionalmente por una captura actualizada.',
    recommendedFormat: 'PNG / JPG horizontal con anotaciones legibles (≥ 1.200 px de ancho)',
  },
];

export const TABLE_1_SPECS: TableData = {
  id: 'tabla-1',
  number: 1,
  label: 'Tabla 1',
  title: 'Especificaciones técnicas de los subsistemas de la plataforma experimental.',
  headers: ['Subsistema', 'Componente / Modelo', 'Parámetros eléctricos y físicos (SI)'],
  rows: [
    ['Planta física', 'Esfera levitante con imán interno', 'Diámetro = 203 mm; m = 0,250 kg; z₀ ≈ 18,5 mm'],
    ['Sensores de posición', 'Sensores Hall lineales 49E (×2)', 'VCC = 5,0 V; reposo = 2,50 V; 14 mV/mT (1,4 mV/G)'],
    ['Filtro pasabajos', 'Red pasiva RC (×2 canales)', 'R = 1,0 kΩ (±1 %); C = 100 nF; f_c = 1.591,5 Hz'],
    ['Controlador digital', 'ATmega328P (Arduino Uno/Nano)', 'f_clk = 16 MHz; ADC = 10 bits (500 kHz); f_s = 2,0 kHz'],
    ['Etapa de potencia', 'Doble puente H L298N', 'Bus = 12,0 V CC; I_máx = 2,0 A/canal; f_PWM = 31,37 kHz'],
    ['Conmutación dual', 'Interruptor selector 4PDT', '4 polos / 2 posiciones; 12 pines; conmutación en frío'],
    ['Fuente principal', 'Fuente regulada conmutada CC', '12,0 V CC / 2,0 A; desacoplo 470 µF (25 V) y 100 µF (16 V)'],
  ],
  note: 'Nota: Los parámetros se expresan prioritariamente en unidades del Sistema Internacional (SI); la sensibilidad en mV/G se indica entre paréntesis como referencia directa de la hoja de datos del fabricante.',
};

export const TABLE_2_SIM_METRICS: TableData = {
  id: 'tabla-2',
  number: 2,
  label: 'Tabla 2',
  title: 'Comparación cuantitativa de desempeño simulado ante desplazamiento inicial lateral (x₀ = 6,0 mm).',
  headers: [
    'Métrica de desempeño',
    'Control PD fijo (referencia)',
    'PID + GS (propuesto)',
    'Variación relativa',
  ],
  rows: [
    ['Sobrepaso máximo M_p (%)', '30,7', '6,0', '−80,5 %'],
    ['Tiempo de establecimiento t_s (s) [±2 %]', '0,99', '0,34', '−65,7 %'],
    ['Integral del error absoluto IAE (mm·s)', '1,14', '0,55', '−51,8 %'],
    ['Corriente pico de bobina I_pico (A)', '0,13', '0,29', '+123,1 %'],
    ['Corriente eficaz en 1,35 s I_rms (A)', '0,029', '0,035', '+20,7 %'],
    ['Rotación axial controlada', 'No disponible', 'Programable (ω = 2,5 rad/s)', 'Funcionalidad nueva'],
  ],
  note: 'Nota: Métricas calculadas a partir de la integración numérica RK4 (T_s = 0,50 ms) sobre la dinámica linealizada de la Ec. (2) para t ∈ [0,15; 1,50] s con saturación de actuador ±1,50 A.',
};

export const TABLE_3_PROTOCOL: TableData = {
  id: 'tabla-3',
  number: 3,
  label: 'Tabla 3',
  title: 'Protocolo escalonado de verificación e integración en banco experimental.',
  headers: ['Etapa', 'Objetivo técnico', 'Criterio de aceptación'],
  rows: [
    ['1. Referencia analógica', 'Operar la base en Modo 1 sin intervención digital', 'Levitación estable en z₀ ≈ 18,5 mm y consumo < 0,8 A'],
    ['2. Lectura Hall filtrada', 'Verificar señales A0/A1 sin esfera mediante puerto serial', 'Lectura estable en 512 ± 6 cuentas (≈ 2,50 V CC)'],
    ['3. Polaridad de bobinas', 'Comprobar sentido de fuerza por eje en L298N', 'Desplazamiento +x genera fuerza restauradora en −x'],
    ['4. Sintonización inicial', 'Validar estabilidad radial con K_i = 0 y K_p, K_d base', 'Captura repetible sin oscilación sostenida ni zumbido'],
    ['5. Ganancia programada', 'Activar transición captura/estacionaria e integral', 'Convergencia a error nulo sin saturación térmica'],
    ['6. Telemetría y rotación', 'Registrar datos vía Serial Plotter y activar comando g15', 'Rotación axial suave y trazabilidad de la respuesta'],
  ],
};

export const TABLE_A1_BOM: TableData = {
  id: 'tabla-a1',
  number: 4,
  label: 'Tabla A1',
  title: 'Lista de materiales (BOM) del prototipo de control digital conmutable.',
  headers: ['Ítem', 'Componente', 'Especificación técnica (SI)', 'Cant.'],
  rows: [
    ['1', 'Base levitadora comercial', 'Placa HCNT-SIM-E-B-V1.1 con 4 bobinas y 2 Hall 49E', '1'],
    ['2', 'Microcontrolador', 'Arduino Uno o Nano (ATmega328P, 16 MHz, 5 V)', '1'],
    ['3', 'Driver de potencia', 'Módulo doble puente H L298N con disipador térmico', '1'],
    ['4', 'Interruptor conmutador', 'Selector mecánico 4PDT (4 polos / 2 posiciones, 12 pines)', '1'],
    ['5', 'Fuente de alimentación', 'Fuente regulada conmutada 12,0 V CC / 2,0 A', '1'],
    ['6', 'Resistencias de filtro', 'Película metálica 1,0 kΩ, 0,25 W, tolerancia ±1 %', '2'],
    ['7', 'Capacitores cerámicos', '100 nF (código 104), dieléctrico X7R o NP0', '2'],
    ['8', 'Capacitores electrolíticos', '470 µF / 25 V (bus 12 V) y 100 µF / 16 V (bus 5 V)', '2'],
    ['9', 'Cableado de potencia y señal', 'Conductor 20 AWG (potencia) y par trenzado 24 AWG (Hall)', '1 lote'],
    ['10', 'Base de montaje', 'Carcasa de madera MDF o acrílico con ventilación pasiva', '1'],
  ],
};

export const TABLE_A2_PINOUT: TableData = {
  id: 'tabla-a2',
  number: 5,
  label: 'Tabla A2',
  title: 'Mapa de interconexión eléctrica entre el ATmega328P, el L298N y el selector 4PDT.',
  headers: ['Origen', 'Pin / Terminal', 'Destino', 'Función en el sistema'],
  rows: [
    ['HCNT Hall X', 'Señal X → RC (1 kΩ / 100 nF)', 'ATmega328P A0', 'Lectura analógica filtrada eje X (0–5 V)'],
    ['HCNT Hall Y', 'Señal Y → RC (1 kΩ / 100 nF)', 'ATmega328P A1', 'Lectura analógica filtrada eje Y (0–5 V)'],
    ['ATmega328P', 'D9 / D10 (Timer 1)', 'L298N IN1 / IN2', 'Control bidireccional PWM eje X (31,37 kHz)'],
    ['ATmega328P', 'D3 / D11 (Timer 2)', 'L298N IN3 / IN4', 'Control bidireccional PWM eje Y (31,37 kHz)'],
    ['L298N', 'ENA / ENB (puentes)', 'Cerrados (ON)', 'Habilitación continua de ambos puentes H'],
    ['L298N', 'OUT1–OUT4', 'Selector 4PDT (Pos. 2)', 'Salidas digitales conmutables hacia bobinas X, Y'],
    ['Fuente 12 V', '+12 V / GND estrella', 'HCNT + L298N (+12 V)', 'Bus común de potencia con desacoplo de 470 µF'],
    ['L298N (+5 V)', 'Salida regulada +5 V', 'ATmega328P pin 5V*', 'Alimentación autónoma 5 V (NUNCA conectar a VIN)'],
  ],
  note: '*Advertencia de seguridad eléctrica: La salida regulada +5 V del L298N debe conectarse exclusivamente al pin 5V del Arduino (nunca a VIN, que exige ≥ 7 V CC) y debe desconectarse físicamente cuando la placa se programe o alimente simultáneamente por puerto USB.',
};

export const MANUSCRIPT_PROSE = {
  introduccion: [
    'La levitación magnética activa constituye un problema clásico de la ingeniería de control debido a su naturaleza intrínsecamente inestable en lazo abierto y al acoplamiento fuertemente no lineal entre la densidad de flujo magnético, el entrehierro y la corriente de excitación en las bobinas (Schweitzer y Maslen, 2009). A diferencia de los sistemas mecánicos convencionales con puntos de equilibrio estático pasivos, la suspensión de un cuerpo ferromagnético o de un imán permanente en el espacio libre requiere la realimentación continua de su posición espacial y la modulación rápida de fuerzas electromagnéticas correctivas (Kuo y Golnaraghi, 2003).',
    'El fundamento físico de esta inestabilidad se remonta al teorema de Earnshaw (1842), el cual demuestra que es imposible mantener en equilibrio estable una carga o un dipolo magnético mediante la acción exclusiva de campos estáticos en el espacio tridimensional. En consecuencia, los dispositivos comerciales de levitación de mesa emplean un imán anular permanente para compensar pasivamente el peso gravitacional en el eje vertical, complementado por un conjunto de electroimanes horizontales gobernados por circuitos analógicos con sensores de efecto Hall que estabilizan el plano radial (Ogata, 2010).',
    'Aunque los reguladores analógicos de ganancia fija presentes en plataformas comerciales logran una suspensión funcional bajo condiciones nominales, exhiben limitaciones relevantes en aplicaciones académicas y de investigación: carecen de registro telemétrico, presentan una cuenca de atracción estrecha frente a desplazamientos iniciales elevados y no permiten modificar parámetros de sintonización sin alterar físicamente componentes discretos. Por el contrario, los controladores digitales basados en algoritmos proporcional-integral-derivativo (PID) con programación de ganancias (gain scheduling, GS) permiten adaptar dinámicamente la rigidez y el amortiguamiento del lazo cerrado en función de la magnitud del error, mejorando simultáneamente la captura inicial y la suavidad en estado estacionario (Åström y Hägglund, 2006; Franklin et al., 2019).',
    'En este contexto, el presente trabajo tiene como objetivo diseñar, modelar e implementar un sistema de control digital discreto con ganancia programada sobre una plataforma de levitación magnética bidimensional comercial (placa HCNT-SIM-E-B-V1.1), conservando intacto el regulador analógico original mediante una arquitectura dual conmutable. Las contribuciones específicas del estudio incluyen: (a) la formulación de un esquema de hardware no invasivo con selección manual de modo analógico o digital y su modelado asistido por computadora (CAD); (b) la síntesis de un controlador PID discreto de tres regiones operativas con conmutación por modulación por ancho de pulso (PWM) ultrasónica a 31,37 kHz y bucle determinista a 2,0 kHz; (c) la evaluación cuantitativa del rechazo de perturbaciones frente a un regulador proporcional-derivativo (PD) de ganancia fija; y (d) la incorporación de excitación en cuadratura para rotación axial controlada junto con un protocolo estructurado de validación en banco experimental.',
  ],

  metodologia_2_1: [
    'La planta experimental consiste en una lámpara comercial de levitación magnética compuesta por una esfera de 203 mm de diámetro (8 pulgadas) con masa m = 0,250 kg que aloja un imán permanente de neodimio en su base inferior, y un pedestal con un imán anular de ferrita encargado de proveer la fuerza de sustentación vertical hasta un entrehierro nominal z₀ ≈ 18,5 mm. En el centro geométrico de la base se disponen cuatro electroimanes en configuración ortogonal en cruz (dos bobinas en serie por eje: XL–XR para el eje x y YL–YR para el eje y), encargados de ejercer fuerzas radiales bidireccionales.',
    'La inspección técnica de la placa de circuito impreso original (HCNT-SIM-E-B-V1.1), ilustrada en la Figura 1, permitió identificar sus subsistemas principales: (1) dos potenciómetros multivuelta de calibración del punto cero en los ejes x e y; (2) dos sensores lineales de efecto Hall 49E montados en el núcleo central; (3) un amplificador operacional cuádruple de 14 pines para acondicionamiento y compensación analógica; (4) dos puentes H discretos construidos con pares complementarios de transistores B772/D882; (5) los conectores de salida de las bobinas X e Y (cables amarillo y azul); (6) el microcontrolador propietario original (HCNT-16); y (7) la bobina plana de transferencia inductiva destinada a la alimentación inalámbrica de los diodos emisores de luz (LED) internos de la esfera.',
  ],

  metodologia_2_2_intro: [
    'Dado que el imán anular de ferrita proporciona equilibrio pasivo en el eje vertical alrededor de z₀, la dinámica crítica de estabilización ocurre en el plano horizontal (x, y). Debido a la simetría geométrica de las cuatro bobinas en cruz, el análisis dinámico puede desacoplarse en dos subsistemas idénticos e independientes a lo largo de los ejes x e y.',
  ],

  teorema_earnshaw:
    'Ningún conjunto estacionario de cuerpos magnéticos con susceptibilidad positiva puede mantenerse en equilibrio estático estable en las tres dimensiones espaciales bajo la acción exclusiva de campos magnetostáticos (Earnshaw, 1842).',

  metodologia_2_2_post_eq1: [
    'Aplicando la segunda ley de Newton sobre la coordenada radial x(t), la ecuación de movimiento de la esfera en torno al punto de equilibrio geométrico (x = 0, y = 0) viene dada por la ecuación (1), donde m es la masa de la esfera, c representa el coeficiente de amortiguamiento viscoso equivalente del aire, F_m(x, i_x) denota la fuerza electromagnética resultante de la interacción entre el imán permanente y el par de bobinas del eje x excitado por la corriente i_x(t), y F_d(t) agrupa las perturbaciones mecánicas externas.',
    'Linealizando F_m(x, i_x) mediante expansión en serie de Taylor de primer orden alrededor del punto de operación nominal (x = 0, i_x = 0), se obtiene la relación linealizada de la ecuación (2), donde k_x = ∂F_m/∂x > 0 cuantifica la rigidez radial desestabilizadora de Earnshaw y k_i = ∂F_m/∂i_x > 0 representa la constante electromagnética fuerza-corriente del par de bobinas.',
    'Aplicando la transformada de Laplace con condiciones iniciales nulas y en ausencia de perturbación externa (F_d(s) = 0), se obtiene la función de transferencia de la planta en lazo abierto expresada en la ecuación (3). El signo negativo del término independiente (−k_x/m) garantiza la existencia de un polo real estrictamente positivo en el semiplano derecho del plano complejo s, confirmando formalmente la inestabilidad intrínseca de la planta sin realimentación activa (Ogata, 2010).',
  ],

  metodologia_2_3_pre: [
    'Para habilitar la experimentación digital sin destruir la funcionalidad nativa de la lámpara comercial, se diseñó una arquitectura dual conmutable controlada por un interruptor mecánico 4PDT (cuatro polos, dos posiciones, 12 terminales), tal como se esquematiza en la Figura 2. Los terminales comunes del conmutador se conectan directamente a los pares de bobinas X e Y; la Posición 1 dirige las bobinas a los puentes H analógicos de la placa HCNT (Modo 1: referencia analógica), mientras que la Posición 2 las conecta a las salidas de potencia de un módulo doble puente H L298N comandado por un microcontrolador ATmega328P (Modo 2: control digital). Como norma de seguridad eléctrica, la conmutación se realiza exclusivamente con la fuente de 12,0 V CC desenergizada para evitar arcos inductivos y picos de tensión inversa.',
    'Las señales analógicas de posición radial se toman en paralelo desde las salidas de los dos sensores Hall 49E alimentados a 5,0 V CC por la placa original, compartiendo una referencia de tierra (GND) en topología estrella entre la fuente, la placa HCNT, el driver L298N y el microcontrolador. De acuerdo con la hoja de datos del fabricante (Honeywell Sensing and Internet of Things, 2021), el sensor Hall 49E ofrece una tensión de reposo de 2,50 V CC en campo magnético nulo, un rango lineal de salida entre 0,80 V y 4,20 V y una sensibilidad típica de 14 mV/mT (equivalente a 1,4 mV/G).',
    'Con el fin de atenuar el ruido electromagnético de alta frecuencia generado por la bobina inalámbrica de iluminación LED y las conmutaciones de potencia antes de la conversión analógica-digital (ADC), se interpuso un filtro pasabajos pasivo RC de primer orden en cada canal (R = 1,0 kΩ ± 1 %, C = 100 nF), cuya frecuencia de corte f_c = 1.591,5 Hz se calcula mediante la ecuación (4).',
  ],

  metodologia_2_3_post: [
    'Este valor de corte elimina eficazmente el ruido de conmutación por encima de 10 kHz mientras preserva íntegra la fase de la dinámica mecánica de la esfera, cuyo ancho de banda útil es inferior a 15 Hz. La etapa de cómputo digital emplea un microcontrolador ATmega328P a 16 MHz con conversor ADC de 10 bits (0 a 1.023 cuentas, resolución de 4,88 mV por cuenta) (Microchip Technology, 2020), acoplado a un puente H dual L298N alimentado desde el bus principal de 12,0 V CC / 2,0 A con desacoplo capacitivo de 470 µF / 25 V (STMicroelectronics, 2000). La salida regulada de +5 V del módulo L298N alimenta al microcontrolador en operación autónoma exclusivamente a través del pin 5V (nunca mediante VIN, que requiere al menos 7 V CC) y debe desconectarse al conectar el puerto USB de telemetría. El diagrama esquemático completo se presenta en la Figura 3 y las especificaciones técnicas consolidadas se resumen en la Tabla 1.',
  ],

  metodologia_2_4_pre: [
    'La ejecución en tiempo real exige una frecuencia PWM superior al límite superior del espectro audible humano (20 kHz) para suprimir el zumbido acústico en los devanados y reducir el rizado de corriente en las bobinas. Por defecto, los temporizadores del ATmega328P operan entre 490 Hz y 976 Hz; en consecuencia, se reconfiguraron los registros de preescalador de los temporizadores Timer 1 (pines D9 y D10, eje X) y Timer 2 (pines D3 y D11, eje Y) al valor binario 0x01 (sin división), fijando una frecuencia portadora ultrasónica de 31,37 kHz en resolución de 8 bits (0 a 255 cuentas) sin alterar Timer 0, responsable de las funciones temporales millis() y micros().',
    'Para asegurar que el periodo real de muestreo sea determinista e igual a T_s = 0,50 ms (f_s = 2,0 kHz) sin retrasos acumulados por la conversión analógica (cuyo tiempo por defecto es ~112 µs/canal), el firmware corregido fija el preescalador del ADC en 32 (reloj ADC de 500 kHz, ~26 µs por lectura), sustituye la espera bloqueante por un planificador temporal basado en micros() y emplea un intérprete serial por búfer de línea no bloqueante a 115.200 bps. Al energizar el sistema sin la esfera, una rutina de autocalibración promedia 100 muestras consecutivas durante 800 ms para fijar los centros de reposo (centroX, centroY) e inicializar el error previo sin golpe derivativo.',
    'En cada instante discreto k, el controlador evalúa el error de posición en ambos ejes (e_x[k] = centroX − y_x[k], e_y[k] = centroY − y_y[k]) y aplica la ley PID discreta de la ecuación (5), complementada por la norma radial del error e_r[k] definida en la ecuación (6) para conmutar automáticamente entre tres regiones operativas (Åström y Hägglund, 2006):',
  ],

  metodologia_2_4_bullets: [
    'Región 1 — Corte térmico de seguridad (e_r[k] > 340 cuentas ADC): si la esfera está ausente o excede el radio máximo de la cuenca magnética, las salidas PWM se anulan de inmediato, se reinician los acumuladores integrales y se actualiza el error previo para evitar golpes derivativos al reingresar, protegiendo las bobinas y el driver L298N contra sobrecalentamiento.',
    'Región 2 — Zona de captura (28 ≤ e_r[k] ≤ 340 cuentas ADC): se desactiva la acción integral (K_i = 0) para impedir saturación (windup) y se incrementan dinámicamente las ganancias proporcional y derivativa (K_p,cap = 1,65 K_p,base; K_d,cap = 1,75 K_d,base), generando un pozo magnético artificial de alta rigidez que atrae y amortigua la esfera hacia el centro.',
    'Región 3 — Zona estacionaria (e_r[k] < 28 cuentas ADC durante al menos 400 ms): una vez confirmada la captura estable mediante histéresis temporal, el controlador conmuta a ganancias base suaves (K_p,base, K_d,base) y habilita la acción integral limitada por anti-windup (±220 cuentas), eliminando el error estacionario causado por desalineaciones mecánicas del pedestal.',
  ],

  metodologia_2_4_post: [
    'Adicionalmente, cuando la esfera permanece en la Región 3, el firmware permite superponer una señal de excitación senoidal en cuadratura sobre los esfuerzos de control de ambos ejes según la ecuación (7), donde A es la amplitud ajustable en cuentas PWM (por ejemplo, A = 15 mediante el comando serial g15) y ω = 2,5 rad/s es la velocidad angular síncrona garantizada por el paso determinista T_s = 0,50 ms. Esta componente genera un campo magnético giratorio de baja intensidad que induce una rotación axial suave y continua sobre la esfera sin comprometer su estabilidad radial. El listado completo del firmware corregido, la lista de materiales y el mapa de pines se documentan en el Apéndice A.',
  ],

  metodologia_2_5: [
    'Para validar cuantitativamente la ley de control antes de las pruebas en banco, se implementó un simulador numérico en tiempo discreto mediante el método de Runge-Kutta de cuarto orden (RK4) con paso de integración coincidente con el periodo de muestreo del firmware (T_s = 0,50 ms). Los parámetros representativos de la planta física en el Sistema Internacional se fijaron en m = 0,250 kg, k_x = 18,0 N/m, k_i = 2,20 N/A, c = 0,08 N·s/m y límite de saturación de corriente ±1,50 A por eje.',
    'La evaluación comparativa se realizó frente a un desplazamiento inicial lateral de x₀ = 6,0 mm aplicado en t = 0,15 s, contrastando dos estrategias: (1) un controlador PD de ganancia fija representativo del regulador analógico original (K_p = 22,0 A/m, K_d = 0,85 A·s/m) y (2) el controlador PID discreto con ganancia programada propuesto (región de captura: K_p = 48,0 A/m, K_i = 0,0 A/(m·s), K_d = 2,80 A·s/m; región estacionaria: K_p = 32,0 A/m, K_i = 40,0 A/(m·s), K_d = 2,20 A·s/m).',
    'Es importante precisar la equivalencia dimensional entre las ganancias físicas de simulación en unidades SI y las constantes adimensionales del firmware en cuentas ADC/PWM: con una sensibilidad combinada del transductor Hall de S_h ≈ 17,5 cuentas ADC/mm (1,75 × 10⁴ cuentas/m) y una transconductancia efectiva de la etapa PWM-L298N de G_a ≈ 5,88 mA/cuenta PWM (1,50 A / 255 cuentas), la ganancia proporcional base del firmware (K_p,base = 2,20 cuentas PWM/cuenta ADC) corresponde a K_p,SI = K_p,base · S_h · G_a · η_acop ≈ 32,0 A/m (incluyendo el factor geométrico de acoplamiento del par de bobinas η_acop), mientras que la ganancia derivativa discreta K_d,base = 12,50 integra implícitamente el factor 1/T_s = 2.000 s⁻¹. El desempeño se cuantificó mediante el sobrepaso porcentual (M_p), el tiempo de establecimiento al ±2 % (t_s), la integral del error absoluto (IAE), la corriente pico (I_pico) y la corriente eficaz (I_rms) (Franklin et al., 2019).',
  ],

  resultados_3_1: [
    'A partir de la función de transferencia de la planta en lazo abierto definida en la ecuación (3), el polinomio característico m s² + c s − k_x = 0 arroja exactamente dos polos reales situados en s₁ = +8,33 rad/s y s₂ = −8,65 rad/s (que en el límite ideal sin amortiguamiento viscoso, c = 0, serían simétricos en ±8,49 rad/s). La presencia del polo real positivo en s₁ = +8,33 rad/s en el semiplano derecho confirma que cualquier desviación radial infinitesimal crece exponencialmente en ausencia de control activo, provocando el colapso de la esfera hacia el perímetro del imán anular en menos de 150 ms.',
    'Al cerrar el lazo con el controlador PD de ganancia fija (referencia analógica), los polos se desplazan al semiplano izquierdo ubicándose en s = −3,90 ± j10,31 rad/s, con un factor de amortiguamiento moderadamente bajo (ζ = 0,35) que anticipa oscilaciones transitorias prolongadas. En contraste, durante la Región 2 (captura), el controlador con ganancia programada traslada el par de polos complejos conjugados a s = −12,48 ± j13,95 rad/s (ζ = 0,67), triplicando la rapidez de decaimiento exponencial. Una vez dentro de la Región 3 (estacionaria), la activación de la acción integral introduce un tercer polo real dominante (lento) en s = −2,02 rad/s junto con un par complejo bien amortiguado en s = −8,83 ± j9,79 rad/s, eliminando cualquier error residual en estado permanente. La migración de polos en el plano complejo s y las formas de onda de excitación en cuadratura (ω = 2,5 rad/s, A = 15 cuentas) se ilustran en la Figura 4.',
  ],

  resultados_3_2: [
    'La Figura 5 muestra la evolución temporal comparada del desplazamiento radial x(t) y de la corriente de control en la bobina i_x(t) tras aplicar un desplazamiento inicial lateral de x₀ = 6,0 mm en t = 0,15 s. Bajo el regulador PD de ganancia fija, la esfera cruza el equilibrio con un sobrepaso negativo pronunciado de −1,84 mm (30,7 % de x₀) y requiere t_s = 0,99 s para confinarse definitivamente dentro de la banda de tolerancia del ±2 % (±0,12 mm).',
    'Por el contrario, el controlador PID con ganancia programada frena enérgicamente la trayectoria desde el instante inicial aprovechando la elevada rigidez derivativa de la Región 2, limita el sobrepaso a tan solo −0,36 mm (6,0 % de x₀) y alcanza el establecimiento en t_s = 0,34 s. Asimismo, al ingresar a la banda de proximidad y conmutar a la Región 3, la transición de corriente observada cerca de t = 0,37 s en la Figura 5(b) se produce de forma controlada y muy por debajo del límite de saturación térmica del driver L298N (±1,50 A). La síntesis cuantitativa de ambos controladores se reporta en la Tabla 2.',
  ],

  resultados_3_3: [
    'La arquitectura dual conmutable descrita en la Sección 2.3 fue modelada paramétricamente en entorno CAD tridimensional (Autodesk Fusion 360) sobre una base no ferromagnética de 300,0 × 180,0 × 6,0 mm con el fin de garantizar una separación radial superior a 100,0 mm entre el anillo magnético de ferrita y los módulos electrónicos digitales, tal como se muestra en la Figura 6.',
    'Paralelamente, la validación física en banco de pruebas se estructuró mediante el protocolo escalonado de seis etapas presentado en la Tabla 3, verificando progresivamente la referencia analógica, la calidad de las lecturas ADC, la polaridad magnética de los actuadores, la sintonización en lazo cerrado y la telemetría serial. La Figura 7 documenta el montaje físico integrado en laboratorio sobre protoboard con la esfera lunar, la base electromagnética HCNT-SIM-E-B-V1.1, el módulo doble puente H L298N y la alimentación regulada de 12,0 V CC, evidenciando además la portabilidad directa de la arquitectura de potencia y sensado hacia microcontroladores de 32 bits (ESP32 DevKit V1 con ADC de 12 bits).',
  ],

  discusion_4_1: [
    'Los resultados de la Tabla 2 evidencian un compromiso clásico de la ingeniería de control entre rapidez de respuesta y demanda energética instantánea (Åström y Hägglund, 2006). La programación de ganancias en la Región 2 logra reducir el sobrepaso en 80,5 %, el tiempo de establecimiento en 65,7 % y la integral del error absoluto (IAE) en 51,8 %, a costa de incrementar la corriente pico transitoria de 0,13 A a 0,29 A (+123,1 %). Sin embargo, debido a la brevedad del transitorio de captura (< 0,22 s), el impacto sobre la corriente eficaz a lo largo del ensayo es moderado (+20,7 %, pasando de 0,029 A a 0,035 A), manteniéndose con amplio margen por debajo de la capacidad nominal continua de 2,0 A por canal del driver L298N.',
    'Desde el punto de vista de la estabilidad robusta, desactivar la acción integral fuera de la banda de 28 cuentas ADC (Región 2) resultó decisivo para eliminar el fenómeno de saturación integral (windup) durante el acercamiento manual de la esfera. A diferencia de un controlador PID lineal convencional —donde el error inicial elevado acumula un término integral que induce rebotes violentos al cruzar el origen—, la separación de regímenes con histéresis de 400 ms garantiza que el integrador actúe únicamente para compensar asimetrías geométricas pequeñas en la vecindad del punto de equilibrio.',
  ],

  discusion_4_2: [
    'La adopción de PWM ultrasónico a 31,37 kHz mediante la reconfiguración directa de Timer 1 y Timer 2 elimina completamente el ruido acústico característico de la conmutación estándar a 490 Hz y mejora la linealidad efectiva de la corriente media gracias a la constante de tiempo inductiva de los devanados. Paralelamente, la corrección del lazo mediante planificador micros() con preescalador ADC de 32 e intérprete serial no bloqueante resuelve las limitaciones de temporización del firmware convencional en ATmega328P, asegurando que el periodo de muestreo real se mantenga estrictamente en T_s = 0,50 ms incluso al recibir comandos de sintonización en vivo.',
    'Debe señalarse como alcance metodológico que el modelo analítico utilizado en la ecuación (2) representa una linealización válida para desplazamientos radiales pequeños alrededor del origen y que las métricas cuantitativas de la Tabla 2 provienen de la simulación RK4 de dicha planta linealizada. A distancias cercanas al borde del anillo de ferrita, la no linealidad magnética y el acoplamiento vertical-radial cobran mayor influencia; asimismo, el driver bipolar L298N introduce una caída de tensión interna de 1,8 V a 3,2 V que limita ligeramente la potencia máxima útil y genera disipación térmica adicional frente a puentes H modernos basados en transistores MOSFET. Por otra parte, los ensayos en banco con microcontroladores de 3,3 V evidenciaron la importancia de adecuar la alimentación de los sensores Hall 49E y verificar la presencia de los puentes ENA/ENB para evitar saturación del ADC y pérdidas de fuerza restauradora. En conjunto, la arquitectura dual conmutable cumple cabalmente su propósito como plataforma didáctica y de investigación en control digital.',
  ],

  // 4 párrafos concisos, ZERO citas, ZERO referencias a figuras/tablas (estricto Reglamento UCV p. 11)
  conclusiones: [
    'Se diseñó e implementó satisfactoriamente una arquitectura de control digital con ganancia programada para un sistema de levitación magnética bidimensional, preservando íntegra la operatividad del circuito analógico original mediante conmutación mecánica en frío de cuatro polos y dos posiciones. Esta configuración no invasiva facilita la comparación directa entre la compensación analógica clásica y el control discreto programable sobre la misma planta física.',
    'La estrategia proporcional-integral-derivativa de tres regiones operativas con corte térmico de seguridad, captura de alta rigidez sin término integral y régimen estacionario con limitación anti-windup superó ampliamente al regulador proporcional-derivativo de ganancia fija en simulación numérica. En particular, se obtuvo una reducción de ochenta coma cinco por ciento en el sobrepaso máximo, sesenta y cinco coma siete por ciento en el tiempo de establecimiento y cincuenta y uno coma ocho por ciento en la integral del error absoluto, con un incremento térmico marginal en la corriente eficaz.',
    'La reconfiguración de los temporizadores internos del microcontrolador para generar modulación por ancho de pulso ultrasónica a treinta y uno coma treinta y siete kilohercios, combinada con un planificador determinista a dos coma cero kilohercios, filtrado pasabajos de señal y un intérprete serial no bloqueante, asegura una ejecución silenciosa y libre de bloqueos apta para sintonización en tiempo real y excitación en cuadratura para rotación axial controlada.',
    'Finalmente, la documentación integral del modelado linealizado, el diseño tridimensional paramétrico, el protocolo escalonado de validación en banco experimental, la lista de materiales y el firmware corregido conforma una plataforma abierta, reproducible y de bajo costo para la enseñanza y la experimentación avanzada de la teoría de control automático.',
  ],

  recomendaciones: [
    'Operar el interruptor selector 4PDT exclusivamente con la alimentación principal de 12,0 V CC desconectada, evitando picos inductivos sobre los puentes H.',
    'Desconectar físicamente el puente de +5 V proveniente del módulo L298N del pin 5V del microcontrolador siempre que el dispositivo se conecte a un computador mediante puerto USB para carga de firmware o telemetría.',
    'Verificar periódicamente la calibración del punto cero en ausencia de la esfera cuando existan variaciones apreciables de temperatura ambiente o presencia de objetos ferromagnéticos cercanos al pedestal.',
    'Instalar disipación térmica adecuada en el módulo L298N y verificar la polaridad de las bobinas con el límite de corriente activado durante la puesta en marcha inicial.',
  ],

  futurasInvestigaciones: [
    'Sustituir el módulo bipolar L298N por etapas de potencia basadas en transistores MOSFET de baja resistencia (como TB6612FNG o DRV8871) para reducir pérdidas térmicas y aumentar el margen dinámico de tensión en las bobinas.',
    'Implementar controladores modernos en espacio de estados, tales como el regulador lineal cuadrático (LQR) o control por modos deslizantes con observador de velocidad, para extender la cuenca de atracción frente a no linealidades severas.',
    'Incorporar un tercer sensor Hall en el eje vertical sobre microcontroladores de 32 bits con conectividad inalámbrica para ejecutar identificación experimental de parámetros en línea y control de trayectorias tridimensionales.',
  ],

  agradecimientos:
    'Los autores agradecen a la Escuela de Ingeniería Mecánica de la Facultad de Ingeniería de la Universidad Central de Venezuela y al profesor Gabriel Nohra del Departamento de Automática por el soporte académico y la orientación metodológica brindada durante el desarrollo de este trabajo.',

  declaraciones: {
    contribucionAutores:
      'Eduardo Moncada: conceptualización, modelado matemático, diseño del circuito dual, programación del firmware, simulación numérica y redacción del manuscrito. Alessandro Malaver: caracterización experimental de la placa base, ensamblaje del prototipo, validación eléctrica en banco de pruebas y revisión técnica. J. David Almeida: modelado CAD tridimensional, integración electrónica en banco de pruebas y revisión crítica del manuscrito.',
    disponibilidadDatos:
      'Los datos que respaldan los hallazgos de este estudio, incluyendo el código fuente del firmware (Apéndice A), los scripts de simulación numérica y los archivos de diseño CAD, se incluyen en el artículo y sus materiales complementarios.',
    conflictosInteres:
      'Los autores declaran no tener ningún conflicto de intereses financiero conocido ni relaciones personales o profesionales que pudieran haber influido en el trabajo presentado en este artículo.',
    aprobacionEtica:
      'Este artículo no involucra a personas ni animales. No se requiere aprobación ética.',
    usoIA:
      'En la preparación de este manuscrito, se utilizaron herramientas de IA generativa (Gemini) para la corrección gramatical y ortográfica, verificación de estilo editorial y asistencia en la revisión de código fuente. Todo el contenido técnico, el diseño electrónico, las simulaciones y las conclusiones presentadas son responsabilidad exclusiva de los autores.',
  },
};

export const ABBREVIATIONS: Array<{ term: string; meaning: string }> = [
  { term: '4PDT', meaning: 'Cuatro polos, dos posiciones (Four-Pole Double-Throw)' },
  { term: 'ADC', meaning: 'Conversor analógico-digital (Analog-to-Digital Converter)' },
  { term: 'AWG', meaning: 'Calibre americano de conductores (American Wire Gauge)' },
  { term: 'BOM', meaning: 'Lista de materiales (Bill of Materials)' },
  { term: 'bps', meaning: 'Bits por segundo' },
  { term: 'CAD', meaning: 'Diseño asistido por computadora (Computer-Aided Design)' },
  { term: 'CC', meaning: 'Corriente continua (equivalente a DC en la literatura técnica)' },
  { term: 'GND', meaning: 'Referencia de tierra eléctrica (Ground)' },
  { term: 'GS', meaning: 'Programación de ganancias (Gain Scheduling)' },
  { term: 'IA', meaning: 'Inteligencia artificial' },
  { term: 'IAE', meaning: 'Integral del error absoluto (Integral of Absolute Error)' },
  { term: 'LED', meaning: 'Diodo emisor de luz (Light-Emitting Diode)' },
  { term: 'LQR', meaning: 'Regulador lineal cuadrático (Linear Quadratic Regulator)' },
  { term: 'MCU', meaning: 'Unidad microcontroladora (Microcontroller Unit)' },
  { term: 'MDF', meaning: 'Tablero de fibra de densidad media (Medium-Density Fibreboard)' },
  { term: 'MOSFET', meaning: 'Transistor de efecto de campo metal-óxido-semiconductor' },
  { term: 'ORCID', meaning: 'Identificador abierto de investigador y colaborador' },
  { term: 'PC', meaning: 'Computador personal (Personal Computer)' },
  { term: 'PD', meaning: 'Controlador proporcional-derivativo' },
  { term: 'PID', meaning: 'Controlador proporcional-integral-derivativo' },
  { term: 'PWM', meaning: 'Modulación por ancho de pulso (Pulse-Width Modulation)' },
  { term: 'RC', meaning: 'Red eléctrica resistencia-capacitor' },
  { term: 'RK4', meaning: 'Método de integración Runge-Kutta de cuarto orden' },
  { term: 'SI', meaning: 'Sistema Internacional de Unidades' },
  { term: 'USB', meaning: 'Bus serie universal (Universal Serial Bus)' },
  { term: 'VCC', meaning: 'Tensión de alimentación positiva en corriente continua' },
];

export const NOMENCLATURE: Array<{ symbol: string; meaning: string; unit: string }> = [
  { symbol: 'A', meaning: 'Amplitud de excitación senoidal en cuadratura', unit: 'cuentas PWM' },
  { symbol: 'C', meaning: 'Capacitancia del filtro pasabajos RC', unit: 'F' },
  { symbol: 'c', meaning: 'Coeficiente de amortiguamiento viscoso equivalente', unit: 'N·s/m' },
  { symbol: 'e_r[k]', meaning: 'Norma euclidiana radial del error discreto', unit: 'cuentas ADC' },
  { symbol: 'e_x[k], e_y[k]', meaning: 'Errores discretos de posición en los ejes x e y', unit: 'cuentas ADC' },
  { symbol: 'F_d(t)', meaning: 'Fuerza de perturbación mecánica externa', unit: 'N' },
  { symbol: 'F_m(x, i_x)', meaning: 'Fuerza electromagnética radial ejercida sobre la esfera', unit: 'N' },
  { symbol: 'f_c', meaning: 'Frecuencia de corte del filtro pasabajos RC', unit: 'Hz' },
  { symbol: 'f_clk', meaning: 'Frecuencia de reloj principal del microcontrolador', unit: 'Hz' },
  { symbol: 'f_PWM', meaning: 'Frecuencia portadora de la señal PWM', unit: 'Hz' },
  { symbol: 'f_s', meaning: 'Frecuencia de muestreo del lazo digital', unit: 'Hz' },
  { symbol: 'G_a', meaning: 'Transconductancia efectiva de la etapa PWM-L298N', unit: 'A/cuenta PWM' },
  { symbol: 'G_p(s)', meaning: 'Función de transferencia de la planta en lazo abierto', unit: 'm/A' },
  { symbol: 'I_pico', meaning: 'Corriente máxima instantánea en el devanado', unit: 'A' },
  { symbol: 'I_rms', meaning: 'Corriente eficaz (valor cuadrático medio)', unit: 'A' },
  { symbol: 'i_x(t)', meaning: 'Corriente de control aplicada a las bobinas del eje x', unit: 'A' },
  { symbol: 'j', meaning: 'Unidad imaginaria (j² = −1)', unit: 'adimensional' },
  { symbol: 'K_d', meaning: 'Ganancia derivativa del controlador', unit: 'A·s/m' },
  { symbol: 'K_i', meaning: 'Ganancia integral del controlador', unit: 'A/(m·s)' },
  { symbol: 'K_p', meaning: 'Ganancia proporcional del controlador', unit: 'A/m' },
  { symbol: 'k', meaning: 'Índice entero de tiempo discreto', unit: 'adimensional' },
  { symbol: 'k_i', meaning: 'Ganancia electromagnética fuerza-corriente', unit: 'N/A' },
  { symbol: 'k_x', meaning: 'Rigidez radial desestabilizadora de Earnshaw', unit: 'N/m' },
  { symbol: 'M_p', meaning: 'Sobrepaso máximo porcentual', unit: '%' },
  { symbol: 'm', meaning: 'Masa de la esfera levitante', unit: 'kg' },
  { symbol: 'R', meaning: 'Resistencia eléctrica del filtro pasabajos RC', unit: 'Ω' },
  { symbol: 'S_h', meaning: 'Sensibilidad combinada del transductor Hall', unit: 'cuentas ADC/m' },
  { symbol: 's', meaning: 'Variable compleja de la transformada de Laplace', unit: 'rad/s' },
  { symbol: 'T_s', meaning: 'Periodo de muestreo discreto del controlador', unit: 's' },
  { symbol: 't', meaning: 'Tiempo continuo', unit: 's' },
  { symbol: 't_s', meaning: 'Tiempo de establecimiento al ±2 %', unit: 's' },
  { symbol: 'u_x[k], u_y[k]', meaning: 'Señales discretas de control PWM en los ejes x e y', unit: 'cuentas PWM' },
  { symbol: 'x(t), y(t)', meaning: 'Desplazamientos radiales horizontales de la esfera', unit: 'm' },
  { symbol: 'x₀', meaning: 'Desplazamiento inicial lateral de perturbación', unit: 'm' },
  { symbol: 'z₀', meaning: 'Altura nominal (entrehierro) de levitación vertical', unit: 'm' },
];

export const GREEK_SYMBOLS: Array<{ symbol: string; meaning: string; unit: string }> = [
  { symbol: 'Δu_x, Δu_y', meaning: 'Componentes rotatorias en cuadratura de control', unit: 'cuentas PWM' },
  { symbol: 'ζ', meaning: 'Factor de amortiguamiento relativo', unit: 'adimensional' },
  { symbol: 'η_acop', meaning: 'Factor geométrico de acoplamiento del par de bobinas', unit: 'adimensional' },
  { symbol: 'ω', meaning: 'Velocidad angular de excitación en cuadratura', unit: 'rad/s' },
];

export const SUBSCRIPTS: Array<{ symbol: string; meaning: string }> = [
  { symbol: '0', meaning: 'Condición nominal de equilibrio o desplazamiento inicial' },
  { symbol: 'base, cap', meaning: 'Regímenes estacionario (base) y de captura' },
  { symbol: 'c, clk', meaning: 'Frecuencia de corte del filtro o reloj del microcontrolador' },
  { symbol: 'd, i, p', meaning: 'Términos derivativo, integral y proporcional (o planta)' },
  { symbol: 'm, máx', meaning: 'Magnético o valor máximo nominal' },
  { symbol: 'pico, rms', meaning: 'Valores instantáneo pico y cuadrático medio eficaz' },
  { symbol: 'r, s', meaning: 'Norma radial euclidiana; muestreo discreto o establecimiento' },
  { symbol: 'x, y', meaning: 'Ejes horizontales ortogonales del plano de levitación' },
];

// Referencias estrictamente en APA 7.ª edición (orden alfabético riguroso, sin editoriales duplicadas ni ciudad innecesaria)
export const REFERENCES: ReferenceItem[] = [
  {
    id: 'astrom-2006',
    citationKeys: ['Åström y Hägglund, 2006'],
    apaHtml:
      'Åström, K. J., &amp; Hägglund, T. (2006). <em>Advanced PID control</em>. ISA – The Instrumentation, Systems, and Automation Society.',
    apaPlain:
      'Åström, K. J., & Hägglund, T. (2006). Advanced PID control. ISA – The Instrumentation, Systems, and Automation Society.',
  },
  {
    id: 'earnshaw-1842',
    citationKeys: ['Earnshaw, 1842', 'Earnshaw (1842)'],
    apaHtml:
      'Earnshaw, S. (1842). On the nature of the molecular forces which regulate the constitution of the luminiferous ether. <em>Transactions of the Cambridge Philosophical Society</em>, 7, 97–112.',
    apaPlain:
      'Earnshaw, S. (1842). On the nature of the molecular forces which regulate the constitution of the luminiferous ether. Transactions of the Cambridge Philosophical Society, 7, 97–112.',
  },
  {
    id: 'franklin-2019',
    citationKeys: ['Franklin et al., 2019'],
    apaHtml:
      'Franklin, G. F., Powell, J. D., &amp; Emami-Naeini, A. (2019). <em>Feedback control of dynamic systems</em> (8.ª ed.). Pearson.',
    apaPlain:
      'Franklin, G. F., Powell, J. D., & Emami-Naeini, A. (2019). Feedback control of dynamic systems (8.ª ed.). Pearson.',
  },
  {
    id: 'honeywell-2021',
    citationKeys: ['Honeywell Sensing and Internet of Things, 2021', 'Honeywell, 2021'],
    apaHtml:
      'Honeywell Sensing and Internet of Things. (2021). <em>SS49E / SS59ET Series linear Hall-effect sensor ICs</em> [Hoja de datos técnicos]. https://automation.honeywell.com/',
    apaPlain:
      'Honeywell Sensing and Internet of Things. (2021). SS49E / SS59ET Series linear Hall-effect sensor ICs [Hoja de datos técnicos]. https://automation.honeywell.com/',
  },
  {
    id: 'kuo-2003',
    citationKeys: ['Kuo y Golnaraghi, 2003'],
    apaHtml:
      'Kuo, B. C., &amp; Golnaraghi, F. (2003). <em>Automatic control systems</em> (8.ª ed.). John Wiley &amp; Sons.',
    apaPlain:
      'Kuo, B. C., & Golnaraghi, F. (2003). Automatic control systems (8.ª ed.). John Wiley & Sons.',
  },
  {
    id: 'microchip-2020',
    citationKeys: ['Microchip Technology, 2020'],
    apaHtml:
      'Microchip Technology. (2020). <em>ATmega48A/PA/88A/PA/168A/PA/328/P megaAVR data sheet</em> (Documento DS40002061B). https://www.microchip.com/',
    apaPlain:
      'Microchip Technology. (2020). ATmega48A/PA/88A/PA/168A/PA/328/P megaAVR data sheet (Documento DS40002061B). https://www.microchip.com/',
  },
  {
    id: 'ogata-2010',
    citationKeys: ['Ogata, 2010'],
    apaHtml:
      'Ogata, K. (2010). <em>Ingeniería de control moderna</em> (5.ª ed.). Pearson Educación.',
    apaPlain:
      'Ogata, K. (2010). Ingeniería de control moderna (5.ª ed.). Pearson Educación.',
  },
  {
    id: 'schweitzer-2009',
    citationKeys: ['Schweitzer y Maslen, 2009'],
    apaHtml:
      'Schweitzer, G., &amp; Maslen, E. H. (Eds.). (2009). <em>Magnetic bearings: Theory, design, and application to rotating machinery</em>. Springer. https://doi.org/10.1007/978-3-642-00497-1',
    apaPlain:
      'Schweitzer, G., & Maslen, E. H. (Eds.). (2009). Magnetic bearings: Theory, design, and application to rotating machinery. Springer. https://doi.org/10.1007/978-3-642-00497-1',
  },
  {
    id: 'stmicro-2000',
    citationKeys: ['STMicroelectronics, 2000'],
    apaHtml:
      'STMicroelectronics. (2000). <em>L298 dual full-bridge driver</em> [Hoja de datos técnicos]. https://www.st.com/',
    apaPlain:
      'STMicroelectronics. (2000). L298 dual full-bridge driver [Hoja de datos técnicos]. https://www.st.com/',
  },
];
