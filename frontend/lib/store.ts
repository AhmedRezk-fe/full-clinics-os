import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemeName = 'clade-blue' | 'clinical-green' | 'teal' | 'purple' | 'high-contrast' | 'brand';

interface UiState {
  // Every theme has a Dark + Light variant, generated from the same color.
  themeName: ThemeName;
  themeMode: ThemeMode;
  sidebarOpen: boolean;
  setTheme: (name: ThemeName, mode: ThemeMode) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  themeName: 'clade-blue',
  // R1 redesign: LIGHT is the showcase default (the approved prototype is
  // light-only). Dark stays fully working via the toggle.
  themeMode: 'light',
  sidebarOpen: true,
  setTheme: (themeName, themeMode) => set({ themeName, themeMode }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));

interface InboxState {
  selectedConversationId: string | null;
  selectConversation: (id: string | null) => void;
}

export const useInboxStore = create<InboxState>()((set) => ({
  selectedConversationId: null,
  selectConversation: (selectedConversationId) => set({ selectedConversationId }),
}));
