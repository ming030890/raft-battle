import { h } from 'preact';
import { useState } from 'preact/hooks';
import { QUICK_STARTERS } from '../../config/content.ts';
import { summarizeRaftBuild } from '../../engine/buildCode.ts';
import type { RaftBuild } from '../../engine/types.ts';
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
  onLoadStarter: (build: RaftBuild) => void;
}

export function DockModal({
  rafts,
  activeId,
  onClose,
  onSelect,
  onCreateNew,
  onRename,
  onDelete,
  onLoadStarter
}: DockModalProps) {
  const [tab, setTab] = useState<'saved' | 'starters'>('saved');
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
          <h3>My Rafts</h3>
          <button type="button" className="icon-btn sm" id="dock-btn-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'saved' ? 'active' : ''}`}
            id="dock-tab-saved"
            onClick={() => setTab('saved')}
          >
            Saved ({rafts.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'starters' ? 'active' : ''}`}
            id="dock-tab-starters"
            onClick={() => setTab('starters')}
          >
            Starter Rafts
          </button>
        </div>

        {tab === 'saved' ? (
          <div className="dock-list" id="dock-list">
            <button type="button" className="btn btn-accent dock-new-btn" id="dock-btn-new" onClick={onCreateNew}>
              + New Raft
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
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="dock-name-row">
                        <strong>{raft.name}</strong>
                        {isActive && <span className="active-chip">ACTIVE</span>}
                      </div>
                    )}
                    <div className="dock-sub">
                      {summary.spent}g · {summary.summaryText}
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
                          Use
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
                          Rename
                        </button>
                      )}
                      {rafts.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-xs btn-danger dock-btn-delete"
                          onClick={() => onDelete(raft.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="dock-list" id="dock-starters-list">
            {QUICK_STARTERS.map((st, idx) => (
              <div key={st.label} className="dock-card">
                <RaftThumb build={st.build} width={72} height={62} team={0} />
                <div className="dock-card-body">
                  <strong>{st.label}</strong>
                  <div className="dock-sub">{st.sub}</div>
                  <div className="dock-card-actions">
                    <button
                      type="button"
                      className="btn btn-xs btn-primary"
                      id={`starter-btn-${idx}`}
                      onClick={() => {
                        onLoadStarter(st.build);
                        onClose();
                      }}
                    >
                      Load Starter
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
