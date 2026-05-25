import { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Edit2,
  Copy,
  Trash2,
  ChevronDown,
  ChevronRight,
  Save,
  X,
  Star,
  StarOff,
  GripVertical,
  HelpCircle,
  Lightbulb,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  BookOpen,
} from 'lucide-react';
import { HHEDocumentTemplate, HHETemplateSectionInstruction } from '../types';

export default function TemplateSettings() {
  const [templates, setTemplates] = useState<HHEDocumentTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<HHEDocumentTemplate | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateType, setNewTemplateType] = useState<'long_form' | 'short_form' | 'expedited' | 'custom'>('custom');

  // Fetch templates on mount
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const response = await fetch('/api/templates/all');
      const data = await response.json();
      if (data.success) {
        setTemplates(data.data);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (template: HHEDocumentTemplate) => {
    setSelectedTemplate(template);
    setIsCreatingNew(false);
    setEditingSection(null);
    // Expand all sections by default
    setExpandedSections(new Set(template.sections.map(s => s.sectionKey)));
  };

  const handleCreateTemplate = async () => {
    if (!newTemplateName.trim()) return;
    
    const newTemplate: Partial<HHEDocumentTemplate> = {
      name: newTemplateName,
      type: newTemplateType,
      description: '',
      applicableProductFamilies: ['All'],
      isActive: true,
      isDefault: false,
      createdBy: 'current-user',
      sections: []
    };

    try {
      const response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTemplate),
      });
      const data = await response.json();
      if (data.success) {
        setTemplates([...templates, data.data]);
        setSelectedTemplate(data.data);
        setIsCreatingNew(false);
        setNewTemplateName('');
      }
    } catch (error) {
      console.error('Error creating template:', error);
    }
  };

  const handleDuplicateTemplate = async (template: HHEDocumentTemplate) => {
    try {
      const response = await fetch(`/api/templates/${template.id}/duplicate`, {
        method: 'POST',
      });
      const data = await response.json();
      if (data.success) {
        setTemplates([...templates, data.data]);
        setSelectedTemplate(data.data);
      }
    } catch (error) {
      console.error('Error duplicating template:', error);
    }
  };

  const handleDeleteTemplate = async (template: HHEDocumentTemplate) => {
    if (!confirm(`Are you sure you want to delete "${template.name}"?`)) return;
    
    try {
      const response = await fetch(`/api/templates/${template.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        setTemplates(templates.filter(t => t.id !== template.id));
        if (selectedTemplate?.id === template.id) {
          setSelectedTemplate(null);
        }
      }
    } catch (error) {
      console.error('Error deleting template:', error);
    }
  };

  const handleSetDefault = async (template: HHEDocumentTemplate) => {
    try {
      const response = await fetch(`/api/templates/${template.id}/set-default`, {
        method: 'POST',
      });
      const data = await response.json();
      if (data.success) {
        setTemplates(templates.map(t => ({
          ...t,
          isDefault: t.type === template.type ? t.id === template.id : t.isDefault
        })));
        setSelectedTemplate(data.data);
      }
    } catch (error) {
      console.error('Error setting default:', error);
    }
  };

  const handleSaveTemplate = async () => {
    if (!selectedTemplate) return;
    
    setSaving(true);
    try {
      const response = await fetch(`/api/templates/${selectedTemplate.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedTemplate),
      });
      const data = await response.json();
      if (data.success) {
        setTemplates(templates.map(t => t.id === selectedTemplate.id ? data.data : t));
        setSelectedTemplate(data.data);
      }
    } catch (error) {
      console.error('Error saving template:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSection = () => {
    if (!selectedTemplate) return;
    
    const newSection: HHETemplateSectionInstruction = {
      sectionKey: `section_${Date.now()}`,
      sectionTitle: 'New Section',
      order: selectedTemplate.sections.length + 1,
      isRequired: true,
      isEnabled: true,
      instructions: '',
      guidingQuestions: [],
      requiredFields: [],
    };
    
    setSelectedTemplate({
      ...selectedTemplate,
      sections: [...selectedTemplate.sections, newSection]
    });
    setEditingSection(newSection.sectionKey);
    setExpandedSections(new Set([...expandedSections, newSection.sectionKey]));
  };

  const handleUpdateSection = (sectionKey: string, updates: Partial<HHETemplateSectionInstruction>) => {
    if (!selectedTemplate) return;
    
    setSelectedTemplate({
      ...selectedTemplate,
      sections: selectedTemplate.sections.map(s => 
        s.sectionKey === sectionKey ? { ...s, ...updates } : s
      )
    });
  };

  const handleDeleteSection = (sectionKey: string) => {
    if (!selectedTemplate) return;
    if (!confirm('Are you sure you want to delete this section?')) return;
    
    setSelectedTemplate({
      ...selectedTemplate,
      sections: selectedTemplate.sections
        .filter(s => s.sectionKey !== sectionKey)
        .map((s, idx) => ({ ...s, order: idx + 1 }))
    });
    setEditingSection(null);
  };

  const toggleSectionExpanded = (sectionKey: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionKey)) {
      newExpanded.delete(sectionKey);
    } else {
      newExpanded.add(sectionKey);
    }
    setExpandedSections(newExpanded);
  };

  const getTemplateTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      long_form: 'Long Form',
      short_form: 'Short Form',
      expedited: 'Expedited',
      custom: 'Custom'
    };
    return labels[type] || type;
  };

  const getTemplateTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      long_form: 'bg-blue-100 text-blue-800',
      short_form: 'bg-green-100 text-green-800',
      expedited: 'bg-amber-100 text-amber-800',
      custom: 'bg-purple-100 text-purple-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <a href="/settings" className="text-gray-500 hover:text-gray-700">
              <ArrowLeft className="w-5 h-5" />
            </a>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">HHE Document Templates</h1>
              <p className="text-sm text-gray-500 mt-1">
                Configure section instructions and guidelines for different HHE document types
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCreatingNew(true)}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Template
          </button>
        </div>
      </div>

      <div className="flex h-[calc(100vh-140px)]">
        {/* Template List Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Available Templates</h2>
            
            {/* Create New Template Form */}
            {isCreatingNew && (
              <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Create New Template</h3>
                <input
                  type="text"
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="Template name..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <select
                  value={newTemplateType}
                  onChange={(e) => setNewTemplateType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="long_form">Long Form HHE</option>
                  <option value="short_form">Short Form HHE</option>
                  <option value="expedited">Expedited HHE</option>
                  <option value="custom">Custom</option>
                </select>
                <div className="flex space-x-2">
                  <button
                    onClick={handleCreateTemplate}
                    disabled={!newTemplateName.trim()}
                    className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Create
                  </button>
                  <button
                    onClick={() => {
                      setIsCreatingNew(false);
                      setNewTemplateName('');
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Template List */}
            <div className="space-y-2">
              {templates.filter(t => t.isActive).map((template) => (
                <div
                  key={template.id}
                  onClick={() => handleSelectTemplate(template)}
                  className={`p-3 rounded-lg cursor-pointer transition-all ${
                    selectedTemplate?.id === template.id
                      ? 'bg-red-50 border-2 border-red-500'
                      : 'bg-gray-50 border border-gray-200 hover:border-red-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <span className="font-medium text-gray-900 truncate">{template.name}</span>
                        {template.isDefault && (
                          <Star className="w-4 h-4 text-amber-500 flex-shrink-0" />
                        )}
                      </div>
                      <div className="mt-1 flex items-center space-x-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getTemplateTypeColor(template.type)}`}>
                          {getTemplateTypeLabel(template.type)}
                        </span>
                        <span className="text-xs text-gray-500">
                          {template.sections.length} sections
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 ml-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateTemplate(template);
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600"
                        title="Duplicate"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      {!template.isDefault && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTemplate(template);
                          }}
                          className="p-1 text-gray-400 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Template Editor */}
        <div className="flex-1 overflow-y-auto">
          {selectedTemplate ? (
            <div className="p-6">
              {/* Template Header */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={selectedTemplate.name}
                      onChange={(e) => setSelectedTemplate({ ...selectedTemplate, name: e.target.value })}
                      className="text-xl font-bold text-gray-900 border-none focus:ring-0 p-0 w-full"
                    />
                    <textarea
                      value={selectedTemplate.description}
                      onChange={(e) => setSelectedTemplate({ ...selectedTemplate, description: e.target.value })}
                      placeholder="Add template description..."
                      className="mt-2 text-sm text-gray-600 border-none focus:ring-0 p-0 w-full resize-none"
                      rows={2}
                    />
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {!selectedTemplate.isDefault && (
                      <button
                        onClick={() => handleSetDefault(selectedTemplate)}
                        className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-amber-600 border border-gray-200 rounded-lg hover:border-amber-300 transition-colors"
                        title="Set as default"
                      >
                        <StarOff className="w-4 h-4 mr-1" />
                        Set Default
                      </button>
                    )}
                    <button
                      onClick={handleSaveTemplate}
                      disabled={saving}
                      className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center space-x-4 pt-4 border-t border-gray-100">
                  <div>
                    <label className="text-xs font-medium text-gray-500">Type</label>
                    <div className={`mt-1 text-sm px-3 py-1 rounded-full ${getTemplateTypeColor(selectedTemplate.type)}`}>
                      {getTemplateTypeLabel(selectedTemplate.type)}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500">Version</label>
                    <div className="mt-1 text-sm text-gray-900">{selectedTemplate.version}</div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500">Sections</label>
                    <div className="mt-1 text-sm text-gray-900">{selectedTemplate.sections.length} sections</div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500">Status</label>
                    <div className="mt-1 flex items-center text-sm">
                      {selectedTemplate.isDefault ? (
                        <span className="flex items-center text-amber-600">
                          <Star className="w-4 h-4 mr-1" /> Default
                        </span>
                      ) : (
                        <span className="text-gray-500">Active</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sections List */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">Section Instructions</h2>
                  <button
                    onClick={handleAddSection}
                    className="flex items-center px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Section
                  </button>
                </div>

                <div className="divide-y divide-gray-100">
                  {selectedTemplate.sections
                    .sort((a, b) => a.order - b.order)
                    .map((section) => (
                      <div key={section.sectionKey} className={`group ${editingSection === section.sectionKey ? 'ring-2 ring-blue-400 ring-inset' : ''}`}>
                        {/* Section Header */}
                        <div
                          onClick={() => toggleSectionExpanded(section.sectionKey)}
                          className={`flex items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors ${editingSection === section.sectionKey ? 'bg-blue-50' : ''}`}
                        >
                          <GripVertical className="w-4 h-4 text-gray-300 mr-3 cursor-grab" />
                          <button className="mr-3">
                            {expandedSections.has(section.sectionKey) ? (
                              <ChevronDown className="w-5 h-5 text-gray-500" />
                            ) : (
                              <ChevronRight className="w-5 h-5 text-gray-500" />
                            )}
                          </button>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="w-6 h-6 bg-red-100 text-red-600 rounded-full text-xs flex items-center justify-center font-medium">
                                {section.order}
                              </span>
                              <span className="font-medium text-gray-900">{section.sectionTitle}</span>
                              {section.isRequired && (
                                <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded-full">Required</span>
                              )}
                              {!section.isEnabled && (
                                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">Disabled</span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{section.instructions}</p>
                          </div>
                          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingSection(section.sectionKey);
                                setExpandedSections(new Set([...expandedSections, section.sectionKey]));
                              }}
                              className="p-1.5 text-gray-400 hover:text-blue-600"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSection(section.sectionKey);
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Section Content (Expanded) */}
                        {expandedSections.has(section.sectionKey) && (
                          <div className="px-6 pb-6 bg-gray-50 border-t border-gray-100">
                            <div className="ml-12 pt-4 space-y-4">
                              {/* Section Title */}
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                  Section Title
                                </label>
                                <input
                                  type="text"
                                  value={section.sectionTitle}
                                  onChange={(e) => handleUpdateSection(section.sectionKey, { sectionTitle: e.target.value })}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                />
                              </div>

                              {/* Instructions */}
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                                  <BookOpen className="w-4 h-4 mr-1 text-blue-500" />
                                  Instructions
                                </label>
                                <textarea
                                  value={section.instructions}
                                  onChange={(e) => handleUpdateSection(section.sectionKey, { instructions: e.target.value })}
                                  rows={3}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                  placeholder="Provide clear instructions for completing this section..."
                                />
                              </div>

                              {/* Guiding Questions */}
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                                  <HelpCircle className="w-4 h-4 mr-1 text-purple-500" />
                                  Guiding Questions
                                </label>
                                <div className="space-y-2">
                                  {section.guidingQuestions.map((question, idx) => (
                                    <div key={idx} className="flex items-start space-x-2">
                                      <span className="text-gray-400 text-sm mt-2">{idx + 1}.</span>
                                      <input
                                        type="text"
                                        value={question}
                                        onChange={(e) => {
                                          const newQuestions = [...section.guidingQuestions];
                                          newQuestions[idx] = e.target.value;
                                          handleUpdateSection(section.sectionKey, { guidingQuestions: newQuestions });
                                        }}
                                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                      />
                                      <button
                                        onClick={() => {
                                          const newQuestions = section.guidingQuestions.filter((_, i) => i !== idx);
                                          handleUpdateSection(section.sectionKey, { guidingQuestions: newQuestions });
                                        }}
                                        className="p-2 text-gray-400 hover:text-red-600"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    onClick={() => {
                                      handleUpdateSection(section.sectionKey, {
                                        guidingQuestions: [...section.guidingQuestions, '']
                                      });
                                    }}
                                    className="flex items-center text-sm text-red-600 hover:text-red-700"
                                  >
                                    <Plus className="w-4 h-4 mr-1" />
                                    Add Question
                                  </button>
                                </div>
                              </div>

                              {/* AI Prompt Guidance */}
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                                  <Lightbulb className="w-4 h-4 mr-1 text-amber-500" />
                                  AI Prompt Guidance
                                </label>
                                <textarea
                                  value={section.aiPromptGuidance || ''}
                                  onChange={(e) => handleUpdateSection(section.sectionKey, { aiPromptGuidance: e.target.value })}
                                  rows={2}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                  placeholder="Instructions for AI when generating content for this section..."
                                />
                              </div>

                              {/* Examples */}
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                                  <CheckCircle className="w-4 h-4 mr-1 text-green-500" />
                                  Examples (Optional)
                                </label>
                                <textarea
                                  value={section.examples || ''}
                                  onChange={(e) => handleUpdateSection(section.sectionKey, { examples: e.target.value })}
                                  rows={2}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                  placeholder="Provide example content to guide users..."
                                />
                              </div>

                              {/* Settings Row */}
                              <div className="flex items-center space-x-6 pt-2 border-t border-gray-200">
                                <label className="flex items-center space-x-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={section.isRequired}
                                    onChange={(e) => handleUpdateSection(section.sectionKey, { isRequired: e.target.checked })}
                                    className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                                  />
                                  <span className="text-sm text-gray-700">Required Section</span>
                                </label>
                                <label className="flex items-center space-x-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={section.isEnabled}
                                    onChange={(e) => handleUpdateSection(section.sectionKey, { isEnabled: e.target.checked })}
                                    className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                                  />
                                  <span className="text-sm text-gray-700">Enabled</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                </div>

                {selectedTemplate.sections.length === 0 && (
                  <div className="px-6 py-12 text-center">
                    <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No sections defined yet.</p>
                    <button
                      onClick={handleAddSection}
                      className="mt-3 text-sm text-red-600 hover:text-red-700"
                    >
                      Add your first section
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Template</h3>
                <p className="text-gray-500 mb-4">Choose a template from the sidebar to view and edit its sections.</p>
                <button
                  onClick={() => setIsCreatingNew(true)}
                  className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Template
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
