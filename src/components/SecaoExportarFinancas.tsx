'use client';

import { useState } from 'react';
import { isoDia } from '@/lib/datas';
import { exportarFinancas, mesDe } from '@/lib/financas';
import { usePlanner } from '@/lib/store';

/** Leva os dados de Finanças para fora do app: arquivo ou texto copiado. */
export default function SecaoExportarFinancas() {
  const { dados } = usePlanner();
  const [aviso, setAviso] = useState('');

  const gerar = () => JSON.stringify(exportarFinancas(dados.financas, mesDe(isoDia(new Date()))), null, 2);

  const baixar = async () => {
    try {
      const nome = `planner-financas-${isoDia(new Date())}.json`;
      const arquivo = new File([gerar()], nome, { type: 'application/json' });
      // No celular, a folha de compartilhar deixa salvar em Arquivos ou mandar por onde quiser
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: nome });
        return setAviso('Arquivo pronto.');
      }
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement('a');
      link.href = url;
      link.download = nome;
      link.click();
      URL.revokeObjectURL(url);
      setAviso('Arquivo baixado.');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // fechou a folha de compartilhar
      setAviso('Não consegui gerar o arquivo. Tente copiar os dados.');
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(gerar());
      setAviso('Dados copiados. Agora é só colar na conversa.');
    } catch {
      setAviso('Não consegui copiar. Tente baixar o arquivo.');
    }
  };

  return (
    <section className="card-branco">
      <h2 style={{ fontSize: 15 }}>Dados financeiros</h2>
      <p className="texto-suave" style={{ margin: 0, fontWeight: 600 }}>
        Leva lançamentos, cartão e saldos para fora do app, para montar planilha ou PDF.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="acao" style={{ background: 'var(--menta)', height: 44 }} onClick={baixar}>
          Baixar arquivo
        </button>
        <button className="acao" style={{ background: 'var(--aqua)', height: 44 }} onClick={copiar}>
          Copiar dados
        </button>
      </div>
      {aviso && (
        <p className="texto-suave" role="status" style={{ margin: 0 }}>
          {aviso}
        </p>
      )}
    </section>
  );
}
