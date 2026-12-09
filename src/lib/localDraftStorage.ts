import { normalizeAndValidateCvData, type CvData } from '../shared/cvSchema';
import { cloneTemplateData, getTemplateById } from '../shared/cvTemplates';

const STORAGE_KEY = 'naskahcv_local_draft_v1';

export interface LocalDraftState {
  templateId: string;
  cvData: CvData;
  updatedAt: string;
}

export function loadLocalDraft(): LocalDraftState {
  const defaultTemplate = getTemplateById('fresh-graduate');
  const fallback: LocalDraftState = {
    templateId: defaultTemplate.id,
    cvData: cloneTemplateData(defaultTemplate),
    updatedAt: new Date().toISOString(),
  };

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<LocalDraftState>;
    const validated = normalizeAndValidateCvData(parsed?.cvData);
    if (!validated.success) {
      return fallback;
    }

    return {
      templateId:
        typeof parsed.templateId === 'string' && parsed.templateId.trim()
          ? parsed.templateId
          : defaultTemplate.id,
      cvData: validated.data,
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}

export function saveLocalDraft(state: LocalDraftState): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
