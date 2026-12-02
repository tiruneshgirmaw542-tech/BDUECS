const ETHIOPIAN_PHONE_PATTERN = /^(09\d{8}|\+2519\d{8})$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_PATTERN = /^[\p{L} ]+$/u;
const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

const normalizeGender = (value) => {
  if (!value) return '';
  const trimmed = String(value).trim();
  const lower = trimmed.toLowerCase();
  const mapping = {
    male: 'Male',
    female: 'Female',
    other: 'Other',
    'prefer not to say': 'Prefer not to say',
    'prefernottosay': 'Prefer not to say',
  };
  return mapping[lower] || trimmed;
};

export const validateProfileForm = (form, { allowMissingDemographics = false } = {}) => {
  const name = String(form.name || '').trim().replace(/\s+/g, ' ');
  const email = String(form.email || '').trim().toLowerCase();
  const phone = String(form.phone || '').trim();
  const address = String(form.address || '').trim();
  const birthDate = form.dateOfBirth ? new Date(form.dateOfBirth) : null;
  const password = String(form.newPassword || '');
  const gender = normalizeGender(form.gender);

  if (name.length < 2 || name.length > 100 || !NAME_PATTERN.test(name)) {
    return 'Full name must be 2-100 characters and contain only letters and spaces.';
  }
  if (gender && !GENDERS.includes(gender)) return 'Please select a valid gender.';
  if (!gender && !allowMissingDemographics) return 'Please select a valid gender.';
  if (!birthDate && !allowMissingDemographics) return 'Please enter a valid date of birth.';
  if (form.dateOfBirth && Number.isNaN(birthDate?.getTime())) return 'Please enter a valid date of birth.';
  if (birthDate && birthDate > new Date()) return 'Date of birth cannot be in the future.';
  if (!ETHIOPIAN_PHONE_PATTERN.test(phone)) return 'Please enter a valid Ethiopian phone number.';
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) return 'Please enter a valid email address.';
  if (address.length > 200) return 'Address cannot exceed 200 characters.';

  if (password) {
    if (!form.currentPassword) return 'Enter your current password before setting a new password.';
    if (password.length < 8 || password.length > 128 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      return 'Password must be 8-128 characters and include uppercase, lowercase, number, and special character.';
    }
    if (password !== String(form.confirmPassword || '')) return 'Passwords do not match.';
  }

  return '';
};

export const validateProfilePhoto = (file) => {
  if (!file) return '';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Profile photo must be JPG, PNG, or WEBP.';
  if (file.size > 2 * 1024 * 1024) return 'Profile photo must be smaller than 2MB.';
  return '';
};
