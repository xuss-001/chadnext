export default {
  header: {
    changelog: "Journal des modifications",
    about: "Environ",
    login: "Se connecter",
    dashboard: "Tableau de bord",
  },
  hero: {
    top: "Présentation de",
    main: "Modèle de démarrage rapide pour votre prochain projet",
    sub: "Doté de toutes les fonctionnalités nécessaires pour commencer.",
    firstButton: "Commencer",
    tools: "Construit à l'aide d'excellents outils",
    on: "sur",
  },
  features: {
    top: "Caractéristiques",
    details:
      "Cette template comprend des fonctionnalités telles que l'authentification, les routes API, le téléchargement de fichiers et bien plus dans le répertoire App de Next.js.",
    libs: {
      nextjs:
        "Répertoire App, routage, mises en page, routes API, composants serveur, actions serveur.",
      tailwindcss:
        "Composants UI construits avec Radix UI et stylisés avec Tailwind CSS.",
      postgres:
        "Utilisation de Postgres avec Prisma ORM, hébergé sur Vercel Postgres.",
      lucia: "Authentification et autorisation avec LuciaAuth v3.",
      uploadthing:
        "Téléchargez et prévisualisez des fichiers facilement avec UploadThing.",
      reactEmail:
        "Créez des e-mails avec React Email et envoyez-les avec Resend.",
      internationalization:
        "Support d'internationalisation avec Next-International, sécurisé par typage.",
      stripe: "Recevez et traitez les paiements avec Stripe.",
      vercel: "Déploiements de production et de prévisualisation avec Vercel.",
    },
    aboutMd:
      "ChadNext inclut également une page de journal des modifications et une page À propos, construites avec ",
  },
  notFound: {
    title: "Page non trouvée!",
  },
  sidebar: {
    projects: "Projets",
    billing: "Facturation",
    settings: "Paramètres",
  },
  settings: {
    picture: "Photo",
    pictureDescription: "Cliquez sur l'avatar pour en télécharger un nouveau.",
    name: "Nom",
    email: "E-mail",
    cancel: "Annuler",
    update: "Mettre à jour",
    updating: "Mise à jour...",
    updateSuccess: "Mis à jour avec succès !",
    updateError: "Une erreur s'est produite.",
  },
  billing: {
    title: "Abonnement",
    currentPlan: "Actuellement sur le plan {plan}.",
    freeDescription:
      "Vous pouvez créer jusqu'à 3 projets. Passez au plan PRO pour des projets illimités.",
    proDescription: "Maintenant vous avez des projets illimités !",
    manageSubscription: "Gérer l'abonnement",
    upgradeToPro: "Passer au PRO",
    cancelNotice: "Votre plan sera annulé le ",
    renewNotice: "Votre plan se renouvelle le ",
    alertTitle: "ChadNext montre simplement comment utiliser Stripe dans Next.js App router. Veuillez utiliser les cartes de test de",
    alertLink: "Stripe docs",
    alertEnd: ".",
    somethingWentWrong: "Une erreur s'est produite.",
    pleaseRefresh: "Veuillez actualiser la page et réessayer.",
  },
  projects: {
    createProject: "Créer un projet",
    viewDetails: "Voir les détails du projet",
  },
  createProject: {
    title: "Créer un projet",
    nameLabel: "Nom",
    domainLabel: "Domaine",
    createButton: "Créer",
    nameRequired: "Veuillez entrer un nom de projet.",
    domainRequired: "Veuillez entrer un domaine de projet.",
    createSuccess: "Projet créé avec succès.",
    freePlanLimit: "Limite du plan gratuit atteinte. Veuillez mettre à niveau votre plan.",
    createError: "Erreur lors de la création du projet. Veuillez réessayer.",
  },
  pricing: {
    title: "Tarification",
    subtitle: "Choisissez le plan qui vous convient et commencez à construire.",
    freePlan: "Plan Gratuit",
    freeDescription: "Commencez avec les bases",
    proPlan: "Plan Pro",
    proDescription: "Débloquez des fonctionnalités puissantes",
    perMonth: "/mois",
    currentPlan: "Plan actuel",
    managePlan: "Gérer le plan",
    upgradeToPro: "Passer au Pro",
    getStarted: "Commencer",
    free: {
      projects: "Jusqu'à 3 projets",
      analytics: "Analyse de base",
      support: "Support communautaire",
      customDomains: "Domaines personnalisés",
      prioritySupport: "Support prioritaire",
    },
    pro: {
      projects: "Projets illimités",
      analytics: "Analyse avancée",
      support: "Support communautaire",
      customDomains: "Domaines personnalisés",
      prioritySupport: "Support par e-mail prioritaire",
    },
  },
} as const;
