# Révision EFR — Spirométrie et suivi

Application interactive de révision des épreuves fonctionnelles respiratoires (EFR) : simulateur de courbe débit-volume, fiche synthétique de révision, cas cliniques et tableaux de suivi spirométrique.

*English: Interactive revision app for pulmonary function tests, with a flow-volume curve simulator, a summary sheet and spirometry follow-up tables.*

## Lancer l'application en local

Prérequis : Node.js.

1. Installer les dépendances : `npm install`
2. Copier `.env.example` vers `.env.local`, puis renseigner `GEMINI_API_KEY` (clé API Gemini, sans la commettre dans Git)
3. Lancer l'application : `npm run dev` (le serveur de développement s'ouvre sur le port 3000)

Construit avec Google AI Studio.

⚠️ Outil pédagogique et d'aide à la révision, pas un dispositif médical ; ne remplace pas le jugement clinique.

Auteur : Dr Ernesto Sanchez-Diez, médecin du travail.
