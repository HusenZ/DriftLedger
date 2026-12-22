import { validateDecision } from './validation.mjs';

export class DecisionService {
  constructor(repository) { this.repository = repository; }
  list() { return this.repository.list(); }
  get(id) { return this.repository.get(id); }
  create(payload) { return this.repository.create(validateDecision(payload)); }
  update(id, payload) { return this.repository.update(id, validateDecision(payload)); }
  remove(id) { return this.repository.remove(id); }
}
