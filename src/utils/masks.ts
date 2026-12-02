export const applyCpfMask = (value: string) => {
  return value
    .replace(/\D/g, '') // remove every non-number character
    .replace(/(\d{3})(\d)/, '$1.$2') // insert dot after 3rd digit
    .replace(/(\d{3})(\d)/, '$1.$2') // insert dot after 6th digit
    .replace(/(\d{3})(\d{1,2})/, '$1-$2') // insert dash after 9th digit
    .replace(/(-\d{2})\d+?$/, '$1'); // prevent typing more than 11 digits
};

export const applyPhoneMask = (value: string) => {
  return value
    .replace(/\D/g, '') // remove every non-number character
    .replace(/(\d{2})(\d)/, '($1) $2') // insert parentheses
    .replace(/(\d{4,5})(\d{4})/, '$1-$2') // insert dash
    .replace(/(-\d{4})\d+?$/, '$1'); // prevent typing after 11 digits
};

export const applyCroMask = (value: string) => {
  return value
    .toUpperCase()
    // Optional: remove non-alphanumeric and dashes, depending on strictness
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 15); // limit length
};

export const applyCepMask = (value: string) => {
  return value
    .replace(/\D/g, '') // remove every non-number character
    .replace(/(\d{5})(\d)/, '$1-$2') // insert dash after 5th digit
    .replace(/(-\d{3})\d+?$/, '$1'); // limit length to 8 digits
};

export const applyCnpjMask = (value: string) => {
  return value
    .replace(/\D/g, '') // remove every non-number character
    .replace(/(\d{2})(\d)/, '$1.$2') // insert dot after 2nd digit
    .replace(/(\d{3})(\d)/, '$1.$2') // insert dot after 5th digit
    .replace(/(\d{3})(\d)/, '$1/$2') // insert slash after 8th digit
    .replace(/(\d{4})(\d{1,2})/, '$1-$2') // insert dash after 12th digit
    .replace(/(-\d{2})\d+?$/, '$1'); // prevent typing more than 14 digits
};

/** CPF enquanto houver até 11 dígitos; CNPJ a partir do 12º (máximo 14). */
export const applyCpfCnpjMask = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 14);
  return digits.length <= 11 ? applyCpfMask(digits) : applyCnpjMask(digits);
};
