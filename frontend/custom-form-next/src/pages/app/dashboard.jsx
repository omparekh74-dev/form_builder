"use client";
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { formApi } from '../../api/formApi';
import { templateApi } from '../../api/templateApi';
import { useAuthStore } from '../../store/authStore';

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [forms, setForms] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [error, setError] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isCreatingForm, setIsCreatingForm] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const FEATURED_TEMPLATES = [
    { 
      _id: "tpl1", 
      title: "Workshop Registration", 
      description: "Collect attendee details for your upcoming workshop or seminar.", 
      category: "Events",
      fields: [
        { _id: "f1", type: "short_text", label: "Full Name", required: true, placeholder: "Enter your full name", order: 0 },
        { _id: "f2", type: "email", label: "Email Address", required: true, placeholder: "your.email@example.com", order: 1 },
        { _id: "f3", type: "short_text", label: "Phone Number", required: false, placeholder: "+1 (555) 000-0000", order: 2 },
        { _id: "f4", type: "short_text", label: "Company/Organization", required: false, placeholder: "Your company name", order: 3 },
        { _id: "f5", type: "dropdown", label: "Dietary Requirements", required: false, options: ["None", "Vegetarian", "Vegan", "Gluten-Free", "Other"], order: 4 },
        { _id: "f6", type: "radio", label: "Preferred Session", required: true, options: ["Morning Session", "Afternoon Session"], order: 5 },
        { _id: "f7", type: "long_text", label: "Additional Comments", required: false, placeholder: "Any questions or special requirements?", order: 6 }
      ]
    },
    { 
      _id: "tpl2", 
      title: "Job Application", 
      description: "Standard job application form with resume upload section.", 
      category: "HR",
      fields: [
        { _id: "f1", type: "short_text", label: "Full Name", required: true, placeholder: "Enter your full name", order: 0 },
        { _id: "f2", type: "email", label: "Email Address", required: true, placeholder: "your.email@example.com", order: 1 },
        { _id: "f3", type: "short_text", label: "Phone Number", required: true, placeholder: "+1 (555) 000-0000", order: 2 },
        { _id: "f4", type: "short_text", label: "Position Applied For", required: true, placeholder: "e.g., Software Engineer", order: 3 },
        { _id: "f5", type: "dropdown", label: "Years of Experience", required: true, options: ["0-1 years", "1-3 years", "3-5 years", "5-10 years", "10+ years"], order: 4 },
        { _id: "f6", type: "file", label: "Upload Resume", required: true, placeholder: "PDF or DOC file", order: 5 },
        { _id: "f7", type: "long_text", label: "Cover Letter", required: false, placeholder: "Tell us why you're a great fit...", order: 6 },
        { _id: "f8", type: "date", label: "Available Start Date", required: true, order: 7 }
      ]
    },
    { 
      _id: "tpl3", 
      title: "Customer Feedback", 
      description: "Gather insights from your customers about your product.", 
      category: "Feedback",
      fields: [
        { _id: "f1", type: "short_text", label: "Name", required: false, placeholder: "Your name (optional)", order: 0 },
        { _id: "f2", type: "email", label: "Email", required: true, placeholder: "your.email@example.com", order: 1 },
        { _id: "f3", type: "short_text", label: "Product/Service Used", required: true, placeholder: "Which product did you use?", order: 2 },
        { _id: "f4", type: "radio", label: "Overall Rating", required: true, options: ["Poor", "Fair", "Good", "Very Good", "Excellent"], order: 3 },
        { _id: "f5", type: "radio", label: "Would you recommend us?", required: true, options: ["Yes", "No", "Maybe"], order: 4 },
        { _id: "f6", type: "long_text", label: "Your Feedback", required: true, placeholder: "Share your experience with us...", order: 5 },
        { _id: "f7", type: "long_text", label: "Suggestions for Improvement", required: false, placeholder: "What could we do better?", order: 6 }
      ]
    },
  ];

  useEffect(() => {
    const loadData = async () => {
      try {
        setError(null);
        const { data: formsData } = await formApi.getMyForms();
        // Sort by most recent (updatedAt) and take top 6
        const sortedForms = (formsData || []).sort((a, b) => 
          new Date(b.updatedAt) - new Date(a.updatedAt)
        );
        setForms(sortedForms);
        setTemplates(FEATURED_TEMPLATES);
      } catch (err) {
        console.error('Error loading forms:', err);
        if (err.response?.status === 429) {
          setError('You\'ve made too many requests. Please wait a moment and try again.');
        } else {
          setError('Failed to load forms. Please refresh the page.');
        }
        setForms([]);
      }
    };

    loadData();
  }, []);

  const handleUseTemplate = async (template) => {
    setIsCreatingForm(true);
    try {
      const newForm = {
        title: template.title,
        description: template.description,
        fields: template.fields || [],
        settings: { isPublic: true },
      };
      const { data: createdForm } = await formApi.createForm(newForm);
      router.push(`/app/forms/builder/${createdForm._id}`);
    } catch (err) {
      console.error('Error creating form from template:', err);
      setError('Failed to create form from template');
    } finally {
      setIsCreatingForm(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fadeIn">
        {/* User Greeting */}
        <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-700 rounded-xl p-5 md:p-8 text-white shadow-xl">
          <div className="max-w-3xl">
            <h1 className="text-xl md:text-3xl font-bold mb-2">
              {getGreeting()}, {user?.name || 'there'}! 👋
            </h1>
            <p className="text-sm md:text-base text-indigo-100">
              Ready to create and manage your forms. Your dashboard awaits.
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start justify-between gap-3 shadow-sm">
            <div className="flex items-start gap-3 flex-1">
              <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-red-800 font-medium">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="text-xs text-red-600 hover:text-red-700 font-medium mt-1 underline"
                >
                  Refresh page
                </button>
              </div>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-red-600 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Get Started Section */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-[var(--text)]">Get Started</h2>
            <Link
              href="/app/templates"
              className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-700 gap-1"
            >
              View all templates
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
            {/* Start from Scratch Card */}
            <Link
              href="/app/forms/builder/new"
              className="group border-2 border-dashed border-slate-300 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:border-indigo-500 hover:bg-indigo-50 transition-all duration-300 cursor-pointer"
            >
              <div className="h-14 w-14 rounded-full bg-slate-100 group-hover:bg-indigo-100 flex items-center justify-center mb-4 transition-colors">
                <svg className="w-7 h-7 text-slate-600 group-hover:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Start from Scratch</h3>
              <p className="text-sm text-slate-600">Build a completely custom form</p>
            </Link>

            {/* Template Cards */}
            {templates.slice(0, 3).map((template) => {
              const borderColors = {
                'EVENTS': 'border-t-red-500',
                'HR': 'border-t-green-500',
                'FEEDBACK': 'border-t-purple-500'
              };
              const borderColor = borderColors[template.category] || 'border-t-indigo-500';
              
              return (
                <div
                  key={template._id}
                  className={`relative group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 border-t-4 ${borderColor}`}
                >
                  {/* Template Content */}
                  <div className="p-6">
                    <div className="mb-3">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{template.category}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">{template.title}</h3>
                    <p className="text-sm text-slate-600">{template.description}</p>
                  </div>

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
                    <button
                      onClick={() => {
                        setSelectedTemplate(template);
                        setIsTemplateModalOpen(true);
                      }}
                      className="px-4 py-2 bg-white text-slate-900 rounded-lg font-medium text-sm hover:bg-slate-100 transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Preview
                    </button>
                    <button
                      onClick={() => handleUseTemplate(template)}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium text-sm hover:bg-indigo-700 transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Use Template
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        <div className="text-[var(--text)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
            <h2 className="text-xl font-semibold text-[var(--text)]">
              Recent Forms
            </h2>
            <Link
              href="/app/forms"
              className="text-sm text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition-colors"
            >
              View all
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          {forms.length === 0 ? (
            <div className="text-center py-12">
              <div className="h-20 w-20 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-700 mb-2">No forms yet</h3>
              <p className="text-sm text-slate-600 mb-6">
                Create your first form to get started
              </p>
              <Link
                href="/app/forms/builder/new"
                className="btn-primary btn-accent inline-flex"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="white" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Form
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {forms.slice(0, 6).map((f) => {
                const categoryMap = {
                  'Workshop Registration': 'Events',
                  'Job Application': 'HR',
                  'Customer Feedback': 'Feedback',
                  'College Admission': 'Education',
                  'Event RSVP': 'Events',
                  'Contact Us': 'General',
                };
                const category = categoryMap[f.title] || 'OTHER';
                return (
                  <div
                    key={f._id}
                    className="p-6 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all group flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="text-xs uppercase text-slate-500 font-medium">{category}</div>
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500/20 to-emerald-500/20 flex items-center justify-center border border-slate-200">
                        <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                    </div>
                    <div className="mb-4 flex-1">
                      <h3 className="font-semibold text-[var(--text)] mb-1 group-hover:text-indigo-500 transition-colors">{f.title}</h3>
                      <p className="text-sm text-slate-600">{f.description || 'Add a description to your form'}</p>
                    </div>
                    <div className="flex items-center justify-between text-sm text-slate-600 mb-4 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3" />
                        </svg>
                        Updated {new Date(f.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/app/forms/responses/${f._id}`}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 transition-all text-center"
                      >
                        Results
                      </Link>
                      <Link
                        href={`/app/forms/builder/${f._id}`}
                        className="flex-1 px-3 py-2 rounded-xl bg-indigo-500/10 text-indigo-600 border border-indigo-200 text-sm font-medium hover:bg-indigo-500/20 transition-all text-center"
                      >
                        Edit Form
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Template Preview Modal */}
        {isTemplateModalOpen && selectedTemplate && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-auto shadow-2xl">
              {/* Modal Header */}
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[var(--text)]">{selectedTemplate.title}</h2>
                  <p className="text-sm text-slate-600 mt-1">{selectedTemplate.category}</p>
                </div>
                <button
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="text-slate-500 hover:text-slate-700 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-slate-700 mb-2">Description</h3>
                  <p className="text-slate-600">{selectedTemplate.description}</p>
                </div>

                {selectedTemplate.fields && selectedTemplate.fields.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-3">Form Fields ({selectedTemplate.fields.length})</h3>
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                      {selectedTemplate.fields.map((field, idx) => (
                        <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2 flex-1">
                              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-500/10 flex items-center justify-center text-xs font-semibold text-indigo-600">
                                {idx + 1}
                              </div>
                              <div className="flex-1">
                                <h4 className="text-sm font-semibold text-slate-900">{field.label}</h4>
                              </div>
                            </div>
                            {field.required && (
                              <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded font-medium ml-2">Required</span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 ml-8">
                            <span className="text-xs text-slate-600 bg-white px-2 py-1 rounded border border-slate-200">
                              {field.type ? field.type.replace(/_/g, ' ').toUpperCase() : 'Text'}
                            </span>
                            {field.placeholder && (
                              <span className="text-xs text-slate-500 italic">
                                Placeholder: "{field.placeholder}"
                              </span>
                            )}
                          </div>
                          {field.options && field.options.length > 0 && (
                            <div className="ml-8 mt-2">
                              <p className="text-xs text-slate-600 font-medium mb-1">Options:</p>
                              <div className="flex flex-wrap gap-1">
                                {field.options.map((option, optIdx) => (
                                  <span key={optIdx} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-200">
                                    {option}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-3">
                <button
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-[var(--text)] font-medium hover:bg-slate-100 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleUseTemplate(selectedTemplate);
                    setIsTemplateModalOpen(false);
                  }}
                  disabled={isCreatingForm}
                  className="px-4 py-2 rounded-xl bg-indigo-500 text-white font-medium hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                >
                  {isCreatingForm ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Creating...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Use Template
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
