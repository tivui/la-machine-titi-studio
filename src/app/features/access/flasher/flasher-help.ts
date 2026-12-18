// Messages d'aide du parcours FlashOnly (logique pure, testée dans flasher-help.spec.ts).

export type BrowserSupport = 'ok' | 'mobile' | 'insecure' | 'unsupported';

/**
 * Le flash USB exige Web Serial (Chrome / Edge sur ordinateur) dans un contexte sécurisé.
 * Sur téléphone, Chrome Android n'expose pas les ports USB filaires (Bluetooth uniquement) :
 * on l'annonce clairement même si `navigator.serial` existe.
 */
export function browserSupport(opts: { hasSerial: boolean; isSecure: boolean; isMobile: boolean }): BrowserSupport {
  if (opts.isMobile)   return 'mobile';
  if (!opts.isSecure)  return 'insecure';
  if (!opts.hasSerial) return 'unsupported';
  return 'ok';
}

export interface HelpMessage {
  title: string;
  steps: string[];
  detail?: string;
}

export const BROWSER_HELP: Record<Exclude<BrowserSupport, 'ok'>, HelpMessage> = {
  mobile: {
    title: 'Le flash se fait depuis un ordinateur',
    steps: [
      'Sur téléphone, le navigateur ne peut pas encore communiquer avec la boîte par câble USB.',
      'Ouvrez cette page sur un ordinateur (Windows, macOS ou Linux) avec Google Chrome ou Microsoft Edge.',
    ],
  },
  insecure: {
    title: 'Connexion non sécurisée',
    steps: ['Ouvrez l\'application via son adresse en « https:// » : le navigateur bloque l\'accès USB sinon.'],
  },
  unsupported: {
    title: 'Navigateur non compatible',
    steps: [
      'Le flash USB fonctionne uniquement avec Google Chrome ou Microsoft Edge, sur ordinateur.',
      'Firefox et Safari ne savent pas encore communiquer avec un port USB série.',
      'Ouvrez cette même adresse dans Chrome ou Edge, puis reconnectez-vous.',
    ],
  },
};

/** Fenêtre de choix du port fermée sans sélection (souvent : liste vide). */
export const NO_PORT_HELP: HelpMessage = {
  title: 'Aucun port sélectionné',
  steps: [
    'Si la liste était vide : utilisez un câble USB-C « données » (un câble de charge seule ne suffit pas), branché directement sur l\'ordinateur.',
    'Si la boîte n\'apparaît toujours pas : maintenez le bouton BOOT, branchez le câble, puis relâchez.',
    'Choisissez ensuite le port nommé « USB JTAG/serial debug unit » (ou « COM… » sous Windows).',
  ],
};

/** Traduit une erreur de flash en message compréhensible avec les actions à entreprendre. */
export function describeFlashError(err: unknown): HelpMessage {
  const name    = (err as { name?: string } | null)?.name ?? '';
  const message = err instanceof Error ? err.message : String((err as { message?: unknown } | null)?.message ?? err ?? '');

  if (name === 'NotFoundError') return NO_PORT_HELP;

  if (name === 'InvalidStateError' || name === 'NetworkError' || /already open|failed to open/i.test(message)) {
    return {
      title: 'Le port USB est déjà utilisé',
      steps: [
        'Fermez les autres onglets ou logiciels qui utilisent la boîte (moniteur série, outil de flash…).',
        'Débranchez puis rebranchez le câble, puis relancez le flash.',
      ],
      detail: message,
    };
  }

  if (/HTTP (401|403)|AccessDenied|not authorized|unauthorized/i.test(message)) {
    return {
      title: 'Accès à l\'image refusé',
      steps: [
        'Votre compte n\'a pas accès à ce fichier. Déconnectez-vous puis reconnectez-vous.',
        'Si le problème persiste, contactez la personne qui gère La Machititine.',
      ],
      detail: message,
    };
  }

  if (/HTTP \d{3}|failed to fetch|networkerror|load failed/i.test(message)) {
    return {
      title: 'Téléchargement de l\'image impossible',
      steps: ['Vérifiez votre connexion Internet, puis relancez le flash.'],
      detail: message,
    };
  }

  if (/connect|timed? ?out|sync|no serial data|chip/i.test(message)) {
    return {
      title: 'La boîte ne répond pas',
      steps: [
        'Vérifiez que le câble est bien un câble « données », branché directement sur l\'ordinateur.',
        'Passez la boîte en mode flash : maintenez BOOT, branchez (ou appuyez sur RESET), puis relâchez.',
        'Relancez le flash et choisissez à nouveau le port.',
      ],
      detail: message,
    };
  }

  return {
    title: 'Le flash a échoué',
    steps: [
      'Débranchez puis rebranchez la boîte, puis relancez le flash.',
      'Si l\'erreur se répète, notez le message ci-dessous et transmettez-le à la personne qui gère La Machititine.',
    ],
    detail: message || undefined,
  };
}
