'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { signGlyph, signOf, SIGNS } from '@/lib/dates';
import { THEMES, HABIT_IDEAS } from '@/lib/constants';
import { Icon, Img, UploadButton } from './ui';

/** Passo a passo de boas-vindas: aparece na primeira vez e pode ser refeito pelo Perfil. */
export default function Onboarding({ profile, updateProfile, onDone }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    name: profile.name || '', nickname: profile.nickname || '', username: profile.username || '',
    birthday: profile.birthday || '', sign: profile.sign || '', bio: profile.bio || '', theme: profile.theme || 'rosa',
  });
  const [habits, setHabits] = useState(null);
  const [picked, setPicked] = useState({});
  const [custom, setCustom] = useState('');
  const [extra, setExtra] = useState([]);
  const set = (p) => setF((o) => ({ ...o, ...p }));

  useEffect(() => { document.documentElement.dataset.theme = f.theme; }, [f.theme]);
  useEffect(() => {
    supabase.from('habits').select('*').eq('archived', false).order('position').then(({ data }) => {
      setHabits(data || []);
      const p = {}; (data || []).forEach((h) => { p[h.name] = true; }); setPicked(p);
    });
  }, []);

  const sign = f.sign || signOf(f.birthday);
  const ideas = [...(habits || []).map((h) => ({ name: h.name, kind: h.kind, target: +h.target, unit: h.unit })),
    ...HABIT_IDEAS.concat(extra).filter((i) => !(habits || []).some((h) => h.name === i.name))];

  const saveStep = async () => {
    if (step === 0) await updateProfile({ name: f.name.trim() || profile.name, nickname: f.nickname.trim() || null, username: f.username.replace(/[^a-zA-Z0-9_.]/g, '').toLowerCase() || null });
    if (step === 1) await updateProfile({ birthday: f.birthday || null, sign: sign || null, bio: f.bio.trim() || null });
    if (step === 2) await updateProfile({ theme: f.theme });
    if (step === 3) {
      const keep = habits || [];
      for (const h of keep) if (!picked[h.name]) await supabase.from('habits').update({ archived: true }).eq('id', h.id);
      let pos = keep.length;
      for (const i of ideas) if (picked[i.name] && !keep.some((h) => h.name === i.name)) {
        await supabase.from('habits').insert({ name: i.name, kind: i.kind, target: i.target || 1, unit: i.unit || null, position: pos++ });
      }
      await updateProfile({ onboarded: true });
      onDone();
      return;
    }
    setStep(step + 1);
  };

  const steps = ['Você', 'Signo', 'Estilo', 'Hábitos'];
  return (
    <div className="onb">
      <div className="onb-card">
        <div className="onb-dots" aria-label={`Passo ${step + 1} de 4`}>{steps.map((s, i) => <span key={s} className={i <= step ? 'on' : ''}>{s}</span>)}</div>

        {step === 0 && (
          <section>
            <h1>Oi! Vamos deixar o app com a sua cara</h1>
            <div className="row" style={{ marginTop: 18 }}>
              <div className="avatar" style={{ width: 92, height: 92, border: 0 }}><Img path={profile.avatar_path} fallback={<Icon name="user" size={40} />} /></div>
              <UploadButton folder="perfil" className="btn ghost sm" onDone={(p) => updateProfile({ avatar_path: p })}><Icon name="camera" size={16} /> Escolher foto</UploadButton>
            </div>
            <label className="lbl" htmlFor="on">Seu nome</label>
            <input id="on" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Como está no seu documento, ou como preferir" />
            <label className="lbl" htmlFor="onn">Como quer ser chamada no app</label>
            <input id="onn" value={f.nickname} onChange={(e) => set({ nickname: e.target.value })} placeholder="Apelido (ex.: Ari)" />
            <label className="lbl" htmlFor="onu">Nome de usuário</label>
            <input id="onu" value={f.username} onChange={(e) => set({ username: e.target.value })} placeholder="sem @" />
          </section>
        )}

        {step === 1 && (
          <section>
            <h1>Seu aniversário e seu signo</h1>
            <label className="lbl" htmlFor="ob">Data de aniversário</label>
            <input id="ob" type="date" value={f.birthday} onChange={(e) => set({ birthday: e.target.value, sign: '' })} />
            <p className="muted small" style={{ marginTop: 8 }}>{sign ? <>Seu signo é <b>{signGlyph(sign)} {sign}</b>. Se preferir, escolha outro abaixo.</> : 'O signo aparece sozinho pela data, ou escolha abaixo.'}</p>
            <div className="sign-grid">
              {SIGNS.map(([n, g]) => <button key={n} type="button" className={sign === n ? 'on' : ''} aria-pressed={sign === n} onClick={() => set({ sign: n })}><span>{g}</span>{n}</button>)}
            </div>
            <label className="lbl" htmlFor="obio">Uma frase sobre você</label>
            <textarea id="obio" rows={2} value={f.bio} onChange={(e) => set({ bio: e.target.value })} placeholder="Ex.: leitora de romances, apaixonada por café e K-dramas" />
          </section>
        )}

        {step === 2 && (
          <section>
            <h1>Escolha a cor do seu app</h1>
            <div className="theme-grid">
              {THEMES.map(([id, label, c1, c2]) => (
                <button key={id} type="button" className={f.theme === id ? 'on' : ''} aria-pressed={f.theme === id} onClick={() => set({ theme: id })}>
                  <i style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }} />{label}
                </button>
              ))}
            </div>
            <label className="lbl">Capa do perfil (opcional)</label>
            <div className="profile-cover" style={{ height: 120 }}>
              <Img path={profile.cover_path} alt="" />
              <div className="edit"><UploadButton folder="perfil" className="btn ghost sm" onDone={(p) => updateProfile({ cover_path: p })}><Icon name="camera" size={16} /> Capa</UploadButton></div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section>
            <h1>Quais hábitos você quer acompanhar?</h1>
            <p className="muted small" style={{ marginTop: 6 }}>Toque para marcar ou desmarcar. Dá para mudar quando quiser na aba Hábitos.</p>
            <div className="habit-pick">
              {ideas.map((i) => (
                <button key={i.name} type="button" className={picked[i.name] ? 'on' : ''} aria-pressed={!!picked[i.name]} onClick={() => setPicked({ ...picked, [i.name]: !picked[i.name] })}>
                  {picked[i.name] ? <Icon name="check" size={16} /> : <Icon name="plus" size={16} />}{i.name}{i.kind === 'count' ? <span className="muted small"> · {i.target} {i.unit}</span> : null}
                </button>
              ))}
            </div>
            <form className="row nowrap" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); const n = custom.trim(); if (!n) return; if (!ideas.some((i) => i.name === n)) setExtra([...extra, { name: n, kind: 'check' }]); setPicked({ ...picked, [n]: true }); setCustom(''); }}>
              <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Outro hábito (ex.: Orar)" aria-label="Outro hábito" />
              <button className="btn ghost">Adicionar</button>
            </form>
          </section>
        )}

        <div className="row between" style={{ marginTop: 22 }}>
          {step > 0 ? <button className="btn ghost" onClick={() => setStep(step - 1)}>Voltar</button> : <span />}
          <button className="btn" disabled={step === 3 && !habits} onClick={saveStep}>{step === 3 ? 'Começar' : 'Continuar'}</button>
        </div>
      </div>
    </div>
  );
}
