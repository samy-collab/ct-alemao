import { Camera, ImagePlus } from 'lucide-react';
import { useState } from 'react';
import { photosApi, workoutsApi } from '../api/services.js';
import { PhotoGrid, PhotoUploadModal } from '../components/Photos.jsx';
import { EmptyState, PageHead } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';

export default function GalleryPage() {
  const { data, loading, setData } = useAsync(() => photosApi.list().then((r) => r.items), []);
  const workouts = useAsync(() => workoutsApi.list({ limit: 50 }).then((r) => r.items), []);
  const [upload, setUpload] = useState(false);

  return (
    <>
      <PageHead title="Galeria de evolução" subtitle="Suas fotos ficam privadas: só você, logado, consegue vê-las."
        actions={<button className="btn btn-primary" onClick={() => setUpload(true)}><ImagePlus size={18} /> Enviar foto</button>} />
      {loading && !data ? (
        <div className="gallery">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '4/5' }} />)}</div>
      ) : data.length === 0 ? (
        <div className="card"><EmptyState icon={Camera} title="Nenhuma foto ainda" text="Comece a registrar seu shape para comparar a evolução ao longo dos meses."
          action={<button className="btn btn-primary btn-sm" onClick={() => setUpload(true)}><ImagePlus size={16} /> Enviar primeira foto</button>} /></div>
      ) : <PhotoGrid photos={data} onChange={setData} />}
      {upload && <PhotoUploadModal workouts={workouts.data ?? []} onClose={() => setUpload(false)}
        onUploaded={(p) => setData([{ ...p, workoutTitle: workouts.data?.find((w) => w.id === p.workoutId)?.title }, ...(data ?? [])])} />}
    </>
  );
}
