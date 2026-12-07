import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AuthorAuthStore } from './src/server/authStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const authStore = new AuthorAuthStore({
  username: process.env.AUTHOR_USERNAME,
  passcode: process.env.AUTHOR_PASSCODE,
  sessionSecret: process.env.SESSION_SECRET,
});

const RECAUDOS_DIR = path.resolve(__dirname, 'server_assets', 'recaudos');
const ALLOWED_RECAUDOS = new Set([
  '1_Formulario_de_Entrega.pdf',
  '2_Carta_de_Originalidad.pdf',
  '3_Carta_Declaracion_Conflicto_Intereses.pdf',
]);

const PRIVATE_AUTHOR_CONTEXT = {
  metadata: {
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
  },
  privateUseIaDeclaration:
    'En la preparación de este manuscrito, se utilizaron herramientas de IA generativa (Gemini) para la corrección gramatical y ortográfica, verificación de estilo editorial y asistencia en la revisión de código fuente. Todo el contenido técnico, el diseño electrónico, las simulaciones y las conclusiones presentadas son responsabilidad exclusiva de los autores.',
  privateReferences: [
    {
      id: 'ref-normas-ucv',
      title: 'Normas para Autores Rev. Fac. Ing. UCV (Ver. 2026-1)',
      detail:
        'Archivo normalizado sin tildes ni caracteres especiales, Resumen/Abstract en 1 párrafo ≤ 10 líneas sin acrónimos ni citas, Conclusiones sin citas ni menciones a figuras/tablas, tablas con 3 líneas horizontales, Abreviaturas/Nomenclatura sin bordes y APA 7.ª sin ciudades de editorial.',
    },
    {
      id: 'ref-validacion-pdf',
      title: 'Correcciones aplicadas sobre el informe PDF 2026',
      detail:
        'Se integraron portada UCV, 3.er autor (J. David Almeida), Figuras 6 (CAD Fusion 360) y 7 (prototipo en banco), Aprobación ética y Símbolos Griegos/Subíndices; se rechazaron regresiones detectadas en el PDF ("Palabras Claves:", ciudades APA 6.ª y bordes internos en Nomenclatura).',
    },
    {
      id: 'ref-arduino-ide',
      title: 'Compilación en Arduino IDE 1.8.19 / 2.x (ATmega328P)',
      detail:
        'Abrir codigo/firmware_levitador_atmega328p/firmware_levitador_atmega328p.ino, seleccionar Herramientas → Placa → Arduino Uno o Arduino Nano (ATmega328P). Desconectar físicamente el puente +5V del L298N antes de conectar el cable USB.',
    },
  ],
};

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  // Block public serving of raw unreferenced attachment uploads
  app.use('/assets/aistudio', (_req, res) => {
    res.status(404).end();
  });

  // Health check endpoint for Cloud Run / deployment probes
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  // Public auth status (never leaks secrets or hashes)
  app.get('/api/auth/status', (req, res) => {
    const status = authStore.getStatus(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    res.json(status);
  });

  // One-time first-run author credential setup when AUTHOR_PASSCODE env var is unset
  app.post('/api/auth/setup', (req, res) => {
    const body = req.body as { username?: unknown; password?: unknown } | undefined;
    const result = authStore.claimInitialCredentials(body?.username, body?.password);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(result.status).json({
      token: result.token,
      username: result.username,
      envConfigured: authStore.isEnvConfigured(),
    });
  });

  // Author credential login
  app.post('/api/auth/login', (req, res) => {
    const body = req.body as { username?: unknown; password?: unknown } | undefined;
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = authStore.login(body?.username, body?.password, clientIp);
    res.setHeader('Cache-Control', 'no-store');
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(200).json({
      token: result.token,
      username: result.username,
      envConfigured: authStore.isEnvConfigured(),
    });
  });

  // Author logout (revokes Bearer token server-side)
  app.post('/api/auth/logout', (req, res) => {
    authStore.revokeBearerHeader(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  // Protected private author context (strictly requires verified Bearer token)
  app.get('/api/author/private-context', (req, res) => {
    const session = authStore.verifyBearerHeader(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    if (!session) {
      res.status(401).json({ error: 'Acceso restringido. Inicia sesión como autor.' });
      return;
    }
    res.json({
      username: session.username,
      ...PRIVATE_AUTHOR_CONTEXT,
    });
  });

  // Protected official submission PDFs for Author ZIP bundling / individual download
  app.get('/api/author/recaudos/:filename', (req, res) => {
    const session = authStore.verifyBearerHeader(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    if (!session) {
      res.status(401).json({ error: 'Acceso restringido. Inicia sesión como autor.' });
      return;
    }
    const rawName = String(req.params.filename || '');
    if (!ALLOWED_RECAUDOS.has(rawName)) {
      res.status(404).json({ error: 'Recaudo no encontrado.' });
      return;
    }
    const resolvedPath = path.resolve(RECAUDOS_DIR, rawName);
    if (!resolvedPath.startsWith(RECAUDOS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Recaudo no disponible.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
    res.sendFile(resolvedPath);
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && fs.existsSync(distIndex));

  if (isProd) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Ruta API no encontrada.' });
        return;
      }
      if (req.method !== 'GET') {
        next();
        return;
      }
      res.sendFile(distIndex, (err) => {
        if (err) next(err);
      });
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
