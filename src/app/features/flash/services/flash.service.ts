import { Injectable } from '@angular/core';
import { getUrl } from 'aws-amplify/storage';
import { ESPLoader, Transport } from 'esptool-js';

export interface FlashProgress { pct: number; message: string; }

/** Flash d'une image firmware complète (offset 0) via Web Serial — partagé desktop / mobile. */
@Injectable({ providedIn: 'root' })
export class FlashService {
  readonly isWebSerialSupported = typeof navigator !== 'undefined' && 'serial' in navigator;

  /**
   * Demande le port, télécharge l'image depuis S3 et la flashe.
   * Rejette avec `NotFoundError` si l'utilisateur ferme le sélecteur de port.
   * `onStage('flashing')` est appelé quand la connexion à la puce commence.
   */
  async flash(
    s3Key: string,
    onProgress: (p: FlashProgress) => void,
    onStage: (stage: 'flashing') => void = () => {},
  ): Promise<void> {
    onProgress({ pct: 0, message: 'Sélection du port série…' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const port = await (navigator as any).serial.requestPort() as any;

    onProgress({ pct: 5, message: 'Téléchargement du firmware depuis S3…' });
    const { url } = await getUrl({ path: s3Key });
    const response = await fetch(url.toString());
    if (!response.ok) throw new Error(`Téléchargement échoué : HTTP ${response.status}`);
    const buffer = new Uint8Array(await response.arrayBuffer());

    onStage('flashing');
    onProgress({ pct: 15, message: 'Connexion à La Machine (RST + IO0)…' });

    const transport = new Transport(port, true);
    try {
      const loader = new ESPLoader({
        transport,
        baudrate: 921600,
        terminal: {
          clean:     ()  => {},
          writeLine: (s) => console.log('[esptool]', s),
          write:     ()  => {},
        },
        debugLogging: false,
      });

      await loader.main();
      onProgress({ pct: 20, message: 'Puce détectée — écriture du firmware…' });

      // Image complète : bootloader + partitions + AtomVM + la_machine + sons
      await loader.writeFlash({
        fileArray:  [{ data: buffer, address: 0x0 }],
        flashSize:  'keep',
        flashMode:  'keep',
        flashFreq:  'keep',
        eraseAll:   false,
        compress:   true,
        reportProgress: (_fileIdx, written, total) =>
          onProgress({
            pct: 20 + Math.round((written / total) * 75),
            message: `Écriture… ${Math.round(written / total * 100)}%`,
          }),
      });

      onProgress({ pct: 97, message: 'Redémarrage de La Machine…' });
      await loader.after('hard_reset');
      onProgress({ pct: 100, message: 'Firmware flashé avec succès !' });
    } finally {
      await transport.disconnect().catch(() => {});
    }
  }
}
