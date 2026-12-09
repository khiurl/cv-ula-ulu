import React from 'react';
import { Check } from 'lucide-react';
import { CV_TEMPLATES, type CvTemplate } from '../shared/cvTemplates';

interface TemplateSelectorProps {
  activeTemplateId: string;
  onSelectTemplate: (template: CvTemplate) => void;
}

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  activeTemplateId,
  onSelectTemplate,
}) => {
  return (
    <section id="template" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-editorial text-2xl font-medium tracking-tight text-stone-950 text-balance">
            Pilih Template CV Siap Pakai
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Klik salah satu template untuk langsung mengisi contoh struktur ATS, lalu ubah
            teksnya sesuai datamu sendiri.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CV_TEMPLATES.map((tpl) => {
          const isSelected = tpl.id === activeTemplateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl)}
              aria-pressed={isSelected}
              className={`editorial-focus group flex flex-col justify-between border p-4 text-left transition-colors duration-150 ${
                isSelected
                  ? 'border-stone-950 bg-white'
                  : 'border-stone-200 bg-white/70 hover:border-stone-400 hover:bg-white'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs text-stone-500">{tpl.audience}</span>
                  {isSelected && (
                    <Check
                      className="h-4 w-4 shrink-0 text-stone-950"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="text-sm font-semibold leading-snug text-stone-950">
                  {tpl.name}
                </p>
                <p className="text-xs leading-relaxed text-stone-600">
                  {tpl.description}
                </p>
              </div>
              <p className="mt-3 pt-2 border-t border-stone-100 text-xs font-medium text-stone-800 whitespace-nowrap">
                {isSelected ? 'Sedang digunakan' : 'Gunakan template'}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
