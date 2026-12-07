import { Cake, KeyRound, Lock, Mail, Ruler, Save, ShieldCheck, Trash2, TriangleAlert, User, Weight } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { usersApi } from '../api/services.js';
import { Button, Field, Modal, PageHead, PasswordField, Select } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { fmtDate } from '../utils/date.js';
import { initials, nf } from '../utils/format.js';

const LEVELS = [
  { value: 'sedentario', label: 'Sedentário' }, { value: 'leve', label: 'Leve (1–3x/sem)' },
  { value: 'moderado', label: 'Moderado (3–5x/sem)' }, { value: 'intenso', label: 'Intenso (6–7x/sem)' }, { value: 'atleta', label: 'Atleta' },
];
const GOALS = [{ value: 'perder', label: 'Perder gordura' }, { value: 'manter', label: 'Manter' }, { value: 'ganhar', label: 'Ganhar massa' }];
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;

function PasswordCard() {
  const toast = useToast();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const mismatch = f.confirmPassword && f.confirmPassword !== f.newPassword;
  const weak = f.newPassword && !STRONG.test(f.newPassword);

  const submit = async (e) => {
    e.preventDefault();
    if (weak || mismatch || !f.currentPassword) return;
    setBusy(true);
    try {
      await usersApi.changePassword(f);
      toast.success('Senha alterada. Entre novamente com a nova senha.');
      setUser(null);
      navigate('/login');
    } catch (ex) { toast.error(ex.message); } finally { setBusy(false); }
  };

  return (
    <form className="card stack" onSubmit={submit} noValidate>
      <div className="card-title" style={{ margin: 0 }}><h3><KeyRound size={18} /> Alterar senha</h3></div>
      <PasswordField label="Senha atual" icon={Lock} autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} />
      <PasswordField label="Nova senha" icon={Lock} autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} maxLength={72}
        error={weak ? 'Use 8+ caracteres com maiúscula, minúscula, número e símbolo.' : undefined} />
      <PasswordField label="Confirme a nova senha" icon={Lock} autoComplete="new-password" value={f.confirmPassword} onChange={set('confirmPassword')}
        maxLength={72} error={mismatch ? 'As senhas não coincidem.' : undefined} />
      <p className="tiny muted row"><ShieldCheck size={14} /> Por segurança, todas as sessões abertas serão encerradas.</p>
      <Button loading={busy} type="submit">Atualizar senha</Button>
    </form>
  );
}

