import { ImagePlus, Pencil, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { photosApi } from '../api/services.js';
import { useToast } from '../context/ToastContext.jsx';
import { fmtDate, todayIso } from '../utils/date.js';
import { Button, ConfirmDialog, Field, Modal, Select } from './ui.jsx';

const MAX_MB = 5;
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];

/** Modal de upload com pré-visualização, validação local de tipo/tamanho e vínculo opcional a um treino. */
export function PhotoUploadModal({ workoutId, workouts = [], onClose, onUploaded }) {
  const toast = useToast();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [drag, setDrag] = useState(false);
  const [meta, setMeta] = useState({ caption: '', takenOn: todayIso(), workoutId: workoutId ?? '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pick = (f) => {
    setError('');
    if (!f) return;
    if (!ACCEPT.includes(f.type)) return setError('Formato não suportado. Use JPG, PNG ou WEBP.');
    if (f.size > MAX_MB * 1024 * 1024) return setError(`A imagem deve ter no máximo ${MAX_MB} MB.`);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    if (!file) return setError('Selecione uma imagem.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('caption', meta.caption);
      fd.append('takenOn', meta.takenOn);
      if (meta.workoutId) fd.append('workoutId', meta.workoutId);
      fd.append('photo', file);
      const photo = await photosApi.upload(fd);
      toast.success('Foto enviada!');
      onUploaded(photo);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Adicionar foto" onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={busy} onClick={submit}><Upload size={16} /> Enviar</Button></>}>
      <div className={`dropzone ${drag ? 'drag' : ''}`} role="button" tabIndex={0}
        onClick={() => input.current.click()} onKeyDown={(e) => e.key === 'Enter' && input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}>
        {preview ? <img src={preview} alt="Pré-visualização" /> : <ImagePlus size={34} />}
        <b>{file ? file.name : 'Arraste uma imagem ou clique para escolher'}</b>
        <span className="tiny">JPG, PNG ou WEBP · até {MAX_MB} MB · dados de localização (EXIF) são removidos</span>
        <input ref={input} type="file" accept={ACCEPT.join(',')} hidden onChange={(e) => pick(e.target.files[0])} />
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <Field label="Legenda" placeholder="Ex.: Shape semana 4" maxLength={200}
        value={meta.caption} onChange={(e) => setMeta({ ...meta, caption: e.target.value })} />
      <div className="form-grid">
        <Field label="Data" type="date" value={meta.takenOn} onChange={(e) => setMeta({ ...meta, takenOn: e.target.value })} />
        {!workoutId && (
          <Select label="Vincular a um treino" value={meta.workoutId} onChange={(e) => setMeta({ ...meta, workoutId: e.target.value })}
            options={[{ value: '', label: 'Nenhum' }, ...workouts.map((w) => ({ value: w.id, label: `${fmtDate(w.date)} · ${w.title}` }))]} />
        )}
      </div>
    </Modal>
  );
}

function EditPhotoModal({ photo, onClose, onSaved }) {
  const toast = useToast();
  const [caption, setCaption] = useState(photo.caption ?? '');
  const [takenOn, setTakenOn] = useState(photo.takenOn);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      onSaved(await photosApi.update(photo.id, { caption, takenOn, workoutId: photo.workoutId }));
      toast.success('Foto atualizada.');
      onClose();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <Modal title="Editar foto" onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" loading={busy} onClick={save}>Salvar</Button></>}>
      <img src={photo.url} alt="" style={{ maxHeight: 260, borderRadius: 12, margin: '0 auto' }} />
      <Field label="Legenda" value={caption} maxLength={200} onChange={(e) => setCaption(e.target.value)} />
      <Field label="Data" type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
    </Modal>
  );
}

export function PhotoGrid({ photos, onChange }) {
  const toast = useToast();
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);

  return (
    <>
      <div className="gallery">
        {photos.map((p) => (
          <figure key={p.id} className="photo" style={{ margin: 0 }} onClick={() => setView(p)}>
            <img src={p.url} alt={p.caption ?? 'Foto de treino'} loading="lazy" />
            <div className="row" style={{ position: 'absolute', top: 8, right: 8, gap: 6 }} onClick={(e) => e.stopPropagation()}>
              <button className="icon-btn" onClick={() => setEdit(p)} aria-label="Editar foto"><Pencil size={15} /></button>
              <button className="icon-btn danger" onClick={() => setDel(p)} aria-label="Excluir foto"><Trash2 size={15} /></button>
            </div>
            <figcaption className="cap">
              {p.caption && <b>{p.caption}</b>}
              <span className="muted">{fmtDate(p.takenOn)}{p.workoutTitle ? ` · ${p.workoutTitle}` : ''}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {view && (
        <div className="lightbox" onClick={() => setView(null)}>
          <button className="icon-btn close" aria-label="Fechar"><X size={20} /></button>
          <div className="stack" style={{ alignItems: 'center' }}>
            <img src={view.url} alt={view.caption ?? ''} />
            <div className="text-2">{view.caption} · {fmtDate(view.takenOn)}</div>
          </div>
        </div>
      )}
      {edit && <EditPhotoModal photo={edit} onClose={() => setEdit(null)}
        onSaved={(u) => onChange(photos.map((p) => (p.id === u.id ? { ...p, ...u } : p)))} />}
      {del && <ConfirmDialog title="Excluir foto" message="A foto será apagada permanentemente." onClose={() => setDel(null)}
        onConfirm={async () => {
          await photosApi.remove(del.id);
          onChange(photos.filter((p) => p.id !== del.id));
          toast.success('Foto excluída.');
        }} />}
    </>
  );
}
