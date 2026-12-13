import { h } from 'preact';
import { useState } from 'preact/hooks';
import { summarizeRaftBuild } from '../../engine/buildCode.ts';
import { formatRaftSummary, useTranslation } from '../../i18n/index.ts';
import type { SavedRaft } from '../../storage/garageStore.ts';
import { RaftThumb } from '../components/RaftThumb.tsx';

interface DockModalProps {
  rafts: SavedRaft[];
  activeId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

export function DockModal({
  rafts,
  activeId,
  onClose,
  onSelect,
  onCreateNew,
  onRename,
  onDelete
}: DockModalProps) {
  const { t } = useTranslation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const commitRename = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onRename(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div className="modal-backdrop" id="modal-dock" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{t('dock.title')}</h3>
          <button type="button" className="icon-btn sm" id="dock-btn-close" aria-label={t('common.close')} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="dock-list" id="dock-list">
          <button type="button" className="btn btn-accent dock-new-btn" id="dock-btn-new" onClick={onCreateNew}>
            {t('dock.newRaft')}
          </button>

          {rafts.map((raft) => {
            const summary = summarizeRaftBuild(raft);
            const isActive = raft.id === activeId;
            const isEditing = editingId === raft.id;
            return (
              <div key={raft.id} className={`dock-card ${isActive ? 'active' : ''}`} data-raft-id={raft.id}>
                <RaftThumb build={raft} width={72} height={62} team={0} />
                <div className="dock-card-body">
                  {isEditing ? (
                    <div className="dock-rename-row">
                      <input
                        type="text"
                        className="text-input sm"
                        id="dock-rename-input"
                        value={draftName}
                        maxLength={28}
                        autoFocus
                        onInput={(e) => setDraftName((e.target as HTMLInputElement).value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(raft.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-xs btn-primary"
                        id="dock-rename-save"
                        onClick={() => commitRename(raft.id)}
                      >
                        {t('dock.save')}
                      </button>
                    </div>
                  ) : (
                    <div className="dock-name-row">
                      <strong>{raft.name}</strong>
                      {isActive && <span className="active-chip">{t('dock.active')}</span>}
                    </div>
                  )}
                  <div className="dock-sub">
                    {summary.spent}g · {formatRaftSummary(raft, t)}
                  </div>
                  <div className="dock-card-actions">
                    {!isActive && (
                      <button
                        type="button"
                        className="btn btn-xs btn-primary"
                        onClick={() => {
                          onSelect(raft.id);
                          onClose();
                        }}
                      >
                        {t('dock.use')}
                      </button>
                    )}
                    {!isEditing && (
                      <button
                        type="button"
                        className="btn btn-xs btn-soft dock-btn-rename"
                        onClick={() => {
                          setEditingId(raft.id);
                          setDraftName(raft.name);
                        }}
                      >
                        {t('dock.rename')}
                      </button>
                    )}
                    {rafts.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-xs btn-danger dock-btn-delete"
                        onClick={() => onDelete(raft.id)}
                      >
                        {t('dock.delete')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
