import { Injectable } from '@angular/core';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { Delivery, FeeChangeRequest } from '../models/models';

const FEES = [10, 12, 15];
const sameDestination = (data: Record<string, any>, proposal: FeeChangeRequest): boolean =>
  data['address'] === proposal.address && (data['lat'] ?? null) === proposal.lat && (data['lng'] ?? null) === proposal.lng;

@Injectable({ providedIn: 'root' })
export class FeeChangeService {
  private reference(delivery: Delivery) {
    if (![delivery.shipmentId, delivery.id].every(id => typeof id === 'string' && id.length > 0 && !id.includes('/'))) {
      throw new Error('Identificador de entrega inválido. Atualize a página.');
    }
    return doc(db, 'shipments', delivery.shipmentId, 'deliveries', delivery.id);
  }

  async request(delivery: Delivery, proposedFee: number): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre novamente para solicitar a taxa.');
    if (!FEES.includes(proposedFee)) throw new Error('Selecione uma taxa de R$ 10, R$ 12 ou R$ 15.');
    const ref = this.reference(delivery);
    const requestId = crypto.randomUUID();
    await runTransaction(db, async transaction => {
      const profile = await transaction.get(doc(db, 'users', uid));
      if (profile.data()?.['role'] !== 'DRIVER' || profile.data()?.['active'] === false) {
        throw new Error('Somente um motoboy ativo pode solicitar a taxa.');
      }
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists()) throw new Error('A entrega não existe mais.');
      const current = snapshot.data();
      if (current['driverId'] !== uid) throw new Error('Salve esta entrega na sua rota antes de solicitar a taxa.');
      if (!['WAITING', 'OUT_FOR_DELIVERY'].includes(current['status'])) throw new Error('Só é possível solicitar a taxa de uma entrega em aberto.');
      if (current['feeChangeRequest']?.status === 'PENDING') throw new Error('Já existe uma solicitação pendente para esta entrega.');
      if (!Number.isFinite(current['deliveryFee']) || current['deliveryFee'] < 0) throw new Error('A taxa atual está inválida. Peça à loja para corrigir.');
      if (current['deliveryFee'] === proposedFee) throw new Error('Este já é o valor vigente da entrega.');
      if (auth.currentUser?.uid !== uid) throw new Error('Sua sessão mudou. Entre novamente.');
      transaction.update(ref, { feeChangeRequest: {
        id: requestId, status: 'PENDING', currentFee: current['deliveryFee'], proposedFee,
        requestedBy: uid, requestedAt: serverTimestamp(),
        address: current['address'], lat: current['lat'] ?? null, lng: current['lng'] ?? null
      } });
    });
  }

  async review(delivery: Delivery, requestId: string, approve: boolean): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Entre novamente para avaliar a solicitação.');
    if (!requestId || typeof approve !== 'boolean') throw new Error('Solicitação inválida. Atualize a página.');
    const ref = this.reference(delivery);
    await runTransaction(db, async transaction => {
      const profile = await transaction.get(doc(db, 'users', uid));
      if (profile.data()?.['role'] !== 'STORE' || profile.data()?.['active'] === false) {
        throw new Error('Somente a loja pode aprovar ou recusar a taxa.');
      }
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists()) throw new Error('A entrega não existe mais.');
      const current = snapshot.data();
      const proposal = current['feeChangeRequest'] as FeeChangeRequest | undefined;
      if (!proposal || proposal.status !== 'PENDING' || proposal.id !== requestId) {
        throw new Error('Esta solicitação já foi avaliada ou substituída. Atualize a página.');
      }
      if (approve && (!FEES.includes(proposal.proposedFee) || current['deliveryFee'] !== proposal.currentFee || !sameDestination(current, proposal))) {
        throw new Error('A taxa ou o endereço mudou após a solicitação. Recuse esta pendência e peça uma nova solicitação.');
      }
      if (auth.currentUser?.uid !== uid) throw new Error('Sua sessão mudou. Entre novamente.');
      transaction.update(ref, {
        ...(approve ? { deliveryFee: proposal.proposedFee } : {}),
        feeChangeRequest: { ...proposal, status: approve ? 'APPROVED' : 'REJECTED', decidedBy: uid, decidedAt: serverTimestamp() }
      });
    });
  }
}
