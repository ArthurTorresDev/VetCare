/**
 * Utilitários de máscara e validação para Telefone e CPF brasileiros.
 */

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Formata telefone brasileiro com DDD (máx. 11 dígitos: 2 DDD + 9 dígitos):
 * (11) 98765-4321 ou (11) 3456-7890
 */
export function formatPhoneBR(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

/**
 * Formata CPF brasileiro (máx. 11 dígitos): 000.000.000-00
 */
export function formatCpfBR(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function isValidPhoneBR(value: string): boolean {
  const len = onlyDigits(value).length;
  return len === 10 || len === 11;
}

export function isValidCpfLength(value: string): boolean {
  return onlyDigits(value).length === 11;
}
