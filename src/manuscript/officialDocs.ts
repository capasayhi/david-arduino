export type ReportDocumentId =
  | 'informe'
  | 'formulario_entrega'
  | 'carta_originalidad'
  | 'carta_conflicto';

export interface OfficialRecaudoMeta {
  id: Exclude<ReportDocumentId, 'informe'>;
  order: number;
  shortLabel: string;
  headerInstitution: string;
  headerTitle: string;
  dateLine: string;
  pdfFilename: string;
  summary: string;
}

export const OFFICIAL_RECAUDOS: OfficialRecaudoMeta[] = [
  {
    id: 'formulario_entrega',
    order: 1,
    shortLabel: '1. Formulario de Entrega',
    headerInstitution: 'REVISTA DE LA FACULTAD DE INGENIERÍA UCV',
    headerTitle: 'FORMULARIO DE ENTREGA DE MANUSCRITO (VERSIÓN 2026-1)',
    dateLine: 'Caracas, 6 de diciembre de 2026',
    pdfFilename: '1_Formulario_de_Entrega.pdf',
    summary: 'Ficha general de la contribución, identificación de los tres autores y lista de recaudos firmada por el autor de correspondencia.',
  },
  {
    id: 'carta_originalidad',
    order: 2,
    shortLabel: '2. Carta de Originalidad',
    headerInstitution: 'REVISTA DE LA FACULTAD DE INGENIERÍA UCV',
    headerTitle: 'CARTA DE ORIGINALIDAD Y CESIÓN DE DERECHOS DE PRIMERA PUBLICACIÓN',
    dateLine: 'Caracas, 6 de diciembre de 2026',
    pdfFilename: '2_Carta_de_Originalidad.pdf',
    summary: 'Declaración formal de autoría inédita, aprobación unánime y licencia Creative Commons CC BY-NC-ND 4.0 firmada por los tres autores.',
  },
  {
    id: 'carta_conflicto',
    order: 3,
    shortLabel: '3. Conflicto de Intereses',
    headerInstitution: 'REVISTA DE LA FACULTAD DE INGENIERÍA UCV',
    headerTitle: 'CARTA DE DECLARACIÓN DE CONFLICTO DE INTERESES Y TRANSPARENCIA',
    dateLine: 'Caracas, 6 de diciembre de 2026',
    pdfFilename: '3_Carta_Declaracion_Conflicto_Intereses.pdf',
    summary: 'Declaración de ausencia de conflictos de interés, financiamiento, uso de IA, ética y disponibilidad de datos firmada por los tres autores.',
  },
];

export const FORMULARIO_ENTREGA_DATA = {
  generalFields: [
    {
      field: 'Título en español',
      value:
        'Diseño e implementación de un sistema de control digital con ganancia programada para levitación magnética bidimensional',
    },
    {
      field: 'Título en inglés',
      value:
        'Design and implementation of a gain-scheduled digital control system for two-dimensional magnetic levitation',
    },
    {
      field: 'Tipo de contribución',
      value: 'Artículo de Investigación (extensión exigida: 11–20 páginas)',
    },
    { field: 'Área temática', value: 'Mecánica' },
    {
      field: 'Idioma de redacción',
      value: 'Español (con título, resumen y palabras clave en inglés)',
    },
    { field: 'Nombre del archivo', value: 'Moncada, et. al., (2026). [Mecanica].docx' },
    { field: 'Fecha de envío', value: 'Caracas, 6 de diciembre de 2026' },
    { field: 'Correo destino oficial', value: 'revistafacingenieria@gmail.com' },
    {
      field: 'Asunto del correo',
      value:
        'Envío de manuscrito: Diseño e implementación de un sistema de control digital con ganancia programada para levitación magnética bidimensional',
    },
    {
      field: 'Asignatura / Docente',
      value: 'Laboratorio de Controles Automáticos — Prof. Gabriel Nohra (Entrega académica)',
    },
  ],
  affiliationLine:
    'Departamento de Automática, Escuela de Ingeniería Mecánica, Facultad de Ingeniería, Universidad Central de Venezuela, Ciudad Universitaria, Caracas, Venezuela.',
  checklistItems: [
    '1. Formulario de Entrega de Manuscrito debidamente completado y firmado.',
    '2. Carta de Originalidad y Cesión de Derechos de Primera Publicación firmada por todos los autores.',
    '3. Carta de Declaración de Conflicto de Intereses firmada por todos los autores.',
    '4. Manuscrito definitivo en formato .docx (Moncada, et. al., (2026). [Mecanica].docx), entre 11 y 20 páginas, con figuras incrustadas, ecuaciones en formato nativo de Word, declaraciones completas y referencias APA 7.ª edición.',
    '5. Materiales complementarios del laboratorio: archivos nativos CAD/CAE y scripts reproducibles de simulación y firmware.',
  ],
};

