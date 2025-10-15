# Gestion IA - Recherche de profils sociaux

Cette application web monopage illustre un flux de gestion d'investigation avec une couche d'intelligence artificielle simulée. Elle permet de :

- capturer ou importer la photo d'une personne ;
- ajouter des notes de contexte sur le dossier ;
- lancer une recherche IA pour proposer des correspondances probables sur Facebook, Instagram et TikTok ;
- suivre l'historique des actions réalisées pendant l'analyse.

> ⚠️ Aucun appel réel aux réseaux sociaux n'est effectué. Les correspondances et les scores de confiance sont générés à partir d'un jeu de données fictif.

## Démarrage

1. Ouvrez `index.html` dans un navigateur moderne (Chrome, Edge, Firefox, Safari).
2. Importez une photo ou renseignez un nom.
3. Cliquez sur **« Lancer la recherche IA »** pour afficher les profils détectés.
4. (Facultatif mais recommandé) Lancez le serveur d'analyse IA pour obtenir une synthèse stratégique automatisée.

## Serveur d'analyse IA (professionnalisation)

Afin d'éviter d'exposer une clé OpenAI côté navigateur, un micro-serveur Express est fourni. Il encapsule l'appel à l'API et peut
être déployé en interne ou derrière un proxy sécurisé.

1. Copiez le fichier `.env.example` vers `.env` et renseignez votre clé :

   ```bash
   cp .env.example .env
   # Éditez .env puis saisissez OPENAI_API_KEY=sk-...
   ```

2. Installez les dépendances et démarrez le serveur :

   ```bash
   npm install
   npm run dev
   ```

   Par défaut, le serveur écoute sur `http://localhost:3001` et répond sur `/api/insights`.

3. Ouvrez ensuite l'interface web. La carte « Synthèse IA » indiquera la source utilisée :

   - **OpenAI** si la clé est détectée côté serveur ;
   - **Résumé local** si aucune clé n'est fournie (fallback déterministe) ;
   - un message d'erreur si le serveur est hors ligne.

> ℹ️ Le serveur ne stocke pas la clé et n'autorise que des requêtes POST JSON de petite taille. Pensez à restreindre l'accès publi
c via un pare-feu ou une authentification supplémentaire si nécessaire.

## Technologies utilisées

- HTML5 & CSS3 pour la structure et le design responsive.
- jQuery pour la logique d'interface et la simulation de la recherche IA.
- Google Fonts (Inter) pour la typographie.

## Personnalisation

Le jeu de données fictif est défini dans `script/script6.js`. Ajoutez vos propres entrées afin d'enrichir les correspondances proposées par la démonstration.

Pour cibler une autre URL d'API, exposez `window.APP_CONFIG = { analysisApi: 'https://votre-domaine/api/insights' }` avant de charger `script6.js`.
