'use server';

import { senzaTag } from "@/lib/testo-pubblico";
import { isAdminAuthenticated } from "@/lib/auth";
import { puoOperare } from "@/lib/accesso";
import { registraCliente } from '@/lib/clienti-telefono';
import { gestisciPuntiIntervento } from '@/lib/fidelity';

import { revalidatePath } from 'next/cache';
import { prisma, ensureDatabaseSchema } from '@/lib/prisma';
import { sendNotificationMail } from '@/lib/taaaac-mailer';
import { emailAttiva } from '@/lib/email-prefs';
import { leggiFirma } from '@/lib/firma';
import { triggerGoogleReviewBooster } from '@/lib/omnichannel-client';
import {
  serviceRequestSchema,
  workReportSchema,
  updateStatusSchema,
  type ServiceRequestInput,
  type WorkReportInput,
  type UpdateStatusInput,
} from '@/lib/validations';

export interface ActionResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

/**
 * Invia una nuova richiesta di intervento da parte del cliente (Area Pubblica)
 */
export async function createServiceRequest(
  rawData: ServiceRequestInput
): Promise<ActionResponse<{ id: string }>> {
  try {
    const validated = serviceRequestSchema.safeParse(senzaTag(rawData));
    if (!validated.success) {
      return {
        success: false,
        message: 'Dati di richiesta non validi. Correggi i campi indicati.',
        errors: validated.error.flatten().fieldErrors,
      };
    }

    await ensureDatabaseSchema();

    const data = validated.data;

    // Pausa delle richieste decisa dal titolare (le emergenze passano sempre)
    if (data.urgency !== 'EMERGENZA') {
      const { bloccoAttivoAdesso } = await import('@/lib/blocchi-orario');
      const blocco = await bloccoAttivoAdesso();
      if (blocco) {
        return {
          success: false,
          message: `In questo momento non accettiamo nuove richieste${blocco.oraFine ? ` (fino alle ${blocco.oraFine})` : ''}. Riprova più tardi o chiamaci per le emergenze.`,
        };
      }
    }

    const newRequest = await prisma.serviceRequest.create({
      data: {
        customerName: data.customerName,
        phone: data.phone,
        email: data.email || null,
        address: data.address,
        serviceType: data.serviceType,
        description: data.description,
        urgency: data.urgency,
        preferredTime: data.preferredTime || null,
        status: 'IN_ATTESA',
      },
    });

    // Un numero, un cliente: la scheda si crea o si aggiorna dal telefono. I punti arrivano a lavoro completato.
    await registraCliente({
      nome: data.customerName,
      telefono: data.phone,
      email: data.email || null,
      indirizzo: data.address,
    }).catch((err) => console.warn('[Taskly CRM] Errore aggiornamento scheda cliente:', err));

    if (data.email && (await emailAttiva('richiestaRicevuta'))) {
      sendNotificationMail({
        to: data.email,
        subject: `Richiesta di Intervento Ricevuta — Taskly Manutenzioni`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #bfdbfe; border-radius: 16px; background: #ffffff;">
            <h2 style="color: #2563eb; margin-top: 0;">🔧 Richiesta di Intervento Ricevuta!</h2>
            <p style="color: #334155; font-size: 15px;">Gentile <strong>${data.customerName}</strong>,</p>
            <p style="color: #475569; font-size: 14px;">Abbiamo ricevuto la tua richiesta di assistenza per <strong>${data.serviceType}</strong> e il nostro team tecnico la sta prendendo in carico.</p>
            <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 14px 18px; border-radius: 8px; margin: 20px 0; font-size: 14px;">
              <p style="margin: 4px 0; color: #1e3a8a;"><strong>Indirizzo:</strong> ${data.address}</p>
              <p style="margin: 4px 0; color: #1e3a8a;"><strong>Urgenza:</strong> ${data.urgency}</p>
              <p style="margin: 4px 0; color: #1e3a8a;"><strong>Descrizione guasto:</strong> ${data.description}</p>
              ${data.preferredTime ? `<p style="margin: 4px 0; color: #1e3a8a;"><strong>Orario preferito:</strong> ${data.preferredTime}</p>` : ""}
            </div>
            <p style="color: #64748b; font-size: 13px;">Un nostro tecnico ti contatterà al numero telefonico fornito per confermare l'orario di arrivo.</p>
          </div>
        `,
        senderName: "Taskly Manutenzioni",
      }).catch((mailErr) => console.error("Errore invio email Taskly:", mailErr));
    }

    // Avviso allo staff su Telegram (1.3.3): le urgenze si riconoscono subito
    const { notifyStaffEvento } = await import('@/lib/telegram-staff');
    const urgente = data.urgency !== 'ORDINARIO';
    notifyStaffEvento({
      tipo: 'richieste',
      icona: urgente ? '🚨' : '🔧',
      titolo: urgente ? `NUOVA RICHIESTA — ${String(data.urgency).toUpperCase()}` : 'NUOVA RICHIESTA DI INTERVENTO',
      righe: [
        { icona: '👤', etichetta: 'Cliente', valore: data.customerName },
        { icona: '📞', etichetta: 'Telefono', valore: data.phone },
        { icona: '📍', etichetta: 'Indirizzo', valore: data.address },
        { icona: '🛠️', etichetta: 'Tipo', valore: data.serviceType },
        { icona: '📝', etichetta: 'Problema', valore: data.description },
        { icona: '⏰', etichetta: 'Orario preferito', valore: data.preferredTime },
      ],
    }).catch(() => null);

    revalidatePath('/');
    revalidatePath('/admin');

    return {
      success: true,
      message: 'Richiesta di intervento inoltrata con successo! Verrai ricontattato a breve.',
      data: { id: newRequest.id },
    };
  } catch (error) {
    console.error('[createServiceRequest] Errore salvataggio:', error);
    return {
      success: false,
      message: 'Si è verificato un errore durante l\'invio della richiesta. Riprova più tardi.',
    };
  }
}

/**
 * Aggiorna lo stato, data appuntamento o note dell'intervento (Area Riservata Tecnico)
 */
export async function updateServiceRequestStatus(
  rawData: UpdateStatusInput
): Promise<ActionResponse> {
  // richiamabile da internet: il controllo va fatto qui dentro
  if (!(await puoOperare())) throw new Error("Accesso non autorizzato");
  try {
    const validated = updateStatusSchema.safeParse(rawData);
    if (!validated.success) {
      return {
        success: false,
        message: 'Dati non validi per l\'aggiornamento.',
        errors: validated.error.flatten().fieldErrors,
      };
    }

    await ensureDatabaseSchema();
    const data = validated.data;

    const precedente = await prisma.serviceRequest.findUnique({ where: { id: data.id }, select: { status: true } });
    const updated = await prisma.serviceRequest.update({
      where: { id: data.id },
      data: {
        status: data.status,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
        estimatedCost: data.estimatedCost !== undefined ? data.estimatedCost : undefined,
        finalCost: data.finalCost !== undefined ? data.finalCost : undefined,
        notes: data.notes !== undefined ? data.notes : undefined,
        tecnicoId: data.tecnicoId !== undefined ? (data.tecnicoId || null) : undefined,
      },
    });

    // Fidelity: punti sul costo dell'intervento quando e' completato (e storno se viene riaperto)
    if (precedente && precedente.status !== data.status) {
      await gestisciPuntiIntervento({
        rif: updated.id,
        telefono: updated.phone,
        importo: updated.finalCost ?? updated.estimatedCost ?? 0,
        eraCompletato: precedente.status === 'COMPLETATO',
        oraCompletato: data.status === 'COMPLETATO',
      });
    }

    // Avviso allo staff su Telegram quando l'intervento viene annullato (1.3.3)
    if (precedente && precedente.status !== 'ANNULLATO' && data.status === 'ANNULLATO') {
      const { notifyStaffEvento } = await import('@/lib/telegram-staff');
      notifyStaffEvento({
        tipo: 'cancellazioni',
        icona: '❌',
        titolo: 'INTERVENTO ANNULLATO',
        righe: [
          { icona: '👤', etichetta: 'Cliente', valore: updated.customerName },
          { icona: '📞', etichetta: 'Telefono', valore: updated.phone },
          { icona: '📍', etichetta: 'Indirizzo', valore: updated.address },
          { icona: '🛠️', etichetta: 'Tipo', valore: updated.serviceType },
        ],
      }).catch(() => null);
    }

    if (data.status === 'COMPLETATO' && updated.email) {
      triggerGoogleReviewBooster({
        clientEmail: updated.email,
        clientName: updated.customerName,
        serviceName: updated.serviceType,
      }).catch((err) => console.error('[Taskly ReviewBooster Trigger Error]:', err));
    }

    revalidatePath('/admin');
    return {
      success: true,
      message: 'Stato intervento aggiornato con successo.',
    };
  } catch (error) {
    console.error('[updateServiceRequestStatus] Errore:', error);
    return {
      success: false,
      message: 'Impossibile aggiornare l\'intervento.',
    };
  }
}

/**
 * Crea e registra il Rapportino Digitale di Lavoro con ore, materiali e totale
 */
export async function createWorkReport(
  rawData: WorkReportInput
): Promise<ActionResponse<{ id: string }>> {
  // richiamabile da internet: il controllo va fatto qui dentro
  if (!(await puoOperare())) throw new Error("Accesso non autorizzato");
  try {
    const validated = workReportSchema.safeParse(rawData);
    if (!validated.success) {
      return {
        success: false,
        message: 'Dati del rapportino non validi.',
        errors: validated.error.flatten().fieldErrors,
      };
    }

    await ensureDatabaseSchema();
    const data = validated.data;

    const report = await prisma.workReport.create({
      data: {
        serviceRequestId: data.serviceRequestId,
        hoursWorked: data.hoursWorked,
        hourlyRate: data.hourlyRate,
        materialsUsed: data.materialsUsed || null,
        customerSignature: data.customerSignature || null,
        totalAmount: data.totalAmount,
        paymentStatus: data.paymentStatus,
        paymentMethod: data.paymentMethod || null,
        technicianNotes: data.technicianNotes || null,
      },
    });

    // Aggiorna lo stato dell'intervento a COMPLETATO e registra il costo finale
    const precedenteReq = await prisma.serviceRequest.findUnique({ where: { id: data.serviceRequestId }, select: { status: true } });
    const updatedReq = await prisma.serviceRequest.update({
      where: { id: data.serviceRequestId },
      data: {
        status: 'COMPLETATO',
        finalCost: data.totalAmount,
      },
    });

    // Fidelity: punti sul totale del rapportino (una sola volta per intervento)
    await gestisciPuntiIntervento({
      rif: updatedReq.id,
      telefono: updatedReq.phone,
      importo: data.totalAmount,
      eraCompletato: precedenteReq?.status === 'COMPLETATO',
      oraCompletato: true,
    });

    // Copia del rapportino al cliente: parte quando il tecnico lo conferma (e, se c'è, con la firma del cliente)
    if (updatedReq.email && data.inviaEmail !== false && (await emailAttiva('rapportinoCliente'))) {
      const firma = leggiFirma(data.customerSignature);
      const euro = (n: number) => `€ ${n.toFixed(2).replace('.', ',')}`;
      const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      sendNotificationMail({
        to: updatedReq.email,
        subject: `Rapportino del lavoro — ${updatedReq.serviceType}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #c7d2fe; border-radius: 16px; background: #ffffff;">
            <h2 style="color: #4338ca; margin-top: 0;">Rapportino del lavoro</h2>
            <p style="color: #334155; font-size: 15px;">Gentile <strong>${esc(updatedReq.customerName)}</strong>,</p>
            <p style="color: #475569; font-size: 14px;">ecco il riepilogo del lavoro svolto per <strong>${esc(updatedReq.serviceType)}</strong> in ${esc(updatedReq.address)}.</p>
            <div style="background: #eef2ff; border-left: 4px solid #4f46e5; padding: 14px 18px; border-radius: 8px; margin: 20px 0; font-size: 14px; color: #312e81;">
              <p style="margin: 4px 0;"><strong>Ore di lavoro:</strong> ${data.hoursWorked}</p>
              ${data.materialsUsed ? `<p style="margin: 4px 0;"><strong>Materiali:</strong> ${esc(data.materialsUsed)}</p>` : ''}
              <p style="margin: 4px 0;"><strong>Totale:</strong> ${euro(data.totalAmount)}</p>
              <p style="margin: 4px 0;"><strong>Pagamento:</strong> ${data.paymentStatus === 'SALDATO' ? 'già saldato' : 'da saldare'}${data.paymentMethod ? ` (${data.paymentMethod === 'CONTANTI' ? 'contanti' : data.paymentMethod === 'POS' ? 'carta' : 'bonifico'})` : ''}</p>
              ${data.technicianNotes ? `<p style="margin: 4px 0;"><strong>Note del tecnico:</strong> ${esc(data.technicianNotes)}</p>` : ''}
              ${firma.immagine || firma.nome ? `<p style="margin: 4px 0;"><strong>Firmato da:</strong> ${esc(firma.nome || updatedReq.customerName)}${firma.immagine ? ' (firma sul tablet)' : ''}</p>` : ''}
            </div>
            <p style="color: #64748b; font-size: 13px;">Conserva questa email come ricevuta del lavoro. Per qualsiasi dubbio rispondi a questo messaggio o chiamaci.</p>
          </div>
        `,
        senderName: 'Taskly Manutenzioni',
      }).catch((mailErr) => console.error('Errore invio email rapportino:', mailErr));
    }

    if (updatedReq.email) {
      triggerGoogleReviewBooster({
        clientEmail: updatedReq.email,
        clientName: updatedReq.customerName,
        serviceName: updatedReq.serviceType,
      }).catch((err) => console.error('[Taskly ReviewBooster WorkReport Trigger Error]:', err));
    }

    revalidatePath('/admin');
    return {
      success: true,
      message: 'Rapportino di lavoro emesso e registrato con successo!',
      data: { id: report.id },
    };
  } catch (error) {
    console.error('[createWorkReport] Errore:', error);
    return {
      success: false,
      message: 'Si è verificato un errore durante l\'emissione del rapportino.',
    };
  }
}

/**
 * Elimina una richiesta di intervento
 */
export async function deleteServiceRequest(id: string): Promise<ActionResponse> {
  // richiamabile da internet: il controllo va fatto qui dentro
  if (!(await isAdminAuthenticated())) throw new Error("Accesso non autorizzato");
  try {
    await ensureDatabaseSchema();
    await prisma.serviceRequest.delete({
      where: { id },
    });

    revalidatePath('/admin');
    return {
      success: true,
      message: 'Richiesta eliminata.',
    };
  } catch (error) {
    console.error('[deleteServiceRequest] Errore:', error);
    return {
      success: false,
      message: 'Errore durante l\'eliminazione.',
    };
  }
}
