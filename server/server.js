import express from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import OpenAI from 'openai';

config();

const app = express();
const port = process.env.PORT || 3001;
const openAiKey = process.env.OPENAI_API_KEY || '';
let openAiClient = null;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

if (openAiKey) {
  openAiClient = new OpenAI({ apiKey: openAiKey });
}

function buildFallbackSummary({ query, notes, matches }) {
  const headline = matches
    .map((match) => `${match.name} (${match.occupation || 'profil'})`)
    .join(', ');

  const locationHints = matches
    .map((match) => match.location)
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ');

  let base = `Correspondances potentielles : ${headline}.`;
  if (locationHints) {
    base += ` Zones d'activité à vérifier : ${locationHints}.`;
  }
  if (query) {
    base += ` Requête initiale : « ${query} ». `;
  }
  if (notes) {
    base += `Notes terrain : ${notes}`;
  }
  return base.trim();
}

app.post('/api/insights', async (req, res) => {
  const { query = '', notes = '', matches = [] } = req.body || {};

  if (!Array.isArray(matches) || matches.length === 0) {
    return res.json({
      summary: "Aucune correspondance à analyser pour le moment. Déclenchez d'abord une recherche.",
      provider: 'idle',
    });
  }

  if (!openAiClient) {
    return res.json({
      summary: buildFallbackSummary({ query, notes, matches }),
      provider: 'offline',
    });
  }

  try {
    const prompt = [
      'Tu es analyste OSINT. Résume les pistes de vérification pour un dossier.',
      'Détaille brièvement les priorités, risques éventuels et signaux publics à surveiller.',
      'Utilise un ton professionnel et concis (3 à 5 phrases).',
      'Voici les données :',
      `Requête utilisateur : ${query || '—'}`,
      `Notes terrain : ${notes || '—'}`,
      `Correspondances détectées : ${matches
        .map(
          (match, index) =>
            `${index + 1}. ${match.name} — ${match.occupation || 'Profil'} (${match.location || 'Localisation inconnue'}) | Tags : ${
              Array.isArray(match.tags) && match.tags.length ? match.tags.join(', ') : '—'
            }`
        )
        .join(' \n')}`,
    ].join('\n');

    const response = await openAiClient.responses.create({
      model: 'gpt-4.1-mini',
      input: prompt,
    });

    const aiOutput = response?.output_text?.trim();

    if (aiOutput) {
      return res.json({
        summary: aiOutput,
        provider: 'openai',
      });
    }

    return res.json({
      summary: buildFallbackSummary({ query, notes, matches }),
      provider: 'fallback-empty-output',
    });
  } catch (error) {
    console.error('Erreur lors de la génération IA', error);
    return res.status(502).json({
      error: 'ai_generation_failed',
      summary: buildFallbackSummary({ query, notes, matches }),
      provider: 'error-fallback',
    });
  }
});

app.listen(port, () => {
  console.log(`AI analysis server listening on port ${port}`);
  if (!openAiKey) {
    console.warn('OPENAI_API_KEY non défini. Le serveur renverra uniquement un résumé déterministe.');
  }
});
