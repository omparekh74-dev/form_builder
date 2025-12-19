"use client";
import AppLayout from '../../../../../components/layout/AppLayout';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { formApi as responsesApi } from '../../../../../api/formApi';

export default function ResponseDetailPage(){
  const router = useRouter();
  const { formId, id } = router.query; // id is response id
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formFields, setFormFields] = useState([]);

  useEffect(()=>{
    if(!formId || !id) return;
    setLoading(true);
    Promise.all([
      responsesApi.getResponses(formId),
      responsesApi.getForm(formId)
    ])
      .then(([resResponses, resForm]) => {
        const data = resResponses.data;
        const responses = Array.isArray(data) ? data : (data?.responses || []);
        const found = responses.find(r => String(r._id) === String(id));
        setResponse(found || null);
        const fields = Array.isArray(resForm?.data?.fields) ? resForm.data.fields : (Array.isArray(data?.form?.fields) ? data.form.fields : []);
        setFormFields(fields);
      })
      .catch((e)=>{
        console.error('Error loading response detail', e);
        setResponse(null);
      })
      .finally(()=>setLoading(false));
  },[formId, id]);

  const renderAnswerValue = (fieldMeta, value) => {
    const type = fieldMeta?.type;
    if (type === 'checkbox' && Array.isArray(value)) {
      if (value.length === 0) return <span className="text-slate-400 text-sm">—</span>;
      return (
        <div className="flex flex-wrap gap-1.5">
          {value.map((opt) => (
            <span key={opt} className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs">
              {opt}
            </span>
          ))}
        </div>
      );
    }

    if (type === 'file') {
      if (!value) return <span className="text-slate-400 text-sm">No file</span>;
      const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
      const filesBase = apiBase.replace(/\/api$/, '');
      const href = typeof value === 'string' && (/^https?:\/\//.test(value) ? value : `${filesBase}/uploads/${value.replace(/^\//, '')}`);
      const fileName = (typeof value === 'string' && value.split('/').pop()) || 'Download file';
      return (
        <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 underline">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          {fileName}
        </a>
      );
    }

    if (type === 'matrix' && value && typeof value === 'object') {
      const rows = fieldMeta?.matrixRows || [];
      const cols = fieldMeta?.matrixColumns || [];
      return (
        <div className="overflow-x-auto">
          <table className="text-sm border border-slate-200 rounded-md overflow-hidden">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left text-slate-600 border-b border-slate-200"></th>
                {cols.map((c, ci) => (
                  <th key={ci} className="px-3 py-2 text-left text-slate-600 border-b border-slate-200">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="even:bg-slate-50/40">
                  <td className="px-3 py-2 font-medium text-slate-700 border-b border-slate-100">{r}</td>
                  {cols.map((_, ci) => {
                    const checked = !!value[`${ri}-${ci}`];
                    return (
                      <td key={ci} className="px-3 py-2 border-b border-slate-100">
                        {checked ? (
                          <span className="inline-flex items-center text-emerald-600">✔</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (type === 'signature' && typeof value === 'string' && value.startsWith('data:')) {
      return (
        <div className="border border-slate-200 rounded-md p-2 inline-block bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Signature" className="max-h-40" />
        </div>
      );
    }

    if (type === 'image_choice') {
      if (!value) return <span className="text-slate-400 text-sm">Not selected</span>;
      const selectedOption = (fieldMeta?.options || []).find((opt) => opt && opt.id === value);
      if (!selectedOption) return <span className="text-slate-400 text-sm">—</span>;
      return (
        <div className="flex items-center gap-3">
          {selectedOption.url && (
            <div className="h-20 w-20 rounded border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selectedOption.url} alt={selectedOption.label} className="h-full w-full object-cover" />
            </div>
          )}
          <span className="font-medium text-slate-900">{selectedOption.label || value}</span>
        </div>
      );
    }

    if (Array.isArray(value)) {
      return <span>{value.join(', ')}</span>;
    }

    if (value && typeof value === 'object') {
      return (
        <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs overflow-x-auto">
          {JSON.stringify(value, null, 2)}
        </pre>
      );
    }

    return <p className="whitespace-pre-wrap">{String(value ?? '')}</p>;
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push(`/app/forms/responses/${formId}`)}
            className="inline-flex items-center text-sm text-slate-600 hover:text-slate-900 mb-4 transition"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Responses
          </button>
          <h1 className="text-3xl font-bold text-slate-900">Response Details</h1>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
              <p className="mt-3 text-sm text-slate-600">Loading response...</p>
            </div>
          </div>
        ) : !response ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
            <svg className="w-12 h-12 mx-auto text-slate-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-slate-600 font-medium">Response not found</p>
            <p className="text-sm text-slate-500 mt-1">This response may have been deleted or does not exist.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Submission Info Card */}
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl border border-indigo-100 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-900 uppercase tracking-wide">Submitted</p>
                  <p className="text-lg font-bold text-indigo-900">
                    {new Date(response.createdAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Response Answers */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4">
                <h2 className="text-lg font-semibold text-slate-900">Form Responses</h2>
                <p className="text-sm text-slate-600 mt-1">All submitted field values</p>
              </div>
              <div className="divide-y divide-slate-100">
                {response.answers?.map((a, idx) => {
                  const fieldMeta = formFields.find((f) => String(f._id || f.id) === String(a.fieldId));
                  const label = fieldMeta?.label || `Field ${idx + 1}`;
                  const hint = null; // no placeholder hint
                  return (
                  <div key={a.fieldId || idx} className="px-6 py-5 hover:bg-slate-50 transition">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                        <span className="text-xs font-bold text-slate-600">{idx + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 mb-0.5">{label}</p>
                        {/* hint intentionally removed */}
                        <div className="text-base text-slate-700 break-words">
                          {renderAnswerValue(fieldMeta, a.value)}
                        </div>
                      </div>
                    </div>
                  </div>
                )})}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
