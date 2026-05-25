// Word Editor Component - Embedded Word document viewing and editing
import { useState, useEffect, useRef } from 'react';
import { X, Download, Upload, FileText, Edit3, Eye, Save, RefreshCw } from 'lucide-react';
import { HHEDocument } from '../types';
import { generateWordDocument, downloadWordDocument } from '../services/wordExportService';
import mammoth from 'mammoth';

interface WordEditorProps {
  document: HHEDocument;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (updatedContent: string) => void;
}

export default function WordEditor({ document, isOpen, onClose, onSave }: WordEditorProps) {
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate Word document preview on open
  useEffect(() => {
    if (isOpen && document) {
      generatePreview();
    }
  }, [isOpen, document]);

  const generatePreview = async () => {
    setIsLoading(true);
    try {
      // Generate the Word document
      const blob = await generateWordDocument(document);

      // Convert to HTML for preview using mammoth
      const arrayBuffer = await blob.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      setContent(result.value);
    } catch (error) {
      console.error('Failed to generate preview:', error);
      // Fallback: show raw HTML content from sections
      const fallbackContent = generateFallbackContent(document);
      setContent(fallbackContent);
    }
    setIsLoading(false);
  };

  const generateFallbackContent = (doc: HHEDocument): string => {
    let html = `<h1 style="color: #EB1700;">${doc.title}</h1>`;
    html += `<p><strong>Document Number:</strong> ${doc.documentNumber}</p>`;
    html += `<p><strong>Status:</strong> ${doc.status}</p>`;
    html += '<hr/>';

    const sectionTitles: Record<string, string> = {
      issueDescription: 'Issue Description',
      clinicalContext: 'Clinical Context',
      relevantClinicalFacts: 'Relevant Clinical Facts',
      contraindications: 'Contraindications',
      cautionsAndWarnings: 'Cautions and Warnings',
      directClinicalConsequences: 'Direct Clinical Consequences',
      indirectClinicalConsequences: 'Indirect Clinical Consequences',
      clinicalFactFinding: 'Clinical Fact Finding',
      harmAnalysis: 'Harm Analysis',
      medicalJudgment: 'Medical Judgment',
      publicHealthImpact: 'Public Health Impact',
      conclusion: 'Conclusion',
    };

    Object.entries(doc.sections).forEach(([key, section]) => {
      if (section?.content) {
        const title = sectionTitles[key] || key;
        html += `<h2 style="color: #EB1700; border-bottom: 2px solid #EB1700; padding-bottom: 8px;">${title}</h2>`;
        html += section.content;
        html += '<br/>';
      }
    });

    return html;
  };

  const handleDownload = async () => {
    try {
      await downloadWordDocument(document);
    } catch (error) {
      console.error('Failed to download:', error);
      alert('Failed to download document.');
    }
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      setContent(result.value);
      setMode('edit');
    } catch (error) {
      console.error('Failed to parse Word file:', error);
      alert('Failed to read Word file. Please ensure it is a valid .docx file.');
    }
    setIsLoading(false);
  };

  const handleSaveChanges = async () => {
    if (editorRef.current && onSave) {
      setIsSaving(true);
      try {
        const updatedContent = editorRef.current.innerHTML;
        onSave(updatedContent);
        setMode('view');
      } catch (error) {
        console.error('Failed to save:', error);
      }
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-[90vw] h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-3">
            <FileText className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Word Document Editor</h2>
              <p className="text-sm text-gray-500">{document.title}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Mode Toggle */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setMode('view')}
                className={`flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  mode === 'view' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Eye className="w-4 h-4 mr-1.5" />
                View
              </button>
              <button
                onClick={() => setMode('edit')}
                className={`flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  mode === 'edit' ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Edit3 className="w-4 h-4 mr-1.5" />
                Edit
              </button>
            </div>

            {/* Upload Word File */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".docx"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Upload className="w-4 h-4 mr-2" />
              Import
            </button>

            {/* Download */}
            <button
              onClick={handleDownload}
              className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Download .docx
            </button>

            {/* Save (in edit mode) */}
            {mode === 'edit' && onSave && (
              <button
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="flex items-center px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {isSaving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Changes
              </button>
            )}

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-gray-100 p-6">
          <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg min-h-full">
            {isLoading ? (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
                  <p className="text-gray-600">Generating document preview...</p>
                </div>
              </div>
            ) : mode === 'view' ? (
              <div 
                className="p-8 prose max-w-none hhe-content word-preview"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            ) : (
              <div
                ref={editorRef}
                contentEditable
                className="p-8 prose max-w-none hhe-content word-editor min-h-[calc(90vh-200px)] focus:outline-none"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {mode === 'edit' ? (
              'Click anywhere in the document to edit. Changes are saved when you click "Save Changes".'
            ) : (
              'Switch to Edit mode to make changes to the document.'
            )}
          </p>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <span>Document ID: {document.documentNumber}</span>
            <span>•</span>
            <span>Status: {document.status}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
