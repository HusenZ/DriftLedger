import { randomUUID } from 'node:crypto';
import { AppError } from './errors.mjs';

const now = () => new Date().toISOString();
const rows = (stmt, ...params) => stmt.all(...params);

export class DecisionRepository {
  constructor(db) { this.db = db; }

  create(input) {
    const decisionId = randomUUID(); const versionId = randomUUID(); const timestamp = now();
    this.db.exec('BEGIN');
    try {
      this.db.prepare('INSERT INTO decisions (id, status, current_version, created_at, updated_at) VALUES (?, ?, 1, ?, ?)').run(decisionId, input.status, timestamp, timestamp);
      this.insertVersion(decisionId, versionId, 1, input, timestamp);
      this.db.exec('COMMIT');
      return this.get(decisionId);
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  insertVersion(decisionId, versionId, version, input, timestamp) {
    this.db.prepare('INSERT INTO decision_versions (id, decision_id, version, title, context, chosen_decision, owner_name, owner_email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(versionId, decisionId, version, input.title, input.context, input.chosenDecision, input.ownerName, input.ownerEmail || null, timestamp);
    const add = (sql, values) => { const stmt = this.db.prepare(sql); for (const value of values) stmt.run(randomUUID(), versionId, ...value, timestamp); };
    add('INSERT INTO assumptions (id, version_id, statement, confidence, created_at) VALUES (?, ?, ?, ?, ?)', input.assumptions.map(x => [x.statement, x.confidence]));
    add('INSERT INTO alternatives (id, version_id, title, rationale, selected, created_at) VALUES (?, ?, ?, ?, ?, ?)', input.alternatives.map(x => [x.title, x.rationale, x.selected ? 1 : 0]));
    add('INSERT INTO evidence (id, version_id, label, url, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)', input.evidence.map(x => [x.label, x.url || null, x.notes]));
  }

  list() {
    return rows(this.db.prepare(`SELECT d.id, d.status, d.current_version AS currentVersion, d.created_at AS createdAt, d.updated_at AS updatedAt, v.title, v.owner_name AS ownerName FROM decisions d JOIN decision_versions v ON v.decision_id = d.id AND v.version = d.current_version ORDER BY d.updated_at DESC`));
  }

  get(id) {
    const decision = this.db.prepare('SELECT id, status, current_version AS currentVersion, created_at AS createdAt, updated_at AS updatedAt FROM decisions WHERE id = ?').get(id);
    if (!decision) throw new AppError(404, 'NOT_FOUND', 'Decision not found.');
    const version = this.getVersion(id, decision.currentVersion);
    const history = rows(this.db.prepare('SELECT version, title, owner_name AS ownerName, created_at AS createdAt FROM decision_versions WHERE decision_id = ? ORDER BY version DESC'), id);
    return { ...decision, ...version, history };
  }

  getVersion(decisionId, version) {
    const record = this.db.prepare('SELECT id AS versionId, version, title, context, chosen_decision AS chosenDecision, owner_name AS ownerName, owner_email AS ownerEmail, created_at AS versionCreatedAt FROM decision_versions WHERE decision_id = ? AND version = ?').get(decisionId, version);
    if (!record) throw new AppError(404, 'NOT_FOUND', 'Decision version not found.');
    return { ...record, assumptions: rows(this.db.prepare('SELECT id, statement, confidence FROM assumptions WHERE version_id = ? ORDER BY created_at'), record.versionId), alternatives: rows(this.db.prepare('SELECT id, title, rationale, selected FROM alternatives WHERE version_id = ? ORDER BY created_at'), record.versionId).map(x => ({ ...x, selected: Boolean(x.selected) })), evidence: rows(this.db.prepare('SELECT id, label, url, notes FROM evidence WHERE version_id = ? ORDER BY created_at'), record.versionId) };
  }

  update(id, input) {
    const current = this.db.prepare('SELECT current_version AS version FROM decisions WHERE id = ?').get(id);
    if (!current) throw new AppError(404, 'NOT_FOUND', 'Decision not found.');
    const version = current.version + 1; const timestamp = now(); const versionId = randomUUID();
    this.db.exec('BEGIN');
    try {
      this.insertVersion(id, versionId, version, input, timestamp);
      this.db.prepare('UPDATE decisions SET status = ?, current_version = ?, updated_at = ? WHERE id = ?').run(input.status, version, timestamp, id);
      this.db.exec('COMMIT'); return this.get(id);
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  remove(id) {
    const result = this.db.prepare('DELETE FROM decisions WHERE id = ?').run(id);
    if (result.changes === 0) throw new AppError(404, 'NOT_FOUND', 'Decision not found.');
  }
}
