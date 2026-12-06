import 'dotenv/config';
import express from 'express';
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

const PRIVATE_AUTHOR_CONTEXT = {
  metadata: {
    authors: 'Eduardo Moncada*, Alessandro Malaver',
    firstAuthorLastName: 'Moncada',
    firstAuthorInitial: 'E',
    hasMultipleAuthors: true,
    affiliation:
      'Escuela de Ingeniería Mecánica, Facultad de Ingeniería, Universidad Central de Venezuela, Ciudad Universitaria, Caracas, Venezuela.',
    email: 'eduardo.moncada@ucv.ve',
    coauthorEmail: 'alessandro.malaver@ucv.ve',
    orcid: '0000-0002-1825-0097',
    area: 'Mecánica',
    year: '2026',
    fundingStatement: 'Esta investigación no recibió financiamiento externo.',
  },
  privateUseIaDeclaration:
    'Durante la preparación de este trabajo, los autores emplearon herramientas de asistencia digital para la verificación ortotipográfica, estructuración normativa del manuscrito y auditoría de código fuente; todo el contenido científico, el diseño electrónico y las conclusiones fueron revisados y validados íntegramente por los autores, quienes asumen plena responsabilidad por el artículo.',
  privateReferences: [
    {
      id: 'ref-normas-ucv',
      title: 'Normas para Autores Rev. Fac. Ing. UCV (Ver. 2026-1)',
      detail:
        'Archivo normalizado sin tildes ni caracteres especiales, Resumen/Abstract en 1 párrafo ≤ 10 líneas sin acrónimos ni citas, Conclusiones sin citas ni menciones a figuras/tablas, tablas con 3 líneas horizontales y APA 7.ª con sangría francesa.',
    },
    {
      id: 'ref-arduino-ide',
      title: 'Compilación en Arduino IDE 1.8.19 / 2.x (ATmega328P)',
      detail:
        'Abrir codigo/firmware_levitador_atmega328p/firmware_levitador_atmega328p.ino, seleccionar Herramientas → Placa → Arduino Uno o Arduino Nano (ATmega328P). Desconectar físicamente el puente +5V del L298N antes de conectar el cable USB.',
    },
    {
      id: 'ref-banco-evidencias',
      title: 'Evidencias pendientes de laboratorio (Figuras 6 y 7)',
      detail:
        'Cargar la fotografía del montaje ensamblado (Figura 6) y la captura del Serial Plotter a 115.200 bps (Figura 7) en la Sección 3.3 antes de generar el paquete final (.zip) para entrega.',
    },
  ],
};

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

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

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Ruta API no encontrada.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'), (err) => {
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
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