function DeleteAccount() {
  const toast = useToast();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await usersApi.remove(password);
      toast.info('Conta excluída. Até a próxima!');
      setUser(null);
      navigate('/cadastro');
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="card stack" style={{ borderColor: 'rgba(229,18,27,.3)' }}>
      <div className="card-title" style={{ margin: 0 }}><h3 style={{ color: '#ff6b70' }}><TriangleAlert size={18} /> Zona de perigo</h3></div>
      <p className="small muted">Excluir a conta apaga permanentemente treinos, refeições, fotos e cronograma.</p>
      <Button variant="danger" onClick={() => setOpen(true)}><Trash2 size={16} /> Excluir minha conta</Button>
      {open && (
        <Modal title="Excluir conta definitivamente" onClose={() => setOpen(false)}
          footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button variant="danger" loading={busy} disabled={!password} onClick={go}>Excluir tudo</Button></>}>
          <div className="alert alert-error small"><TriangleAlert size={16} /> Esta ação não pode ser desfeita.</div>
          <PasswordField label="Confirme sua senha" icon={Lock} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Modal>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [f, setF] = useState({
    name: user.name, birthDate: user.birthDate, sex: user.sex ?? '', weightKg: user.weightKg ?? '', heightCm: user.heightCm ?? '',
    activityLevel: user.activityLevel, goal: user.goal,
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const e = user.energy;

  const save = async (ev) => {
    ev.preventDefault();
    setBusy(true);
    try {
      setUser((await usersApi.update(f)).user);
      toast.success('Perfil atualizado!');
    } catch (ex) { toast.error(ex.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Meu perfil" subtitle="Seus dados deixam os cálculos de calorias e metas muito mais precisos." />
      {params.get('novo') && !e && (
        <div className="alert alert-warn" style={{ marginBottom: 20 }}>
          <TriangleAlert size={17} /> <span>Conta criada! Agora informe <b>sexo, peso e altura</b> para ativar metas e calorias personalizadas.</span>
        </div>
      )}
      <div className="grid grid-3" style={{ alignItems: 'start' }}>
        <form className="card stack span-2" onSubmit={save} noValidate>
          <div className="row" style={{ gap: 16 }}>
            <div className="avatar" style={{ width: 64, height: 64, fontSize: 22, borderRadius: 18 }}>{initials(user.name)}</div>
            <div><h3 style={{ fontSize: 20 }}>{user.name}</h3>
              <p className="small muted row"><Mail size={14} /> {user.email} · {user.age} anos · membro desde {fmtDate(user.createdAt.slice(0, 10))}</p></div>
          </div>
          <div className="form-grid">
            <Field label="Nome" icon={User} value={f.name} onChange={set('name')} maxLength={80} />
            <Field label="Data de nascimento" icon={Cake} type="date" value={f.birthDate} onChange={set('birthDate')} />
            <Select label="Sexo (para cálculo metabólico)" value={f.sex} onChange={set('sex')}
              options={[{ value: '', label: 'Não informado' }, { value: 'M', label: 'Masculino' }, { value: 'F', label: 'Feminino' }]} />
            <Field label="Peso (kg)" icon={Weight} type="number" step="0.1" min={20} max={400} value={f.weightKg} onChange={set('weightKg')} />
            <Field label="Altura (cm)" icon={Ruler} type="number" min={80} max={260} value={f.heightCm} onChange={set('heightCm')} />
            <Select label="Nível de atividade" value={f.activityLevel} onChange={set('activityLevel')} options={LEVELS} />
            <Select className="full" label="Objetivo" value={f.goal} onChange={set('goal')} options={GOALS} />
          </div>
          <Button variant="primary" loading={busy} type="submit" style={{ alignSelf: 'flex-start' }}><Save size={17} /> Salvar perfil</Button>
        </form>
        <div className="card stack">
          <div className="card-title" style={{ margin: 0 }}><h3>Seus números</h3></div>
          {e ? (
            <div className="grid grid-2" style={{ gap: 10 }}>
              <div className="calc-out"><span className="tiny muted">IMC</span><b style={{ fontSize: 22 }}>{nf(e.bmi, 1)}</b><span className="tiny muted">{e.bmiClass}</span></div>
              <div className="calc-out"><span className="tiny muted">Metabolismo basal</span><b style={{ fontSize: 22 }}>{nf(e.bmr)}</b><span className="tiny muted">kcal/dia</span></div>
              <div className="calc-out"><span className="tiny muted">Gasto diário</span><b style={{ fontSize: 22 }}>{nf(e.tdee)}</b><span className="tiny muted">kcal/dia</span></div>
              <div className="calc-out"><span className="tiny muted">Meta calórica</span><b style={{ fontSize: 22 }} className="gradient-text">{nf(e.target)}</b><span className="tiny muted">kcal/dia</span></div>
              <div className="calc-out" style={{ gridColumn: '1/-1' }}><span className="tiny muted">Macros sugeridos</span>
                <b>P {e.macros.protein_g} g · C {e.macros.carbs_g} g · G {e.macros.fat_g} g</b><span className="tiny muted">Água: {nf(e.waterMl / 1000, 1)} L/dia</span></div>
            </div>
          ) : <p className="small muted">Preencha sexo, peso e altura para ver IMC, metabolismo e metas.</p>}
        </div>
        <div className="span-2"><PasswordCard /></div>
        <DeleteAccount />
      </div>
    </>
  );
}
