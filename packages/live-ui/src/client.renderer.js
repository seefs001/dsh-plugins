;(function () {
  const LIVE_UI_STYLES = `
.dsh-lui-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family, inherit);
  font-size: 13.5px;
  line-height: 1.5;
}
.dsh-lui-stack {
  display: flex;
  min-width: 0;
}
.dsh-lui-grid {
  display: grid;
  min-width: 0;
}
.dsh-lui-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 14px;
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l2);
}
.dsh-lui-card[data-compact="true"] {
  padding: 10px 12px;
  gap: 8px;
}
.dsh-lui-card[data-tone="subtle"] {
  background: var(--dsw-alias-bg-layer-2);
  border-color: var(--dsw-alias-border-l1);
}
.dsh-lui-card[data-tone="accent"],
.dsh-lui-card[data-tone="info"] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-card-fill));
}
.dsh-lui-card[data-tone="success"] {
  border-color: var(--dsw-alias-state-success-primary);
  background: var(--dsw-alias-state-success-tertiary, var(--dsw-alias-card-fill));
}
.dsh-lui-card[data-tone="warning"] {
  border-color: var(--dsw-alias-state-warn-primary);
  background: var(--dsw-alias-state-warn-tertiary, var(--dsw-alias-card-fill));
}
.dsh-lui-card[data-tone="danger"] {
  border-color: var(--dsw-alias-state-error-primary);
  background: var(--dsw-alias-state-error-secondary, var(--dsw-alias-card-fill));
}
.dsh-lui-card-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsh-lui-card-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-card-sub {
  font-size: 12px;
  line-height: 1.4;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-card-foot {
  padding-top: 8px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-lui-section-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsh-lui-section-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.dsh-lui-section-btn:focus-visible,
.dsh-lui-btn:focus-visible,
.dsh-lui-seg-btn:focus-visible,
.dsh-lui-tab-btn:focus-visible,
.dsh-lui-step-pill:focus-visible,
.dsh-lui-file-btn:focus-visible,
.dsh-lui-select-btn:focus-visible,
.dsh-lui-select-opt:focus-visible,
.dsh-lui-th-btn:focus-visible,
.dsh-lui-copy-mini:focus-visible,
.dsh-lui-slider-input:focus-visible,
.dsh-lui-input-native:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-lui-section-desc {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-section-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-lui-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 2px 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
}
.dsh-lui-divider::before,
.dsh-lui-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--dsw-alias-border-l1);
}
.dsh-lui-divider[data-labeled="false"]::after {
  display: none;
}
.dsh-lui-h {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
  letter-spacing: -0.01em;
}
.dsh-lui-h[data-level="1"] { font-size: 19px; line-height: 1.3; }
.dsh-lui-h[data-level="2"] { font-size: 16.5px; line-height: 1.35; }
.dsh-lui-h[data-level="3"] { font-size: 14.5px; line-height: 1.4; }
.dsh-lui-h[data-level="4"] { font-size: 13px; line-height: 1.4; }
.dsh-lui-text {
  margin: 0;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-text[data-variant="muted"] { color: var(--dsw-alias-label-secondary); }
.dsh-lui-text[data-variant="caption"] { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.dsh-lui-text[data-variant="strong"] { font-weight: 600; }
.dsh-lui-text[data-variant="mono"] {
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12.5px;
}
.dsh-lui-text[data-tone="accent"] { color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary)); }
.dsh-lui-text[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
.dsh-lui-text[data-tone="warning"] { color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary)); }
.dsh-lui-text[data-tone="danger"] { color: var(--dsw-alias-state-error-primary); }
.dsh-lui-md {
  min-width: 0;
  font-size: 13.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
.dsh-lui-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 16px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  border: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-badge[data-tone="info"],
.dsh-lui-badge[data-tone="accent"] {
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-state-business-primary));
  border-color: var(--dsw-alias-state-business-primary);
}
.dsh-lui-badge[data-tone="success"] {
  background: var(--dsw-alias-state-success-tertiary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-state-success-primary);
  border-color: var(--dsw-alias-state-success-primary);
}
.dsh-lui-badge[data-tone="warning"] {
  background: var(--dsw-alias-state-warn-tertiary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
  border-color: var(--dsw-alias-state-warn-primary);
}
.dsh-lui-badge[data-tone="danger"] {
  background: var(--dsw-alias-state-error-secondary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-state-error-primary);
  border-color: var(--dsw-alias-state-error-primary);
}
.dsh-lui-metric {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 11px 13px;
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-card-tile-fill, var(--dsw-alias-card-fill));
  border: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-metric-label {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-lui-metric-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
}
.dsh-lui-metric-val {
  font-size: 21px;
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-metric[data-tone="accent"] .dsh-lui-metric-val,
.dsh-lui-metric[data-tone="info"] .dsh-lui-metric-val {
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary));
}
.dsh-lui-metric[data-tone="success"] .dsh-lui-metric-val {
  color: var(--dsw-alias-state-success-primary);
}
.dsh-lui-metric[data-tone="warning"] .dsh-lui-metric-val {
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
}
.dsh-lui-metric[data-tone="danger"] .dsh-lui-metric-val {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-lui-metric-unit {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-metric-delta {
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-metric-hint {
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-callout {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-l2);
  border-left-width: 3px;
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-lui-callout[data-tone="info"] {
  border-left-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-bg-layer-2));
}
.dsh-lui-callout[data-tone="success"] {
  border-left-color: var(--dsw-alias-state-success-primary);
  background: var(--dsw-alias-state-success-tertiary, var(--dsw-alias-bg-layer-2));
}
.dsh-lui-callout[data-tone="warning"] {
  border-left-color: var(--dsw-alias-state-warn-primary);
  background: var(--dsw-alias-state-warn-tertiary, var(--dsw-alias-bg-layer-2));
}
.dsh-lui-callout[data-tone="danger"] {
  border-left-color: var(--dsw-alias-state-error-primary);
  background: var(--dsw-alias-state-error-secondary, var(--dsw-alias-bg-layer-2));
}
.dsh-lui-callout-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-progress {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.dsh-lui-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-progress-val {
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-progress-track {
  height: 7px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-border-l1));
  overflow: hidden;
}
.dsh-lui-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
  transition: width 160ms ease;
}
.dsh-lui-progress[data-tone="success"] .dsh-lui-progress-fill { background: var(--dsw-alias-state-success-primary); }
.dsh-lui-progress[data-tone="warning"] .dsh-lui-progress-fill { background: var(--dsw-alias-state-warn-primary); }
.dsh-lui-progress[data-tone="danger"] .dsh-lui-progress-fill { background: var(--dsw-alias-state-error-primary); }
.dsh-lui-progress[data-tone="info"] .dsh-lui-progress-fill { background: var(--dsw-alias-state-business-primary); }
.dsh-lui-kv {
  display: grid;
  grid-template-columns: minmax(90px, auto) minmax(0, 1fr);
  gap: 6px 14px;
  margin: 0;
  min-width: 0;
}
.dsh-lui-kv-k {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-kv-v {
  margin: 0;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
  word-break: break-word;
}
.dsh-lui-kv-v[data-tone="accent"] { color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary)); }
.dsh-lui-kv-v[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
.dsh-lui-kv-v[data-tone="warning"] { color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary)); }
.dsh-lui-kv-v[data-tone="danger"] { color: var(--dsw-alias-state-error-primary); }
.dsh-lui-table-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-lui-table-scroll {
  overflow-x: auto;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dsh-lui-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}
.dsh-lui-table th,
.dsh-lui-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  text-align: left;
}
.dsh-lui-table[data-compact="true"] th,
.dsh-lui-table[data-compact="true"] td {
  padding: 5px 8px;
  font-size: 12px;
}
.dsh-lui-table thead th {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-weight: 600;
  white-space: nowrap;
}
.dsh-lui-table tbody tr:last-child td {
  border-bottom: 0;
}
.dsh-lui-th-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.dsh-lui-table-empty {
  padding: 14px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-code-box {
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-markdown-code-block);
  overflow: hidden;
}
.dsh-lui-code-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 10px;
  background: var(--dsw-alias-markdown-code-block-banner);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-code-pre {
  margin: 0;
  padding: 10px 12px;
  overflow-x: auto;
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-copy-mini {
  padding: 2px 8px;
  border-radius: var(--dsw-radius-xs, 6px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 11.5px;
  cursor: pointer;
}
.dsh-lui-diff {
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  overflow: hidden;
  background: var(--dsw-alias-markdown-code-block);
}
.dsh-lui-diff-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: var(--dsw-alias-markdown-code-block-banner);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-diff-stats {
  display: inline-flex;
  gap: 8px;
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
}
.dsh-lui-diff-stat-add { color: var(--dsw-alias-file-diff-added-marker, var(--dsw-alias-state-success-primary)); }
.dsh-lui-diff-stat-del { color: var(--dsw-alias-file-diff-deleted-marker, var(--dsw-alias-state-error-primary)); }
.dsh-lui-diff-lines {
  overflow-x: auto;
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 1.5;
}
.dsh-lui-diff-line {
  display: flex;
  gap: 8px;
  padding: 1px 10px;
  white-space: pre-wrap;
  word-break: break-word;
}
.dsh-lui-diff-line[data-kind="add"] {
  background: var(--dsw-alias-file-diff-added-bg, var(--dsw-alias-code-diff-added));
}
.dsh-lui-diff-line[data-kind="del"] {
  background: var(--dsw-alias-file-diff-deleted-bg, var(--dsw-alias-code-diff-deleted));
}
.dsh-lui-diff-sign {
  flex: none;
  width: 12px;
  user-select: none;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-diff-line[data-kind="add"] .dsh-lui-diff-sign {
  color: var(--dsw-alias-file-diff-added-marker, var(--dsw-alias-state-success-primary));
}
.dsh-lui-diff-line[data-kind="del"] .dsh-lui-diff-sign {
  color: var(--dsw-alias-file-diff-deleted-marker, var(--dsw-alias-state-error-primary));
}
.dsh-lui-diff-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.dsh-lui-diff-col {
  min-width: 0;
  border-right: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-diff-col:last-child {
  border-right: 0;
}
.dsh-lui-diff-col-title {
  padding: 4px 10px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  background: var(--dsw-alias-bg-layer-2);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-diff-word-add {
  padding: 0 3px;
  border-radius: 3px;
  background: var(--dsw-alias-file-diff-added-bg, var(--dsw-alias-code-diff-added));
  color: var(--dsw-alias-file-diff-added-marker, var(--dsw-alias-state-success-primary));
}
.dsh-lui-diff-word-del {
  padding: 0 3px;
  border-radius: 3px;
  background: var(--dsw-alias-file-diff-deleted-bg, var(--dsw-alias-code-diff-deleted));
  color: var(--dsw-alias-file-diff-deleted-marker, var(--dsw-alias-state-error-primary));
  text-decoration: line-through;
}
.dsh-lui-diff-trunc {
  padding: 5px 10px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  text-align: center;
}
.dsh-lui-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.dsh-lui-field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dsh-lui-field-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-slider-val {
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary));
}
.dsh-lui-slider-input {
  width: 100%;
  height: 20px;
  margin: 0;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: pointer;
}
.dsh-lui-slider-marks {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dsh-lui-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
}
.dsh-lui-btn[data-size="sm"] {
  padding: 4px 9px;
  font-size: 12px;
  line-height: 16px;
}
.dsh-lui-btn[data-variant="primary"] {
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary));
  border-color: transparent;
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color));
}
.dsh-lui-btn[data-variant="ghost"] {
  background: transparent;
  border-color: transparent;
}
.dsh-lui-btn[data-variant="danger"],
.dsh-lui-btn-danger {
  background: var(--dsw-alias-state-error-primary);
  border-color: transparent;
  color: var(--dsw-alias-label-on-color);
  --dsw-alias-label-primary-foreground: var(--dsw-alias-label-on-color);
}
.dsh-lui-btn[data-active="true"] {
  border-color: var(--dsw-alias-border-selected, var(--dsw-alias-brand-primary));
  background: var(--dsw-alias-button-ghost-active-fill, var(--dsw-alias-state-business-tertiary));
}
.dsh-lui-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.dsh-lui-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
  padding: 4px 0;
}
.dsh-lui-toggle-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.dsh-lui-toggle-desc {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-check-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 3px 0;
  cursor: pointer;
}
.dsh-lui-seg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-seg-btn {
  padding: 4px 10px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.dsh-lui-seg-btn[data-active="true"] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-soft);
}
.dsh-lui-tabs {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-lui-tabs-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  padding-bottom: 4px;
}
.dsh-lui-tab-btn {
  padding: 5px 10px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}
.dsh-lui-tab-btn[data-active="true"] {
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-label-primary));
}
.dsh-lui-select-wrap {
  position: relative;
  display: inline-flex;
  min-width: 0;
  width: 100%;
}
.dsh-lui-select-btn {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
.dsh-lui-select-pop {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 220px;
  overflow-y: auto;
  padding: 4px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  box-shadow: var(--dsw-elevation-panel);
}
.dsh-lui-select-opt {
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}
.dsh-lui-select-opt[data-selected="true"] {
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-label-primary));
  font-weight: 500;
}
.dsh-lui-input-native {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
}
.dsh-lui-stepper {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-lui-stepper-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-lui-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dsh-lui-step-pill[data-state="active"] {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-state-business-tertiary, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-brand-text, var(--dsw-alias-label-primary));
  font-weight: 600;
}
.dsh-lui-step-pill[data-state="done"] {
  border-color: var(--dsw-alias-state-success-primary);
  color: var(--dsw-alias-state-success-primary);
}
.dsh-lui-step-num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.dsh-lui-stepper-desc {
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
}
.dsh-lui-stepper-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dsh-lui-stepper-count {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dsh-lui-checklist {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-lui-check-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dsh-lui-check-item[data-done="true"] .dsh-lui-check-text {
  text-decoration: line-through;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-check-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsh-lui-check-note {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-lui-chart {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.dsh-lui-chart-svg {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  overflow: visible;
}
.dsh-lui-chart-bar {
  cursor: pointer;
  transition: opacity 120ms ease;
}
.dsh-lui-chart-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}
.dsh-lui-svg-box {
  min-width: 0;
  overflow-x: auto;
}
.dsh-lui-svg-box svg {
  display: block;
  max-width: 100%;
  height: auto;
}
.dsh-lui-file-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 3px 8px;
  border-radius: var(--dsw-radius-xs, 6px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-link, var(--dsw-alias-label-primary));
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  cursor: pointer;
}
.dsh-lui-file-loc {
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dsh-lui-inline-code {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--dsw-alias-markdown-inline-code);
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
}
.dsh-lui-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
@media (hover: hover) {
  .dsh-lui-btn:hover:not(:disabled),
  .dsh-lui-section-btn:hover,
  .dsh-lui-select-btn:hover,
  .dsh-lui-select-opt:hover,
  .dsh-lui-copy-mini:hover,
  .dsh-lui-file-btn:hover,
  .dsh-lui-step-pill:hover,
  .dsh-lui-tab-btn:hover,
  .dsh-lui-seg-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .dsh-lui-btn[data-variant="primary"]:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));
  }
  .dsh-lui-btn[data-variant="danger"]:hover:not(:disabled),
  .dsh-lui-btn-danger:hover:not(:disabled) {
    opacity: 0.9;
  }
  .dsh-lui-chart-bar:hover {
    opacity: 0.85;
  }
}
@media (pointer: coarse) {
  .dsh-lui-input-native,
  .dsh-lui-body input[type="text"],
  .dsh-lui-body input[type="number"] {
    font-size: 16px;
  }
}
@container (max-width: 460px) {
  .dsh-lui-diff-split {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-lui-diff-col {
    border-right: 0;
    border-bottom: 1px solid var(--dsw-alias-border-l1);
  }
  .dsh-lui-diff-col:last-child {
    border-bottom: 0;
  }
  .dsh-lui-kv {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }
}
@media (max-width: 600px) {
  .dsh-lui-diff-split {
    grid-template-columns: minmax(0, 1fr);
  }
}
`

  window.__ModuleLoader__.load({
    id: 'dsh-live-ui',
    chunk: 'client.renderer.js',
    factory(require) {
      const React = require('react')
      let primitives = null
      try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
      const h = React.createElement

      const MAX_NODES = 400
      const MAX_DEPTH = 16
      const MAX_STRING_LEN = 16000
      const NO_SELECT_ATTR = { 'data-text-interaction-exclude': '' }
      const UNSAFE_CSS_RE = /\\|\/\*|url\s*\(|image-set\s*\(|cross-fade\s*\(|src\s*\(|element\s*\(|expression\s*\(|javascript\s*:|@import|behavior\s*:/i
      const SAFE_HASH_RE = /^#[A-Za-z0-9_-]+$/
      const SAFE_SVG_FRAGMENT_URL_RE = /^url\(\s*#[A-Za-z0-9_-]+\s*\)$/
      const SVG_FRAGMENT_URL_ATTRS = new Set(['fill', 'stroke', 'clipPath', 'markerStart', 'markerMid', 'markerEnd'])
      const COLOR_STYLE_KEYS = new Set(['color', 'backgroundColor', 'borderColor'])
      const SAFE_COLOR_CHARS_RE = /^[#a-zA-Z0-9\s(),.%/_+-]+$/
      const SAFE_HEX_COLOR_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
      const SAFE_COLOR_WORD_RE = /^[a-z]{3,24}$/i
      const CSS_FUNC_RE = /([a-z-]+)\s*\(/gi
      const SAFE_COLOR_FUNCS = new Set(['var', 'rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'oklab', 'lab', 'lch', 'hwb', 'color', 'color-mix'])
      const SAFE_BG_FUNCS = new Set([
        'var', 'rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'oklab', 'lab', 'lch', 'hwb', 'color', 'color-mix',
        'linear-gradient', 'radial-gradient', 'conic-gradient',
        'repeating-linear-gradient', 'repeating-radial-gradient', 'repeating-conic-gradient',
      ])
      const DIFF_MAX_CORE = 250
      let segFallbackSeq = 0

      const GAP_MAP = { xs: 4, sm: 8, md: 12, lg: 18 }
      const TAG_TONES = new Set(['neutral', 'info', 'success', 'warning', 'danger', 'accent'])
      const CARD_TONES = new Set(['default', 'subtle', 'accent', 'info', 'success', 'warning', 'danger'])
      const CALLOUT_TONES = new Set(['info', 'success', 'warning', 'danger'])
      const TEXT_TONES = new Set(['default', 'accent', 'success', 'warning', 'danger'])
      const TEXT_VARIANTS = new Set(['body', 'muted', 'mono', 'caption', 'strong'])
      const CHART_PALETTE = [
        'var(--dsw-alias-brand-primary)',
        'var(--dsw-alias-chart-messages, var(--dsw-alias-state-business-primary))',
        'var(--dsw-alias-state-success-primary)',
        'var(--dsw-alias-state-warn-primary)',
        'var(--dsw-alias-chart-tools, var(--dsw-alias-state-error-primary))',
        'var(--dsw-alias-chart-system, var(--dsw-alias-label-secondary))',
      ]

      const SAFE_STYLE_KEYS = new Set([
        'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
        'flex', 'flexGrow', 'flexShrink', 'gap', 'padding', 'margin',
        'textAlign', 'opacity', 'color', 'background', 'backgroundColor',
        'borderColor', 'borderRadius', 'fontWeight', 'fontSize', 'gridColumn',
      ])

      const SVG_TAGS = new Set([
        'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline',
        'polygon', 'text', 'tspan', 'defs', 'linearGradient', 'radialGradient',
        'stop', 'clipPath', 'marker', 'title',
      ])

      const SVG_ATTR_ALIAS = {
        'class': 'className',
        'fill-opacity': 'fillOpacity',
        'fill-rule': 'fillRule',
        'stroke-width': 'strokeWidth',
        'stroke-opacity': 'strokeOpacity',
        'stroke-linecap': 'strokeLinecap',
        'stroke-linejoin': 'strokeLinejoin',
        'stroke-dasharray': 'strokeDasharray',
        'stroke-dashoffset': 'strokeDashoffset',
        'stroke-miterlimit': 'strokeMiterlimit',
        'font-family': 'fontFamily',
        'font-size': 'fontSize',
        'font-weight': 'fontWeight',
        'letter-spacing': 'letterSpacing',
        'text-anchor': 'textAnchor',
        'dominant-baseline': 'dominantBaseline',
        'alignment-baseline': 'alignmentBaseline',
        'stop-color': 'stopColor',
        'stop-opacity': 'stopOpacity',
        'clip-path': 'clipPath',
        'clip-rule': 'clipRule',
        'marker-start': 'markerStart',
        'marker-mid': 'markerMid',
        'marker-end': 'markerEnd',
        'vector-effect': 'vectorEffect',
        'ariaLabel': 'aria-label',
        'xlink:href': 'xlinkHref',
      }

      const SVG_ATTRS = new Set([
        'viewBox', 'width', 'height', 'preserveAspectRatio', 'id', 'className', 'role', 'aria-label', 'tabIndex',
        'fill', 'fillOpacity', 'fillRule', 'stroke', 'strokeWidth', 'strokeOpacity', 'strokeLinecap',
        'strokeLinejoin', 'strokeDasharray', 'strokeDashoffset', 'strokeMiterlimit', 'opacity', 'transform',
        'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textAnchor', 'dominantBaseline', 'alignmentBaseline',
        'offset', 'stopColor', 'stopOpacity', 'gradientUnits', 'gradientTransform',
        'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'd', 'points', 'x', 'y', 'dx', 'dy',
        'clipPath', 'clipRule', 'markerStart', 'markerMid', 'markerEnd', 'markerWidth', 'markerHeight',
        'refX', 'refY', 'orient', 'pathLength', 'vectorEffect', 'href', 'xlinkHref',
      ])

      const DEFAULT_STRINGS = {
        prev: 'Prev',
        next: 'Next',
        stepOf: 'Step {current} of {total}',
        doneOf: '{done} / {total} done',
        searchPlaceholder: 'Filter rows…',
        noRows: 'No matching rows',
        removed: 'removed',
        added: 'added',
        before: 'Before',
        after: 'After',
        copyCode: 'Copy',
        copied: 'Copied',
        selectPlaceholder: 'Select…',
        diffTruncated: 'Showing first 250 changed lines ({count} omitted)',
      }

      function formatText(t, key, params) {
        let raw = typeof t === 'function' ? t(key, params) : ''
        if (!raw || raw === key) raw = DEFAULT_STRINGS[key] || key
        if (!params || typeof raw !== 'string') return raw
        return raw.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (_, a, b) => {
          const k = a || b
          return params[k] != null ? String(params[k]) : ''
        })
      }

      function isHandler(v) {
        return Boolean(v && typeof v === 'object' && typeof v.__h === 'string')
      }

      function clampStr(v, maxLen = MAX_STRING_LEN) {
        if (typeof v === 'string') return v.length > maxLen ? v.slice(0, maxLen) : v
        if (typeof v === 'number' && Number.isFinite(v)) return String(v)
        return ''
      }

      function toNum(v, fallback) {
        if (typeof v === 'number') return Number.isFinite(v) ? v : fallback
        if (typeof v === 'string') {
          const trimmed = v.trim()
          if (trimmed !== '') {
            const parsed = Number(trimmed)
            return Number.isFinite(parsed) ? parsed : fallback
          }
        }
        return fallback
      }

      const FLEX_ALIGN_MAP = {
        start: 'flex-start',
        end: 'flex-end',
        center: 'center',
        between: 'space-between',
        around: 'space-around',
        evenly: 'space-evenly',
        stretch: 'stretch',
        baseline: 'baseline',
      }

      function resolveFlexAlign(raw, fallback) {
        if (typeof raw !== 'string') return fallback
        const key = raw.trim().toLowerCase()
        if (!key) return fallback
        return Object.hasOwn(FLEX_ALIGN_MAP, key) ? FLEX_ALIGN_MAP[key] : raw
      }

      function resolveGap(raw, fallback = 10) {
        if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.min(48, raw))
        if (typeof raw === 'string' && Object.hasOwn(GAP_MAP, raw)) return GAP_MAP[raw]
        return fallback
      }

      function isSafeColorValue(trimmed, allowGradient) {
        if (!trimmed || trimmed.length > 160 || UNSAFE_CSS_RE.test(trimmed) || trimmed.includes('//')) return false
        if (!SAFE_COLOR_CHARS_RE.test(trimmed)) return false
        let depth = 0
        for (let i = 0; i < trimmed.length; i++) {
          const ch = trimmed[i]
          if (ch === '(') depth++
          else if (ch === ')') {
            depth--
            if (depth < 0) return false
          }
        }
        if (depth !== 0) return false
        const allowedFuncs = allowGradient ? SAFE_BG_FUNCS : SAFE_COLOR_FUNCS
        CSS_FUNC_RE.lastIndex = 0
        let hasFunc = false
        let match
        while ((match = CSS_FUNC_RE.exec(trimmed)) !== null) {
          hasFunc = true
          if (!allowedFuncs.has(match[1].toLowerCase())) return false
        }
        if (hasFunc) return true
        return SAFE_HEX_COLOR_RE.test(trimmed) || SAFE_COLOR_WORD_RE.test(trimmed)
      }

      function sanitizeStyle(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
        const out = {}
        let hasAny = false
        for (const key of Object.keys(raw)) {
          if (!SAFE_STYLE_KEYS.has(key)) continue
          const val = raw[key]
          if (typeof val === 'number' && Number.isFinite(val)) {
            out[key] = val
            hasAny = true
          } else if (typeof val === 'string') {
            const trimmed = val.trim()
            if (key === 'background') {
              if (isSafeColorValue(trimmed, true)) {
                out[key] = trimmed
                hasAny = true
              }
            } else if (COLOR_STYLE_KEYS.has(key)) {
              if (isSafeColorValue(trimmed, false)) {
                out[key] = trimmed
                hasAny = true
              }
            } else if (trimmed && trimmed.length <= 160 && !UNSAFE_CSS_RE.test(trimmed)) {
              out[key] = trimmed
              hasAny = true
            }
          }
        }
        return hasAny ? out : undefined
      }

      function extractPlainText(nodes, depth = 0) {
        if (nodes == null || depth > 8) return ''
        if (typeof nodes === 'string') return clampStr(nodes)
        if (typeof nodes === 'number' && Number.isFinite(nodes)) return String(nodes)
        if (Array.isArray(nodes)) return nodes.map(n => extractPlainText(n, depth + 1)).join('')
        if (typeof nodes === 'object') {
          const kids = Array.isArray(nodes.c) ? nodes.c : (Array.isArray(nodes.children) ? nodes.children : null)
          if (kids) return extractPlainText(kids, depth + 1)
        }
        return ''
      }

      function normalizeOptions(raw) {
        if (!Array.isArray(raw)) return []
        const out = []
        for (let i = 0; i < raw.length && i < 100; i++) {
          const item = raw[i]
          if (typeof item === 'string' || (typeof item === 'number' && Number.isFinite(item))) {
            const s = clampStr(item, 200)
            out.push({ value: s, label: s })
          } else if (item && typeof item === 'object') {
            const val = item.value != null ? clampStr(item.value, 200) : clampStr(item.label, 200)
            const label = clampStr(item.label ?? item.title ?? val, 200)
            out.push({ value: val, label, content: item.content })
          }
        }
        return out
      }

      function normalizeTagTone(raw) {
        const s = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
        if (s === 'accent') return 'info'
        if (s === 'error') return 'danger'
        if (s === 'warn') return 'warning'
        return TAG_TONES.has(s) ? s : 'neutral'
      }

      function safeColor(raw, fallback) {
        if (typeof raw !== 'string') return fallback
        const trimmed = raw.trim()
        if (!trimmed || trimmed.length > 64 || !isSafeColorValue(trimmed, false)) return fallback
        return trimmed
      }

      function computeLcsDiff(beforeArr, afterArr) {
        const totalA = beforeArr.length
        const totalB = afterArr.length
        const minLen = Math.min(totalA, totalB)
        let prefix = 0
        while (prefix < minLen && beforeArr[prefix] === afterArr[prefix]) prefix++
        let suffix = 0
        const maxSuffix = minLen - prefix
        while (suffix < maxSuffix && beforeArr[totalA - 1 - suffix] === afterArr[totalB - 1 - suffix]) suffix++

        const coreALen = totalA - prefix - suffix
        const coreBLen = totalB - prefix - suffix
        const n = Math.min(coreALen, DIFF_MAX_CORE)
        const m = Math.min(coreBLen, DIFF_MAX_CORE)
        const truncated = coreALen > DIFF_MAX_CORE || coreBLen > DIFF_MAX_CORE
        const omitted = Math.max(0, coreALen - n) + Math.max(0, coreBLen - m)

        const ops = []
        for (let k = 0; k < prefix; k++) ops.push({ kind: 'eq', text: beforeArr[k] })

        if (n === 0) {
          for (let j = 0; j < m; j++) ops.push({ kind: 'add', text: afterArr[prefix + j] })
        } else if (m === 0) {
          for (let i = 0; i < n; i++) ops.push({ kind: 'del', text: beforeArr[prefix + i] })
        } else {
          const stride = m + 1
          const dp = new Uint16Array((n + 1) * stride)
          for (let i = n - 1; i >= 0; i--) {
            const row = i * stride
            const nextRow = (i + 1) * stride
            const aItem = beforeArr[prefix + i]
            for (let j = m - 1; j >= 0; j--) {
              if (aItem === afterArr[prefix + j]) {
                dp[row + j] = dp[nextRow + j + 1] + 1
              } else {
                const down = dp[nextRow + j]
                const right = dp[row + j + 1]
                dp[row + j] = down >= right ? down : right
              }
            }
          }
          let i = 0
          let j = 0
          while (i < n && j < m) {
            const aItem = beforeArr[prefix + i]
            const bItem = afterArr[prefix + j]
            if (aItem === bItem) {
              ops.push({ kind: 'eq', text: aItem })
              i++
              j++
            } else if (dp[(i + 1) * stride + j] >= dp[i * stride + j + 1]) {
              ops.push({ kind: 'del', text: aItem })
              i++
            } else {
              ops.push({ kind: 'add', text: bItem })
              j++
            }
          }
          while (i < n) ops.push({ kind: 'del', text: beforeArr[prefix + i++] })
          while (j < m) ops.push({ kind: 'add', text: afterArr[prefix + j++] })
        }

        for (let k = totalA - suffix; k < totalA; k++) ops.push({ kind: 'eq', text: beforeArr[k] })
        return { ops, truncated, omitted }
      }

      function makeMdLabels(t) {
        return {
          code: {
            copyLabel: formatText(t, 'copyCode'),
            copiedLabel: formatText(t, 'copied'),
            toolbarLabels: {
              codeLabel: 'Code',
              wrapLabel: 'Wrap',
              unwrapLabel: 'Unwrap',
            },
          },
          footnotes: 'Footnotes',
        }
      }

      function fireAction(ctx, intent) {
        if (typeof ctx.onAction === 'function') {
          ctx.onAction(intent)
          return
        }
        if (intent.kind === 'openFile' && typeof ctx.openFile === 'function') {
          ctx.openFile(intent.path, { line: intent.line, column: intent.column })
        }
      }

      function SectionView({ p, children }) {
        const collapsible = Boolean(p.collapsible)
        const [open, setOpen] = React.useState(() => p.defaultOpen !== false)
        const title = clampStr(p.title, 200)
        const description = clampStr(p.description, 400)
        const DisclosureRow = primitives?.DisclosureRow
        const ChevronRight = primitives?.IconChevronRightOutlineRegular

        if (collapsible && DisclosureRow && title) {
          return h('div', { className: 'dsh-lui-section', ...NO_SELECT_ATTR },
            h(DisclosureRow, {
              icon: ChevronRight ? h(ChevronRight, { size: 14 }) : null,
              title,
              open,
              expandable: true,
              expandOnRowClick: true,
              previewChevron: true,
              keepContentWhenOpen: Boolean(description),
              collapsedContent: description ? h('span', { className: 'dsh-lui-section-desc' }, description) : undefined,
              onToggle: () => setOpen(v => !v),
            }, h('div', { className: 'dsh-lui-section-body' }, children)))
        }

        if (collapsible) {
          return h('section', { className: 'dsh-lui-section' },
            h('button', {
              type: 'button',
              className: 'dsh-lui-section-btn',
              'aria-expanded': open,
              ...NO_SELECT_ATTR,
              onClick: () => setOpen(v => !v),
            },
              h('span', null, title || 'Section'),
              h('span', { 'aria-hidden': 'true' }, open ? '▾' : '▸')),
            description ? h('div', { className: 'dsh-lui-section-desc' }, description) : null,
            open ? h('div', { className: 'dsh-lui-section-body' }, children) : null)
        }

        return h('section', { className: 'dsh-lui-section' },
          (title || description) ? h('div', { className: 'dsh-lui-section-head' },
            title ? h('h3', { className: 'dsh-lui-h', 'data-level': '3' }, title) : null,
            description ? h('div', { className: 'dsh-lui-section-desc' }, description) : null) : null,
          h('div', { className: 'dsh-lui-section-body' }, children))
      }

      function TableView({ p, t }) {
        const [sortKey, setSortKey] = React.useState(null)
        const [sortAsc, setSortAsc] = React.useState(true)
        const [query, setQuery] = React.useState('')

        const columns = React.useMemo(() => {
          const rawCols = Array.isArray(p.columns) ? p.columns : []
          if (rawCols.length > 0) {
            return rawCols.slice(0, 24).map((col, idx) => {
              if (typeof col === 'string') return { key: col, label: col, align: 'left', sortable: true, idx }
              const key = clampStr(col?.key ?? String(idx), 120)
              return {
                key,
                label: clampStr(col?.label ?? key, 120),
                align: col?.align === 'right' || col?.align === 'center' ? col.align : 'left',
                sortable: col?.sortable !== false,
                idx,
              }
            })
          }
          const first = Array.isArray(p.rows) && p.rows[0]
          if (first && typeof first === 'object' && !Array.isArray(first)) {
            return Object.keys(first).slice(0, 24).map((k, idx) => ({
              key: k, label: k, align: 'left', sortable: true, idx,
            }))
          }
          return []
        }, [p.columns, p.rows])

        const rows = React.useMemo(() => {
          const rawRows = Array.isArray(p.rows) ? p.rows.slice(0, 200) : []
          const q = query.trim().toLowerCase()
          const filtered = q
            ? rawRows.filter(row => columns.some(col => {
              const cell = Array.isArray(row) ? row[col.idx] : row?.[col.key]
              return clampStr(cell ?? '', 500).toLowerCase().includes(q)
            }))
            : rawRows.slice()
          if (sortKey) {
            const target = columns.find(c => c.key === sortKey)
            if (target) {
              filtered.sort((ra, rb) => {
                const va = Array.isArray(ra) ? ra[target.idx] : ra?.[target.key]
                const vb = Array.isArray(rb) ? rb[target.idx] : rb?.[target.key]
                const na = toNum(va, NaN)
                const nb = toNum(vb, NaN)
                const cmp = Number.isFinite(na) && Number.isFinite(nb)
                  ? na - nb
                  : clampStr(va ?? '', 200).localeCompare(clampStr(vb ?? '', 200))
                return sortAsc ? cmp : -cmp
              })
            }
          }
          return filtered
        }, [p.rows, columns, query, sortKey, sortAsc])

        const toggleSort = key => {
          if (sortKey === key) setSortAsc(v => !v)
          else { setSortKey(key); setSortAsc(true) }
        }

        const InputComp = primitives?.Input
        const searchEl = p.searchable
          ? (InputComp
            ? h(InputComp, {
              value: query,
              placeholder: formatText(t, 'searchPlaceholder'),
              'aria-label': formatText(t, 'searchPlaceholder'),
              onChange: e => setQuery(e.target.value),
              onKeyDown: e => { if (e.nativeEvent?.isComposing || e.keyCode === 229) return },
            })
            : h('input', {
              type: 'text',
              className: 'dsh-lui-input-native',
              value: query,
              placeholder: formatText(t, 'searchPlaceholder'),
              'aria-label': formatText(t, 'searchPlaceholder'),
              onChange: e => setQuery(e.target.value),
              onKeyDown: e => { if (e.nativeEvent?.isComposing || e.keyCode === 229) return },
            }))
          : null

        return h('div', { className: 'dsh-lui-table-wrap', ...NO_SELECT_ATTR },
          searchEl,
          h('div', { className: 'dsh-lui-table-scroll' },
            h('table', { className: 'dsh-lui-table', 'data-compact': p.compact ? 'true' : undefined },
              columns.length > 0 && h('thead', null,
                h('tr', null, columns.map(col => h('th', {
                  key: col.key,
                  style: { textAlign: col.align },
                }, col.sortable
                  ? h('button', {
                    type: 'button',
                    className: 'dsh-lui-th-btn',
                    onClick: () => toggleSort(col.key),
                  }, col.label, sortKey === col.key ? h('span', null, sortAsc ? '▴' : '▾') : null)
                  : col.label)))),
              h('tbody', null,
                rows.length === 0
                  ? h('tr', null, h('td', { colSpan: Math.max(1, columns.length), className: 'dsh-lui-table-empty' }, formatText(t, 'noRows')))
                  : rows.map((row, rIdx) => h('tr', { key: rIdx },
                    columns.map(col => {
                      const val = Array.isArray(row) ? row[col.idx] : row?.[col.key]
                      return h('td', { key: col.key, style: { textAlign: col.align } }, clampStr(val ?? '', 1000))
                    })))))))
      }

      function CodeView({ p, textFallback, ctx }) {
        const [copied, setCopied] = React.useState(false)
        const timerRef = React.useRef(null)
        const codeText = clampStr(p.code != null ? p.code : textFallback)
        const lang = clampStr(p.language ?? p.lang ?? '', 40)
        const title = clampStr(p.title ?? lang, 80)

        React.useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

        const onCopy = () => {
          fireAction(ctx, { kind: 'copy', text: codeText })
          setCopied(true)
          if (timerRef.current) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => setCopied(false), 1400)
        }

        return h('div', { className: 'dsh-lui-code-box' },
          h('div', { className: 'dsh-lui-code-bar', ...NO_SELECT_ATTR },
            h('span', null, title || 'code'),
            h('button', { type: 'button', className: 'dsh-lui-copy-mini', onClick: onCopy },
              copied ? `✓ ${formatText(ctx.t, 'copied')}` : formatText(ctx.t, 'copyCode'))),
          h('pre', { className: 'dsh-lui-code-pre' }, h('code', null, codeText)))
      }

      function DiffView({ p, t }) {
        const beforeStr = clampStr(p.before ?? '')
        const afterStr = clampStr(p.after ?? '')
        const mode = p.mode === 'split' ? 'split' : 'inline'
        const title = clampStr(p.title ?? '', 160)

        const computed = React.useMemo(() => {
          const beforeLines = beforeStr.split('\n')
          const afterLines = afterStr.split('\n')
          const isSingleLineWordDiff = mode === 'inline' && beforeLines.length === 1 && afterLines.length === 1
          if (isSingleLineWordDiff) {
            const wBefore = beforeStr.split(/(\s+)/)
            const wAfter = afterStr.split(/(\s+)/)
            const res = computeLcsDiff(wBefore, wAfter)
            let addCount = 0
            let delCount = 0
            for (const op of res.ops) {
              if (op.kind === 'add' && op.text.trim()) addCount++
              else if (op.kind === 'del' && op.text.trim()) delCount++
            }
            return {
              wordMode: true,
              ops: res.ops,
              truncated: res.truncated,
              omitted: res.omitted,
              added: addCount,
              removed: delCount,
            }
          }
          const res = computeLcsDiff(beforeLines, afterLines)
          let added = 0
          let removed = 0
          for (const op of res.ops) {
            if (op.kind === 'add') added++
            else if (op.kind === 'del') removed++
          }
          return {
            wordMode: false,
            ops: res.ops,
            beforeOps: mode === 'split' ? res.ops.filter(o => o.kind !== 'add') : null,
            afterOps: mode === 'split' ? res.ops.filter(o => o.kind !== 'del') : null,
            truncated: res.truncated,
            omitted: res.omitted,
            added,
            removed,
          }
        }, [beforeStr, afterStr, mode])

        const truncNotice = computed.truncated
          ? h('div', { className: 'dsh-lui-diff-trunc', role: 'status' }, formatText(t, 'diffTruncated', { count: computed.omitted }))
          : null

        if (computed.wordMode) {
          return h('div', { className: 'dsh-lui-diff' },
            h('div', { className: 'dsh-lui-diff-head' },
              h('span', null, title || 'Diff'),
              h('span', { className: 'dsh-lui-diff-stats' },
                h('span', { className: 'dsh-lui-diff-stat-add' }, `+${computed.added}`),
                h('span', { className: 'dsh-lui-diff-stat-del' }, `-${computed.removed}`))),
            h('div', { className: 'dsh-lui-diff-lines' },
              h('div', { className: 'dsh-lui-diff-line' },
                computed.ops.map((op, idx) => op.kind === 'add'
                  ? h('span', { key: idx, className: 'dsh-lui-diff-word-add' }, op.text)
                  : op.kind === 'del'
                    ? h('span', { key: idx, className: 'dsh-lui-diff-word-del' }, op.text)
                    : h('span', { key: idx }, op.text)))),
            truncNotice)
        }

        const renderLines = list => list.map((op, idx) => h('div', {
          key: idx,
          className: 'dsh-lui-diff-line',
          'data-kind': op.kind,
        },
          h('span', { className: 'dsh-lui-diff-sign' }, op.kind === 'add' ? '+' : op.kind === 'del' ? '-' : ' '),
          h('span', null, op.text || ' ')))

        return h('div', { className: 'dsh-lui-diff' },
          h('div', { className: 'dsh-lui-diff-head' },
            h('span', null, title || 'Diff'),
            h('span', { className: 'dsh-lui-diff-stats' },
              h('span', { className: 'dsh-lui-diff-stat-add' }, `+${computed.added} ${formatText(t, 'added')}`),
              h('span', { className: 'dsh-lui-diff-stat-del' }, `-${computed.removed} ${formatText(t, 'removed')}`))),
          mode === 'split'
            ? h('div', { className: 'dsh-lui-diff-split dsh-lui-diff-lines' },
              h('div', { className: 'dsh-lui-diff-col' },
                h('div', { className: 'dsh-lui-diff-col-title' }, formatText(t, 'before')),
                renderLines(computed.beforeOps)),
              h('div', { className: 'dsh-lui-diff-col' },
                h('div', { className: 'dsh-lui-diff-col-title' }, formatText(t, 'after')),
                renderLines(computed.afterOps)))
            : h('div', { className: 'dsh-lui-diff-lines' }, renderLines(computed.ops)),
          truncNotice)
      }

      function SliderView({ p, ctx }) {
        const min = toNum(p.min, 0)
        const max = toNum(p.max, 100)
        const step = Math.max(1e-9, toNum(p.step, 1))
        const controlled = p.value !== undefined && isHandler(p.onChange)
        const [localVal, setLocalVal] = React.useState(() => toNum(p.value, min))
        const val = controlled ? toNum(p.value, min) : localVal
        const unit = clampStr(p.unit ?? '', 24)
        const label = clampStr(p.label ?? '', 120)
        const showValue = p.showValue !== false
        const marks = Array.isArray(p.marks) ? p.marks.slice(0, 12) : null

        const handleChange = e => {
          const next = toNum(e.target.value, val)
          if (!controlled) setLocalVal(next)
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, next)
        }

        return h('div', { className: 'dsh-lui-field', ...NO_SELECT_ATTR },
          (label || showValue) && h('div', { className: 'dsh-lui-field-head' },
            h('span', { className: 'dsh-lui-field-label' }, label),
            showValue && h('span', { className: 'dsh-lui-slider-val' }, `${val}${unit ? ` ${unit}` : ''}`)),
          h('input', {
            type: 'range',
            className: 'dsh-lui-slider-input',
            min,
            max,
            step,
            value: val,
            disabled: Boolean(p.disabled),
            'aria-label': label || 'Slider',
            onChange: handleChange,
          }),
          marks && marks.length > 0 && h('div', { className: 'dsh-lui-slider-marks' },
            marks.map((m, idx) => h('span', { key: idx },
              typeof m === 'object' && m ? clampStr(m.label ?? m.value, 40) : clampStr(m, 40)))))
      }

      function TabsView({ p, children, renderSub, budget, depth, ctx }) {
        const items = normalizeOptions(p.items ?? p.options)
        const controlled = p.value !== undefined
        const [localVal, setLocalVal] = React.useState(() => clampStr(p.defaultValue ?? items[0]?.value ?? '', 200))
        const activeVal = controlled ? clampStr(p.value, 200) : localVal
        const current = items.find(it => it.value === activeVal) ?? items[0]
        const onSelect = next => {
          if (!controlled) setLocalVal(next)
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, next)
        }
        return h('div', { className: 'dsh-lui-tabs' },
          h('div', { className: 'dsh-lui-tabs-bar', role: 'tablist', ...NO_SELECT_ATTR },
            items.map(it => h('button', {
              key: it.value,
              type: 'button',
              role: 'tab',
              className: 'dsh-lui-tab-btn',
              'aria-selected': current && it.value === current.value,
              'data-active': current && it.value === current.value ? 'true' : undefined,
              onClick: () => onSelect(it.value),
            }, it.label))),
          current && current.content !== undefined
            ? h('div', { role: 'tabpanel' }, renderSub(current.content, depth + 1, 'tab-body', budget, ctx))
            : children)
      }

      function SelectView({ p, ctx }) {
        const [open, setOpen] = React.useState(false)
        const wrapRef = React.useRef(null)
        const options = normalizeOptions(p.options)
        const controlled = p.value !== undefined && isHandler(p.onChange)
        const [localVal, setLocalVal] = React.useState(() => clampStr(p.value ?? options[0]?.value ?? '', 200))
        const val = controlled ? clampStr(p.value, 200) : localVal
        const selected = options.find(o => o.value === val)
        const label = clampStr(p.label ?? '', 120)
        const placeholder = clampStr(p.placeholder ?? formatText(ctx.t, 'selectPlaceholder'), 80)
        const disabled = Boolean(p.disabled)
        const Menu = primitives?.Menu
        const Button = primitives?.Button
        const Chevron = primitives?.IconChevronDownOutlineRegular

        const focusTrigger = () => {
          wrapRef.current?.querySelector?.('.dsh-lui-select-btn')?.focus?.()
        }

        React.useEffect(() => {
          if (!open || Menu || typeof document === 'undefined') return undefined
          const onDown = e => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
          }
          const onKey = e => {
            if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) {
              e.preventDefault()
              e.stopPropagation()
              setOpen(false)
              focusTrigger()
            }
          }
          document.addEventListener('pointerdown', onDown)
          document.addEventListener('keydown', onKey)
          return () => {
            document.removeEventListener('pointerdown', onDown)
            document.removeEventListener('keydown', onKey)
          }
        }, [open, Menu])

        const choose = next => {
          setOpen(false)
          if (!Menu) focusTrigger()
          if (!controlled) setLocalVal(next)
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, next)
        }

        const anchorEl = Button
          ? h(Button, {
            variant: 'outline',
            disabled,
            className: 'dsh-lui-select-btn',
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            'aria-label': label || placeholder,
            onClick: () => setOpen(v => !v),
          },
            h('span', null, selected ? selected.label : placeholder),
            Chevron ? h(Chevron, { size: 13 }) : h('span', { 'aria-hidden': 'true' }, '▾'))
          : h('button', {
            type: 'button',
            disabled,
            className: 'dsh-lui-select-btn',
            'aria-haspopup': 'listbox',
            'aria-expanded': open,
            'aria-label': label || placeholder,
            onClick: () => setOpen(v => !v),
          },
            h('span', null, selected ? selected.label : placeholder),
            h('span', { 'aria-hidden': 'true' }, '▾'))

        const control = Menu
          ? h(Menu, {
            open: open && !disabled,
            onClose: () => setOpen(false),
            portal: true,
            dense: true,
            align: 'start',
            minWidthFromAnchor: true,
            maxVisibleRows: 10,
            selectedId: val,
            anchor: anchorEl,
            items: options.map(o => ({ id: o.value, label: o.label })),
            onSelect: choose,
          })
          : h('div', { ref: wrapRef, className: 'dsh-lui-select-wrap' },
            anchorEl,
            open && !disabled && h('div', { className: 'dsh-lui-select-pop', role: 'listbox' },
              options.map(o => h('button', {
                key: o.value,
                type: 'button',
                role: 'option',
                className: 'dsh-lui-select-opt',
                'aria-selected': o.value === val,
                'data-selected': o.value === val ? 'true' : undefined,
                onClick: () => choose(o.value),
              }, o.label))))

        return h('div', { className: 'dsh-lui-field', ...NO_SELECT_ATTR },
          label ? h('span', { className: 'dsh-lui-field-label' }, label) : null,
          control)
      }

      function StepperView({ p, ctx }) {
        const rawSteps = Array.isArray(p.steps) ? p.steps.slice(0, 20) : []
        const steps = rawSteps.map((s, idx) => typeof s === 'string'
          ? { title: clampStr(s, 140), description: '' }
          : { title: clampStr(s?.title ?? s?.label ?? `Step ${idx + 1}`, 140), description: clampStr(s?.description ?? '', 400) })
        const controlled = p.current !== undefined && isHandler(p.onChange)
        const [localIdx, setLocalIdx] = React.useState(() => Math.max(0, Math.min(Math.max(0, steps.length - 1), Math.trunc(toNum(p.current, 0)))))
        const cur = Math.max(0, Math.min(Math.max(0, steps.length - 1), controlled ? Math.trunc(toNum(p.current, 0)) : localIdx))
        const showControls = p.showControls !== false

        const go = next => {
          const clamped = Math.max(0, Math.min(Math.max(0, steps.length - 1), next))
          if (!controlled) setLocalIdx(clamped)
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, clamped)
        }

        if (steps.length === 0) return null
        const activeStep = steps[cur]

        return h('div', { className: 'dsh-lui-stepper', ...NO_SELECT_ATTR },
          h('div', { className: 'dsh-lui-stepper-pills' },
            steps.map((step, idx) => h('button', {
              key: idx,
              type: 'button',
              className: 'dsh-lui-step-pill',
              'data-state': idx === cur ? 'active' : idx < cur ? 'done' : 'idle',
              'aria-current': idx === cur ? 'step' : undefined,
              onClick: () => go(idx),
            },
              h('span', { className: 'dsh-lui-step-num' }, idx < cur ? '✓' : String(idx + 1)),
              h('span', null, step.title)))),
          activeStep?.description ? h('div', { className: 'dsh-lui-stepper-desc' }, activeStep.description) : null,
          showControls && h('div', { className: 'dsh-lui-stepper-nav' },
            h('button', {
              type: 'button',
              className: 'dsh-lui-btn',
              'data-size': 'sm',
              disabled: cur <= 0,
              onClick: () => go(cur - 1),
            }, formatText(ctx.t, 'prev')),
            h('span', { className: 'dsh-lui-stepper-count' },
              formatText(ctx.t, 'stepOf', { current: cur + 1, total: steps.length })),
            h('button', {
              type: 'button',
              className: 'dsh-lui-btn',
              'data-size': 'sm',
              'data-variant': 'primary',
              disabled: cur >= steps.length - 1,
              onClick: () => go(cur + 1),
            }, formatText(ctx.t, 'next'))))
      }

      function ChecklistView({ p, ctx }) {
        const rawItems = Array.isArray(p.items) ? p.items.slice(0, 60) : []
        const controlled = isHandler(p.onToggle)
        const [localChecked, setLocalChecked] = React.useState(() => {
          const map = {}
          for (let i = 0; i < rawItems.length; i++) {
            const it = rawItems[i]
            const id = clampStr(it?.id ?? String(i), 100)
            map[id] = Boolean(it?.checked)
          }
          return map
        })
        const CheckboxComp = primitives?.Checkbox
        const items = rawItems.map((it, i) => {
          const id = clampStr(it?.id ?? String(i), 100)
          const checked = controlled ? Boolean(it?.checked) : Boolean(localChecked[id])
          return {
            id,
            label: clampStr(it?.label ?? it?.title ?? id, 240),
            note: clampStr(it?.note ?? it?.description ?? '', 300),
            checked,
          }
        })
        const done = items.filter(it => it.checked).length
        const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0

        const toggle = id => {
          if (!controlled) setLocalChecked(prev => ({ ...prev, [id]: !prev[id] }))
          if (isHandler(p.onToggle)) ctx.onEvent?.(p.onToggle.__h, id)
        }

        return h('div', { className: 'dsh-lui-checklist', ...NO_SELECT_ATTR },
          h('div', { className: 'dsh-lui-progress', 'data-tone': done === items.length && items.length > 0 ? 'success' : 'info' },
            h('div', { className: 'dsh-lui-progress-head' },
              h('span', null, formatText(ctx.t, 'doneOf', { done, total: items.length })),
              h('span', { className: 'dsh-lui-progress-val' }, `${pct}%`)),
            h('div', { className: 'dsh-lui-progress-track' },
              h('div', { className: 'dsh-lui-progress-fill', style: { width: `${pct}%` } }))),
          items.map(it => h('div', { key: it.id, className: 'dsh-lui-check-item', 'data-done': it.checked ? 'true' : undefined },
            CheckboxComp
              ? h(CheckboxComp, {
                checked: it.checked,
                label: '',
                'aria-label': it.label,
                onChange: () => toggle(it.id),
              })
              : h('input', {
                type: 'checkbox',
                checked: it.checked,
                'aria-label': it.label,
                onChange: () => toggle(it.id),
              }),
            h('div', { className: 'dsh-lui-check-body', onClick: () => toggle(it.id) },
              h('span', { className: 'dsh-lui-check-text' }, it.label),
              it.note ? h('span', { className: 'dsh-lui-check-note' }, it.note) : null))))
      }

      function BarChartView({ p, ctx }) {
        const [hovered, setHovered] = React.useState(-1)
        const raw = Array.isArray(p.data) ? p.data.slice(0, 32) : []
        const data = raw.map((d, idx) => ({
          label: clampStr(d?.label ?? String(idx + 1), 40),
          value: toNum(d?.value, 0),
          color: safeColor(d?.color, CHART_PALETTE[idx % CHART_PALETTE.length]),
          note: clampStr(d?.note ?? '', 120),
        }))
        if (data.length === 0) return null
        const height = Math.max(80, Math.min(360, Math.round(toNum(p.height, 160))))
        const unit = clampStr(p.unit ?? '', 24)
        const showValues = p.showValues !== false
        const width = 440
        const padT = showValues ? 22 : 10
        const padB = 26
        const padX = 12
        const plotH = Math.max(30, height - padT - padB)
        const maxVal = Math.max(1e-6, ...data.map(d => Math.abs(d.value)))
        const stepW = (width - padX * 2) / data.length
        const barW = Math.max(8, Math.min(44, stepW * 0.64))

        const isSelected = (item, idx) => {
          if (p.selected == null) return false
          if (typeof p.selected === 'number') return p.selected === idx
          if (typeof p.selected === 'object') return p.selected.label === item.label
          return String(p.selected) === item.label
        }

        const pick = (item, idx) => {
          if (!isHandler(p.onSelect)) return
          ctx.onEvent?.(p.onSelect.__h, typeof p.selected === 'number' ? idx : item.label)
        }

        const activeItem = hovered >= 0 ? data[hovered] : data.find((d, i) => isSelected(d, i))

        return h('div', { className: 'dsh-lui-chart', ...NO_SELECT_ATTR },
          h('svg', {
            className: 'dsh-lui-chart-svg',
            viewBox: `0 0 ${width} ${height}`,
            role: 'img',
            'aria-label': clampStr(p.title ?? 'Bar chart', 120),
          },
            h('line', {
              x1: padX,
              x2: width - padX,
              y1: padT + plotH,
              y2: padT + plotH,
              stroke: 'var(--dsw-alias-border-l2)',
              strokeWidth: 1,
            }),
            data.map((item, idx) => {
              const ratio = Math.max(0, Math.min(1, Math.abs(item.value) / maxVal))
              const bh = Math.max(2, ratio * plotH)
              const x = padX + idx * stepW + (stepW - barW) / 2
              const y = padT + plotH - bh
              const sel = isSelected(item, idx)
              const dim = p.selected != null && !sel && hovered !== idx
              const selectable = isHandler(p.onSelect)
              return h('g', {
                key: `${item.label}-${idx}`,
                className: 'dsh-lui-chart-bar',
                role: selectable ? 'button' : undefined,
                tabIndex: selectable ? 0 : undefined,
                'aria-label': `${item.label} ${item.value}${unit ? ` ${unit}` : ''}`,
                opacity: dim ? 0.45 : 1,
                onMouseEnter: () => setHovered(idx),
                onMouseLeave: () => setHovered(-1),
                onClick: () => pick(item, idx),
                onKeyDown: selectable ? e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(item, idx)
                  }
                } : undefined,
              },
                h('rect', {
                  x,
                  y,
                  width: barW,
                  height: bh,
                  rx: 4,
                  fill: item.color,
                  stroke: sel ? 'var(--dsw-alias-label-primary)' : 'none',
                  strokeWidth: sel ? 1.5 : 0,
                }),
                showValues && h('text', {
                  x: x + barW / 2,
                  y: Math.max(12, y - 5),
                  textAnchor: 'middle',
                  fontSize: 10.5,
                  fill: 'var(--dsw-alias-label-secondary)',
                }, `${item.value}${unit ? unit : ''}`),
                h('text', {
                  x: x + barW / 2,
                  y: height - 7,
                  textAnchor: 'middle',
                  fontSize: 10.5,
                  fill: sel ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-tertiary)',
                  fontWeight: sel ? 600 : 400,
                }, item.label.length > 10 ? `${item.label.slice(0, 9)}…` : item.label))
            })),
          activeItem && h('div', { className: 'dsh-lui-chart-tip' },
            h('span', null, activeItem.note ? `${activeItem.label} · ${activeItem.note}` : activeItem.label),
            h('strong', null, `${activeItem.value}${unit ? ` ${unit}` : ''}`)))
      }

      function LineChartView({ p, sparkline, ctx }) {
        const [hovered, setHovered] = React.useState(-1)
        const raw = Array.isArray(p.data) ? p.data.slice(0, 80) : []
        const data = raw.map((d, idx) => typeof d === 'number'
          ? { label: String(idx + 1), value: Number.isFinite(d) ? d : 0, note: '' }
          : {
            label: clampStr(d?.label ?? String(idx + 1), 40),
            value: toNum(d?.value, 0),
            note: clampStr(d?.note ?? '', 120),
          })
        if (data.length === 0) return null
        const height = Math.max(40, Math.min(360, Math.round(toNum(p.height, sparkline ? 56 : 160))))
        const unit = clampStr(p.unit ?? '', 24)
        const showPoints = p.showPoints !== undefined ? Boolean(p.showPoints) : !sparkline
        const width = 440
        const padT = sparkline ? 6 : 16
        const padB = sparkline ? 6 : 26
        const padX = sparkline ? 6 : 18
        const plotW = Math.max(20, width - padX * 2)
        const plotH = Math.max(20, height - padT - padB)
        const vals = data.map(d => d.value)
        const minV = Math.min(...vals)
        const maxV = Math.max(...vals)
        const span = maxV - minV || 1
        const color = safeColor(p.color, 'var(--dsw-alias-brand-primary)')

        const pts = data.map((d, i) => {
          const x = data.length === 1 ? padX + plotW / 2 : padX + (i / (data.length - 1)) * plotW
          const y = padT + plotH - ((d.value - minV) / span) * plotH
          return { x, y, item: d, idx: i }
        })
        const linePath = pts.map(pt => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ')
        const areaPath = `M ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} `
          + pts.map(pt => `L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
          + ` L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`

        const isSelected = (item, idx) => {
          if (p.selected == null) return false
          if (typeof p.selected === 'number') return p.selected === idx
          if (typeof p.selected === 'object') return p.selected.label === item.label
          return String(p.selected) === item.label
        }

        const pick = (item, idx) => {
          if (!isHandler(p.onSelect)) return
          ctx.onEvent?.(p.onSelect.__h, typeof p.selected === 'number' ? idx : item.label)
        }

        const activePt = hovered >= 0 ? pts[hovered] : pts.find(pt => isSelected(pt.item, pt.idx))
        const labelStep = Math.max(1, Math.ceil(data.length / 6))

        return h('div', { className: 'dsh-lui-chart', ...NO_SELECT_ATTR },
          h('svg', {
            className: 'dsh-lui-chart-svg',
            viewBox: `0 0 ${width} ${height}`,
            role: 'img',
            'aria-label': clampStr(p.title ?? 'Line chart', 120),
          },
            !sparkline && h('line', {
              x1: padX,
              x2: width - padX,
              y1: padT + plotH,
              y2: padT + plotH,
              stroke: 'var(--dsw-alias-border-l2)',
              strokeWidth: 1,
            }),
            h('path', { d: areaPath, fill: color, fillOpacity: 0.14 }),
            h('polyline', {
              points: linePath,
              fill: 'none',
              stroke: color,
              strokeWidth: 2,
              strokeLinejoin: 'round',
              strokeLinecap: 'round',
            }),
            pts.map(pt => {
              const sel = isSelected(pt.item, pt.idx)
              const showDot = showPoints || sel || hovered === pt.idx
              const selectable = isHandler(p.onSelect)
              return h('g', {
                key: pt.idx,
                className: 'dsh-lui-chart-bar',
                role: selectable ? 'button' : undefined,
                tabIndex: selectable ? 0 : undefined,
                'aria-label': `${pt.item.label} ${pt.item.value}${unit ? ` ${unit}` : ''}`,
                onMouseEnter: () => setHovered(pt.idx),
                onMouseLeave: () => setHovered(-1),
                onClick: () => pick(pt.item, pt.idx),
                onKeyDown: selectable ? e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(pt.item, pt.idx)
                  }
                } : undefined,
              },
                h('circle', { cx: pt.x, cy: pt.y, r: 10, fill: 'transparent' }),
                showDot && h('circle', {
                  cx: pt.x,
                  cy: pt.y,
                  r: sel || hovered === pt.idx ? 4.5 : 3,
                  fill: color,
                  stroke: 'var(--dsw-alias-bg-base)',
                  strokeWidth: 1.5,
                }),
                !sparkline && (pt.idx % labelStep === 0 || pt.idx === data.length - 1) && h('text', {
                  x: pt.x,
                  y: height - 7,
                  textAnchor: pt.idx === 0 ? 'start' : pt.idx === data.length - 1 ? 'end' : 'middle',
                  fontSize: 10,
                  fill: sel ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-tertiary)',
                }, pt.item.label.length > 10 ? `${pt.item.label.slice(0, 9)}…` : pt.item.label))
            })),
          !sparkline && activePt && h('div', { className: 'dsh-lui-chart-tip' },
            h('span', null, activePt.item.note ? `${activePt.item.label} · ${activePt.item.note}` : activePt.item.label),
            h('strong', null, `${activePt.item.value}${unit ? ` ${unit}` : ''}`)))
      }

      function CopyButtonView({ p, children, ctx }) {
        const [copied, setCopied] = React.useState(false)
        const timerRef = React.useRef(null)
        const text = clampStr(p.text ?? '')
        const label = clampStr(p.label ?? '', 80)
        const ButtonComp = primitives?.Button

        React.useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

        const onClick = () => {
          fireAction(ctx, { kind: 'copy', text })
          setCopied(true)
          if (timerRef.current) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => setCopied(false), 1400)
        }

        const content = copied ? `✓ ${formatText(ctx.t, 'copied')}` : (label || children || formatText(ctx.t, 'copyCode'))
        if (ButtonComp) {
          return h(ButtonComp, {
            variant: p.variant === 'primary' || p.variant === 'ghost' ? p.variant : 'outline',
            size: 'sm',
            ...NO_SELECT_ATTR,
            onClick,
          }, content)
        }
        return h('button', {
          type: 'button',
          className: 'dsh-lui-btn',
          'data-size': 'sm',
          'data-variant': p.variant === 'primary' || p.variant === 'ghost' ? p.variant : 'outline',
          ...NO_SELECT_ATTR,
          onClick,
        }, content)
      }

      function sanitizeSvgProps(rawProps, ctx) {
        const out = {}
        if (!rawProps || typeof rawProps !== 'object') return out
        for (const rawKey of Object.keys(rawProps)) {
          const val = rawProps[rawKey]
          if (val == null) continue
          if (rawKey === 'onClick') {
            if (isHandler(val)) {
              const id = val.__h
              out.onClick = () => ctx.onEvent?.(id, undefined)
              out['data-text-interaction-exclude'] = ''
            }
            continue
          }
          if (rawKey === 'style') {
            const safe = sanitizeStyle(val)
            if (safe) out.style = safe
            continue
          }
          const mapped = Object.hasOwn(SVG_ATTR_ALIAS, rawKey) ? SVG_ATTR_ALIAS[rawKey] : rawKey
          if (!SVG_ATTRS.has(mapped)) continue
          if (mapped === 'href' || mapped === 'xlinkHref') {
            if (typeof val === 'string' && SAFE_HASH_RE.test(val.trim())) {
              out[mapped] = val.trim()
            }
            continue
          }
          if (typeof val === 'string') {
            const trimmed = val.trim()
            if (SVG_FRAGMENT_URL_ATTRS.has(mapped) && SAFE_SVG_FRAGMENT_URL_RE.test(trimmed)) {
              out[mapped] = trimmed
              continue
            }
            if (UNSAFE_CSS_RE.test(val)) continue
            out[mapped] = clampStr(val, 4000)
          } else if (typeof val === 'number' && Number.isFinite(val)) {
            out[mapped] = val
          }
        }
        return out
      }

      function renderChildren(list, depth, budget, ctx) {
        if (!Array.isArray(list) || list.length === 0) return null
        const out = []
        for (let i = 0; i < list.length; i++) {
          if (budget.count >= MAX_NODES) break
          const rendered = renderNode(list[i], depth, i, budget, ctx)
          if (rendered !== null && rendered !== undefined && rendered !== false) out.push(rendered)
        }
        return out.length === 0 ? null : out.length === 1 ? out[0] : out
      }

      function renderButton(p, children, key, ctx) {
        const ButtonComp = primitives?.Button
        const variant = p.variant === 'primary' || p.variant === 'outline' || p.variant === 'ghost' || p.variant === 'danger' ? p.variant : 'outline'
        const size = p.size === 'sm' ? 'sm' : 'md'
        const disabled = Boolean(p.disabled)
        const active = Boolean(p.active)
        const onClick = isHandler(p.onClick) ? () => ctx.onEvent?.(p.onClick.__h, undefined) : undefined

        if (ButtonComp && variant !== 'danger' && !active) {
          return h(ButtonComp, {
            key,
            variant: variant === 'outline' ? 'outline' : variant === 'ghost' ? 'ghost' : 'primary',
            size,
            disabled,
            ...NO_SELECT_ATTR,
            onClick,
          }, children)
        }
        return h('button', {
          key,
          type: 'button',
          className: variant === 'danger' ? 'dsh-lui-btn dsh-lui-btn-danger' : 'dsh-lui-btn',
          'data-variant': variant,
          'data-size': size,
          'data-active': active ? 'true' : undefined,
          disabled,
          ...NO_SELECT_ATTR,
          onClick,
        }, children)
      }

      function renderToggle(p, key, ctx) {
        const SwitchComp = primitives?.Switch
        const label = clampStr(p.label ?? '', 140)
        const desc = clampStr(p.description ?? '', 260)
        const checked = Boolean(p.checked)
        const disabled = Boolean(p.disabled)
        const handleChange = next => {
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, Boolean(next))
        }
        const ctrl = SwitchComp
          ? h(SwitchComp, {
            label: label || 'Toggle',
            checked,
            disabled,
            onChange: handleChange,
          })
          : h('input', {
            type: 'checkbox',
            role: 'switch',
            checked,
            disabled,
            'aria-label': label || 'Toggle',
            onChange: e => handleChange(e.target.checked),
          })
        return h('div', { key, className: 'dsh-lui-toggle-row', ...NO_SELECT_ATTR },
          h('div', { className: 'dsh-lui-toggle-meta' },
            label ? h('span', { className: 'dsh-lui-field-label' }, label) : null,
            desc ? h('span', { className: 'dsh-lui-toggle-desc' }, desc) : null),
          ctrl)
      }

      function renderCheckbox(p, key, ctx) {
        const CheckboxComp = primitives?.Checkbox
        const label = clampStr(p.label ?? '', 180)
        const desc = clampStr(p.description ?? '', 260)
        const checked = Boolean(p.checked)
        const disabled = Boolean(p.disabled)
        const handleChange = next => {
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, Boolean(next))
        }
        if (CheckboxComp && !desc) {
          return h('div', { key, ...NO_SELECT_ATTR },
            h(CheckboxComp, { checked, disabled, label: label || 'Option', onChange: handleChange }))
        }
        return h('label', { key, className: 'dsh-lui-check-row', ...NO_SELECT_ATTR },
          CheckboxComp
            ? h(CheckboxComp, { checked, disabled, label: '', 'aria-label': label || 'Option', onChange: handleChange })
            : h('input', { type: 'checkbox', checked, disabled, onChange: e => handleChange(e.target.checked) }),
          h('div', { className: 'dsh-lui-toggle-meta' },
            label ? h('span', { className: 'dsh-lui-field-label' }, label) : null,
            desc ? h('span', { className: 'dsh-lui-toggle-desc' }, desc) : null))
      }

      const useSafeId = typeof React.useId === 'function' ? React.useId : () => ''
      function SegmentedView({ p, ctx }) {
        const reactId = useSafeId()
        const fallbackRef = React.useRef('')
        if (!reactId && !fallbackRef.current) fallbackRef.current = `s${++segFallbackSeq}`
        const segId = `dsh-lui-seg-${reactId || fallbackRef.current}`
        const options = normalizeOptions(p.options ?? p.items)
        if (options.length === 0) return null
        const value = clampStr(p.value ?? options[0].value, 200)
        const SegComp = primitives?.SegmentedControl
        const onChange = next => {
          if (isHandler(p.onChange)) ctx.onEvent?.(p.onChange.__h, next)
        }
        if (SegComp) {
          return h('div', { ...NO_SELECT_ATTR },
            h(SegComp, {
              id: segId,
              value,
              label: clampStr(p.label ?? 'Options', 80),
              options: options.map(o => ({ value: o.value, label: o.label })),
              onChange,
            }))
        }
        return h('div', { className: 'dsh-lui-seg', role: 'radiogroup', ...NO_SELECT_ATTR },
          options.map(o => h('button', {
            key: o.value,
            type: 'button',
            role: 'radio',
            className: 'dsh-lui-seg-btn',
            'aria-checked': o.value === value,
            'data-active': o.value === value ? 'true' : undefined,
            onClick: () => onChange(o.value),
          }, o.label)))
      }

      function LiveUiInput({ p, ctx }) {
        const InputComp = primitives?.Input
        const inputType = p.type === 'number' ? 'number' : 'text'
        const label = clampStr(p.label ?? '', 120)
        const placeholder = clampStr(p.placeholder ?? '', 160)
        const serverVal = p.value == null ? '' : clampStr(p.value, 4000)
        const disabled = Boolean(p.disabled)
        const min = inputType === 'number' ? toNum(p.min, undefined) : undefined
        const max = inputType === 'number' ? toNum(p.max, undefined) : undefined
        const step = inputType === 'number' ? toNum(p.step, undefined) : undefined

        const [draft, setDraft] = React.useState(serverVal)
        const focusedRef = React.useRef(false)
        const composingRef = React.useRef(false)
        const pendingDraftRef = React.useRef(null)
        const lastServerRef = React.useRef(serverVal)

        React.useEffect(() => {
          if (serverVal === lastServerRef.current) return
          lastServerRef.current = serverVal
          if (!focusedRef.current && !composingRef.current) {
            pendingDraftRef.current = null
            setDraft(serverVal)
          } else if (pendingDraftRef.current !== null && serverVal === pendingDraftRef.current) {
            pendingDraftRef.current = null
            setDraft(serverVal)
          } else if (pendingDraftRef.current === null && !composingRef.current) {
            setDraft(serverVal)
          }
        }, [serverVal])

        const emitValue = raw => {
          if (!isHandler(p.onChange)) return
          if (inputType === 'number') {
            const n = toNum(raw, NaN)
            ctx.onEvent?.(p.onChange.__h, Number.isFinite(n) ? n : 0)
          } else {
            ctx.onEvent?.(p.onChange.__h, raw)
          }
        }

        const handleChange = e => {
          const raw = e.target.value
          setDraft(raw)
          if (composingRef.current || e.nativeEvent?.isComposing) return
          pendingDraftRef.current = raw
          emitValue(raw)
        }

        const handleFocus = () => {
          focusedRef.current = true
        }

        const handleBlur = () => {
          focusedRef.current = false
          composingRef.current = false
          pendingDraftRef.current = null
          setDraft(lastServerRef.current)
        }

        const handleCompositionStart = () => {
          composingRef.current = true
        }

        const handleCompositionEnd = e => {
          composingRef.current = false
          const raw = e.target.value
          setDraft(raw)
          pendingDraftRef.current = raw
          emitValue(raw)
        }

        const handleKeyDown = e => {
          if (e.nativeEvent?.isComposing || e.keyCode === 229) return
        }

        const displayVal = (focusedRef.current || composingRef.current) ? draft : serverVal

        const inputProps = {
          type: inputType,
          value: displayVal,
          placeholder,
          disabled,
          min,
          max,
          step,
          'aria-label': label || placeholder || 'Input',
          onChange: handleChange,
          onFocus: handleFocus,
          onBlur: handleBlur,
          onCompositionStart: handleCompositionStart,
          onCompositionEnd: handleCompositionEnd,
          onKeyDown: handleKeyDown,
        }

        const ctrl = InputComp
          ? h(InputComp, inputProps)
          : h('input', { ...inputProps, className: 'dsh-lui-input-native' })

        return h('div', { className: 'dsh-lui-field', ...NO_SELECT_ATTR },
          label ? h('span', { className: 'dsh-lui-field-label' }, label) : null,
          ctrl)
      }

      const PRIMITIVES = {
        Stack(p, c, depth, key, budget, ctx) {
          const horizontal = p.direction === 'horizontal'
          const style = {
            ...sanitizeStyle(p.style),
            flexDirection: horizontal ? 'row' : 'column',
            gap: resolveGap(p.gap, 10),
            alignItems: resolveFlexAlign(p.align, undefined),
            justifyContent: resolveFlexAlign(p.justify, undefined),
            flexWrap: p.wrap ? 'wrap' : undefined,
          }
          return h('div', { key, className: 'dsh-lui-stack', style }, renderChildren(c, depth + 1, budget, ctx))
        },

        Row(p, c, depth, key, budget, ctx) {
          const style = {
            ...sanitizeStyle(p.style),
            flexDirection: 'row',
            gap: resolveGap(p.gap, 8),
            alignItems: resolveFlexAlign(p.align, 'center'),
            justifyContent: resolveFlexAlign(p.justify, undefined),
            flexWrap: p.wrap === false ? 'nowrap' : 'wrap',
          }
          return h('div', { key, className: 'dsh-lui-stack', style }, renderChildren(c, depth + 1, budget, ctx))
        },

        Grid(p, c, depth, key, budget, ctx) {
          const colsNum = toNum(p.cols, NaN)
          const minW = typeof p.minWidth === 'string' && !UNSAFE_CSS_RE.test(p.minWidth) ? p.minWidth.trim() : '160px'
          const template = Number.isFinite(colsNum) && colsNum >= 1 && colsNum <= 12
            ? `repeat(${Math.trunc(colsNum)}, minmax(0, 1fr))`
            : `repeat(auto-fit, minmax(min(${minW}, 100%), 1fr))`
          const style = {
            ...sanitizeStyle(p.style),
            gap: resolveGap(p.gap, 10),
            gridTemplateColumns: template,
          }
          return h('div', { key, className: 'dsh-lui-grid', style }, renderChildren(c, depth + 1, budget, ctx))
        },

        Card(p, c, depth, key, budget, ctx) {
          const tone = CARD_TONES.has(p.tone) ? p.tone : 'default'
          const title = clampStr(p.title ?? '', 180)
          const subtitle = clampStr(p.subtitle ?? '', 300)
          const footer = p.footer != null ? renderNode(p.footer, depth + 1, 'foot', budget, ctx) : null
          return h('div', {
            key,
            className: 'dsh-lui-card',
            'data-tone': tone,
            'data-compact': p.compact ? 'true' : undefined,
            style: sanitizeStyle(p.style),
          },
            (title || subtitle) ? h('div', { className: 'dsh-lui-card-head' },
              title ? h('div', { className: 'dsh-lui-card-title' }, title) : null,
              subtitle ? h('div', { className: 'dsh-lui-card-sub' }, subtitle) : null) : null,
            renderChildren(c, depth + 1, budget, ctx),
            footer ? h('div', { className: 'dsh-lui-card-foot' }, footer) : null)
        },

        Section(p, c, depth, key, budget, ctx) {
          return h(SectionView, { key, p }, renderChildren(c, depth + 1, budget, ctx))
        },

        Divider(p, _c, _depth, key) {
          const label = clampStr(p.label ?? '', 120)
          return h('div', { key, className: 'dsh-lui-divider', role: 'separator', 'data-labeled': label ? 'true' : 'false' },
            label ? h('span', null, label) : null)
        },

        Heading(p, c, depth, key, budget, ctx) {
          const lv = Math.max(1, Math.min(4, Math.trunc(toNum(p.level, 3))))
          return h(`h${lv}`, { key, className: 'dsh-lui-h', 'data-level': String(lv), style: sanitizeStyle(p.style) },
            renderChildren(c, depth + 1, budget, ctx))
        },

        Text(p, c, depth, key, budget, ctx) {
          const variant = TEXT_VARIANTS.has(p.variant) ? p.variant : 'body'
          const tone = TEXT_TONES.has(p.tone) ? p.tone : 'default'
          const style = {
            ...sanitizeStyle(p.style),
            textAlign: p.align === 'center' || p.align === 'right' || p.align === 'left' ? p.align : undefined,
          }
          return h('p', { key, className: 'dsh-lui-text', 'data-variant': variant, 'data-tone': tone, style },
            renderChildren(c, depth + 1, budget, ctx))
        },

        Md(p, c, _depth, key, _budget, ctx) {
          const text = clampStr(p.content ?? p.text ?? extractPlainText(c))
          const MarkdownText = primitives?.MarkdownText
          if (MarkdownText) {
            return h('div', { key, className: 'dsh-lui-md' },
              h(MarkdownText, { text, labels: makeMdLabels(ctx.t) }))
          }
          return h('div', { key, className: 'dsh-lui-md' }, text)
        },

        Badge(p, c, depth, key, budget, ctx) {
          const TagComp = primitives?.Tag
          const tone = typeof p.tone === 'string' && TAG_TONES.has(p.tone) ? p.tone : 'neutral'
          const children = renderChildren(c, depth + 1, budget, ctx) ?? clampStr(p.label ?? p.text ?? '', 120)
          if (TagComp) return h(TagComp, { key, tone: normalizeTagTone(tone) }, children)
          return h('span', { key, className: 'dsh-lui-badge', 'data-tone': tone }, children)
        },

        Metric(p, _c, _depth, key) {
          const tone = CARD_TONES.has(p.tone) ? p.tone : 'default'
          const label = clampStr(p.label ?? '', 120)
          const value = p.value != null ? clampStr(p.value, 80) : '—'
          const unit = clampStr(p.unit ?? '', 24)
          const delta = clampStr(p.delta ?? '', 40)
          const hint = clampStr(p.hint ?? '', 160)
          return h('div', { key, className: 'dsh-lui-metric', 'data-tone': tone, style: sanitizeStyle(p.style) },
            label ? h('div', { className: 'dsh-lui-metric-label' }, label) : null,
            h('div', { className: 'dsh-lui-metric-row' },
              h('span', { className: 'dsh-lui-metric-val' }, value),
              unit ? h('span', { className: 'dsh-lui-metric-unit' }, unit) : null,
              delta ? h('span', { className: 'dsh-lui-metric-delta' }, delta) : null),
            hint ? h('div', { className: 'dsh-lui-metric-hint' }, hint) : null)
        },

        Callout(p, c, depth, key, budget, ctx) {
          const tone = CALLOUT_TONES.has(p.tone) ? p.tone : 'info'
          const title = clampStr(p.title ?? '', 160)
          return h('div', { key, className: 'dsh-lui-callout', 'data-tone': tone, role: tone === 'danger' ? 'alert' : 'note' },
            title ? h('div', { className: 'dsh-lui-callout-title' }, title) : null,
            renderChildren(c, depth + 1, budget, ctx))
        },

        Progress(p, _c, _depth, key) {
          const max = Math.max(1e-6, toNum(p.max, 100))
          const val = Math.max(0, Math.min(max, toNum(p.value, 0)))
          const pct = Math.round((val / max) * 100)
          const label = clampStr(p.label ?? '', 140)
          const showValue = p.showValue !== false
          const tone = CALLOUT_TONES.has(p.tone) ? p.tone : 'info'
          return h('div', {
            key,
            className: 'dsh-lui-progress',
            'data-tone': tone,
            role: 'progressbar',
            'aria-valuenow': val,
            'aria-valuemin': 0,
            'aria-valuemax': max,
            'aria-label': label || 'Progress',
          },
            (label || showValue) && h('div', { className: 'dsh-lui-progress-head' },
              h('span', null, label),
              showValue && h('span', { className: 'dsh-lui-progress-val' }, `${pct}%`)),
            h('div', { className: 'dsh-lui-progress-track' },
              h('div', { className: 'dsh-lui-progress-fill', style: { width: `${pct}%` } })))
        },

        KV(p, _c, _depth, key) {
          const items = Array.isArray(p.items)
            ? p.items.slice(0, 60)
            : (p.label != null || p.value != null ? [{ label: p.label, value: p.value, tone: p.tone }] : [])
          return h('dl', { key, className: 'dsh-lui-kv' },
            items.map((it, idx) => h(React.Fragment, { key: idx },
              h('dt', { className: 'dsh-lui-kv-k' }, clampStr(it?.label ?? '', 120)),
              h('dd', { className: 'dsh-lui-kv-v', 'data-tone': TEXT_TONES.has(it?.tone) ? it.tone : undefined },
                clampStr(it?.value ?? '', 500)))))
        },

        Table(p, _c, _depth, key, _budget, ctx) {
          return h(TableView, { key, p, t: ctx.t })
        },

        Code(p, c, _depth, key, _budget, ctx) {
          return h(CodeView, { key, p, textFallback: extractPlainText(c), ctx })
        },

        Diff(p, _c, _depth, key, _budget, ctx) {
          return h(DiffView, { key, p, t: ctx.t })
        },

        Slider(p, _c, _depth, key, _budget, ctx) {
          return h(SliderView, { key, p, ctx })
        },

        Button(p, c, depth, key, budget, ctx) {
          return renderButton(p, renderChildren(c, depth + 1, budget, ctx) ?? clampStr(p.label ?? '', 120), key, ctx)
        },

        Toggle(p, _c, _depth, key, _budget, ctx) {
          return renderToggle(p, key, ctx)
        },

        Checkbox(p, _c, _depth, key, _budget, ctx) {
          return renderCheckbox(p, key, ctx)
        },

        Segmented(p, _c, _depth, key, _budget, ctx) {
          return h(SegmentedView, { key, p, ctx })
        },

        Tabs(p, c, depth, key, budget, ctx) {
          return h(TabsView, {
            key,
            p,
            renderSub: renderNode,
            budget,
            depth,
            ctx,
          }, renderChildren(c, depth + 1, budget, ctx))
        },

        Select(p, _c, _depth, key, _budget, ctx) {
          return h(SelectView, { key, p, ctx })
        },

        Input(p, _c, _depth, key, _budget, ctx) {
          return h(LiveUiInput, { key, p, ctx })
        },

        Stepper(p, _c, _depth, key, _budget, ctx) {
          return h(StepperView, { key, p, ctx })
        },

        Checklist(p, _c, _depth, key, _budget, ctx) {
          return h(ChecklistView, { key, p, ctx })
        },

        BarChart(p, _c, _depth, key, _budget, ctx) {
          return h(BarChartView, { key, p, ctx })
        },

        LineChart(p, _c, _depth, key, _budget, ctx) {
          return h(LineChartView, { key, p, sparkline: false, ctx })
        },

        Sparkline(p, _c, _depth, key, _budget, ctx) {
          return h(LineChartView, { key, p, sparkline: true, ctx })
        },

        Svg(p, c, depth, key, budget, ctx) {
          return h('div', { key, className: 'dsh-lui-svg-box' },
            h('svg', sanitizeSvgProps(p, ctx), renderChildren(c, depth + 1, budget, ctx)))
        },

        FileRef(p, c, depth, key, budget, ctx) {
          const pathStr = clampStr(p.path ?? '', 500)
          if (!pathStr) return null
          const line = Number.isInteger(p.line) ? p.line : undefined
          const column = Number.isInteger(p.column) ? p.column : undefined
          const label = clampStr(p.label ?? '', 200)
          const FileTypeIcon = primitives?.FileTypeIcon
          const PathLabel = primitives?.PathLabel
          const locText = line != null ? (column != null ? `:${line}:${column}` : `:${line}`) : ''
          return h('button', {
            key,
            type: 'button',
            className: 'dsh-lui-file-btn',
            ...NO_SELECT_ATTR,
            onClick: () => fireAction(ctx, { kind: 'openFile', path: pathStr, line, column }),
          },
            FileTypeIcon ? h(FileTypeIcon, { path: pathStr, size: 14 }) : null,
            label
              ? h('span', null, label)
              : PathLabel
                ? h(PathLabel, { path: pathStr })
                : h('span', null, renderChildren(c, depth + 1, budget, ctx) ?? pathStr),
            locText ? h('span', { className: 'dsh-lui-file-loc' }, locText) : null)
        },

        PromptButton(p, c, depth, key, budget, ctx) {
          const promptText = clampStr(p.prompt ?? '', 4000)
          const label = clampStr(p.label ?? '', 140) || renderChildren(c, depth + 1, budget, ctx) || promptText.slice(0, 60)
          const syntheticProps = {
            variant: p.variant || 'outline',
            size: p.size || 'sm',
            disabled: Boolean(p.disabled) || !promptText,
          }
          const ButtonComp = primitives?.Button
          const onClick = () => {
            if (promptText) fireAction(ctx, { kind: 'fillPrompt', text: promptText })
          }
          if (ButtonComp && syntheticProps.variant !== 'danger') {
            return h(ButtonComp, {
              key,
              variant: syntheticProps.variant === 'primary' ? 'primary' : syntheticProps.variant === 'ghost' ? 'ghost' : 'outline',
              size: syntheticProps.size,
              disabled: syntheticProps.disabled,
              ...NO_SELECT_ATTR,
              onClick,
            }, label)
          }
          return h('button', {
            key,
            type: 'button',
            className: 'dsh-lui-btn',
            'data-variant': syntheticProps.variant,
            'data-size': syntheticProps.size,
            disabled: syntheticProps.disabled,
            ...NO_SELECT_ATTR,
            onClick,
          }, label)
        },

        CopyButton(p, c, depth, key, budget, ctx) {
          return h(CopyButtonView, { key, p, ctx }, renderChildren(c, depth + 1, budget, ctx))
        },
      }

      PRIMITIVES.Markdown = PRIMITIVES.Md
      PRIMITIVES.Tag = PRIMITIVES.Badge
      PRIMITIVES.KeyValue = PRIMITIVES.KV
      PRIMITIVES.Switch = PRIMITIVES.Toggle

      const SAFE_HTML_TAGS = new Set([
        'div', 'span', 'p', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li',
        'hr', 'br', 'small', 'h1', 'h2', 'h3', 'h4', 'button', 'input', 'label',
      ])

      function renderSafeHtml(tag, p, c, depth, key, budget, ctx) {
        if (tag === 'hr') return h('div', { key, className: 'dsh-lui-divider', role: 'separator', 'data-labeled': 'false' })
        if (tag === 'br') return h('br', { key })
        if (tag === 'button') {
          return renderButton(p, renderChildren(c, depth + 1, budget, ctx), key, ctx)
        }
        if (tag === 'input') {
          if (p.type === 'range') return h(SliderView, { key, p, ctx })
          if (p.type === 'checkbox') return renderCheckbox(p, key, ctx)
          return h(LiveUiInput, { key, p, ctx })
        }
        const safeProps = { key }
        const st = sanitizeStyle(p.style)
        if (st) safeProps.style = st
        if (tag === 'code') safeProps.className = 'dsh-lui-inline-code'
        else if (tag === 'ul' || tag === 'ol') safeProps.className = 'dsh-lui-list'
        else if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
          safeProps.className = 'dsh-lui-h'
          safeProps['data-level'] = tag.slice(1)
        } else if (tag === 'pre') safeProps.className = 'dsh-lui-code-pre'
        if (isHandler(p.onClick)) {
          const id = p.onClick.__h
          safeProps.onClick = () => ctx.onEvent?.(id, undefined)
          safeProps['data-text-interaction-exclude'] = ''
        }
        return h(tag, safeProps, renderChildren(c, depth + 1, budget, ctx))
      }

      function renderNode(node, depth, key, budget, ctx) {
        if (node == null || typeof node === 'boolean' || depth > MAX_DEPTH || budget.count >= MAX_NODES) return null
        if (typeof node === 'string') return clampStr(node)
        if (typeof node === 'number') return Number.isFinite(node) ? String(node) : null
        if (Array.isArray(node)) {
          const items = []
          for (let i = 0; i < node.length; i++) {
            if (budget.count >= MAX_NODES) break
            const child = renderNode(node[i], depth, `${key}-${i}`, budget, ctx)
            if (child !== null && child !== undefined && child !== false) items.push(child)
          }
          return items.length === 0 ? null : items
        }
        if (typeof node !== 'object') return null
        const tag = typeof node.t === 'string' ? node.t : (typeof node.type === 'string' ? node.type : '')
        if (!tag) return null
        budget.count += 1
        const p = node.p && typeof node.p === 'object' ? node.p : (node.props && typeof node.props === 'object' ? node.props : {})
        const c = Array.isArray(node.c) ? node.c : (Array.isArray(node.children) ? node.children : [])

        if (tag === 'Fragment') {
          return h(React.Fragment, { key }, renderChildren(c, depth + 1, budget, ctx))
        }
        if (Object.hasOwn(PRIMITIVES, tag)) {
          return PRIMITIVES[tag](p, c, depth, key, budget, ctx)
        }
        if (SVG_TAGS.has(tag)) {
          if (tag === 'svg') {
            return h('div', { key, className: 'dsh-lui-svg-box' },
              h('svg', sanitizeSvgProps(p, ctx), renderChildren(c, depth + 1, budget, ctx)))
          }
          return h(tag, { key, ...sanitizeSvgProps(p, ctx) }, renderChildren(c, depth + 1, budget, ctx))
        }
        if (SAFE_HTML_TAGS.has(tag)) {
          return renderSafeHtml(tag, p, c, depth, key, budget, ctx)
        }
        return null
      }

      function LiveUiRenderer({ tree, onEvent, onAction, openFile, cwd, t }) {
        const ctx = { onEvent, onAction, openFile, cwd, t }
        const budget = { count: 0 }
        return h('div', { className: 'dsh-lui-body' }, renderNode(tree, 0, 'root', budget, ctx))
      }

      const PRIMITIVE_NAMES = Object.freeze(Object.keys(PRIMITIVES))

      return { LiveUiRenderer, PRIMITIVE_NAMES, LIVE_UI_STYLES }
    },
    meta: () => ({
      stylesheets: {
        'client.renderer.css': {
          text: () => LIVE_UI_STYLES,
        },
      },
    }),
  })
})()
