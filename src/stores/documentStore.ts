import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HHEDocument } from '../types';

interface DocumentState {
  // Current document being edited
  currentDocument: HHEDocument | null;
  setCurrentDocument: (doc: HHEDocument | null) => void;
  
  // Draft documents
  drafts: HHEDocument[];
  addDraft: (doc: HHEDocument) => void;
  updateDraft: (id: string, updates: Partial<HHEDocument>) => void;
  removeDraft: (id: string) => void;
  
  // UI state
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  
  // Active section for editing
  activeSection: string | null;
  setActiveSection: (section: string | null) => void;
  
  // Comments panel visibility
  showComments: boolean;
  toggleComments: () => void;
  
  // Generation progress
  generationProgress: {
    isGenerating: boolean;
    currentAgent: string;
    progress: number;
    message: string;
  };
  setGenerationProgress: (progress: Partial<DocumentState['generationProgress']>) => void;
  resetGenerationProgress: () => void;
}

export const useDocumentStore = create<DocumentState>()(
  persist(
    (set) => ({
      // Current document
      currentDocument: null,
      setCurrentDocument: (doc) => set({ currentDocument: doc }),
      
      // Drafts
      drafts: [],
      addDraft: (doc) => set((state) => ({ 
        drafts: [...state.drafts, doc] 
      })),
      updateDraft: (id, updates) => set((state) => ({
        drafts: state.drafts.map((d) => 
          d.id === id ? { ...d, ...updates } : d
        ),
      })),
      removeDraft: (id) => set((state) => ({
        drafts: state.drafts.filter((d) => d.id !== id),
      })),
      
      // UI state
      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ 
        sidebarCollapsed: !state.sidebarCollapsed 
      })),
      
      activeSection: 'issueDescription',
      setActiveSection: (section) => set({ activeSection: section }),
      
      showComments: true,
      toggleComments: () => set((state) => ({ 
        showComments: !state.showComments 
      })),
      
      // Generation progress
      generationProgress: {
        isGenerating: false,
        currentAgent: '',
        progress: 0,
        message: '',
      },
      setGenerationProgress: (progress) => set((state) => ({
        generationProgress: { ...state.generationProgress, ...progress },
      })),
      resetGenerationProgress: () => set({
        generationProgress: {
          isGenerating: false,
          currentAgent: '',
          progress: 0,
          message: '',
        },
      }),
    }),
    {
      name: 'hhe-document-store',
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        showComments: state.showComments,
      }),
    }
  )
);

// Helper hooks
export const useCurrentDocument = () => useDocumentStore((state) => state.currentDocument);
export const useGenerationProgress = () => useDocumentStore((state) => state.generationProgress);
