import { useId } from 'react';
import type { ClinicaDadosValues } from '../../utils/clinicaDados';
import { applyCepMask, applyPhoneMask } from '../../utils/masks';

interface ClinicaDadosFieldsProps {
  values: ClinicaDadosValues;
  onChange: (values: ClinicaDadosValues) => void;
  disabled?: boolean;
}

/** Campos de nome, telefone e endereço da clínica. Não tem <form>: quem usa decide o envio. */
export function ClinicaDadosFields({ values, onChange, disabled }: ClinicaDadosFieldsProps) {
  const uid = useId();
  const set = (patch: Partial<ClinicaDadosValues>) => onChange({ ...values, ...patch });

  return (
    <div className="clinica-dados-fields" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="grid-cols-2">
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-nome`}>Nome da clínica *</label>
          <input id={`${uid}-nome`} className="input-field" maxLength={150} value={values.nome}
            onChange={e => set({ nome: e.target.value })} disabled={disabled} />
        </div>
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-tel`}>Telefone *</label>
          <input id={`${uid}-tel`} className="input-field" inputMode="tel" placeholder="(11) 98765-4321" maxLength={15}
            value={values.telefone} onChange={e => set({ telefone: applyPhoneMask(e.target.value) })} disabled={disabled} />
        </div>
      </div>

      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '4px 0 -4px' }}>
        Endereço da clínica
      </p>

      <div className="grid-cols-2">
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-cep`}>CEP</label>
          <input id={`${uid}-cep`} className="input-field" inputMode="numeric" placeholder="00000-000" maxLength={9}
            value={values.cep} onChange={e => set({ cep: applyCepMask(e.target.value) })} disabled={disabled} />
        </div>
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-log`}>Logradouro</label>
          <input id={`${uid}-log`} className="input-field" placeholder="Rua, Av., Travessa..." maxLength={200}
            value={values.logradouro} onChange={e => set({ logradouro: e.target.value })} disabled={disabled} />
        </div>
      </div>
      <div className="grid-cols-2">
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-num`}>Número</label>
          <input id={`${uid}-num`} className="input-field" inputMode="numeric" placeholder="Ex: 100"
            value={values.numero} onChange={e => set({ numero: e.target.value.replace(/\D/g, '').slice(0, 6) })} disabled={disabled} />
        </div>
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-comp`}>Complemento</label>
          <input id={`${uid}-comp`} className="input-field" placeholder="Sala, Andar..." maxLength={100}
            value={values.complemento} onChange={e => set({ complemento: e.target.value })} disabled={disabled} />
        </div>
      </div>
      <div className="grid-cols-3">
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-bai`}>Bairro</label>
          <input id={`${uid}-bai`} className="input-field" placeholder="Ex: Centro" maxLength={100}
            value={values.bairro} onChange={e => set({ bairro: e.target.value })} disabled={disabled} />
        </div>
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-cid`}>Cidade</label>
          <input id={`${uid}-cid`} className="input-field" placeholder="Ex: São Paulo" maxLength={100}
            value={values.cidade} onChange={e => set({ cidade: e.target.value })} disabled={disabled} />
        </div>
        <div className="form-group">
          <label className="input-label" htmlFor={`${uid}-uf`}>Estado (UF)</label>
          <input id={`${uid}-uf`} className="input-field" placeholder="SP" maxLength={2}
            value={values.estado} onChange={e => set({ estado: e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase() })} disabled={disabled} />
        </div>
      </div>
    </div>
  );
}
