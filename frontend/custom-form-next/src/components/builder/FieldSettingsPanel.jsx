"use client";
import { useEffect, useState } from 'react';

export default function FieldSettingsPanel({ field, fields = [], onChange }) {
  const [optionsInput, setOptionsInput] = useState('');
  const [rowsInput, setRowsInput] = useState('');
  const [colsInput, setColsInput] = useState('');

  useEffect(() => {
    const joined = (field?.options || [])
      .map((o) => (typeof o === 'string' ? o : ''))
      .filter(Boolean)
      .join(', ');
    setOptionsInput(joined);
    const r = (field?.matrixRows || []).map((s)=>String(s)).filter(Boolean).join(', ');
    const c = (field?.matrixColumns || []).map((s)=>String(s)).filter(Boolean).join(', ');
    setRowsInput(r);
    setColsInput(c);
  }, [field?._id]);
  if (!field)
    return (
      <aside className="bg-white shadow-sm border border-slate-200 rounded-2xl p-4 text-sm text-slate-600 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="text-3xl mb-2">⚙️</div>
          <div>Select a field to customize its settings</div>
        </div>
      </aside>
    );

  return (
    <aside className="bg-white shadow-sm border border-slate-200 rounded-2xl p-4 space-y-3 text-sm h-full overflow-y-auto">
      <div>
        <div className="text-xs text-slate-600 uppercase mb-1">Label</div>
        <input
          value={field.label}
          onChange={(e) => onChange({ label: e.target.value })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>

      <div>
        <div className="text-xs text-slate-600 uppercase mb-1">Placeholder</div>
        <input
          value={field.placeholder || ''}
          onChange={(e) => onChange({ placeholder: e.target.value })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <span>Required</span>
        <button
          onClick={() => onChange({ required: !field.required })}
          className={`w-10 h-5 rounded-full text-[10px] flex items-center px-1 ${
            field.required ? 'bg-emerald-500' : 'bg-slate-200'
          }`}
        >
          <span
            className={`h-4 w-4 bg-white rounded-full shadow transition-transform ${
              field.required ? 'translate-x-4' : 'translate-x-0'
            }`}
          ></span>
        </button>
      </div>

      {['dropdown','radio','checkbox'].includes(field.type) && (
        <div>
          <div className="text-xs text-slate-600 uppercase mb-1">Options (comma separated)</div>
          <input
            value={optionsInput}
            onChange={(e) => {
              const raw = e.target.value;
              setOptionsInput(raw);
              const parsed = raw
                .split(',')
                .map((o) => o.trim())
                .filter(Boolean);
              onChange({ options: parsed });
            }}
            placeholder="Option 1, Option 2, Option 3"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
      )}

      {field.type === 'matrix' && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="text-xs text-slate-600 uppercase mb-2">Matrix Settings</div>
          
          <div>
            <div className="text-xs text-slate-500 mb-1">Rows (comma separated)</div>
            <input
              value={rowsInput}
              onChange={(e) => {
                const raw = e.target.value;
                setRowsInput(raw);
                const parsed = raw
                  .split(',')
                  .map((r) => r.trim())
                  .filter(Boolean);
                onChange({ matrixRows: parsed });
              }}
              placeholder="Row 1, Row 2, Row 3"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="text-xs text-slate-500 mb-1">Columns (comma separated)</div>
            <input
              value={colsInput}
              onChange={(e) => {
                const raw = e.target.value;
                setColsInput(raw);
                const parsed = raw
                  .split(',')
                  .map((c) => c.trim())
                  .filter(Boolean);
                onChange({ matrixColumns: parsed });
              }}
              placeholder="Column 1, Column 2, Column 3"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {field.type === 'image_choice' && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="text-xs text-slate-600 uppercase mb-2">Image Options</div>
          <p className="text-xs text-slate-500 mb-3">Add or customize images for each option.</p>

          {(field.options || []).map((option, idx) => (
            <div key={idx} className="border border-slate-200 rounded-lg p-3 space-y-2 bg-slate-50">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Option Label</label>
                <input
                  type="text"
                  value={option.label || ''}
                  onChange={(e) => {
                    const updated = [...(field.options || [])];
                    updated[idx] = { ...updated[idx], label: e.target.value };
                    onChange({ options: updated });
                  }}
                  placeholder={`Option ${idx + 1}`}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Image</label>
                <div className="flex gap-2">
                  {option.url && (
                    <div className="h-16 w-16 rounded border border-slate-300 overflow-hidden flex-shrink-0 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={option.url} alt={option.label} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <label className="flex-1 flex items-center justify-center px-3 py-1.5 rounded border border-dashed border-slate-300 cursor-pointer hover:bg-slate-100 transition text-xs text-slate-600 font-medium">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    {option.url ? 'Change' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          const updated = [...(field.options || [])];
                          updated[idx] = { ...updated[idx], url: reader.result };
                          onChange({ options: updated });
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const updated = (field.options || []).filter((_, i) => i !== idx);
                    onChange({ options: updated });
                  }}
                  className="text-xs px-2 py-1 text-red-600 hover:bg-red-50 rounded transition"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              const newId = `opt_${Date.now()}`;
              const updated = [...(field.options || []), { id: newId, label: '', url: '' }];
              onChange({ options: updated });
            }}
            className="w-full px-3 py-2 rounded-lg border border-dashed border-slate-300 text-sm font-medium text-slate-600 hover:border-slate-400 hover:text-slate-700 transition-all"
          >
            + Add Option
          </button>
        </div>
      )}

      {field.type === 'file' && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="text-xs text-slate-600 uppercase mb-2">File Upload Settings</div>
          
          <div>
            <div className="text-xs text-slate-500 mb-1">Allowed file types</div>
            <input
              value={field.fileTypes || '.pdf,.doc,.docx,.jpg,.png'}
              onChange={(e) => onChange({ fileTypes: e.target.value })}
              placeholder=".pdf,.jpg,.png"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="text-xs text-slate-500 mb-1">Max file size (MB)</div>
            <input
              type="number"
              value={field.maxFileSize || 5}
              onChange={(e) => onChange({ maxFileSize: parseInt(e.target.value) || 5 })}
              min="1"
              max="100"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {/* Validation Rules Section */}
      <div className="space-y-2 border-t border-slate-200 pt-3">
        <div className="text-xs text-slate-600 uppercase mb-2">Validation Rules</div>

        {['short_text', 'long_text', 'email', 'number', 'date', 'phone'].includes(field.type) && (
          <>
            {['short_text', 'long_text'].includes(field.type) && (
              <>
                <div>
                  <div className="text-xs text-slate-500 mb-1">Min Length</div>
                  <input
                    type="number"
                    value={field.validation?.minLength || ''}
                    onChange={(e) => onChange({ validation: { ...(field.validation||{}), minLength: e.target.value ? parseInt(e.target.value) : undefined } })}
                    placeholder="e.g., 5"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-1">Max Length</div>
                  <input
                    type="number"
                    value={field.validation?.maxLength || ''}
                    onChange={(e) => onChange({ validation: { ...(field.validation||{}), maxLength: e.target.value ? parseInt(e.target.value) : undefined } })}
                    placeholder="e.g., 100"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
              </>
            )}

            {['number', 'date'].includes(field.type) && (
              <>
                <div>
                  <div className="text-xs text-slate-500 mb-1">Min Value</div>
                  <input
                    type="number"
                    value={field.validation?.min || ''}
                    onChange={(e) => onChange({ validation: { ...(field.validation||{}), min: e.target.value ? parseInt(e.target.value) : undefined } })}
                    placeholder={field.type === 'number' ? 'e.g., 1' : 'e.g., 2025-01-01'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-1">Max Value</div>
                  <input
                    type="number"
                    value={field.validation?.max || ''}
                    onChange={(e) => onChange({ validation: { ...(field.validation||{}), max: e.target.value ? parseInt(e.target.value) : undefined } })}
                    placeholder={field.type === 'number' ? 'e.g., 100' : 'e.g., 2025-12-31'}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </>
            )}

            <div>
              <div className="text-xs text-slate-500 mb-1">Regex Pattern (optional)</div>
              <input
                value={field.validation?.pattern || ''}
                onChange={(e) => onChange({ validation: { ...(field.validation||{}), pattern: e.target.value } })}
                placeholder="e.g., ^[A-Z][a-z]*$"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs"
              />
            </div>

            {field.validation?.pattern && (
              <div>
                <div className="text-xs text-slate-500 mb-1">Pattern Error Message</div>
                <input
                  value={field.validation?.patternErrorMessage || ''}
                  onChange={(e) => onChange({ validation: { ...(field.validation||{}), patternErrorMessage: e.target.value } })}
                  placeholder="Please enter valid format"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <div className="text-xs text-slate-500 mb-1">Required Error Message</div>
              <input
                value={field.validation?.customMessage || ''}
                onChange={(e) => onChange({ validation: { ...(field.validation||{}), customMessage: e.target.value } })}
                placeholder={`This field is required`}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </>
        )}

        {!['short_text', 'long_text', 'email', 'number', 'date', 'phone'].includes(field.type) && (
          <div className="text-xs text-slate-500 italic">Validation rules available for text, number, and date fields.</div>
        )}
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-3">
        <div>
          <div className="text-xs text-slate-600 uppercase mb-2 font-semibold">Conditional Logic</div>
          <p className="text-xs text-slate-500 mb-3">Show this field only when specific conditions are met.</p>

          {!field.logic?.showWhenFieldId ? (
            <button
              onClick={() => onChange({ logic: { showWhenFieldId: '', operator: 'equals', value: '' } })}
              className="w-full px-3 py-2 rounded-lg border border-dashed border-slate-300 text-sm font-medium text-slate-600 hover:border-slate-400 hover:text-slate-700 transition-all"
            >
              + Add Condition
            </button>
          ) : (
            <div className="bg-blue-50 rounded-lg p-3 space-y-2 border border-blue-200">
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1">When field:</div>
                <select 
                  value={field.logic?.showWhenFieldId || ''} 
                  onChange={(e) => onChange({ logic: { ...(field.logic||{}), showWhenFieldId: e.target.value } })} 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">-- Select field --</option>
                  {fields.filter(f => f._id !== field._id).map(f => (
                    <option key={f._id} value={f._id}>{f.label || f.type}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-1">Condition:</div>
                <select 
                  value={field.logic?.operator || 'equals'} 
                  onChange={(e) => onChange({ logic: { ...(field.logic||{}), operator: e.target.value } })} 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="equals">equals</option>
                  <option value="not_equals">does not equal</option>
                  <option value="contains">contains</option>
                </select>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-1">Value:</div>
                <input 
                  value={field.logic?.value || ''} 
                  onChange={(e) => onChange({ logic: { ...(field.logic||{}), value: e.target.value } })} 
                  placeholder="Enter value to match" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button 
                  onClick={() => onChange({ logic: null })} 
                  className="flex-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-sm font-medium transition-all"
                >
                  Remove
                </button>
              </div>

              {field.logic?.showWhenFieldId && (
                <div className="text-xs bg-white rounded px-2 py-1 text-slate-600 mt-2 border border-blue-100">
                  📋 This field will show when <strong>{fields.find(f => f._id === field.logic.showWhenFieldId)?.label}</strong> {field.logic?.operator === 'equals' ? 'is' : field.logic?.operator === 'not_equals' ? 'is not' : 'contains'} "<strong>{field.logic?.value}</strong>"
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
