// ============================================================
// BuildMyCV — Backend Node.js (Anthropic / Claude)
// ============================================================
// Instalación:
//   npm install express cors dotenv @anthropic-ai/sdk
//
// Para correr:
//   node server.js
// ============================================================

require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const Anthropic  = require('@anthropic-ai/sdk');

const app  = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors({ origin: '*' }));

// Cliente de Anthropic
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});


// ============================================================
// ENDPOINT 1 — Registro
// ============================================================
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Faltan campos.' });
  if (password.length < 8) return res.status(400).json({ error: 'Contraseña muy corta.' });
  console.log('Registro recibido:', { name, email });
  res.json({ token: 'token-de-prueba-123', name });
});


// ============================================================
// ENDPOINT 2 — Login
// ============================================================
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Faltan campos.' });
  console.log('Login recibido:', { email });
  res.json({ token: 'token-de-prueba-123', name: 'Usuario' });
});


// ============================================================
// ENDPOINT 3 — Generador de CV con Claude
// ============================================================
app.post('/api/generate-cv', async (req, res) => {
  const { name, role, industry, experience, education, skills, template } = req.body;

  if (!name || !role || !experience) {
    return res.status(400).json({ error: 'Faltan datos para generar el CV.' });
  }

  const prompt = `Sos un experto en recursos humanos y redacción de CVs profesionales.

Generá un CV completo y profesional en español para esta persona:

DATOS:
- Nombre: ${name}
- Puesto al que se postula: ${role}
- Industria: ${industry || 'general'}
- Experiencia laboral: ${experience}
- Educación: ${education || 'No especificada'}
- Habilidades: ${skills || 'No especificadas'}
- Estilo de plantilla: ${template || 'moderno'}

INSTRUCCIONES:
1. Redactá profesional, claro y conciso.
2. Transformá la experiencia informal en bullets con verbos de acción.
3. Adaptá el tono al estilo:
   - "moderno": dinámico, orientado a logros
   - "clasico": formal, tradicional
   - "creativo": expresivo, con personalidad
   - "ejecutivo": orientado a liderazgo y resultados
4. Estructurá así:
   RESUMEN PROFESIONAL
   (2-3 oraciones)

   EXPERIENCIA LABORAL
   (empresa, período, rol y bullets)

   EDUCACIÓN
   (institución, título, año)

   HABILIDADES
   (lista)
5. Devolvé SOLO el CV en texto plano, sin explicaciones extra.`;

  try {
    console.log('→ Llamando a Claude para generar CV de:', name);

    const message = await anthropic.messages.create({
      model:      'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      messages: [
        { role: 'user', content: prompt }
      ],
    });

    const cvText = message.content[0]?.text || '';

    if (!cvText) {
      console.error('Claude devolvió respuesta vacía:', JSON.stringify(message));
      return res.status(500).json({ error: 'El modelo devolvió una respuesta vacía.' });
    }

    console.log('✓ CV generado con éxito');
    console.log('  Tokens usados:', message.usage);

    res.json({
      success: true,
      cvText,
      tokensUsed: message.usage,
    });

  } catch (err) {
    console.error('✗ Error al generar CV con Claude:', err.message);
    console.error('  Detalles:', err);
    res.status(500).json({
      error: 'No se pudo generar el CV: ' + err.message
    });
  }
});


// ============================================================
// Health check
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


app.listen(port, () => {
  console.log(`✓ BuildMyCV backend corriendo en http://localhost:${port}`);
  console.log(`  Anthropic API key: ${process.env.ANTHROPIC_API_KEY ? '✓ configurada' : '✗ FALTA en .env'}`);
  console.log(`  Modelo: claude-haiku-4-5-20251001`);
});


