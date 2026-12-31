(function(){const ae=`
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
`;window.__ModuleLoader__.load({id:"dsh-live-ui",chunk:"client.renderer.js",factory(te){const N=te("react");let R=null;try{R=te("@deepseek-ai/dsh-client-ui-primitives")}catch{}const a=N.createElement,X=400,we=16,ye=16e3,M={"data-text-interaction-exclude":""},W=/\\|\/\*|url\s*\(|image-set\s*\(|cross-fade\s*\(|src\s*\(|element\s*\(|expression\s*\(|javascript\s*:|@import|behavior\s*:/i,xe=/^#[A-Za-z0-9_-]+$/,ke=/^url\(\s*#[A-Za-z0-9_-]+\s*\)$/,Ne=new Set(["fill","stroke","clipPath","markerStart","markerMid","markerEnd"]),Se=new Set(["color","backgroundColor","borderColor"]),Ce=/^[#a-zA-Z0-9\s(),.%/_+-]+$/,_e=/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i,Me=/^[a-z]{3,24}$/i,se=/([a-z-]+)\s*\(/gi,Ae=new Set(["var","rgb","rgba","hsl","hsla","oklch","oklab","lab","lch","hwb","color","color-mix"]),ze=new Set(["var","rgb","rgba","hsl","hsla","oklch","oklab","lab","lch","hwb","color","color-mix","linear-gradient","radial-gradient","conic-gradient","repeating-linear-gradient","repeating-radial-gradient","repeating-conic-gradient"]),G=250;let Ee=0;const le={xs:4,sm:8,md:12,lg:18},ie=new Set(["neutral","info","success","warning","danger","accent"]),re=new Set(["default","subtle","accent","info","success","warning","danger"]),ne=new Set(["info","success","warning","danger"]),oe=new Set(["default","accent","success","warning","danger"]),Te=new Set(["body","muted","mono","caption","strong"]),de=["var(--dsw-alias-brand-primary)","var(--dsw-alias-chart-messages, var(--dsw-alias-state-business-primary))","var(--dsw-alias-state-success-primary)","var(--dsw-alias-state-warn-primary)","var(--dsw-alias-chart-tools, var(--dsw-alias-state-error-primary))","var(--dsw-alias-chart-system, var(--dsw-alias-label-secondary))"],Re=new Set(["width","height","minWidth","maxWidth","minHeight","maxHeight","flex","flexGrow","flexShrink","gap","padding","margin","textAlign","opacity","color","background","backgroundColor","borderColor","borderRadius","fontWeight","fontSize","gridColumn"]),Le=new Set(["svg","g","path","circle","ellipse","rect","line","polyline","polygon","text","tspan","defs","linearGradient","radialGradient","stop","clipPath","marker","title"]),ce={class:"className","fill-opacity":"fillOpacity","fill-rule":"fillRule","stroke-width":"strokeWidth","stroke-opacity":"strokeOpacity","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","stroke-dasharray":"strokeDasharray","stroke-dashoffset":"strokeDashoffset","stroke-miterlimit":"strokeMiterlimit","font-family":"fontFamily","font-size":"fontSize","font-weight":"fontWeight","letter-spacing":"letterSpacing","text-anchor":"textAnchor","dominant-baseline":"dominantBaseline","alignment-baseline":"alignmentBaseline","stop-color":"stopColor","stop-opacity":"stopOpacity","clip-path":"clipPath","clip-rule":"clipRule","marker-start":"markerStart","marker-mid":"markerMid","marker-end":"markerEnd","vector-effect":"vectorEffect",ariaLabel:"aria-label","xlink:href":"xlinkHref"},Fe=new Set(["viewBox","width","height","preserveAspectRatio","id","className","role","aria-label","tabIndex","fill","fillOpacity","fillRule","stroke","strokeWidth","strokeOpacity","strokeLinecap","strokeLinejoin","strokeDasharray","strokeDashoffset","strokeMiterlimit","opacity","transform","fontFamily","fontSize","fontWeight","letterSpacing","textAnchor","dominantBaseline","alignmentBaseline","offset","stopColor","stopOpacity","gradientUnits","gradientTransform","x1","y1","x2","y2","cx","cy","r","rx","ry","fx","fy","d","points","x","y","dx","dy","clipPath","clipRule","markerStart","markerMid","markerEnd","markerWidth","markerHeight","refX","refY","orient","pathLength","vectorEffect","href","xlinkHref"]),$e={prev:"Prev",next:"Next",stepOf:"Step {current} of {total}",doneOf:"{done} / {total} done",searchPlaceholder:"Filter rows\u2026",noRows:"No matching rows",removed:"removed",added:"added",before:"Before",after:"After",copyCode:"Copy",copied:"Copied",selectPlaceholder:"Select\u2026",diffTruncated:"Showing first 250 changed lines ({count} omitted)"};function z(e,l,i){let s=typeof e=="function"?e(l,i):"";return(!s||s===l)&&(s=$e[l]||l),!i||typeof s!="string"?s:s.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g,(r,t,n)=>{const o=t||n;return i[o]!=null?String(i[o]):""})}function E(e){return!!(e&&typeof e=="object"&&typeof e.__h=="string")}function f(e,l=ye){return typeof e=="string"?e.length>l?e.slice(0,l):e:typeof e=="number"&&Number.isFinite(e)?String(e):""}function A(e,l){if(typeof e=="number")return Number.isFinite(e)?e:l;if(typeof e=="string"){const i=e.trim();if(i!==""){const s=Number(i);return Number.isFinite(s)?s:l}}return l}const ue={start:"flex-start",end:"flex-end",center:"center",between:"space-between",around:"space-around",evenly:"space-evenly",stretch:"stretch",baseline:"baseline"};function H(e,l){if(typeof e!="string")return l;const i=e.trim().toLowerCase();return i?Object.hasOwn(ue,i)?ue[i]:e:l}function q(e,l=10){return typeof e=="number"&&Number.isFinite(e)?Math.max(0,Math.min(48,e)):typeof e=="string"&&Object.hasOwn(le,e)?le[e]:l}function Y(e,l){if(!e||e.length>160||W.test(e)||e.includes("//")||!Ce.test(e))return!1;let i=0;for(let n=0;n<e.length;n++){const o=e[n];if(o==="(")i++;else if(o===")"&&(i--,i<0))return!1}if(i!==0)return!1;const s=l?ze:Ae;se.lastIndex=0;let r=!1,t;for(;(t=se.exec(e))!==null;)if(r=!0,!s.has(t[1].toLowerCase()))return!1;return r?!0:_e.test(e)||Me.test(e)}function I(e){if(!e||typeof e!="object"||Array.isArray(e))return;const l={};let i=!1;for(const s of Object.keys(e)){if(!Re.has(s))continue;const r=e[s];if(typeof r=="number"&&Number.isFinite(r))l[s]=r,i=!0;else if(typeof r=="string"){const t=r.trim();s==="background"?Y(t,!0)&&(l[s]=t,i=!0):Se.has(s)?Y(t,!1)&&(l[s]=t,i=!0):t&&t.length<=160&&!W.test(t)&&(l[s]=t,i=!0)}}return i?l:void 0}function K(e,l=0){if(e==null||l>8)return"";if(typeof e=="string")return f(e);if(typeof e=="number"&&Number.isFinite(e))return String(e);if(Array.isArray(e))return e.map(i=>K(i,l+1)).join("");if(typeof e=="object"){const i=Array.isArray(e.c)?e.c:Array.isArray(e.children)?e.children:null;if(i)return K(i,l+1)}return""}function Z(e){if(!Array.isArray(e))return[];const l=[];for(let i=0;i<e.length&&i<100;i++){const s=e[i];if(typeof s=="string"||typeof s=="number"&&Number.isFinite(s)){const r=f(s,200);l.push({value:r,label:r})}else if(s&&typeof s=="object"){const r=s.value!=null?f(s.value,200):f(s.label,200),t=f(s.label??s.title??r,200);l.push({value:r,label:t,content:s.content})}}return l}function Oe(e){const l=typeof e=="string"?e.trim().toLowerCase():"";return l==="accent"?"info":l==="error"?"danger":l==="warn"?"warning":ie.has(l)?l:"neutral"}function he(e,l){if(typeof e!="string")return l;const i=e.trim();return!i||i.length>64||!Y(i,!1)?l:i}function fe(e,l){const i=e.length,s=l.length,r=Math.min(i,s);let t=0;for(;t<r&&e[t]===l[t];)t++;let n=0;const o=r-t;for(;n<o&&e[i-1-n]===l[s-1-n];)n++;const d=i-t-n,c=s-t-n,b=Math.min(d,G),u=Math.min(c,G),g=d>G||c>G,p=Math.max(0,d-b)+Math.max(0,c-u),v=[];for(let h=0;h<t;h++)v.push({kind:"eq",text:e[h]});if(b===0)for(let h=0;h<u;h++)v.push({kind:"add",text:l[t+h]});else if(u===0)for(let h=0;h<b;h++)v.push({kind:"del",text:e[t+h]});else{const h=u+1,x=new Uint16Array((b+1)*h);for(let S=b-1;S>=0;S--){const y=S*h,w=(S+1)*h,O=e[t+S];for(let _=u-1;_>=0;_--)if(O===l[t+_])x[y+_]=x[w+_+1]+1;else{const j=x[w+_],V=x[y+_+1];x[y+_]=j>=V?j:V}}let k=0,C=0;for(;k<b&&C<u;){const S=e[t+k],y=l[t+C];S===y?(v.push({kind:"eq",text:S}),k++,C++):x[(k+1)*h+C]>=x[k*h+C+1]?(v.push({kind:"del",text:S}),k++):(v.push({kind:"add",text:y}),C++)}for(;k<b;)v.push({kind:"del",text:e[t+k++]});for(;C<u;)v.push({kind:"add",text:l[t+C++]})}for(let h=i-n;h<i;h++)v.push({kind:"eq",text:e[h]});return{ops:v,truncated:g,omitted:p}}function Be(e){return{code:{copyLabel:z(e,"copyCode"),copiedLabel:z(e,"copied"),toolbarLabels:{codeLabel:"Code",wrapLabel:"Wrap",unwrapLabel:"Unwrap"}},footnotes:"Footnotes"}}function U(e,l){if(typeof e.onAction=="function"){e.onAction(l);return}l.kind==="openFile"&&typeof e.openFile=="function"&&e.openFile(l.path,{line:l.line,column:l.column})}function je({p:e,children:l}){const i=!!e.collapsible,[s,r]=N.useState(()=>e.defaultOpen!==!1),t=f(e.title,200),n=f(e.description,400),o=R?.DisclosureRow,d=R?.IconChevronRightOutlineRegular;return i&&o&&t?a("div",{className:"dsh-lui-section",...M},a(o,{icon:d?a(d,{size:14}):null,title:t,open:s,expandable:!0,expandOnRowClick:!0,previewChevron:!0,keepContentWhenOpen:!!n,collapsedContent:n?a("span",{className:"dsh-lui-section-desc"},n):void 0,onToggle:()=>r(c=>!c)},a("div",{className:"dsh-lui-section-body"},l))):i?a("section",{className:"dsh-lui-section"},a("button",{type:"button",className:"dsh-lui-section-btn","aria-expanded":s,...M,onClick:()=>r(c=>!c)},a("span",null,t||"Section"),a("span",{"aria-hidden":"true"},s?"\u25BE":"\u25B8")),n?a("div",{className:"dsh-lui-section-desc"},n):null,s?a("div",{className:"dsh-lui-section-body"},l):null):a("section",{className:"dsh-lui-section"},t||n?a("div",{className:"dsh-lui-section-head"},t?a("h3",{className:"dsh-lui-h","data-level":"3"},t):null,n?a("div",{className:"dsh-lui-section-desc"},n):null):null,a("div",{className:"dsh-lui-section-body"},l))}function Ve({p:e,t:l}){const[i,s]=N.useState(null),[r,t]=N.useState(!0),[n,o]=N.useState(""),d=N.useMemo(()=>{const p=Array.isArray(e.columns)?e.columns:[];if(p.length>0)return p.slice(0,24).map((h,x)=>{if(typeof h=="string")return{key:h,label:h,align:"left",sortable:!0,idx:x};const k=f(h?.key??String(x),120);return{key:k,label:f(h?.label??k,120),align:h?.align==="right"||h?.align==="center"?h.align:"left",sortable:h?.sortable!==!1,idx:x}});const v=Array.isArray(e.rows)&&e.rows[0];return v&&typeof v=="object"&&!Array.isArray(v)?Object.keys(v).slice(0,24).map((h,x)=>({key:h,label:h,align:"left",sortable:!0,idx:x})):[]},[e.columns,e.rows]),c=N.useMemo(()=>{const p=Array.isArray(e.rows)?e.rows.slice(0,200):[],v=n.trim().toLowerCase(),h=v?p.filter(x=>d.some(k=>{const C=Array.isArray(x)?x[k.idx]:x?.[k.key];return f(C??"",500).toLowerCase().includes(v)})):p.slice();if(i){const x=d.find(k=>k.key===i);x&&h.sort((k,C)=>{const S=Array.isArray(k)?k[x.idx]:k?.[x.key],y=Array.isArray(C)?C[x.idx]:C?.[x.key],w=A(S,NaN),O=A(y,NaN),_=Number.isFinite(w)&&Number.isFinite(O)?w-O:f(S??"",200).localeCompare(f(y??"",200));return r?_:-_})}return h},[e.rows,d,n,i,r]),b=p=>{i===p?t(v=>!v):(s(p),t(!0))},u=R?.Input,g=e.searchable?u?a(u,{value:n,placeholder:z(l,"searchPlaceholder"),"aria-label":z(l,"searchPlaceholder"),onChange:p=>o(p.target.value),onKeyDown:p=>{p.nativeEvent?.isComposing||p.keyCode}}):a("input",{type:"text",className:"dsh-lui-input-native",value:n,placeholder:z(l,"searchPlaceholder"),"aria-label":z(l,"searchPlaceholder"),onChange:p=>o(p.target.value),onKeyDown:p=>{p.nativeEvent?.isComposing||p.keyCode}}):null;return a("div",{className:"dsh-lui-table-wrap",...M},g,a("div",{className:"dsh-lui-table-scroll"},a("table",{className:"dsh-lui-table","data-compact":e.compact?"true":void 0},d.length>0&&a("thead",null,a("tr",null,d.map(p=>a("th",{key:p.key,style:{textAlign:p.align}},p.sortable?a("button",{type:"button",className:"dsh-lui-th-btn",onClick:()=>b(p.key)},p.label,i===p.key?a("span",null,r?"\u25B4":"\u25BE"):null):p.label)))),a("tbody",null,c.length===0?a("tr",null,a("td",{colSpan:Math.max(1,d.length),className:"dsh-lui-table-empty"},z(l,"noRows"))):c.map((p,v)=>a("tr",{key:v},d.map(h=>{const x=Array.isArray(p)?p[h.idx]:p?.[h.key];return a("td",{key:h.key,style:{textAlign:h.align}},f(x??"",1e3))})))))))}function Ie({p:e,textFallback:l,ctx:i}){const[s,r]=N.useState(!1),t=N.useRef(null),n=f(e.code!=null?e.code:l),o=f(e.language??e.lang??"",40),d=f(e.title??o,80);N.useEffect(()=>()=>{t.current&&clearTimeout(t.current)},[]);const c=()=>{U(i,{kind:"copy",text:n}),r(!0),t.current&&clearTimeout(t.current),t.current=setTimeout(()=>r(!1),1400)};return a("div",{className:"dsh-lui-code-box"},a("div",{className:"dsh-lui-code-bar",...M},a("span",null,d||"code"),a("button",{type:"button",className:"dsh-lui-copy-mini",onClick:c},s?`\u2713 ${z(i.t,"copied")}`:z(i.t,"copyCode"))),a("pre",{className:"dsh-lui-code-pre"},a("code",null,n)))}function De({p:e,t:l}){const i=f(e.before??""),s=f(e.after??""),r=e.mode==="split"?"split":"inline",t=f(e.title??"",160),n=N.useMemo(()=>{const c=i.split(`
`),b=s.split(`
`);if(r==="inline"&&c.length===1&&b.length===1){const h=i.split(/(\s+)/),x=s.split(/(\s+)/),k=fe(h,x);let C=0,S=0;for(const y of k.ops)y.kind==="add"&&y.text.trim()?C++:y.kind==="del"&&y.text.trim()&&S++;return{wordMode:!0,ops:k.ops,truncated:k.truncated,omitted:k.omitted,added:C,removed:S}}const g=fe(c,b);let p=0,v=0;for(const h of g.ops)h.kind==="add"?p++:h.kind==="del"&&v++;return{wordMode:!1,ops:g.ops,beforeOps:r==="split"?g.ops.filter(h=>h.kind!=="add"):null,afterOps:r==="split"?g.ops.filter(h=>h.kind!=="del"):null,truncated:g.truncated,omitted:g.omitted,added:p,removed:v}},[i,s,r]),o=n.truncated?a("div",{className:"dsh-lui-diff-trunc",role:"status"},z(l,"diffTruncated",{count:n.omitted})):null;if(n.wordMode)return a("div",{className:"dsh-lui-diff"},a("div",{className:"dsh-lui-diff-head"},a("span",null,t||"Diff"),a("span",{className:"dsh-lui-diff-stats"},a("span",{className:"dsh-lui-diff-stat-add"},`+${n.added}`),a("span",{className:"dsh-lui-diff-stat-del"},`-${n.removed}`))),a("div",{className:"dsh-lui-diff-lines"},a("div",{className:"dsh-lui-diff-line"},n.ops.map((c,b)=>c.kind==="add"?a("span",{key:b,className:"dsh-lui-diff-word-add"},c.text):c.kind==="del"?a("span",{key:b,className:"dsh-lui-diff-word-del"},c.text):a("span",{key:b},c.text)))),o);const d=c=>c.map((b,u)=>a("div",{key:u,className:"dsh-lui-diff-line","data-kind":b.kind},a("span",{className:"dsh-lui-diff-sign"},b.kind==="add"?"+":b.kind==="del"?"-":" "),a("span",null,b.text||" ")));return a("div",{className:"dsh-lui-diff"},a("div",{className:"dsh-lui-diff-head"},a("span",null,t||"Diff"),a("span",{className:"dsh-lui-diff-stats"},a("span",{className:"dsh-lui-diff-stat-add"},`+${n.added} ${z(l,"added")}`),a("span",{className:"dsh-lui-diff-stat-del"},`-${n.removed} ${z(l,"removed")}`))),r==="split"?a("div",{className:"dsh-lui-diff-split dsh-lui-diff-lines"},a("div",{className:"dsh-lui-diff-col"},a("div",{className:"dsh-lui-diff-col-title"},z(l,"before")),d(n.beforeOps)),a("div",{className:"dsh-lui-diff-col"},a("div",{className:"dsh-lui-diff-col-title"},z(l,"after")),d(n.afterOps))):a("div",{className:"dsh-lui-diff-lines"},d(n.ops)),o)}function pe({p:e,ctx:l}){const i=A(e.min,0),s=A(e.max,100),r=Math.max(1e-9,A(e.step,1)),t=e.value!==void 0&&E(e.onChange),[n,o]=N.useState(()=>A(e.value,i)),d=t?A(e.value,i):n,c=f(e.unit??"",24),b=f(e.label??"",120),u=e.showValue!==!1,g=Array.isArray(e.marks)?e.marks.slice(0,12):null,p=v=>{const h=A(v.target.value,d);t||o(h),E(e.onChange)&&l.onEvent?.(e.onChange.__h,h)};return a("div",{className:"dsh-lui-field",...M},(b||u)&&a("div",{className:"dsh-lui-field-head"},a("span",{className:"dsh-lui-field-label"},b),u&&a("span",{className:"dsh-lui-slider-val"},`${d}${c?` ${c}`:""}`)),a("input",{type:"range",className:"dsh-lui-slider-input",min:i,max:s,step:r,value:d,disabled:!!e.disabled,"aria-label":b||"Slider",onChange:p}),g&&g.length>0&&a("div",{className:"dsh-lui-slider-marks"},g.map((v,h)=>a("span",{key:h},f(typeof v=="object"&&v?v.label??v.value:v,40)))))}function Pe({p:e,children:l,renderSub:i,budget:s,depth:r,ctx:t}){const n=Z(e.items??e.options),o=e.value!==void 0,[d,c]=N.useState(()=>f(e.defaultValue??n[0]?.value??"",200)),b=o?f(e.value,200):d,u=n.find(p=>p.value===b)??n[0],g=p=>{o||c(p),E(e.onChange)&&t.onEvent?.(e.onChange.__h,p)};return a("div",{className:"dsh-lui-tabs"},a("div",{className:"dsh-lui-tabs-bar",role:"tablist",...M},n.map(p=>a("button",{key:p.value,type:"button",role:"tab",className:"dsh-lui-tab-btn","aria-selected":u&&p.value===u.value,"data-active":u&&p.value===u.value?"true":void 0,onClick:()=>g(p.value)},p.label))),u&&u.content!==void 0?a("div",{role:"tabpanel"},i(u.content,r+1,"tab-body",s,t)):l)}function We({p:e,ctx:l}){const[i,s]=N.useState(!1),r=N.useRef(null),t=Z(e.options),n=e.value!==void 0&&E(e.onChange),[o,d]=N.useState(()=>f(e.value??t[0]?.value??"",200)),c=n?f(e.value,200):o,b=t.find(w=>w.value===c),u=f(e.label??"",120),g=f(e.placeholder??z(l.t,"selectPlaceholder"),80),p=!!e.disabled,v=R?.Menu,h=R?.Button,x=R?.IconChevronDownOutlineRegular,k=()=>{r.current?.querySelector?.(".dsh-lui-select-btn")?.focus?.()};N.useEffect(()=>{if(!i||v||typeof document>"u")return;const w=_=>{r.current&&!r.current.contains(_.target)&&s(!1)},O=_=>{_.key==="Escape"&&!_.isComposing&&_.keyCode!==229&&(_.preventDefault(),_.stopPropagation(),s(!1),k())};return document.addEventListener("pointerdown",w),document.addEventListener("keydown",O),()=>{document.removeEventListener("pointerdown",w),document.removeEventListener("keydown",O)}},[i,v]);const C=w=>{s(!1),v||k(),n||d(w),E(e.onChange)&&l.onEvent?.(e.onChange.__h,w)},S=h?a(h,{variant:"outline",disabled:p,className:"dsh-lui-select-btn","aria-haspopup":"menu","aria-expanded":i,"aria-label":u||g,onClick:()=>s(w=>!w)},a("span",null,b?b.label:g),x?a(x,{size:13}):a("span",{"aria-hidden":"true"},"\u25BE")):a("button",{type:"button",disabled:p,className:"dsh-lui-select-btn","aria-haspopup":"listbox","aria-expanded":i,"aria-label":u||g,onClick:()=>s(w=>!w)},a("span",null,b?b.label:g),a("span",{"aria-hidden":"true"},"\u25BE")),y=v?a(v,{open:i&&!p,onClose:()=>s(!1),portal:!0,dense:!0,align:"start",minWidthFromAnchor:!0,maxVisibleRows:10,selectedId:c,anchor:S,items:t.map(w=>({id:w.value,label:w.label})),onSelect:C}):a("div",{ref:r,className:"dsh-lui-select-wrap"},S,i&&!p&&a("div",{className:"dsh-lui-select-pop",role:"listbox"},t.map(w=>a("button",{key:w.value,type:"button",role:"option",className:"dsh-lui-select-opt","aria-selected":w.value===c,"data-selected":w.value===c?"true":void 0,onClick:()=>C(w.value)},w.label))));return a("div",{className:"dsh-lui-field",...M},u?a("span",{className:"dsh-lui-field-label"},u):null,y)}function Ge({p:e,ctx:l}){const s=(Array.isArray(e.steps)?e.steps.slice(0,20):[]).map((u,g)=>typeof u=="string"?{title:f(u,140),description:""}:{title:f(u?.title??u?.label??`Step ${g+1}`,140),description:f(u?.description??"",400)}),r=e.current!==void 0&&E(e.onChange),[t,n]=N.useState(()=>Math.max(0,Math.min(Math.max(0,s.length-1),Math.trunc(A(e.current,0))))),o=Math.max(0,Math.min(Math.max(0,s.length-1),r?Math.trunc(A(e.current,0)):t)),d=e.showControls!==!1,c=u=>{const g=Math.max(0,Math.min(Math.max(0,s.length-1),u));r||n(g),E(e.onChange)&&l.onEvent?.(e.onChange.__h,g)};if(s.length===0)return null;const b=s[o];return a("div",{className:"dsh-lui-stepper",...M},a("div",{className:"dsh-lui-stepper-pills"},s.map((u,g)=>a("button",{key:g,type:"button",className:"dsh-lui-step-pill","data-state":g===o?"active":g<o?"done":"idle","aria-current":g===o?"step":void 0,onClick:()=>c(g)},a("span",{className:"dsh-lui-step-num"},g<o?"\u2713":String(g+1)),a("span",null,u.title)))),b?.description?a("div",{className:"dsh-lui-stepper-desc"},b.description):null,d&&a("div",{className:"dsh-lui-stepper-nav"},a("button",{type:"button",className:"dsh-lui-btn","data-size":"sm",disabled:o<=0,onClick:()=>c(o-1)},z(l.t,"prev")),a("span",{className:"dsh-lui-stepper-count"},z(l.t,"stepOf",{current:o+1,total:s.length})),a("button",{type:"button",className:"dsh-lui-btn","data-size":"sm","data-variant":"primary",disabled:o>=s.length-1,onClick:()=>c(o+1)},z(l.t,"next"))))}function He({p:e,ctx:l}){const i=Array.isArray(e.items)?e.items.slice(0,60):[],s=E(e.onToggle),[r,t]=N.useState(()=>{const u={};for(let g=0;g<i.length;g++){const p=i[g],v=f(p?.id??String(g),100);u[v]=!!p?.checked}return u}),n=R?.Checkbox,o=i.map((u,g)=>{const p=f(u?.id??String(g),100),v=s?!!u?.checked:!!r[p];return{id:p,label:f(u?.label??u?.title??p,240),note:f(u?.note??u?.description??"",300),checked:v}}),d=o.filter(u=>u.checked).length,c=o.length>0?Math.round(d/o.length*100):0,b=u=>{s||t(g=>({...g,[u]:!g[u]})),E(e.onToggle)&&l.onEvent?.(e.onToggle.__h,u)};return a("div",{className:"dsh-lui-checklist",...M},a("div",{className:"dsh-lui-progress","data-tone":d===o.length&&o.length>0?"success":"info"},a("div",{className:"dsh-lui-progress-head"},a("span",null,z(l.t,"doneOf",{done:d,total:o.length})),a("span",{className:"dsh-lui-progress-val"},`${c}%`)),a("div",{className:"dsh-lui-progress-track"},a("div",{className:"dsh-lui-progress-fill",style:{width:`${c}%`}}))),o.map(u=>a("div",{key:u.id,className:"dsh-lui-check-item","data-done":u.checked?"true":void 0},n?a(n,{checked:u.checked,label:"","aria-label":u.label,onChange:()=>b(u.id)}):a("input",{type:"checkbox",checked:u.checked,"aria-label":u.label,onChange:()=>b(u.id)}),a("div",{className:"dsh-lui-check-body",onClick:()=>b(u.id)},a("span",{className:"dsh-lui-check-text"},u.label),u.note?a("span",{className:"dsh-lui-check-note"},u.note):null))))}function Ke({p:e,ctx:l}){const[i,s]=N.useState(-1),t=(Array.isArray(e.data)?e.data.slice(0,32):[]).map((y,w)=>({label:f(y?.label??String(w+1),40),value:A(y?.value,0),color:he(y?.color,de[w%de.length]),note:f(y?.note??"",120)}));if(t.length===0)return null;const n=Math.max(80,Math.min(360,Math.round(A(e.height,160)))),o=f(e.unit??"",24),d=e.showValues!==!1,c=440,b=d?22:10,u=26,g=12,p=Math.max(30,n-b-u),v=Math.max(1e-6,...t.map(y=>Math.abs(y.value))),h=(c-g*2)/t.length,x=Math.max(8,Math.min(44,h*.64)),k=(y,w)=>e.selected==null?!1:typeof e.selected=="number"?e.selected===w:typeof e.selected=="object"?e.selected.label===y.label:String(e.selected)===y.label,C=(y,w)=>{E(e.onSelect)&&l.onEvent?.(e.onSelect.__h,typeof e.selected=="number"?w:y.label)},S=i>=0?t[i]:t.find((y,w)=>k(y,w));return a("div",{className:"dsh-lui-chart",...M},a("svg",{className:"dsh-lui-chart-svg",viewBox:`0 0 ${c} ${n}`,role:"img","aria-label":f(e.title??"Bar chart",120)},a("line",{x1:g,x2:c-g,y1:b+p,y2:b+p,stroke:"var(--dsw-alias-border-l2)",strokeWidth:1}),t.map((y,w)=>{const O=Math.max(0,Math.min(1,Math.abs(y.value)/v)),_=Math.max(2,O*p),j=g+w*h+(h-x)/2,V=b+p-_,F=k(y,w),$=e.selected!=null&&!F&&i!==w,m=E(e.onSelect);return a("g",{key:`${y.label}-${w}`,className:"dsh-lui-chart-bar",role:m?"button":void 0,tabIndex:m?0:void 0,"aria-label":`${y.label} ${y.value}${o?` ${o}`:""}`,opacity:$?.45:1,onMouseEnter:()=>s(w),onMouseLeave:()=>s(-1),onClick:()=>C(y,w),onKeyDown:m?L=>{(L.key==="Enter"||L.key===" ")&&(L.preventDefault(),C(y,w))}:void 0},a("rect",{x:j,y:V,width:x,height:_,rx:4,fill:y.color,stroke:F?"var(--dsw-alias-label-primary)":"none",strokeWidth:F?1.5:0}),d&&a("text",{x:j+x/2,y:Math.max(12,V-5),textAnchor:"middle",fontSize:10.5,fill:"var(--dsw-alias-label-secondary)"},`${y.value}${o||""}`),a("text",{x:j+x/2,y:n-7,textAnchor:"middle",fontSize:10.5,fill:F?"var(--dsw-alias-label-primary)":"var(--dsw-alias-label-tertiary)",fontWeight:F?600:400},y.label.length>10?`${y.label.slice(0,9)}\u2026`:y.label))})),S&&a("div",{className:"dsh-lui-chart-tip"},a("span",null,S.note?`${S.label} \xB7 ${S.note}`:S.label),a("strong",null,`${S.value}${o?` ${o}`:""}`)))}function be({p:e,sparkline:l,ctx:i}){const[s,r]=N.useState(-1),n=(Array.isArray(e.data)?e.data.slice(0,80):[]).map((m,L)=>typeof m=="number"?{label:String(L+1),value:Number.isFinite(m)?m:0,note:""}:{label:f(m?.label??String(L+1),40),value:A(m?.value,0),note:f(m?.note??"",120)});if(n.length===0)return null;const o=Math.max(40,Math.min(360,Math.round(A(e.height,l?56:160)))),d=f(e.unit??"",24),c=e.showPoints!==void 0?!!e.showPoints:!l,b=440,u=l?6:16,g=l?6:26,p=l?6:18,v=Math.max(20,b-p*2),h=Math.max(20,o-u-g),x=n.map(m=>m.value),k=Math.min(...x),S=Math.max(...x)-k||1,y=he(e.color,"var(--dsw-alias-brand-primary)"),w=n.map((m,L)=>{const J=n.length===1?p+v/2:p+L/(n.length-1)*v,P=u+h-(m.value-k)/S*h;return{x:J,y:P,item:m,idx:L}}),O=w.map(m=>`${m.x.toFixed(1)},${m.y.toFixed(1)}`).join(" "),_=`M ${w[0].x.toFixed(1)} ${(u+h).toFixed(1)} `+w.map(m=>`L ${m.x.toFixed(1)} ${m.y.toFixed(1)}`).join(" ")+` L ${w[w.length-1].x.toFixed(1)} ${(u+h).toFixed(1)} Z`,j=(m,L)=>e.selected==null?!1:typeof e.selected=="number"?e.selected===L:typeof e.selected=="object"?e.selected.label===m.label:String(e.selected)===m.label,V=(m,L)=>{E(e.onSelect)&&i.onEvent?.(e.onSelect.__h,typeof e.selected=="number"?L:m.label)},F=s>=0?w[s]:w.find(m=>j(m.item,m.idx)),$=Math.max(1,Math.ceil(n.length/6));return a("div",{className:"dsh-lui-chart",...M},a("svg",{className:"dsh-lui-chart-svg",viewBox:`0 0 ${b} ${o}`,role:"img","aria-label":f(e.title??"Line chart",120)},!l&&a("line",{x1:p,x2:b-p,y1:u+h,y2:u+h,stroke:"var(--dsw-alias-border-l2)",strokeWidth:1}),a("path",{d:_,fill:y,fillOpacity:.14}),a("polyline",{points:O,fill:"none",stroke:y,strokeWidth:2,strokeLinejoin:"round",strokeLinecap:"round"}),w.map(m=>{const L=j(m.item,m.idx),J=c||L||s===m.idx,P=E(e.onSelect);return a("g",{key:m.idx,className:"dsh-lui-chart-bar",role:P?"button":void 0,tabIndex:P?0:void 0,"aria-label":`${m.item.label} ${m.item.value}${d?` ${d}`:""}`,onMouseEnter:()=>r(m.idx),onMouseLeave:()=>r(-1),onClick:()=>V(m.item,m.idx),onKeyDown:P?ee=>{(ee.key==="Enter"||ee.key===" ")&&(ee.preventDefault(),V(m.item,m.idx))}:void 0},a("circle",{cx:m.x,cy:m.y,r:10,fill:"transparent"}),J&&a("circle",{cx:m.x,cy:m.y,r:L||s===m.idx?4.5:3,fill:y,stroke:"var(--dsw-alias-bg-base)",strokeWidth:1.5}),!l&&(m.idx%$===0||m.idx===n.length-1)&&a("text",{x:m.x,y:o-7,textAnchor:m.idx===0?"start":m.idx===n.length-1?"end":"middle",fontSize:10,fill:L?"var(--dsw-alias-label-primary)":"var(--dsw-alias-label-tertiary)"},m.item.label.length>10?`${m.item.label.slice(0,9)}\u2026`:m.item.label))})),!l&&F&&a("div",{className:"dsh-lui-chart-tip"},a("span",null,F.item.note?`${F.item.label} \xB7 ${F.item.note}`:F.item.label),a("strong",null,`${F.item.value}${d?` ${d}`:""}`)))}function Ue({p:e,children:l,ctx:i}){const[s,r]=N.useState(!1),t=N.useRef(null),n=f(e.text??""),o=f(e.label??"",80),d=R?.Button;N.useEffect(()=>()=>{t.current&&clearTimeout(t.current)},[]);const c=()=>{U(i,{kind:"copy",text:n}),r(!0),t.current&&clearTimeout(t.current),t.current=setTimeout(()=>r(!1),1400)},b=s?`\u2713 ${z(i.t,"copied")}`:o||l||z(i.t,"copyCode");return d?a(d,{variant:e.variant==="primary"||e.variant==="ghost"?e.variant:"outline",size:"sm",...M,onClick:c},b):a("button",{type:"button",className:"dsh-lui-btn","data-size":"sm","data-variant":e.variant==="primary"||e.variant==="ghost"?e.variant:"outline",...M,onClick:c},b)}function Q(e,l){const i={};if(!e||typeof e!="object")return i;for(const s of Object.keys(e)){const r=e[s];if(r==null)continue;if(s==="onClick"){if(E(r)){const n=r.__h;i.onClick=()=>l.onEvent?.(n,void 0),i["data-text-interaction-exclude"]=""}continue}if(s==="style"){const n=I(r);n&&(i.style=n);continue}const t=Object.hasOwn(ce,s)?ce[s]:s;if(Fe.has(t)){if(t==="href"||t==="xlinkHref"){typeof r=="string"&&xe.test(r.trim())&&(i[t]=r.trim());continue}if(typeof r=="string"){const n=r.trim();if(Ne.has(t)&&ke.test(n)){i[t]=n;continue}if(W.test(r))continue;i[t]=f(r,4e3)}else typeof r=="number"&&Number.isFinite(r)&&(i[t]=r)}}return i}function T(e,l,i,s){if(!Array.isArray(e)||e.length===0)return null;const r=[];for(let t=0;t<e.length&&!(i.count>=X);t++){const n=D(e[t],l,t,i,s);n!=null&&n!==!1&&r.push(n)}return r.length===0?null:r.length===1?r[0]:r}function me(e,l,i,s){const r=R?.Button,t=e.variant==="primary"||e.variant==="outline"||e.variant==="ghost"||e.variant==="danger"?e.variant:"outline",n=e.size==="sm"?"sm":"md",o=!!e.disabled,d=!!e.active,c=E(e.onClick)?()=>s.onEvent?.(e.onClick.__h,void 0):void 0;return r&&t!=="danger"&&!d?a(r,{key:i,variant:t==="outline"?"outline":t==="ghost"?"ghost":"primary",size:n,disabled:o,...M,onClick:c},l):a("button",{key:i,type:"button",className:t==="danger"?"dsh-lui-btn dsh-lui-btn-danger":"dsh-lui-btn","data-variant":t,"data-size":n,"data-active":d?"true":void 0,disabled:o,...M,onClick:c},l)}function Xe(e,l,i){const s=R?.Switch,r=f(e.label??"",140),t=f(e.description??"",260),n=!!e.checked,o=!!e.disabled,d=b=>{E(e.onChange)&&i.onEvent?.(e.onChange.__h,!!b)},c=s?a(s,{label:r||"Toggle",checked:n,disabled:o,onChange:d}):a("input",{type:"checkbox",role:"switch",checked:n,disabled:o,"aria-label":r||"Toggle",onChange:b=>d(b.target.checked)});return a("div",{key:l,className:"dsh-lui-toggle-row",...M},a("div",{className:"dsh-lui-toggle-meta"},r?a("span",{className:"dsh-lui-field-label"},r):null,t?a("span",{className:"dsh-lui-toggle-desc"},t):null),c)}function ge(e,l,i){const s=R?.Checkbox,r=f(e.label??"",180),t=f(e.description??"",260),n=!!e.checked,o=!!e.disabled,d=c=>{E(e.onChange)&&i.onEvent?.(e.onChange.__h,!!c)};return s&&!t?a("div",{key:l,...M},a(s,{checked:n,disabled:o,label:r||"Option",onChange:d})):a("label",{key:l,className:"dsh-lui-check-row",...M},s?a(s,{checked:n,disabled:o,label:"","aria-label":r||"Option",onChange:d}):a("input",{type:"checkbox",checked:n,disabled:o,onChange:c=>d(c.target.checked)}),a("div",{className:"dsh-lui-toggle-meta"},r?a("span",{className:"dsh-lui-field-label"},r):null,t?a("span",{className:"dsh-lui-toggle-desc"},t):null))}const qe=typeof N.useId=="function"?N.useId:()=>"";function Ye({p:e,ctx:l}){const i=qe(),s=N.useRef("");!i&&!s.current&&(s.current=`s${++Ee}`);const r=`dsh-lui-seg-${i||s.current}`,t=Z(e.options??e.items);if(t.length===0)return null;const n=f(e.value??t[0].value,200),o=R?.SegmentedControl,d=c=>{E(e.onChange)&&l.onEvent?.(e.onChange.__h,c)};return o?a("div",{...M},a(o,{id:r,value:n,label:f(e.label??"Options",80),options:t.map(c=>({value:c.value,label:c.label})),onChange:d})):a("div",{className:"dsh-lui-seg",role:"radiogroup",...M},t.map(c=>a("button",{key:c.value,type:"button",role:"radio",className:"dsh-lui-seg-btn","aria-checked":c.value===n,"data-active":c.value===n?"true":void 0,onClick:()=>d(c.value)},c.label)))}function ve({p:e,ctx:l}){const i=R?.Input,s=e.type==="number"?"number":"text",r=f(e.label??"",120),t=f(e.placeholder??"",160),n=e.value==null?"":f(e.value,4e3),o=!!e.disabled,d=s==="number"?A(e.min,void 0):void 0,c=s==="number"?A(e.max,void 0):void 0,b=s==="number"?A(e.step,void 0):void 0,[u,g]=N.useState(n),p=N.useRef(!1),v=N.useRef(!1),h=N.useRef(null),x=N.useRef(n);N.useEffect(()=>{n!==x.current&&(x.current=n,!p.current&&!v.current||h.current!==null&&n===h.current?(h.current=null,g(n)):h.current===null&&!v.current&&g(n))},[n]);const k=$=>{if(E(e.onChange))if(s==="number"){const m=A($,NaN);l.onEvent?.(e.onChange.__h,Number.isFinite(m)?m:0)}else l.onEvent?.(e.onChange.__h,$)},C=$=>{const m=$.target.value;g(m),!(v.current||$.nativeEvent?.isComposing)&&(h.current=m,k(m))},S=()=>{p.current=!0},y=()=>{p.current=!1,v.current=!1,h.current=null,g(x.current)},w=()=>{v.current=!0},O=$=>{v.current=!1;const m=$.target.value;g(m),h.current=m,k(m)},_=$=>{$.nativeEvent?.isComposing||$.keyCode},j=p.current||v.current?u:n,V={type:s,value:j,placeholder:t,disabled:o,min:d,max:c,step:b,"aria-label":r||t||"Input",onChange:C,onFocus:S,onBlur:y,onCompositionStart:w,onCompositionEnd:O,onKeyDown:_},F=i?a(i,V):a("input",{...V,className:"dsh-lui-input-native"});return a("div",{className:"dsh-lui-field",...M},r?a("span",{className:"dsh-lui-field-label"},r):null,F)}const B={Stack(e,l,i,s,r,t){const n=e.direction==="horizontal",o={...I(e.style),flexDirection:n?"row":"column",gap:q(e.gap,10),alignItems:H(e.align,void 0),justifyContent:H(e.justify,void 0),flexWrap:e.wrap?"wrap":void 0};return a("div",{key:s,className:"dsh-lui-stack",style:o},T(l,i+1,r,t))},Row(e,l,i,s,r,t){const n={...I(e.style),flexDirection:"row",gap:q(e.gap,8),alignItems:H(e.align,"center"),justifyContent:H(e.justify,void 0),flexWrap:e.wrap===!1?"nowrap":"wrap"};return a("div",{key:s,className:"dsh-lui-stack",style:n},T(l,i+1,r,t))},Grid(e,l,i,s,r,t){const n=A(e.cols,NaN),o=typeof e.minWidth=="string"&&!W.test(e.minWidth)?e.minWidth.trim():"160px",d=Number.isFinite(n)&&n>=1&&n<=12?`repeat(${Math.trunc(n)}, minmax(0, 1fr))`:`repeat(auto-fit, minmax(min(${o}, 100%), 1fr))`,c={...I(e.style),gap:q(e.gap,10),gridTemplateColumns:d};return a("div",{key:s,className:"dsh-lui-grid",style:c},T(l,i+1,r,t))},Card(e,l,i,s,r,t){const n=re.has(e.tone)?e.tone:"default",o=f(e.title??"",180),d=f(e.subtitle??"",300),c=e.footer!=null?D(e.footer,i+1,"foot",r,t):null;return a("div",{key:s,className:"dsh-lui-card","data-tone":n,"data-compact":e.compact?"true":void 0,style:I(e.style)},o||d?a("div",{className:"dsh-lui-card-head"},o?a("div",{className:"dsh-lui-card-title"},o):null,d?a("div",{className:"dsh-lui-card-sub"},d):null):null,T(l,i+1,r,t),c?a("div",{className:"dsh-lui-card-foot"},c):null)},Section(e,l,i,s,r,t){return a(je,{key:s,p:e},T(l,i+1,r,t))},Divider(e,l,i,s){const r=f(e.label??"",120);return a("div",{key:s,className:"dsh-lui-divider",role:"separator","data-labeled":r?"true":"false"},r?a("span",null,r):null)},Heading(e,l,i,s,r,t){const n=Math.max(1,Math.min(4,Math.trunc(A(e.level,3))));return a(`h${n}`,{key:s,className:"dsh-lui-h","data-level":String(n),style:I(e.style)},T(l,i+1,r,t))},Text(e,l,i,s,r,t){const n=Te.has(e.variant)?e.variant:"body",o=oe.has(e.tone)?e.tone:"default",d={...I(e.style),textAlign:e.align==="center"||e.align==="right"||e.align==="left"?e.align:void 0};return a("p",{key:s,className:"dsh-lui-text","data-variant":n,"data-tone":o,style:d},T(l,i+1,r,t))},Md(e,l,i,s,r,t){const n=f(e.content??e.text??K(l)),o=R?.MarkdownText;return o?a("div",{key:s,className:"dsh-lui-md"},a(o,{text:n,labels:Be(t.t)})):a("div",{key:s,className:"dsh-lui-md"},n)},Badge(e,l,i,s,r,t){const n=R?.Tag,o=typeof e.tone=="string"&&ie.has(e.tone)?e.tone:"neutral",d=T(l,i+1,r,t)??f(e.label??e.text??"",120);return n?a(n,{key:s,tone:Oe(o)},d):a("span",{key:s,className:"dsh-lui-badge","data-tone":o},d)},Metric(e,l,i,s){const r=re.has(e.tone)?e.tone:"default",t=f(e.label??"",120),n=e.value!=null?f(e.value,80):"\u2014",o=f(e.unit??"",24),d=f(e.delta??"",40),c=f(e.hint??"",160);return a("div",{key:s,className:"dsh-lui-metric","data-tone":r,style:I(e.style)},t?a("div",{className:"dsh-lui-metric-label"},t):null,a("div",{className:"dsh-lui-metric-row"},a("span",{className:"dsh-lui-metric-val"},n),o?a("span",{className:"dsh-lui-metric-unit"},o):null,d?a("span",{className:"dsh-lui-metric-delta"},d):null),c?a("div",{className:"dsh-lui-metric-hint"},c):null)},Callout(e,l,i,s,r,t){const n=ne.has(e.tone)?e.tone:"info",o=f(e.title??"",160);return a("div",{key:s,className:"dsh-lui-callout","data-tone":n,role:n==="danger"?"alert":"note"},o?a("div",{className:"dsh-lui-callout-title"},o):null,T(l,i+1,r,t))},Progress(e,l,i,s){const r=Math.max(1e-6,A(e.max,100)),t=Math.max(0,Math.min(r,A(e.value,0))),n=Math.round(t/r*100),o=f(e.label??"",140),d=e.showValue!==!1,c=ne.has(e.tone)?e.tone:"info";return a("div",{key:s,className:"dsh-lui-progress","data-tone":c,role:"progressbar","aria-valuenow":t,"aria-valuemin":0,"aria-valuemax":r,"aria-label":o||"Progress"},(o||d)&&a("div",{className:"dsh-lui-progress-head"},a("span",null,o),d&&a("span",{className:"dsh-lui-progress-val"},`${n}%`)),a("div",{className:"dsh-lui-progress-track"},a("div",{className:"dsh-lui-progress-fill",style:{width:`${n}%`}})))},KV(e,l,i,s){const r=Array.isArray(e.items)?e.items.slice(0,60):e.label!=null||e.value!=null?[{label:e.label,value:e.value,tone:e.tone}]:[];return a("dl",{key:s,className:"dsh-lui-kv"},r.map((t,n)=>a(N.Fragment,{key:n},a("dt",{className:"dsh-lui-kv-k"},f(t?.label??"",120)),a("dd",{className:"dsh-lui-kv-v","data-tone":oe.has(t?.tone)?t.tone:void 0},f(t?.value??"",500)))))},Table(e,l,i,s,r,t){return a(Ve,{key:s,p:e,t:t.t})},Code(e,l,i,s,r,t){return a(Ie,{key:s,p:e,textFallback:K(l),ctx:t})},Diff(e,l,i,s,r,t){return a(De,{key:s,p:e,t:t.t})},Slider(e,l,i,s,r,t){return a(pe,{key:s,p:e,ctx:t})},Button(e,l,i,s,r,t){return me(e,T(l,i+1,r,t)??f(e.label??"",120),s,t)},Toggle(e,l,i,s,r,t){return Xe(e,s,t)},Checkbox(e,l,i,s,r,t){return ge(e,s,t)},Segmented(e,l,i,s,r,t){return a(Ye,{key:s,p:e,ctx:t})},Tabs(e,l,i,s,r,t){return a(Pe,{key:s,p:e,renderSub:D,budget:r,depth:i,ctx:t},T(l,i+1,r,t))},Select(e,l,i,s,r,t){return a(We,{key:s,p:e,ctx:t})},Input(e,l,i,s,r,t){return a(ve,{key:s,p:e,ctx:t})},Stepper(e,l,i,s,r,t){return a(Ge,{key:s,p:e,ctx:t})},Checklist(e,l,i,s,r,t){return a(He,{key:s,p:e,ctx:t})},BarChart(e,l,i,s,r,t){return a(Ke,{key:s,p:e,ctx:t})},LineChart(e,l,i,s,r,t){return a(be,{key:s,p:e,sparkline:!1,ctx:t})},Sparkline(e,l,i,s,r,t){return a(be,{key:s,p:e,sparkline:!0,ctx:t})},Svg(e,l,i,s,r,t){return a("div",{key:s,className:"dsh-lui-svg-box"},a("svg",Q(e,t),T(l,i+1,r,t)))},FileRef(e,l,i,s,r,t){const n=f(e.path??"",500);if(!n)return null;const o=Number.isInteger(e.line)?e.line:void 0,d=Number.isInteger(e.column)?e.column:void 0,c=f(e.label??"",200),b=R?.FileTypeIcon,u=R?.PathLabel,g=o!=null?d!=null?`:${o}:${d}`:`:${o}`:"";return a("button",{key:s,type:"button",className:"dsh-lui-file-btn",...M,onClick:()=>U(t,{kind:"openFile",path:n,line:o,column:d})},b?a(b,{path:n,size:14}):null,c?a("span",null,c):u?a(u,{path:n}):a("span",null,T(l,i+1,r,t)??n),g?a("span",{className:"dsh-lui-file-loc"},g):null)},PromptButton(e,l,i,s,r,t){const n=f(e.prompt??"",4e3),o=f(e.label??"",140)||T(l,i+1,r,t)||n.slice(0,60),d={variant:e.variant||"outline",size:e.size||"sm",disabled:!!e.disabled||!n},c=R?.Button,b=()=>{n&&U(t,{kind:"fillPrompt",text:n})};return c&&d.variant!=="danger"?a(c,{key:s,variant:d.variant==="primary"?"primary":d.variant==="ghost"?"ghost":"outline",size:d.size,disabled:d.disabled,...M,onClick:b},o):a("button",{key:s,type:"button",className:"dsh-lui-btn","data-variant":d.variant,"data-size":d.size,disabled:d.disabled,...M,onClick:b},o)},CopyButton(e,l,i,s,r,t){return a(Ue,{key:s,p:e,ctx:t},T(l,i+1,r,t))}};B.Markdown=B.Md,B.Tag=B.Badge,B.KeyValue=B.KV,B.Switch=B.Toggle;const Ze=new Set(["div","span","p","strong","em","code","pre","ul","ol","li","hr","br","small","h1","h2","h3","h4","button","input","label"]);function Qe(e,l,i,s,r,t,n){if(e==="hr")return a("div",{key:r,className:"dsh-lui-divider",role:"separator","data-labeled":"false"});if(e==="br")return a("br",{key:r});if(e==="button")return me(l,T(i,s+1,t,n),r,n);if(e==="input")return l.type==="range"?a(pe,{key:r,p:l,ctx:n}):l.type==="checkbox"?ge(l,r,n):a(ve,{key:r,p:l,ctx:n});const o={key:r},d=I(l.style);if(d&&(o.style=d),e==="code"?o.className="dsh-lui-inline-code":e==="ul"||e==="ol"?o.className="dsh-lui-list":e==="h1"||e==="h2"||e==="h3"||e==="h4"?(o.className="dsh-lui-h",o["data-level"]=e.slice(1)):e==="pre"&&(o.className="dsh-lui-code-pre"),E(l.onClick)){const c=l.onClick.__h;o.onClick=()=>n.onEvent?.(c,void 0),o["data-text-interaction-exclude"]=""}return a(e,o,T(i,s+1,t,n))}function D(e,l,i,s,r){if(e==null||typeof e=="boolean"||l>we||s.count>=X)return null;if(typeof e=="string")return f(e);if(typeof e=="number")return Number.isFinite(e)?String(e):null;if(Array.isArray(e)){const d=[];for(let c=0;c<e.length&&!(s.count>=X);c++){const b=D(e[c],l,`${i}-${c}`,s,r);b!=null&&b!==!1&&d.push(b)}return d.length===0?null:d}if(typeof e!="object")return null;const t=typeof e.t=="string"?e.t:typeof e.type=="string"?e.type:"";if(!t)return null;s.count+=1;const n=e.p&&typeof e.p=="object"?e.p:e.props&&typeof e.props=="object"?e.props:{},o=Array.isArray(e.c)?e.c:Array.isArray(e.children)?e.children:[];return t==="Fragment"?a(N.Fragment,{key:i},T(o,l+1,s,r)):Object.hasOwn(B,t)?B[t](n,o,l,i,s,r):Le.has(t)?t==="svg"?a("div",{key:i,className:"dsh-lui-svg-box"},a("svg",Q(n,r),T(o,l+1,s,r))):a(t,{key:i,...Q(n,r)},T(o,l+1,s,r)):Ze.has(t)?Qe(t,n,o,l,i,s,r):null}function Je({tree:e,onEvent:l,onAction:i,openFile:s,cwd:r,t}){return a("div",{className:"dsh-lui-body"},D(e,0,"root",{count:0},{onEvent:l,onAction:i,openFile:s,cwd:r,t}))}const ea=Object.freeze(Object.keys(B));return{LiveUiRenderer:Je,PRIMITIVE_NAMES:ea,LIVE_UI_STYLES:ae}},meta:()=>({stylesheets:{"client.renderer.css":{text:()=>ae}}})})})();
