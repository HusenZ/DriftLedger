import { AppError } from './errors.mjs';

const statuses = new Set(['draft', 'active', 'retired']);
const confidences = new Set(['low', 'medium', 'high']);

function text(value, field, { required = true, max = 10000 } = {}) {
  if (value === undefined || value === null || value === '') {
    if (!required) return '';
    throw new AppError(400, 'VALIDATION_ERROR', `${field} is required.`, { field });
  }
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `${field} must be a non-empty string.`, { field });
  }
  if (value.length > max) throw new AppError(400, 'VALIDATION_ERROR', `${field} is too long.`, { field, max });
  return value.trim();
}

function list(value, field, mapper) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new AppError(400, 'VALIDATION_ERROR', `${field} must be an array.`, { field });
  return value.map((item, index) => mapper(item, `${field}[${index}]`));
}

export function validateDecision(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new AppError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object.');
  const result = {};
  const fields = ['title', 'context', 'chosenDecision', 'ownerName'];
  for (const field of fields) {
    if (!partial || input[field] !== undefined) result[field] = text(input[field], field);
  }
  if (!partial || input.ownerEmail !== undefined) {
    result.ownerEmail = text(input.ownerEmail, 'ownerEmail', { required: false, max: 320 });
    if (result.ownerEmail && !/^\S+@\S+\.\S+$/.test(result.ownerEmail)) throw new AppError(400, 'VALIDATION_ERROR', 'ownerEmail must be a valid email.', { field: 'ownerEmail' });
  }
  if (!partial || input.status !== undefined) {
    result.status = input.status ?? 'draft';
    if (!statuses.has(result.status)) throw new AppError(400, 'VALIDATION_ERROR', 'status must be draft, active or retired.', { field: 'status' });
  }
  if (!partial || input.assumptions !== undefined) {
    result.assumptions = list(input.assumptions, 'assumptions', (item, field) => ({ statement: text(item?.statement, `${field}.statement`), confidence: confidences.has(item?.confidence ?? 'medium') ? item.confidence ?? 'medium' : (() => { throw new AppError(400, 'VALIDATION_ERROR', `${field}.confidence must be low, medium or high.`); })() }));
  }
  if (!partial || input.alternatives !== undefined) {
    result.alternatives = list(input.alternatives, 'alternatives', (item, field) => ({ title: text(item?.title, `${field}.title`), rationale: text(item?.rationale, `${field}.rationale`), selected: Boolean(item?.selected) }));
  }
  if (!partial || input.evidence !== undefined) {
    result.evidence = list(input.evidence, 'evidence', (item, field) => ({ label: text(item?.label, `${field}.label`), url: text(item?.url, `${field}.url`, { required: false, max: 2000 }), notes: text(item?.notes, `${field}.notes`, { required: false }) }));
  }
  return result;
}
