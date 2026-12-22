const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateStudentForm(form) {
  const name = (form?.name || '').trim();
  const email = (form?.email || '').trim();
  const course = (form?.course || '').trim();
  const phone = (form?.phone || '').trim();
  const ageNum = Number(form?.age);

  if (!name) return 'Full Name is required.';
  if (name.length > 100) return 'Full Name cannot exceed 100 characters.';
  if (!email || !EMAIL_PATTERN.test(email)) return 'Please enter a valid email address.';
  if (!course) return 'Course / Department is required.';
  if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
    return 'Age must be a whole number between 1 and 120.';
  }
  if (!phone) return 'Phone number is required.';
  if (phone.length > 20) return 'Phone number cannot exceed 20 characters.';
  return '';
}

export function normalizeStudentPayload(form) {
  return {
    name: (form?.name || '').trim(),
    email: (form?.email || '').trim(),
    course: (form?.course || '').trim(),
    age: Number(form?.age),
    phone: (form?.phone || '').trim(),
  };
}
