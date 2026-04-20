// ============================================================
// BuildMyCV — Backend Node.js (versión con OpenRouter)
// ============================================================
// Instalación:
//   npm install express cors dotenv
//
// Para correr:
//   node server.js
// ============================================================

require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const app  = express();
const port = process.env.PORT || 3000;

// ── Middlewares ──────────────────────────────────────────────
app.use(express.json());
app.use(cors({ origin: '*' }));

// ── OpenRouter ───────────────────────────────────────────────
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL     = 'https://openrouter.ai/api/v1/chat/completions';

// Modelo gratuito. Podés cambiarlo por otro de https://openrouter.ai/models
// Modelos gratuitos recomendados:
//   - 'meta-llama/llama-3.3-70b-instruct:free'  (bueno y gratis)
//   - 'google/gemini-2.0-flash-exp:free'         (rápido)
//   - 'qwen/qwen-2.5-72b-instruct:free'          (alternativa)
const MODEL = 'meta-llama/llama-3.3-70b-instruct:free';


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
// ENDPOINT 3 — Generador de CV con OpenRouter
// ============================================================
app.post('/api/generate-cv', async (req, res) => {
  const { name, role, industry, experience, education, skills, template } = req.body;

  if (!name || !role || !experience) {
    return res.status(400).json({ error: 'Faltan datos para generar el CV.' });
  }

  try {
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

    // Llamada a OpenRouter
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://buildmycv.com',
        'X-Title': 'BuildMyCV',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('OpenRouter respondió con error:', data);
      return res.status(500).json({
        error: data.error?.message || 'Error de OpenRouter'
      });
    }

    const cvText = data.choices?.[0]?.message?.content || '';

    if (!cvText) {
      console.error('Respuesta vacía de OpenRouter:', data);
      return res.status(500).json({ error: 'El modelo devolvió una respuesta vacía.' });
    }

    res.json({
      success: true,
      cvText,
      needsPayment: false,
    });

  } catch (err) {
    console.error('Error al generar CV:', err.message);
    console.error('Detalles:', err);
    res.status(500).json({ error: 'No se pudo generar el CV: ' + err.message });
  }
});


// ============================================================
// Health check
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


// ── Iniciar servidor ─────────────────────────────────────────
app.listen(port, () => {
  console.log(`✓ BuildMyCV backend corriendo en http://localhost:${port}`);
  console.log(`  OpenRouter API key: ${OPENROUTER_API_KEY ? '✓ configurada' : '✗ FALTA en .env'}`);
  console.log(`  Modelo: ${MODEL}`);
});
