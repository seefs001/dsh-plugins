(function(){const J=`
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
`;window.__ModuleLoader__.load({id:"dsh-live-ui",chunk:"client.renderer.js",factory(ee){const N=ee("react");let T=null;try{T=ee("@deepseek-ai/dsh-client-ui-primitives")}catch{}const a=N.createElement,K=400,me=16,ve=16e3,C={"data-text-interaction-exclude":""},P=/url\s*\(|expression\s*\(|javascript\s*:|@import|behavior\s*:/i,ge=/^#[A-Za-z0-9_-]+$/,ae={xs:4,sm:8,md:12,lg:18},te=new Set(["neutral","info","success","warning","danger","accent"]),se=new Set(["default","subtle","accent","info","success","warning","danger"]),le=new Set(["info","success","warning","danger"]),ie=new Set(["default","accent","success","warning","danger"]),we=new Set(["body","muted","mono","caption","strong"]),re=["var(--dsw-alias-brand-primary)","var(--dsw-alias-chart-messages, var(--dsw-alias-state-business-primary))","var(--dsw-alias-state-success-primary)","var(--dsw-alias-state-warn-primary)","var(--dsw-alias-chart-tools, var(--dsw-alias-state-error-primary))","var(--dsw-alias-chart-system, var(--dsw-alias-label-secondary))"],ye=new Set(["width","height","minWidth","maxWidth","minHeight","maxHeight","flex","flexGrow","flexShrink","gap","padding","margin","textAlign","opacity","color","background","backgroundColor","borderColor","borderRadius","fontWeight","fontSize","gridColumn"]),xe=new Set(["svg","g","path","circle","ellipse","rect","line","polyline","polygon","text","tspan","defs","linearGradient","radialGradient","stop","clipPath","marker","title"]),ne={class:"className","fill-opacity":"fillOpacity","fill-rule":"fillRule","stroke-width":"strokeWidth","stroke-opacity":"strokeOpacity","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","stroke-dasharray":"strokeDasharray","stroke-dashoffset":"strokeDashoffset","stroke-miterlimit":"strokeMiterlimit","font-family":"fontFamily","font-size":"fontSize","font-weight":"fontWeight","letter-spacing":"letterSpacing","text-anchor":"textAnchor","dominant-baseline":"dominantBaseline","alignment-baseline":"alignmentBaseline","stop-color":"stopColor","stop-opacity":"stopOpacity","clip-path":"clipPath","clip-rule":"clipRule","marker-start":"markerStart","marker-mid":"markerMid","marker-end":"markerEnd","vector-effect":"vectorEffect",ariaLabel:"aria-label","xlink:href":"xlinkHref"},ke=new Set(["viewBox","width","height","preserveAspectRatio","id","className","role","aria-label","tabIndex","fill","fillOpacity","fillRule","stroke","strokeWidth","strokeOpacity","strokeLinecap","strokeLinejoin","strokeDasharray","strokeDashoffset","strokeMiterlimit","opacity","transform","fontFamily","fontSize","fontWeight","letterSpacing","textAnchor","dominantBaseline","alignmentBaseline","offset","stopColor","stopOpacity","gradientUnits","gradientTransform","x1","y1","x2","y2","cx","cy","r","rx","ry","fx","fy","d","points","x","y","dx","dy","clipPath","clipRule","markerStart","markerMid","markerEnd","markerWidth","markerHeight","refX","refY","orient","pathLength","vectorEffect","href","xlinkHref"]),Ne={prev:"Prev",next:"Next",stepOf:"Step {current} of {total}",doneOf:"{done} / {total} done",searchPlaceholder:"Filter rows\u2026",noRows:"No matching rows",removed:"removed",added:"added",before:"Before",after:"After",copyCode:"Copy",copied:"Copied",selectPlaceholder:"Select\u2026"};function A(e,l,r){let t=typeof e=="function"?e(l,r):"";return(!t||t===l)&&(t=Ne[l]||l),!r||typeof t!="string"?t:t.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g,(i,s,n)=>{const o=s||n;return r[o]!=null?String(r[o]):""})}function M(e){return!!(e&&typeof e=="object"&&typeof e.__h=="string")}function f(e,l=ve){return typeof e=="string"?e.length>l?e.slice(0,l):e:typeof e=="number"&&Number.isFinite(e)?String(e):""}function _(e,l){if(typeof e=="number")return Number.isFinite(e)?e:l;if(typeof e=="string"){const r=e.trim();if(r!==""){const t=Number(r);return Number.isFinite(t)?t:l}}return l}const oe={start:"flex-start",end:"flex-end",center:"center",between:"space-between",around:"space-around",evenly:"space-evenly",stretch:"stretch",baseline:"baseline"};function W(e,l){if(typeof e!="string")return l;const r=e.trim().toLowerCase();return r?Object.hasOwn(oe,r)?oe[r]:e:l}function X(e,l=10){return typeof e=="number"&&Number.isFinite(e)?Math.max(0,Math.min(48,e)):typeof e=="string"&&Object.hasOwn(ae,e)?ae[e]:l}function B(e){if(!e||typeof e!="object"||Array.isArray(e))return;const l={};let r=!1;for(const t of Object.keys(e)){if(!ye.has(t))continue;const i=e[t];if(typeof i=="number"&&Number.isFinite(i))l[t]=i,r=!0;else if(typeof i=="string"){const s=i.trim();s&&s.length<=160&&!P.test(s)&&(l[t]=s,r=!0)}}return r?l:void 0}function H(e,l=0){if(e==null||l>8)return"";if(typeof e=="string")return f(e);if(typeof e=="number"&&Number.isFinite(e))return String(e);if(Array.isArray(e))return e.map(r=>H(r,l+1)).join("");if(typeof e=="object"){const r=Array.isArray(e.c)?e.c:Array.isArray(e.children)?e.children:null;if(r)return H(r,l+1)}return""}function U(e){if(!Array.isArray(e))return[];const l=[];for(let r=0;r<e.length&&r<100;r++){const t=e[r];if(typeof t=="string"||typeof t=="number"&&Number.isFinite(t)){const i=f(t,200);l.push({value:i,label:i})}else if(t&&typeof t=="object"){const i=t.value!=null?f(t.value,200):f(t.label,200),s=f(t.label??t.title??i,200);l.push({value:i,label:s,content:t.content})}}return l}function Ce(e){const l=typeof e=="string"?e.trim().toLowerCase():"";return l==="accent"?"info":l==="error"?"danger":l==="warn"?"warning":te.has(l)?l:"neutral"}function de(e,l){if(typeof e!="string")return l;const r=e.trim();return!r||r.length>64||P.test(r)?l:r}function ce(e,l){const r=Math.min(e.length,250),t=Math.min(l.length,250),i=e.slice(0,r),s=l.slice(0,t),n=Array.from({length:r+1},()=>new Uint16Array(t+1));for(let p=r-1;p>=0;p--)for(let u=t-1;u>=0;u--)n[p][u]=i[p]===s[u]?n[p+1][u+1]+1:Math.max(n[p+1][u],n[p][u+1]);const o=[];let d=0,c=0;for(;d<r&&c<t;)i[d]===s[c]?(o.push({kind:"eq",text:i[d]}),d++,c++):n[d+1][c]>=n[d][c+1]?(o.push({kind:"del",text:i[d]}),d++):(o.push({kind:"add",text:s[c]}),c++);for(;d<r;)o.push({kind:"del",text:i[d++]});for(;c<t;)o.push({kind:"add",text:s[c++]});return o}function Se(e){return{code:{copyLabel:A(e,"copyCode"),copiedLabel:A(e,"copied"),toolbarLabels:{codeLabel:"Code",wrapLabel:"Wrap",unwrapLabel:"Unwrap"}},footnotes:"Footnotes"}}function G(e,l){if(typeof e.onAction=="function"){e.onAction(l);return}l.kind==="openFile"&&typeof e.openFile=="function"&&e.openFile(l.path,{line:l.line,column:l.column})}function _e({p:e,children:l}){const r=!!e.collapsible,[t,i]=N.useState(()=>e.defaultOpen!==!1),s=f(e.title,200),n=f(e.description,400),o=T?.DisclosureRow,d=T?.IconChevronRightOutlineRegular;return r&&o&&s?a("div",{className:"dsh-lui-section",...C},a(o,{icon:d?a(d,{size:14}):null,title:s,open:t,expandable:!0,expandOnRowClick:!0,previewChevron:!0,keepContentWhenOpen:!!n,collapsedContent:n?a("span",{className:"dsh-lui-section-desc"},n):void 0,onToggle:()=>i(c=>!c)},a("div",{className:"dsh-lui-section-body"},l))):r?a("section",{className:"dsh-lui-section"},a("button",{type:"button",className:"dsh-lui-section-btn","aria-expanded":t,...C,onClick:()=>i(c=>!c)},a("span",null,s||"Section"),a("span",{"aria-hidden":"true"},t?"\u25BE":"\u25B8")),n?a("div",{className:"dsh-lui-section-desc"},n):null,t?a("div",{className:"dsh-lui-section-body"},l):null):a("section",{className:"dsh-lui-section"},s||n?a("div",{className:"dsh-lui-section-head"},s?a("h3",{className:"dsh-lui-h","data-level":"3"},s):null,n?a("div",{className:"dsh-lui-section-desc"},n):null):null,a("div",{className:"dsh-lui-section-body"},l))}function Ae({p:e,t:l}){const[r,t]=N.useState(null),[i,s]=N.useState(!0),[n,o]=N.useState(""),d=N.useMemo(()=>{const h=Array.isArray(e.columns)?e.columns:[];if(h.length>0)return h.slice(0,24).map((g,y)=>{if(typeof g=="string")return{key:g,label:g,align:"left",sortable:!0,idx:y};const k=f(g?.key??String(y),120);return{key:k,label:f(g?.label??k,120),align:g?.align==="right"||g?.align==="center"?g.align:"left",sortable:g?.sortable!==!1,idx:y}});const w=Array.isArray(e.rows)&&e.rows[0];return w&&typeof w=="object"&&!Array.isArray(w)?Object.keys(w).slice(0,24).map((g,y)=>({key:g,label:g,align:"left",sortable:!0,idx:y})):[]},[e.columns,e.rows]),c=N.useMemo(()=>{const h=Array.isArray(e.rows)?e.rows.slice(0,200):[],w=n.trim().toLowerCase(),g=w?h.filter(y=>d.some(k=>{const S=Array.isArray(y)?y[k.idx]:y?.[k.key];return f(S??"",500).toLowerCase().includes(w)})):h.slice();if(r){const y=d.find(k=>k.key===r);y&&g.sort((k,S)=>{const E=Array.isArray(k)?k[y.idx]:k?.[y.key],b=Array.isArray(S)?S[y.idx]:S?.[y.key],x=_(E,NaN),R=_(b,NaN),j=Number.isFinite(x)&&Number.isFinite(R)?x-R:f(E??"",200).localeCompare(f(b??"",200));return i?j:-j})}return g},[e.rows,d,n,r,i]),p=h=>{r===h?s(w=>!w):(t(h),s(!0))},u=T?.Input,v=e.searchable?u?a(u,{value:n,placeholder:A(l,"searchPlaceholder"),"aria-label":A(l,"searchPlaceholder"),onChange:h=>o(h.target.value),onKeyDown:h=>{h.nativeEvent?.isComposing||h.keyCode}}):a("input",{type:"text",className:"dsh-lui-input-native",value:n,placeholder:A(l,"searchPlaceholder"),"aria-label":A(l,"searchPlaceholder"),onChange:h=>o(h.target.value),onKeyDown:h=>{h.nativeEvent?.isComposing||h.keyCode}}):null;return a("div",{className:"dsh-lui-table-wrap",...C},v,a("div",{className:"dsh-lui-table-scroll"},a("table",{className:"dsh-lui-table","data-compact":e.compact?"true":void 0},d.length>0&&a("thead",null,a("tr",null,d.map(h=>a("th",{key:h.key,style:{textAlign:h.align}},h.sortable?a("button",{type:"button",className:"dsh-lui-th-btn",onClick:()=>p(h.key)},h.label,r===h.key?a("span",null,i?"\u25B4":"\u25BE"):null):h.label)))),a("tbody",null,c.length===0?a("tr",null,a("td",{colSpan:Math.max(1,d.length),className:"dsh-lui-table-empty"},A(l,"noRows"))):c.map((h,w)=>a("tr",{key:w},d.map(g=>{const y=Array.isArray(h)?h[g.idx]:h?.[g.key];return a("td",{key:g.key,style:{textAlign:g.align}},f(y??"",1e3))})))))))}function Me({p:e,textFallback:l,ctx:r}){const[t,i]=N.useState(!1),s=N.useRef(null),n=f(e.code!=null?e.code:l),o=f(e.language??e.lang??"",40),d=f(e.title??o,80);N.useEffect(()=>()=>{s.current&&clearTimeout(s.current)},[]);const c=()=>{G(r,{kind:"copy",text:n}),i(!0),s.current&&clearTimeout(s.current),s.current=setTimeout(()=>i(!1),1400)};return a("div",{className:"dsh-lui-code-box"},a("div",{className:"dsh-lui-code-bar",...C},a("span",null,d||"code"),a("button",{type:"button",className:"dsh-lui-copy-mini",onClick:c},t?`\u2713 ${A(r.t,"copied")}`:A(r.t,"copyCode"))),a("pre",{className:"dsh-lui-code-pre"},a("code",null,n)))}function ze({p:e,t:l}){const r=f(e.before??""),t=f(e.after??""),i=e.mode==="split"?"split":"inline",s=f(e.title??"",160),n=r.split(`
`),o=t.split(`
`);if(i==="inline"&&n.length===1&&o.length===1){const h=r.split(/(\s+)/),w=t.split(/(\s+)/),g=ce(h,w);let y=0,k=0;for(const S of g)S.kind==="add"&&S.text.trim()?y++:S.kind==="del"&&S.text.trim()&&k++;return a("div",{className:"dsh-lui-diff"},a("div",{className:"dsh-lui-diff-head"},a("span",null,s||"Diff"),a("span",{className:"dsh-lui-diff-stats"},a("span",{className:"dsh-lui-diff-stat-add"},`+${y}`),a("span",{className:"dsh-lui-diff-stat-del"},`-${k}`))),a("div",{className:"dsh-lui-diff-lines"},a("div",{className:"dsh-lui-diff-line"},g.map((S,E)=>S.kind==="add"?a("span",{key:E,className:"dsh-lui-diff-word-add"},S.text):S.kind==="del"?a("span",{key:E,className:"dsh-lui-diff-word-del"},S.text):a("span",{key:E},S.text)))))}const c=ce(n,o);let p=0,u=0;for(const h of c)h.kind==="add"?p++:h.kind==="del"&&u++;const v=h=>h.map((w,g)=>a("div",{key:g,className:"dsh-lui-diff-line","data-kind":w.kind},a("span",{className:"dsh-lui-diff-sign"},w.kind==="add"?"+":w.kind==="del"?"-":" "),a("span",null,w.text||" ")));return a("div",{className:"dsh-lui-diff"},a("div",{className:"dsh-lui-diff-head"},a("span",null,s||"Diff"),a("span",{className:"dsh-lui-diff-stats"},a("span",{className:"dsh-lui-diff-stat-add"},`+${p} ${A(l,"added")}`),a("span",{className:"dsh-lui-diff-stat-del"},`-${u} ${A(l,"removed")}`))),i==="split"?a("div",{className:"dsh-lui-diff-split dsh-lui-diff-lines"},a("div",{className:"dsh-lui-diff-col"},a("div",{className:"dsh-lui-diff-col-title"},A(l,"before")),v(c.filter(h=>h.kind!=="add"))),a("div",{className:"dsh-lui-diff-col"},a("div",{className:"dsh-lui-diff-col-title"},A(l,"after")),v(c.filter(h=>h.kind!=="del")))):a("div",{className:"dsh-lui-diff-lines"},v(c)))}function ue({p:e,ctx:l}){const r=_(e.min,0),t=_(e.max,100),i=Math.max(1e-9,_(e.step,1)),s=e.value!==void 0&&M(e.onChange),[n,o]=N.useState(()=>_(e.value,r)),d=s?_(e.value,r):n,c=f(e.unit??"",24),p=f(e.label??"",120),u=e.showValue!==!1,v=Array.isArray(e.marks)?e.marks.slice(0,12):null,h=w=>{const g=_(w.target.value,d);s||o(g),M(e.onChange)&&l.onEvent?.(e.onChange.__h,g)};return a("div",{className:"dsh-lui-field",...C},(p||u)&&a("div",{className:"dsh-lui-field-head"},a("span",{className:"dsh-lui-field-label"},p),u&&a("span",{className:"dsh-lui-slider-val"},`${d}${c?` ${c}`:""}`)),a("input",{type:"range",className:"dsh-lui-slider-input",min:r,max:t,step:i,value:d,disabled:!!e.disabled,"aria-label":p||"Slider",onChange:h}),v&&v.length>0&&a("div",{className:"dsh-lui-slider-marks"},v.map((w,g)=>a("span",{key:g},f(typeof w=="object"&&w?w.label??w.value:w,40)))))}function Te({p:e,children:l,renderSub:r,budget:t,depth:i,ctx:s}){const n=U(e.items??e.options),o=e.value!==void 0,[d,c]=N.useState(()=>f(e.defaultValue??n[0]?.value??"",200)),p=o?f(e.value,200):d,u=n.find(h=>h.value===p)??n[0],v=h=>{o||c(h),M(e.onChange)&&s.onEvent?.(e.onChange.__h,h)};return a("div",{className:"dsh-lui-tabs"},a("div",{className:"dsh-lui-tabs-bar",role:"tablist",...C},n.map(h=>a("button",{key:h.value,type:"button",role:"tab",className:"dsh-lui-tab-btn","aria-selected":u&&h.value===u.value,"data-active":u&&h.value===u.value?"true":void 0,onClick:()=>v(h.value)},h.label))),u&&u.content!==void 0?a("div",{role:"tabpanel"},r(u.content,i+1,"tab-body",t,s)):l)}function Ee({p:e,ctx:l}){const[r,t]=N.useState(!1),i=N.useRef(null),s=U(e.options),n=e.value!==void 0&&M(e.onChange),[o,d]=N.useState(()=>f(e.value??s[0]?.value??"",200)),c=n?f(e.value,200):o,p=s.find(b=>b.value===c),u=f(e.label??"",120),v=f(e.placeholder??A(l.t,"selectPlaceholder"),80),h=!!e.disabled,w=T?.Menu,g=T?.Button,y=T?.IconChevronDownOutlineRegular;N.useEffect(()=>{if(!r||w)return;const b=x=>{i.current&&!i.current.contains(x.target)&&t(!1)};return document.addEventListener("pointerdown",b),()=>document.removeEventListener("pointerdown",b)},[r,w]);const k=b=>{t(!1),n||d(b),M(e.onChange)&&l.onEvent?.(e.onChange.__h,b)},S=g?a(g,{variant:"outline",disabled:h,className:"dsh-lui-select-btn","aria-haspopup":"menu","aria-expanded":r,"aria-label":u||v,onClick:()=>t(b=>!b)},a("span",null,p?p.label:v),y?a(y,{size:13}):a("span",{"aria-hidden":"true"},"\u25BE")):a("button",{type:"button",disabled:h,className:"dsh-lui-select-btn","aria-haspopup":"listbox","aria-expanded":r,"aria-label":u||v,onClick:()=>t(b=>!b)},a("span",null,p?p.label:v),a("span",{"aria-hidden":"true"},"\u25BE")),E=w?a(w,{open:r&&!h,onClose:()=>t(!1),portal:!0,dense:!0,align:"start",minWidthFromAnchor:!0,maxVisibleRows:10,selectedId:c,anchor:S,items:s.map(b=>({id:b.value,label:b.label})),onSelect:k}):a("div",{ref:i,className:"dsh-lui-select-wrap"},S,r&&!h&&a("div",{className:"dsh-lui-select-pop",role:"listbox"},s.map(b=>a("button",{key:b.value,type:"button",role:"option",className:"dsh-lui-select-opt","aria-selected":b.value===c,"data-selected":b.value===c?"true":void 0,onClick:()=>k(b.value)},b.label))));return a("div",{className:"dsh-lui-field",...C},u?a("span",{className:"dsh-lui-field-label"},u):null,E)}function $e({p:e,ctx:l}){const t=(Array.isArray(e.steps)?e.steps.slice(0,20):[]).map((u,v)=>typeof u=="string"?{title:f(u,140),description:""}:{title:f(u?.title??u?.label??`Step ${v+1}`,140),description:f(u?.description??"",400)}),i=e.current!==void 0&&M(e.onChange),[s,n]=N.useState(()=>Math.max(0,Math.min(Math.max(0,t.length-1),Math.trunc(_(e.current,0))))),o=Math.max(0,Math.min(Math.max(0,t.length-1),i?Math.trunc(_(e.current,0)):s)),d=e.showControls!==!1,c=u=>{const v=Math.max(0,Math.min(Math.max(0,t.length-1),u));i||n(v),M(e.onChange)&&l.onEvent?.(e.onChange.__h,v)};if(t.length===0)return null;const p=t[o];return a("div",{className:"dsh-lui-stepper",...C},a("div",{className:"dsh-lui-stepper-pills"},t.map((u,v)=>a("button",{key:v,type:"button",className:"dsh-lui-step-pill","data-state":v===o?"active":v<o?"done":"idle","aria-current":v===o?"step":void 0,onClick:()=>c(v)},a("span",{className:"dsh-lui-step-num"},v<o?"\u2713":String(v+1)),a("span",null,u.title)))),p?.description?a("div",{className:"dsh-lui-stepper-desc"},p.description):null,d&&a("div",{className:"dsh-lui-stepper-nav"},a("button",{type:"button",className:"dsh-lui-btn","data-size":"sm",disabled:o<=0,onClick:()=>c(o-1)},A(l.t,"prev")),a("span",{className:"dsh-lui-stepper-count"},A(l.t,"stepOf",{current:o+1,total:t.length})),a("button",{type:"button",className:"dsh-lui-btn","data-size":"sm","data-variant":"primary",disabled:o>=t.length-1,onClick:()=>c(o+1)},A(l.t,"next"))))}function Le({p:e,ctx:l}){const r=Array.isArray(e.items)?e.items.slice(0,60):[],t=M(e.onToggle),[i,s]=N.useState(()=>{const u={};for(let v=0;v<r.length;v++){const h=r[v],w=f(h?.id??String(v),100);u[w]=!!h?.checked}return u}),n=T?.Checkbox,o=r.map((u,v)=>{const h=f(u?.id??String(v),100),w=t?!!u?.checked:!!i[h];return{id:h,label:f(u?.label??u?.title??h,240),note:f(u?.note??u?.description??"",300),checked:w}}),d=o.filter(u=>u.checked).length,c=o.length>0?Math.round(d/o.length*100):0,p=u=>{t||s(v=>({...v,[u]:!v[u]})),M(e.onToggle)&&l.onEvent?.(e.onToggle.__h,u)};return a("div",{className:"dsh-lui-checklist",...C},a("div",{className:"dsh-lui-progress","data-tone":d===o.length&&o.length>0?"success":"info"},a("div",{className:"dsh-lui-progress-head"},a("span",null,A(l.t,"doneOf",{done:d,total:o.length})),a("span",{className:"dsh-lui-progress-val"},`${c}%`)),a("div",{className:"dsh-lui-progress-track"},a("div",{className:"dsh-lui-progress-fill",style:{width:`${c}%`}}))),o.map(u=>a("div",{key:u.id,className:"dsh-lui-check-item","data-done":u.checked?"true":void 0},n?a(n,{checked:u.checked,label:"","aria-label":u.label,onChange:()=>p(u.id)}):a("input",{type:"checkbox",checked:u.checked,"aria-label":u.label,onChange:()=>p(u.id)}),a("div",{className:"dsh-lui-check-body",onClick:()=>p(u.id)},a("span",{className:"dsh-lui-check-text"},u.label),u.note?a("span",{className:"dsh-lui-check-note"},u.note):null))))}function Fe({p:e,ctx:l}){const[r,t]=N.useState(-1),s=(Array.isArray(e.data)?e.data.slice(0,32):[]).map((b,x)=>({label:f(b?.label??String(x+1),40),value:_(b?.value,0),color:de(b?.color,re[x%re.length]),note:f(b?.note??"",120)}));if(s.length===0)return null;const n=Math.max(80,Math.min(360,Math.round(_(e.height,160)))),o=f(e.unit??"",24),d=e.showValues!==!1,c=440,p=d?22:10,u=26,v=12,h=Math.max(30,n-p-u),w=Math.max(1e-6,...s.map(b=>Math.abs(b.value))),g=(c-v*2)/s.length,y=Math.max(8,Math.min(44,g*.64)),k=(b,x)=>e.selected==null?!1:typeof e.selected=="number"?e.selected===x:typeof e.selected=="object"?e.selected.label===b.label:String(e.selected)===b.label,S=(b,x)=>{M(e.onSelect)&&l.onEvent?.(e.onSelect.__h,typeof e.selected=="number"?x:b.label)},E=r>=0?s[r]:s.find((b,x)=>k(b,x));return a("div",{className:"dsh-lui-chart",...C},a("svg",{className:"dsh-lui-chart-svg",viewBox:`0 0 ${c} ${n}`,role:"img","aria-label":f(e.title??"Bar chart",120)},a("line",{x1:v,x2:c-v,y1:p+h,y2:p+h,stroke:"var(--dsw-alias-border-l2)",strokeWidth:1}),s.map((b,x)=>{const R=Math.max(0,Math.min(1,Math.abs(b.value)/w)),j=Math.max(2,R*h),O=v+x*g+(g-y)/2,I=p+h-j,L=k(b,x),q=e.selected!=null&&!L&&r!==x,m=M(e.onSelect);return a("g",{key:`${b.label}-${x}`,className:"dsh-lui-chart-bar",role:m?"button":void 0,tabIndex:m?0:void 0,"aria-label":`${b.label} ${b.value}${o?` ${o}`:""}`,opacity:q?.45:1,onMouseEnter:()=>t(x),onMouseLeave:()=>t(-1),onClick:()=>S(b,x),onKeyDown:m?$=>{($.key==="Enter"||$.key===" ")&&($.preventDefault(),S(b,x))}:void 0},a("rect",{x:O,y:I,width:y,height:j,rx:4,fill:b.color,stroke:L?"var(--dsw-alias-label-primary)":"none",strokeWidth:L?1.5:0}),d&&a("text",{x:O+y/2,y:Math.max(12,I-5),textAnchor:"middle",fontSize:10.5,fill:"var(--dsw-alias-label-secondary)"},`${b.value}${o||""}`),a("text",{x:O+y/2,y:n-7,textAnchor:"middle",fontSize:10.5,fill:L?"var(--dsw-alias-label-primary)":"var(--dsw-alias-label-tertiary)",fontWeight:L?600:400},b.label.length>10?`${b.label.slice(0,9)}\u2026`:b.label))})),E&&a("div",{className:"dsh-lui-chart-tip"},a("span",null,E.note?`${E.label} \xB7 ${E.note}`:E.label),a("strong",null,`${E.value}${o?` ${o}`:""}`)))}function he({p:e,sparkline:l,ctx:r}){const[t,i]=N.useState(-1),n=(Array.isArray(e.data)?e.data.slice(0,80):[]).map((m,$)=>typeof m=="number"?{label:String($+1),value:Number.isFinite(m)?m:0,note:""}:{label:f(m?.label??String($+1),40),value:_(m?.value,0),note:f(m?.note??"",120)});if(n.length===0)return null;const o=Math.max(40,Math.min(360,Math.round(_(e.height,l?56:160)))),d=f(e.unit??"",24),c=e.showPoints!==void 0?!!e.showPoints:!l,p=440,u=l?6:16,v=l?6:26,h=l?6:18,w=Math.max(20,p-h*2),g=Math.max(20,o-u-v),y=n.map(m=>m.value),k=Math.min(...y),E=Math.max(...y)-k||1,b=de(e.color,"var(--dsw-alias-brand-primary)"),x=n.map((m,$)=>{const Z=n.length===1?h+w/2:h+$/(n.length-1)*w,D=u+g-(m.value-k)/E*g;return{x:Z,y:D,item:m,idx:$}}),R=x.map(m=>`${m.x.toFixed(1)},${m.y.toFixed(1)}`).join(" "),j=`M ${x[0].x.toFixed(1)} ${(u+g).toFixed(1)} `+x.map(m=>`L ${m.x.toFixed(1)} ${m.y.toFixed(1)}`).join(" ")+` L ${x[x.length-1].x.toFixed(1)} ${(u+g).toFixed(1)} Z`,O=(m,$)=>e.selected==null?!1:typeof e.selected=="number"?e.selected===$:typeof e.selected=="object"?e.selected.label===m.label:String(e.selected)===m.label,I=(m,$)=>{M(e.onSelect)&&r.onEvent?.(e.onSelect.__h,typeof e.selected=="number"?$:m.label)},L=t>=0?x[t]:x.find(m=>O(m.item,m.idx)),q=Math.max(1,Math.ceil(n.length/6));return a("div",{className:"dsh-lui-chart",...C},a("svg",{className:"dsh-lui-chart-svg",viewBox:`0 0 ${p} ${o}`,role:"img","aria-label":f(e.title??"Line chart",120)},!l&&a("line",{x1:h,x2:p-h,y1:u+g,y2:u+g,stroke:"var(--dsw-alias-border-l2)",strokeWidth:1}),a("path",{d:j,fill:b,fillOpacity:.14}),a("polyline",{points:R,fill:"none",stroke:b,strokeWidth:2,strokeLinejoin:"round",strokeLinecap:"round"}),x.map(m=>{const $=O(m.item,m.idx),Z=c||$||t===m.idx,D=M(e.onSelect);return a("g",{key:m.idx,className:"dsh-lui-chart-bar",role:D?"button":void 0,tabIndex:D?0:void 0,"aria-label":`${m.item.label} ${m.item.value}${d?` ${d}`:""}`,onMouseEnter:()=>i(m.idx),onMouseLeave:()=>i(-1),onClick:()=>I(m.item,m.idx),onKeyDown:D?Q=>{(Q.key==="Enter"||Q.key===" ")&&(Q.preventDefault(),I(m.item,m.idx))}:void 0},a("circle",{cx:m.x,cy:m.y,r:10,fill:"transparent"}),Z&&a("circle",{cx:m.x,cy:m.y,r:$||t===m.idx?4.5:3,fill:b,stroke:"var(--dsw-alias-bg-base)",strokeWidth:1.5}),!l&&(m.idx%q===0||m.idx===n.length-1)&&a("text",{x:m.x,y:o-7,textAnchor:m.idx===0?"start":m.idx===n.length-1?"end":"middle",fontSize:10,fill:$?"var(--dsw-alias-label-primary)":"var(--dsw-alias-label-tertiary)"},m.item.label.length>10?`${m.item.label.slice(0,9)}\u2026`:m.item.label))})),!l&&L&&a("div",{className:"dsh-lui-chart-tip"},a("span",null,L.item.note?`${L.item.label} \xB7 ${L.item.note}`:L.item.label),a("strong",null,`${L.item.value}${d?` ${d}`:""}`)))}function Be({p:e,children:l,ctx:r}){const[t,i]=N.useState(!1),s=N.useRef(null),n=f(e.text??""),o=f(e.label??"",80),d=T?.Button;N.useEffect(()=>()=>{s.current&&clearTimeout(s.current)},[]);const c=()=>{G(r,{kind:"copy",text:n}),i(!0),s.current&&clearTimeout(s.current),s.current=setTimeout(()=>i(!1),1400)},p=t?`\u2713 ${A(r.t,"copied")}`:o||l||A(r.t,"copyCode");return d?a(d,{variant:e.variant==="primary"||e.variant==="ghost"?e.variant:"outline",size:"sm",...C,onClick:c},p):a("button",{type:"button",className:"dsh-lui-btn","data-size":"sm","data-variant":e.variant==="primary"||e.variant==="ghost"?e.variant:"outline",...C,onClick:c},p)}function Y(e,l){const r={};if(!e||typeof e!="object")return r;for(const t of Object.keys(e)){const i=e[t];if(i==null)continue;if(t==="onClick"){if(M(i)){const n=i.__h;r.onClick=()=>l.onEvent?.(n,void 0),r["data-text-interaction-exclude"]=""}continue}if(t==="style"){const n=B(i);n&&(r.style=n);continue}const s=Object.hasOwn(ne,t)?ne[t]:t;if(ke.has(s)){if(s==="href"||s==="xlinkHref"){typeof i=="string"&&ge.test(i.trim())&&(r[s]=i.trim());continue}if(typeof i=="string"){if(P.test(i))continue;r[s]=f(i,4e3)}else typeof i=="number"&&Number.isFinite(i)&&(r[s]=i)}}return r}function z(e,l,r,t){if(!Array.isArray(e)||e.length===0)return null;const i=[];for(let s=0;s<e.length&&!(r.count>=K);s++){const n=V(e[s],l,s,r,t);n!=null&&n!==!1&&i.push(n)}return i.length===0?null:i.length===1?i[0]:i}function fe(e,l,r,t){const i=T?.Button,s=e.variant==="primary"||e.variant==="outline"||e.variant==="ghost"||e.variant==="danger"?e.variant:"outline",n=e.size==="sm"?"sm":"md",o=!!e.disabled,d=!!e.active,c=M(e.onClick)?()=>t.onEvent?.(e.onClick.__h,void 0):void 0;return i&&s!=="danger"&&!d?a(i,{key:r,variant:s==="outline"?"outline":s==="ghost"?"ghost":"primary",size:n,disabled:o,...C,onClick:c},l):a("button",{key:r,type:"button",className:s==="danger"?"dsh-lui-btn dsh-lui-btn-danger":"dsh-lui-btn","data-variant":s,"data-size":n,"data-active":d?"true":void 0,disabled:o,...C,onClick:c},l)}function je(e,l,r){const t=T?.Switch,i=f(e.label??"",140),s=f(e.description??"",260),n=!!e.checked,o=!!e.disabled,d=p=>{M(e.onChange)&&r.onEvent?.(e.onChange.__h,!!p)},c=t?a(t,{label:i||"Toggle",checked:n,disabled:o,onChange:d}):a("input",{type:"checkbox",role:"switch",checked:n,disabled:o,"aria-label":i||"Toggle",onChange:p=>d(p.target.checked)});return a("div",{key:l,className:"dsh-lui-toggle-row",...C},a("div",{className:"dsh-lui-toggle-meta"},i?a("span",{className:"dsh-lui-field-label"},i):null,s?a("span",{className:"dsh-lui-toggle-desc"},s):null),c)}function pe(e,l,r){const t=T?.Checkbox,i=f(e.label??"",180),s=f(e.description??"",260),n=!!e.checked,o=!!e.disabled,d=c=>{M(e.onChange)&&r.onEvent?.(e.onChange.__h,!!c)};return t&&!s?a("div",{key:l,...C},a(t,{checked:n,disabled:o,label:i||"Option",onChange:d})):a("label",{key:l,className:"dsh-lui-check-row",...C},t?a(t,{checked:n,disabled:o,label:"","aria-label":i||"Option",onChange:d}):a("input",{type:"checkbox",checked:n,disabled:o,onChange:c=>d(c.target.checked)}),a("div",{className:"dsh-lui-toggle-meta"},i?a("span",{className:"dsh-lui-field-label"},i):null,s?a("span",{className:"dsh-lui-toggle-desc"},s):null))}function Re(e,l,r){const t=U(e.options??e.items);if(t.length===0)return null;const i=f(e.value??t[0].value,200),s=T?.SegmentedControl,n=o=>{M(e.onChange)&&r.onEvent?.(e.onChange.__h,o)};return s?a("div",{key:l,...C},a(s,{id:`dsh-lui-seg-${String(l)}`,value:i,label:f(e.label??"Options",80),options:t.map(o=>({value:o.value,label:o.label})),onChange:n})):a("div",{key:l,className:"dsh-lui-seg",role:"radiogroup",...C},t.map(o=>a("button",{key:o.value,type:"button",role:"radio",className:"dsh-lui-seg-btn","aria-checked":o.value===i,"data-active":o.value===i?"true":void 0,onClick:()=>n(o.value)},o.label)))}function be(e,l,r){const t=T?.Input,i=e.type==="number"?"number":"text",s=f(e.label??"",120),n=f(e.placeholder??"",160),o=e.value==null?"":f(e.value,4e3),d=!!e.disabled,c=i==="number"?_(e.min,void 0):void 0,p=i==="number"?_(e.max,void 0):void 0,u=i==="number"?_(e.step,void 0):void 0,v=g=>{const y=g.target.value;if(M(e.onChange))if(i==="number"){const k=_(y,NaN);r.onEvent?.(e.onChange.__h,Number.isFinite(k)?k:0)}else r.onEvent?.(e.onChange.__h,y)},h=g=>{g.nativeEvent?.isComposing||g.keyCode},w=t?a(t,{type:i,value:o,placeholder:n,disabled:d,min:c,max:p,step:u,"aria-label":s||n||"Input",onChange:v,onKeyDown:h}):a("input",{type:i,className:"dsh-lui-input-native",value:o,placeholder:n,disabled:d,min:c,max:p,step:u,"aria-label":s||n||"Input",onChange:v,onKeyDown:h});return a("div",{key:l,className:"dsh-lui-field",...C},s?a("span",{className:"dsh-lui-field-label"},s):null,w)}const F={Stack(e,l,r,t,i,s){const n=e.direction==="horizontal",o={...B(e.style),flexDirection:n?"row":"column",gap:X(e.gap,10),alignItems:W(e.align,void 0),justifyContent:W(e.justify,void 0),flexWrap:e.wrap?"wrap":void 0};return a("div",{key:t,className:"dsh-lui-stack",style:o},z(l,r+1,i,s))},Row(e,l,r,t,i,s){const n={...B(e.style),flexDirection:"row",gap:X(e.gap,8),alignItems:W(e.align,"center"),justifyContent:W(e.justify,void 0),flexWrap:e.wrap===!1?"nowrap":"wrap"};return a("div",{key:t,className:"dsh-lui-stack",style:n},z(l,r+1,i,s))},Grid(e,l,r,t,i,s){const n=_(e.cols,NaN),o=typeof e.minWidth=="string"&&!P.test(e.minWidth)?e.minWidth.trim():"160px",d=Number.isFinite(n)&&n>=1&&n<=12?`repeat(${Math.trunc(n)}, minmax(0, 1fr))`:`repeat(auto-fit, minmax(min(${o}, 100%), 1fr))`,c={...B(e.style),gap:X(e.gap,10),gridTemplateColumns:d};return a("div",{key:t,className:"dsh-lui-grid",style:c},z(l,r+1,i,s))},Card(e,l,r,t,i,s){const n=se.has(e.tone)?e.tone:"default",o=f(e.title??"",180),d=f(e.subtitle??"",300),c=e.footer!=null?V(e.footer,r+1,"foot",i,s):null;return a("div",{key:t,className:"dsh-lui-card","data-tone":n,"data-compact":e.compact?"true":void 0,style:B(e.style)},o||d?a("div",{className:"dsh-lui-card-head"},o?a("div",{className:"dsh-lui-card-title"},o):null,d?a("div",{className:"dsh-lui-card-sub"},d):null):null,z(l,r+1,i,s),c?a("div",{className:"dsh-lui-card-foot"},c):null)},Section(e,l,r,t,i,s){return a(_e,{key:t,p:e},z(l,r+1,i,s))},Divider(e,l,r,t){const i=f(e.label??"",120);return a("div",{key:t,className:"dsh-lui-divider",role:"separator","data-labeled":i?"true":"false"},i?a("span",null,i):null)},Heading(e,l,r,t,i,s){const n=Math.max(1,Math.min(4,Math.trunc(_(e.level,3))));return a(`h${n}`,{key:t,className:"dsh-lui-h","data-level":String(n),style:B(e.style)},z(l,r+1,i,s))},Text(e,l,r,t,i,s){const n=we.has(e.variant)?e.variant:"body",o=ie.has(e.tone)?e.tone:"default",d={...B(e.style),textAlign:e.align==="center"||e.align==="right"||e.align==="left"?e.align:void 0};return a("p",{key:t,className:"dsh-lui-text","data-variant":n,"data-tone":o,style:d},z(l,r+1,i,s))},Md(e,l,r,t,i,s){const n=f(e.content??e.text??H(l)),o=T?.MarkdownText;return o?a("div",{key:t,className:"dsh-lui-md"},a(o,{text:n,labels:Se(s.t)})):a("div",{key:t,className:"dsh-lui-md"},n)},Badge(e,l,r,t,i,s){const n=T?.Tag,o=typeof e.tone=="string"&&te.has(e.tone)?e.tone:"neutral",d=z(l,r+1,i,s)??f(e.label??e.text??"",120);return n?a(n,{key:t,tone:Ce(o)},d):a("span",{key:t,className:"dsh-lui-badge","data-tone":o},d)},Metric(e,l,r,t){const i=se.has(e.tone)?e.tone:"default",s=f(e.label??"",120),n=e.value!=null?f(e.value,80):"\u2014",o=f(e.unit??"",24),d=f(e.delta??"",40),c=f(e.hint??"",160);return a("div",{key:t,className:"dsh-lui-metric","data-tone":i,style:B(e.style)},s?a("div",{className:"dsh-lui-metric-label"},s):null,a("div",{className:"dsh-lui-metric-row"},a("span",{className:"dsh-lui-metric-val"},n),o?a("span",{className:"dsh-lui-metric-unit"},o):null,d?a("span",{className:"dsh-lui-metric-delta"},d):null),c?a("div",{className:"dsh-lui-metric-hint"},c):null)},Callout(e,l,r,t,i,s){const n=le.has(e.tone)?e.tone:"info",o=f(e.title??"",160);return a("div",{key:t,className:"dsh-lui-callout","data-tone":n,role:n==="danger"?"alert":"note"},o?a("div",{className:"dsh-lui-callout-title"},o):null,z(l,r+1,i,s))},Progress(e,l,r,t){const i=Math.max(1e-6,_(e.max,100)),s=Math.max(0,Math.min(i,_(e.value,0))),n=Math.round(s/i*100),o=f(e.label??"",140),d=e.showValue!==!1,c=le.has(e.tone)?e.tone:"info";return a("div",{key:t,className:"dsh-lui-progress","data-tone":c,role:"progressbar","aria-valuenow":s,"aria-valuemin":0,"aria-valuemax":i,"aria-label":o||"Progress"},(o||d)&&a("div",{className:"dsh-lui-progress-head"},a("span",null,o),d&&a("span",{className:"dsh-lui-progress-val"},`${n}%`)),a("div",{className:"dsh-lui-progress-track"},a("div",{className:"dsh-lui-progress-fill",style:{width:`${n}%`}})))},KV(e,l,r,t){const i=Array.isArray(e.items)?e.items.slice(0,60):e.label!=null||e.value!=null?[{label:e.label,value:e.value,tone:e.tone}]:[];return a("dl",{key:t,className:"dsh-lui-kv"},i.map((s,n)=>a(N.Fragment,{key:n},a("dt",{className:"dsh-lui-kv-k"},f(s?.label??"",120)),a("dd",{className:"dsh-lui-kv-v","data-tone":ie.has(s?.tone)?s.tone:void 0},f(s?.value??"",500)))))},Table(e,l,r,t,i,s){return a(Ae,{key:t,p:e,t:s.t})},Code(e,l,r,t,i,s){return a(Me,{key:t,p:e,textFallback:H(l),ctx:s})},Diff(e,l,r,t,i,s){return a(ze,{key:t,p:e,t:s.t})},Slider(e,l,r,t,i,s){return a(ue,{key:t,p:e,ctx:s})},Button(e,l,r,t,i,s){return fe(e,z(l,r+1,i,s)??f(e.label??"",120),t,s)},Toggle(e,l,r,t,i,s){return je(e,t,s)},Checkbox(e,l,r,t,i,s){return pe(e,t,s)},Segmented(e,l,r,t,i,s){return Re(e,t,s)},Tabs(e,l,r,t,i,s){return a(Te,{key:t,p:e,renderSub:V,budget:i,depth:r,ctx:s},z(l,r+1,i,s))},Select(e,l,r,t,i,s){return a(Ee,{key:t,p:e,ctx:s})},Input(e,l,r,t,i,s){return be(e,t,s)},Stepper(e,l,r,t,i,s){return a($e,{key:t,p:e,ctx:s})},Checklist(e,l,r,t,i,s){return a(Le,{key:t,p:e,ctx:s})},BarChart(e,l,r,t,i,s){return a(Fe,{key:t,p:e,ctx:s})},LineChart(e,l,r,t,i,s){return a(he,{key:t,p:e,sparkline:!1,ctx:s})},Sparkline(e,l,r,t,i,s){return a(he,{key:t,p:e,sparkline:!0,ctx:s})},Svg(e,l,r,t,i,s){return a("div",{key:t,className:"dsh-lui-svg-box"},a("svg",Y(e,s),z(l,r+1,i,s)))},FileRef(e,l,r,t,i,s){const n=f(e.path??"",500);if(!n)return null;const o=Number.isInteger(e.line)?e.line:void 0,d=Number.isInteger(e.column)?e.column:void 0,c=f(e.label??"",200),p=T?.FileTypeIcon,u=T?.PathLabel,v=o!=null?d!=null?`:${o}:${d}`:`:${o}`:"";return a("button",{key:t,type:"button",className:"dsh-lui-file-btn",...C,onClick:()=>G(s,{kind:"openFile",path:n,line:o,column:d})},p?a(p,{path:n,size:14}):null,c?a("span",null,c):u?a(u,{path:n}):a("span",null,z(l,r+1,i,s)??n),v?a("span",{className:"dsh-lui-file-loc"},v):null)},PromptButton(e,l,r,t,i,s){const n=f(e.prompt??"",4e3),o=f(e.label??"",140)||z(l,r+1,i,s)||n.slice(0,60),d={variant:e.variant||"outline",size:e.size||"sm",disabled:!!e.disabled||!n},c=T?.Button,p=()=>{n&&G(s,{kind:"fillPrompt",text:n})};return c&&d.variant!=="danger"?a(c,{key:t,variant:d.variant==="primary"?"primary":d.variant==="ghost"?"ghost":"outline",size:d.size,disabled:d.disabled,...C,onClick:p},o):a("button",{key:t,type:"button",className:"dsh-lui-btn","data-variant":d.variant,"data-size":d.size,disabled:d.disabled,...C,onClick:p},o)},CopyButton(e,l,r,t,i,s){return a(Be,{key:t,p:e,ctx:s},z(l,r+1,i,s))}};F.Markdown=F.Md,F.Tag=F.Badge,F.KeyValue=F.KV,F.Switch=F.Toggle;const Oe=new Set(["div","span","p","strong","em","code","pre","ul","ol","li","hr","br","small","h1","h2","h3","h4","button","input","label"]);function Ve(e,l,r,t,i,s,n){if(e==="hr")return a("div",{key:i,className:"dsh-lui-divider",role:"separator","data-labeled":"false"});if(e==="br")return a("br",{key:i});if(e==="button")return fe(l,z(r,t+1,s,n),i,n);if(e==="input")return l.type==="range"?a(ue,{key:i,p:l,ctx:n}):l.type==="checkbox"?pe(l,i,n):be(l,i,n);const o={key:i},d=B(l.style);if(d&&(o.style=d),e==="code"?o.className="dsh-lui-inline-code":e==="ul"||e==="ol"?o.className="dsh-lui-list":e==="h1"||e==="h2"||e==="h3"||e==="h4"?(o.className="dsh-lui-h",o["data-level"]=e.slice(1)):e==="pre"&&(o.className="dsh-lui-code-pre"),M(l.onClick)){const c=l.onClick.__h;o.onClick=()=>n.onEvent?.(c,void 0),o["data-text-interaction-exclude"]=""}return a(e,o,z(r,t+1,s,n))}function V(e,l,r,t,i){if(e==null||typeof e=="boolean"||l>me||t.count>=K)return null;if(typeof e=="string")return f(e);if(typeof e=="number")return Number.isFinite(e)?String(e):null;if(Array.isArray(e)){const d=[];for(let c=0;c<e.length&&!(t.count>=K);c++){const p=V(e[c],l,`${r}-${c}`,t,i);p!=null&&p!==!1&&d.push(p)}return d.length===0?null:d}if(typeof e!="object")return null;const s=typeof e.t=="string"?e.t:typeof e.type=="string"?e.type:"";if(!s)return null;t.count+=1;const n=e.p&&typeof e.p=="object"?e.p:e.props&&typeof e.props=="object"?e.props:{},o=Array.isArray(e.c)?e.c:Array.isArray(e.children)?e.children:[];return s==="Fragment"?a(N.Fragment,{key:r},z(o,l+1,t,i)):Object.hasOwn(F,s)?F[s](n,o,l,r,t,i):xe.has(s)?s==="svg"?a("div",{key:r,className:"dsh-lui-svg-box"},a("svg",Y(n,i),z(o,l+1,t,i))):a(s,{key:r,...Y(n,i)},z(o,l+1,t,i)):Oe.has(s)?Ve(s,n,o,l,r,t,i):null}function Ie({tree:e,onEvent:l,onAction:r,openFile:t,cwd:i,t:s}){return a("div",{className:"dsh-lui-body"},V(e,0,"root",{count:0},{onEvent:l,onAction:r,openFile:t,cwd:i,t:s}))}const De=Object.freeze(Object.keys(F));return{LiveUiRenderer:Ie,PRIMITIVE_NAMES:De,LIVE_UI_STYLES:J}},meta:()=>({stylesheets:{"client.renderer.css":{text:()=>J}}})})})();
