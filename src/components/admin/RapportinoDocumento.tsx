'use client';

import React, { useEffect, useState } from 'react';

export interface DatiDocumento {
  ticket: string;
  data: Date;
  cliente: { nome: string; telefono: string; email: string | null; indirizzo: string };
  intervento: { tipo: string; descrizione: string };
  ore: number;
  tariffa: number;
  materiali: string;
  costoRicambi: number;
  totale: number;
  pagato: boolean;
  modalita: string | null;
  note: string;
  firmaNome: string;
  firmaImmagine: string | null;
}

interface Attivita {
  nome: string;
  logo: string;
  indirizzo: string;
  telefono: string;
  email: string;
}

const euro = (n: number) => `€ ${n.toFixed(2).replace('.', ',')}`;
const MODALITA: Record<string, string> = { CONTANTI: 'Contanti', POS: 'Carta / POS', BONIFICO: 'Bonifico bancario' };

/**
 * Foglio del rapportino pensato per la carta (A4, una sola pagina).
 * Sullo schermo è nascosto: compare solo quando si preme «Stampa / PDF».
 */
export function RapportinoDocumento({ dati }: { dati: DatiDocumento }) {
  const [att, setAtt] = useState<Attivita>({ nome: '', logo: '', indirizzo: '', telefono: '', email: '' });

  useEffect(() => {
    let vivo = true;
    fetch('/api/impostazioni')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!vivo || !j) return;
        setAtt({
          nome: j.nomeAttivita || '',
          logo: j.logoUrl || '',
          indirizzo: j.indirizzo || '',
          telefono: j.telefonoUrgenze || '',
          email: j.emailUfficio || '',
        });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  const manodopera = Number((dati.ore * dati.tariffa).toFixed(2));
  const ricambi = Math.max(0, Number((dati.totale - manodopera).toFixed(2)));
  const contatti = [att.indirizzo, att.telefono && `Tel. ${att.telefono}`, att.email].filter(Boolean).join('  •  ');

  return (
    <div className="rapportino-documento">
      <header className="rd-testa">
        <div className="rd-marca">
          {att.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={att.logo} alt="" className="rd-logo" />
          )}
          <div>
            <div className="rd-nome">{att.nome || 'Rapportino'}</div>
            {contatti && <div className="rd-contatti">{contatti}</div>}
          </div>
        </div>
        <div className="rd-titolo">
          <div className="rd-titolo-grande">Rapportino di intervento</div>
          <div className="rd-titolo-piccolo">
            N. {dati.ticket} · {dati.data.toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' })}
          </div>
        </div>
      </header>

      <section className="rd-coppia">
        <div className="rd-box">
          <h4>Cliente</h4>
          <p className="rd-forte">{dati.cliente.nome}</p>
          {dati.cliente.indirizzo && <p>{dati.cliente.indirizzo}</p>}
          <p>{[dati.cliente.telefono, dati.cliente.email].filter(Boolean).join('  •  ')}</p>
        </div>
        <div className="rd-box">
          <h4>Intervento</h4>
          <p className="rd-forte">{dati.intervento.tipo}</p>
          {dati.intervento.descrizione && <p>{dati.intervento.descrizione}</p>}
        </div>
      </section>

      <table className="rd-tabella">
        <thead>
          <tr>
            <th>Voce</th>
            <th className="rd-num">Quantità</th>
            <th className="rd-num">Prezzo</th>
            <th className="rd-num">Importo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Manodopera</td>
            <td className="rd-num">{dati.ore.toString().replace('.', ',')} ore</td>
            <td className="rd-num">{euro(dati.tariffa)} / ora</td>
            <td className="rd-num">{euro(manodopera)}</td>
          </tr>
          {(dati.materiali || ricambi > 0) && (
            <tr>
              <td>Materiali e ricambi{dati.materiali ? `: ${dati.materiali}` : ''}</td>
              <td className="rd-num">—</td>
              <td className="rd-num">—</td>
              <td className="rd-num">{euro(ricambi)}</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Totale</td>
            <td className="rd-num">{euro(dati.totale)}</td>
          </tr>
        </tfoot>
      </table>

      <section className="rd-coppia">
        <div className="rd-box">
          <h4>Pagamento</h4>
          <p className="rd-forte">{dati.pagato ? 'Saldato' : 'Da saldare'}</p>
          {dati.modalita && dati.pagato && <p>{MODALITA[dati.modalita] || dati.modalita}</p>}
        </div>
        <div className="rd-box">
          <h4>Note del tecnico</h4>
          <p>{dati.note || '—'}</p>
        </div>
      </section>

      <section className="rd-firma">
        <div className="rd-firma-testo">
          <h4>Per accettazione</h4>
          <p>Il cliente conferma che il lavoro descritto è stato eseguito e accetta gli importi indicati.</p>
        </div>
        <div className="rd-firma-cassa">
          <h4>Firma del cliente</h4>
          <div className="rd-firma-spazio">
            {dati.firmaImmagine ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={dati.firmaImmagine} alt="Firma del cliente" />
            ) : (
              <span className="rd-firma-vuota">Lavoro confermato dal tecnico</span>
            )}
          </div>
          <div className="rd-firma-nome">{dati.firmaNome || ' '}</div>
        </div>
      </section>

      <footer className="rd-piede">Documento rilasciato al termine dell&apos;intervento.</footer>
    </div>
  );
}
