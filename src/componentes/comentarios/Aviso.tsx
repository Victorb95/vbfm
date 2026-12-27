import type { ReactNode } from 'react';

const classes = { erro: 'danger', atencao: 'warning', certo: 'success' };
export type TipoDeAviso = keyof typeof classes;

/** A mesma peça de Aviso.astro. */
export function Aviso({ tipo, children }: { tipo: TipoDeAviso; children: ReactNode }) {
  return (
    <div className={`vm-alert ${classes[tipo]}`}>
      <svg className="vm-icon" viewBox="0 0 24 24" aria-hidden="true">
        {tipo === 'certo' ? (
          <path d="M5 13l4 4L19 7" />
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5M12 16.5v.01" />
          </>
        )}
      </svg>
      <div>{children}</div>
    </div>
  );
}
