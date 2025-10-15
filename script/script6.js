$(function () {
  const knownProfiles = [
    {
      id: 'alex-sicart',
      name: 'Alex Sicart',
      keywords: ['alex', 'sicart'],
      occupation: 'Entrepreneur Blockchain',
      location: 'Barcelone, Espagne',
      facebook: 'https://www.facebook.com/alexsicart',
      instagram: 'https://www.instagram.com/alexsicart',
      tiktok: 'https://www.tiktok.com/@alexsicart',
      tags: ['Tech', 'Start-up', 'Innovation'],
      lastSeen: 'Facebook mis à jour le 12/03/2024',
    },
    {
      id: 'laritta-hernandez',
      name: 'Laritta Hernandez',
      keywords: ['laritta', 'hernandez'],
      occupation: 'Consultante marketing digital',
      location: 'Mexico City, Mexique',
      facebook: 'https://www.facebook.com/laritta',
      instagram: 'https://www.instagram.com/laritta_h',
      tiktok: 'https://www.tiktok.com/@laritta_hdz',
      tags: ['Marketing', 'Publicité', 'Lifestyle'],
      lastSeen: 'Stories Instagram actives il y a 2 h',
    },
    {
      id: 'bill-gates',
      name: 'Bill Gates',
      keywords: ['bill', 'gates'],
      occupation: 'Philanthrope & cofondateur de Microsoft',
      location: 'Seattle, États-Unis',
      facebook: 'https://www.facebook.com/BillGates',
      instagram: 'https://www.instagram.com/thisisbillgates',
      tiktok: 'https://www.tiktok.com/@billgates',
      tags: ['Philanthropie', 'Technologie', 'Climat'],
      lastSeen: 'TikTok publié le 05/04/2024',
    },
    {
      id: 'elon-musk',
      name: 'Elon Musk',
      keywords: ['elon', 'musk'],
      occupation: 'CEO SpaceX & Tesla',
      location: 'Austin, États-Unis',
      facebook: 'https://www.facebook.com/ElonMusk',
      instagram: 'https://www.instagram.com/elonmusk',
      tiktok: 'https://www.tiktok.com/@elonmusk',
      tags: ['Spatial', 'Mobilité', 'IA'],
      lastSeen: 'Facebook mis à jour le 22/02/2024',
    },
  ];

  const statusBadge = $('#statusBadge');
  const resultsList = $('#socialResults');
  const emptyResults = $('#emptyResults');
  const timeline = $('#timeline');
  const summaryCard = $('#aiSummary');
  const summaryStatus = $('#aiSummaryStatus');
  const summaryBody = $('#aiSummaryBody');

  const apiEndpoint = window.APP_CONFIG?.analysisApi || '/api/insights';
  const previewImage = $('#photoPreview');
  const previewPlaceholder = $('#previewPlaceholder');

  let selectedFile = null;

  updateStatus('Prêt pour une nouvelle recherche', 'neutral');
  setSummaryState({
    variant: 'idle',
    statusText: 'En attente du serveur',
    bodyText:
      "Connectez le serveur d'analyse pour obtenir une recommandation générée par IA à partir des correspondances détectées.",
  });

  function setSummaryState({ variant = 'idle', statusText, bodyText }) {
    if (!summaryCard.length) {
      return;
    }

    summaryCard.removeClass(
      'ai-summary--idle ai-summary--loading ai-summary--ready ai-summary--error'
    );
    summaryCard.addClass(`ai-summary--${variant}`);

    if (statusText) {
      summaryStatus.text(statusText);
    }

    if (bodyText) {
      summaryBody.text(bodyText);
    }
  }

  function buildLocalSummary({ matches, query, notes }) {
    const headline = matches
      .map((profile) => `${profile.name} (${profile.occupation || 'profil'})`)
      .join(', ');

    const locationHints = matches
      .map((profile) => profile.location)
      .filter(Boolean)
      .slice(0, 2)
      .join(' · ');

    let summary = `Correspondances potentielles : ${headline}.`;
    if (locationHints) {
      summary += ` Zones d'activité à vérifier : ${locationHints}.`;
    }
    if (query) {
      summary += ` Requête : « ${query} ». `;
    }
    if (notes) {
      summary += `Notes terrain : ${notes}`;
    }

    return summary.trim();
  }

  async function requestAiSummary({ matches, query, notes }) {
    if (!summaryCard.length || matches.length === 0) {
      return;
    }

    setSummaryState({
      variant: 'loading',
      statusText: 'Analyse en cours…',
      bodyText: 'Connexion au moteur IA et génération d’une synthèse opérationnelle.',
    });

    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          notes,
          matches: matches.map((match) => ({
            name: match.name,
            occupation: match.occupation,
            location: match.location,
            tags: match.tags,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const provider = data.provider || 'offline';
      const summaryText = data.summary || buildLocalSummary({ matches, query, notes });

      let providerLabel = 'Synthèse générée';
      let timelineMessage = 'Synthèse produite par le serveur d’analyse.';

      if (provider === 'openai') {
        providerLabel = 'OpenAI';
        timelineMessage = 'Résumé généré via le serveur relié à OpenAI.';
      } else if (provider === 'offline') {
        providerLabel = 'Résumé local';
        timelineMessage =
          'Résumé produit sans clé OpenAI, pensez à connecter votre serveur pour des analyses enrichies.';
      } else if (provider === 'fallback-empty-output') {
        timelineMessage =
          "Réponse OpenAI vide : le serveur a fourni un résumé local pour sécuriser l'analyse.";
      } else if (provider === 'error-fallback') {
        providerLabel = 'Synthèse partielle';
        timelineMessage =
          "Erreur lors de l'appel OpenAI : le serveur a appliqué un résumé local pour continuer l'enquête.";
      }

      setSummaryState({
        variant: 'ready',
        statusText: providerLabel,
        bodyText: summaryText,
      });

      pushTimeline('Synthèse IA mise à jour', timelineMessage);
    } catch (error) {
      const fallbackSummary = buildLocalSummary({ matches, query, notes });
      setSummaryState({
        variant: 'error',
        statusText: 'Serveur indisponible',
        bodyText:
          `${fallbackSummary} Lancez le serveur d'analyse (npm run dev) et définissez OPENAI_API_KEY pour obtenir des synthèses enrichies.`,
      });

      pushTimeline(
        'Synthèse IA indisponible',
        "Impossible de contacter le serveur d'analyse. Résumé local proposé."
      );
    }
  }

  function formatTimestamp(date = new Date()) {
    return date.toLocaleString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  function pushTimeline(message, details) {
    const item = $('<li>', { class: 'timeline__item' });
    item.append($('<strong>').text(message));
    if (details) {
      item.append($('<span>').text(details));
    }
    item.append($('<span>', { class: 'timeline__timestamp' }).text(formatTimestamp()));
    timeline.prepend(item);
  }

  function updateStatus(text, variant = 'neutral') {
    statusBadge.text(text);
    statusBadge.removeClass('status--positive status--warning status--neutral');
    statusBadge.addClass(`status--${variant}`);
  }

  function computeMatchScore() {
    return (0.78 + Math.random() * 0.18).toFixed(2);
  }

  function renderResults(matches) {
    resultsList.empty();

    matches.forEach((profile) => {
      const card = $('<article>', { class: 'result-card' });
      const header = $('<div>', { class: 'result-card__header' });
      header.append($('<span>', { class: 'result-card__name', text: profile.name }));
      header.append($('<span>', { class: 'result-card__score', text: `${computeMatchScore()} de confiance` }));

      const meta = $('<div>', { class: 'result-card__meta' });
      meta.append($('<span>').text(profile.occupation));
      meta.append($('<span>').text(profile.location));

      const tags = $('<div>', { class: 'result-card__tags' });
      profile.tags.forEach((tag) => {
        tags.append($('<span>', { class: 'result-card__tag', text: tag }));
      });

      const links = $('<div>', { class: 'social-links' });
      links.append($('<a>', { href: profile.facebook, target: '_blank', text: 'Facebook' }));
      links.append($('<a>', { href: profile.instagram, target: '_blank', text: 'Instagram' }));
      links.append($('<a>', { href: profile.tiktok, target: '_blank', text: 'TikTok' }));

      card.append(header);
      card.append(meta);
      card.append(tags);
      card.append($('<p>').text(profile.lastSeen));
      card.append(links);

      resultsList.append(card);
    });
  }

  function findMatches(queryWords) {
    return knownProfiles.filter((profile) =>
      profile.keywords.some((keyword) =>
        queryWords.some((word) => word && word.includes(keyword))
      )
    );
  }

  $('#photoInput').on('change', function (event) {
    const file = event.target.files[0];
    selectedFile = file || null;

    if (!file) {
      previewImage.attr('src', '');
      previewImage.addClass('capture__preview-image--placeholder');
      previewPlaceholder.text('Aucune photo sélectionnée pour le moment.');
      pushTimeline('Photo supprimée', 'Vous pouvez importer un nouveau fichier.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      previewImage.attr('src', e.target.result);
      previewImage.removeClass('capture__preview-image--placeholder');
      previewPlaceholder.text(file.name);
      previewImage.css('border-color', 'rgba(91, 43, 224, 0.4)');
      pushTimeline('Photo importée', `Fichier « ${file.name} » (${Math.round(file.size / 1024)} Ko)`);
      updateStatus('Photo analysée, prête pour la recherche IA', 'positive');
    };

    reader.readAsDataURL(file);
  });

  $('#startSearch').on('click', async function () {
    const manualInput = $('#personName').val().trim().toLowerCase();
    const notes = $('#caseNotes').val().trim();

    if (!selectedFile && !manualInput) {
      updateStatus('Ajoutez une photo ou un indice pour commencer.', 'warning');
      pushTimeline('Recherche bloquée', 'Impossible de démarrer sans donnée visuelle ou textuelle.');
      setSummaryState({
        variant: 'idle',
        statusText: 'En attente',
        bodyText: 'Ajoutez une photo ou un indice pour générer une synthèse IA.',
      });
      return;
    }

    updateStatus('Analyse IA en cours...', 'neutral');
    pushTimeline('Analyse lancée', 'Le moteur IA simule la reconnaissance faciale et le croisement social.');

    const fileName = selectedFile ? selectedFile.name.toLowerCase() : '';
    const allWords = `${manualInput} ${fileName}`
      .split(/[^a-zàâçéèêëîïôûùüÿñæœ0-9]+/)
      .map((word) => word.trim())
      .filter(Boolean);

    const matches = findMatches(allWords);

    if (notes) {
      pushTimeline('Notes attachées', notes);
    }

    if (matches.length === 0) {
      resultsList.attr('hidden', true);
      emptyResults.show();
      emptyResults.find('h3').text('Aucune correspondance détectée');
      emptyResults
        .find('p')
        .text(
          "Vérifiez la qualité de la photo ou ajoutez un indice sur le nom. L'IA peut aussi apprendre de nouveaux profils via l'onglet administration."
        );
      updateStatus('Aucun profil trouvé. Essayez avec davantage de détails.', 'warning');
      pushTimeline('Alerte', 'L’algorithme n’a détecté aucune correspondance dans la base de démo.');
      setSummaryState({
        variant: 'idle',
        statusText: 'Aucune donnée',
        bodyText: "Relancez une recherche avec plus d'informations pour obtenir une synthèse IA.",
      });
      return;
    }

    emptyResults.hide();
    resultsList.removeAttr('hidden');
    renderResults(matches);
    updateStatus(`${matches.length} profil(s) similaire(s) détecté(s)`, 'positive');
    pushTimeline('Résultats prêts', `${matches.length} correspondance(s) potentielle(s) listée(s).`);

    await requestAiSummary({ matches, query: manualInput, notes });
  });
});
