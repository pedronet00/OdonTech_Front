import { useEffect, useState } from 'react';
import { Building2, Loader2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../application/contexts/AuthContext';
import { atualizarClinica, obterClinica } from '../../infrastructure/api/clinicaService';
import { ClinicaDadosFields } from './ClinicaDadosFields';
import { CLINICA_DADOS_VAZIO, clinicaParaValues, montarClinicaDados, type ClinicaDadosValues } from '../../utils/clinicaDados';
import { errorMessage } from '../../utils/apiErrors';

/**
 * "Dados da clínica" em Configurações: nome, telefone e endereço (PUT /clinica).
 * O CPF/CNPJ não é editado aqui: fica no card de Assinatura.
 */
export function ClinicaDadosSection() {
  const { user } = useAuth();
  const [values, setValues] = useState<ClinicaDadosValues>(CLINICA_DADOS_VAZIO);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.clinica_id) return;
    let ativo = true;
    obterClinica(user.clinica_id)
      .then(c => { if (ativo) setValues(clinicaParaValues(c)); })
      .catch(err => { console.error('Erro ao carregar dados da clínica:', err); if (ativo) setFalhou(true); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [user?.clinica_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    const r = montarClinicaDados(values);
    if (!r.ok) { setErro(r.erro); return; }

    setSalvando(true);
    setErro(null);
    try {
      setValues(clinicaParaValues(await atualizarClinica(r.data)));
      toast.success('Dados da clínica atualizados.');
    } catch (err) {
      setErro(errorMessage(err, 'Não foi possível salvar os dados da clínica.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="glass-panel" style={{ padding: '28px 32px', marginBottom: '24px' }}>
      <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px' }}>
        <Building2 size={20} style={{ color: 'var(--primary)' }} /> Dados da clínica
      </h2>

      {carregando ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
          <Loader2 size={18} className="spin-animation" /> Carregando dados da clínica...
        </div>
      ) : falhou ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>Não foi possível carregar os dados da clínica.</p>
      ) : (
        <>
          <ClinicaDadosFields values={values} onChange={v => { setValues(v); setErro(null); }} disabled={salvando} />
          {erro && <p role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', margin: '16px 0 0' }}>{erro}</p>}
          <div className="flex-row justify-end" style={{ marginTop: '24px' }}>
            <button type="submit" className="btn btn-primary" disabled={salvando} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Save size={18} /> {salvando ? 'Salvando...' : 'Salvar dados'}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
