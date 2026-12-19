import type { AffiliateLink, ProjectItem, SiteProfile, SocialLink } from '../types';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_editorial_studio_1797683045328.jpg';
export const PROJECT_AI_IMAGE_PATH = '/src/assets/images/project_ai_workflow_1797683045445.jpg';
export const PROJECT_SAAS_IMAGE_PATH = '/src/assets/images/project_saas_system_1797683046114.jpg';
export const PROJECT_NEWSLETTER_IMAGE_PATH = '/src/assets/images/project_newsletter_desk_1797683046004.jpg';

export const DEFAULT_PROFILE: SiteProfile = {
  brandName: 'Atelier Laurent',
  creatorName: 'Camille Laurent',
  roleHeadline: 'Sélection indépendante · Outils IA, SaaS & Produits numériques',
  heroTitle: 'Des outils triés sur le volet pour travailler plus lucidement.',
  heroLead:
    'Je teste au quotidien des logiciels d’intelligence artificielle, des solutions SaaS et des workflows de création. Voici mon portfolio et les liens directs vers les services que je recommande réellement.',
  bioExtended:
    'Depuis six ans, j’accompagne des créateurs indépendants, des équipes produit et des développeurs dans la mise en place d’outils numériques durables. Chaque service référencé sur cette page est utilisé dans mes propres projets — sans liste interminable ni parrainage opportuniste. Vous pouvez remplacer librement ce texte, vos liens affiliés et vos projets depuis l’espace d’administration.',
  heroImageUrl: HERO_IMAGE_PATH,
  primaryCtaLabel: 'Voir les outils',
  newsletterTitle: 'La lettre hebdomadaire',
  newsletterSubtitle:
    'Un email chaque mardi matin : un outil IA testé en conditions réelles, une méthode concrète et les coulisses de mes projets.',
  affiliationDisclosure:
    'Certains liens vers des services tiers présents sur ce site sont des liens d’affiliation. Si vous passez par eux, une commission peut m’être versée sans surcoût pour vous — cela finance mes tests indépendants.',
  location: 'Paris, France · CET',
  contactEmail: '',
  metrics: [
    { value: '18', label: 'Outils recommandés' },
    { value: '6 ans', label: 'De veille produit & IA' },
    { value: '12 400', label: 'Lecteurs de la lettre' },
    { value: '100 %', label: 'Tests en conditions réelles' },
  ],
};

