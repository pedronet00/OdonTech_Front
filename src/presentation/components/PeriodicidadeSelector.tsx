import { CreditCard } from 'lucide-react';
import { Periodicidade, PERIODICIDADE_LABEL, type PrecoPeriodicidade } from '../../domain/models/types';
import { descricaoCiclo, formatBRL } from '../../utils/formatters';
import './PeriodicidadeSelector.css';

interface PeriodicidadeSelectorProps {
  /** Preços do plano, como vêm de GET /Planos. */
  precos: PrecoPeriodicidade[];
  value: Periodicidade;
  onChange: (periodicidade: Periodicidade) => void;
  disabled?: boolean;
  /** Texto curto exibido no rodapé do card de preço (ex.: aviso de que o cadastro não pede cartão). */
  aviso?: string;
}

/**
 * Abas Mensal / Semestral / Anual com o preço da opção escolhida.
 * Todos os valores vêm da API; o Anual é destacado como o mais vantajoso.
 */
export function PeriodicidadeSelector({ precos, value, onChange, disabled = false, aviso }: PeriodicidadeSelectorProps) {
  const opcoes = [...precos].sort((a, b) => a.meses - b.meses);
  const selecionado = opcoes.find(p => p.meses === value) ?? opcoes[0];

  if (!selecionado) return null;

  const economia = Math.round(selecionado.economiaPercentual);

  return (
    <div className="periodicidade-selector">
      <div className="periodicidade-tabs" role="radiogroup" aria-label="Periodicidade de cobrança">
        {opcoes.map(opcao => {
          const ativo = opcao.meses === selecionado.meses;
          return (
            <button
              key={opcao.meses}
              type="button"
              role="radio"
              aria-checked={ativo}
              className={`periodicidade-tab ${ativo ? 'active' : ''}`}
              onClick={() => onChange(opcao.meses)}
              disabled={disabled}
            >
              {PERIODICIDADE_LABEL[opcao.meses] ?? opcao.periodicidade}
              {opcao.meses === Periodicidade.Anual && (
                <span className="periodicidade-tab-destaque">Mais vantajoso</span>
              )}
            </button>
          );
        })}
      </div>

      <div className={`periodicidade-preco-card ${selecionado.meses === Periodicidade.Anual ? 'destaque' : ''}`}>
        <div className="periodicidade-preco-linha">
          <span className="periodicidade-preco">
            {formatBRL(selecionado.precoPorMes)}
            <span>/mês</span>
          </span>
          {economia > 0 && (
            <span className="periodicidade-economia">economize {economia}%</span>
          )}
        </div>
        {selecionado.meses !== Periodicidade.Mensal && (
          <span className="periodicidade-cobranca">
            cobrado {formatBRL(selecionado.valorCobranca)} {descricaoCiclo(selecionado.meses)}
          </span>
        )}
        {aviso && (
          <span className="periodicidade-aviso">
            <CreditCard size={14} aria-hidden="true" /> {aviso}
          </span>
        )}
      </div>
    </div>
  );
}
