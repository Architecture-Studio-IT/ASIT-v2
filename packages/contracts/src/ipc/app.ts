import { z } from 'zod';

/** Canaux IPC du desktop : `<domaine>:<action>`, liste fermée. */
export const IPC_CHANNELS = {
  appGetVersion: 'app:get-version',
} as const;

export const appVersionSchema = z.object({ version: z.string().min(1) });

export type AppVersion = z.infer<typeof appVersionSchema>;

/** Surface exposée au renderer par le preload (`window.asitDesktop`). */
export interface AsitDesktopBridge {
  getVersion(): Promise<AppVersion>;
}
