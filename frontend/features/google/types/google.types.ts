// Google (Business Profile + Reserve readiness) types — mirror the
// Backend models. No live Google API call is made anywhere.
export type GoogleConnectionStatus = 'DISCONNECTED' | 'CONNECTED_MANUAL' | 'ERROR';
export interface GoogleConnection {
  id: string; branchId: string; status: GoogleConnectionStatus;
  profileName?: string | null; placeId?: string | null; accountEmail?: string | null;
  address?: string | null; phone?: string | null; hours?: Record<string, string> | null;
  connectedAt?: string | null; lastSyncAt?: string | null; lastSyncError?: string | null;
}
export type GoogleSyncStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'NOT_CONNECTED';
export interface NapFieldResult { field: string; branch: string | null; profile: string | null; state: 'MATCH' | 'MISMATCH' | 'NOT_SET'; match: boolean }
export interface GoogleSyncRun {
  id: string; branchId: string; connectionId: string; status: GoogleSyncStatus;
  fieldResults?: NapFieldResult[] | null; note?: string | null; createdAt: string;
  connection?: { branchId: string; profileName?: string | null };
}
export interface GoogleReview {
  id: string; branchId: string; connectionId?: string | null; reviewerName: string; rating: number;
  text?: string | null; reviewDate?: string | null; replyDraft?: string | null; repliedAt?: string | null; createdAt: string;
}
export interface ConnectStatus {
  tenantId: string; branchId: string; configured: boolean; status: 'READY_TO_CONNECT' | 'PENDING_CONFIG';
  oauthUrl: string | null; note: string;
}
export interface ReadinessItem { key: string; label: string; passed: boolean; detail: string }
export interface ReserveReadiness {
  branchId: string; slug?: string | null; bookingDeepLink: string | null;
  nap: NapFieldResult[]; items: ReadinessItem[]; ready: boolean; note: string;
}