export const DEFAULT_AFFILIATE_LINKS: AffiliateLink[] = [
  {
    id: 'link-cursor',
    title: 'Cursor',
    category: 'dev',
    description:
      'Mon éditeur de code quotidien pour prototyper des interfaces, refactoriser proprement et automatiser les tâches répétitives avec l’IA.',
    url: 'https://cursor.com',
    promoCode: '',
    offerLabel: 'Offre découverte disponible',
    providerDomain: 'cursor.com',
    featured: true,
    published: true,
    order: 1,
  },
  {
    id: 'link-perplexity',
    title: 'Perplexity Pro',
    category: 'ia',
    description:
      'Moteur de recherche sourcé qui réduit par trois le temps de veille technique, documentaire et concurrentielle.',
    url: 'https://www.perplexity.ai',
    promoCode: '',
    offerLabel: 'Lien partenaire',
    providerDomain: 'perplexity.ai',
    featured: true,
    published: true,
    order: 2,
  },
  {
    id: 'link-notion',
    title: 'Notion',
    category: 'saas',
    description:
      'Mon espace central pour documenter mes projets clients, structurer ma base de connaissances et piloter mon calendrier éditorial.',
    url: 'https://www.notion.so',
    promoCode: '',
    offerLabel: 'Essai gratuit',
    providerDomain: 'notion.so',
    featured: true,
    published: true,
    order: 3,
  },
  {
    id: 'link-linear',
    title: 'Linear',
    category: 'saas',
    description:
      'Le suivi de tâches le plus rapide et le plus lisible que j’ai utilisé pour garder le cap sur des livraisons sans friction.',
    url: 'https://linear.app',
    promoCode: '',
    offerLabel: 'Gratuit jusqu’à 250 tickets',
    providerDomain: 'linear.app',
    featured: false,
    published: true,
    order: 4,
  },
  {
    id: 'link-raycast',
    title: 'Raycast',
    category: 'saas',
    description:
      'Lanceur macOS indispensable pour mes raccourcis, extraits de texte, commandes IA rapides et gestion de fenêtres.',
    url: 'https://www.raycast.com',
    promoCode: '',
    offerLabel: 'Version gratuite complète',
    providerDomain: 'raycast.com',
    featured: false,
    published: true,
    order: 5,
  },
  {
    id: 'link-vercel',
    title: 'Vercel',
    category: 'dev',
    description:
      'Hébergement et déploiement continu fiables pour mettre en ligne des portfolios, vitrines et applications web en quelques secondes.',
    url: 'https://vercel.com',
    promoCode: '',
    offerLabel: 'Plan Hobby gratuit',
    providerDomain: 'vercel.com',
    featured: false,
    published: true,
    order: 6,
  },
  {
    id: 'link-figma',
    title: 'Figma',
    category: 'creation',
    description:
      'Maquette d’interfaces, systèmes de design éditoriaux et partage fluide des prototypes avec clients et équipes techniques.',
    url: 'https://www.figma.com',
    promoCode: '',
    offerLabel: 'Offre créateur',
    providerDomain: 'figma.com',
    featured: false,
    published: true,
    order: 7,
  },
];

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'project-atlas-ia',
    title: 'Atlas des Workflows IA',
    category: 'Guide & Veille',
    year: '2026',
    summary:
      'Répertoire éditorial regroupant 40 scénarios d’automatisation IA concrets pour équipes produit et indépendants.',
    description:
      'Conception complète d’un carnet de référence en ligne documentant comment combiner modèles de langage, bases de connaissances Notion et scripts légers sans empiler les abonnements superflus. Chaque fiche détaille le coût réel, les limites constatées et un exemple prêt à dupliquer.',
    role: 'Direction éditoriale & Design',
    tools: ['Notion', 'Cursor', 'Perplexity Pro', 'Vercel'],
    externalUrl: 'https://www.notion.so',
    imageUrl: PROJECT_AI_IMAGE_PATH,
    layout: 'large',
    published: true,
    order: 1,
  },
  {
    id: 'project-systeme-saas',
    title: 'Architecture SaaS Modulaire',
    category: 'Système Produit',
    year: '2025',
    summary:
      'Refonte de l’organisation documentaire et des composants d’interface pour un studio logiciel de 12 personnes.',
    description:
      'Mise en place d’une fondation produit épurée : bibliothèque de composants documentée dans Figma, priorisation trimestrielle dans Linear et rituels de livraison courts. Résultat : un temps d’intégration divisé par deux pour les nouveaux collaborateurs.',
    role: 'Conseil produit & UI',
    tools: ['Figma', 'Linear', 'Raycast'],
    externalUrl: 'https://linear.app',
    imageUrl: PROJECT_SAAS_IMAGE_PATH,
    layout: 'compact',
    published: true,
    order: 2,
  },
  {
    id: 'project-cahiers-hebdo',
    title: 'Les Cahiers du Mardi',
    category: 'Édition & Newsletter',
    year: '2024',
    summary:
      'Publication hebdomadaire dédiée aux outils de travail sobres, à la curation tech et aux retours d’expérience terrain.',
    description:
      'Lancement et animation d’une lettre éditoriale sans bruit visuel : un format court lisible en quatre minutes, enrichi d’un index permanent d’outils testés sur la durée et d’archives consultables librement.',
    role: 'Rédaction & Curation',
    tools: ['Notion', 'Figma', 'Vercel'],
    externalUrl: 'https://www.figma.com',
    imageUrl: PROJECT_NEWSLETTER_IMAGE_PATH,
    layout: 'compact',
    published: true,
    order: 3,
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'social-youtube',
    platform: 'YouTube',
    handle: '@atelierlaurent',
    url: 'https://www.youtube.com',
    published: true,
    order: 1,
  },
  {
    id: 'social-linkedin',
    platform: 'LinkedIn',
    handle: 'in/camille-laurent',
    url: 'https://www.linkedin.com',
    published: true,
    order: 2,
  },
  {
    id: 'social-x',
    platform: 'X (Twitter)',
    handle: '@camille_atelier',
    url: 'https://x.com',
    published: true,
    order: 3,
  },
  {
    id: 'social-github',
    platform: 'GitHub',
    handle: 'github.com/atelierlaurent',
    url: 'https://github.com',
    published: true,
    order: 4,
  },
];
