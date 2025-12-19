"use client";
import { useRouter } from 'next/router';
import AppLayout from '../../../../components/layout/AppLayout';
import FormBuilder from '../../../../components/builder/FormBuilder';
import PreviewPanel from '../../../../components/builder/PreviewPanel';
import GoogleSheetsIntegration from '../../../../components/forms/GoogleSheetsIntegration';
import { useEffect, useState, useRef } from 'react';
import { formApi } from '../../../../api/formApi';
import { useAuthStore } from '../../../../store/authStore';

export default function FormBuilderPage() {
  const router = useRouter();
  const { id } = router.query;
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSheetsModalOpen, setIsSheetsModalOpen] = useState(false);
  const statusTimer = useRef(null);
  const isMounted = useRef(false);

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      if (id === 'new') {
        setForm({
          title: 'Untitled form',
          subtitle: '',
          description: '',
          date: '',
          time: '',
          location: '',
          organizerName: '',
          organizerEmail: '',
          organizerPhone: '',
          logo: '',
          customDetails: [],
          fields: [],
          settings: { isPublic: true },
        });
        return;
      }

      try {
        const { data } = await formApi.getForm(id);
        setForm({
          logo: data.logo || '',
          ...data,
        });
      } catch (error) {
        console.error('Error loading form:', error);
      }
    };

    load();
  }, [id]);

  // mark mounted
  useEffect(() => {
    isMounted.current = true;
    return () => (isMounted.current = false);
  }, []);

  // autosave disabled: saving is manual via Save button

  const handleSave = async () => {
    if (!form) return;
    setSaving(true);
    setStatus('');
    try {
      if (id && id !== 'new') {
        const { data } = await formApi.updateForm(id, form);
        setForm(data);
      } else {
        const { data } = await formApi.createForm(form);
        // replace URL with new id so future saves update
        router.replace(`/app/forms/builder/${data._id}`);
        setForm(data);
      }
      setStatus('Form saved');
      // clear previous timer
                  <button
                    onClick={() => setForm({
                      ...form,
                      customDetails: [
                        { label: 'Speaker Name', value: '', type: 'Short Text' },
                        { label: 'Duration', value: '', type: 'Short Text' },
                        { label: 'Eligibility', value: '', type: 'Short Text' },
                      ],
                    })}
                    className="px-3 py-2 rounded-full border bg-slate-50 hover:bg-slate-100"
                  >
                    Reset to defaults
                  </button>
      if (statusTimer.current) clearTimeout(statusTimer.current);
      statusTimer.current = setTimeout(() => setStatus(''), 2000);
    } catch (error) {
      console.error('Error saving form:', error);
    } finally {
      setSaving(false);
    }
  };

  // shared save used by autosave and step navigation
  const doSave = async () => {
    if (!form) return false;
    if (saving) return false; // avoid concurrent saves
    setSaving(true);
    setStatus('Saving…');
    try {
      if (id && id !== 'new' && form._id) {
        const { data } = await formApi.updateForm(form._id || id, form);
        setForm(data);
      } else {
        const { data } = await formApi.createForm(form);
        router.replace(`/app/forms/builder/${data._id}`);
        setForm(data);
      }
      setStatus('Saved');
      if (statusTimer.current) clearTimeout(statusTimer.current);
      statusTimer.current = setTimeout(() => setStatus(''), 2000);
      return true;
    } catch (e) {
      console.error('Autosave error', e);
      setStatus('Save failed');
      return false;
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    return () => {
      if (statusTimer.current) clearTimeout(statusTimer.current);
    };
  }, []);

  if (!form) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <p className="text-sm text-slate-600">Loading form...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="h-full flex flex-col gap-4">
        <div className="flex items-center justify-end flex-shrink-0">
          {status && <span className="text-sm font-medium text-emerald-600">{status}</span>}
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-4 flex-shrink-0">
          <StepperItem index={1} label="Form Details" active={step===1} onClick={() => setStep(1)} />
          <div className="h-px bg-slate-200 flex-1" />
          <StepperItem index={2} label="Design Form" active={step===2} onClick={() => setStep(2)} />
          <div className="h-px bg-slate-200 flex-1" />
          <StepperItem index={3} label="Preview & Publish" active={step===3} onClick={() => setStep(3)} />
        </div>

        <div className="bg-white/90 border border-slate-200 rounded-2xl flex-1 min-h-0 overflow-hidden flex flex-col">
          {step === 1 && (
            <div className="space-y-4 overflow-y-auto p-6">
              <h2 className="text-lg font-semibold">Step 1: Form / Event Details</h2>
              <p className="text-sm text-slate-600">Add details about why the form exists. </p>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm text-slate-600">Form Title / Event Name</label>
                  <input value={form.title || ''} onChange={(e) => setForm({...form, title: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl" />
                  {errors.title && <div className="text-xs text-red-500 mt-1">{errors.title}</div>}
                </div>
                <div>
                  <label className="text-sm text-slate-600">Short Subtitle (optional)</label>
                  <input value={form.subtitle || ''} onChange={(e) => setForm({...form, subtitle: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl" />
                </div>
              </div>

              {/* Logo upload */}
              <div className="grid gap-4 md:grid-cols-2 items-start">
                <div>
                  <label className="text-sm text-slate-600">Logo (optional)</label>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-16 w-16 rounded-xl border border-dashed border-slate-300 flex items-center justify-center bg-slate-50 overflow-hidden">
                      {form.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={form.logo} alt="Logo preview" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xs text-slate-500">No logo</span>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-3 py-2 rounded-lg border bg-white cursor-pointer hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12v6m0-6l-3 3m3-3l3 3m0-10h-1a3 3 0 01-6 0H9m6 0h3m-3 0H9" />
                        </svg>
                        Choose logo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setForm({ ...form, logo: reader.result });
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {form.logo && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, logo: '' })}
                          className="text-xs text-red-500 hover:text-red-600"
                        >
                          Remove logo
                        </button>
                      )}
                      <span className="text-[11px] text-slate-500">PNG/JPG/SVG, up to ~1 MB recommended</span>
                    </div>
                  </div>
                </div>
                <div />
              </div>

              <div>
                <label className="text-sm text-slate-600">Description / Purpose</label>
                <textarea value={form.description || ''} onChange={(e) => setForm({...form, description: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl" rows={4} />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="text-sm text-slate-600">Date</label>
                  <input type="date" value={form.date || ''} onChange={(e) => setForm({...form, date: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl cursor-pointer" style={{ colorScheme: 'light' }} />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Time</label>
                  <input type="time" value={form.time || ''} onChange={(e) => setForm({...form, time: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl cursor-pointer" style={{ colorScheme: 'light' }} />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Location / Mode</label>
                  <input value={form.location || ''} onChange={(e) => setForm({...form, location: e.target.value})} placeholder="Online / Office / City, etc." className="mt-2 w-full px-3 py-2 border rounded-xl" />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm text-slate-600">Organizer Name</label>
                  <input value={form.organizerName || ''} onChange={(e) => setForm({...form, organizerName: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl" />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Organizer Email</label>
                  <input value={form.organizerEmail || ''} onChange={(e) => setForm({...form, organizerEmail: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl" />
                </div>
              </div>

              <div>
                <label className="text-sm text-slate-600">Organizer Phone (optional)</label>
                <input type="tel" value={form.organizerPhone || ''} onChange={(e) => setForm({...form, organizerPhone: e.target.value})} className="mt-2 w-full px-3 py-2 border rounded-xl" />
              </div>

              <div>
                  <h4 className="font-semibold">Additional Details (custom)</h4>
                <p className="text-sm text-slate-500 mb-2">Use this section to add more structured details about the event/purpose (e.g., Speaker Name, Duration, Eligibility, Logo, etc.).</p>

                {(form.customDetails || []).map((d, idx) => (
                  <div key={idx} className="space-y-3 mb-3 border border-slate-200 rounded-lg p-3 bg-white">
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">Detail Label</label>
                        <input
                          value={d.label || ''}
                          onChange={(e) => {
                            const next = [...form.customDetails];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setForm({ ...form, customDetails: next });
                          }}
                          placeholder={d.label ? '' : 'e.g., Speaker, Duration, Logo, Email'}
                          className="w-full px-3 py-2 border rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">Field Type</label>
                        <div className="relative group">
                          <select
                            value={d.type || 'Short Text'}
                            onChange={(e) => {
                              const next = [...form.customDetails];
                              next[idx] = { ...next[idx], type: e.target.value };
                              setForm({ ...form, customDetails: next });
                            }}
                            className="w-full appearance-none pr-10 px-3 py-2 border rounded-xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                          >
                            {['Short Text', 'Email', 'Number', 'Long Text'].map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                          <svg aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-900 mb-2">Value</label>
                      {d.type === 'Long Text' ? (
                        <textarea
                          value={d.value || ''}
                          onChange={(e) => {
                            const next = [...form.customDetails];
                            next[idx] = { ...next[idx], value: e.target.value };
                            setForm({ ...form, customDetails: next });
                          }}
                          placeholder={d.value ? '' : 'e.g., Detailed info about the agenda, speakers, etc.'}
                          className="w-full px-3 py-2 border rounded-xl"
                          rows={4}
                        />
                      ) : (
                        <input
                          type={d.type === 'Email' ? 'email' : d.type === 'Number' ? 'number' : 'text'}
                          value={d.value || ''}
                          onChange={(e) => {
                            const next = [...form.customDetails];
                            next[idx] = { ...next[idx], value: e.target.value };
                            setForm({ ...form, customDetails: next });
                          }}
                          placeholder={d.value ? '' : (d.type === 'Email' ? 'e.g., organizer@example.com' : d.type === 'Number' ? 'e.g., 100, 50, 2, etc.' : 'e.g., Speaker lineup, 2 hours, Online, etc.')}
                          className="w-full px-3 py-2 border rounded-xl"
                        />
                      )}
                    </div>

                    <div className="flex justify-end">
                      <button
                        onClick={() => {
                          const next = form.customDetails.filter((_, i) => i !== idx);
                          setForm({ ...form, customDetails: next });
                        }}
                        className="px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                <div className="mt-2">
                  <button
                    onClick={() => setForm({
                      ...form,
                      customDetails: [...(form.customDetails || []), { label: '', value: '', type: 'Short Text' }],
                    })}
                    className="px-3 py-2 rounded-full border"
                  >
                    + Add Detail
                  </button>
                </div>
              </div>

              <div className="mt-6 flex justify-between">
                <div />
                <div>
                  <button
                    onClick={async () => {
                      const errs = {};
                      if (!form.title || !form.title.trim()) errs.title = 'Title is required';
                      setErrors(errs);
                      if (Object.keys(errs).length > 0) return;
                      const ok = await doSave();
                      if (ok) setStep(2);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white"
                  >
                    Next →
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <div>
                  <h2 className="text-lg font-semibold">Step 2: Design Response Form</h2>
                  <p className="text-sm text-slate-600 mt-1">Define what information you want from participants. </p>
                </div>
                <button
                  onClick={() => setIsPreviewOpen(true)}
                  className="px-4 py-2 rounded-lg border border-indigo-600 text-indigo-600 hover:bg-indigo-50 font-medium flex items-center gap-2"
                >
                  <span>👁️</span>
                  Preview Form
                </button>
              </div>
              <div className="flex-1 min-h-0"><FormBuilder initialForm={form} onChange={setForm} /></div>
              <div className="mt-4 pt-4 border-t flex justify-between flex-shrink-0">
                <button onClick={() => setStep(1)} className="px-4 py-2 rounded-xl border">← Back</button>
                <button
                  onClick={async () => {
                    const ok = await doSave();
                    if (ok) setStep(3);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white"
                >
                  Next →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="overflow-y-auto p-6">
              <h2 className="text-lg font-semibold mb-2">Step 3: Preview & Publish</h2>
              <p className="text-sm text-slate-600 mb-4">This is how your form will look. </p>
              <div className="border rounded-xl p-4 mb-4 bg-white">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-xl">{form.title || 'Form / Event Title'}</h3>
                    <p className="text-sm text-slate-500">{form.description || 'Fill Step 1 to see the event details preview here.'}</p>
                  </div>
                  {form.logo && (
                    <div className="h-16 w-16 rounded-lg overflow-hidden ml-4 flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.logo} alt="Logo" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
                <div className="mt-4">
                  <button className="px-4 py-2 rounded-full bg-indigo-600 text-white">Register / Participate</button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 items-start">
                <div className="space-y-3 border rounded-lg p-4 bg-slate-50">
                  <h3 className="font-semibold text-sm">Email Notifications</h3>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="notify_toggle"
                      checked={!!form.settings?.notifyOnSubmission}
                      onChange={async (e) => {
                        const newForm = {...form};
                        if (e.target.checked && !form.settings?.notificationEmail && user?.email) {
                          // Auto-fill with user's email when checkbox is enabled
                          newForm.settings = {...form.settings, notifyOnSubmission: true, notificationEmail: user.email};
                        } else {
                          newForm.settings = {...form.settings, notifyOnSubmission: e.target.checked};
                        }
                        setForm(newForm);
                        
                        // Auto-save immediately
                        try {
                          setSaving(true);
                          const { data } = await formApi.updateForm(form._id, newForm);
                          setForm(data);
                          setStatus('✓ Settings saved');
                          setTimeout(() => setStatus(''), 2000);
                        } catch (error) {
                          console.error('Error saving settings:', error);
                          setStatus('Error saving');
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <label htmlFor="notify_toggle" className="text-sm cursor-pointer">Notify me when form is submitted</label>
                  </div>

                  {form.settings?.notifyOnSubmission && (
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1">Send notifications to:</label>
                      <input
                        type="email"
                        value={form.settings?.notificationEmail || ''}
                        onChange={(e) => setForm({...form, settings: {...form.settings, notificationEmail: e.target.value}})}
                        placeholder={user?.email || "your@email.com"}
                        className="w-full px-3 py-2 border rounded text-sm"
                      />
                      {user?.email && (
                        <p className="text-xs text-slate-500 mt-1">Default: {user.email}</p>
                      )}
                      <p className="text-xs text-slate-500 mt-1">You'll receive an email each time someone submits the form.</p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={!!form.settings?.isPublic} onChange={(e) => setForm({...form, settings: {...form.settings, isPublic: e.target.checked}})} />
                    <span className="text-sm">Make form public</span>
                  </label>
                  <p className="text-sm text-slate-500 mt-2">When published, anyone with the link can view and submit this form.</p>
                </div>
              </div>

              {form._id ? (
                <div className="space-y-4 mt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Integrations</h3>
                      <p className="text-sm text-slate-600">Connect automations that run after each submission.</p>
                    </div>
                    <div className="text-xs text-slate-500">Triggers: Google Sheets</div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-1">
                    <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-slate-900">Google Sheets</h4>
                          <p className="text-sm text-slate-600">Append responses, with token refresh & header row.</p>
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          onClick={() => setIsSheetsModalOpen(true)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                        >
                          Manage Sheets
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded mt-6">
                  Save the form first to configure integrations.
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded mt-6">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-600">Share link</div>
                  <div className="text-xs text-slate-400">Copy to clipboard</div>
                </div>
                <div className="mt-2 flex gap-2">
                  <input readOnly value={form._id ? `${typeof window !== 'undefined' ? window.location.origin : ''}/public/${form._id}` : ''} className="flex-1 px-3 py-2 border rounded" />
                  <button onClick={() => {
                    const url = form._id ? `${typeof window !== 'undefined' ? window.location.origin : ''}/public/${form._id}` : '';
                    if (!url) return;
                    navigator.clipboard?.writeText(url).then(()=> alert('Link copied'));
                  }} className="px-3 py-2 rounded bg-indigo-600 text-white">Copy</button>
                </div>
                <div className="mt-2 text-xs text-slate-500">Public URL: <code className="break-all">{form._id ? `${typeof window !== 'undefined' ? window.location.origin : ''}/public/${form._id}` : '-'}</code></div>
              </div>

              <div className="mt-6 flex justify-between">
                <button onClick={() => setStep(2)} className="px-4 py-2 rounded-xl border">← Back</button>
                <button 
                  onClick={async () => {
                    setSaving(true);
                    setStatus('Saving…');
                    try {
                      const { data } = await formApi.updateForm(form._id, form);
                      setForm(data);
                      setStatus('Form saved ✓');
                      setTimeout(() => setStatus(''), 2000);
                    } catch (error) {
                      console.error('Error saving form:', error);
                      setStatus('Error saving form');
                    } finally {
                      setSaving(false);
                    }
                  }}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Integration Modals */}
      {form?._id && (
        <>
          <GoogleSheetsIntegration
            formId={form._id}
            isOpen={isSheetsModalOpen}
            onClose={() => setIsSheetsModalOpen(false)}
          />
        </>
      )}

      {/* Preview Panel */}
      <PreviewPanel
        form={form}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />
    </AppLayout>
  );
}

function StepButton({ children, active, onClick }) {
  return (
    <button onClick={onClick} className={`px-3 py-2 rounded-full text-sm ${active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
      {children}
    </button>
  );
}

function StepperItem({ index, label, active, onClick }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3">
      <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold ${active ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
        {index}
      </div>
      <div className={`text-sm ${active ? 'text-[var(--text)] font-medium' : 'text-slate-500'}`}>{label}</div>
    </button>
  );
}
