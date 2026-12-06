export function formatMXN(value: number, withSuffix = false): string {
  const formatted = Math.abs(value).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const signo = value < 0 ? '-' : '';
  return withSuffix ? `${signo}$${formatted} MXN` : `${signo}$${formatted}`;
}

export function iniciales(nombre: string, apellidos = ''): string {
  return `${nombre.trim().charAt(0)}${apellidos.trim().charAt(0)}`.toUpperCase();
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '﻿' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Fechas del backend (LocalDateTime sin zona) en formato local corto
export function formatFecha(valor: string | null | undefined): string {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  return fecha.toLocaleString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const METODO_PAGO_ETIQUETA = {
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
} as const;

// Fecha local en formato yyyy-mm-dd (toISOString usaria UTC y en la noche daria el dia siguiente)
export function fechaLocalISO(fecha: Date = new Date()): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

// Fecha y hora local sin zona (LocalDateTime del backend): 2026-12-05T19:26:00
export function fechaHoraLocalISO(fecha: Date = new Date()): string {
  const dosDigitos = (n: number) => String(n).padStart(2, '0');
  return `${fechaLocalISO(fecha)}T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`;
}

// Fechas sin hora del backend (LocalDate "2026-12-05") sin desfase de zona horaria
export function formatDia(valor: string | null | undefined): string {
  if (!valor) return '—';
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}
