import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { HHEDocument, HHESections } from '../types';

const API_BASE = '/api/documents';

// Fetch all documents
export function useDocuments() {
  return useQuery({
    queryKey: ['documents'],
    queryFn: async (): Promise<HHEDocument[]> => {
      const res = await fetch(API_BASE);
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data.data;
    },
  });
}

// Fetch single document
export function useDocument(id: string | undefined) {
  return useQuery({
    queryKey: ['document', id],
    queryFn: async (): Promise<HHEDocument> => {
      if (!id) throw new Error('Document ID required');
      const res = await fetch(`${API_BASE}/${id}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data.data;
    },
    enabled: !!id,
  });
}

// Create document
export function useCreateDocument() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (escalationId: string): Promise<HHEDocument> => {
      const res = await fetch(`${API_BASE}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ escalationId }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['escalations'] });
    },
  });
}

// Update document
export function useUpdateDocument() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<HHEDocument> }): Promise<HHEDocument> => {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['document', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}

// Update section
export function useUpdateSection() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      documentId, 
      sectionKey, 
      content 
    }: { 
      documentId: string; 
      sectionKey: keyof HHESections; 
      content: string 
    }): Promise<void> => {
      const res = await fetch(`${API_BASE}/${documentId}/sections/${sectionKey}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['document', variables.documentId] });
    },
  });
}

// Submit for review
export function useSubmitForReview() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (documentId: string): Promise<void> => {
      const res = await fetch(`${API_BASE}/${documentId}/submit`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
    },
    onSuccess: (_, documentId) => {
      queryClient.invalidateQueries({ queryKey: ['document', documentId] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['approval-queue'] });
    },
  });
}

// Regenerate section with AI
export function useRegenerateSection() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      documentId, 
      sectionKey, 
      instructions 
    }: { 
      documentId: string; 
      sectionKey: keyof HHESections; 
      instructions?: string 
    }): Promise<string> => {
      const res = await fetch('/api/copilot/regenerate-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, sectionKey, instructions }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data.content;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['document', variables.documentId] });
    },
  });
}
