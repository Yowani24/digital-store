export function normalizeStoreName(name: string) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('pt-BR');
}

export function createStoreSlug(name: string) {
  return normalizeStoreName(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isValidBrazilianDocument(input: string) {
  const digits = input.replace(/\D/g, '');
  if (/^(\d)\1+$/.test(digits)) return false;

  if (digits.length === 11) {
    const calculateDigit = (length: number) => {
      const sum = digits
        .slice(0, length)
        .split('')
        .reduce(
          (total, digit, index) => total + Number(digit) * (length + 1 - index),
          0,
        );
      const remainder = (sum * 10) % 11;
      return remainder === 10 ? 0 : remainder;
    };
    return (
      calculateDigit(9) === Number(digits[9]) &&
      calculateDigit(10) === Number(digits[10])
    );
  }

  if (digits.length !== 14) return false;
  const calculateCnpjDigit = (length: number) => {
    const weights =
      length === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = digits
      .slice(0, length)
      .split('')
      .reduce(
        (total, digit, index) => total + Number(digit) * weights[index],
        0,
      );
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  return (
    calculateCnpjDigit(12) === Number(digits[12]) &&
    calculateCnpjDigit(13) === Number(digits[13])
  );
}
