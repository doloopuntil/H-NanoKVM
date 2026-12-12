import { http } from '@/lib/http.ts';

export type FirewallMode = 'baseline' | 'moderate' | 'restricted' | 'paranoid';

export type FirewallStatus = {
  config: {
    mode: FirewallMode;
    publicHttps: boolean;
  };
  effectiveMode: FirewallMode;
  moderateActive: boolean;
  restrictedActive: boolean;
  paranoidActive: boolean;
  webrtcBlocked: boolean;
  paranoidAvailable: boolean;
  confirmationRequired: boolean;
  httpsEnabled: boolean;
  httpsPort: number;
  backend: {
    nft: FirewallTool;
  };
  rules: string;
  message: string;
};

export type FirewallTool = {
  installed: boolean;
  detail: string;
};

export function getStatus() {
  return http.get('/api/system/firewall');
}

export function setMode(mode: FirewallMode) {
  return http.post('/api/system/firewall', { mode });
}

export function setPublicHttps(publicHttps: boolean) {
  return http.post('/api/system/firewall', { publicHttps });
}

export function confirmPending() {
  return http.post('/api/system/firewall/confirm');
}
