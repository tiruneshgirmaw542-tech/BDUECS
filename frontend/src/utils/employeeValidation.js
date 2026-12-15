export const fullNamePattern = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
export const employeeIdPattern = /^[A-Za-z0-9]+$/;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const ethiopianPhonePattern = /^(?:09\d{8}|\+2519\d{8})$/;
export const strongPasswordPattern = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const parseDateValue = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const trimmed = String(value).trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    const [day, month, year] = trimmed.split('/');
    const parsed = new Date(`${year}-${month}-${day}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const isAtLeast18 = (dateOfBirth) => {
  const birthDate = parseDateValue(dateOfBirth);
  if (!birthDate) return false;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayPassed = today.getMonth() > birthDate.getMonth()
    || (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  if (!birthdayPassed) age -= 1;
  return age >= 18;
};

export const validateEmployeeFields = ({ name, employeeId, email, phone, dob, hireDate, password }) => {
  if (!fullNamePattern.test(name.trim())) return 'Full name may contain letters, spaces, apostrophes, or hyphens only.';
  if (employeeId !== undefined && !employeeIdPattern.test(employeeId.trim())) return 'Employee ID may contain letters and numbers only.';
  if (email !== undefined && !emailPattern.test(email.trim())) return 'Enter one email address, e.g. name@gmail.com or name@bdu.edu.et.';
  if (phone && !ethiopianPhonePattern.test(phone.replace(/\s/g, ''))) return 'Phone number must start with 09 or +251 and contain a valid Ethiopian mobile number.';
  if (!isAtLeast18(dob)) return 'Employee must be at least 18 years old.';
  if (hireDate && parseDateValue(hireDate) >= new Date('2027-01-01T00:00:00')) return 'Hire date must be before 2027.';
  if (password === undefined || password === '') return 'Password is required.';
  if (!strongPasswordPattern.test(password)) return 'Password must be at least 8 characters long and include a letter, a number, and a special character.';
  return '';
};
