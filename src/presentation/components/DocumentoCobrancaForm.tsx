import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { atualizarDocumento } from '../../infrastructure/api/assinaturaService';
import type { DocumentoCobrancaResponse } from '../../domain/models/types';
import { applyCpfCnpjMask } from '../../utils/masks';
import { errorMessage } from '../../utils/apiErrors';
import './DocumentoCobrancaForm.css';

interface DocumentoCobrancaFormProps {
  /** Documento atual, para edição. */
  initialValue?: string | null;
  submitLabel?: string;
  onSaved: (response: DocumentoCobrancaResponse) => void;
  onCancel?: () => void;
}

/**
 * CPF ou CNPJ usado na cobrança (PUT /api/Assinaturas/documento).
 * Erros da API (documento inválido, CNPJ já usado em outra clínica) aparecem no campo.
 */
export function DocumentoCobrancaForm({ initialValue, submitLabel = 'Salvar documento', onSaved, onCancel }: DocumentoCobrancaFormProps) {
  const uid = useId();
  const [documento, setDocumento] = useState(() => applyCpfCnpjMask(initialValue ?? ''));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    const digitos = documento.replace(/\D/g, '');
    if (digitos.length !== 11 && digitos.length !== 14) {
      setErro('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).');
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      onSaved(await atualizarDocumento(documento));
    } catch (err) {
      setErro(errorMessage(err, 'Não foi possível salvar o documento.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form className="documento-form" onSubmit={handleSubmit} noValidate>
      <label className="input-label" htmlFor={`${uid}-doc`}>CPF ou CNPJ</label>
      <div className="documento-form-row">
        <input
          id={`${uid}-doc`}
          className="input-field"
          inputMode="numeric"
          placeholder="000.000.000-00 ou 00.000.000/0000-00"
          value={documento}
          onChange={e => { setDocumento(applyCpfCnpjMask(e.target.value)); setErro(null); }}
          maxLength={18}
          aria-invalid={!!erro || undefined}
          aria-describedby={erro ? `${uid}-erro` : undefined}
          disabled={salvando}
        />
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={salvando}>
            Voltar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={salvando}>
          {salvando ? <><Loader2 size={16} className="documento-form-spin" /> Salvando...</> : submitLabel}
        </button>
      </div>
      {erro && <p className="documento-form-erro" id={`${uid}-erro`} role="alert">{erro}</p>}
    </form>
  );
}
