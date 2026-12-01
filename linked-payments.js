const normalized = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');
const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);
const require = (condition, message) => { if (!condition) throw new Error(message); };

function targetIdFor(item) {
  if (validId(item.id)) return item.id;
  const slug = normalized(item.label).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
  return slug || 'obligacion';
}

export function paymentTargets(book, targetType) {
  if (!book || !book.months || !['card', 'bank-loan'].includes(targetType)) return [];
  const months = Object.entries(book.months).sort(([a], [b]) => b.localeCompare(a));
  const byName = new Map();
  const loanPattern = /prestamo|credito|banco|bancario|financiacion|cuota/;
  for (const [, month] of months) {
    const sources = targetType === 'card'
      ? (Array.isArray(month.cards) ? month.cards : [])
      : [ ...(Array.isArray(month.debts) ? month.debts : []), ...(Array.isArray(month.cards) ? month.cards : []) ]
          .filter(item => loanPattern.test(normalized(item.label) + ' ' + (item.fields || []).map(field => normalized(field.label)).join(' ')));
    for (const item of sources) {
      const label = String(item.label || '').trim();
      if (!label || label.length > 100) continue;
      const key = normalized(label);
      if (!byName.has(key)) byName.set(key, { id: targetIdFor(item), name: label });
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function createLinkedPaymentPair({incomeId, paymentId, linkId, fundingType, targetType, targetId, targetName, location, date, cents, incomeDescription, categoryId}) {
  require(validId(incomeId) && validId(paymentId) && validId(linkId) && validId(targetId), 'La vinculación del pago contiene un identificador inválido.');
  require(['loan', 'contribution'].includes(fundingType) && ['card', 'bank-loan'].includes(targetType) && (fundingType !== 'loan' || targetType === 'card'), 'El destino del ingreso no es compatible.');
  require(['cash', 'virtual'].includes(location) && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isSafeInteger(cents) && cents > 0 && typeof incomeDescription === 'string' && incomeDescription.trim().length > 0 && incomeDescription.length <= 100 && validId(categoryId) && typeof targetName === 'string' && targetName.trim() === targetName && targetName.length > 0 && targetName.length <= 100, 'Revisá el destino y los datos del pago.');
  const common = { id: linkId, targetType, targetId, targetName, fundingType };
  const paymentLabel = targetType === 'card' ? 'Pago de tarjeta' : 'Pago de préstamo bancario';
  return {
    income: { id: incomeId, kind: 'income', incomeSource: 'contribution', ...(fundingType === 'loan' ? {incomeCategory:'card-loan'} : {}), description: incomeDescription, legs: [{location, date, cents}], paymentLink: {...common, role:'income'} },
    payment: { id: paymentId, kind: 'expense', categoryId, description: `${paymentLabel}: ${targetName}`.slice(0,100), legs: [{location, date, cents:-cents}], paymentLink: {...common, role:'payment'} }
  };
}
export function linkedPairFor(operations, operationId) {
  const operation = operations.find(item => item.id === operationId);
  if (!operation?.paymentLink) return null;
  const matches = operations.filter(item => item.paymentLink?.id === operation.paymentLink.id);
  const income = matches.find(item => item.paymentLink.role === 'income');
  const payment = matches.find(item => item.paymentLink.role === 'payment');
  require(matches.length === 2 && income && payment, 'El ingreso y el pago vinculados no están completos. No se modificó nada.');
  return { income, payment };
}

export function saveLinkedPair(operations, { income, payment }) {
  require(income?.paymentLink?.role === 'income' && payment?.paymentLink?.role === 'payment' && income.paymentLink.id === payment.paymentLink.id, 'La vinculación del ingreso y el pago no es válida.');
  const matches = operations.filter(item => item.paymentLink?.id === income.paymentLink.id);
  if (matches.length) {
    require(matches.length === 2, 'La vinculación existente está incompleta. No se modificó nada.');
    for (const next of [income, payment]) {
      const index = operations.findIndex(item => item.id === next.id);
      require(index >= 0, 'No se encontró uno de los movimientos vinculados.');
      operations[index] = structuredClone(next);
    }
  } else {
    const sourceIndex = operations.findIndex(item => item.id === income.id);
    if (sourceIndex >= 0) operations.splice(sourceIndex, 1, structuredClone(income));
    else operations.push(structuredClone(income));
    require(!operations.some(item => item.id === payment.id), 'El pago ya existe y no se duplicó.');
    operations.push(structuredClone(payment));
  }
}

export function removeLinkedPair(operations, operationId) {
  const index = operations.findIndex(item => item.id === operationId);
  if (index < 0) throw new Error('El movimiento ya fue eliminado.');
  const operation = operations[index];
  if (!operation.paymentLink) {
    operations.splice(index, 1);
    return { linked: false };
  }
  const pair = linkedPairFor(operations, operationId);
  const ids = new Set([pair.income.id, pair.payment.id]);
  for (let i = operations.length - 1; i >= 0; i--) if (ids.has(operations[i].id)) operations.splice(i, 1);
  return { linked: true, pair };
}

export function validateLinkedPairs(operations) {
  const groups = new Map();
  for (const operation of operations) {
    if (operation.paymentLink === undefined) continue;
    const link = operation.paymentLink;
    require(link && typeof link === 'object' && !Array.isArray(link) && Object.keys(link).every(key => ['id', 'role', 'targetType', 'targetId', 'targetName', 'fundingType'].includes(key)), 'La vinculación del pago contiene datos inválidos.');
    require(validId(link.id) && ['income', 'payment'].includes(link.role) && ['card', 'bank-loan'].includes(link.targetType) && validId(link.targetId) && typeof link.targetName === 'string' && link.targetName.trim() === link.targetName && link.targetName.length > 0 && link.targetName.length <= 100 && ['loan', 'contribution'].includes(link.fundingType), 'La vinculación del pago contiene datos inválidos.');
    require((link.role === 'income' && operation.kind === 'income') || (link.role === 'payment' && operation.kind === 'expense'), 'El movimiento vinculado tiene un tipo incorrecto.');
    if (link.role === 'income') {
      require(operation.incomeSource === 'contribution', 'El ingreso vinculado no puede contarse como ingreso propio.');
      require(link.fundingType === 'loan' ? (link.targetType === 'card' && operation.incomeCategory === 'card-loan') : operation.incomeCategory === undefined, 'El origen del ingreso vinculado no coincide.');
    }
    if (!groups.has(link.id)) groups.set(link.id, []);
    groups.get(link.id).push(operation);
  }
  for (const group of groups.values()) {
    const income = group.find(item => item.paymentLink.role === 'income');
    const payment = group.find(item => item.paymentLink.role === 'payment');
    require(group.length === 2 && income && payment, 'Cada ingreso vinculado debe tener un único pago asociado.');
    const a = income.legs[0], b = payment.legs[0], x = income.paymentLink, y = payment.paymentLink;
    require(income.legs.length === 1 && payment.legs.length === 1 && a.cents > 0 && b.cents === -a.cents && a.location === b.location && a.date === b.date, 'El ingreso y el pago vinculados deben coincidir en importe, fecha y ubicación.');
    require(x.targetType === y.targetType && x.targetId === y.targetId && x.targetName === y.targetName && x.fundingType === y.fundingType, 'El ingreso y el pago deben apuntar al mismo destino.');
  }
}