export const CARTA_ORIGINALIDAD_DATA = {
  recipientLines: [
    'Señores',
    'Comité Editorial',
    'Revista de la Facultad de Ingeniería UCV',
    'Ciudad Universitaria, Caracas, Venezuela.',
  ],
  subject: 'Carta de Originalidad y Cesión de Derechos de Primera Publicación.',
  paragraphs: [
    'Por medio de la presente, nosotros, Eduardo Moncada (C.I. 18.751.366, primer autor y autor de correspondencia), Alessandro Malaver (C.I. 20.673.678, coautor) y J. David Almeida (C.I. 23.639.424, coautor), adscritos al Departamento de Automática de la Escuela de Ingeniería Mecánica, Facultad de Ingeniería de la Universidad Central de Venezuela, declaramos formalmente que el manuscrito titulado «Diseño e implementación de un sistema de control digital con ganancia programada para levitación magnética bidimensional» —sometido a evaluación en la modalidad de Artículo de Investigación dentro del área temática de Mecánica— constituye un trabajo original e inédito, que no ha sido publicado previamente ni se encuentra sometido simultáneamente a consideración en ninguna otra revista científica, congreso, jornada, simposio o medio de divulgación impreso o electrónico.',
    'Certificamos que todos los autores hemos contribuido sustancialmente a la concepción, modelado matemático, diseño electrónico y tridimensional, programación, simulación numérica, validación experimental en banco y redacción del manuscrito; que hemos leído y aprobado la versión final remitida; y que asumimos responsabilidad autoral exclusiva por la veracidad, integridad de los datos y originalidad del contenido, así como por el estricto respeto a los derechos de propiedad intelectual de las figuras, tablas, códigos y fuentes bibliográficas citadas.',
    'Asimismo, aceptamos expresamente que el manuscrito sea sometido a verificación mediante software de detección de plagio (Turnitin) y al proceso de arbitraje por pares bajo modalidad doble ciego establecido en los lineamientos editoriales vigentes (versión 2026-1). De resultar aceptado para su publicación, conservamos nuestros derechos de propiedad intelectual y otorgamos a la Revista de la Facultad de Ingeniería UCV (Editorial Innovación Tecnológica, EdIT) el derecho de primera publicación y difusión en acceso abierto bajo la Licencia Creative Commons Reconocimiento - No Comercial - Sin Obras Derivadas 4.0 Internacional, incluyendo su depósito en el repositorio institucional SaberUCV.',
  ],
};

export const CARTA_CONFLICTO_DATA = {
  recipientLines: [
    'Señores',
    'Comité Editorial',
    'Revista de la Facultad de Ingeniería UCV',
    'Ciudad Universitaria, Caracas, Venezuela.',
  ],
  subject: 'Carta de Declaración de Conflicto de Intereses.',
  introParagraph:
    'En relación con el manuscrito titulado «Diseño e implementación de un sistema de control digital con ganancia programada para levitación magnética bidimensional», sometido a consideración de la Revista de la Facultad de Ingeniería UCV en la modalidad de Artículo de Investigación (área temática: Mecánica), nosotros, Eduardo Moncada (C.I. 18.751.366, autor de correspondencia), Alessandro Malaver (C.I. 20.673.678) y J. David Almeida (C.I. 23.639.424), declaramos no tener ningún conflicto de intereses financiero, comercial, personal, institucional ni académico conocido que pudiera haber influido en la concepción, el diseño, la ejecución experimental, el análisis de resultados o la redacción del trabajo presentado en este artículo.',
  leadIn:
    'De igual manera, en estricto cumplimiento de las Políticas de Ética, Antiplagio y Buenas Prácticas editoriales (versión 2026-1), declaramos formalmente que:',
  bullets: [
    {
      label: 'Fuente de financiamiento:',
      text: 'Esta investigación no recibió ningún tipo de fuente de financiamiento externo de organismos públicos ni de empresas privadas con interés comercial en los resultados expuestos.',
    },
    {
      label: 'Uso de herramientas de Inteligencia Artificial generativa:',
      text: 'En la preparación del manuscrito se emplearon herramientas de IA generativa (Gemini) únicamente para la corrección gramatical y ortográfica, verificación de estilo editorial y asistencia en la revisión de código fuente, tal como consta explícitamente en la sección de Declaraciones del artículo. Todo el contenido técnico, el diseño electrónico, las simulaciones y las conclusiones son responsabilidad exclusiva de los autores.',
    },
    {
      label: 'Aprobación ética:',
      text: 'Este estudio no involucra experimentación con seres humanos ni con animales, por lo cual no se requiere aprobación de un comité de bioética.',
    },
    {
      label: 'Disponibilidad de datos:',
      text: 'Los datos, el código fuente del firmware (Apéndice A), los scripts de simulación numérica y los archivos de diseño CAD que respaldan los hallazgos se incluyen íntegramente en el artículo y sus materiales complementarios.',
    },
  ],
};
