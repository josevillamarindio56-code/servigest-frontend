// Utilidad de formateo de tiempo SLA en formato HH:MM (ej. 23:59, nunca 23.99h)

export function formatearHorasAHHMM(horasDecimales, fechaLimiteIso) {
  let ms = null;
  if (fechaLimiteIso) {
    ms = new Date(fechaLimiteIso).getTime() - Date.now();
  } else if (horasDecimales !== null && horasDecimales !== undefined && !Number.isNaN(Number(horasDecimales))) {
    ms = Number(horasDecimales) * 60 * 60 * 1000;
  }

  if (ms === null) return null;
  const totalMin = Math.max(0, Math.floor(ms / (1000 * 60)));
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatearSlaBadge(sol) {
  const est = sol?.estado?.nombre || '';
  if (est === 'cancelada') {
    return { texto: 'Cancelada', clase: 'badge-neutral' };
  }
  if (est === 'cerrada' || est === 'resuelta') {
    if (sol?.plazo?.cumplimientoPlazo === false) {
      return { texto: 'Fuera de plazo', clase: 'badge-danger' };
    }
    return { texto: 'SLA Cumplido', clase: 'badge-ok' };
  }
  if (sol?.plazo?.bloqueadaPorVencimiento) {
    return { texto: 'Vencida · Bloqueada', clase: 'badge-danger' };
  }
  if (sol?.plazo?.vencida) {
    return { texto: 'Vencida · Autorizada', clase: 'badge-warn' };
  }

  const hhmm =
    sol?.plazo?.tiempoRestanteHHMM ||
    formatearHorasAHHMM(sol?.plazo?.horasRestantes, sol?.fechaLimite);

  if (sol?.plazo?.proximaAVencer) {
    return { texto: `Por vencer (${hhmm || '00:00'})`, clase: 'badge-warn' };
  }
  if (hhmm) {
    return { texto: `${hhmm} restantes`, clase: 'badge-info' };
  }
  return { texto: 'Calculado', clase: 'badge-neutral' };
}
